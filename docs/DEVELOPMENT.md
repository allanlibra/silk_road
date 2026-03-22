# 开发指南

本文档提供丝绸之路贸易游戏的开发指南和最佳实践。

## 项目结构

```
silk_road/
├── public/              # 静态文件
│   └── index.html      # 主游戏页面
├── src/                # 源代码
│   ├── modules/        # 游戏模块
│   │   ├── game-state.js      # 游戏状态管理
│   │   ├── map-renderer.js    # 地图渲染
│   │   ├── trade-system.js    # 贸易系统
│   │   └── player-manager.js  # 玩家管理
│   └── utils/          # 工具函数
├── docs/               # 文档
├── tests/              # 测试文件
├── package.json        # 项目配置
├── README.md           # 项目说明
└── start.sh            # 启动脚本
```

## 模块架构

### 1. GameState (游戏状态)

**文件**: `src/modules/game-state.js`

**职责**:
- 定义游戏常量（城市、货物、路线等）
- 管理游戏全局状态
- 提供状态访问和修改接口

**核心数据结构**:
```javascript
class GameState {
  constructor() {
    this.map = {
      cities: [],      // 城市列表
      grids: [],       // 格子列表
      connections: [], // 路线连接
      scale: 1,        // 地图缩放
      offsetX: 0,      // 地图偏移X
      offsetY: 0       // 地图偏移Y
    };
    this.players = []; // 玩家列表
    this.currentPlayerIndex = 0; // 当前玩家索引
    this.date = {      // 游戏日期
      year: 1,
      month: 1,
      seasonEventActive: false
    };
    // ... 其他状态
  }
}
```

### 2. MapRenderer (地图渲染)

**文件**: `src/modules/map-renderer.js`

**职责**:
- 渲染地图（城市、路线、格子）
- 处理地图交互（缩放、拖拽）
- 更新玩家位置显示

**核心功能**:
- `renderMap()`: 渲染整个地图
- `drawCities()`: 绘制城市
- `drawConnections()`: 绘制路线
- `drawPlayer()`: 绘制玩家位置

### 3. TradeSystem (贸易系统)

**文件**: `src/modules/trade-system.js`

**职责**:
- 管理货物价格和行情
- 处理交易逻辑
- 计算利润和兑换比例

**核心功能**:
- `refreshCityMarket()`: 刷新城市行情
- `buyCargo()`: 购买货物
- `sellCargo()`: 出售货物
- `getMarketRates()`: 获取当前行情

### 4. PlayerManager (玩家管理)

**文件**: `src/modules/player-manager.js`

**职责**:
- 管理玩家回合
- 处理移动逻辑
- 计算可达位置

**核心功能**:
- `rollDice()`: 投掷骰子
- `selectCity()`: 选择城市移动
- `selectGrid()`: 选择格子移动
- `endTurn()`: 结束回合

## 开发流程

### 1. 环境设置

```bash
# 克隆项目
git clone <repository-url>
cd silk_road

# 启动开发服务器
./start.sh
# 或
npm start
```

### 2. 代码规范

#### JavaScript 规范
- 使用 ES6+ 语法
- 使用 `const` 和 `let`，避免 `var`
- 使用箭头函数
- 使用模板字符串
- 使用模块化导入导出

#### 命名规范
- 类名：PascalCase (`GameState`, `MapRenderer`)
- 函数名：camelCase (`renderMap`, `refreshCityMarket`)
- 变量名：camelCase (`currentPlayer`, `marketRates`)
- 常量名：UPPER_SNAKE_CASE (`FIXED_CITIES`, `CARGO_TYPES`)

#### 注释规范
```javascript
/**
 * 刷新城市行情
 * @param {string} cityId - 城市ID
 * @returns {void}
 */
function refreshCityMarket(cityId) {
  // 实现逻辑
}
```

### 3. 添加新功能

#### 步骤1: 分析需求
- 确定功能范围
- 设计数据结构
- 规划接口

#### 步骤2: 实现模块
- 在相应模块中添加功能
- 保持单一职责原则
- 添加必要的测试

#### 步骤3: 集成测试
- 测试功能是否正常工作
- 检查与其他模块的兼容性
- 验证用户体验

### 4. 调试技巧

#### 浏览器开发者工具
- 使用 Console 查看日志
- 使用 Sources 调试 JavaScript
- 使用 Network 监控请求

#### 游戏调试命令
```javascript
// 在浏览器控制台中可用的调试命令
window.gameState // 查看游戏状态
window.addLog('调试信息', 'system') // 添加日志
```

## 扩展开发

### 添加新货物

1. 在 `game-state.js` 的 `CARGO_TYPES` 数组中添加：
```javascript
{
  id: 'new_goods',
  name: '新货物',
  emoji: '🎁',
  globalValue: 5,
  description: '货物描述',
  category: 'luxury' // 'luxury', 'food', 'daily'
}
```

2. 更新相关函数：
- `initializeCityPrices()`: 初始化价格
- `generateCityPriceCoefficients()`: 生成价格系数

### 添加新城市

1. 在 `game-state.js` 的 `FIXED_CITIES` 数组中添加：
```javascript
{
  id: 'new_city',
  name: '新城市',
  type: 'port', // 'port' 或 'land'
  region: 'east', // 'west', 'central', 'east', 'sea'
  x: 0.5,
  y: 0.5,
  color: '#4a90e2'
}
```

2. 添加连接路线到 `FIXED_ROUTES`

### 添加新事件

1. 在 `game-state.js` 的 `EVENTS` 数组中添加：
```javascript
{
  title: '新事件',
  description: '事件描述',
  effect: '事件效果描述',
  applyEffect: function(player) {
    // 事件效果实现
  }
}
```

## 性能优化

### 1. 渲染优化
- 使用脏矩形渲染
- 实现渲染节流
- 缓存计算结果

### 2. 内存优化
- 及时清理缓存
- 避免内存泄漏
- 使用对象池

### 3. 网络优化
- 压缩静态资源
- 使用浏览器缓存
- 减少HTTP请求

## 测试

### 单元测试
```bash
# 运行测试
node tests/test_silver_rate.js
```

### 手动测试
1. 启动游戏服务器
2. 访问游戏页面
3. 测试各项功能：
   - 玩家选择
   - 骰子投掷
   - 移动功能
   - 贸易系统
   - 季节事件

## 部署

### 静态部署
```bash
# 构建（如果需要）
# 将 public/ 目录上传到静态主机
```

### Docker 部署
```dockerfile
FROM nginx:alpine
COPY public/ /usr/share/nginx/html
EXPOSE 80
```

## 故障排除

### 常见问题

#### 1. 模块导入失败
- 检查文件路径是否正确
- 确认使用 `type="module"` 属性
- 检查浏览器控制台错误

#### 2. 地图渲染异常
- 检查 Canvas 尺寸
- 验证坐标计算
- 查看控制台错误信息

#### 3. 交易逻辑错误
- 检查行情数据
- 验证货物数量
- 调试交易函数

### 调试工具
- 浏览器开发者工具
- `console.log()` 调试
- 游戏内置日志系统

## 贡献指南

1. Fork 项目
2. 创建功能分支
3. 编写代码并添加测试
4. 提交 Pull Request
5. 等待代码审查

## 许可证

MIT License - 详见 LICENSE 文件