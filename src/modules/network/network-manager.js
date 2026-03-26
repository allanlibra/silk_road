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
    this.socket.on('room:host:transferred', (data) => this.emit('room:host:transferred', data));
    this.socket.on('room:list', (data) => this.emit('room:list', data));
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
    console.log('NetworkManager: joinRoom called', { roomId, playerName, password });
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