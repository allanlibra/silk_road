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

// API路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../multiplayer.html'));
});

app.get('/single', (req, res) => {
  res.sendFile(path.join(__dirname, '../interactive-map-v4.html'));
});

app.get('/multiplayer', (req, res) => {
  res.sendFile(path.join(__dirname, '../multiplayer.html'));
});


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
  socket.on('room:toggleReady', (data) => roomManager.toggleReady(socket, data.isReady));
  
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