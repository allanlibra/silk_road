# 丝绸之路多人联机功能实现计划

## 文档信息
- **版本**: 1.0
- **创建日期**: 2026-03-23
- **技术方案**: WebSocket + Socket.io
- **目标**: 实现 2-4 人实时联机对战

---

## 目录
1. [架构概览](#1-架构概览)
2. [系统架构图](#2-系统架构图)
3. [后端实现](#3-后端实现)
4. [前端实现](#4-前端实现)
5. [通信协议](#5-通信协议)
6. [数据同步策略](#6-数据同步策略)
7. [实现步骤](#7-实现步骤)
8. [文件结构](#8-文件结构)
9. [API 接口文档](#9-api-接口文档)
10. [部署指南](#10-部署指南)
11. [测试计划](#11-测试计划)
12. [注意事项](#12-注意事项)

---

## 1. 架构概览

### 1.1 核心设计理念

**主机模式（Authoritative Server）**
- 服务器作为唯一权威状态源
- 客户端发送动作请求 → 服务器验证 → 广播状态更新
- 优势：防止作弊、确保一致性、简化客户端逻辑

**实时同步策略**
- 关键状态：即时同步（玩家移动、交易）
- 非关键状态：批量同步（日志、UI更新）
- 心跳机制：保持连接活跃，检测断线

### 1.2 技术栈

| 组件 | 技术 | 版本 |
|------|------|------|
| 后端框架 | Node.js + Express | 18.x |
| 实时通信 | Socket.io | 4.x |
| 前端构建 | Vite / 原生 | - |
| 状态管理 | 原生 + EventEmitter | - |
| 工具库 | Lodash, UUID | - |

---

## 2. 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        客户端层                              │
├─────────────────┬─────────────────┬─────────────────────────┤
│   客户端 A       │   客户端 B       │   客户端 C              │
│  (主机玩家)      │  (玩家2)        │  (玩家3)               │
├─────────────────┼─────────────────┼─────────────────────────┤
│ • UI渲染         │ • UI渲染        │ • UI渲染               │
│ • 输入处理       │ • 输入处理      │ • 输入处理             │
│ • 网络管理       │ • 网络管理      │ • 网络管理             │
│ • 状态预测       │ • 状态预测      │ • 状态预测             │
└────────┬────────┴────────┬────────┴──────────┬──────────────┘
         │                 │                   │
         └─────────────────┼───────────────────┘
                           │ WebSocket
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                      服务器层                                │
│                  Node.js + Socket.io                        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ 房间管理器   │  │ 游戏同步器   │  │   消息处理器        │  │
│  │             │  │             │  │                     │  │
│  │ • 创建房间   │  │ • 状态验证   │  │ • 动作路由          │  │
│  │ • 加入房间   │  │ • 冲突解决   │  │ • 广播分发          │  │
│  │ • 玩家管理   │  │ • 快照管理   │  │ • 错误处理          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ 连接管理器   │  │ 游戏逻辑核心 │  │   日志记录器        │  │
│  │             │  │             │  │                     │  │
│  │ • 心跳检测   │  │ • 回合管理   │  │ • 操作日志          │  │
│  │ • 断线重连   │  │ • 规则验证   │  │ • 性能监控          │  │
│  │ • 速率限制   │  │ • 胜负判定   │  │ • 错误追踪          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. 后端实现

### 3.1 服务器入口 (server/server.js)

```javascript
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

// 导入模块
const RoomManager = require('./modules/room-manager');
const GameSync = require('./modules/game-sync');
const ConnectionManager = require('./modules/connection-manager');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // 生产环境应限制具体域名
    methods: ["GET", "POST"]
  },
  pingTimeout: 10000,
  pingInterval: 5000
});

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../')));

// 初始化管理器
const roomManager = new RoomManager(io);
const gameSync = new GameSync(io, roomManager);
const connectionManager = new ConnectionManager(io);

// Socket.io 连接处理
io.on('connection', (socket) => {
  console.log(`玩家连接: ${socket.id}`);
  
  // 初始化连接
  connectionManager.handleConnection(socket);
  
  // 房间相关事件
  socket.on('room:create', (data) => roomManager.createRoom(socket, data));
  socket.on('room:join', (data) => roomManager.joinRoom(socket, data));
  socket.on('room:leave', () => roomManager.leaveRoom(socket));
  socket.on('room:list', () => roomManager.getRoomList(socket));
  
  // 游戏相关事件
  socket.on('game:start', (data) => gameSync.startGame(socket, data));
  socket.on('game:action', (data) => gameSync.handleAction(socket, data));
  socket.on('game:sync:request', () => gameSync.sendFullState(socket));
  
  // 断开连接
  socket.on('disconnect', (reason) => {
    console.log(`玩家断开: ${socket.id}, 原因: ${reason}`);
    connectionManager.handleDisconnect(socket);
    roomManager.handleDisconnect(socket);
  });
});

// 启动服务器
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`丝绸之路服务器运行在端口 ${PORT}`);
});

// 导出供测试使用
module.exports = { app, server, io };
```

### 3.2 房间管理器 (server/modules/room-manager.js)

```javascript
const { v4: uuidv4 } = require('uuid');

class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomId -> roomData
    this.playerRooms = new Map(); // socketId -> roomId
  }

  // 创建房间
  createRoom(socket, { playerName, maxPlayers = 4, password = null }) {
    const roomId = uuidv4().slice(0, 8).toUpperCase(); // 8位房间码
    
    const room = {
      id: roomId,
      hostId: socket.id,
      players: new Map(),
      maxPlayers,
      password,
      status: 'waiting', // waiting, playing, ended
      gameState: null,
      createdAt: Date.now(),
      lastActivity: Date.now()
    };

    // 添加房主
    room.players.set(socket.id, {
      id: socket.id,
      name: playerName,
      isHost: true,
      isReady: false,
      joinedAt: Date.now()
    });

    this.rooms.set(roomId, room);
    this.playerRooms.set(socket.id, roomId);
    
    socket.join(roomId);
    
    socket.emit('room:created', {
      roomId,
      playerId: socket.id,
      isHost: true
    });
    
    this.broadcastPlayerList(roomId);
    console.log(`房间创建: ${roomId}, 房主: ${playerName}`);
  }

  // 加入房间
  joinRoom(socket, { roomId, playerName, password = null }) {
    const room = this.rooms.get(roomId);
    
    // 验证房间
    if (!room) {
      socket.emit('room:error', { message: '房间不存在' });
      return;
    }
    
    if (room.status !== 'waiting') {
      socket.emit('room:error', { message: '游戏已开始，无法加入' });
      return;
    }
    
    if (room.players.size >= room.maxPlayers) {
      socket.emit('room:error', { message: '房间已满' });
      return;
    }
    
    if (room.password && room.password !== password) {
      socket.emit('room:error', { message: '密码错误' });
      return;
    }

    // 添加玩家
    room.players.set(socket.id, {
      id: socket.id,
      name: playerName,
      isHost: false,
      isReady: false,
      joinedAt: Date.now()
    });

    this.playerRooms.set(socket.id, roomId);
    room.lastActivity = Date.now();
    
    socket.join(roomId);
    
    socket.emit('room:joined', {
      roomId,
      playerId: socket.id,
      isHost: false,
      players: Array.from(room.players.values())
    });
    
    // 通知其他玩家
    socket.to(roomId).emit('room:player:joined', {
      playerId: socket.id,
      playerName,
      playerCount: room.players.size
    });
    
    this.broadcastPlayerList(roomId);
    console.log(`玩家加入: ${playerName} -> ${roomId}`);
  }

  // 离开房间
  leaveRoom(socket) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;
    
    const room = this.rooms.get(roomId);
    if (!room) return;

    const player = room.players.get(socket.id);
    
    room.players.delete(socket.id);
    this.playerRooms.delete(socket.id);
    socket.leave(roomId);
    
    // 如果是房主且还有玩家，转让房主
    if (player?.isHost && room.players.size > 0) {
      const newHost = room.players.values().next().value;
      newHost.isHost = true;
      this.io.to(newHost.id).emit('room:host:transferred');
    }
    
    // 如果房间为空，删除房间
    if (room.players.size === 0) {
      this.rooms.delete(roomId);
      console.log(`房间删除: ${roomId}`);
    } else {
      // 通知其他玩家
      socket.to(roomId).emit('room:player:left', {
        playerId: socket.id,
        playerName: player?.name,
        playerCount: room.players.size
      });
      this.broadcastPlayerList(roomId);
    }
    
    socket.emit('room:left', { roomId });
  }

  // 切换准备状态
  toggleReady(socket, isReady) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;
    
    const room = this.rooms.get(roomId);
    const player = room?.players.get(socket.id);
    
    if (player) {
      player.isReady = isReady;
      this.broadcastPlayerList(roomId);
    }
  }

  // 广播玩家列表
  broadcastPlayerList(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    const playerList = Array.from(room.players.values()).map(p => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      isReady: p.isReady
    }));
    
    this.io.to(roomId).emit('room:players', { players: playerList });
  }

  // 获取房间列表
  getRoomList(socket) {
    const availableRooms = Array.from(this.rooms.values())
      .filter(r => r.status === 'waiting' && !r.password)
      .map(r => ({
        id: r.id,
        playerCount: r.players.size,
        maxPlayers: r.maxPlayers,
        hasPassword: !!r.password
      }));
    
    socket.emit('room:list', { rooms: availableRooms });
  }

  // 处理断线
  handleDisconnect(socket) {
    this.leaveRoom(socket);
  }

  // 获取玩家所在房间
  getPlayerRoom(socketId) {
    const roomId = this.playerRooms.get(socketId);
    return roomId ? this.rooms.get(roomId) : null;
  }
}

module.exports = RoomManager;
```

### 3.3 游戏同步器 (server/modules/game-sync.js)

```javascript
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
```

### 3.4 连接管理器 (server/modules/connection-manager.js)

```javascript
class ConnectionManager {
  constructor(io) {
    this.io = io;
    this.connections = new Map();
    this.rateLimiter = new Map();
  }

  handleConnection(socket) {
    // 速率限制检查
    if (!this.checkRateLimit(socket.id)) {
      socket.emit('connection:error', { message: '连接过于频繁，请稍后再试' });
      socket.disconnect(true);
      return;
    }

    this.connections.set(socket.id, {
      id: socket.id,
      connectedAt: Date.now(),
      lastPing: Date.now(),
      ip: socket.handshake.address
    });

    // 发送连接确认
    socket.emit('connection:established', {
      socketId: socket.id,
      timestamp: Date.now()
    });
  }

  handleDisconnect(socket) {
    const conn = this.connections.get(socket.id);
    if (conn) {
      conn.disconnectedAt = Date.now();
      // 保留一段时间用于重连
      setTimeout(() => {
        this.connections.delete(socket.id);
        this.rateLimiter.delete(socket.id);
      }, 60000); // 1分钟后清理
    }
  }

  checkRateLimit(socketId) {
    const now = Date.now();
    const limit = this.rateLimiter.get(socketId);
    
    if (!limit) {
      this.rateLimiter.set(socketId, { count: 1, windowStart: now });
      return true;
    }

    // 10秒窗口
    if (now - limit.windowStart > 10000) {
      limit.count = 1;
      limit.windowStart = now;
      return true;
    }

    limit.count++;
    return limit.count <= 5; // 10秒内最多5次连接
  }

  // 心跳检测
  startHeartbeat() {
    setInterval(() => {
      const now = Date.now();
      this.connections.forEach((conn, socketId) => {
        if (now - conn.lastPing > 30000) { // 30秒无响应
          const socket = this.io.sockets.sockets.get(socketId);
          if (socket) {
            socket.disconnect(true);
          }
        }
      });
    }, 10000);
  }
}

module.exports = ConnectionManager;
```

### 3.5 后端 package.json

```json
{
  "name": "silk-road-server",
  "version": "1.0.0",
  "description": "丝绸之路多人游戏服务器",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.7.2",
    "cors": "^2.8.5",
    "uuid": "^9.0.0",
    "lodash": "^4.17.21",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.1",
    "jest": "^29.6.2"
  }
}
```

---

## 4. 前端实现

### 4.1 网络管理器 (src/modules/network/network-manager.js)

```javascript
import { io } from 'socket.io-client';

class NetworkManager {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.eventHandlers = new Map();
    this.pendingActions = [];
  }

  // 连接到服务器
  connect(serverUrl = 'http://localhost:3000') {
    return new Promise((resolve, reject) => {
      this.socket = io(serverUrl, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000
      });

      // 连接成功
      this.socket.on('connect', () => {
        console.log('已连接到服务器:', this.socket.id);
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.processPendingActions();
        this.emit('network:connected', { socketId: this.socket.id });
        resolve();
      });

      // 连接错误
      this.socket.on('connect_error', (error) => {
        console.error('连接错误:', error);
        this.emit('network:error', { error });
        reject(error);
      });

      // 断开连接
      this.socket.on('disconnect', (reason) => {
        console.log('断开连接:', reason);
        this.isConnected = false;
        this.emit('network:disconnected', { reason });
      });

      // 重连
      this.socket.on('reconnect', (attemptNumber) => {
        console.log('重连成功，尝试次数:', attemptNumber);
        this.isConnected = true;
        this.emit('network:reconnected', { attemptNumber });
      });

      // 服务器事件处理
      this.setupServerEvents();
    });
  }

  // 设置服务器事件监听
  setupServerEvents() {
    // 连接确认
    this.socket.on('connection:established', (data) => {
      this.emit('connection:established', data);
    });

    // 房间事件
    this.socket.on('room:created', (data) => this.emit('room:created', data));
    this.socket.on('room:joined', (data) => this.emit('room:joined', data));
    this.socket.on('room:left', (data) => this.emit('room:left', data));
    this.socket.on('room:players', (data) => this.emit('room:players', data));
    this.socket.on('room:player:joined', (data) => this.emit('room:player:joined', data));
    this.socket.on('room:player:left', (data) => this.emit('room:player:left', data));
    this.socket.on('room:error', (data) => this.emit('room:error', data));

    // 游戏事件
    this.socket.on('game:started', (data) => this.emit('game:started', data));
    this.socket.on('game:ended', (data) => this.emit('game:ended', data));
    this.socket.on('game:state:full', (data) => this.emit('game:state:full', data));
    this.socket.on('game:action:result', (data) => this.emit('game:action:result', data));
    this.socket.on('game:player:moved', (data) => this.emit('game:player:moved', data));
    this.socket.on('game:player:traded', (data) => this.emit('game:player:traded', data));
    this.socket.on('game:player:modeChanged', (data) => this.emit('game:player:modeChanged', data));
    this.socket.on('game:turn:changed', (data) => this.emit('game:turn:changed', data));
    this.socket.on('game:event', (data) => this.emit('game:event', data));
    this.socket.on('game:chat:message', (data) => this.emit('game:chat:message', data));
    this.socket.on('game:error', (data) => this.emit('game:error', data));
  }

  // 发送房间动作
  createRoom(playerName, options = {}) {
    this.emitToServer('room:create', {
      playerName,
      maxPlayers: options.maxPlayers || 4,
      password: options.password || null
    });
  }

  joinRoom(roomId, playerName, password = null) {
    this.emitToServer('room:join', { roomId, playerName, password });
  }

  leaveRoom() {
    this.emitToServer('room:leave', {});
  }

  getRoomList() {
    this.emitToServer('room:list', {});
  }

  toggleReady(isReady) {
    this.emitToServer('room:toggleReady', { isReady });
  }

  // 发送游戏动作
  startGame(gameConfig) {
    this.emitToServer('game:start', { gameConfig });
  }

  rollDice() {
    this.emitToServer('game:action', { action: 'rollDice', data: {} });
  }

  move(position, positionType) {
    this.emitToServer('game:action', {
      action: 'move',
      data: { position, positionType }
    });
  }

  trade(sourceId, targetId, quantity, result) {
    this.emitToServer('game:action', {
      action: 'trade',
      data: { sourceId, targetId, quantity, result }
    });
  }

  endTurn() {
    this.emitToServer('game:action', { action: 'endTurn', data: {} });
  }

  toggleMode() {
    this.emitToServer('game:action', { action: 'toggleMode', data: {} });
  }

  sendChat(message) {
    this.emitToServer('game:action', {
      action: 'chat',
      data: { message }
    });
  }

  requestFullState() {
    this.emitToServer('game:sync:request', {});
  }

  // 内部方法
  emitToServer(event, data) {
    if (!this.isConnected) {
      // 缓存动作，连接后发送
      this.pendingActions.push({ event, data });
      console.log('动作已缓存，等待连接:', event);
      return;
    }
    this.socket.emit(event, data);
  }

  processPendingActions() {
    while (this.pendingActions.length > 0) {
      const { event, data } = this.pendingActions.shift();
      this.socket.emit(event, data);
    }
  }

  // 事件系统
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
  }

  off(event, handler) {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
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
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

// 单例导出
export const networkManager = new NetworkManager();
export default NetworkManager;
```

### 4.2 联机游戏适配器 (src/modules/network/multiplayer-adapter.js)

```javascript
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
      // 可以显示错误提示
    });
  }

  // 连接到服务器
  async connect(serverUrl) {
    try {
      await networkManager.connect(serverUrl);
      return true;
    } catch (error) {
      console.error('连接失败:', error);
      return false;
    }
  }

  // 创建房间
  createRoom(playerName, options) {
    networkManager.createRoom(playerName, options);
  }

  // 加入房间
  joinRoom(roomId, playerName, password) {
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

  // 游戏开始
  handleGameStarted(data) {
    // 同步游戏状态
    this.syncGameState(data.gameState);
    
    // 找到本地玩家的索引
    this.localPlayerIndex = data.players.findIndex(p => p.id === this.playerId);
    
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

  // 检查是否是当前玩家的回合
  isMyTurn() {
    return this.gameState.currentPlayerIndex === this.localPlayerIndex;
  }

  // 获取本地玩家
  getLocalPlayer() {
    return this.gameState.players[this.localPlayerIndex];
  }

  // 事件系统
  on(event, handler) {
    if (!this.eventHandlers) {
      this.eventHandlers = new Map();
    }
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
  }

  emit(event, data) {
    if (!this.eventHandlers) return;
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  // 断开连接
  disconnect() {
    networkManager.disconnect();
    this.isMultiplayer = false;
    this.roomId = null;
    this.playerId = null;
  }
}

export default MultiplayerAdapter;
```

### 4.3 修改现有的游戏逻辑以支持联机

需要在现有的 `interactive-map-v4.html` 中添加联机模式支持：

```javascript
// 在现有的 <script type="module"> 中添加：

import MultiplayerAdapter from './src/modules/network/multiplayer-adapter.js';

// 全局变量
let multiplayerAdapter = null;
let isMultiplayerMode = false;

// 初始化联机模式
async function initMultiplayerMode(serverUrl = 'http://localhost:3000') {
  multiplayerAdapter = new MultiplayerAdapter(gameState);
  
  const connected = await multiplayerAdapter.connect(serverUrl);
  if (!connected) {
    addLog('无法连接到服务器，切换到单机模式', 'error');
    return false;
  }
  
  isMultiplayerMode = true;
  
  // 设置事件监听
  setupMultiplayerEvents();
  
  return true;
}

// 设置联机事件
function setupMultiplayerEvents() {
  // 房间创建/加入
  multiplayerAdapter.on('room:created', (data) => {
    addLog(`房间创建成功: ${data.roomId}`, 'system');
    showRoomLobby(data.roomId);
  });
  
  multiplayerAdapter.on('room:joined', (data) => {
    addLog(`加入房间: ${data.roomId}`, 'system');
    showRoomLobby(data.roomId, data.players);
  });
  
  // 游戏开始
  multiplayerAdapter.on('game:started', (data) => {
    addLog('游戏开始！', 'system');
    // 隐藏房间大厅，显示游戏
    hideRoomLobby();
    // 同步玩家信息
    updatePlayerInfoDisplay(gameState);
    renderMap(gameState);
  });
  
  // 玩家移动
  multiplayerAdapter.on('game:player:moved', (data) => {
    addLog(`${data.playerState.name} 移动了`, 'move');
    renderMap(gameState);
  });
  
  // 回合切换
  multiplayerAdapter.on('game:turn:changed', (data) => {
    addLog(`轮到 ${data.nextPlayerName} 的回合`, 'system');
    updateUI();
    
    // 如果是本地玩家的回合，显示提示
    if (multiplayerAdapter.isMyTurn()) {
      showTurnNotification('轮到你了！');
    }
  });
  
  // 动作结果
  multiplayerAdapter.on('game:action:result', (data) => {
    updateUI();
    renderMap(gameState);
  });
}

// 修改现有的 rollDice 函数
window.rollDice = function() {
  if (isMultiplayerMode) {
    // 检查是否是当前玩家的回合
    if (!multiplayerAdapter.isMyTurn()) {
      addLog('不是你的回合', 'error');
      return;
    }
    multiplayerAdapter.rollDice();
    return;
  }
  
  // 原有的单机逻辑...
};

// 修改现有的 endTurn 函数
window.endTurn = function() {
  if (isMultiplayerMode) {
    if (!multiplayerAdapter.isMyTurn()) {
      addLog('不是你的回合', 'error');
      return;
    }
    multiplayerAdapter.endTurn();
    return;
  }
  
  // 原有的单机逻辑...
};

// 添加房间大厅UI
function showRoomLobby(roomId, players = []) {
  // 实现房间大厅界面
  const lobbyHtml = `
    <div id="roomLobby" class="modal-overlay">
      <div class="modal-content">
        <h2>房间: ${roomId}</h2>
        <div id="playerList">
          ${players.map(p => `<div>${p.name} ${p.isHost ? '(房主)' : ''}</div>`).join('')}
        </div>
        <button onclick="startMultiplayerGame()" id="startGameBtn" style="display:none;">开始游戏</button>
        <button onclick="leaveRoom()">离开房间</button>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', lobbyHtml);
}

function hideRoomLobby() {
  const lobby = document.getElementById('roomLobby');
  if (lobby) lobby.remove();
}

// 开始联机游戏
window.startMultiplayerGame = function() {
  if (multiplayerAdapter && multiplayerAdapter.isHost) {
    multiplayerAdapter.startGame({
      maxTurns: 50,
      winCondition: 'richest'
    });
  }
};

// 离开房间
window.leaveRoom = function() {
  if (multiplayerAdapter) {
    multiplayerAdapter.disconnect();
    hideRoomLobby();
  }
};
```

---

## 5. 通信协议

### 5.1 客户端 → 服务器

| 事件 | 参数 | 说明 |
|------|------|------|
| `room:create` | `{ playerName, maxPlayers, password }` | 创建房间 |
| `room:join` | `{ roomId, playerName, password }` | 加入房间 |
| `room:leave` | - | 离开房间 |
| `room:list` | - | 获取房间列表 |
| `game:start` | `{ gameConfig }` | 开始游戏 |
| `game:action` | `{ action, data }` | 游戏动作 |
| `game:sync:request` | - | 请求完整状态 |

### 5.2 服务器 → 客户端

| 事件 | 数据 | 说明 |
|------|------|------|
| `connection:established` | `{ socketId, timestamp }` | 连接确认 |
| `room:created` | `{ roomId, playerId, isHost }` | 房间创建成功 |
| `room:joined` | `{ roomId, playerId, players }` | 加入房间成功 |
| `room:players` | `{ players }` | 玩家列表更新 |
| `game:started` | `{ gameState, players }` | 游戏开始 |
| `game:action:result` | `{ action, playerId, result }` | 动作结果 |
| `game:player:moved` | `{ playerId, position }` | 玩家移动 |
| `game:turn:changed` | `{ currentPlayerIndex, turn }` | 回合切换 |
| `game:ended` | `{ winner, stats }` | 游戏结束 |
| `game:error` | `{ message }` | 错误消息 |

---

## 6. 数据同步策略

### 6.1 同步模式

**关键状态（即时同步）**
- 玩家移动位置
- 交易执行
- 回合切换
- 游戏开始/结束

**非关键状态（批量同步）**
- 游戏日志
- 玩家在线状态
- UI 更新提示

### 6.2 状态验证

服务器端验证逻辑：
```javascript
// 移动验证示例
validateMove(player, from, to, gameState) {
  // 1. 检查是否是当前玩家的回合
  if (gameState.currentPlayerIndex !== player.index) {
    return { valid: false, reason: '不是你的回合' };
  }
  
  // 2. 检查行动力
  if (player.actionPoints <= 0) {
    return { valid: false, reason: '没有行动力' };
  }
  
  // 3. 检查移动距离
  const distance = calculateDistance(from, to);
  if (distance > player.actionPoints) {
    return { valid: false, reason: '超出移动范围' };
  }
  
  // 4. 检查路径是否可达
  if (!isPathReachable(from, to, player.mode)) {
    return { valid: false, reason: '路径不可达' };
  }
  
  return { valid: true };
}
```

---

## 7. 实现步骤

### 第一阶段：基础服务器（预计 2-3 天）

1. **搭建 Node.js 服务器**
   ```bash
   mkdir server
   cd server
   npm init -y
   npm install express socket.io cors uuid lodash
   ```

2. **实现房间管理**
   - 创建/加入/离开房间
   - 玩家列表管理
   - 房间状态管理

3. **实现基础游戏同步**
   - 游戏开始/结束
   - 回合切换
   - 简单的动作转发

### 第二阶段：前端适配（预计 3-4 天）

1. **创建网络模块**
   - NetworkManager 类
   - MultiplayerAdapter 类

2. **修改现有游戏逻辑**
   - 检测联机/单机模式
   - 动作路由（本地/远程）
   - 状态同步

3. **添加联机 UI**
   - 房间大厅界面
   - 连接状态显示
   - 玩家列表

### 第三阶段：高级功能（预计 2-3 天）

1. **断线重连**
   - 自动重连机制
   - 状态恢复
   - 超时处理

2. **聊天系统**
   - 房间内聊天
   - 表情支持
   - 历史记录

3. **观战模式**
   - 观察者加入
   - 延迟同步

### 第四阶段：测试优化（预计 2-3 天）

1. **功能测试**
   - 多浏览器测试
   - 网络延迟测试
   - 断线场景测试

2. **性能优化**
   - 数据压缩
   - 消息合并
   - 节流控制

3. **部署准备**
   - 环境配置
   - 监控日志
   - 异常处理

---

## 8. 文件结构

```
silk_road/
├── server/                          # 后端服务器
│   ├── server.js                   # 主入口
│   ├── package.json                # 后端依赖
│   ├── .env                        # 环境配置
│   ├── modules/
│   │   ├── room-manager.js         # 房间管理
│   │   ├── game-sync.js            # 游戏同步
│   │   ├── connection-manager.js   # 连接管理
│   │   └── game-logic.js           # 游戏逻辑验证
│   ├── utils/
│   │   ├── validator.js            # 数据验证
│   │   └── logger.js               # 日志工具
│   └── config/
│       └── default.js              # 配置文件
│
├── src/
│   ├── modules/
│   │   ├── game-state.js           # 现有
│   │   ├── player-manager.js       # 现有
│   │   ├── map-renderer.js         # 现有
│   │   ├── trade-system.js         # 现有
│   │   └── network/                # 新增
│   │       ├── network-manager.js  # 网络连接
│   │       ├── multiplayer-adapter.js # 游戏适配
│   │       └── room-client.js      # 房间客户端
│   ├── components/                 # UI组件（可选）
│   └── utils/
│       └── event-emitter.js        # 事件总线
│
├── multiplayer.html                # 联机版游戏页面
├── interactive-map-v4.html         # 现有单机版
├── package.json                    # 前端依赖（新增 socket.io-client）
└── docs/
    └── MULTIPLAYER_IMPLEMENTATION_PLAN.md  # 本文档
```

---

## 9. API 接口文档

### 9.1 REST API（可选，用于房间列表等）

```
GET  /api/rooms           # 获取公开房间列表
GET  /api/rooms/:id       # 获取房间详情
POST /api/rooms           # 创建房间
```

### 9.2 WebSocket 事件详细说明

详见第5节通信协议。

---

## 10. 部署指南

### 10.1 开发环境

```bash
# 1. 启动后端
cd server
npm install
npm run dev

# 2. 启动前端（使用任意静态服务器）
cd ..
npx serve . -p 8080

# 3. 访问
http://localhost:8080/multiplayer.html
```

### 10.2 生产环境

```bash
# 1. 构建前端（如果使用构建工具）
npm run build

# 2. 配置环境变量
export NODE_ENV=production
export PORT=3000

# 3. 启动服务器
cd server
npm start

# 4. 使用 PM2 管理（推荐）
npm install -g pm2
pm2 start server.js --name "silk-road-server"
```

### 10.3 Docker 部署

```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --only=production
COPY server/ ./
EXPOSE 3000
CMD ["node", "server.js"]
```

```yaml
# docker-compose.yml
version: '3'
services:
  silk-road-server:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: always
```

---

## 11. 测试计划

### 11.1 单元测试

```javascript
// 示例：房间管理器测试
describe('RoomManager', () => {
  test('should create room', () => {
    const room = roomManager.createRoom(socket, { playerName: 'Test' });
    expect(room.id).toBeDefined();
    expect(room.players.size).toBe(1);
  });
  
  test('should not allow more than max players', () => {
    // 测试房间人数限制
  });
});
```

### 11.2 集成测试

- 完整游戏流程测试
- 多客户端并发测试
- 断线重连测试

### 11.3 性能测试

- 并发连接测试（100+ 房间）
- 消息延迟测试
- 内存占用监控

---

## 12. 注意事项

### 12.1 安全性

1. **输入验证**：所有客户端输入必须在服务器端验证
2. **速率限制**：防止消息洪水攻击
3. **CORS 配置**：生产环境限制允许的域名
4. **敏感信息**：不要在前端暴露服务器配置

### 12.2 性能优化

1. **数据压缩**：大型状态更新使用压缩
2. **增量更新**：只传输变化的数据
3. **节流控制**：限制高频操作的发送频率
4. **连接池**：合理管理 WebSocket 连接

### 12.3 兼容性

1. **降级方案**：WebSocket 不可用时显示提示
2. **浏览器支持**：Chrome, Firefox, Safari, Edge 最新版
3. **移动端**：触摸事件适配（未来扩展）

### 12.4 调试技巧

```javascript
// 启用 Socket.io 调试
localStorage.debug = 'socket.io-client:socket';

// 网络延迟模拟
networkManager.socket.on('connect', () => {
  // 模拟 100ms 延迟
  const emit = networkManager.socket.emit;
  networkManager.socket.emit = function(...args) {
    setTimeout(() => emit.apply(this, args), 100);
  };
});
```

---

## 13. 后续扩展建议

1. **好友系统**：添加好友、邀请对战
2. **排行榜**：全球排名、赛季统计
3. **观战系统**：支持实时观战和回放
4. **AI 托管**：玩家离线时由 AI 代管
5. **语音聊天**：集成 WebRTC 语音

---

## 14. 总结

本方案提供了一个完整的 WebSocket 实时联机实现计划，包括：

- ✅ 主机模式服务器架构（防作弊）
- ✅ 完整的房间管理系统
- ✅ 实时状态同步机制
- ✅ 断线重连支持
- ✅ 详细的前后端代码示例
- ✅ 完整的 API 文档
- ✅ 部署和测试指南

预计总开发时间：**9-13 天**（单人开发）

如需开始实现，请告诉我，我将立即开始编写具体的代码文件！