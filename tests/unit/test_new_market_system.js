// 测试新的物价系统
console.log("=== 测试新的物价系统 ===");

// 模拟游戏状态
const gameState = {
    cargoTypes: [
        { id: 'silk', name: '丝绸', basePrice: 10, globalRate: 2 },
        { id: 'tea', name: '茶叶', basePrice: 4, globalRate: 4 },
        { id: 'spice', name: '调味料', basePrice: 3, globalRate: 5 },
        { id: 'gold', name: '黄金', basePrice: 10, globalRate: 1 },
        { id: 'porcelain', name: '瓷器', basePrice: 7, globalRate: 3 },
    ],
    silverConfig: { id: 'silver', name: '白银', globalRate: 3 },
    cityPriceCoefficients: {}
};

// 模拟生成城市物价系数
function generateCityPriceCoefficients(cityName) {
    const allGoods = gameState.cargoTypes.map(c => c.id);
    
    // 随机选择3种特产货物
    const specialtyGoods = [];
    while (specialtyGoods.length < 3) {
        const randomGood = allGoods[Math.floor(Math.random() * allGoods.length)];
        if (!specialtyGoods.includes(randomGood)) {
            specialtyGoods.push(randomGood);
        }
    }
    
    // 随机选择3种稀缺货物（不能与特产重复）
    const scarceGoods = [];
    while (scarceGoods.length < 3) {
        const randomGood = allGoods[Math.floor(Math.random() * allGoods.length)];
        if (!specialtyGoods.includes(randomGood) && !scarceGoods.includes(randomGood)) {
            scarceGoods.push(randomGood);
        }
    }
    
    // 为每种货物分配系数
    const coefficients = {};
    
    // 特产货物：系数在-50%～-20%之间浮动（即0.5-0.8）
    specialtyGoods.forEach(goodId => {
        const coefficient = 0.5 + Math.random() * 0.3; // 0.5-0.8
        coefficients[goodId] = { type: 'specialty', value: coefficient };
    });
    
    // 稀缺货物：系数在+20%～+100%之间浮动（即1.2-2.0）
    scarceGoods.forEach(goodId => {
        const coefficient = 1.2 + Math.random() * 0.8; // 1.2-2.0
        coefficients[goodId] = { type: 'scarce', value: coefficient };
    });
    
    // 其他货物视为普通：系数在-20%～+20%之间浮动（即0.8-1.2）
    allGoods.forEach(goodId => {
        if (!coefficients[goodId]) {
            const coefficient = 0.8 + Math.random() * 0.4; // 0.8-1.2
            coefficients[goodId] = { type: 'normal', value: coefficient };
        }
    });
    
    // 白银的系数固定为1.0（普通）
    coefficients['silver'] = { type: 'normal', value: 1.0 };
    
    gameState.cityPriceCoefficients[cityName] = coefficients;
    
    console.log(`\n城市 ${cityName} 物价系数：`);
    console.log(`特产：${specialtyGoods.map(id => gameState.cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);
    console.log(`稀缺：${scarceGoods.map(id => gameState.cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);
    
    // 显示所有货物系数
    console.log("\n所有货物系数：");
    Object.entries(coefficients).forEach(([goodId, coeff]) => {
        const cargo = gameState.cargoTypes.find(c => c.id === goodId);
        const name = cargo ? cargo.name : (goodId === 'silver' ? '白银' : goodId);
        console.log(`${name}: ${coeff.type} (${coeff.value.toFixed(2)})`);
    });
}

// 模拟行情刷新
function refreshCityMarket(cityName) {
    const coefficients = gameState.cityPriceCoefficients[cityName];
    if (!coefficients) {
        console.error(`城市 ${cityName} 没有物价系数配置`);
        return;
    }

    // 按照特定顺序选择货物：白银、普通、稀缺、特产
    const selectedGoods = ['silver']; // 第一格：白银
    
    // 获取所有货物，按类型分类
    const allGoods = gameState.cargoTypes.map(c => c.id);
    const normalGoods = allGoods.filter(goodId => 
        coefficients[goodId] && coefficients[goodId].type === 'normal' && goodId !== 'silver'
    );
    const scarceGoods = allGoods.filter(goodId => 
        coefficients[goodId] && coefficients[goodId].type === 'scarce'
    );
    const specialtyGoods = allGoods.filter(goodId => 
        coefficients[goodId] && coefficients[goodId].type === 'specialty'
    );

    console.log(`\n货物分类：`);
    console.log(`普通货物: ${normalGoods.map(id => gameState.cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);
    console.log(`稀缺货物: ${scarceGoods.map(id => gameState.cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);
    console.log(`特产货物: ${specialtyGoods.map(id => gameState.cargoTypes.find(c => c.id === id)?.name || id).join(', ')}`);

    // 第二格：随机选择一个普通货物
    if (normalGoods.length > 0) {
        const randomNormal = normalGoods[Math.floor(Math.random() * normalGoods.length)];
        selectedGoods.push(randomNormal);
    }

    // 第三格：随机选择一个稀缺货物
    if (scarceGoods.length > 0) {
        const randomScarce = scarceGoods[Math.floor(Math.random() * scarceGoods.length)];
        selectedGoods.push(randomScarce);
    }

    // 第四格：随机选择一个特产货物
    if (specialtyGoods.length > 0) {
        const randomSpecialty = specialtyGoods[Math.floor(Math.random() * specialtyGoods.length)];
        selectedGoods.push(randomSpecialty);
    }

    // 如果某种类型货物不足，用其他类型补充
    while (selectedGoods.length < 4) {
        const allAvailableGoods = allGoods.filter(goodId => !selectedGoods.includes(goodId));
        if (allAvailableGoods.length === 0) break;
        const randomGood = allAvailableGoods[Math.floor(Math.random() * allAvailableGoods.length)];
        selectedGoods.push(randomGood);
    }

    console.log(`\n选择的货物顺序：`);
    selectedGoods.forEach((goodId, index) => {
        const cargo = gameState.cargoTypes.find(c => c.id === goodId);
        const name = cargo ? cargo.name : (goodId === 'silver' ? '白银' : goodId);
        const coeff = coefficients[goodId];
        console.log(`第${index + 1}格: ${name} (${coeff ? coeff.type : '未知'})`);
    });

    // 计算每种货物的兑率：全局兑率 × 城市货物系数
    const marketRates = {};
    selectedGoods.forEach(goodId => {
        let globalRate;
        if (goodId === 'silver') {
            globalRate = gameState.silverConfig.globalRate;
        } else {
            const cargo = gameState.cargoTypes.find(c => c.id === goodId);
            globalRate = cargo ? cargo.globalRate : 3;
        }
        
        const coefficient = coefficients[goodId] ? coefficients[goodId].value : 1.0;
        let currentRate = Math.round(globalRate * coefficient);
        
        // 确保兑率在合理范围内 (1-5)
        currentRate = Math.max(1, Math.min(5, currentRate));
        marketRates[goodId] = currentRate;
    });

    console.log(`\n最终兑率：`);
    selectedGoods.forEach((goodId, index) => {
        const cargo = gameState.cargoTypes.find(c => c.id === goodId);
        const name = cargo ? cargo.name : (goodId === 'silver' ? '白银' : goodId);
        const coeff = coefficients[goodId];
        const globalRate = goodId === 'silver' ? gameState.silverConfig.globalRate : 
                          (gameState.cargoTypes.find(c => c.id === goodId)?.globalRate || 3);
        console.log(`第${index + 1}格: ${name} = 全局兑率(${globalRate}) × 城市系数(${coeff.value.toFixed(2)}) = ${marketRates[goodId]}`);
    });
}

// 运行测试
console.log("=== 测试开始 ===");
generateCityPriceCoefficients("长安");
refreshCityMarket("长安");

console.log("\n=== 测试多个城市 ===");
generateCityPriceCoefficients("君士坦丁堡");
refreshCityMarket("君士坦丁堡");

console.log("\n=== 测试完成 ===");