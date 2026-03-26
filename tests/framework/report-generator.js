/**
 * 测试报告生成器
 * 
 * 功能：
 * 1. 生成JSON格式测试报告
 * 2. 生成HTML格式测试报告
 * 3. 生成控制台友好输出
 * 4. 支持历史报告查看
 */

const fs = require('fs');
const path = require('path');

class ReportGenerator {
  constructor() {
    this.reportDir = path.join(__dirname, '..', 'reports');
    this.ensureReportDirectory();
  }

  // 确保报告目录存在
  ensureReportDirectory() {
    if (!fs.existsSync(this.reportDir)) {
      fs.mkdirSync(this.reportDir, { recursive: true });
    }
  }

  // 生成JSON报告
  generateJsonReport(results, options = {}) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportFile = path.join(this.reportDir, `test-report-${timestamp}.json`);
    
    const report = {
      meta: {
        timestamp: new Date().toISOString(),
        project: '丝绸之路游戏',
        version: '1.0.0',
        options
      },
      summary: {
        total: results.total || 0,
        passed: results.passed || 0,
        failed: results.failed || 0,
        skipped: results.skipped || 0,
        passRate: results.total > 0 ? Math.round((results.passed / results.total) * 100) : 0,
        duration: results.duration || 0
      },
      results: results,
      timestamp: timestamp
    };
    
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
    return reportFile;
  }

  // 生成HTML报告
  generateHtmlReport(results, options = {}) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportFile = path.join(this.reportDir, `test-report-${timestamp}.html`);
    
    const passRate = results.total > 0 ? Math.round((results.passed / results.total) * 100) : 0;
    const statusClass = passRate === 100 ? 'perfect' : passRate >= 80 ? 'good' : passRate >= 60 ? 'fair' : 'poor';
    
    const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>丝绸之路测试报告 - ${timestamp}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
        }
        
        body {
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            min-height: 100vh;
            color: #333;
            padding: 20px;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        
        .header {
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            color: white;
            padding: 30px;
            text-align: center;
            position: relative;
            overflow: hidden;
        }
        
        .header::before {
            content: '🐫 🚢';
            position: absolute;
            font-size: 120px;
            opacity: 0.1;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
        }
        
        .header h1 {
            font-size: 2.5rem;
            margin-bottom: 10px;
            position: relative;
            z-index: 1;
        }
        
        .header .subtitle {
            font-size: 1.1rem;
            opacity: 0.8;
            position: relative;
            z-index: 1;
        }
        
        .summary-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px;
            background: #f8f9fa;
        }
        
        .summary-card {
            background: white;
            border-radius: 10px;
            padding: 25px;
            text-align: center;
            box-shadow: 0 5px 15px rgba(0,0,0,0.05);
            transition: transform 0.3s ease;
        }
        
        .summary-card:hover {
            transform: translateY(-5px);
        }
        
        .summary-card.total { border-top: 4px solid #4a90e2; }
        .summary-card.passed { border-top: 4px solid #4caf50; }
        .summary-card.failed { border-top: 4px solid #ff6b6b; }
        .summary-card.skipped { border-top: 4px solid #ffd166; }
        .summary-card.rate { border-top: 4px solid #9c27b0; }
        .summary-card.duration { border-top: 4px solid #00bcd4; }
        
        .summary-card .value {
            font-size: 2.5rem;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .summary-card .label {
            font-size: 0.9rem;
            color: #666;
        }
        
        .summary-card .value.passed { color: #4caf50; }
        .summary-card .value.failed { color: #ff6b6b; }
        .summary-card .value.skipped { color: #ffd166; }
        .summary-card .value.total { color: #4a90e2; }
        .summary-card .value.rate { color: #9c27b0; }
        .summary-card .value.duration { color: #00bcd4; }
        
        .test-details {
            padding: 30px;
        }
        
        .test-details h2 {
            color: #1a1a2e;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #4a90e2;
        }
        
        .test-suites {
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
        
        .test-suite {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 20px;
            border-left: 4px solid #4a90e2;
        }
        
        .test-suite-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        
        .suite-name {
            font-size: 1.2rem;
            font-weight: bold;
            color: #1a1a2e;
        }
        
        .suite-type {
            background: #4a90e2;
            color: white;
            padding: 5px 10px;
            border-radius: 20px;
            font-size: 0.8rem;
        }
        
        .test-cases {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        
        .test-case {
            background: white;
            border-radius: 8px;
            padding: 15px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            transition: all 0.2s ease;
        }
        
        .test-case:hover {
            box-shadow: 0 3px 10px rgba(0,0,0,0.1);
        }
        
        .test-case.passed {
            border-left: 4px solid #4caf50;
        }
        
        .test-case.failed {
            border-left: 4px solid #ff6b6b;
            background: #fff5f5;
        }
        
        .test-case.skipped {
            border-left: 4px solid #ffd166;
        }
        
        .test-info {
            flex: 1;
        }
        
        .test-name {
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .test-error {
            color: #ff6b6b;
            font-size: 0.9rem;
            margin-top: 5px;
            font-family: monospace;
        }
        
        .test-stats {
            display: flex;
            gap: 15px;
            align-items: center;
        }
        
        .test-status {
            padding: 5px 12px;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: bold;
        }
        
        .test-status.passed {
            background: #e8f5e9;
            color: #2e7d32;
        }
        
        .test-status.failed {
            background: #ffebee;
            color: #c62828;
        }
        
        .test-status.skipped {
            background: #fff8e1;
            color: #f57c00;
        }
        
        .test-duration {
            color: #666;
            font-size: 0.9rem;
        }
        
        .progress-bar {
            height: 8px;
            background: #e0e0e0;
            border-radius: 4px;
            overflow: hidden;
            margin: 30px 0;
        }
        
        .progress-fill {
            height: 100%;
            border-radius: 4px;
            transition: width 1s ease;
        }
        
        .progress-fill.${statusClass} {
            background: linear-gradient(90deg, ${this.getStatusColor(passRate)} 0%, ${this.getStatusColor(passRate, 0.8)} 100%);
        }
        
        .footer {
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #666;
            border-top: 1px solid #e0e0e0;
            font-size: 0.9rem;
        }
        
        .timestamp {
            margin-top: 10px;
            color: #999;
        }
        
        @media (max-width: 768px) {
            .summary-cards {
                grid-template-columns: repeat(2, 1fr);
            }
            
            .test-case {
                flex-direction: column;
                align-items: flex-start;
                gap: 10px;
            }
            
            .test-stats {
                width: 100%;
                justify-content: space-between;
            }
        }
        
        @media (max-width: 480px) {
            .summary-cards {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 丝绸之路测试报告</h1>
            <div class="subtitle">测试框架自动化生成 - 保障游戏质量</div>
        </div>
        
        <div class="progress-bar">
            <div class="progress-fill ${statusClass}" style="width: ${passRate}%"></div>
        </div>
        
        <div class="summary-cards">
            <div class="summary-card total">
                <div class="value total">${results.total}</div>
                <div class="label">总计测试用例</div>
            </div>
            <div class="summary-card passed">
                <div class="value passed">${results.passed}</div>
                <div class="label">通过</div>
            </div>
            <div class="summary-card failed">
                <div class="value failed">${results.failed}</div>
                <div class="label">失败</div>
            </div>
            <div class="summary-card skipped">
                <div class="value skipped">${results.skipped}</div>
                <div class="label">跳过</div>
            </div>
            <div class="summary-card rate">
                <div class="value rate">${passRate}%</div>
                <div class="label">通过率</div>
            </div>
            <div class="summary-card duration">
                <div class="value duration">${results.duration}ms</div>
                <div class="label">耗时</div>
            </div>
        </div>
        
        <div class="test-details">
            <h2>📋 详细测试结果</h2>
            <div class="test-suites">
                ${this.generateTestSuitesHtml(results)}
            </div>
        </div>
        
        <div class="footer">
            <div>丝绸之路游戏测试框架 v1.0</div>
            <div class="timestamp">报告生成时间: ${new Date().toLocaleString('zh-CN')}</div>
        </div>
    </div>
    
    <script>
        // 添加简单的交互效果
        document.addEventListener('DOMContentLoaded', function() {
            // 点击测试用例可以展开错误详情
            const testCases = document.querySelectorAll('.test-case.failed');
            testCases.forEach(testCase => {
                testCase.addEventListener('click', function() {
                    const errorElement = this.querySelector('.test-error');
                    if (errorElement) {
                        errorElement.style.display = errorElement.style.display === 'block' ? 'none' : 'block';
                    }
                });
            });
            
            // 添加打印功能
            window.printReport = function() {
                window.print();
            };
            
            // 添加复制功能
            window.copyReportLink = function() {
                const link = window.location.href;
                navigator.clipboard.writeText(link).then(() => {
                    alert('报告链接已复制到剪贴板！');
                });
            };
        });
    </script>
</body>
</html>`;
    
    fs.writeFileSync(reportFile, html);
    return reportFile;
  }

  // 获取状态颜色
  getStatusColor(passRate, opacity = 1) {
    if (passRate === 100) return `rgba(76, 175, 80, ${opacity})`; // 绿色
    if (passRate >= 80) return `rgba(33, 150, 243, ${opacity})`; // 蓝色
    if (passRate >= 60) return `rgba(255, 193, 7, ${opacity})`; // 黄色
    return `rgba(244, 67, 54, ${opacity})`; // 红色
  }

  // 生成测试套件HTML
  generateTestSuitesHtml(results) {
    let html = '';
    
    // 遍历测试套件
    for (const type in results.tests || {}) {
      const suites = results.tests[type];
      
      for (const suite of suites) {
        const typeName = this.getTypeName(type);
        const suiteName = suite.name || '未命名套件';
        
        html += `
        <div class="test-suite">
            <div class="test-suite-header">
                <div class="suite-name">${suiteName}</div>
                <div class="suite-type">${typeName}</div>
            </div>
            <div class="test-cases">
                ${this.generateTestCasesHtml(suite.tests || [])}
            </div>
        </div>`;
      }
    }
    
    return html || '<div style="text-align: center; padding: 20px; color: #666;">没有测试结果数据</div>';
  }

  // 生成测试用例HTML
  generateTestCasesHtml(tests) {
    let html = '';
    
    for (const test of tests) {
      const statusClass = test.status || 'pending';
      const duration = test.duration || 0;
      const errorHtml = test.error ? `<div class="test-error">${this.escapeHtml(test.error.message || '未知错误')}</div>` : '';
      
      html += `
      <div class="test-case ${statusClass}">
          <div class="test-info">
              <div class="test-name">${test.name || '未命名测试'}</div>
              ${errorHtml}
          </div>
          <div class="test-stats">
              <div class="test-status ${statusClass}">${this.getStatusText(statusClass)}</div>
              <div class="test-duration">${duration}ms</div>
          </div>
      </div>`;
    }
    
    return html || '<div class="test-case">没有测试用例</div>';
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

  // 获取状态文本
  getStatusText(status) {
    const texts = {
      passed: '✅ 通过',
      failed: '❌ 失败',
      skipped: '⏭️ 跳过',
      pending: '⏳ 等待'
    };
    
    return texts[status] || status;
  }

  // HTML转义
  escapeHtml(text) {
    if (typeof document !== 'undefined') {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }
    
    // 简单的转义
    return text
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"')
      .replace(/'/g, '&#039;');
  }

  // 生成控制台报告
  generateConsoleReport(results, options = {}) {
    const passRate = results.total > 0 ? Math.round((results.passed / results.total) * 100) : 0;
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 测试报告');
    console.log('='.repeat(60));
    
    console.log(`✅ 通过: ${results.passed}`);
    console.log(`❌ 失败: ${results.failed}`);
    console.log(`⏭️  跳过: ${results.skipped}`);
    console.log(`📈 总计: ${results.total}`);
    console.log(`🎯 通过率: ${passRate}%`);
    console.log(`⏱️  耗时: ${results.duration}ms`);
    
    if (results.failed > 0) {
      console.log('\n🔍 失败的测试:');
      for (const type in results.tests || {}) {
        for (const suite of results.tests[type]) {
          for (const test of suite.tests || []) {
            if (test.status === 'failed') {
              console.log(`  • ${suite.name} - ${test.name}: ${test.error?.message || '未知错误'}`);
            }
          }
        }
      }
    }
    
    console.log('\n' + '='.repeat(60));
  }

  // 获取最新报告
  getLatestReport() {
    const files = fs.readdirSync(this.reportDir)
      .filter(file => file.endsWith('.json') || file.endsWith('.html'))
      .map(file => ({
        name: file,
        path: path.join(this.reportDir, file),
        time: fs.statSync(path.join(this.reportDir, file)).mtime
      }))
      .sort((a, b) => b.time - a.time);
    
    return files.length > 0 ? files[0] : null;
  }

  // 清理旧报告
  cleanupOldReports(maxAgeDays = 30) {
    const now = Date.now();
    const maxAge = maxAgeDays * 24 * 60 * 60 * 1000;
    
    const files = fs.readdirSync(this.reportDir);
    let cleaned = 0;
    
    for (const file of files) {
      const filePath = path.join(this.reportDir, file);
      const stats = fs.statSync(filePath);
      const age = now - stats.mtime.getTime();
      
      if (age > maxAge) {
        fs.unlinkSync(filePath);
        cleaned++;
      }
    }
    
    return cleaned;
  }
}

module.exports = ReportGenerator;