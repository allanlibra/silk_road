const _ = require('lodash');

class GameSync {
  constructor(io, roomManager) {
    this.io = io;
    this.roomManager = roomManager;
    this.gameStates = new Map(); // roomId -> gameState
  }

  // 开始游戏
  startGame(socket, { gameConfig = {} }) {
    const room = this.roomManager.getPlayerRoom(socket.id);
    
    if (!room) {
      socket.emit('game:error', { message: '不在任何房间中' });
      return;
    }
    
    if (!room.players.get(socket.id)?.isHost) {
      socket.emit('game:error', { message: '只有房主可以开始游戏' });
      return;
    }
    
    if (room.players.size < 2) {
      socket.emit('game:error', { message: '至少需要2名玩家' });
      return;
    }

    // 初始化游戏状态
    const gameState = this.initializeGameState(room, gameConfig);
    this.gameStates.set(room.id, gameState);
    room.gameState = gameState;
    room.status = 'playing';
    
    // 广播游戏开始
    this.io.to(room.id).emit('game:started', {
      gameState: this.sanitizeGameState(gameState),
      players: Array.from(room.players.values()).map((p, index) => ({
        ...p,
        playerIndex: index
      }))
    });
    
    console.log(`游戏开始: ${room.id}, 玩家数: ${room.players.size}`);
  }

  // 初始化游戏状态
  initializeGameState(room, config) {
    const players = Array.from(room.players.values());
    
    return {
      // 基础状态
      status: 'playing',
      turn: 1,
      currentPlayerIndex: 0,
      startTime: Date.now(),
      lastActionTime: Date.now(),
      
      // 玩家状态
      players: players.map((p, index) => ({
        id: p.id,
        name: p.name,
        index: index,
        position: null,
        positionType: 'city',
        silver: 50,
        cargo: [],
        actionPoints: 0,
        maxActionPoints: 0,
        mode: 'camel',
        hasRolledDiceThisTurn: false,
        hasMovedThisTurn: false,
        hasTradedThisTurn: false,
        isConnected: true,
        lastPing: Date.now()
      })),
      
      // 地图状态（简化版，完整状态由客户端生成）
      mapSeed: Math.random().toString(36).substring(7),
      
      // 游戏配置
      config: {
        maxTurns: config.maxTurns || 50,
        winCondition: config.winCondition || 'richest',
        ...config
      },
      
      // 日志
      logs: []
    };
  }

  // 处理玩家动作
  handleAction(socket, { action, data }) {
    const room = this.roomManager.getPlayerRoom(socket.id);
    
    if (!room || room.status !== 'playing') {
      socket.emit('game:error', { message: '游戏未在进行中' });
      return;
    }

    const gameState = this.gameStates.get(room.id);
    const playerIndex = gameState.players.findIndex(p => p.id === socket.id);
    
    if (playerIndex === -1) {
      socket.emit('game:error', { message: '玩家不在游戏中' });
      return;
    }

    // 验证是否是当前玩家的回合
    if (playerIndex !== gameState.currentPlayerIndex && action !== 'chat') {
      socket.emit('game:error', { message: '不是你的回合' });
      return;
    }

    // 处理不同动作
    switch (action) {
      case 'rollDice':
        this.handleRollDice(room, gameState, playerIndex, data);
        break;
      case 'move':
        this.handleMove(room, gameState, playerIndex, data);
        break;
      case 'trade':
        this.handleTrade(room, gameState, playerIndex, data);
        break;
      case 'endTurn':
        this.handleEndTurn(room, gameState, playerIndex);
        break;
      case 'toggleMode':
        this.handleToggleMode(room, gameState, playerIndex);
        break;
      case 'chat':
        this.handleChat(room, gameState, playerIndex, data);
        break;
      default:
        socket.emit('game:error', { message: '未知动作' });
    }
  }

  // 处理投骰子
  handleRollDice(room, gameState, playerIndex, data) {
    const player = gameState.players[playerIndex];
    
    if (player.hasRolledDiceThisTurn) {
      this.sendError(room.id, player.id, '本回合已投过骰子');
      return;
    }

    // 生成骰子结果
    const diceFaces = ['event', 2, 2, 3, 4, 5];
    const result = diceFaces[Math.floor(Math.random() * diceFaces.length)];
    
    player.hasRolledDiceThisTurn = true;
    
    if (result === 'event') {
      // 触发随机事件
      this.broadcast(room.id, 'game:event', {
        playerId: player.id,
        playerIndex,
        eventType: 'random'
      });
    } else {
      player.actionPoints = result;
      player.maxActionPoints = result;
    }

    // 广播结果
    this.broadcast(room.id, 'game:action:result', {
      action: 'rollDice',
      playerId: player.id,
      playerIndex,
      result,
      playerState: this.sanitizePlayerState(player)
    });
    
    this.addLog(room.id, `${player.name} 投出 ${result}`);
  }

  // 处理移动
  handleMove(room, gameState, playerIndex, { position, positionType }) {
    const player = gameState.players[playerIndex];
    
    // 验证移动合法性（简化版，完整验证在客户端）
    if (player.actionPoints <= 0) {
      this.sendError(room.id, player.id, '没有行动力');
      return;
    }

    player.position = position;
    player.positionType = positionType;
    player.hasMovedThisTurn = true;
    player.actionPoints = 0; // 移动消耗所有行动力

    this.broadcast(room.id, 'game:player:moved', {
      playerId: player.id,
      playerIndex,
      position,
      positionType,
      playerState: this.sanitizePlayerState(player)
    });
    
    this.addLog(room.id, `${player.name} 移动到 ${position}`);
  }

  // 处理交易
  handleTrade(room, gameState, playerIndex, { sourceId, targetId, quantity, result }) {
    const player = gameState.players[playerIndex];
    
    if (player.hasTradedThisTurn) {
      this.sendError(room.id, player.id, '本回合已交易过');
      return;
    }

    // 更新玩家状态
    player.hasTradedThisTurn = true;
    
    // 更新货物和白银（简化版）
    if (sourceId === 'silver') {
      player.silver -= quantity;
    } else {
      // 从货物中移除
      const cargoIndex = player.cargo.findIndex(c => c.id === sourceId);
      if (cargoIndex !== -1) {
        player.cargo.splice(cargoIndex, 1);
      }
    }

    if (targetId === 'silver') {
      player.silver += result;
    } else {
      // 添加货物
      player.cargo.push({ id: targetId, acquiredAt: Date.now() });
    }

    this.broadcast(room.id, 'game:player:traded', {
      playerId: player.id,
      playerIndex,
      trade: { sourceId, targetId, quantity, result },
      playerState: this.sanitizePlayerState(player)
    });
    
    this.addLog(room.id, `${player.name} 交易: ${sourceId} -> ${targetId}`);
  }

  // 处理结束回合
  handleEndTurn(room, gameState, playerIndex) {
    const player = gameState.players[playerIndex];
    
    // 重置玩家状态
    player.hasRolledDiceThisTurn = false;
    player.hasMovedThisTurn = false;
    player.hasTradedThisTurn = false;
    player.actionPoints = 0;
    player.maxActionPoints = 0;

    // 切换到下一个玩家
    gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;
    
    // 如果回到第一个玩家，增加回合数
    if (gameState.currentPlayerIndex === 0) {
      gameState.turn++;
      
      // 检查游戏结束条件
      if (gameState.turn > gameState.config.maxTurns) {
        this.endGame(room, gameState);
        return;
      }
    }

    const nextPlayer = gameState.players[gameState.currentPlayerIndex];

    this.broadcast(room.id, 'game:turn:changed', {
      previousPlayerId: player.id,
      previousPlayerIndex: playerIndex,
      currentPlayerId: nextPlayer.id,
      currentPlayerIndex: gameState.currentPlayerIndex,
      turn: gameState.turn,
      nextPlayerName: nextPlayer.name
    });
    
    this.addLog(room.id, `第 ${gameState.turn} 回合，轮到 ${nextPlayer.name}`);
  }

  // 处理切换形态
  handleToggleMode(room, gameState, playerIndex) {
    const player = gameState.players[playerIndex];
    player.mode = player.mode === 'camel' ? 'ship' : 'camel';
    
    this.broadcast(room.id, 'game:player:modeChanged', {
      playerId: player.id,
      playerIndex,
      mode: player.mode
    });
  }

  // 处理聊天
  handleChat(room, gameState, playerIndex, { message }) {
    const player = gameState.players[playerIndex];
    
    this.broadcast(room.id, 'game:chat:message', {
      playerId: player.id,
      playerName: player.name,
      playerIndex,
      message: message.substring(0, 200), // 限制长度
      timestamp: Date.now()
    });
  }

  // 发送完整状态
  sendFullState(socket) {
    const room = this.roomManager.getPlayerRoom(socket.id);
    if (!room || !room.gameState) return;
    
    socket.emit('game:state:full', {
      gameState: this.sanitizeGameState(room.gameState)
    });
  }

  // 游戏结束
  endGame(room, gameState) {
    room.status = 'ended';
    
    // 计算获胜者
    const winner = this.calculateWinner(gameState);
    
    this.broadcast(room.id, 'game:ended', {
      winner,
      finalState: this.sanitizeGameState(gameState),
      stats: this.generateGameStats(gameState)
    });
    
    console.log(`游戏结束: ${room.id}, 获胜者: ${winner?.name}`);
  }

  // 计算获胜者
  calculateWinner(gameState) {
    return gameState.players
      .map(p => ({ ...p, totalValue: p.silver + this.calculateCargoValue(p) }))
      .sort((a, b) => b.totalValue - a.totalValue)[0];
  }

  // 计算货物价值
  calculateCargoValue(player) {
    // 简化计算，实际应根据市场行情
    return player.cargo.length * 5;
  }

  // 生成游戏统计
  generateGameStats(gameState) {
    return {
      duration: Date.now() - gameState.startTime,
      totalTurns: gameState.turn,
      playerStats: gameState.players.map(p => ({
        name: p.name,
        silver: p.silver,
        cargoCount: p.cargo.length,
        moves: p.hasMovedThisTurn // 实际需要记录历史
      }))
    };
  }

  // 辅助方法
  broadcast(roomId, event, data) {
    this.io.to(roomId).emit(event, data);
  }

  sendError(roomId, playerId, message) {
    this.io.to(playerId).emit('game:error', { message });
  }

  addLog(roomId, message) {
    const gameState = this.gameStates.get(roomId);
    if (gameState) {
      gameState.logs.push({
        message,
        timestamp: Date.now()
      });
    }
  }

  // 清理敏感数据
  sanitizeGameState(state) {
    return {
      ...state,
      players: state.players.map(p => this.sanitizePlayerState(p))
    };
  }

  sanitizePlayerState(player) {
    const { lastPing, ...safePlayer } = player;
    return safePlayer;
  }
}

module.exports = GameSync;