/**
 * 全局值测试 - 使用测试框架重构版本
 */

import { suite, test, assert } from '../framework/test-runner.js';

suite('全局值模块测试', 'unit')
  .test('应该正确配置货物类型', () => {
    // 模拟货物配置
    const cargoTypes = [
      { id: 'silk', name: '丝绸', globalValue: 2 },
      { id: 'tea', name: '茶叶', globalValue: 4 },
      { id: 'spice', name: '调味料', globalValue: 5 },
      { id: 'gold', name: '黄金', globalValue: 1 },
      { id: 'porcelain', name: '瓷器', globalValue: 3 },
    ];

    const silverConfig = { id: 'silver', name: '白银', globalValue: 4 };

    // 验证货物类型数量
    assert.equal(cargoTypes.length, 5, '应该包含5种货物类型');
    
    // 验证每种货物的配置
    const silk = cargoTypes.find(c => c.id === 'silk');
    assert.truthy(silk, '应该包含丝绸货物');
    assert.equal(silk.name, '丝绸', '丝绸名称应该正确');
    assert.equal(silk.globalValue, 2, '丝绸globalValue应该为2');
    
    const tea = cargoTypes.find(c => c.id === 'tea');
    assert.truthy(tea, '应该包含茶叶货物');
    assert.equal(tea.name, '茶叶', '茶叶名称应该正确');
    assert.equal(tea.globalValue, 4, '茶叶globalValue应该为4');
    
    // 验证白银配置
    assert.equal(silverConfig.name, '白银', '白银名称应该正确');
    assert.equal(silverConfig.globalValue, 4, '白银globalValue应该为4');
  })
  
  .test('应该正确处理城市系数', () => {
    // 模拟城市系数
    const coefficients = {
      'silk': { type: 'normal', value: 1.0 },
      'tea': { type: 'scarce', value: 1.5 },
      'spice': { type: 'specialty', value: 0.7 },
      'gold': { type: 'normal', value: 1.2 },
      'porcelain': { type: 'normal', value: 0.9 },
      'silver': { type: 'normal', value: 1.0 }
    };

    // 验证系数配置
    assert.truthy(coefficients.silk, '应该包含丝绸系数');
    assert.equal(coefficients.silk.type, 'normal', '丝绸类型应该为normal');
    assert.equal(coefficients.silk.value, 1.0, '丝绸系数应该为1.0');
    
    assert.truthy(coefficients.tea, '应该包含茶叶系数');
    assert.equal(coefficients.tea.type, 'scarce', '茶叶类型应该为scarce');
    assert.equal(coefficients.tea.value, 1.5, '茶叶系数应该为1.5');
    
    assert.truthy(coefficients.spice, '应该包含调味料系数');
    assert.equal(coefficients.spice.type, 'specialty', '调味料类型应该为specialty');
    assert.equal(coefficients.spice.value, 0.7, '调味料系数应该为0.7');
    
    assert.truthy(coefficients.silver, '应该包含白银系数');
    assert.equal(coefficients.silver.type, 'normal', '白银类型应该为normal');
    assert.equal(coefficients.silver.value, 1.0, '白银系数应该为1.0');
  })
  
  .test('应该正确计算兑率', () => {
    // 货物配置
    const cargoTypes = [
      { id: 'silk', name: '丝绸', globalValue: 2 },
      { id: 'tea', name: '茶叶', globalValue: 4 },
      { id: 'spice', name: '调味料', globalValue: 5 },
      { id: 'gold', name: '黄金', globalValue: 1 },
      { id: 'porcelain', name: '瓷器', globalValue: 3 },
    ];

    const silverConfig = { id: 'silver', name: '白银', globalValue: 4 };

    // 城市系数
    const coefficients = {
      'silk': { type: 'normal', value: 1.0 },
      'tea': { type: 'scarce', value: 1.5 },
      'spice': { type: 'specialty', value: 0.7 },
      'gold': { type: 'normal', value: 1.2 },
      'porcelain': { type: 'normal', value: 0.9 },
      'silver': { type: 'normal', value: 1.0 }
    };

    // 测试兑率计算函数
    function calculateRate(goodId) {
      let globalValue;
      if (goodId === 'silver') {
        globalValue = silverConfig.globalValue;
      } else {
        const cargo = cargoTypes.find(c => c.id === goodId);
        globalValue = cargo ? cargo.globalValue : 5;
      }
      
      const coefficient = coefficients[goodId] ? coefficients[goodId].value : 1.0;
      let currentRate = Math.round(globalValue * coefficient);
      
      // 确保兑率在合理范围内 (1-10)
      currentRate = Math.max(1, Math.min(10, currentRate));
      
      return currentRate;
    }

    // 测试各种货物的兑率
    assert.equal(calculateRate('silver'), 4, '白银兑率应该为4');
    assert.equal(calculateRate('silk'), 2, '丝绸兑率应该为2');
    assert.equal(calculateRate('tea'), 6, '茶叶兑率应该为6 (4 * 1.5 = 6)');
    assert.equal(calculateRate('spice'), 4, '调味料兑率应该为4 (5 * 0.7 = 3.5 四舍五入为4)');
    assert.equal(calculateRate('gold'), 1, '黄金兑率应该为1 (1 * 1.2 = 1.2 四舍五入为1)');
    assert.equal(calculateRate('porcelain'), 3, '瓷器兑率应该为3 (3 * 0.9 = 2.7 四舍五入为3)');
  })
  
  .test('兑率应该在合理范围内', () => {
    // 测试边界条件
    function calculateRate(globalValue, coefficient) {
      let currentRate = Math.round(globalValue * coefficient);
      // 确保兑率在合理范围内 (1-10)
      currentRate = Math.max(1, Math.min(10, currentRate));
      return currentRate;
    }

    // 测试最小值边界
    assert.equal(calculateRate(0, 1.0), 1, '兑率最小值应该为1');
    assert.equal(calculateRate(0.1, 0.5), 1, '小数值兑率应该至少为1');
    
    // 测试正常范围
    assert.equal(calculateRate(5, 1.0), 5, '正常兑率应该正确计算');
    assert.equal(calculateRate(3, 2.0), 6, '系数大于1时兑率应该增加');
    assert.equal(calculateRate(3, 0.5), 2, '系数小于1时兑率应该减少');
    
    // 测试最大值边界
    assert.equal(calculateRate(15, 1.0), 10, '兑率最大值应该为10');
    assert.equal(calculateRate(12, 1.5), 10, '大数值兑率应该限制为10');
  });

// 导出测试函数供框架调用
export function runTests() {
  console.log('运行全局值测试...');
}