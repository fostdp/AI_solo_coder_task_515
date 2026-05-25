if (typeof module !== 'undefined' && module.exports && typeof TitrationCalculator === 'undefined') {
    var TitrationCalculator = require('./titration-calculator.js');
}

class TitrationTestSuite {
    constructor() {
        this.results = [];
        this.passed = 0;
        this.failed = 0;
    }

    assert(condition, testName, expected, actual, message = '') {
        const result = {
            name: testName,
            passed: condition,
            expected: expected,
            actual: actual,
            message: message
        };
        
        if (condition) {
            this.passed++;
        } else {
            this.failed++;
        }
        
        this.results.push(result);
        return condition;
    }

    assertApprox(actual, expected, tolerance, testName, message = '') {
        const diff = Math.abs(actual - expected);
        const passed = diff <= tolerance;
        return this.assert(passed, testName, 
            `≈ ${expected.toFixed(4)} (±${tolerance})`, 
            actual.toFixed(4), 
            message || `差值: ${diff.toFixed(6)}`);
    }

    runAllTests() {
        this.results = [];
        this.passed = 0;
        this.failed = 0;

        this.testStrongStrongPH();
        this.testWeakStrongAcidPH();
        this.testStrongWeakBasePH();
        this.testWeakWeakPH();
        this.testEquivalencePoint();
        this.testCurveInflectionPoint();
        this.testIndicatorColorRange();
        this.testConcentrationCalculation();
        this.testBufferRegion();
        this.testPHBoundaryConditions();
        this.testInflectionPointAccuracy();
        this.testDifferentConcentrations();
        this.testEndpointErrorImpact();
        this.testMixedIndicatorColors();
        this.testTitrationCurveSmoothness();

        return {
            results: this.results,
            summary: {
                total: this.results.length,
                passed: this.passed,
                failed: this.failed,
                passRate: ((this.passed / this.results.length) * 100).toFixed(2)
            }
        };
    }

    testStrongStrongPH() {
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;

        const ph0 = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, 0);
        this.assertApprox(ph0, 1.0, 0.1, '强酸强碱 - 起始pH', 
            '0.1 mol/L HCl 理论pH约为1.0');

        const ph12 = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, 12.5);
        this.assertApprox(ph12, 1.48, 0.1, '强酸强碱 - 半中和点pH', 
            '剩余0.05 mol/L H+ 理论pH约为1.48');

        const ph25 = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, 25);
        this.assertApprox(ph25, 7.0, 0.1, '强酸强碱 - 等当点pH', 
            'NaCl溶液中性 pH=7');

        const ph30 = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, 30);
        this.assertApprox(ph30, 11.96, 0.2, '强酸强碱 - 过量碱pH', 
            '过量NaOH 理论pH约为11.96');
    }

    testWeakStrongAcidPH() {
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;

        const ph0 = TitrationCalculator.calculatePH('weak_strong_acid', acidConc, baseConc, acidVolume, 0);
        this.assertApprox(ph0, 2.88, 0.2, '弱酸强碱 - 起始pH', 
            '0.1 mol/L HAc 理论pH约为2.88');

        const ph12 = TitrationCalculator.calculatePH('weak_strong_acid', acidConc, baseConc, acidVolume, 12.5);
        this.assertApprox(ph12, 4.76, 0.1, '弱酸强碱 - 半中和点pH=pKa', 
            'HAc/Ac-缓冲溶液 pH=pKa=4.76');

        const ph25 = TitrationCalculator.calculatePH('weak_strong_acid', acidConc, baseConc, acidVolume, 25);
        this.assertApprox(ph25, 8.72, 0.2, '弱酸强碱 - 等当点pH', 
            'NaAc盐水解 理论pH约为8.72');

        const ph30 = TitrationCalculator.calculatePH('weak_strong_acid', acidConc, baseConc, acidVolume, 30);
        this.assertApprox(ph30, 11.96, 0.2, '弱酸强碱 - 过量碱pH', 
            '过量NaOH主导pH');
    }

    testStrongWeakBasePH() {
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;

        const ph0 = TitrationCalculator.calculatePH('strong_weak_base', acidConc, baseConc, acidVolume, 0);
        this.assertApprox(ph0, 1.0, 0.1, '强酸弱碱 - 起始pH', 
            '0.1 mol/L HCl pH约为1.0');

        const ph25 = TitrationCalculator.calculatePH('strong_weak_base', acidConc, baseConc, acidVolume, 25);
        this.assertApprox(ph25, 5.28, 0.2, '强酸弱碱 - 等当点pH', 
            'NH4Cl盐水解 理论pH约为5.28');
    }

    testEquivalencePoint() {
        const testCases = [
            { acid: 0.1, base: 0.1, acidVol: 25, expected: 25, name: '等浓度 25mL' },
            { acid: 0.2, base: 0.1, acidVol: 25, expected: 50, name: '酸2倍浓度' },
            { acid: 0.05, base: 0.1, acidVol: 50, expected: 25, name: '碱2倍浓度' },
            { acid: 0.1234, base: 0.4321, acidVol: 20, expected: (0.1234 * 20) / 0.4321, name: '任意浓度' }
        ];

        testCases.forEach(tc => {
            const equivVol = TitrationCalculator.calculateEquivalenceVolume(tc.acid, tc.base, tc.acidVol);
            this.assertApprox(equivVol, tc.expected, 0.0001, `等当点体积 - ${tc.name}`, 
                'C1V1 = C2V2');
        });
    }

    testCurveInflectionPoint() {
        const combinations = ['strong_strong', 'weak_strong_acid', 'strong_weak_base'];
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;

        combinations.forEach(comboKey => {
            const curve = TitrationCalculator.generateTitrationCurve(
                comboKey, acidConc, baseConc, acidVolume, 50, 500
            );
            const maxSlopePoint = TitrationCalculator.findMaxSlopePoint(curve);
            const combo = TitrationCalculator.acidBaseCombinations[comboKey];

            this.assertApprox(maxSlopePoint.volume, 25, 1.0, 
                `${combo.name} - 最大斜率位置`, 
                '最大斜率应出现在等当点附近');

            this.assertApprox(maxSlopePoint.ph, combo.equivalencePH, 0.5, 
                `${combo.name} - 拐点pH`, 
                '拐点pH应与理论等当点pH接近');
        });
    }

    testIndicatorColorRange() {
        const indicatorTests = [
            { indicator: 'phenolphthalein', ph: 7.0, expected: 'acidic', name: '酚酞 pH=7' },
            { indicator: 'phenolphthalein', ph: 9.0, expected: 'transition', name: '酚酞 pH=9' },
            { indicator: 'phenolphthalein', ph: 11.0, expected: 'basic', name: '酚酞 pH=11' },
            
            { indicator: 'methyl_orange', ph: 2.0, expected: 'acidic', name: '甲基橙 pH=2' },
            { indicator: 'methyl_orange', ph: 3.8, expected: 'transition', name: '甲基橙 pH=3.8' },
            { indicator: 'methyl_orange', ph: 5.0, expected: 'basic', name: '甲基橙 pH=5' },
            
            { indicator: 'bromothymol_blue', ph: 5.0, expected: 'acidic', name: '溴百里酚蓝 pH=5' },
            { indicator: 'bromothymol_blue', ph: 7.0, expected: 'transition', name: '溴百里酚蓝 pH=7' },
            { indicator: 'bromothymol_blue', ph: 8.0, expected: 'basic', name: '溴百里酚蓝 pH=8' }
        ];

        indicatorTests.forEach(test => {
            const state = TitrationCalculator.getIndicatorColorState(test.indicator, test.ph);
            this.assert(state === test.expected, `指示剂 - ${test.name}`, 
                test.expected, state,
                `${TitrationCalculator.indicators[test.indicator].name} pH=${test.ph}`);
        });

        for (let ph = 1; ph <= 13; ph += 0.5) {
            const state = TitrationCalculator.getIndicatorColorState('mixed_universal', ph);
            this.assert(state !== null, `混合指示剂 - pH=${ph.toFixed(1)}`,
                '有效状态', state, '混合指示剂应覆盖全pH范围');
        }
    }

    testConcentrationCalculation() {
        const baseConc = 0.1;
        const acidVolume = 25;

        const testCases = [
            { baseVol: 20, expected: 0.08, name: '20mL 0.1mol/L NaOH' },
            { baseVol: 25, expected: 0.1, name: '25mL 0.1mol/L NaOH' },
            { baseVol: 30, expected: 0.12, name: '30mL 0.1mol/L NaOH' },
            { baseVol: 18.5, expected: 0.074, name: '18.5mL 0.1mol/L NaOH' },
            { baseVol: 27.33, expected: 0.10932, name: '27.33mL 0.1mol/L NaOH' }
        ];

        testCases.forEach(tc => {
            const calcConc = TitrationCalculator.calculateConcentrationFromVolume(
                baseConc, tc.baseVol, acidVolume
            );
            this.assertApprox(calcConc, tc.expected, 0.0001, 
                `浓度反算 - ${tc.name}`,
                'C酸 = (C碱 × V碱) / V酸');
        });

        for (let trueConc = 0.05; trueConc <= 0.2; trueConc += 0.01) {
            const trueVol = TitrationCalculator.calculateEquivalenceVolume(trueConc, 0.1, 25);
            
            const errorFactors = [0, 0.001, 0.005, 0.01];
            errorFactors.forEach(error => {
                const measuredVol = trueVol * (1 + error);
                const calcConc = TitrationCalculator.calculateConcentrationFromVolume(
                    0.1, measuredVol, 25
                );
                const relError = Math.abs((calcConc - trueConc) / trueConc * 100);
                const expectedError = error * 100;
                
                this.assertApprox(relError, expectedError, 0.01, 
                    `误差传递 - 真实浓度${trueConc.toFixed(3)}mol/L 体积误差${(error*100).toFixed(1)}%`,
                    '浓度相对误差应与体积相对误差相等');
            });
        }
    }

    testBufferRegion() {
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;
        const pKa = 4.76;

        for (let vol = 5; vol <= 20; vol += 5) {
            const ph = TitrationCalculator.calculatePH(
                'weak_strong_acid', acidConc, baseConc, acidVolume, vol
            );
            const ratio = vol / (25 - vol);
            const expectedPH = pKa + Math.log10(ratio);
            
            this.assertApprox(ph, expectedPH, 0.1, 
                `缓冲区域pH - ${vol}mL NaOH`,
                'pH = pKa + log([盐]/[酸])');
        }

        let lastPH = TitrationCalculator.calculatePH(
            'weak_strong_acid', acidConc, baseConc, acidVolume, 0
        );
        let stableBuffer = true;
        
        for (let vol = 1; vol <= 24; vol++) {
            const ph = TitrationCalculator.calculatePH(
                'weak_strong_acid', acidConc, baseConc, acidVolume, vol
            );
            const phChange = ph - lastPH;
            
            if (vol >= 5 && vol <= 20) {
                stableBuffer = stableBuffer && phChange < 0.1;
            }
            lastPH = ph;
        }
        
        this.assert(stableBuffer, '缓冲能力验证 - 缓冲区域pH变化平缓',
            '缓冲区域pH变化应小于0.1/mL', stableBuffer ? '平稳' : '突变');
    }

    testPHBoundaryConditions() {
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;

        const ph0 = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, 0);
        this.assert(ph0 > 0 && ph0 < 2, 'pH边界 - 纯强酸',
            '0 < pH < 2', ph0.toFixed(2));

        const ph50 = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, 50);
        this.assert(ph50 > 12 && ph50 < 14, 'pH边界 - 过量强碱',
            '12 < pH < 14', ph50.toFixed(2));

        for (let vol = 0; vol <= 50; vol += 0.5) {
            const ph = TitrationCalculator.calculatePH('strong_strong', acidConc, baseConc, acidVolume, vol);
            this.assert(!isNaN(ph) && isFinite(ph) && ph >= 0 && ph <= 14, 
                `pH有效性 - ${vol.toFixed(1)}mL`,
                '0 ≤ pH ≤ 14 且为有效数值', ph);
        }
    }

    testWeakWeakPH() {
        const acidConc = 0.1;
        const baseConc = 0.1;
        const acidVolume = 25;

        const ph0 = TitrationCalculator.calculatePH('weak_weak', acidConc, baseConc, acidVolume, 0);
        this.assertApprox(ph0, 2.88, 0.2, '弱酸弱碱 - 起始pH',
            '0.1 mol/L 弱酸 理论pH约为2.88');

        const ph25 = TitrationCalculator.calculatePH('weak_weak', acidConc, baseConc, acidVolume, 25);
        this.assertApprox(ph25, 7.0, 0.3, '弱酸弱碱 - 等当点pH',
            '弱酸弱碱盐接近中性');

        for (let vol = 5; vol <= 20; vol += 5) {
            const ph = TitrationCalculator.calculatePH(
                'weak_weak', acidConc, baseConc, acidVolume, vol
            );
            const ratio = vol / (25 - vol);
            const expectedPH = 4.76 + Math.log10(ratio);
            this.assertApprox(ph, expectedPH, 0.2, 
                `弱酸弱碱缓冲区域 - ${vol}mL`,
                'pH = pKa + log([盐]/[酸])');
        }
    }

    testInflectionPointAccuracy() {
        const combinations = ['strong_strong', 'weak_strong_acid', 'strong_weak_base'];
        const resolutions = [100, 200, 500, 1000];

        combinations.forEach(comboKey => {
            resolutions.forEach(res => {
                const curve = TitrationCalculator.generateTitrationCurve(
                    comboKey, 0.1, 0.1, 25, 50, res
                );
                const maxSlopePoint = TitrationCalculator.findMaxSlopePoint(curve);
                
                this.assertApprox(maxSlopePoint.volume, 25, 0.5,
                    `${TitrationCalculator.acidBaseCombinations[comboKey].name} - 拐点精度 (${res}点)`,
                    '分辨率越高，拐点位置越精确');
            });
        });
    }

    testDifferentConcentrations() {
        const concentrations = [0.01, 0.05, 0.1, 0.2, 0.5];
        
        concentrations.forEach(conc => {
            const ph0 = TitrationCalculator.calculatePH('strong_strong', conc, conc, 25, 0);
            const expectedPH = -Math.log10(conc);
            
            this.assertApprox(ph0, expectedPH, 0.1,
                `不同浓度强酸 - ${conc} mol/L`,
                `理论pH = -log10(${conc}) = ${expectedPH.toFixed(2)}`);
        });

        concentrations.forEach(conc => {
            const equivVol = 25;
            const ph = TitrationCalculator.calculatePH('strong_strong', conc, conc, 25, equivVol);
            this.assertApprox(ph, 7.0, 0.1,
                `不同浓度等当点 - ${conc} mol/L`,
                '强酸强碱等当点始终为pH=7');
        });
    }

    testEndpointErrorImpact() {
        const trueVolume = 25;
        const errors = [0.001, 0.005, 0.01, 0.02, 0.05, 0.1];

        errors.forEach(error => {
            const overshoot = trueVolume * (1 + error);
            const undershoot = trueVolume * (1 - error);

            const phOvershoot = TitrationCalculator.calculatePH(
                'strong_strong', 0.1, 0.1, 25, overshoot
            );
            const phUndershoot = TitrationCalculator.calculatePH(
                'strong_strong', 0.1, 0.1, 25, undershoot
            );

            const concCalcOver = TitrationCalculator.calculateConcentrationFromVolume(
                0.1, overshoot, 25
            );
            const concCalcUnder = TitrationCalculator.calculateConcentrationFromVolume(
                0.1, undershoot, 25
            );

            this.assertApprox(concCalcOver, 0.1 * (1 + error), 0.0001,
                `终点误差影响 - 正误差 ${(error * 100).toFixed(1)}%`,
                '浓度误差应与体积误差成正比');

            this.assertApprox(concCalcUnder, 0.1 * (1 - error), 0.0001,
                `终点误差影响 - 负误差 ${(error * 100).toFixed(1)}%`,
                '浓度误差应与体积误差成正比');
        });
    }

    testMixedIndicatorColors() {
        const colorStages = [
            { ph: 1, color: 'red', desc: '强酸性' },
            { ph: 3, color: 'orange', desc: '弱酸性' },
            { ph: 4, color: 'orange', desc: '弱酸性' },
            { ph: 6, color: 'yellow', desc: '中性偏酸' },
            { ph: 7, color: 'green', desc: '中性' },
            { ph: 9, color: 'blue', desc: '弱碱性' },
            { ph: 11, color: 'purple', desc: '强碱性' },
            { ph: 13, color: 'purple', desc: '强碱性' }
        ];

        colorStages.forEach(stage => {
            const state = TitrationCalculator.getIndicatorColorState('mixed_universal', stage.ph);
            this.assert(state !== null, `混合指示剂状态 - pH=${stage.ph}`,
                '有效状态', stage.desc);
        });

        for (let ph = 1; ph <= 13; ph += 0.25) {
            const state = TitrationCalculator.getIndicatorColorState('mixed_universal', ph);
            this.assert(state !== null, `混合指示剂覆盖性 - pH=${ph.toFixed(2)}`,
                '覆盖全pH范围', state || 'null');
        }
    }

    testTitrationCurveSmoothness() {
        const combinations = ['strong_strong', 'weak_strong_acid', 'strong_weak_base'];

        combinations.forEach(comboKey => {
            const curve = TitrationCalculator.generateTitrationCurve(
                comboKey, 0.1, 0.1, 25, 50, 200
            );

            let isMonotonic = true;
            let lastPH = curve[0].ph;

            for (let i = 1; i < curve.length; i++) {
                if (curve[i].ph < lastPH - 0.01) {
                    isMonotonic = false;
                    break;
                }
                lastPH = curve[i].ph;
            }

            this.assert(isMonotonic, `曲线平滑性 - ${TitrationCalculator.acidBaseCombinations[comboKey].name}`,
                'pH应单调递增', isMonotonic ? '平滑' : '有波动');

            let abruptJumps = 0;
            for (let i = 1; i < curve.length - 1; i++) {
                const slope1 = curve[i].ph - curve[i - 1].ph;
                const slope2 = curve[i + 1].ph - curve[i].ph;
                const slopeChange = Math.abs(slope2 - slope1);
                
                if (slopeChange > 2 && curve[i].volume > 20 && curve[i].volume < 30) {
                    abruptJumps++;
                }
            }

            this.assert(abruptJumps <= 5, `曲线突变检查 - ${TitrationCalculator.acidBaseCombinations[comboKey].name}`,
                '仅在等当点附近有pH突变', `${abruptJumps}个突变点`);
        });
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TitrationTestSuite;
}
