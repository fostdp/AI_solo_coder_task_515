const TitrationCalculator = require('./public/titration-calculator.js');
const TitrationTestSuite = require('./public/test-suite.js');

console.log('🧪 滴定实验模拟 - 自动化测试\n');

const testSuite = new TitrationTestSuite();
const result = testSuite.runAllTests();

console.log('📊 测试结果汇总');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`  总测试数: ${result.summary.total}`);
console.log(`  通过: ${result.summary.passed}`);
console.log(`  失败: ${result.summary.failed}`);
console.log(`  通过率: ${result.summary.passRate}%`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

console.log('📋 失败测试详情 (如有):');
const failedTests = result.results.filter(r => !r.passed);
if (failedTests.length > 0) {
    failedTests.forEach((test, i) => {
        console.log(`\n  ${i + 1}. ❌ ${test.name}`);
        console.log(`     预期: ${test.expected}`);
        console.log(`     实际: ${test.actual}`);
        console.log(`     说明: ${test.message}`);
    });
} else {
    console.log('  ✅ 所有测试通过！');
}

console.log('\n📈 滴定曲线验证:');
['strong_strong', 'weak_strong_acid', 'strong_weak_base', 'weak_weak'].forEach(combo => {
    const curve = TitrationCalculator.generateTitrationCurve(combo, 0.1, 0.1, 25, 50, 200);
    const maxSlope = TitrationCalculator.findMaxSlopePoint(curve);
    const info = TitrationCalculator.acidBaseCombinations[combo];
    
    console.log(`\n  ${info.name}:`);
    console.log(`     理论等当点: pH=${info.equivalencePH.toFixed(2)}`);
    console.log(`     检测拐点: 体积=${maxSlope.volume.toFixed(2)}mL, pH=${maxSlope.ph.toFixed(2)}`);
    console.log(`     拐点误差: ${Math.abs(maxSlope.volume - 25).toFixed(3)}mL`);
});

console.log('\n✅ 测试完成！');
