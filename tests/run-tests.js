#!/usr/bin/env node

/**
 * 丝绸之路测试框架 - 主运行脚本
 * 
 * 使用方法：
 * 1. 运行所有测试: node tests/run-tests.js
 * 2. 运行特定类型测试: node tests/run-tests.js --type=unit
 * 3. 运行特定套件: node tests/run-tests.js --suite=游戏状态模块测试
 * 4. 查看帮助: node tests/run-tests.js --help
 */

import { TestRunner, testRunner } from './framework/test-runner.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 命令行参数解析
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    type: null,
    suite: null,
    test: null,
    verbose: false,
    bail: false,
    timeout: 30000,
    output: 'console'
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg.startsWith('--')) {
      const [key, value] = arg.slice(2).split('=');
      
      switch (key) {
        case 'type':
          options.type = value;
          break;
        case 'suite':
          options.suite = value;
          break;
        case 'test':
          options.test = value;
          break;
        case 'verbose':
          options.verbose = arg.includes('=') ? value === 'true' : true;
          break;
        case 'bail':
          options.bail = arg.includes('=') ? value === 'true' : true;
          break;
        case 'timeout':
          options.timeout = parseInt(value, 10);
          break;
        case 'output':
          options.output = value;
          break;
        case 'help':
          printHelp();
          process.exit(0);
        default:
          console.warn(`未知参数: ${arg}`);
      }
    }
  }
  
  return options;
}

// 打印帮助信息
function printHelp() {
  console.log(`
🚀 丝绸之路测试框架 - 使用说明

用法:
  node tests/run-tests.js [选项]

选项:
  --type=<类型>        运行特定类型测试 (unit, integration, e2e, browser)
  --suite=<套件名称>    运行特定测试套件
  --test=<测试名称>     运行特定测试用例
  --verbose           显示详细输出
  --bail             遇到失败时立即停止
  --timeout=<毫秒>    设置测试超时时间 (默认: 30000)
  --output=<格式>     输出格式 (console, json, html) (默认: console)
  --help             显示此帮助信息

示例:
  node tests/run-tests.js                      # 运行所有测试
  node tests/run-tests.js --type=unit          # 只运行单元测试
  node tests/run-tests.js --suite="游戏状态模块测试" # 运行特定套件
  node tests/run-tests.js --verbose --bail     # 详细输出，遇到失败停止

测试类型说明:
  unit       单元测试 - 测试独立模块功能
  integration 集成测试 - 测试模块间交互
  e2e        端到端测试 - 测试完整用户流程
  browser    浏览器测试 - HTML页面测试

测试目录结构:
  tests/
  ├── framework/     # 测试框架核心
  ├── unit/          # 单元测试
  ├── integration/   # 集成测试
  ├── e2e/           # 端到端测试
  ├── fixtures/      # 测试数据
  └── reports/       # 测试报告
  `);
}

// 自动发现并加载测试文件
async function discoverTests(options) {
  const testTypes = ['unit', 'integration', 'e2e'];
  const testsLoaded = [];
  
  for (const type of testTypes) {
    // 如果指定了类型且不匹配，跳过
    if (options.type && options.type !== type) {
      continue;
    }
    
    const testDir = path.join(__dirname, type);
    
    if (!fs.existsSync(testDir)) {
      console.log(`📁 测试目录不存在: ${testDir}`);
      continue;
    }
    
    // 查找测试文件
    const testFiles = fs.readdirSync(testDir)
      .filter(file => file.endsWith('.test.js') || file.endsWith('.spec.js'))
      .map(file => path.join(testDir, file));
    
    if (testFiles.length === 0) {
      console.log(`📭 没有找到 ${type} 测试文件`);
      continue;
    }
    
    console.log(`📂 发现 ${testFiles.length} 个 ${type} 测试文件`);
    
    // 加载测试文件
    for (const testFile of testFiles) {
      try {
        // 使用动态导入来支持 ES 模块
        const module = await import(`file://${testFile}`);
        
        if (typeof module.runTests === 'function') {
          module.runTests();
          testsLoaded.push({ type, file: testFile });
        } else {
          console.log(`⚠️  测试文件 ${path.basename(testFile)} 没有导出 runTests 函数`);
        }
      } catch (error) {
        console.error(`❌ 加载测试文件失败: ${testFile}`);
        console.error(`   错误: ${error.message}`);
      }
    }
  }
  
  return testsLoaded;
}

// 运行浏览器测试
async function runBrowserTests(options) {
  const browserDir = path.join(__dirname, 'e2e');
  
  if (!fs.existsSync(browserDir)) {
    console.log('📁 浏览器测试目录不存在');
    return;
  }
  
  // 查找 HTML 测试文件
  const htmlFiles = fs.readdirSync(browserDir)
    .filter(file => file.endsWith('.test.html') || file.endsWith('.html'))
    .map(file => path.join(browserDir, file));
  
  if (htmlFiles.length === 0) {
    console.log('📭 没有找到浏览器测试文件');
    return;
  }
  
  console.log(`🌐 发现 ${htmlFiles.length} 个浏览器测试文件`);
  console.log('💡 提示: 浏览器测试需要手动在浏览器中打开以下文件:');
  
  htmlFiles.forEach(file => {
    console.log(`   📄 ${path.relative(process.cwd(), file)}`);
  });
  
  console.log('\n🔄 您可以使用以下命令运行 HTTP 服务器:');
  console.log('   python3 -m http.server 8080');
  console.log('   然后在浏览器中访问 http://localhost:8080/tests/e2e/');
}

// 生成测试报告
function generateReport(results, options) {
  const reportDir = path.join(__dirname, 'reports');
  
  // 确保报告目录存在
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportFile = path.join(reportDir, `test-report-${timestamp}.json`);
  
  const report = {
    timestamp: new Date().toISOString(),
    options,
    results,
    summary: {
      total: results.total || 0,
      passed: results.passed || 0,
      failed: results.failed || 0,
      skipped: results.skipped || 0,
      passRate: results.total > 0 ? Math.round((results.passed / results.total) * 100) : 0,
      duration: results.duration || 0
    }
  };
  
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  console.log(`📊 测试报告已保存: ${reportFile}`);
  
  return reportFile;
}

// 主函数
async function main() {
  console.log('='.repeat(60));
  console.log('🚀 丝绸之路测试框架 - 启动测试运行');
  console.log('='.repeat(60));
  
  const options = parseArgs();
  
  // 如果指定了特定测试，则只运行该测试
  if (options.test) {
    console.log(`🎯 运行特定测试: ${options.test}`);
    // 这里可以添加运行特定测试的逻辑
  }
  
  // 如果指定了特定套件，则只运行该套件
  if (options.suite) {
    console.log(`🏷️  运行特定套件: ${options.suite}`);
    // 这里可以添加运行特定套件的逻辑
  }
  
  // 配置测试运行器
  testRunner.options = {
    verbose: options.verbose,
    timeout: options.timeout,
    bail: options.bail,
    reporter: options.output
  };
  
  // 自动发现并加载测试
  console.log('\n🔍 自动发现测试文件...');
  const testsLoaded = await discoverTests(options);
  
  if (testsLoaded.length === 0 && !options.type) {
    console.log('\n🌐 尝试加载浏览器测试...');
    await runBrowserTests(options);
  }
  
  // 运行测试
  console.log('\n▶️  开始运行测试...');
  const results = await testRunner.run();
  
  // 生成测试报告
  if (options.output === 'json' || options.output === 'html') {
    const reportFile = generateReport(results, options);
    console.log(`📈 测试报告已生成: ${path.relative(process.cwd(), reportFile)}`);
  }
  
  // 输出总结
  console.log('\n' + '='.repeat(60));
  console.log('🎉 测试运行完成');
  console.log('='.repeat(60));
  
  // 根据测试结果设置退出码
  process.exitCode = results.failed > 0 ? 1 : 0;
}

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
  console.error('💥 未捕获的异常:', error.message);
  console.error(error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 未处理的 Promise 拒绝:', reason);
  process.exit(1);
});

// 运行主函数
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(error => {
    console.error('💥 测试运行器错误:', error.message);
    console.error(error.stack);
    process.exit(1);
  });
}

// 导出供其他模块使用
export {
  main,
  parseArgs,
  discoverTests,
  generateReport
};
