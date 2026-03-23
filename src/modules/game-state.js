// GameState 模块 - 游戏状态管理
// 负责定义游戏常量，管理游戏全局状态

// 固定城市配置
export const FIXED_CITIES = [
    // 西方区域 - 地中海东部（左上区域）
    { id: 'constantinople', name: '君士坦丁堡', type: 'port', region: 'west', x: 0.02, y: 0.25, color: '#4a90e2' },
    { id: 'alexandria', name: '亚历山大', type: 'port', region: 'west', x: 0.03, y: 0.55, color: '#4a90e2' },
    { id: 'baghdad', name: '巴格达', type: 'port', region: 'west', x: 0.18, y: 0.40, color: '#4a90e2' },
    { id: 'samarkand', name: '撒马尔罕', type: 'land', region: 'central', x: 0.35, y: 0.35, color: '#8B4513' },
    
    // 中亚区域 - 丝绸之路中段（中上区域）
    { id: 'bukhara', name: '布哈拉', type: 'land', region: 'central', x: 0.45, y: 0.00, color: '#8B4513' },
    { id: 'merv', name: '木鹿', type: 'land', region: 'central', x: 0.24, y: 0.08, color: '#8B4513' },
    { id: 'kashgar', name: '喀什', type: 'land', region: 'central', x: 0.50, y: 0.35, color: '#8B4513' },
    { id: 'khotan', name: '于阗', type: 'land', region: 'central', x: 0.55, y: 0.65, color: '#8B4513' },
    
    // 东方区域 - 东亚（右侧区域）
    { id: 'dunhuang', name: '敦煌', type: 'land', region: 'east', x: 0.62, y: 0.28, color: '#8B4513' },
    { id: 'chang_an', name: '长安', type: 'land', region: 'east', x: 0.75, y: 0.30, color: '#8B4513' },
    { id: 'quanzhou', name: '泉州', type: 'port', region: 'east', x: 0.85, y: 0.60, color: '#4a90e2' },
    { id: 'heijokyo', name: '平安京', type: 'port', region: 'east', x: 0.90, y: 0.25, color: '#4a90e2' },
    { id: 'guangzhou', name: '广州', type: 'port', region: 'east', x: 0.72, y: 0.72, color: '#4a90e2' },
    
    // 海上路线城市 - 印度洋和南海（下方区域）
    { id: 'muscat', name: '马斯喀特', type: 'port', region: 'sea', x: 0.30, y: 0.72, color: '#4a90e2' },
    { id: 'calicut', name: '卡利卡特', type: 'port', region: 'sea', x: 0.48, y: 0.85, color: '#4a90e2' },
    { id: 'malacca', name: '马六甲', type: 'port', region: 'sea', x: 0.68, y: 1.00, color: '#4a90e2' },
];

// 固定路线配置 (陆地路线 - 黄色/棕色, 海洋路线 - 蓝色)
export const FIXED_ROUTES = [
    // 西方陆地路线
    { from: 'constantinople', to: 'baghdad', type: 'land', distance: 3 },
    { from: 'baghdad', to: 'samarkand', type: 'land', distance: 3 },
    { from: 'baghdad', to: 'merv', type: 'land', distance: 2 },
    { from: 'alexandria', to: 'baghdad', type: 'land', distance: 3 },
    
    // 中亚陆地路线
    { from: 'samarkand', to: 'bukhara', type: 'land', distance: 2 },
    { from: 'samarkand', to: 'kashgar', type: 'land', distance: 3 },
    { from: 'bukhara', to: 'merv', type: 'land', distance: 3 },
    { from: 'kashgar', to: 'khotan', type: 'land', distance: 2 },
    { from: 'kashgar', to: 'dunhuang', type: 'land', distance: 3 },
    
    // 东方陆地路线
    { from: 'dunhuang', to: 'chang_an', type: 'land', distance: 3 },
    { from: 'chang_an', to: 'guangzhou', type: 'land', distance: 4 },
    { from: 'chang_an', to: 'quanzhou', type: 'land', distance: 3 },
    { from: 'dunhuang', to: 'khotan', type: 'land', distance: 3 },
    
    // 海上路线 (蓝色)
    { from: 'constantinople', to: 'alexandria', type: 'sea', distance: 2 },
    { from: 'alexandria', to: 'muscat', type: 'sea', distance: 4 },
    { from: 'muscat', to: 'calicut', type: 'sea', distance: 3 },
    { from: 'calicut', to: 'malacca', type: 'sea', distance: 3 },
    { from: 'malacca', to: 'guangzhou', type: 'sea', distance: 3 },
    { from: 'guangzhou', to: 'quanzhou', type: 'sea', distance: 2 },
    { from: 'quanzhou', to: 'heijokyo', type: 'sea', distance: 3 },
    { from: 'baghdad', to: 'muscat', type: 'sea', distance: 3 },
    
    // 额外连接 - 增加路线多样性
    { from: 'samarkand', to: 'merv', type: 'land', distance: 2 },
    { from: 'khotan', to: 'chang_an', type: 'land', distance: 5 },
    { from: 'calicut', to: 'guangzhou', type: 'sea', distance: 5 },
];

// 货物配置 - 19种丝绸之路货物，使用globalValue作为基础兑率（范围1-10）
export const cargoTypes = [
    // 高价值货物 (globalValue较低：1-3)
    { id: 'silk', name: '丝绸', globalValue: 2, color: '#FF6B6B', emoji: '🧵' },
    { id: 'jade', name: '玉石', globalValue: 2, color: '#118AB2', emoji: '💎' },
    { id: 'gold', name: '黄金', globalValue: 1, color: '#FFD700', emoji: '🥇' },
    { id: 'pearl', name: '珍珠', globalValue: 2, color: '#F0F8FF', emoji: '🫧' },
    { id: 'ivory', name: '象牙', globalValue: 2, color: '#FFF8DC', emoji: '🐘' },
    
    // 中等价值货物 (globalValue中等：3-5)
    { id: 'porcelain', name: '瓷器', globalValue: 3, color: '#FFD166', emoji: '🏺' },
    { id: 'bronze', name: '青铜器', globalValue: 3, color: '#CD7F32', emoji: '⚱️' },
    { id: 'lacquer', name: '漆器', globalValue: 3, color: '#8B4513', emoji: '🎨' },
    { id: 'incense', name: '香料', globalValue: 4, color: '#D2691E', emoji: '🪔' },
    { id: 'perfume', name: '香水', globalValue: 3, color: '#DA70D6', emoji: '💐' },
    
    // 日常货物 (globalValue较高：4-7)
    { id: 'tea', name: '茶叶', globalValue: 4, color: '#4ECDC4', emoji: '🍵' },
    { id: 'spice', name: '调味料', globalValue: 5, color: '#06D6A0', emoji: '🌶️' },
    { id: 'medicine', name: '药材', globalValue: 4, color: '#EF476F', emoji: '🌿' },
    { id: 'paper', name: '纸张', globalValue: 5, color: '#FFFFFF', emoji: '📜' },
    { id: 'cotton', name: '棉花', globalValue: 5, color: '#F5F5F5', emoji: '🧶' },
    
    // 食品货物 (globalValue最高：5-10)
    { id: 'rice', name: '稻米', globalValue: 6, color: '#FFFACD', emoji: '🍚' },
    { id: 'wine', name: '葡萄酒', globalValue: 4, color: '#8B0000', emoji: '🍷' },
    { id: 'honey', name: '蜂蜜', globalValue: 5, color: '#FFA500', emoji: '🍯' },
    { id: 'salt', name: '食盐', globalValue: 7, color: '#F0FFFF', emoji: '🧂' },
    { id: 'sugar', name: '蔗糖', globalValue: 5, color: '#FFE4E1', emoji: '🍬' },
];

// 白银配置
export const silverConfig = { id: 'silver', name: '白银', globalValue: 4 };

// 骰子配置
export const diceFaces = ['事件', '2', '2', '3', '4', '5'];

// 事件配置
export const events = [
    { type: 'trade', title: '商队相遇', description: '遇到友好商队愿意交易', effect: '所有货物价格+1' },
    { type: 'trade', title: '市场波动', description: '市场出现波动', effect: '随机货物价格变化' },
    { type: 'camel', title: '骆驼商队', description: '友好的游牧部落愿意交易', effect: '获得5两银子' },
    { type: 'camel', title: '沙漠风暴', description: '沙漠风暴打乱行程', effect: '损失1行动力' },
    { type: 'camel', title: '绿洲发现', description: '发现富饶绿洲', effect: '恢复1行动力' },
    { type: 'ship', title: '海盗袭击', description: '遭遇海盗袭击', effect: '损失10两银子' },
    { type: 'ship', title: '顺风航行', description: '顺风加快航行', effect: '额外获得1行动力' },
    { type: 'trade', title: '税收优惠', description: '当地官员给予税收优惠', effect: '下次交易免税' },
];

// 玩家颜色配置
export const PLAYER_COLORS = [
    '#FF6B6B', // 红色
    '#4ECDC4', // 青色
    '#FFD166', // 黄色
    '#06D6A0', // 绿色
];

// 玩家名称配置
export const PLAYER_NAMES = ['玩家1', '玩家2', '玩家3', '玩家4'];

// 初始化游戏状态
export function createGameState() {
    return {
        // 多人游戏状态
        players: [],                  // 玩家数组
        currentPlayerIndex: 0,        // 当前活动玩家索引
        totalTurns: 1,                // 总回合数
        
        // 日期系统
        date: {
            year: 1,                  // 当前年份
            month: 1,                 // 当前月份 (1-12)
            seasonEventActive: false, // 季节事件是否生效
        },
        
        // 地图状态
        map: {
            cities: [],               // 城市数组
            grids: [],                // 格子数组
            connections: [],          // 连接数组
            scale: 1,                 // 地图缩放
            offsetX: 0,               // 地图X偏移
            offsetY: 0,               // 地图Y偏移
            isDragging: false,        // 是否正在拖动
            lastMouseX: 0,            // 上次鼠标X位置
            lastMouseY: 0,            // 上次鼠标Y位置
        },
        
        // 货物配置
        cargoTypes,
        
        // 白银配置
        silverConfig,
        
        // 城市固定货物配置 - 每个城市有固定的8种货物和基础兑率
        cityFixedGoods: {},
        
        // 城市物价系数列表 - 每个城市有特产、稀缺、普通三种分类
        cityPriceCoefficients: {},
        
        // 当前行情 - 存储每个城市当前显示的货物和兑率
        currentMarketRates: {},
        
        // 城市货物价格 (每个城市有不同的价格系数)
        cityPrices: {},
        
        // 骰子配置
        diceFaces,
        
        // 事件配置
        events,
    };
}

// 创建玩家
export function createPlayer(id, name, color) {
    return {
        id,
        name,
        color,
        position: null,
        positionType: null,
        actionPoints: 0,
        maxActionPoints: 0,
        mode: 'camel',
        silver: 50,
        turn: 1,
        isMoving: false,
        selectedPath: null,
        cargo: [],
        tradeCards: [],
        tradeSelection: { sourceId: null, targetId: null, sourceSide: null, targetSide: null },
        hasTradedThisTurn: false,
        hasRolledDiceThisTurn: false,
        nextTurnActionPenalty: 0,
    };
}

// 颜色转换工具函数
export function hexToRgb(hex) {
    // 移除#号
    hex = hex.replace(/^#/, '');
    
    // 处理3位简写格式
    if (hex.length === 3) {
        hex = hex.split('').map(ch => ch + ch).join('');
    }
    
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    return { r, g, b };
}

export function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
        h = s = 0; // 灰色
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    
    return { h, s, l };
}

export function hslToRgb(h, s, l) {
    let r, g, b;
    
    if (s === 0) {
        r = g = b = l; // 灰色
    } else {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };
        
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
    }
    
    return {
        r: Math.round(r * 255),
        g: Math.round(g * 255),
        b: Math.round(b * 255)
    };
}

export function rgbToHex(r, g, b) {
    const toHex = (c) => {
        const hex = Math.round(c).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// 获取货物信息
export function getCargoInfo(cargoId) {
    if (cargoId === 'silver') {
        return { id: 'silver', name: '白银', emoji: '⚪' };
    }
    return cargoTypes.find(c => c.id === cargoId);
}

// 创建贸易卡（共享函数）
export function createTradeCard(color) {
    // 从所有货物中随机选择
    const cargoList = [
        { id: 'silk', name: '丝绸' },
        { id: 'tea', name: '茶叶' },
        { id: 'porcelain', name: '瓷器' },
        { id: 'spice', name: '香料' },
        { id: 'jade', name: '玉石' },
    ];
    
    const goods = cargoList[Math.floor(Math.random() * cargoList.length)].id;
    const ratio = 1 + Math.floor(Math.random() * 3); // 1-3
    return { color, goods, ratio };
}

// 生成初始贸易卡（共享函数）
export function generateInitialTradeCards() {
    const colors = ['#4a90e2', '#8B4513'];
    const cards = [];
    for (let i = 0; i < 4; i++) {
        cards.push(createTradeCard(colors[i % colors.length]));
    }
    return cards;
}

// 生成随机颜色（共享函数）
export function generateRandomColor() {
    const hue = Math.floor(Math.random() * 360);
    const saturation = 70 + Math.floor(Math.random() * 30); // 70-100%
    const lightness = 50 + Math.floor(Math.random() * 20); // 50-70%
    
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

// 玩家管理器配置（共享常量）
export const PLAYER_CONFIG = {
    MAX_PLAYERS: 4,
    INITIAL_SILVER: 50,
    MAX_CARGO_SLOTS: 8,
    STARTING_CARGO_SLOTS: 4,
};
