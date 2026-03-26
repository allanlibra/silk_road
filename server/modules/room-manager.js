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
    
    // 广播房间列表更新给所有客户端
    this.broadcastRoomList();
    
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
      // 广播房间列表更新
      this.broadcastRoomList();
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
      
      // 检查是否所有玩家都准备且人数达到上限
      this.checkAutoStartGame(roomId);
    }
  }

  // 检查是否自动开始游戏
  checkAutoStartGame(roomId) {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'waiting') return;
    
    const players = Array.from(room.players.values());
    const allReady = players.length >= 2 && players.every(p => p.isReady);
    const maxPlayersReached = players.length === room.maxPlayers;
    
    // 当所有玩家都准备时，无论是否达到上限，都允许开始游戏
    if (allReady) {
      console.log(`房间 ${roomId} 所有玩家已准备，5秒后自动开始游戏`);
      console.log(`房间 ${roomId} 玩家列表:`, players.map(p => ({ name: p.name, isReady: p.isReady })));
      
      // 通知所有玩家即将自动开始游戏
      console.log(`发送 room:autoStart 事件到房间 ${roomId}，玩家数量: ${players.length}`);
      this.io.to(roomId).emit('room:autoStart', {
        countdown: 5,
        message: '所有玩家已准备，5秒后自动开始游戏',
        roomId: roomId,
        playerCount: players.length
      });
      
      // 5秒后自动开始游戏
      setTimeout(() => {
        this.autoStartGame(roomId);
      }, 5000);
    } else {
      console.log(`房间 ${roomId} 玩家准备状态:`, players.map(p => ({ name: p.name, isReady: p.isReady })));
      console.log(`房间 ${roomId} 所有玩家已准备: ${allReady}, 需要至少2人: ${players.length >= 2}`);
    }
  }

        // 自动开始游戏
        autoStartGame(roomId) {
            const room = this.rooms.get(roomId);
            if (!room || room.status !== 'waiting') return;
            
            const players = Array.from(room.players.values());
            const allReady = players.length >= 2 && players.every(p => p.isReady);
            
            if (allReady) {
                console.log(`房间 ${roomId} 自动开始游戏 (${players.length}/${room.maxPlayers} 玩家)`);
                
                // 获取房主的socket
                const hostSocket = this.io.sockets.sockets.get(room.hostId);
                if (!hostSocket) {
                    console.error(`房主 ${room.hostId} 已断开连接，尝试寻找新的房主`);
                    
                    // 寻找新的房主
                    const newHost = players.find(p => p.id !== room.hostId);
                    if (!newHost) {
                        console.error(`房间 ${roomId} 没有其他玩家，无法开始游戏`);
                        return;
                    }
                    
                    // 更新房主
                    room.hostId = newHost.id;
                    newHost.isHost = true;
                    console.log(`房主已转移给 ${newHost.name} (${newHost.id})`);
                    
                    // 广播房主转移
                    this.io.to(roomId).emit('room:host:transferred', {
                        newHostId: newHost.id,
                        newHostName: newHost.name
                    });
                    
                    // 使用新的房主socket
                    const newHostSocket = this.io.sockets.sockets.get(newHost.id);
                    if (!newHostSocket) {
                        console.error(`新房主 ${newHost.id} 也已断开连接`);
                        return;
                    }
                    
                    // 通过新房主开始游戏 - 发送给所有玩家
                    this.io.to(roomId).emit('game:started', {
                        gameState: {
                            players: players.map(p => ({
                                id: p.id,
                                name: p.name,
                                position: '长安',
                                positionType: 'city',
                                mode: 'camel',
                                silver: 100,
                                cargo: [],
                                actionPoints: 0,
                                maxActionPoints: 0,
                                hasRolledDiceThisTurn: false,
                                hasTradedThisTurn: false
                            })),
                            currentPlayerIndex: 0,
                            turn: 1
                        }
                    });
                    return;
                }
                
                // 房主在线，正常开始游戏 - 发送给所有玩家
                this.io.to(roomId).emit('game:started', {
                    gameState: {
                        players: players.map(p => ({
                            id: p.id,
                            name: p.name,
                            position: '长安',
                            positionType: 'city',
                            mode: 'camel',
                            silver: 100,
                            cargo: [],
                            actionPoints: 0,
                            maxActionPoints: 0,
                            hasRolledDiceThisTurn: false,
                            hasTradedThisTurn: false
                        })),
                        currentPlayerIndex: 0,
                        turn: 1
                    }
                });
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

  // 广播房间列表给所有客户端
  broadcastRoomList() {
    const availableRooms = Array.from(this.rooms.values())
      .filter(r => r.status === 'waiting' && !r.password)
      .map(r => ({
        id: r.id,
        playerCount: r.players.size,
        maxPlayers: r.maxPlayers,
        hasPassword: !!r.password
      }));
    
    this.io.emit('room:list', { rooms: availableRooms });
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