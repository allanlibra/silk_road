#!/usr/bin/env node

/**
 * 自动开始游戏功能测试脚本
 * 模拟两个玩家加入房间并准备，验证倒计时功能
 */

// 使用CommonJS语法，因为服务器使用CommonJS
const io = require('socket.io-client');

const SERVER_URL = 'http://localhost:3000';
const PLAYER1_NAME = '测试玩家1';
const PLAYER2_NAME = '测试玩家2';

let player1Socket = null;
let player2Socket = null;
let roomId = null;

// 创建玩家1
function createPlayer1() {
  return new Promise((resolve) => {
    player1Socket = io(SERVER_URL);
    
    player1Socket.on('connect', () => {
      console.log('✅ 玩家1已连接到服务器');
      
      player1Socket.on('room:created', (data) => {
        console.log(`✅ 玩家1创建房间成功: ${data.roomId}`);
        roomId = data.roomId;
        resolve(roomId);
      });
      
      // 监听自动开始事件
      player1Socket.on('room:autoStart', (data) => {
        console.log(`⏰ 玩家1收到自动开始倒计时:`, data);
        console.log(`  倒计时: ${data.countdown}秒`);
        console.log(`  消息: ${data.message}`);
      });
      
      // 监听游戏开始事件
      player1Socket.on('game:started', (data) => {
        console.log(`🎮 玩家1收到游戏开始事件`);
        console.log(`  玩家数量: ${data.gameState?.players?.length || 0}`);
        console.log(`  当前回合: ${data.gameState?.turn || 1}`);
      });
      
      // 创建房间
      player1Socket.emit('createRoom', {
        playerName: PLAYER1_NAME,
        maxPlayers: 4
      });
    });
    
    player1Socket.on('connect_error', (error) => {
      console.error('❌ 玩家1连接错误:', error.message);
      resolve(null);
    });
  });
}

// 创建玩家2并加入房间
function createPlayer2(roomId) {
  return new Promise((resolve) => {
    if (!roomId) {
      console.error('❌ 房间ID无效');
      resolve(false);
      return;
    }
    
    player2Socket = io(SERVER_URL);
    
    player2Socket.on('connect', () => {
      console.log('✅ 玩家2已连接到服务器');
      
      player2Socket.on('room:joined', (data) => {
        console.log(`✅ 玩家2加入房间成功: ${data.roomId}`);
      });
      
      // 监听自动开始事件
      player2Socket.on('room:autoStart', (data) => {
        console.log(`⏰ 玩家2收到自动开始倒计时:`, data);
        console.log(`  倒计时: ${data.countdown}秒`);
        console.log(`  消息: ${data.message}`);
      });
      
      // 监听游戏开始事件
      player2Socket.on('game:started', (data) => {
        console.log(`🎮 玩家2收到游戏开始事件`);
        console.log(`  玩家数量: ${data.gameState?.players?.length || 0}`);
        console.log(`  当前回合: ${data.gameState?.turn || 1}`);
      });
      
      // 监听玩家列表更新
      player2Socket.on('room:players', (data) => {
        console.log(`👥 玩家列表更新: ${data.players.length} 名玩家`);
        data.players.forEach(p => {
          console.log(`  ${p.name} ${p.isHost ? '👑' : ''} ${p.isReady ? '✅' : '❌'}`);
        });
      });
      
      // 加入房间
      player2Socket.emit('joinRoom', {
        roomId: roomId,
        playerName: PLAYER2_NAME
      });
      
      setTimeout(() => {
        resolve(true);
      }, 1000);
    });
    
    player2Socket.on('connect_error', (error) => {
      console.error('❌ 玩家2连接错误:', error.message);
      resolve(false);
    });
  });
}

// 玩家1准备
function player1Ready() {
  return new Promise((resolve) => {
    console.log('🔄 玩家1点击准备...');
    player1Socket.emit('toggleReady', true);
    setTimeout(() => resolve(true), 500);
  });
}

// 玩家2准备
function player2Ready() {
  return new Promise((resolve) => {
    console.log('🔄 玩家2点击准备...');
    player2Socket.emit('toggleReady', true);
    setTimeout(() => resolve(true), 500);
  });
}

// 主测试函数
async function runTest() {
  console.log('🚀 开始自动开始游戏功能测试');
  console.log('='.repeat(50));
  
  // 步骤1: 玩家1创建房间
  console.log('\n📝 步骤1: 玩家1创建房间');
  const roomId = await createPlayer1();
  if (!roomId) {
    console.error('❌ 创建房间失败');
    cleanup();
    return;
  }
  
  // 等待房间创建
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 步骤2: 玩家2加入房间
  console.log('\n📝 步骤2: 玩家2加入房间');
  const joined = await createPlayer2(roomId);
  if (!joined) {
    console.error('❌ 玩家2加入房间失败');
    cleanup();
    return;
  }
  
  // 等待玩家加入
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // 步骤3: 玩家1准备
  console.log('\n📝 步骤3: 玩家1准备');
  await player1Ready();
  
  // 步骤4: 玩家2准备
  console.log('\n📝 步骤4: 玩家2准备');
  await player2Ready();
  
  console.log('\n⏳ 等待服务器检测所有玩家准备状态...');
  console.log('预期: 服务器应该发送 room:autoStart 事件，然后5秒后发送 game:started 事件');
  
  // 等待10秒，观察事件
  console.log('\n👀 观察10秒内的服务器事件...');
  for (let i = 1; i <= 10; i++) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log(`⏱️  已等待 ${i} 秒...`);
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ 测试完成');
  
  // 清理
  cleanup();
}

// 清理资源
function cleanup() {
  console.log('\n🧹 清理资源...');
  if (player1Socket) {
    player1Socket.disconnect();
    console.log('✅ 玩家1已断开连接');
  }
  if (player2Socket) {
    player2Socket.disconnect();
    console.log('✅ 玩家2已断开连接');
  }
  console.log('🎉 测试结束');
  process.exit(0);
}

// 运行测试
runTest().catch(error => {
  console.error('❌ 测试失败:', error);
  cleanup();
});

// 处理Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n🛑 用户中断测试');
  cleanup();
});