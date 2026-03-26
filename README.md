# 🐫 丝绸之路贸易游戏 🚢

![版本](https://img.shields.io/badge/版本-1.0.0-blue)
![状态](https://img.shields.io/badge/状态-开发中-yellow)
![许可证](https://img.shields.io/badge/许可证-MIT-green)
![Node.js](https://img.shields.io/badge/Node.js-18.x-success)

丝绸之路贸易游戏是一款基于网页的2-4人策略桌游，玩家扮演丝绸之路上的商人，通过骆驼和船只运输货物，在不同城市间进行贸易，最终成为最富有的商人。

## ✨ 特色功能

- **🎮 双模式支持**：本地多人游戏与在线多人联机
- **🌍 真实地图**：基于历史丝绸之路的互动式地图
- **📊 动态经济**：实时波动的市场价格系统
- **👥 多人对战**：支持2-4人实时对战
- **🔄 季节系统**：季节变化影响交易和移动
- **📱 响应式设计**：适配桌面端和移动端
- **🎲 随机事件**：丰富的事件系统增加游戏乐趣

## 🚀 快速开始

### 1. 环境要求

- **Node.js** >= 18.x (用于联机服务器)
- 现代浏览器 (Chrome 90+, Firefox 88+, Safari 14+)
- Python 3.x (可选，用于静态服务器)

### 2. 启动游戏

#### 方式一：直接打开静态文件
```bash
# 打开主页面
open index.html
# 或
xdg-open index.html
```

#### 方式二：使用开发服务器
```bash
# 安装依赖（如果需要）
npm install

# 启动游戏
./start.sh
# 或
python3 -m http.server 8080
```

#### 方式三：启动联机服务器
```bash
cd server
npm start
# 服务器将在 http://localhost:3000 启动
```

### 3. 选择游戏模式

1. **本地游戏**：适合同设备轮流游玩，2-4人
2. **在线多人**：创建或加入房间，与全球玩家对战

## 🎮 游戏玩法

### 游戏目标
成为最富有的商人，通过在不同城市间运输和交易货物来积累白银。

### 核心流程
```
掷骰子 → 选择交通工具 → 移动 → 交易 → 回合结束
```

### 详细规则

#### 1. 游戏设置
- **玩家人数**：2-4人
- **起始资源**：根据人数分配白银和货物
- **起始城市**：随机分配不同的起始城市

#### 2. 回合流程
1. **掷骰子阶段**
   - 骰子结果：数字1-5或"事件"
   - 数字：获得对应行动点数
   - 事件：触发随机事件

2. **移动阶段**
   - **骆驼形态**：只能在陆地移动
   - **帆船形态**：只能在海洋移动
   - **港口城市**：可切换骆驼/帆船形态

3. **交易阶段**
   - 到达城市后可进行交易
   - 根据当前城市行情进行货物兑换
   - 交易后刷新城市行情

4. **季节事件**
   - 每3个月触发季节变化
   - 不同地区受不同季节影响
   - 影响价格、移动消耗等

#### 3. 货物类型
- **奢侈品**：丝绸、宝石、瓷器
- **香料**：黑胡椒、藏红花、肉桂
- **食品**：茶叶、枣子、香料
- **白银**：通用货币，用于交易

#### 4. 获胜条件
- 当游戏达到预设回合数或特定条件时结束
- 拥有最多白银的玩家获胜
- 平局时，货物数量多的玩家获胜

## 🏗️ 项目结构

```
silk_road/
├── 📁 app/                    # 应用文件
├── 📁 docs/                   # 文档
│   ├── DEVELOPMENT.md         # 开发指南
│   ├── MULTIPLAYER_IMPLEMENTATION_PLAN.md  # 多人联机计划
│   ├── silkroad_plan.md       # 游戏设计计划
│   └── development_progress.md # 开发进度
├── 📁 server/                 # 联机服务器
│   ├── server.js              # 服务器主文件
│   ├── package.json
│   └── 📁 modules/            # 服务器模块
│       ├── connection-manager.js # 连接管理
│       ├── game-sync.js       # 游戏同步
│       └── room-manager.js    # 房间管理
├── 📁 src/                    # 游戏源码
│   └── 📁 modules/            # 游戏模块
│       ├── game-state.js      # 游戏状态管理
│       ├── map-renderer.js    # 地图渲染
│       ├── trade-system.js    # 交易系统
│       ├── player-manager.js  # 玩家管理
│       └── 📁 network/        # 网络模块
│           ├── network-manager.js    # 网络管理
│           └── multiplayer-adapter.js # 联机适配器
├── 📁 tests/                  # 测试框架
│   ├── README.md              # 测试说明
│   ├── run-tests.js           # 测试运行器
│   └── 📁 framework/          # 测试框架核心
├── 📄 index.html              # 模式选择页面
├── 📄 multiplayer.html        # 联机游戏页面
├── 📄 interactive-map-v4.html # 本地游戏页面
├── 📄 package.json            # 项目配置
├── 📄 start.sh                # 启动脚本
└── 📄 LICENSE                 # MIT许可证
```

## 🔧 技术架构

### 前端架构
- **ES6 模块化**：使用原生 JavaScript 模块
- **Canvas 渲染**：基于 HTML5 Canvas 的交互式地图
- **响应式设计**：适配不同屏幕尺寸
- **事件驱动**：基于事件系统的游戏逻辑

### 后端架构
- **Node.js + Socket.io**：实时多人联机
- **房间系统**：支持多房间并行游戏
- **状态同步**：实时游戏状态同步
- **错误处理**：健壮的网络错误处理机制

### 核心模块

#### 1. GameState 游戏状态管理
```javascript
// 管理游戏全局状态
import { createGameState } from './src/modules/game-state.js';
const gameState = createGameState();
```

#### 2. MapRenderer 地图渲染
```javascript
// 渲染交互式丝绸之路地图
import { initMap, renderMap } from './src/modules/map-renderer.js';
```

#### 3. TradeSystem 交易系统
```javascript
// 处理复杂的货物交易逻辑
import { initTradeSystem, executeTrade } from './src/modules/trade-system.js';
```

#### 4. PlayerManager 玩家管理
```javascript
// 管理玩家回合和移动逻辑
import { initPlayerManager, getCurrentPlayer } from './src/modules/player-manager.js';
```

#### 5. NetworkManager 网络管理
```javascript
// 处理多人联机通信
import { networkManager } from './src/modules/network/network-manager.js';
```

## 📡 多人联机系统

### 房间系统
- **创建房间**：设置名称、密码、玩家人数
- **加入房间**：输入房间号或从列表选择
- **自动匹配**：快速匹配在线玩家
- **房间状态**：实时显示玩家准备情况

### 游戏同步
- **实时同步**：玩家位置、货物、白银实时同步
- **回合管理**：服务器控制回合切换
- **动作验证**：防止作弊行为
- **断线重连**：支持玩家断线后重新加入

### 聊天系统
- **实时聊天**：房间内文字聊天
- **系统消息**：游戏事件和系统通知
- **表情支持**：简单表情符号

## 🧪 测试框架

项目包含完整的测试框架，支持多种测试类型：

### 运行测试
```bash
# 运行所有测试
npm test

# 运行单元测试
npm run test:unit

# 运行集成测试
npm run test:integration

# 运行端到端测试
npm run test:e2e

# 生成详细报告
npm run test:report

# 浏览器测试
npm run test:browser
```

### 测试类型
- **单元测试**：测试独立模块功能
- **集成测试**：测试模块间交互
- **端到端测试**：测试完整用户流程
- **浏览器测试**：测试浏览器兼容性

## 🛠️ 开发指南

### 1. 环境搭建
```bash
# 克隆项目
git clone <repository-url>
cd silk_road

# 启动开发服务器
./start.sh

# 或启动联机服务器
cd server
npm start
```

### 2. 代码规范
- **命名规范**：
  - 类名：PascalCase (`GameState`, `MapRenderer`)
  - 函数名：camelCase (`renderMap`, `refreshCityMarket`)
  - 常量名：UPPER_SNAKE_CASE (`FIXED_CITIES`)

- **模块化设计**：每个模块单一职责
- **注释要求**：重要函数和方法添加 JSDoc 注释

### 3. 添加新功能
1. **分析需求**：确定功能范围和数据结构
2. **实现模块**：在对应模块中添加功能
3. **编写测试**：添加相关测试用例
4. **集成测试**：验证与其他模块的兼容性

### 4. 调试技巧
```javascript
// 浏览器控制台可用的调试命令
window.debug.gameState()     // 查看游戏状态
window.debug.addLog()        // 添加调试日志
window.debug.updateUI()      // 手动刷新界面
```

## 📈 扩展开发

### 添加新货物
在 `src/modules/game-state.js` 中添加：
```javascript
{
  id: 'new_goods',
  name: '新货物',
  emoji: '🎁',
  globalValue: 5,
  category: 'luxury'
}
```

### 添加新城市
在 `src/modules/game-state.js` 中添加：
```javascript
{
  id: 'new_city',
  name: '新城市',
  type: 'port',
  region: 'east',
  x: 0.5,
  y: 0.5,
  color: '#4a90e2'
}
```

### 添加新事件
在游戏逻辑中添加随机事件：
```javascript
const newEvent = {
  title: '新事件',
  description: '事件描述',
  effect: '效果描述',
  applyEffect: function(player) {
    // 事件效果实现
  }
};
```

## 📊 性能优化

### 渲染优化
- **Canvas 优化**：脏矩形渲染、渲染节流
- **缓存策略**：计算结果缓存、DOM 元素复用
- **内存管理**：及时清理缓存、避免内存泄漏

### 网络优化
- **数据压缩**：游戏状态差分传输
- **连接管理**：自动重连、心跳检测
- **带宽优化**：减少不必要的数据传输

## 🐛 故障排除

### 常见问题

#### 1. 地图不显示
- 检查浏览器是否支持 Canvas
- 查看控制台是否有 JavaScript 错误
- 验证资源文件是否正确加载

#### 2. 联机连接失败
- 确认服务器是否正在运行
- 检查防火墙设置
- 查看网络连接状态

#### 3. 游戏逻辑异常
- 查看浏览器控制台错误信息
- 检查游戏状态数据
- 使用调试命令排查问题

#### 4. 模块导入错误
- 确认使用 `type="module"` 属性
- 检查文件路径是否正确
- 验证模块导出语句

### 调试工具
1. **浏览器开发者工具**
   - Console：查看日志和错误
   - Sources：调试 JavaScript
   - Network：监控网络请求

2. **游戏内置调试**
   ```javascript
   // 在浏览器控制台中输入
   window.debug // 查看所有调试命令
   ```

## 🤝 贡献指南

欢迎为丝绸之路项目做出贡献！

### 贡献流程
1. **Fork 仓库**：创建项目副本
2. **创建分支**：`git checkout -b feature/新功能`
3. **提交代码**：编写代码并添加测试
4. **推送分支**：`git push origin feature/新功能`
5. **提交 PR**：创建 Pull Request
6. **代码审查**：等待维护者审查

### 贡献类型
- **新功能**：添加游戏功能或系统
- **Bug 修复**：修复已知问题
- **性能优化**：提升游戏性能
- **文档改进**：完善文档和注释
- **测试添加**：增加测试覆盖率

### 代码标准
- 遵循现有的代码风格
- 添加适当的注释
- 包含必要的测试
- 更新相关文档

## 🔮 未来计划

### 短期目标 (1-3个月)
- [ ] 添加 AI 对手（单人模式）
- [ ] 完善成就系统
- [ ] 添加更多货物类型
- [ ] 优化移动端体验

### 中期目标 (3-6个月)
- [ ] 添加贸易卡系统
- [ ] 实现事件卡系统
- [ ] 添加音效和音乐
- [ ] 支持更多语言

### 长期目标 (6-12个月)
- [ ] 移动应用版本
- [ ] Steam 版本
- [ ] 游戏扩展包
- [ ] 云存档系统

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

## 🙏 致谢

- 感谢所有贡献者和测试者
- 感谢开源社区的优秀工具和库
- 特别感谢丝绸之路历史研究者提供的灵感

## 📞 支持与反馈

如果您遇到问题或有建议：

1. **查看文档**：查阅本文档和项目文档
2. **提交 Issue**：在项目仓库提交问题
3. **联系维护者**：通过项目联系方式

---

**丝绸之路贸易游戏 v1.0.0**  
*重现丝路传奇，体验贸易荣光* 🐫🚢

*"路漫漫其修远兮，吾将上下而求索" - 《离骚》*