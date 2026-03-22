// MapRenderer 模块 - 地图渲染
// 负责渲染地图，处理地图交互

import { FIXED_CITIES, FIXED_ROUTES, cargoTypes, silverConfig, hexToRgb, rgbToHsl, hslToRgb, rgbToHex } from './game-state.js';

// 线段相交检测函数
function doLinesIntersect(p1, p2, p3, p4) {
    // 使用向量叉积判断两条线段是否相交
    const d1 = direction(p3, p4, p1);
    const d2 = direction(p3, p4, p2);
    const d3 = direction(p1, p2, p3);
    const d4 = direction(p1, p2, p4);

    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
        return true;
    }

    if (d1 === 0 && onSegment(p3, p4, p1)) return true;
    if (d2 === 0 && onSegment(p3, p4, p2)) return true;
    if (d3 === 0 && onSegment(p1, p2, p3)) return true;
    if (d4 === 0 && onSegment(p1, p2, p4)) return true;

    return false;
}

function direction(a, b, c) {
    return (c.x - a.x) * (b.y - a.y) - (b.x - a.x) * (c.y - a.y);
}

function onSegment(a, b, c) {
    return Math.min(a.x, b.x) <= c.x && c.x <= Math.max(a.x, b.x) &&
           Math.min(a.y, b.y) <= c.y && c.y <= Math.max(a.y, b.y);
}

// 检查新连接是否与现有连接相交
function wouldIntersectExisting(cityA, cityB, existingConnections, cities) {
    for (const conn of existingConnections) {
        const cityC = cities.find(c => c.id === conn.from);
        const cityD = cities.find(c => c.id === conn.to);
        
        if (!cityC || !cityD) continue;
        
        // 忽略共享端点的连接（它们在端点处相交是正常的）
        if (cityA.id === cityC.id || cityA.id === cityD.id || 
            cityB.id === cityC.id || cityB.id === cityD.id) {
            continue;
        }
        
        if (doLinesIntersect(cityA, cityB, cityC, cityD)) {
            return true;
        }
    }
    return false;
}

// 生成固定城市
export function generateFixedCities(canvas) {
    const padding = 80;
    const width = canvas.width - 2 * padding;
    const height = canvas.height - 2 * padding;
    
    return FIXED_CITIES.map(cityConfig => {
        // 为城市分配特产（基于区域特色）
        let specialtyPool;
        if (cityConfig.region === 'west') {
            // 西方区域：香料、香水、黄金、珍珠
            specialtyPool = ['spice', 'perfume', 'gold', 'pearl'];
        } else if (cityConfig.region === 'east') {
            // 东方区域：丝绸、瓷器、茶叶、漆器
            specialtyPool = ['silk', 'porcelain', 'tea', 'lacquer'];
        } else if (cityConfig.region === 'central') {
            // 中亚区域：玉石、蜂蜜、药材、调味料
            specialtyPool = ['jade', 'honey', 'medicine', 'spice'];
        } else {
            // 海上区域：香料、珍珠、象牙、香水
            specialtyPool = ['spice', 'pearl', 'ivory', 'perfume'];
        }
        
        const randomSpecialty = specialtyPool[Math.floor(Math.random() * specialtyPool.length)];
        
        return {
            id: cityConfig.id,
            name: cityConfig.name,
            x: padding + cityConfig.x * width,
            y: padding + cityConfig.y * height,
            type: cityConfig.type,
            color: cityConfig.color,
            priceFactor: 0.8 + Math.random() * 0.4, // 价格系数 0.8-1.2
            specialty: randomSpecialty,
            tradeRouteStack: null,
            region: cityConfig.region,
        };
    });
}

// 固定地图路线生成
export function generateFixedGridsAndConnections(cities) {
    const grids = [];
    const connections = [];
    
    // 为每个固定路线创建连接和格子
    FIXED_ROUTES.forEach(route => {
        const fromCity = cities.find(c => c.id === route.from);
        const toCity = cities.find(c => c.id === route.to);
        
        if (!fromCity || !toCity) {
            console.warn(`路线 ${route.from} -> ${route.to} 找不到对应城市`);
            return;
        }
        
        const distance = route.distance || 3;
        const connection = {
            from: route.from,
            to: route.to,
            grids: [],
            distance: distance,
            type: route.type, // 'land' 或 'sea'
        };
        
        // 在连接线上生成格子
        for (let i = 1; i <= distance; i++) {
            const t = i / (distance + 1);
            const gridX = fromCity.x + (toCity.x - fromCity.x) * t;
            const gridY = fromCity.y + (toCity.y - fromCity.y) * t;
            
            const gridId = `grid-${route.from}-${route.to}-${i}`;
            const grid = {
                id: gridId,
                x: gridX,
                y: gridY,
                connection: connection,
                position: i,
                fromCity: fromCity,
                toCity: toCity,
                routeType: route.type,
            };
            
            grids.push(grid);
            connection.grids.push(gridId);
        }
        
        connections.push(connection);
    });
    
    // 建立城市间的连接关系（用于导航）
    cities.forEach(city => {
        city.connectedRoutes = connections.filter(conn => 
            conn.from === city.id || conn.to === city.id
        );
    });
    
    return { grids, connections };
}

// 初始化城市价格
export function initializeCityPrices(gameState) {
    // 为每个城市初始化货物价格
    gameState.map.cities.forEach(city => {
        gameState.cityPrices[city.id] = {};
        
        cargoTypes.forEach(cargo => {
            // 使用globalValue作为基础价格 * 城市价格系数 * 随机波动
            let price = Math.round(cargo.globalValue * city.priceFactor * (0.9 + Math.random() * 0.2));
            
            // 如果是特产，价格更高
            if (city.specialty === cargo.id) {
                price = Math.round(price * 1.5);
            }
            
            // 确保价格在合理范围内 (1-10两)
            price = Math.max(1, Math.min(10, price));
            
            gameState.cityPrices[city.id][cargo.id] = price;
        });
    });
}

// 初始化城市固定货物
export function initializeCityFixedGoods(gameState) {
    gameState.map.cities.forEach(city => {
        // 根据城市区域选择8种固定货物（包括白银）
        let goodsPool = [];
        
        if (city.region === 'west') {
            // 西方区域：香料、香水、玻璃、地毯、黄金、珍珠、象牙、青铜器
            goodsPool = ['spice', 'perfume', 'gold', 'pearl', 'ivory', 'bronze', 'incense', 'wine'];
        } else if (city.region === 'central') {
            // 中亚区域：玉石、地毯、蜂蜜、药材、调味料、食盐、蔗糖、稻米
            goodsPool = ['jade', 'honey', 'medicine', 'spice', 'salt', 'sugar', 'rice', 'cotton'];
        } else if (city.region === 'east') {
            // 东方区域：丝绸、瓷器、茶叶、漆器、纸张、棉花、葡萄酒、蜂蜜
            goodsPool = ['silk', 'porcelain', 'tea', 'lacquer', 'paper', 'cotton', 'wine', 'honey'];
        } else {
            // 海上区域：香料、珍珠、象牙、香水、调味料、药材、蔗糖、食盐
            goodsPool = ['spice', 'pearl', 'ivory', 'perfume', 'spice', 'medicine', 'sugar', 'salt'];
        }
        
        // 确保货物池有8种货物
        if (goodsPool.length < 8) {
            // 补充其他货物
            const allGoods = cargoTypes.map(c => c.id);
            while (goodsPool.length < 8) {
                const randomGood = allGoods[Math.floor(Math.random() * allGoods.length)];
                if (!goodsPool.includes(randomGood)) {
                    goodsPool.push(randomGood);
                }
            }
        }
        
        // 为每种货物分配基础兑率（1-5），包括白银
        const fixedGoods = {};
        
        // 首先为普通货物分配基础兑率
        goodsPool.forEach(goodId => {
            // 基础兑率：根据货物globalValue决定，高价值货物兑率低，低价值货物兑率高
            const cargo = cargoTypes.find(c => c.id === goodId);
            if (cargo) {
                // 基础兑率：globalValue越高，兑率越低（1-5范围）
                let baseRate = Math.max(1, Math.min(5, Math.round(6 - cargo.globalValue / 2)));
                // 添加随机波动
                baseRate = Math.max(1, Math.min(5, baseRate + Math.floor(Math.random() * 3) - 1));
                fixedGoods[goodId] = baseRate;
            }
        });
        
        // 为白银分配基础兑率（1-5）
        // 白银作为货币基准，通常兑率较低，但也可以浮动
        const silverBaseRate = Math.max(1, Math.min(5, 2 + Math.floor(Math.random() * 3) - 1)); // 1-5
        fixedGoods['silver'] = silverBaseRate;
        
        gameState.cityFixedGoods[city.id] = fixedGoods;
        
        // 生成城市物价系数列表
        generateCityPriceCoefficients(city, gameState);
        
        // 初始化当前行情
        refreshCityMarket(city.id, gameState);
    });
}

// 生成城市物价系数列表
export function generateCityPriceCoefficients(city, gameState) {
    const allGoods = cargoTypes.map(c => c.id);
    
    // 随机选择3种特产货物
    const specialtyGoods = [];
    while (specialtyGoods.length < 3) {
        const randomGood = allGoods[Math.floor(Math.random() * allGoods.length)];
        if (!specialtyGoods.includes(randomGood)) {
            specialtyGoods.push(randomGood);
        }
    }
    
    // 随机选择3种稀缺货物（不能与特产重复）
    const scarceGoods = [];
    while (scarceGoods.length < 3) {
        const randomGood = allGoods[Math.floor(Math.random() * allGoods.length)];
        if (!specialtyGoods.includes(randomGood) && !scarceGoods.includes(randomGood)) {
            scarceGoods.push(randomGood);
        }
    }
    
    // 为每种货物分配系数
    const coefficients = {};
    
    // 特产货物：系数在-50%～-20%之间浮动（即0.5-0.8）
    specialtyGoods.forEach(goodId => {
        const coefficient = 0.5 + Math.random() * 0.3; // 0.5-0.8
        coefficients[goodId] = { type: 'specialty', value: coefficient };
    });
    
    // 稀缺货物：系数在+20%～+100%之间浮动（即1.2-2.0）
    scarceGoods.forEach(goodId => {
        const coefficient = 1.2 + Math.random() * 0.8; // 1.2-2.0
        coefficients[goodId] = { type: 'scarce', value: coefficient };
    });
    
    // 其他货物视为普通：系数在-20%～+20%之间浮动（即0.8-1.2）
    allGoods.forEach(goodId => {
        if (!coefficients[goodId]) {
            const coefficient = 0.8 + Math.random() * 0.4; // 0.8-1.2
            coefficients[goodId] = { type: 'normal', value: coefficient };
        }
    });
    
    // 白银的系数在-50%～+50%之间浮动（即0.5-1.5）
    const silverCoefficient = 0.5 + Math.random() * 1.0; // 0.5-1.5
    coefficients['silver'] = { type: 'normal', value: silverCoefficient };
    
    gameState.cityPriceCoefficients[city.id] = coefficients;
    
    // 记录城市物价系数信息
    console.log(`城市 ${city.name} 物价系数：`);
    console.log(`特产：${specialtyGoods.map(id => cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);
    console.log(`稀缺：${scarceGoods.map(id => cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);
}

// 创建贸易卡
function createTradeCard(color) {
    // 从所有19种货物中随机选择
    const goods = cargoTypes[Math.floor(Math.random() * cargoTypes.length)].id;
    const ratio = 1 + Math.floor(Math.random() * 3); // 1-3
    return { color, goods, ratio };
}

// 生成初始贸易卡
export function generateInitialTradeCards() {
    const colors = ['#4a90e2', '#8B4513'];
    const cards = [];
    for (let i = 0; i < 4; i++) {
        cards.push(createTradeCard(colors[i % colors.length]));
    }
    return cards;
}

// 获取顶部贸易卡
export function getTopTradeCard(city) {
    if (!city || !city.tradeRouteStack || city.tradeRouteStack.length === 0) return null;
    return city.tradeRouteStack[city.tradeRouteStack.length - 1];
}

// 刷新城市市场
export function refreshCityMarket(cityId, gameState) {
    const city = getCityById(cityId, gameState);
    if (!city) return;

    // 获取城市的物价系数
    const coefficients = gameState.cityPriceCoefficients[cityId];
    if (!coefficients) {
        console.error(`城市 ${cityId} 没有物价系数配置`);
        return;
    }

    // 按照特定顺序选择货物：白银、普通、稀缺、特产
    const selectedGoods = ['silver']; // 第一格：白银
    
    // 获取所有货物，按类型分类
    const allGoods = cargoTypes.map(c => c.id);
    const normalGoods = allGoods.filter(goodId => 
        coefficients[goodId] && coefficients[goodId].type === 'normal' && goodId !== 'silver'
    );
    const scarceGoods = allGoods.filter(goodId => 
        coefficients[goodId] && coefficients[goodId].type === 'scarce'
    );
    const specialtyGoods = allGoods.filter(goodId => 
        coefficients[goodId] && coefficients[goodId].type === 'specialty'
    );

    // 第二格：随机选择一个普通货物
    if (normalGoods.length > 0) {
        const randomNormal = normalGoods[Math.floor(Math.random() * normalGoods.length)];
        selectedGoods.push(randomNormal);
    }

    // 第三格：随机选择一个稀缺货物
    if (scarceGoods.length > 0) {
        const randomScarce = scarceGoods[Math.floor(Math.random() * scarceGoods.length)];
        selectedGoods.push(randomScarce);
    }

    // 第四格：随机选择一个特产货物
    if (specialtyGoods.length > 0) {
        const randomSpecialty = specialtyGoods[Math.floor(Math.random() * specialtyGoods.length)];
        selectedGoods.push(randomSpecialty);
    }

    // 如果某种类型货物不足，用其他类型补充
    while (selectedGoods.length < 4) {
        const allAvailableGoods = allGoods.filter(goodId => !selectedGoods.includes(goodId));
        if (allAvailableGoods.length === 0) break;
        const randomGood = allAvailableGoods[Math.floor(Math.random() * allAvailableGoods.length)];
        selectedGoods.push(randomGood);
    }

    // 计算每种货物的兑率：全局兑率 × 城市货物系数
    const marketRates = {};
    selectedGoods.forEach(goodId => {
        let globalValue;
        if (goodId === 'silver') {
            globalValue = gameState.silverConfig.globalValue;
        } else {
            const cargo = cargoTypes.find(c => c.id === goodId);
            globalValue = cargo ? cargo.globalValue : 5;
        }

        const coefficient = coefficients[goodId] ? coefficients[goodId].value : 1.0;
        let currentRate = Math.round(globalValue * coefficient);

        // 确保兑率在合理范围内 (1-10)
        currentRate = Math.max(1, Math.min(10, currentRate));
        marketRates[goodId] = currentRate;
    });

    // 保存当前行情（使用有序对象，确保显示顺序）
    const orderedMarketRates = {};
    selectedGoods.forEach(goodId => {
        orderedMarketRates[goodId] = marketRates[goodId];
    });
    gameState.currentMarketRates[cityId] = orderedMarketRates;
}

// 渲染地图
let renderAnimationFrameId = null;
let needsFullRender = true;
let dirtyRect = null;
let lastRenderTime = 0;

export function renderMap(gameState) {
    // 使用requestAnimationFrame进行优化渲染
    if (renderAnimationFrameId !== null) {
        cancelAnimationFrame(renderAnimationFrameId);
    }
    
    renderAnimationFrameId = requestAnimationFrame(() => {
        const canvas = document.getElementById('mapCanvas');
        const ctx = canvas.getContext('2d');
        
        // 清除整个画布 - 彻底清除避免残影
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 应用变换
        ctx.save();
        ctx.translate(gameState.map.offsetX, gameState.map.offsetY);
        ctx.scale(gameState.map.scale, gameState.map.scale);
        
        // 总是完全重绘，避免脏矩形导致的复杂性和残影
        // 连接线（最底层）
        drawConnections(ctx, gameState);
        
        // 格子（第二层）
        drawGrids(ctx, gameState);
        
        // 城市（第三层）
        drawCities(ctx, gameState);
        
        // 玩家位置（最上层）
        drawPlayer(ctx, gameState);
        
        ctx.restore();
        
        lastRenderTime = performance.now();
        renderAnimationFrameId = null;
        needsFullRender = false;
        dirtyRect = null;
    });
}

// 标记需要完全重绘
export function markFullRender() {
    needsFullRender = true;
}

// 标记脏矩形区域
export function markDirtyRect(x, y, width, height) {
    if (dirtyRect === null) {
        dirtyRect = { x, y, width, height };
    } else {
        // 合并脏矩形
        const minX = Math.min(dirtyRect.x, x);
        const minY = Math.min(dirtyRect.y, y);
        const maxX = Math.max(dirtyRect.x + dirtyRect.width, x + width);
        const maxY = Math.max(dirtyRect.y + dirtyRect.height, y + height);
        dirtyRect = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }
}

// 绘制连接线
function drawConnections(ctx, gameState, worldX = 0, worldY = 0, worldWidth = Infinity, worldHeight = Infinity) {
    gameState.map.connections.forEach(connection => {
        const fromCity = getCityById(connection.from, gameState);
        const toCity = getCityById(connection.to, gameState);
        
        if (!fromCity || !toCity) return;
        
        // 检查连接线是否在绘制区域内
        const minX = Math.min(fromCity.x, toCity.x);
        const maxX = Math.max(fromCity.x, toCity.x);
        const minY = Math.min(fromCity.y, toCity.y);
        const maxY = Math.max(fromCity.y, toCity.y);
        
        if (maxX < worldX || minX > worldX + worldWidth ||
            maxY < worldY || minY > worldY + worldHeight) {
            return; // 不在绘制区域内
        }
        
        // 绘制连接线
        ctx.beginPath();
        ctx.moveTo(fromCity.x, fromCity.y);
        ctx.lineTo(toCity.x, toCity.y);
        
        // 设置线条样式
        const isSeaRoute = fromCity.type === 'port' && toCity.type === 'port';
        ctx.strokeStyle = isSeaRoute ? '#4a90e2' : '#8B4513';
        ctx.lineWidth = 2;
        ctx.setLineDash(isSeaRoute ? [5, 5] : []);
        ctx.stroke();
        
        // 绘制距离标签
        const midX = (fromCity.x + toCity.x) / 2;
        const midY = (fromCity.y + toCity.y) / 2;
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${connection.distance}格`, midX, midY);
    });
}

// 绘制格子
function drawGrids(ctx, gameState, worldX = 0, worldY = 0, worldWidth = Infinity, worldHeight = Infinity) {
    gameState.map.grids.forEach(grid => {
        // 检查格子是否在绘制区域内
        if (grid.x < worldX || grid.x > worldX + worldWidth ||
            grid.y < worldY || grid.y > worldY + worldHeight) {
            return; // 不在绘制区域内
        }
        
        // 不再绘制格子点，因为已经有HTML路径点(.grid-marker)了
        // 只绘制可到达格子的绿色圆圈包围
        if (isGridReachable(grid.id, gameState)) {
            ctx.beginPath();
            ctx.arc(grid.x, grid.y, 15, 0, Math.PI * 2);
            ctx.strokeStyle = '#4caf50';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    });
}

// 绘制城市
function drawCities(ctx, gameState, worldX = 0, worldY = 0, worldWidth = Infinity, worldHeight = Infinity) {
    const citySize = 24; // 城市方块大小（半径）
    
    gameState.map.cities.forEach(city => {
        // 检查城市是否在绘制区域内
        if (city.x < worldX - citySize - 6 || city.x > worldX + worldWidth + citySize + 6 ||
            city.y < worldY - citySize - 6 || city.y > worldY + worldHeight + citySize + 6) {
            return; // 不在绘制区域内
        }
        
        // 如果是可到达的城市，绘制绿色方框包围
        if (isCityReachable(city.id, gameState)) {
            ctx.strokeStyle = '#4caf50';
            ctx.lineWidth = 4;
            ctx.setLineDash([8, 4]);
            ctx.strokeRect(city.x - citySize - 6, city.y - citySize - 6, (citySize + 6) * 2, (citySize + 6) * 2);
            ctx.setLineDash([]);
        }
        
        // 检查城市是否已开通市场
        const hasMarket = city.tradeRouteStack && city.tradeRouteStack.length > 0;
        
        // 绘制城市方块（圆角矩形）
        const cornerRadius = 6;
        ctx.beginPath();
        ctx.roundRect(city.x - citySize, city.y - citySize, citySize * 2, citySize * 2, cornerRadius);
        
        // 根据是否开通市场设置不同的填充颜色
        if (hasMarket) {
            // 已开通市场：使用原色，更亮
            ctx.fillStyle = city.color + 'FF'; // 完全不透明
        } else {
            // 未开通市场：使用半透明灰色
            ctx.fillStyle = 'rgba(128, 128, 128, 0.6)';
        }
        ctx.fill();
        
        // 绘制城市边框
        if (hasMarket) {
            // 已开通市场：白色边框
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
        } else {
            // 未开通市场：灰色虚线边框
            ctx.strokeStyle = 'rgba(192, 192, 192, 0.8)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
        }
        ctx.stroke();
        ctx.setLineDash([]); // 重置虚线
        
        // 绘制城市名称（在方块下方）
        ctx.fillStyle = hasMarket ? '#ffffff' : 'rgba(192, 192, 192, 0.9)';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(city.name, city.x, city.y + citySize + 6);
        
        // 绘制城市类型标识（港口/内陆）
        ctx.font = '10px Arial';
        ctx.fillStyle = hasMarket ? 'rgba(255, 255, 255, 0.8)' : 'rgba(192, 192, 192, 0.7)';
        ctx.textBaseline = 'bottom';
        const typeText = city.type === 'port' ? '🚢' : '🐫';
        ctx.fillText(typeText, city.x, city.y - citySize - 4);
        
        // 如果已开通市场，在右上角绘制市场标记
        if (hasMarket) {
            ctx.fillStyle = '#FFD700'; // 金色
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('💰', city.x + citySize - 8, city.y - citySize + 8);
        }
    });
}

// 绘制玩家
function drawPlayer(ctx, gameState, worldX = 0, worldY = 0, worldWidth = Infinity, worldHeight = Infinity) {
    // 按位置分组玩家
    const playersByPosition = {};
    
    // 将玩家按位置分组
    gameState.players.forEach((player, index) => {
        const positionKey = `${player.positionType}:${player.position}`;
        if (!playersByPosition[positionKey]) {
            playersByPosition[positionKey] = [];
        }
        playersByPosition[positionKey].push({ player, index });
    });
    
    // 绘制每个位置的玩家
    Object.values(playersByPosition).forEach(positionGroup => {
        // 按优先级排序：当前活动玩家在最上面，然后按回合顺序
        positionGroup.sort((a, b) => {
            // 当前活动玩家在最上面
            if (a.index === gameState.currentPlayerIndex) return -1;
            if (b.index === gameState.currentPlayerIndex) return 1;
            // 然后按玩家索引顺序（最先进入的玩家在上面）
            return a.index - b.index;
        });
        
        // 获取第一个玩家的位置信息
        const firstPlayer = positionGroup[0].player;
        const currentPos = getPlayerPosition(firstPlayer, gameState);
        if (!currentPos) return;
        
        // 检查玩家位置是否在绘制区域内
        if (currentPos.x < worldX - 50 || currentPos.x > worldX + worldWidth + 50 ||
            currentPos.y < worldY - 50 || currentPos.y > worldY + worldHeight + 50) {
            return; // 不在绘制区域内
        }
        
        // 计算基础位置
        let baseX = currentPos.x;
        let baseY = currentPos.y;
        
        // 如果玩家在城市，将图标显示在城市上方
        if (firstPlayer.positionType === 'city') {
            baseY = currentPos.y - 35; // 在城市上方35像素
        }
        
        // 绘制堆叠的玩家
        positionGroup.forEach(({ player, index }, stackIndex) => {
            // 计算偏移量，使玩家图标堆叠显示
            const offsetX = stackIndex * 8; // 水平偏移
            const offsetY = stackIndex * 8; // 垂直偏移
            
            const playerX = baseX + offsetX;
            const playerY = baseY + offsetY;
            
            // 判断是否是当前活动玩家
            const isCurrentPlayer = index === gameState.currentPlayerIndex;
            
            // 回合内玩家：高亮彩色显示
            // 回合外玩家：低饱和度彩色显示
            let playerColor = player.color;
            let playerOpacity = 0.9;
            
            if (!isCurrentPlayer) {
                // 将颜色转换为HSL，降低饱和度
                // 使用导入的颜色转换函数
                const rgb = hexToRgb(playerColor);
                const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
                // 降低饱和度到30%
                hsl.s = 0.3;
                // 稍微降低亮度
                hsl.l = Math.max(0.4, hsl.l * 0.8);
                const newRgb = hslToRgb(hsl.h, hsl.s, hsl.l);
                playerColor = rgbToHex(newRgb.r, newRgb.g, newRgb.b);
                playerOpacity = 0.7; // 稍微降低不透明度
            }
            
            // 绘制玩家标记
            ctx.beginPath();
            ctx.arc(playerX, playerY, 15, 0, Math.PI * 2);
            ctx.fillStyle = playerColor.replace(')', `, ${playerOpacity})`).replace('rgb', 'rgba');
            ctx.fill();
            
            // 为当前活动玩家添加特殊边框
            if (isCurrentPlayer) {
                // 金色发光边框
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 4;
                ctx.stroke();
                
                // 内层白色边框
                ctx.beginPath();
                ctx.arc(playerX, playerY, 13, 0, Math.PI * 2);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else {
                // 回合外玩家：灰色边框，稍微细一点
                ctx.strokeStyle = '#888888';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
            
            // 绘制玩家图标
            ctx.font = '16px Arial';
            ctx.fillStyle = '#000000';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('👤', playerX, playerY);
            
            // 如果是堆叠中的第一个玩家，显示玩家编号
            if (stackIndex === 0) {
                ctx.font = 'bold 12px Arial';
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(`${player.name}`, playerX, playerY - 25);
                
                // 如果是当前活动玩家，添加"当前"标记
                if (isCurrentPlayer) {
                    ctx.font = 'bold 10px Arial';
                    ctx.fillStyle = '#FFD700';
                    ctx.fillText('当前', playerX, playerY - 40);
                }
            }
            
            // 如果玩家有货物，绘制货物数量
            const totalCargo = getPlayerCargoCount(player);
            if (totalCargo > 0) {
                ctx.font = '10px Arial';
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(`${totalCargo}货`, playerX, playerY + 25);
            }
            
            // 如果是堆叠中的第一个玩家，绘制连接线到城市中心
            if (stackIndex === 0 && player.positionType === 'city') {
                ctx.beginPath();
                ctx.moveTo(playerX, playerY + 15);
                ctx.lineTo(currentPos.x, currentPos.y - 20);
                ctx.strokeStyle = playerColor;
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 3]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            
            // 如果有多名玩家，显示堆叠数量
            if (positionGroup.length > 1 && stackIndex === positionGroup.length - 1) {
                ctx.font = 'bold 10px Arial';
                ctx.fillStyle = '#FFD700';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${positionGroup.length}人`, playerX + 20, playerY - 20);
            }
        });
    });
}

// 渲染格子标记
export function renderGridMarkers(gameState) {
    const markersContainer = document.getElementById('gridMarkers');
    markersContainer.innerHTML = '';
    
    gameState.map.grids.forEach(grid => {
        // 检查是否有玩家在这个格子上
        const playerOnGrid = gameState.players.find(player => 
            player.positionType === 'grid' && player.position === grid.id
        );
        
        // 如果格子上有玩家，不创建HTML路径点（玩家图标已在Canvas上绘制）
        if (playerOnGrid) {
            return; // 跳过这个格子
        }
        
        const marker = document.createElement('div');
        marker.className = 'grid-marker';
        marker.id = `marker-${grid.id}`;
        marker.dataset.gridId = grid.id;
        
        const screenPos = worldToScreen(grid.x, grid.y, gameState);
        marker.style.left = `${screenPos.x}px`;
        marker.style.top = `${screenPos.y}px`;
        
        marker.onclick = () => selectGrid(grid.id, gameState);
        markersContainer.appendChild(marker);
    });
}

// 初始化地图
export function initMap(gameState) {
    const canvas = document.getElementById('mapCanvas');
    const container = document.querySelector('.map-container');
    
    // 设置画布大小
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    // 生成16个固定城市
    gameState.map.cities = generateFixedCities(canvas);
    
    // 使用固定路线生成格子和连接
    const { grids, connections } = generateFixedGridsAndConnections(gameState.map.cities);
    gameState.map.grids = grids;
    gameState.map.connections = connections;
    
    // 初始化城市价格
    initializeCityPrices(gameState);
    
    // 初始化城市固定货物和行情
    initializeCityFixedGoods(gameState);
    
    // 注意：在多人游戏模式下，玩家起始位置在 startGameWithPlayers 函数中设置
    // 这里只初始化地图，不设置玩家位置
    resetTradeSelection(gameState);

    // 初始渲染
    renderMap(gameState);
    renderGridMarkers(gameState);
}

// 重置交易选择
function resetTradeSelection(gameState) {
    const currentPlayer = getCurrentPlayer(gameState);
    if (currentPlayer) {
        currentPlayer.tradeSelection = { sourceId: null, targetId: null, sourceSide: null, targetSide: null };
    }
}

// 获取当前玩家
function getCurrentPlayer(gameState) {
    return gameState.players[gameState.currentPlayerIndex];
}

// 获取城市
export function getCityById(cityId, gameState) {
    return gameState.map.cities.find(city => city.id === cityId);
}

// 获取格子
export function getGridById(gridId, gameState) {
    return gameState.map.grids.find(grid => grid.id === gridId);
}

// 获取玩家位置
export function getPlayerPosition(player, gameState) {
    if (player.positionType === 'city') {
        return getCityById(player.position, gameState);
    } else {
        return getGridById(player.position, gameState);
    }
}

// 获取玩家货物数量
function getPlayerCargoCount(player) {
    return player.cargo.reduce((sum, item) => sum + 1, 0);
}

// 检查格子是否可到达
function isGridReachable(gridId, gameState) {
    const grid = getGridById(gridId, gameState);
    if (!grid) return false;
    
    const currentPlayer = getCurrentPlayer(gameState);
    if (!currentPlayer || currentPlayer.actionPoints < 1) return false;

    const cost = getLeastCostTo('grid', gridId, gameState);
    return cost <= currentPlayer.actionPoints;
}

// 检查城市是否可到达
function isCityReachable(cityId, gameState) {
    const currentPlayer = getCurrentPlayer(gameState);
    if (!currentPlayer || currentPlayer.actionPoints < 1) return false;
    const cost = getLeastCostTo('city', cityId, gameState);
    return cost <= currentPlayer.actionPoints;
}

// 获取最少移动成本
function getLeastCostTo(targetType, targetId, gameState) {
    const currentPlayer = getCurrentPlayer(gameState);
    const startType = currentPlayer.positionType;
    const startId = currentPlayer.position;
    if (!startType || !startId) return Infinity;
    if (startType === targetType && startId === targetId) return 0;

    const dist = new Map();
    const frontier = [{ type: startType, id: startId, cost: 0 }];
    const key = (t, i) => `${t}:${i}`;
    dist.set(key(startType, startId), 0);

    while (frontier.length) {
        frontier.sort((a, b) => a.cost - b.cost);
        const curr = frontier.shift();
        const currKey = key(curr.type, curr.id);
        if (curr.cost > dist.get(currKey)) continue;

        if (curr.type === targetType && curr.id === targetId) return curr.cost;

        const neighbors = getNeighbors(curr.type, curr.id, gameState);
        for (const n of neighbors) {
            const nextCost = curr.cost + n.cost;
            const nextKey = key(n.type, n.id);
            if (!dist.has(nextKey) || nextCost < dist.get(nextKey)) {
                dist.set(nextKey, nextCost);
                frontier.push({ type: n.type, id: n.id, cost: nextCost });
            }
        }
    }

    return Infinity;
}

// 获取邻居
function getNeighbors(nodeType, nodeId, gameState) {
    if (nodeType === 'city') {
        const city = getCityById(nodeId, gameState);
        if (!city) return [];
        const neighbors = [];
        // 城市到城市
        gameState.map.connections.forEach(conn => {
            if (conn.from === nodeId || conn.to === nodeId) {
                const routeType = getRouteType(conn, gameState);
                if (!isRouteAllowed(routeType, gameState)) return;
                const otherCityId = conn.from === nodeId ? conn.to : conn.from;
                neighbors.push({ type: 'city', id: otherCityId, cost: conn.grids.length + 1 });
            }
        });
        // 城市到格子
        gameState.map.grids.forEach(grid => {
            const routeType = getRouteType(grid.connection, gameState);
            if (!isRouteAllowed(routeType, gameState)) return;
            if (grid.connection.from === nodeId) {
                neighbors.push({ type: 'grid', id: grid.id, cost: grid.position });
            }
            if (grid.connection.to === nodeId) {
                neighbors.push({ type: 'grid', id: grid.id, cost: grid.connection.grids.length + 1 - grid.position });
            }
        });
        return neighbors;
    }

    if (nodeType === 'grid') {
        const grid = getGridById(nodeId, gameState);
        if (!grid || !grid.connection) return [];
        const routeType = getRouteType(grid.connection, gameState);
        if (!isRouteAllowed(routeType, gameState)) return [];
        const neighbors = [];
        // 同连接格子步进
        gameState.map.grids.forEach(other => {
            if (other.connection === grid.connection && other.id !== grid.id) {
                neighbors.push({
                    type: 'grid',
                    id: other.id,
                    cost: Math.abs(other.position - grid.position)
                });
            }
        });
        // 格子到城市
        neighbors.push({ type: 'city', id: grid.connection.from, cost: grid.position });
        neighbors.push({ type: 'city', id: grid.connection.to, cost: grid.connection.grids.length + 1 - grid.position });
        return neighbors;
    }

    return [];
}

// 获取路线类型
function getRouteType(connection, gameState) {
    if (!connection) return 'land';
    const fromCity = getCityById(connection.from, gameState);
    const toCity = getCityById(connection.to, gameState);
    if (!fromCity || !toCity) return 'land';
    return fromCity.type === 'port' && toCity.type === 'port' ? 'sea' : 'land';
}

// 检查路线是否允许
function isRouteAllowed(routeType, gameState) {
    const currentPlayer = getCurrentPlayer(gameState);
    if (currentPlayer.mode === 'camel') {
        return routeType === 'land';
    }
    if (currentPlayer.mode === 'ship') {
        return routeType === 'sea';
    }
    return true;
}

// 选择格子
function selectGrid(gridId, gameState) {
    if (!isGridReachable(gridId, gameState)) return;

    const grid = getGridById(gridId, gameState);
    if (!grid) return;

    const currentPlayer = getCurrentPlayer(gameState);
    if (currentPlayer.actionPoints < 1) {
        // 行动力不足，但不显示日志
        return;
    }

    currentPlayer.position = gridId;
    currentPlayer.positionType = 'grid';
    currentPlayer.hasMovedThisTurn = true; // 标记玩家已移动
    consumeAllMovement(currentPlayer);

    renderMap(gameState);
    renderGridMarkers(gameState);
    updateGridMarkersPosition(gameState);

    // 关键修复：玩家移动到格子后，需要更新行情显示（显示"当前不在城市"状态）
    // 注意：updateMarketDisplay和updateCargoHoldDisplay是HTML中的函数
    // 这里无法直接调用，但玩家移动到格子后，HTML中的updateUI()会被调用
    if (typeof window.updateUI === 'function') {
        window.updateUI();
    }
}

// 消耗所有行动力
function consumeAllMovement(player) {
    player.actionPoints = 0;
    player.maxActionPoints = 0;
    player.isMoving = false;
}

// 获取位置名称
function getLocationName(locationId, locationType, gameState) {
    if (locationType === 'city') {
        const city = getCityById(locationId, gameState);
        return city ? `${city.name} (${city.type === 'port' ? '港口' : '内陆'})` : '未知城市';
    } else {
        const grid = getGridById(locationId, gameState);
        if (!grid) return '未知格子';
        
        const fromCity = getCityById(grid.fromCity.id, gameState);
        const toCity = getCityById(grid.toCity.id, gameState);
        return `格子 ${grid.position} (${fromCity.name} → ${toCity.name})`;
    }
}

// 世界坐标转屏幕坐标
export function worldToScreen(worldX, worldY, gameState) {
    return {
        x: worldX * gameState.map.scale + gameState.map.offsetX,
        y: worldY * gameState.map.scale + gameState.map.offsetY,
    };
}

// 更新格子标记位置
export function updateGridMarkersPosition(gameState) {
    const markers = document.querySelectorAll('.grid-marker');
    markers.forEach(marker => {
        const gridId = marker.dataset.gridId;
        const grid = getGridById(gridId, gameState);
        if (grid) {
            const screenPos = worldToScreen(grid.x, grid.y, gameState);
            marker.style.left = `${screenPos.x}px`;
            marker.style.top = `${screenPos.y}px`;
        }
    });
}

// 处理窗口大小调整
export function handleResize(gameState) {
    const canvas = document.getElementById('mapCanvas');
    const container = document.querySelector('.map-container');
    
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    
    renderMap(gameState);
    renderGridMarkers(gameState);
    updateGridMarkersPosition(gameState);
}

    // 防抖函数（用于悬停检测等低频操作）
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    // 高性能节流函数，支持高刷新率（144Hz ≈ 6.94ms）
    function throttle(func, limit) {
        let lastRun = 0;
        let timeoutId = null;
        
        return function(...args) {
            const now = performance.now();
            const elapsed = now - lastRun;
            
            if (elapsed >= limit) {
                // 如果距离上次执行已超过限制时间，立即执行
                lastRun = now;
                func(...args);
            } else if (!timeoutId) {
                // 否则安排在下一次可用时间执行
                const delay = limit - elapsed;
                timeoutId = setTimeout(() => {
                    lastRun = performance.now();
                    timeoutId = null;
                    func(...args);
                }, delay);
            }
            // 如果已有定时器在执行，忽略这次调用
        };
    }

// 检查点是否在圆内
function isPointInCircle(px, py, cx, cy, radius) {
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy <= radius * radius;
}

// 初始化地图交互
export function initMapInteractions(gameState, addLog) {
    const canvas = document.getElementById('mapCanvas');
    
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        
        const zoomIntensity = 0.1;
        const mouseX = e.clientX - canvas.getBoundingClientRect().left;
        const mouseY = e.clientY - canvas.getBoundingClientRect().top;
        
        const worldX = (mouseX - gameState.map.offsetX) / gameState.map.scale;
        const worldY = (mouseY - gameState.map.offsetY) / gameState.map.scale;
        
        const zoomFactor = e.deltaY > 0 ? 1 - zoomIntensity : 1 + zoomIntensity;
        const newScale = Math.max(0.5, Math.min(3, gameState.map.scale * zoomFactor));
        
        gameState.map.offsetX = mouseX - worldX * newScale;
        gameState.map.offsetY = mouseY - worldY * newScale;
        gameState.map.scale = newScale;
        
        renderMap(gameState);
        updateGridMarkersPosition(gameState);
        addLog(`地图缩放: ${newScale.toFixed(2)}x`, 'system');
    });
    
    canvas.addEventListener('mousedown', (e) => {
        gameState.map.isDragging = true;
        gameState.map.lastMouseX = e.clientX;
        gameState.map.lastMouseY = e.clientY;
        canvas.style.cursor = 'grabbing';
    });
    
    // 分离拖动和悬停处理
    const handleDragMove = throttle((e) => {
        if (!gameState.map.isDragging) return;
        
        const deltaX = e.clientX - gameState.map.lastMouseX;
        const deltaY = e.clientY - gameState.map.lastMouseY;

        gameState.map.offsetX += deltaX;
        gameState.map.offsetY += deltaY;

        gameState.map.lastMouseX = e.clientX;
        gameState.map.lastMouseY = e.clientY;

        // 拖动时标记完全重绘，避免残影
        markFullRender();
        renderMap(gameState);
        updateGridMarkersPosition(gameState);
    }, 8); // 8ms节流（约120Hz），适配高刷新率显示器

    // 实时鼠标样式更新（无延迟）
    const updateCursorStyle = (e) => {
        if (gameState.map.isDragging) return;
        
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // 转换为世界坐标
        const worldX = (mouseX - gameState.map.offsetX) / gameState.map.scale;
        const worldY = (mouseY - gameState.map.offsetY) / gameState.map.scale;

        // 快速检查是否悬停在城市或格子上
        const hoveredCity = gameState.map.cities.find(city => {
            return isPointInCircle(worldX, worldY, city.x, city.y, 30);
        });

        const hoveredGrid = gameState.map.grids.find(grid => {
            return isPointInCircle(worldX, worldY, grid.x, grid.y, 15) && isGridReachable(grid.id, gameState);
        });

        // 立即更新鼠标样式
        if (hoveredCity || hoveredGrid) {
            canvas.style.cursor = 'pointer';
        } else {
            canvas.style.cursor = 'grab';
        }
    };

    const handleHoverMove = debounce((e) => {
        if (gameState.map.isDragging) return;
        
        // 检查鼠标是否悬停在可到达的位置上
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // 转换为世界坐标
        const worldX = (mouseX - gameState.map.offsetX) / gameState.map.scale;
        const worldY = (mouseY - gameState.map.offsetY) / gameState.map.scale;

        // 检查是否悬停在城市上（包括所有城市，不仅仅是可到达的）
        const hoveredCity = gameState.map.cities.find(city => {
            // 使用优化后的距离平方比较
            return isPointInCircle(worldX, worldY, city.x, city.y, 30); // 城市半径20 + 10像素容差
        });

        // 检查是否悬停在可到达的格子上
        const hoveredGrid = gameState.map.grids.find(grid => {
            // 使用优化后的距离平方比较
            return isPointInCircle(worldX, worldY, grid.x, grid.y, 15) && isGridReachable(grid.id, gameState); // 格子半径6 + 9像素容差
        });

        // 显示城市悬停提示
        const tooltip = document.getElementById('cityTooltip');
        if (hoveredCity) {
            // 获取城市行情信息
            const marketRates = getMarketRates(hoveredCity, gameState);
            const hasMarket = hoveredCity.tradeRouteStack && hoveredCity.tradeRouteStack.length > 0;

            // 构建提示内容
            let tooltipContent = `<div style="font-weight: bold; margin-bottom: 5px; color: ${hasMarket ? '#FFD700' : '#CCCCCC'}">${hoveredCity.name}</div>`;
            tooltipContent += `<div style="font-size: 11px; margin-bottom: 8px;">${hoveredCity.type === 'port' ? '🚢 港口' : '🐫 内陆'} ${hasMarket ? '💰 已开通市场' : '🔒 未开通市场'}</div>`;

            // 显示当前行情（如果有）
            if (hasMarket && marketRates && Object.keys(marketRates).length > 0) {
                tooltipContent += `<div style="border-top: 1px solid rgba(255,255,255,0.2); padding-top: 5px; margin-top: 5px;">`;
                tooltipContent += `<div style="font-size: 11px; color: #4a90e2; margin-bottom: 3px;">当前行情：</div>`;

                Object.entries(marketRates).forEach(([goodId, rate]) => {
                    let emoji, name;
                    if (goodId === 'silver') {
                        emoji = '⚪';
                        name = '白银';
                    } else {
                        const cargoType = cargoTypes.find(c => c.id === goodId);
                        emoji = cargoType ? cargoType.emoji : '📦';
                        name = cargoType ? cargoType.name : goodId;
                    }

                    // 获取货物类型信息
                    const coefficients = gameState.cityPriceCoefficients[hoveredCity.id];
                    let typeText = '';
                    if (coefficients && coefficients[goodId]) {
                        if (coefficients[goodId].type === 'specialty') typeText = ' (特产)';
                        else if (coefficients[goodId].type === 'scarce') typeText = ' (稀缺)';
                        else typeText = ' (普通)';
                    }

                    tooltipContent += `<div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">`;
                    tooltipContent += `<span>${emoji} ${name}${typeText}</span>`;
                    tooltipContent += `<span style="color: #FFD700;">兑率: ${rate}</span>`;
                    tooltipContent += `</div>`;
                });

                tooltipContent += `</div>`;
            } else if (!hasMarket) {
                tooltipContent += `<div style="border-top: 1px solid rgba(255,255,255,0.2); padding-top: 5px; margin-top: 5px;">`;
                tooltipContent += `<div style="font-size: 11px; color: #CCCCCC;">未开通市场，无法查看行情</div>`;
                tooltipContent += `<div style="font-size: 10px; color: #999999;">移动到该城市后自动开通</div>`;
                tooltipContent += `</div>`;
            }

            tooltip.innerHTML = tooltipContent;
            tooltip.style.display = 'block';

            // 定位提示框（在鼠标右下方）
            const tooltipWidth = 250;
            const tooltipHeight = tooltip.offsetHeight;
            const offsetX = 15;
            const offsetY = 15;

            let left = mouseX + offsetX;
            let top = mouseY + offsetY;

            // 确保提示框不超出屏幕边界
            const container = document.querySelector('.map-container');
            if (left + tooltipWidth > container.clientWidth) {
                left = mouseX - tooltipWidth - offsetX;
            }
            if (top + tooltipHeight > container.clientHeight) {
                top = mouseY - tooltipHeight - offsetY;
            }

            tooltip.style.left = `${left}px`;
            tooltip.style.top = `${top}px`;
        } else {
            // 隐藏提示框
            tooltip.style.display = 'none';
        }
    }, 50); // 50ms防抖延迟，悬停检测工具提示
    
    // 统一的鼠标移动处理
    const handleMouseMove = (e) => {
        // 先更新鼠标样式（实时、无延迟）
        updateCursorStyle(e);
        
        if (gameState.map.isDragging) {
            handleDragMove(e);
        } else {
            handleHoverMove(e);
        }
    };
    
    // 绑定鼠标移动事件
    canvas.addEventListener('mousemove', handleMouseMove);
    
    canvas.addEventListener('mouseup', (e) => {
        gameState.map.isDragging = false;
        canvas.style.cursor = 'grab';
        
        // 检查是否点击了城市或格子
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // 转换为世界坐标
        const worldX = (mouseX - gameState.map.offsetX) / gameState.map.scale;
        const worldY = (mouseY - gameState.map.offsetY) / gameState.map.scale;
        
        // 查找点击的城市
        const clickedCity = gameState.map.cities.find(city => {
            const dx = city.x - worldX;
            const dy = city.y - worldY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            return distance <= 25; // 城市半径20 + 5像素容差
        });
        
        if (clickedCity) {
            // 点击了城市，尝试移动或查看
            if (isCityReachable(clickedCity.id, gameState)) {
                selectCity(clickedCity.id, gameState, addLog);
            } else {
                addLog(`点击了 ${clickedCity.name}，但当前无法到达`, 'system');
            }
            return;
        }
        
        // 查找点击的格子
        const clickedGrid = gameState.map.grids.find(grid => {
            const dx = grid.x - worldX;
            const dy = grid.y - worldY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            return distance <= 15; // 格子半径6 + 9像素容差
        });
        
        if (clickedGrid) {
            // 点击了格子，尝试移动
            if (isGridReachable(clickedGrid.id, gameState)) {
                selectGrid(clickedGrid.id, gameState);
            } else {
                addLog(`点击了格子，但当前无法到达`, 'system');
            }
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        gameState.map.isDragging = false;
        canvas.style.cursor = 'grab';
        
        // 隐藏提示框
        const tooltip = document.getElementById('cityTooltip');
        if (tooltip) {
            tooltip.style.display = 'none';
        }
    });
    
    window.addEventListener('resize', () => handleResize(gameState));
}

// 选择城市
function selectCity(cityId, gameState, addLog) {
    const city = getCityById(cityId, gameState);
    if (!city) return;

    const currentPlayer = getCurrentPlayer(gameState);
    const moveCost = getLeastCostTo('city', cityId, gameState);
    addLog(`计算移动成本：${getLocationName(currentPlayer.position, currentPlayer.positionType, gameState)} -> ${city.name} = ${moveCost}`, 'system');
    if (moveCost === Infinity) {
        addLog(`${city.name} 目前不可达`, 'error');
        return;
    }

    if (currentPlayer.actionPoints < moveCost) {
        addLog(`行动力不足！需要 ${moveCost} 点移动到 ${city.name}，当前只有 ${currentPlayer.actionPoints} 点`, 'error');
        return;
    }

    if (moveCost > 0) {
        consumeAllMovement(currentPlayer);
    }

    currentPlayer.position = city.id;
    currentPlayer.positionType = 'city';
    currentPlayer.isMoving = false;

    renderMap(gameState);
    renderGridMarkers(gameState);
    updateGridMarkersPosition(gameState);

    // 移动到城市后立即刷新行情
    // 注意：updateMarketDisplay和updateCargoHoldDisplay是HTML中的函数
    // 这里只是占位符，实际调用在HTML中
    
    // 确保城市已开通市场
    ensureCityTradeRouteOpen(city, gameState, addLog);
    
    // 检查是否需要自动切换模式
    autoSwitchModeIfNeeded(currentPlayer, cityId, gameState, addLog);
    
    // 刷新城市市场（确保有行情数据）
    refreshCityMarket(cityId, gameState);
    
    // 关键修复：立即调用HTML中的updateUI()来刷新行情显示
    // 通过window对象调用HTML中定义的updateUI函数
    if (typeof window.updateUI === 'function') {
        window.updateUI();
    }
    
    if (moveCost > 0) {
        addLog(`移动到 ${city.name}，本回合已移动，消耗所有行动力`, 'move');
    } else {
        addLog(`你已经在 ${city.name} 了`, 'system');
    }
}

// 确保城市已开通市场
function ensureCityTradeRouteOpen(city, gameState, addLog) {
    if (!city || (city.tradeRouteStack && city.tradeRouteStack.length > 0)) return;
    
    const routeCard = {
        color: city.color,
        goods: city.specialty || 'tea',
        ratio: 2,
    };
    city.tradeRouteStack = [routeCard];
    
    if (addLog) {
        addLog(`自动开启 ${city.name} 贸易路线`, 'trade');
    }
    
    // 注意：这里不调用renderMap，因为调用者会负责渲染
}

// 自动切换模式
function autoSwitchModeIfNeeded(player, cityId, gameState, addLog) {
    if (!player || player.positionType !== 'city') return;
    
    const city = getCityById(cityId, gameState);
    if (!city) return;
    
    const isOnlySeaConnected = isCityOnlySeaConnected(cityId, gameState);
    
    if (isOnlySeaConnected && player.mode === 'camel') {
        // 城市只连接海路，但当前是骆驼模式，自动切换到帆船形态
        player.mode = 'ship';
        addLog(`⚠️ ${city.name} 只连接海路，已自动切换到帆船形态`, 'system');
    }
}

// 检查城市是否只连接海路
function isCityOnlySeaConnected(cityId, gameState) {
    const city = getCityById(cityId, gameState);
    if (!city) return false;
    
    // 获取城市的所有连接
    const connections = gameState.map.connections.filter(conn => 
        conn.from === cityId || conn.to === cityId
    );
    
    if (connections.length === 0) return false; // 没有连接
    
    // 检查是否所有连接都是海路
    const allSeaRoutes = connections.every(conn => {
        const fromCity = getCityById(conn.from, gameState);
        const toCity = getCityById(conn.to, gameState);
        return fromCity && toCity && fromCity.type === 'port' && toCity.type === 'port';
    });
    
    return allSeaRoutes;
}

// 获取市场行情
export function getMarketRates(city, gameState) {
    if (!city) {
        // 返回默认值
        return { 'silver': '-', 'tea': '-', 'porcelain': '-', 'silk': '-' };
    }
    
    // 获取当前城市的行情
    const currentRates = gameState.currentMarketRates[city.id];
    if (!currentRates) {
        // 如果没有行情数据，刷新一次
        refreshCityMarket(city.id, gameState);
        return getMarketRates(city, gameState); // 递归调用，现在应该有数据了
    }
    
    // 返回实际的行情数据，白银的兑率不再固定为1
    return { ...currentRates };
}

// 更新市场显示
function updateMarketDisplay(gameState) {
    // 这个函数依赖于UI模块，将在HTML中实现
    console.log('updateMarketDisplay called');
}

// 更新货舱显示
function updateCargoHoldDisplay(gameState) {
    // 这个函数依赖于UI模块，将在HTML中实现
    console.log('updateCargoHoldDisplay called');
}