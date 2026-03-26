import { networkManager } from './network-manager.js';

/**
 * 联机游戏适配器
 * 将单机游戏逻辑适配为联机模式
 */
class MultiplayerAdapter {
  constructor(gameState) {
    this.gameState = gameState;
    this.isMultiplayer = false;
    this.roomId = null;
    this.playerId = null;
    this.isHost = false;
    this.localPlayerIndex = -1;
    this.eventHandlers = new Map();
    
    this.setupNetworkListeners();
  }

    // 初始化网络监听
    setupNetworkListeners() {
        // 连接事件
        networkManager.on('network:connected', () => {
            console.log('网络已连接');
        });

        // 房间事件
        networkManager.on('room:created', (data) => {
            this.handleRoomCreated(data);
        });

        networkManager.on('room:joined', (data) => {
            this.handleRoomJoined(data);
        });

        networkManager.on('room:players', (data) => {
            this.handlePlayersUpdate(data);
        });

        networkManager.on('room:list', (data) => {
            this.handleRoomList(data);
        });

        networkManager.on('room:autoStart', (data) => {
            this.handleAutoStart(data);
        });

        // 游戏事件
        networkManager.on('game:started', (data) => {
            this.handleGameStarted(data);
        });

        networkManager.on('game:action:result', (data) => {
            this.handleActionResult(data);
        });

        networkManager.on('game:player:moved', (data) => {
            this.handlePlayerMoved(data);
        });

        networkManager.on('game:player:traded', (data) => {
            this.handlePlayerTraded(data);
        });

        networkManager.on('game:turn:changed', (data) => {
            this.handleTurnChanged(data);
        });

        networkManager.on('game:state:full', (data) => {
            this.handleFullState(data);
        });

        networkManager.on('game:error', (data) => {
            console.error('游戏错误:', data.message);
            this.emit('game:error', data);
        });
    }

  // 连接到服务器
  async connect(serverUrl) {
    try {
      await networkManager.connect(serverUrl);
      return true;
    } catch (error) {
      console.error('连接失败:', error);
      this.emit('network:error', { error });
      return false;
    }
  }

  // 创建房间
  createRoom(playerName, options) {
    networkManager.createRoom(playerName, options);
  }

  // 加入房间
  joinRoom(roomId, playerName, password) {
    console.log('MultiplayerAdapter: joinRoom called', { roomId, playerName, password });
    networkManager.joinRoom(roomId, playerName, password);
  }

  // 开始游戏（仅房主）
  startGame(gameConfig) {
    if (this.isHost) {
      networkManager.startGame(gameConfig);
    }
  }

  // 房间创建成功
  handleRoomCreated(data) {
    this.roomId = data.roomId;
    this.playerId = data.playerId;
    this.isHost = data.isHost;
    this.isMultiplayer = true;
    
    console.log('房间创建成功:', this.roomId);
    this.emit('room:created', data);
  }

  // 加入房间成功
  handleRoomJoined(data) {
    this.roomId = data.roomId;
    this.playerId = data.playerId;
    this.isHost = data.isHost;
    this.isMultiplayer = true;
    
    console.log('加入房间成功:', this.roomId);
    this.emit('room:joined', data);
  }

  // 玩家列表更新
  handlePlayersUpdate(data) {
    this.emit('room:players', data);
  }

  // 房间列表更新
  handleRoomList(data) {
    this.emit('room:list', data);
  }

  // 处理自动开始倒计时
  handleAutoStart(data) {
    this.emit('room:autoStart', data);
  }

  // 游戏开始
  handleGameStarted(data) {
    console.log('MultiplayerAdapter: handleGameStarted', data);
    
    // 同步游戏状态
    if (data.gameState) {
      this.syncGameState(data.gameState);
    }
    
    // 找到本地玩家的索引
    if (data.gameState && data.gameState.players) {
      this.localPlayerIndex = data.gameState.players.findIndex(p => p.id === this.playerId);
    } else if (data.players) {
      // 向后兼容旧格式
      this.localPlayerIndex = data.players.findIndex(p => p.id === this.playerId);
    } else {
      this.localPlayerIndex = -1;
    }
    
    console.log('游戏开始，本地玩家索引:', this.localPlayerIndex);
    this.emit('game:started', data);
  }

  // 同步游戏状态
  syncGameState(serverState) {
    // 将服务器状态合并到本地状态
    Object.assign(this.gameState, {
      players: serverState.players,
      turn: serverState.turn,
      currentPlayerIndex: serverState.currentPlayerIndex,
      status: serverState.status
    });
  }

  // 处理动作结果
  handleActionResult(data) {
    // 更新本地玩家状态
    if (data.playerState) {
      const playerIndex = this.gameState.players.findIndex(p => p.id === data.playerId);
      if (playerIndex !== -1) {
        Object.assign(this.gameState.players[playerIndex], data.playerState);
      }
    }
    
    this.emit('game:action:result', data);
  }

  // 处理玩家移动
  handlePlayerMoved(data) {
    const playerIndex = this.gameState.players.findIndex(p => p.id === data.playerId);
    if (playerIndex !== -1) {
      this.gameState.players[playerIndex].position = data.position;
      this.gameState.players[playerIndex].positionType = data.positionType;
    }
    
    this.emit('game:player:moved', data);
  }

  // 处理玩家交易
  handlePlayerTraded(data) {
    const playerIndex = this.gameState.players.findIndex(p => p.id === data.playerId);
    if (playerIndex !== -1) {
      Object.assign(this.gameState.players[playerIndex], data.playerState);
    }
    
    this.emit('game:player:traded', data);
  }

  // 处理回合切换
  handleTurnChanged(data) {
    this.gameState.currentPlayerIndex = data.currentPlayerIndex;
    this.gameState.turn = data.turn;
    
    this.emit('game:turn:changed', data);
  }

  // 处理完整状态同步
  handleFullState(data) {
    this.syncGameState(data.gameState);
    this.emit('game:state:full', data);
  }

  // 发送游戏动作
  rollDice() {
    if (this.isMultiplayer) {
      networkManager.rollDice();
    }
  }

  move(position, positionType) {
    if (this.isMultiplayer) {
      networkManager.move(position, positionType);
    }
  }

  trade(sourceId, targetId, quantity, result) {
    if (this.isMultiplayer) {
      networkManager.trade(sourceId, targetId, quantity, result);
    }
  }

  endTurn() {
    if (this.isMultiplayer) {
      networkManager.endTurn();
    }
  }

  toggleMode() {
    if (this.isMultiplayer) {
      networkManager.toggleMode();
    }
  }

  sendChat(message) {
    if (this.isMultiplayer) {
      networkManager.sendChat(message);
    }
  }

  requestFullState() {
    if (this.isMultiplayer) {
      networkManager.requestFullState();
    }
  }

  // 获取房间列表
  getRoomList() {
    networkManager.getRoomList();
  }

  // 切换准备状态
  toggleReady(isReady) {
    networkManager.toggleReady(isReady);
  }

  // 离开房间
  leaveRoom() {
    networkManager.leaveRoom();
    this.roomId = null;
    this.isHost = false;
    this.isMultiplayer = false;
  }

  // 检查是否是当前玩家的回合
  isMyTurn() {
    return this.gameState.currentPlayerIndex === this.localPlayerIndex;
  }

  // 获取本地玩家
  getLocalPlayer() {
    return this.gameState.players[this.localPlayerIndex];
  }

  // 获取所有玩家
  getAllPlayers() {
    return this.gameState.players;
  }

  // 事件系统
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
  }

  emit(event, data) {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error('事件处理错误:', error);
        }
      });
    }
  }

  // 断开连接
  disconnect() {
    networkManager.disconnect();
    this.isMultiplayer = false;
    this.roomId = null;
    this.playerId = null;
    this.emit('network:disconnected', {});
  }
}

export default MultiplayerAdapter;