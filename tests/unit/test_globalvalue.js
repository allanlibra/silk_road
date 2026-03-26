// 测试globalValue修改
console.log("=== 测试globalValue修改 ===");

// 模拟货物配置
const cargoTypes = [
    { id: 'silk', name: '丝绸', globalValue: 2 },
    { id: 'tea', name: '茶叶', globalValue: 4 },
    { id: 'spice', name: '调味料', globalValue: 5 },
    { id: 'gold', name: '黄金', globalValue: 1 },
    { id: 'porcelain', name: '瓷器', globalValue: 3 },
];

const silverConfig = { id: 'silver', name: '白银', globalValue: 4 };

console.log("货物配置：");
cargoTypes.forEach(cargo => {
    console.log(`${cargo.name}: globalValue = ${cargo.globalValue}`);
});
console.log(`白银: globalValue = ${silverConfig.globalValue}`);

// 测试兑率计算
console.log("\n=== 测试兑率计算 ===");

// 模拟城市系数
const coefficients = {
    'silk': { type: 'normal', value: 1.0 },
    'tea': { type: 'scarce', value: 1.5 },
    'spice': { type: 'specialty', value: 0.7 },
    'gold': { type: 'normal', value: 1.2 },
    'porcelain': { type: 'normal', value: 0.9 },
    'silver': { type: 'normal', value: 1.0 }
};

// 测试计算
const testGoods = ['silver', 'silk', 'tea', 'spice'];
testGoods.forEach(goodId => {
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
    
    const name = goodId === 'silver' ? '白银' : cargoTypes.find(c => c.id === goodId)?.name || goodId;
    console.log(`${name}: ${globalValue} × ${coefficient.toFixed(2)} = ${currentRate}`);
});

console.log("\n=== 测试完成 ===");