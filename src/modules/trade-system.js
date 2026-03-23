// TradeSystem 模块 - 交易系统
// 负责处理货物交易、市场行情、价格计算等

import { cargoTypes, silverConfig, getCargoInfo } from './game-state.js';
import { getCityById, refreshCityMarket, getMarketRates as getMarketRatesFromMap } from './map-renderer.js';

// 导入玩家管理函数
import { getCurrentPlayer as getCurrentPlayerFromManager } from './player-manager.js';

// 交易系统配置
export const TRADE_CONFIG = {
    MAX_CARGO_SLOTS: 4,          // 玩家最大货物槽位（4种不同货物）
    SILVER_PER_TRADE: 1,         // 每次交易消耗的白银（税金）
    MIN_EXCHANGE_RATE: 1,        // 最小兑率
    MAX_EXCHANGE_RATE: 10,       // 最大兑率
    MARKET_REFRESH_INTERVAL: 10, // 市场刷新间隔（回合）
};

// 交易历史记录
let tradeHistory = [];

// 添加交易记录
export function addTradeRecord(playerName, cityName, goodsFrom, goodsTo, rate, profit) {
    const record = {
        timestamp: new Date().toLocaleTimeString(),
        player: playerName,
        city: cityName,
        from: goodsFrom,
        to: goodsTo,
        rate: rate,
        profit: profit,
    };
    tradeHistory.push(record);
    
    // 只保留最近的100条记录
    if (tradeHistory.length > 100) {
        tradeHistory.shift();
    }
}

// 获取交易历史
export function getTradeHistory() {
    return [...tradeHistory];
}

// 清空交易历史
export function clearTradeHistory() {
    tradeHistory = [];
}

// 执行货物交易
export function executeTrade(gameState, sourceCargoId, targetCargoId, amount = 1) {
    const currentPlayer = getCurrentPlayer(gameState);
    const currentCity = getCityById(currentPlayer.position, gameState);
    
    if (!currentCity) {
        return { success: false, message: '你不在城市中，无法进行交易' };
    }
    
    if (currentPlayer.hasTradedThisTurn) {
        return { success: false, message: '本回合已经进行过交易' };
    }
    
    // 检查玩家是否在城市中
    if (currentPlayer.positionType !== 'city') {
        return { success: false, message: '你不在城市中，无法进行交易' };
    }
    
    // 检查城市是否已开通市场
    const hasMarket = currentCity.tradeRouteStack && currentCity.tradeRouteStack.length > 0;
    if (!hasMarket) {
        return { success: false, message: '该城市尚未开通市场，无法进行交易' };
    }
    
    // 检查货物是否有效
    const sourceCargo = sourceCargoId === 'silver' ? silverConfig : cargoTypes.find(c => c.id === sourceCargoId);
    const targetCargo = targetCargoId === 'silver' ? silverConfig : cargoTypes.find(c => c.id === targetCargoId);
    
    if (!sourceCargo || !targetCargo) {
        return { success: false, message: '无效的货物类型' };
    }
    
    // 获取当前市场行情
    const marketRates = getMarketRatesFromMap(currentCity, gameState);
    if (!marketRates) {
        return { success: false, message: '无法获取市场行情' };
    }
    
    // 检查货物是否在当前市场中
    if (!marketRates[sourceCargoId] || !marketRates[targetCargoId]) {
        return { success: false, message: '当前市场没有该货物，请等待市场刷新' };
    }
    
    // 获取兑率（从高价值货物到低价值货物）
    const rate = calculateExchangeRate(sourceCargoId, targetCargoId, currentCity.id, gameState);
    
    // 验证rate有效性
    if (typeof rate !== 'number' || rate <= 0 || !isFinite(rate)) {
        console.error('无效的兑率:', rate, 'sourceCargoId:', sourceCargoId, 'targetCargoId:', targetCargoId);
        return { success: false, message: '市场行情异常，无法计算兑率' };
    }
    
    // 计算实际交易数量（考虑税率）
    const actualAmount = Math.max(1, Math.floor(amount));
    
    // 检查玩家是否有足够的源货物
    const sourceCargoCount = getPlayerCargoCountByType(currentPlayer, sourceCargoId);
    if (sourceCargoId === 'silver') {
        if (currentPlayer.silver < actualAmount) {
            return { success: false, message: `白银不足，需要 ${actualAmount} 两，当前只有 ${currentPlayer.silver} 两` };
        }
    } else {
        if (sourceCargoCount < actualAmount) {
            return { success: false, message: `${sourceCargo.name} 不足，需要 ${actualAmount} 个，当前只有 ${sourceCargoCount} 个` };
        }
    }
    
    // 检查玩家是否有足够的货舱空间（只有当目标货物不是白银时才需要）
    if (targetCargoId !== 'silver') {
        // 计算玩家当前已使用的货舱槽位（货物种类数量）
        const cargoTypesUsed = new Set(currentPlayer.cargo.map(item => item.id)).size;
        
        // 检查目标货物是否已经是玩家已有的货物种类
        const hasTargetCargoType = currentPlayer.cargo.some(item => item.id === targetCargoId);
        
        // 如果目标货物是新种类，需要额外槽位
        if (!hasTargetCargoType) {
            if (cargoTypesUsed >= TRADE_CONFIG.MAX_CARGO_SLOTS) {
                return { success: false, message: `货舱空间不足，需要1个空位存放新种类货物，当前已满（${TRADE_CONFIG.MAX_CARGO_SLOTS}/${TRADE_CONFIG.MAX_CARGO_SLOTS}）` };
            }
        }
    }
    // 检查玩家是否有足够的白银支付交易税
    const taxAmount = TRADE_CONFIG.SILVER_PER_TRADE;
    if (sourceCargoId !== 'silver' && currentPlayer.silver < taxAmount) {
        return { success: false, message: `白银不足，需要 ${taxAmount} 两支付交易税` };
    }
    
    // 执行交易
    let message = '';
    let profit = 0;
    
    // 扣除源货物
    if (sourceCargoId === 'silver') {
        currentPlayer.silver -= actualAmount;
        profit -= actualAmount;
    } else {
        // 从玩家货舱中移除源货物
        removeCargoFromPlayer(currentPlayer, sourceCargoId, actualAmount);
        
        // 支付交易税
        currentPlayer.silver -= taxAmount;
        profit -= taxAmount;
    }
    
    // 添加目标货物
    if (targetCargoId === 'silver') {
        // 计算获得的白银数量（考虑兑率）
        const silverGained = Math.floor(actualAmount * rate);
        currentPlayer.silver += silverGained;
        profit += silverGained;
        message = `用 ${actualAmount} 个${sourceCargo.name} 兑换了 ${silverGained} 两白银（兑率 ${rate.toFixed(2)}）`;
    } else {
        // 向玩家货舱添加目标货物
        addCargoToPlayer(currentPlayer, targetCargoId, actualAmount);
        message = `用 ${actualAmount} 个${sourceCargo.name} 兑换了 ${actualAmount} 个${targetCargo.name}（兑率 ${rate.toFixed(2)}）`;
    }
    
    // 标记本回合已交易
    currentPlayer.hasTradedThisTurn = true;
    
    // 记录交易历史
    addTradeRecord(
        currentPlayer.name,
        currentCity.name,
        sourceCargo.name,
        targetCargo.name,
        rate.toFixed(2),
        profit
    );
    
    // 轻微影响市场行情（交易会稍微改变供需关系）
    affectMarketAfterTrade(currentCity.id, sourceCargoId, targetCargoId, actualAmount, gameState);
    
    return { success: true, message, rate, profit, tax: sourceCargoId !== 'silver' ? taxAmount : 0 };
}

// 计算兑率
export function calculateExchangeRate(sourceCargoId, targetCargoId, cityId, gameState) {
    // 获取市场行情
    const marketRates = getMarketRatesFromMap(getCityById(cityId, gameState), gameState);
    if (!marketRates || !marketRates[sourceCargoId] || !marketRates[targetCargoId]) {
        // 如果市场没有行情，返回固定兑率
        return sourceCargoId === 'silver' ? 1 : (targetCargoId === 'silver' ? 1 : 1);
    }
    
    // 计算兑率：目标货物价值 / 源货物价值
    const sourceRate = marketRates[sourceCargoId];
    const targetRate = marketRates[targetCargoId];
    
    // 确保兑率在合理范围内
    let rate = targetRate / sourceRate;
    rate = Math.max(TRADE_CONFIG.MIN_EXCHANGE_RATE / 10, Math.min(TRADE_CONFIG.MAX_EXCHANGE_RATE, rate));
    
    // 添加随机波动 (±10%)
    const randomFactor = 0.9 + Math.random() * 0.2; // 0.9-1.1
    rate *= randomFactor;
    
    return rate;
}

// 交易后影响市场
function affectMarketAfterTrade(cityId, sourceCargoId, targetCargoId, amount, gameState) {
    // 轻微调整货物价格系数
    const city = getCityById(cityId, gameState);
    if (!city || !gameState.cityPriceCoefficients[cityId]) return;
    
    const coefficients = gameState.cityPriceCoefficients[cityId];
    
    // 卖出的货物（源货物）供应增加，价格稍微下降
    if (coefficients[sourceCargoId]) {
        // 减少0.5-2%的价值
        const decrease = 0.005 + Math.random() * 0.015; // 0.5%-2%
        coefficients[sourceCargoId].value = Math.max(0.1, coefficients[sourceCargoId].value * (1 - decrease));
    }
    
    // 买入的货物（目标货物）需求增加，价格稍微上升
    if (coefficients[targetCargoId]) {
        // 增加0.5-2%的价值
        const increase = 0.005 + Math.random() * 0.015; // 0.5%-2%
        coefficients[targetCargoId].value = Math.min(3.0, coefficients[targetCargoId].value * (1 + increase));
    }
    
    // 重新刷新市场
    refreshCityMarket(cityId, gameState);
}

// 获取玩家指定类型的货物数量
function getPlayerCargoCountByType(player, cargoId) {
    if (cargoId === 'silver') {
        return player.silver;
    }
    return player.cargo.filter(item => item.id === cargoId).length;
}

// 从玩家货舱中移除货物
function removeCargoFromPlayer(player, cargoId, amount) {
    if (cargoId === 'silver') {
        player.silver = Math.max(0, player.silver - amount);
        return;
    }
    
    let remaining = amount;
    player.cargo = player.cargo.filter(item => {
        if (remaining > 0 && item.id === cargoId) {
            remaining--;
            return false; // 移除这个货物
        }
        return true; // 保留这个货物
    });
}

// 向玩家货舱添加货物
function addCargoToPlayer(player, cargoId, amount) {
    if (cargoId === 'silver') {
        player.silver += amount;
        return;
    }
    
    for (let i = 0; i < amount; i++) {
        player.cargo.push({ id: cargoId });
    }
}

// 获取玩家货舱统计
export function getPlayerCargoStats(player) {
    const stats = {};
    
    // 统计各类货物数量
    player.cargo.forEach(item => {
        stats[item.id] = (stats[item.id] || 0) + 1;
    });
    
    // 添加白银
    stats['silver'] = player.silver;
    
    return stats;
}

// 获取当前城市的市场信息
export function getCityMarketInfo(cityId, gameState) {
    const city = getCityById(cityId, gameState);
    if (!city) return null;
    
    const marketRates = getMarketRatesFromMap(city, gameState);
    if (!marketRates) return null;
    
    const coefficients = gameState.cityPriceCoefficients[cityId] || {};
    const marketInfo = {
        cityName: city.name,
        hasMarket: city.tradeRouteStack && city.tradeRouteStack.length > 0,
        rates: [],
        specialty: city.specialty ? getCargoInfo(city.specialty) : null,
        cityType: city.type,
    };
    
    // 按兑率排序显示
    Object.entries(marketRates).forEach(([cargoId, rate]) => {
        const cargoInfo = getCargoInfo(cargoId);
        const coefficient = coefficients[cargoId];
        
        marketInfo.rates.push({
            cargo: cargoInfo,
            rate: rate,
            type: coefficient ? coefficient.type : 'normal',
            coefficient: coefficient ? coefficient.value : 1.0,
        });
    });
    
    // 按兑率升序排序（价值从低到高）
    marketInfo.rates.sort((a, b) => a.rate - b.rate);
    
    return marketInfo;
}

// 获取最佳交易机会
export function findBestTradeOpportunities(cityId, gameState) {
    const city = getCityById(cityId, gameState);
    if (!city) return [];
    
    const marketRates = getMarketRatesFromMap(city, gameState);
    if (!marketRates) return [];
    
    const coefficients = gameState.cityPriceCoefficients[cityId] || {};
    
    // 找出所有可能的交易组合
    const opportunities = [];
    const cargoIds = Object.keys(marketRates);
    
    for (let i = 0; i < cargoIds.length; i++) {
        for (let j = 0; j < cargoIds.length; j++) {
            if (i === j) continue;
            
            const sourceId = cargoIds[i];
            const targetId = cargoIds[j];
            
            const sourceRate = marketRates[sourceId];
            const targetRate = marketRates[targetId];
            
            // 计算价值比率
            const valueRatio = targetRate / sourceRate;
            
            // 如果比率大于1，说明有套利机会
            if (valueRatio > 1.05) { // 至少5%的利润
                const sourceCargo = getCargoInfo(sourceId);
                const targetCargo = getCargoInfo(targetId);
                const sourceCoefficient = coefficients[sourceId] || { type: 'normal', value: 1.0 };
                const targetCoefficient = coefficients[targetId] || { type: 'normal', value: 1.0 };
                
                opportunities.push({
                    from: sourceCargo,
                    to: targetCargo,
                    fromRate: sourceRate,
                    toRate: targetRate,
                    ratio: valueRatio.toFixed(2),
                    profitMargin: ((valueRatio - 1) * 100).toFixed(1) + '%',
                    fromType: sourceCoefficient.type,
                    toType: targetCoefficient.type,
                });
            }
        }
    }
    
    // 按利润排序
    opportunities.sort((a, b) => parseFloat(b.ratio) - parseFloat(a.ratio));
    
    // 只返回前5个最佳机会
    return opportunities.slice(0, 5);
}

// 刷新所有城市市场（定期调用）
export function refreshAllCityMarkets(gameState) {
    gameState.map.cities.forEach(city => {
        if (city.tradeRouteStack && city.tradeRouteStack.length > 0) {
            refreshCityMarket(city.id, gameState);
        }
    });
}

// 初始化交易系统
export function initTradeSystem(gameState) {
    // 为所有城市初始化市场
    gameState.map.cities.forEach(city => {
        if (!gameState.currentMarketRates[city.id]) {
            refreshCityMarket(city.id, gameState);
        }
    });
    
    // 清空交易历史
    clearTradeHistory();
    
    console.log('交易系统初始化完成');
}

// 工具函数：获取当前玩家（使用从player-manager导入的函数）
function getCurrentPlayer(gameState) {
    return getCurrentPlayerFromManager(gameState);
}
