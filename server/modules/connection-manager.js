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