/**
 * 丝绸之路测试框架 - 测试运行器
 * 
 * 支持多种测试类型：
 * 1. 单元测试（Unit Tests）- 测试独立模块功能
 * 2. 集成测试（Integration Tests）- 测试模块间交互
 * 3. 端到端测试（E2E Tests）- 测试完整用户流程
 * 4. 浏览器测试（Browser Tests）- HTML页面测试
 */

class TestRunner {
  constructor(options = {}) {
    this.options = {
      verbose: true,
      timeout: 30000,
      bail: false,
      reporter: 'console',
      ...options
    };
    
    this.tests = {
      unit: [],
      integration: [],
      e2e: [],
      browser: []
    };
    
    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      duration: 0
    };
    
    this.currentSuite = null;
    this.currentTest = null;
  }

  // 注册测试套件
  suite(name, type = 'unit') {
    this.currentSuite = {
      name,
      type,
      tests: [],
      beforeAll: null,
      afterAll: null,
      beforeEach: null,
      afterEach: null
    };
    
    this.tests[type].push(this.currentSuite);
    return this;
  }

  // 注册测试用例
  test(name, fn) {
    if (!this.currentSuite) {
      throw new Error('必须在suite()中定义测试用例');
    }
    
    this.currentSuite.tests.push({
      name,
      fn,
      suite: this.currentSuite.name,
      type: this.currentSuite.type,
      status: 'pending',
      error: null,
      duration: 0
    });
    
    return this;
  }

  // 生命周期钩子
  beforeAll(fn) {
    if (this.currentSuite) {
      this.currentSuite.beforeAll = fn;
    }
    return this;
  }

  afterAll(fn) {
    if (this.currentSuite) {
      this.currentSuite.afterAll = fn;
    }
    return this;
  }

  beforeEach(fn) {
    if (this.currentSuite) {
      this.currentSuite.beforeEach = fn;
    }
    return this;
  }

  afterEach(fn) {
    if (this.currentSuite) {
      this.currentSuite.afterEach = fn;
    }
    return this;
  }

  // 运行所有测试
  async run() {
    const startTime = Date.now();
    
    console.log('🚀 开始运行丝绸之路测试框架');
    console.log('='.repeat(60));
    
    // 按类型运行测试
    for (const [type, suites] of Object.entries(this.tests)) {
      if (suites.length > 0) {
        console.log(`\n📊 运行 ${this.getTypeName(type)} 测试 (${suites.length} 个套件)`);
        console.log('-'.repeat(40));
        
        for (const suite of suites) {
          await this.runSuite(suite);
          
          if (this.options.bail && this.results.failed > 0) {
            console.log('\n⏹️  测试因失败而终止 (bail模式)');
            break;
          }
        }
      }
    }
    
    this.results.duration = Date.now() - startTime;
    
    // 输出总结
    this.printSummary();
    
    return this.results;
  }

  // 运行测试套件
  async runSuite(suite) {
    console.log(`\n🏷️  测试套件: ${suite.name}`);
    
    try {
      // 运行 beforeAll 钩子
      if (suite.beforeAll) {
        await suite.beforeAll();
      }
      
      for (const test of suite.tests) {
        this.currentTest = test;
        this.results.total++;
        
        try {
          // 运行 beforeEach 钩子
          if (suite.beforeEach) {
            await suite.beforeEach();
          }
          
          const testStartTime = Date.now();
          
          // 运行测试函数
          await this.runWithTimeout(test.fn, this.options.timeout);
          
          test.duration = Date.now() - testStartTime;
          test.status = 'passed';
          this.results.passed++;
          
          if (this.options.verbose) {
            console.log(`  ✅ ${test.name} (${test.duration}ms)`);
          }
          
        } catch (error) {
          test.status = 'failed';
          test.error = error;
          this.results.failed++;
          
          console.log(`  ❌ ${test.name} - ${error.message}`);
          if (this.options.verbose && error.stack) {
            console.log(`     ${error.stack.split('\n')[1]}`);
          }
          
          if (this.options.bail) {
            throw error;
          }
          
        } finally {
          // 运行 afterEach 钩子
          if (suite.afterEach) {
            try {
              await suite.afterEach();
            } catch (error) {
              console.log(`  ⚠️  afterEach 钩子错误: ${error.message}`);
            }
          }
          
          this.currentTest = null;
        }
      }
      
    } catch (error) {
      console.log(`  💥 测试套件执行错误: ${error.message}`);
      
    } finally {
      // 运行 afterAll 钩子
      if (suite.afterAll) {
        try {
          await suite.afterAll();
        } catch (error) {
          console.log(`  ⚠️  afterAll 钩子错误: ${error.message}`);
        }
      }
    }
  }

  // 带超时的测试运行
  async runWithTimeout(fn, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`测试超时 (${timeout}ms)`));
      }, timeout);
      
      Promise.resolve(fn())
        .then(resolve)
        .catch(reject)
        .finally(() => clearTimeout(timer));
    });
  }

  // 获取测试类型名称
  getTypeName(type) {
    const names = {
      unit: '单元测试',
      integration: '集成测试',
      e2e: '端到端测试',
      browser: '浏览器测试'
    };
    
    return names[type] || type;
  }

  // 输出测试总结
  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📈 测试总结');
    console.log('='.repeat(60));
    
    const passRate = this.results.total > 0 
      ? Math.round((this.results.passed / this.results.total) * 100) 
      : 0;
    
    console.log(`✅ 通过: ${this.results.passed}`);
    console.log(`❌ 失败: ${this.results.failed}`);
    console.log(`⏭️  跳过: ${this.results.skipped}`);
    console.log(`📊 总计: ${this.results.total}`);
    console.log(`🎯 通过率: ${passRate}%`);
    console.log(`⏱️  耗时: ${this.results.duration}ms`);
    
    if (this.results.failed > 0) {
      console.log('\n🔍 失败的测试:');
      for (const [type, suites] of Object.entries(this.tests)) {
        for (const suite of suites) {
          for (const test of suite.tests) {
            if (test.status === 'failed') {
              console.log(`  • ${suite.name} - ${test.name}: ${test.error?.message}`);
            }
          }
        }
      }
    }
    
    console.log('\n' + '='.repeat(60));
    
    // 返回适当的退出码
    if (this.results.failed > 0) {
      process.exitCode = 1;
    }
  }

  // 断言函数
  static assert = {
    equal(actual, expected, message = '') {
      if (actual !== expected) {
        throw new Error(`断言失败: ${message}\n期望: ${expected}\n实际: ${actual}`);
      }
    },
    
    notEqual(actual, expected, message = '') {
      if (actual === expected) {
        throw new Error(`断言失败: ${message}\n期望不等于: ${expected}\n实际: ${actual}`);
      }
    },
    
    deepEqual(actual, expected, message = '') {
      const actualJson = JSON.stringify(actual);
      const expectedJson = JSON.stringify(expected);
      if (actualJson !== expectedJson) {
        throw new Error(`断言失败: ${message}\n期望: ${expectedJson}\n实际: ${actualJson}`);
      }
    },
    
    truthy(value, message = '') {
      if (!value) {
        throw new Error(`断言失败: ${message}\n期望为真值\n实际: ${value}`);
      }
    },
    
    falsy(value, message = '') {
      if (value) {
        throw new Error(`断言失败: ${message}\n期望为假值\n实际: ${value}`);
      }
    },
    
    throws(fn, message = '') {
      let threw = false;
      try {
        fn();
      } catch (error) {
        threw = true;
      }
      
      if (!threw) {
        throw new Error(`断言失败: ${message}\n期望函数抛出异常`);
      }
    }
  };
}

// 导出单例实例
const testRunner = new TestRunner();
const { suite, test, beforeAll, afterAll, beforeEach, afterEach } = testRunner;
const assert = TestRunner.assert;

// 运行测试的快捷方式
const runTests = (options) => testRunner.run(options);

// ES模块导出
export {
  TestRunner,
  testRunner,
  suite,
  test,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  assert,
  runTests
};

// 默认导出
export default testRunner;
