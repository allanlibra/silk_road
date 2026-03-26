/**
 * 测试框架配置文件
 */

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
    browser: 'tests/e2e/**/*.test.html',
    fixtures: 'tests/fixtures/**/*.{js,json}'
  },
  
  // 测试覆盖配置
  coverage: {
    enabled: false,
    directories: [
      'src/modules/**/*.js',
      'server/modules/**/*.js'
    ],
    exclude: [
      '**/*.test.js',
      '**/*.spec.js',
      '**/node_modules/**',
      'tests/**'
    ],
    reporters: ['text', 'html']
  },
  
  // 环境配置
  environment: {
    node: true,
    browser: true,
    serverUrl: 'http://localhost:3000',
    apiBase: '/api'
  },
  
  // 测试类型配置
  testTypes: {
    unit: {
      description: '单元测试 - 测试独立模块功能',
      pattern: '*.test.js',
      timeout: 10000
    },
    integration: {
      description: '集成测试 - 测试模块间交互',
      pattern: '*.test.js',
      timeout: 20000
    },
    e2e: {
      description: '端到端测试 - 测试完整用户流程',
      pattern: '*.test.js',
      timeout: 30000
    },
    browser: {
      description: '浏览器测试 - HTML页面测试',
      pattern: '*.test.html',
      timeout: 15000
    }
  },
  
  // 测试报告配置
  reporting: {
    outputDir: 'tests/reports',
    formats: ['console', 'json', 'html'],
    filename: 'test-report-{timestamp}.html',
    
    // 控制台输出格式
    console: {
      showPassed: true,
      showFailed: true,
      showSkipped: false,
      showDuration: true,
      useEmoji: true
    }
  },
  
  // 测试钩子
  hooks: {
    beforeAll: [],
    afterAll: [],
    beforeEach: [],
    afterEach: []
  },
  
  // 测试过滤器
  filters: {
    tags: [],
    suites: [],
    tests: []
  },
  
  // 并行测试配置
  parallel: {
    enabled: false,
    maxWorkers: 4
  }
};