# 丝绸之路测试框架

![测试框架架构](https://img.shields.io/badge/状态-已完成-brightgreen)
![版本](https://img.shields.io/badge/版本-v1.0.0-blue)
![Node.js](https://img.shields.io/badge/Node.js-18.x-green)

## 📚 概述

丝绸之路项目测试框架是一个现代化、模块化的测试解决方案，专为丝绸之路游戏项目设计。该框架支持多种测试类型，提供丰富的测试报告，并具有友好的命令行界面。

## 🏗️ 架构设计

### 目录结构
```
tests/
├── framework/           # 测试框架核心
│   ├── test-runner.js      # 测试运行器
│   ├── test-config.js      # 配置文件
│   ├── test-template.js    # 测试模板
│   └── report-generator.js # 报告生成器
├── unit/               # 单元测试
│   ├── game-state.test.js
│   ├── market-system.test.js
│   └── trade-system.test.js
├── integration/        # 集成测试
│   └── multiplayer.test.js
├── e2e/               # 端到端测试
│   ├── test_auto_mode_switch.html
│   ├── test_countdown.html
│   └── test_multiplayer_mode.html
├── fixtures/          # 测试数据
│   └── game-data.json
├── reports/           # 测试报告
├── run-tests.js       # 主运行脚本
└── README.md          # 说明文档
```

### 测试类型说明

| 类型 | 描述 | 适用场景 |
|------|------|----------|
| **单元测试** | 测试独立模块的功能 | 游戏状态管理、交易系统、玩家管理 |
| **集成测试** | 测试模块间的交互 | 联机功能、网络通信、数据同步 |
| **端到端测试** | 测试完整用户流程 | 游戏流程、UI交互、用户场景 |
| **浏览器测试** | 在浏览器中测试页面 | HTML页面功能、样式兼容性 |

## 🚀 快速开始

### 1. 安装依赖
项目使用Node.js环境，无需额外安装：
```bash
# 确保Node.js版本 >= 18.x
node --version
```

### 2. 运行测试

```bash
# 运行所有测试
npm test

# 运行单元测试
npm run test:unit

# 运行集成测试
npm run test:integration

# 运行端到端测试
npm run test:e2e

# 运行浏览器测试（提示信息）
npm run test:browser

# 详细输出模式
npm run test:verbose

# 生成JSON报告
npm run test:report

# 查看帮助
npm run test:help
```

### 3. 命令行选项

```bash
# 运行特定类型测试
node tests/run-tests.js --type=unit

# 运行特定测试套件
node tests/run-tests.js --suite="游戏状态模块测试"

# 详细输出，遇到失败停止
node tests/run-tests.js --verbose --bail

# 设置超时时间
node tests/run-tests.js --timeout=10000

# 输出HTML报告
node tests/run-tests.js --output=html

# 查看帮助
node tests/run-tests.js --help
```

## 📝 编写测试用例

### 单元测试示例

```javascript
// tests/unit/game-state.test.js
const { suite, test, beforeAll, afterAll, beforeEach, afterEach, assert } = require('../framework/test-runner');

suite('游戏状态模块测试', 'unit')
  .beforeAll(() => {
    console.log('开始游戏状态模块测试...');
  })
  .afterAll(() => {
    console.log('游戏状态模块测试完成');
  })
  .test('应该正确创建游戏状态', () => {
    // 模拟测试代码
    const mockGameState = {
      players: [],
      turn: 1,
      currentPlayerIndex: 0
    };
    
    assert.truthy(mockGameState, '游戏状态应该存在');
    assert.equal(mockGameState.turn, 1, '初始回合应该为1');
    assert.equal(mockGameState.currentPlayerIndex, 0, '初始玩家索引应该为0');
  })
  .test('应该正确添加玩家', () => {
    const players = [];
    const newPlayer = { id: 1, name: '测试玩家', silver: 50 };
    players.push(newPlayer);
    
    assert.equal(players.length, 1, '玩家数组应该包含1个玩家');
    assert.equal(players[0].name, '测试玩家', '玩家名称应该正确');
    assert.equal(players[0].silver, 50, '玩家银两应该为50');
  });
```

### 集成测试示例

```javascript
// tests/integration/multiplayer.test.js
const { suite, test, assert } = require('../framework/test-runner');

suite('联机功能集成测试', 'integration')
  .test('应该正确处理房间创建', () => {
    const roomData = {
      id: 'TEST123',
      players: [
        { id: 'player1', name: '房主', isHost: true },
        { id: 'player2', name: '玩家2', isHost: false }
      ]
    };
    
    assert.equal(roomData.players.length, 2, '房间应该有2名玩家');
    assert.truthy(roomData.players[0].isHost, '第一个玩家应该是房主');
    assert.falsy(roomData.players[1].isHost, '第二个玩家不应该是房主');
  });
```

### 断言函数

框架提供以下断言函数：

```javascript
assert.equal(actual, expected, message)        // 严格相等
assert.notEqual(actual, expected, message)     // 不相等
assert.deepEqual(actual, expected, message)    // 深度相等
assert.truthy(value, message)                  // 为真值
assert.falsy(value, message)                   // 为假值
assert.throws(fn, message)                     // 抛出异常
```

### 生命周期钩子

```javascript
suite('测试套件', 'unit')
  .beforeAll(() => {})      // 在所有测试之前执行一次
  .afterAll(() => {})       // 在所有测试之后执行一次
  .beforeEach(() => {})     // 在每个测试之前执行
  .afterEach(() => {})      // 在每个测试之后执行
  .test('测试用例', () => {});
```

## 📊 测试报告

### 控制台报告
```
🚀 丝绸之路测试框架 - 启动测试运行
============================================================

🔍 自动发现测试文件...
📂 发现 3 个 unit 测试文件

▶️  开始运行测试...
🏷️  测试套件: 游戏状态模块测试
  ✅ 应该正确创建游戏状态 (15ms)
  ✅ 应该正确添加玩家 (8ms)

📊 测试总结
============================================================
✅ 通过: 2
❌ 失败: 0
⏭️  跳过: 0
📈 总计: 2
🎯 通过率: 100%
⏱️  耗时: 45ms
============================================================
```

### HTML报告
生成美观的HTML报告，包含：
- 测试统计摘要卡片
- 详细的测试套件和用例列表
- 通过率进度条
- 失败的测试详情
- 交互式错误展示

![HTML报告示例](https://via.placeholder.com/800x400/1a1a2e/ffffff?text=HTML测试报告截图)

### JSON报告
生成结构化的JSON报告，便于自动化处理：
```json
{
  "meta": {
    "timestamp": "2024-01-01T12:00:00Z",
    "project": "丝绸之路游戏",
    "version": "1.0.0"
  },
  "summary": {
    "total": 10,
    "passed": 9,
    "failed": 1,
    "skipped": 0,
    "passRate": 90,
    "duration": 1234
  },
  "results": {
    // 详细测试结果
  }
}
```

## 🔧 配置文件

`tests/framework/test-config.js` 包含所有配置选项：

```javascript
module.exports = {
  // 测试运行选项
  runner: {
    verbose: true,
    timeout: 30000,
    bail: false,
    reporter: 'console'
  },
  
  // 测试路径配置
  paths: {
    unit: 'tests/unit/**/*.test.js',
    integration: 'tests/integration/**/*.test.js',
    e2e: 'tests/e2e/**/*.test.js',
    browser: 'tests/e2e/**/*.test.html'
  },
  
  // 环境配置
  environment: {
    node: true,
    browser: true,
    serverUrl: 'http://localhost:3000'
  }
};
```

## 📁 现有测试文件整理

已整理现有测试文件到相应目录：

### 单元测试 (tests/unit/)
- `test_globalvalue.js` - 全局值测试
- `test_new_market_system.js` - 新市场系统测试
- `test_silver_fluctuation.js` - 银两波动测试
- `test_silver_rate.js` - 银两汇率测试

### 端到端测试 (tests/e2e/)
- `test_auto_mode_switch.html` - 自动模式切换测试
- `test_countdown.html` - 倒计时功能测试
- `test_grid_fix.html` - 格子修复测试
- `test_map_display_fix.html` - 地图显示修复测试
- `test_map_optimization.html` - 地图优化测试
- `test_market_refresh.html` - 市场刷新测试
- `test_multiplayer_mode.html` - 多人游戏模式测试
- `test_pathpoint_zindex.html` - 路径点层级测试
- `test_player_name.html` - 玩家名称测试

## 🎯 最佳实践

### 1. 测试命名规范
- 测试文件使用 `.test.js` 后缀
- 测试套件名称描述模块功能
- 测试用例名称使用"应该..."描述预期行为

### 2. 测试组织结构
- 按功能模块组织测试套件
- 每个测试用例只测试一个功能点
- 使用`beforeEach`准备测试数据

### 3. 错误处理
- 使用有意义的断言消息
- 测试异常情况的处理
- 确保测试的独立性和可重复性

### 4. 性能考虑
- 避免在测试中使用真实网络请求
- 使用模拟数据替代真实数据
- 保持测试执行速度快

## 🔍 调试技巧

### 1. 查看详细输出
```bash
npm run test:verbose
```

### 2. 运行特定测试
```bash
node tests/run-tests.js --suite="游戏状态模块测试"
```

### 3. 查看测试报告
```bash
# 生成HTML报告
node tests/run-tests.js --output=html

# 报告保存在 tests/reports/ 目录
open tests/reports/test-report-*.html
```

### 4. 调试失败的测试
- 查看控制台错误信息
- 检查测试数据和预期值
- 使用`console.log`调试复杂逻辑

## 🤝 贡献指南

### 1. 添加新测试
1. 确定测试类型（单元/集成/e2e）
2. 在对应目录创建测试文件
3. 使用框架提供的API编写测试
4. 运行测试确保通过

### 2. 修改现有测试
1. 运行相关测试确保现有功能正常
2. 修改测试逻辑
3. 重新运行测试验证修改

### 3. 报告问题
1. 描述问题现象
2. 提供重现步骤
3. 包含相关测试文件
4. 提交Issue到项目仓库

## 📈 未来规划

### 短期目标
- [ ] 添加测试覆盖率统计
- [ ] 支持并行测试执行
- [ ] 添加CI/CD集成示例

### 中期目标
- [ ] 添加性能测试模块
- [ ] 支持数据库测试
- [ ] 添加API测试支持

### 长期目标
- [ ] 可视化测试报告界面
- [ ] 智能测试生成
- [ ] 跨平台测试支持

## 📞 支持与反馈

如有问题或建议，请：

1. 查看项目文档
2. 运行 `npm run test:help`
3. 提交Issue到项目仓库
4. 联系项目维护者

---

**丝绸之路测试框架 v1.0.0**  
*质量保障，贸易无忧* 🐫🚢