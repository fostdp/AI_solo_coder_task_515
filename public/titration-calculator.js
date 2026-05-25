const TitrationCalculator = {
    acidBaseCombinations: {
        strong_strong: {
            name: '强酸强碱滴定',
            acidType: 'strong',
            baseType: 'strong',
            pKa: null,
            pKb: null,
            equivalencePH: 7
        },
        weak_strong_acid: {
            name: '弱酸强碱滴定',
            acidType: 'weak',
            baseType: 'strong',
            pKa: 4.76,
            pKb: null,
            equivalencePH: 8.72
        },
        strong_weak_base: {
            name: '强酸弱碱滴定',
            acidType: 'strong',
            baseType: 'weak',
            pKa: null,
            pKb: 4.75,
            equivalencePH: 5.28
        },
        weak_weak: {
            name: '弱酸弱碱滴定',
            acidType: 'weak',
            baseType: 'weak',
            pKa: 4.76,
            pKb: 4.75,
            equivalencePH: 7
        }
    },

    indicators: {
        phenolphthalein: { name: '酚酞', colorRange: [8.2, 10.0] },
        methyl_orange: { name: '甲基橙', colorRange: [3.1, 4.4] },
        litmus: { name: '石蕊', colorRange: [5.0, 8.0] },
        bromothymol_blue: { name: '溴百里酚蓝', colorRange: [6.0, 7.6] },
        mixed_universal: { name: '混合指示剂', colorRange: [1, 13] }
    },

    calculatePH(combinationKey, acidConc, baseConc, acidVolume, baseVolumeAdded) {
        const combo = this.acidBaseCombinations[combinationKey];
        const molesAcid = acidConc * acidVolume / 1000;
        const molesBase = baseConc * baseVolumeAdded / 1000;
        const totalVolume = (acidVolume + baseVolumeAdded) / 1000;

        let ph;
        if (combo.acidType === 'strong' && combo.baseType === 'strong') {
            ph = this.calculateStrongStrongPH(molesAcid, molesBase, totalVolume);
        } else if (combo.acidType === 'weak' && combo.baseType === 'strong') {
            ph = this.calculateWeakStrongAcidPH(molesAcid, molesBase, totalVolume, combo.pKa, acidConc);
        } else if (combo.acidType === 'strong' && combo.baseType === 'weak') {
            ph = this.calculateStrongWeakBasePH(molesAcid, molesBase, totalVolume, combo.pKb);
        } else {
            ph = this.calculateWeakWeakPH(molesAcid, molesBase, totalVolume, combo.pKa, combo.pKb, acidConc);
        }
        
        // 确保pH在有效范围内且稳定，使用更精确的数值处理防止NaN和Infinity
        if (isNaN(ph) || !isFinite(ph)) {
            // 基于酸碱摩尔比估算pH
            if (molesAcid > molesBase * 1.001) {
                ph = 1.0;
            } else if (molesBase > molesAcid * 1.001) {
                ph = 13.0;
            } else {
                ph = combo.equivalencePH;
            }
        }
        
        return Math.max(0.01, Math.min(13.99, Math.round(ph * 1000) / 1000));
    },

    calculateStrongStrongPH(molesAcid, molesBase, totalVolume) {
        const diff = molesBase - molesAcid;
        const eps = 1e-8;
        
        if (Math.abs(diff) < eps) {
            return 7;
        } else if (diff < 0) {
            const excessH = Math.abs(diff) / totalVolume;
            if (excessH > 1e-12) {
                // 酸性pH应小于7，且不应该有Math.min(7, ...)限制
                // 因为excessH越小，-log10(excessH)越大（接近7）
                // 移除错误限制，确保数值正确
                return -Math.log10(excessH);
            }
            return 7;
        } else {
            const excessOH = diff / totalVolume;
            if (excessOH > 1e-12) {
                const pOH = -Math.log10(excessOH);
                return 14 - pOH;
            }
            return 7;
        }
    },

    calculateWeakStrongAcidPH(molesAcid, molesBase, totalVolume, pKa, acidConc) {
        const Ka = Math.pow(10, -pKa);
        const eps = 1e-8;
        
        if (molesBase < eps) {
            const hConc = Math.sqrt(Ka * acidConc);
            return Math.max(0, -Math.log10(Math.max(hConc, 1e-12)));
        } else if (molesBase < molesAcid - eps) {
            const saltMoles = molesBase;
            const acidMoles = molesAcid - molesBase;
            if (acidMoles > 1e-12 && saltMoles > 1e-12) {
                return Math.min(7, Math.max(0, pKa + Math.log10(saltMoles / acidMoles)));
            }
            const hConc = Math.sqrt(Ka * (acidMoles / totalVolume));
            return -Math.log10(Math.max(hConc, 1e-12));
        } else if (Math.abs(molesBase - molesAcid) < eps) {
            const saltConc = molesAcid / totalVolume;
            const Kb = 1e-14 / Ka;
            const ohConc = Math.sqrt(Kb * saltConc);
            const pOH = -Math.log10(Math.max(ohConc, 1e-12));
            return Math.min(14, 14 - pOH);
        } else {
            const excessOH = (molesBase - molesAcid) / totalVolume;
            const pOH = -Math.log10(Math.max(excessOH, 1e-12));
            return Math.max(7, Math.min(14, 14 - pOH));
        }
    },

    calculateStrongWeakBasePH(molesAcid, molesBase, totalVolume, pKb) {
        const Kb = Math.pow(10, -pKb);
        const eps = 1e-8;
        
        if (molesBase < molesAcid - eps) {
            const saltMoles = molesBase;
            const acidMoles = molesAcid - molesBase;
            const Ka = 1e-14 / Kb;
            if (saltMoles > 1e-12 && acidMoles > 1e-12) {
                const hConc = Ka * acidMoles / saltMoles;
                return Math.max(0, -Math.log10(Math.max(hConc, 1e-12)));
            }
            return 1;
        } else if (Math.abs(molesBase - molesAcid) < eps) {
            const saltConc = molesAcid / totalVolume;
            const Ka = 1e-14 / Kb;
            const hConc = Math.sqrt(Ka * saltConc);
            return Math.min(7, -Math.log10(Math.max(hConc, 1e-12)));
        } else {
            const saltConc = molesAcid / totalVolume;
            const excessBase = (molesBase - molesAcid) / totalVolume;
            if (excessBase > 1e-12 && saltConc > 1e-12) {
                const ohConc = Kb * excessBase / saltConc;
                const pOH = -Math.log10(Math.max(ohConc, 1e-12));
                return Math.min(14, 14 - pOH);
            }
            return 7;
        }
    },

    calculateWeakWeakPH(molesAcid, molesBase, totalVolume, pKa, pKb, acidConc) {
        const Ka = Math.pow(10, -pKa);
        const Kb = Math.pow(10, -pKb);
        const eps = 1e-8;
        
        if (molesBase < molesAcid - eps) {
            const saltMoles = molesBase;
            const acidMoles = molesAcid - molesBase;
            if (saltMoles > 1e-12 && acidMoles > 1e-12) {
                return Math.max(0, Math.min(14, pKa + Math.log10(saltMoles / acidMoles)));
            }
            const hConc = Math.sqrt(Ka * acidConc);
            return Math.max(0, -Math.log10(Math.max(hConc, 1e-12)));
        } else if (Math.abs(molesBase - molesAcid) < eps) {
            const ph = 7 + 0.5 * (pKa - pKb);
            return Math.max(0, Math.min(14, ph));
        } else {
            const saltMoles = molesAcid;
            const baseMoles = molesBase - molesAcid;
            if (saltMoles > 1e-12 && baseMoles > 1e-12) {
                const pOH = pKb + Math.log10(saltMoles / baseMoles);
                return Math.max(0, Math.min(14, 14 - pOH));
            }
            const ohConc = Math.sqrt(Kb * baseMoles / totalVolume);
            const pOH = -Math.log10(Math.max(ohConc, 1e-12));
            return Math.max(0, Math.min(14, 14 - pOH));
        }
    },

    calculateEquivalenceVolume(acidConc, baseConc, acidVolume) {
        return (acidConc * acidVolume) / baseConc;
    },

    calculateConcentrationFromVolume(baseConc, baseVolume, acidVolume) {
        return (baseConc * baseVolume) / acidVolume;
    },

    getIndicatorColorState(indicatorKey, ph) {
        const indicator = this.indicators[indicatorKey];
        if (!indicator) return null;
        
        const [low, high] = indicator.colorRange;
        if (ph < low) return 'acidic';
        if (ph < high) return 'transition';
        return 'basic';
    },

    generateTitrationCurve(combinationKey, acidConc, baseConc, acidVolume, maxVolume, points = 200) {
        const curve = [];
        const step = maxVolume / points;
        
        for (let vol = 0; vol <= maxVolume; vol += step) {
            const ph = this.calculatePH(combinationKey, acidConc, baseConc, acidVolume, vol);
            curve.push({ volume: vol, ph: ph });
        }
        
        return curve;
    },

    findInflectionPoints(curve) {
        const inflectionPoints = [];
        
        for (let i = 1; i < curve.length - 1; i++) {
            const slope1 = curve[i].ph - curve[i - 1].ph;
            const slope2 = curve[i + 1].ph - curve[i].ph;
            const slopeChange = Math.abs(slope2 - slope1);
            
            if (slopeChange > 0.1) {
                inflectionPoints.push({
                    volume: curve[i].volume,
                    ph: curve[i].ph,
                    slopeChange: slopeChange
                });
            }
        }
        
        return inflectionPoints.sort((a, b) => b.slopeChange - a.slopeChange);
    },

    findMaxSlopePoint(curve) {
        let maxSlope = 0;
        let maxSlopeIndex = 0;
        
        for (let i = 1; i < curve.length - 1; i++) {
            const slope = Math.abs(curve[i + 1].ph - curve[i - 1].ph) / 
                          (curve[i + 1].volume - curve[i - 1].volume);
            
            if (slope > maxSlope) {
                maxSlope = slope;
                maxSlopeIndex = i;
            }
        }
        
        return {
            volume: curve[maxSlopeIndex].volume,
            ph: curve[maxSlopeIndex].ph,
            slope: maxSlope
        };
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TitrationCalculator;
}
