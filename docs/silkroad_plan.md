《Silk Road》网页游戏开发计划与需求书
一、项目概述
1.1 游戏简介
《Silk Road》是一款2-4人桌游，玩家扮演丝绸之路上的商人，通过骆驼和船只运输货物，在不同城市间进行贸易，最终拥有最多银锭的玩家获胜。
1.2 核心玩法循环
plain
Copy
掷骰子 → 选择骆驼/船只 → 移动 → 开辟贸易路线（新城市）→ 交易 → 回合结束
1.3 目标平台
Web端：响应式设计，支持桌面端和移动端浏览器
技术栈建议：HTML5 Canvas/WebGL + JavaScript/TypeScript + Node.js（多人联机）
二、功能需求规格书（PRD）
2.1 核心系统模块
Table
模块	功能描述	优先级
游戏大厅	创建房间、加入房间、匹配系统、规则说明	P0
游戏引擎	回合制逻辑、状态管理、动画系统	P0
地图系统	交互式地图、路线渲染、城市节点	P0
交易系统	货物交换、价格波动、银锭计算	P0
事件系统	陆地/海洋事件卡、随机事件触发	P1
AI系统	单人模式机器人（简单/中等/困难）	P1
社交系统	聊天、表情、好友系统	P2
2.2 详细功能需求
2.2.1 游戏大厅（Lobby）
[ ] 创建房间：设置玩家人数（2-4）、是否公开、密码保护
[ ] 快速匹配：自动匹配在线玩家
[ ] 规则手册：可交互的规则说明页面
[ ] 玩家资料：胜率、游戏场次、成就展示
2.2.2 游戏设置（Setup Phase）
根据规则书第3页：
[ ] 随机分配起始城市：16张城市卡随机分发（每人1张）
[ ] 选择棋子颜色：红/蓝/绿/黄（骆驼+船只）
[ ] 初始资源发放：
起始城市卡右上角标注的初始货物
起始贸易卡放置于对应城市
银锭：2人100/3人120/4人140（供应堆）
[ ] 仓库初始化：4格容量（注意：是4张货物卡，不是4种类型）
2.2.3 游戏流程（Gameplay）
回合流程（规则书第4-7页）：
plain
Copy
1. 掷骰子阶段
   └── 骰子结果：1-4数字 / Event事件面
   
2. 选择阶段（根据骰子结果）
   ├── 数字：选择骆驼（陆地）或船只（海洋）
   └── Event：触发事件卡（骆驼→陆地事件/船只→海洋事件）
   
3. 移动阶段
   ├── 移动步数 ≤ 骰子数字（可选择0步）
   ├── 骆驼只能在黄色陆地路线移动
   ├── 船只只能在蓝色海洋路线移动
   └── 港口城市可切换骆驼/船只（规则书第5页Pic-5）
   
4. 到达城市判定
   ├── 新城市（无贸易卡）：开辟贸易路线
   │   ├── 揭示同色贸易卡放置于城市
   │   └── 奖励：获得2银锭
   └── 已有贸易卡：直接进入交易阶段
   
5. 交易阶段（二选一）
   ├── 选项A：货物交换
   │   ├── 选择贸易卡上的一种货物
   │   ├── 按比率兑换其他货物或银锭
   │   ├── 必须整批交易（不允许半份）
   │   └── 交易后：用新贸易卡覆盖旧卡
   └── 选项B：清仓销售
       └── 任意货物以1银锭/件价格出售
   
6. 回合结束
   └── 检查游戏结束条件
2.2.4 交易系统详细规则
货物交换示例（规则书第6页Pic-8）：
投入2黑胡椒 → 可兑换：
2宝石，或
4碗，或
8银锭
货物类型（规则书第2页）：
香料类：黑胡椒、藏红花、肉桂等
纺织类：丝绸、地毯等
工艺品类：宝石、瓷器、玻璃等
食品类：枣、茶叶等
仓库管理：
容量：4张货物卡（注意是4张，不是4种）
可随时丢弃货物（无收益）
超容量时必须先出售或丢弃
2.2.5 事件系统
触发条件：骰子掷出"Event"面
事件类型：
陆地事件（骆驼）：抽陆地事件卡（红色牌背）
海洋事件（船只）：抽海洋事件卡（蓝色牌背）
事件效果示例（需设计）：
获得/失去银锭
获得/失去货物
额外移动
强制停留
与其他玩家互动
2.2.6 游戏结束判定
结束条件（规则书第7页）：
供应堆的银锭被取完时触发
所有玩家完成相同回合数后游戏结束
若过程中获得银锭，从游戏盒中取用
胜利判定：
银锭数量最多者获胜
平局时：剩余货物最多者获胜
三、技术架构设计
3.1 前端架构
plain
Copy
src/
├── components/          # UI组件
│   ├── Lobby/          # 大厅组件
│   ├── GameBoard/      # 游戏主界面
│   │   ├── Map/        # 地图渲染
│   │   ├── PlayerPanel/# 玩家信息面板
│   │   ├── TradeModal/ # 交易弹窗
│   │   └── EventModal/ # 事件弹窗
│   └── Common/         # 通用组件
├── game/               # 游戏逻辑核心
│   ├── core/           # 游戏引擎
│   ├── entities/       # 实体定义（Player, City, Card等）
│   ├── systems/        # 系统（Trade, Movement, Event）
│   └── utils/          # 工具函数
├── assets/             # 资源文件
│   ├── images/         # 图片资源
│   ├── audio/          # 音效
│   └── data/           # 配置数据（城市、卡片等）
└── network/            # 网络通信（多人模式）
3.2 游戏状态数据结构
TypeScript
Copy
// 核心状态接口
interface GameState {
  phase: 'SETUP' | 'ROLL' | 'MOVE' | 'TRADE' | 'EVENT' | 'END';
  currentPlayer: number;
  players: Player[];
  cities: City[];
  tradeCards: TradeCard[];
  eventCards: {
    land: EventCard[];
    sea: EventCard[];
  };
  silverSupply: number;
  turnCount: number;
  gameEndTriggered: boolean;
}

interface Player {
  id: string;
  name: string;
  color: 'RED' | 'BLUE' | 'GREEN' | 'YELLOW';
  camel: Meeple;
  ship: Meeple;
  activeMeeple: 'CAMEL' | 'SHIP';
  warehouse: GoodsCard[];
  silver: number;
  startCity: CityType;
}

interface City {
  id: string;
  name: string;
  type: 'LAND' | 'PORT' | 'SEA';
  position: { x: number; y: number };
  tradeCard: TradeCard | null;
  connectedRoutes: Route[];
}

interface TradeCard {
  id: string;
  color: string;
  exchanges: {
    from: GoodsType;
    to: { goods?: GoodsType; silver?: number }[];
  }[];
}
3.3 地图数据设计
基于规则书地图（第2-3页）的关键节点：
JavaScript
Copy
const CITIES = [
  // 起始城市
  { id: 'baghdad', name: '巴格达', type: 'PORT', region: 'west' },
  { id: 'heijokyo', name: '平安京', type: 'PORT', region: 'east' },
  
  // 其他城市（基于规则书地图）
  { id: 'constantinople', name: '君士坦丁堡', type: 'PORT' },
  { id: 'alexandria', name: '亚历山大', type: 'PORT' },
  { id: 'samarkand', name: '撒马尔罕', type: 'LAND' },
  { id: 'kashgar', name: '喀什', type: 'LAND' },
  { id: 'chang_an', name: '长安', type: 'LAND' },
  { id: 'guangzhou', name: '广州', type: 'PORT' },
  { id: 'malacca', name: '马六甲', type: 'PORT' },
  { id: 'calicut', name: '卡利卡特', type: 'PORT' },
  { id: 'muscat', name: '马斯喀特', type: 'PORT' },
  // ... 共16个城市
];

const ROUTES = [
  // 陆地路线（黄色）
  { from: 'baghdad', to: 'samarkand', type: 'LAND', distance: 3 },
  { from: 'samarkand', to: 'kashgar', type: 'LAND', distance: 2 },
  // ... 
  
  // 海洋路线（蓝色）
  { from: 'baghdad', to: 'alexandria', type: 'SEA', distance: 2 },
  { from: 'heijokyo', to: 'guangzhou', type: 'SEA', distance: 2 },
  // ...
];