// PlayerManager 模块 - 玩家管理
// 负责玩家生命周期、回合管理、状态更新等

import { createPlayer, PLAYER_COLORS, PLAYER_NAMES } from './game-state.js';

// 玩家管理器配置
export const PLAYER_CONFIG = {
    MAX_PLAYERS: 4,
    INITIAL_SILVER: 50,
    MAX_CARGO_SLOTS: 8,
    STARTING_CARGO_SLOTS: 4,
};

// 玩家管理器状态
let playerManager = {
    players: [],
    currentPlayerIndex: 0,
    totalTurns: 1,
};

// 初始化玩家管理器
export function initPlayerManager() {
    playerManager = {
        players: [],
        currentPlayerIndex: 0,
        totalTurns: 1,
    };
    console.log('玩家管理器初始化完成');
}

// 获取玩家管理器状态
export function getPlayerManagerState() {
    return { ...playerManager };
}

// 开始多人游戏
export function startGameWithPlayers(playerCount) {
    // 验证玩家数量
    const numPlayers = Math.max(1, Math.min(PLAYER_CONFIG.MAX_PLAYERS, playerCount));
    
    // 初始化玩家数组
    playerManager.players = [];
    for (let i = 0; i < numPlayers; i++) {
        const player = createPlayer(
            i,
            PLAYER_NAMES[i] || `玩家${i + 1}`,
            PLAYER_COLORS[i] || generateRandomColor()
        );
        
        // 设置初始白银
        player.silver = PLAYER_CONFIG.INITIAL_SILVER;
        
        // 生成初始交易卡
        player.tradeCards = generateInitialTradeCards();
        
        playerManager.players.push(player);
    }
    
    // 重置游戏状态
    playerManager.currentPlayerIndex = 0;
    playerManager.totalTurns = 1;
    
    console.log(`${numPlayers}人游戏开始`);
    return playerManager.players;
}

// 获取当前玩家
export function getCurrentPlayer() {
    if (playerManager.players.length === 0) return null;
    return playerManager.players[playerManager.currentPlayerIndex];
}

// 获取所有玩家
export function getAllPlayers() {
    return [...playerManager.players];
}

// 根据ID获取玩家
export function getPlayerById(playerId) {
    return playerManager.players.find(player => player.id === playerId);
}

// 根据索引获取玩家
export function getPlayerByIndex(index) {
    return playerManager.players[index];
}

// 获取当前玩家索引
export function getCurrentPlayerIndex() {
    return playerManager.currentPlayerIndex;
}

// 获取玩家数量
export function getPlayerCount() {
    return playerManager.players.length;
}

// 切换到下一个玩家
export function switchToNextPlayer() {
    if (playerManager.players.length === 0) return null;
    
    // 结束当前玩家回合
    const currentPlayer = getCurrentPlayer();
    if (currentPlayer) {
        endPlayerTurn(currentPlayer);
    }
    
    // 切换到下一个玩家
    playerManager.currentPlayerIndex = (playerManager.currentPlayerIndex + 1) % playerManager.players.length;
    
    // 如果回到第一个玩家，增加总回合数
    if (playerManager.currentPlayerIndex === 0) {
        playerManager.totalTurns++;
    }
    
    // 开始新玩家回合
    const newPlayer = getCurrentPlayer();
    if (newPlayer) {
        startPlayerTurn(newPlayer);
    }
    
    return newPlayer;
}

// 开始玩家回合
export function startPlayerTurn(player) {
    if (!player) return;

    // 重置回合状态
    player.hasRolledDiceThisTurn = false;
    player.hasTradedThisTurn = false;
    player.hasMovedThisTurn = false;
    player.isMoving = false;
    player.selectedPath = null;
    
    // 应用季节惩罚（如果有）
    if (player.nextTurnActionPenalty && player.nextTurnActionPenalty > 0) {
        console.log(`玩家 ${player.name} 受到季节影响，行动力-${player.nextTurnActionPenalty}`);
        player.nextTurnActionPenalty = 0;
    }
    
    console.log(`开始 ${player.name} 的回合`);
}

// 结束玩家回合
export function endPlayerTurn(player) {
    if (!player) return;
    
    // 重置行动力
    player.actionPoints = 0;
    player.maxActionPoints = 0;
    player.isMoving = false;
    player.selectedPath = null;
    
    // 重置交易标记
    player.hasTradedThisTurn = false;
    
    console.log(`结束 ${player.name} 的回合`);
}

// 为玩家设置起始位置
export function setPlayerStartingPositions(availableCities) {
    const cities = [...availableCities];
    
    playerManager.players.forEach(player => {
        if (cities.length > 0) {
            const randomIndex = Math.floor(Math.random() * cities.length);
            const startCity = cities.splice(randomIndex, 1)[0];
            player.position = startCity.id;
            player.positionType = 'city';
        }
    });
}

// 更新玩家信息显示
export function updatePlayerInfoDisplay(gameState) {
    const currentPlayerDisplay = document.getElementById('currentPlayerDisplay');
    const currentPlayer = getCurrentPlayer();
    
    if (currentPlayerDisplay && currentPlayer) {
        currentPlayerDisplay.textContent = currentPlayer.name;
        currentPlayerDisplay.style.color = currentPlayer.color;
    }
}

// 更新玩家回合信息
export function updateTurnInfoDisplay() {
    const turnInfoElement = document.getElementById('turnInfo');
    if (turnInfoElement) {
        turnInfoElement.textContent = `第 ${playerManager.totalTurns} 回合，玩家 ${getCurrentPlayer()?.name || '-'} 行动`;
    }
}

// 获取玩家货舱状态
export function getPlayerCargoState(player) {
    if (!player) return { cargo: [], silver: 0, cargoCount: 0 };
    
    // 统计货物类型
    const cargoStats = {};
    player.cargo.forEach(item => {
        cargoStats[item.id] = (cargoStats[item.id] || 0) + 1;
    });
    
    return {
        cargo: player.cargo,
        silver: player.silver,
        cargoCount: player.cargo.length,
        cargoStats,
    };
}

// 添加货物到玩家
export function addCargoToPlayer(player, cargoId, amount = 1) {
    if (!player || amount <= 0) return false;
    
    // 检查货舱空间
    if (player.cargo.length + amount > PLAYER_CONFIG.MAX_CARGO_SLOTS) {
        console.warn(`货舱空间不足，需要 ${amount} 个空位，当前只有 ${PLAYER_CONFIG.MAX_CARGO_SLOTS - player.cargo.length} 个`);
        return false;
    }
    
    // 添加货物
    for (let i = 0; i < amount; i++) {
        player.cargo.push({ id: cargoId });
    }
    
    return true;
}

// 从玩家移除货物
export function removeCargoFromPlayer(player, cargoId, amount = 1) {
    if (!player || amount <= 0) return 0;
    
    let removed = 0;
    player.cargo = player.cargo.filter(item => {
        if (removed < amount && item.id === cargoId) {
            removed++;
            return false; // 移除这个货物
        }
        return true; // 保留这个货物
    });
    
    return removed;
}

// 获取玩家指定货物数量
export function getPlayerCargoCount(player, cargoId) {
    if (!player) return 0;
    
    if (cargoId === 'silver') {
        return player.silver;
    }
    
    return player.cargo.filter(item => item.id === cargoId).length;
}

// 更新玩家白银数量
export function updatePlayerSilver(player, amount) {
    if (!player) return;
    
    player.silver = Math.max(0, player.silver + amount);
}

// 检查玩家是否可以交易
export function canPlayerTrade(player) {
    if (!player) return false;
    
    // 检查本回合是否已经交易过
    if (player.hasTradedThisTurn) {
        return { canTrade: false, reason: '本回合已经进行过交易' };
    }
    
    return { canTrade: true };
}

// 标记玩家已交易
export function markPlayerAsTraded(player) {
    if (!player) return;
    
    player.hasTradedThisTurn = true;
}

// 重置玩家交易状态
export function resetPlayerTradeState(player) {
    if (!player) return;
    
    player.hasTradedThisTurn = false;
    player.tradeSelection = { sourceId: null, targetId: null, sourceSide: null, targetSide: null };
}

// 检查玩家是否可以投骰子
export function canPlayerRollDice(player) {
    if (!player) return { canRoll: false, reason: '玩家不存在' };
    
    // 检查本回合是否已经投过骰子
    if (player.hasRolledDiceThisTurn) {
        return { canRoll: false, reason: '本回合已经投过骰子了' };
    }
    
    return { canRoll: true };
}

// 标记玩家已投骰子
export function markPlayerAsRolledDice(player) {
    if (!player) return;
    
    player.hasRolledDiceThisTurn = true;
}

// 重置玩家骰子状态
export function resetPlayerDiceState(player) {
    if (!player) return;
    
    player.hasRolledDiceThisTurn = false;
}

// 设置玩家行动力
export function setPlayerActionPoints(player, actionPoints) {
    if (!player) return;
    
    player.actionPoints = actionPoints;
    player.maxActionPoints = actionPoints;
}

// 减少玩家行动力
export function reducePlayerActionPoints(player, amount) {
    if (!player) return;
    
    player.actionPoints = Math.max(0, player.actionPoints - amount);
}

// 检查玩家是否可以移动
export function canPlayerMove(player) {
    if (!player) return false;
    
    return player.actionPoints > 0;
}

// 检查玩家是否可以切换模式
export function canPlayerSwitchMode(player, currentCity) {
    if (!player || player.positionType !== 'city') {
        return { canSwitch: false, reason: '只有在港口城市才能切换形态' };
    }
    
    if (!currentCity || currentCity.type !== 'port') {
        return { canSwitch: false, reason: '只有在港口城市才能切换形态' };
    }
    
    return { canSwitch: true };
}

// 切换玩家模式
export function switchPlayerMode(player) {
    if (!player) return;
    
    player.mode = player.mode === 'camel' ? 'ship' : 'camel';
    return player.mode;
}

// 获取玩家模式名称
export function getPlayerModeName(player) {
    if (!player) return '';
    
    return player.mode === 'camel' ? '骆驼形态' : '帆船形态';
}

// 生成随机颜色
function generateRandomColor() {
    const hue = Math.floor(Math.random() * 360);
    const saturation = 70 + Math.floor(Math.random() * 30); // 70-100%
    const lightness = 50 + Math.floor(Math.random() * 20); // 50-70%
    
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

// 生成初始交易卡
function generateInitialTradeCards() {
    const colors = ['#4a90e2', '#8B4513'];
    const cards = [];
    for (let i = 0; i < 4; i++) {
        cards.push(createTradeCard(colors[i % colors.length]));
    }
    return cards;
}

// 创建贸易卡
function createTradeCard(color) {
    // 从所有货物中随机选择
    const cargoTypes = [
        { id: 'silk', name: '丝绸' },
        { id: 'tea', name: '茶叶' },
        { id: 'porcelain', name: '瓷器' },
        { id: 'spice', name: '香料' },
        { id: 'jade', name: '玉石' },
    ];
    
    const goods = cargoTypes[Math.floor(Math.random() * cargoTypes.length)].id;
    const ratio = 1 + Math.floor(Math.random() * 3); // 1-3
    return { color, goods, ratio };
}

// 获取玩家基本信息（用于显示）
export function getPlayerInfo(player) {
    if (!player) return null;
    
    return {
        id: player.id,
        name: player.name,
        color: player.color,
        mode: player.mode,
        silver: player.silver,
        position: player.position,
        positionType: player.positionType,
        actionPoints: player.actionPoints,
        maxActionPoints: player.maxActionPoints,
        turn: player.turn,
        cargoCount: player.cargo.length,
        hasTraded: player.hasTradedThisTurn,
        hasRolledDice: player.hasRolledDiceThisTurn,
        nextTurnActionPenalty: player.nextTurnActionPenalty || 0,
    };
}

// 获取玩家排名（按白银数量）
export function getPlayerRankings() {
    const players = [...playerManager.players];
    
    // 按白银数量排序
    players.sort((a, b) => b.silver - a.silver);
    
    return players.map((player, index) => ({
        rank: index + 1,
        name: player.name,
        silver: player.silver,
        color: player.color,
        cargoCount: player.cargo.length,
        position: player.position,
        positionType: player.positionType,
    }));
}

// 保存玩家状态
export function savePlayerState() {
    const playerState = {
        players: playerManager.players.map(player => ({
            ...player,
            // 注意：这里可能需要深拷贝复杂对象
        })),
        currentPlayerIndex: playerManager.currentPlayerIndex,
        totalTurns: playerManager.totalTurns,
    };
    
    return playerState;
}

// 加载玩家状态
export function loadPlayerState(savedState) {
    if (!savedState) return false;
    
    playerManager.players = savedState.players || [];
    playerManager.currentPlayerIndex = savedState.currentPlayerIndex || 0;
    playerManager.totalTurns = savedState.totalTurns || 1;
    
    return true;
}

// 重置所有玩家状态
export function resetAllPlayers() {
    playerManager.players.forEach(player => {
        // 重置玩家状态，但保留基本属性
        player.position = null;
        player.positionType = null;
        player.actionPoints = 0;
        player.maxActionPoints = 0;
        player.isMoving = false;
        player.selectedPath = null;
        player.cargo = [];
        player.silver = PLAYER_CONFIG.INITIAL_SILVER;
        player.hasTradedThisTurn = false;
        player.hasRolledDiceThisTurn = false;
        player.nextTurnActionPenalty = 0;
        player.tradeSelection = { sourceId: null, targetId: null, sourceSide: null, targetSide: null };
    });
    
    playerManager.currentPlayerIndex = 0;
    playerManager.totalTurns = 1;
}