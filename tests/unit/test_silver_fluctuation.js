// 测试白银兑率浮动效果
console.log("=== 测试白银兑率浮动效果 ===");

// 模拟白银配置
const silverConfig = { id: 'silver', name: '白银', globalValue: 4 };

console.log(`白银基础globalValue: ${silverConfig.globalValue}`);

// 测试10次白银系数生成
console.log("\n=== 测试10次白银系数生成（范围0.5-1.5） ===");
for (let i = 0; i < 10; i++) {
    const silverCoefficient = 0.5 + Math.random() * 1.0; // 0.5-1.5
    const finalRate = Math.round(silverConfig.globalValue * silverCoefficient);
    const finalRateClamped = Math.max(1, Math.min(10, finalRate));
    
    console.log(`测试 ${i+1}: 系数 ${silverCoefficient.toFixed(2)} → 兑率 ${finalRate} → 最终 ${finalRateClamped}`);
}

// 测试极端情况
console.log("\n=== 测试极端情况 ===");
const testCases = [
    { coefficient: 0.5, description: "最低系数 -50%" },
    { coefficient: 1.0, description: "中间系数 0%" },
    { coefficient: 1.5, description: "最高系数 +50%" }
];

testCases.forEach(test => {
    const finalRate = Math.round(silverConfig.globalValue * test.coefficient);
    const finalRateClamped = Math.max(1, Math.min(10, finalRate));
    const percentage = ((test.coefficient - 1.0) * 100).toFixed(0);
    
    console.log(`${test.description} (${percentage}%): 系数 ${test.coefficient.toFixed(2)} → ${silverConfig.globalValue} × ${test.coefficient.toFixed(2)} = ${finalRate} → 最终 ${finalRateClamped}`);
});

// 测试实际游戏中的效果
console.log("\n=== 模拟实际游戏效果 ===");
console.log("白银基础兑率计算：");
console.log("1. 白银globalValue = 4");
console.log("2. 城市系数在0.5-1.5之间随机");
console.log("3. 最终兑率 = 4 × 城市系数");
console.log("4. 兑率范围限制在1-10");

const sampleCoefficients = [0.5, 0.7, 0.9, 1.0, 1.2, 1.4, 1.5];
sampleCoefficients.forEach(coeff => {
    const rate = Math.round(4 * coeff);
    const clamped = Math.max(1, Math.min(10, rate));
    const percentage = ((coeff - 1.0) * 100).toFixed(0);
    console.log(`系数 ${coeff.toFixed(2)} (${percentage}%): 4 × ${coeff.toFixed(2)} = ${rate} → ${clamped}`);
});

console.log("\n=== 测试完成 ===");