class TitrationSimulator {
    constructor() {
        this.gameMode = 'practice';
        this.selectedCombination = 'strong_strong';
        this.selectedIndicator = 'phenolphthalein';
        this.unknownConcentration = null;
        
        this.volumeUsed = 0;
        this.currentPH = 1.0;
        this.currentSpeed = 2;
        this.isRunning = true;
        this.titrationInterval = null;
        this.phData = [];
        this.maxVolume = 50;
        
        this.initElements();
        this.initGameMode();
        this.startTitration();
        this.loadRecords();
    }

    initElements() {
        this.buretteLiquid = document.getElementById('buretteLiquid');
        this.flaskLiquid = document.getElementById('flaskLiquid');
        this.currentPHElement = document.getElementById('currentPH');
        this.volumeUsedElement = document.getElementById('volumeUsed');
        this.indicatorColorElement = document.getElementById('indicatorColor');
        this.dropsContainer = document.getElementById('dropsContainer');
        this.stopBtn = document.getElementById('stopBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.speedBtns = document.querySelectorAll('.speed-btn');
        this.resultModal = document.getElementById('resultModal');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.recordForm = document.getElementById('recordForm');
        this.playerNameInput = document.getElementById('playerName');
        this.saveRecordBtn = document.getElementById('saveRecordBtn');
        this.recordsBody = document.getElementById('recordsBody');
        
        this.initSettingsPanel();
    }

    initSettingsPanel() {
        const settingsPanel = document.createElement('div');
        settingsPanel.className = 'settings-panel';
        settingsPanel.innerHTML = `
            <div class="setting-group">
                <label>🎮 游戏模式</label>
                <select id="gameModeSelect">
                    <option value="practice">练习模式 - 已知浓度</option>
                    <option value="challenge">挑战模式 - 未知浓度</option>
                </select>
            </div>
            <div class="setting-group">
                <label>🧪 酸碱组合</label>
                <select id="combinationSelect">
                    ${Object.entries(TitrationCalculator.acidBaseCombinations).map(([key, val]) => 
                        `<option value="${key}">${val.name}</option>`
                    ).join('')}
                </select>
                <p class="setting-desc" id="combinationDesc">HCl + NaOH</p>
            </div>
            <div class="setting-group">
                <label>🎨 指示剂选择</label>
                <select id="indicatorSelect">
                    ${Object.entries(TitrationCalculator.indicators).map(([key, val]) => 
                        `<option value="${key}">${val.name}</option>`
                    ).join('')}
                </select>
                <p class="setting-desc" id="indicatorRange">变色范围: pH 8.2 - 10.0</p>
            </div>
            <div class="setting-group" id="unknownConcentrationGroup" style="display: none;">
                <label>🔍 未知浓度样品</label>
                <p class="setting-desc">锥形瓶中是 25mL 未知浓度的样品</p>
                <p class="setting-desc">滴定管中是已知浓度的标准溶液</p>
            </div>
            <button class="action-btn apply-btn" id="applySettingsBtn">应用设置</button>
        `;
        
        const controlPanel = document.querySelector('.control-panel');
        controlPanel.insertBefore(settingsPanel, controlPanel.firstChild);
        
        this.bindSettingsEvents();
    }

    bindSettingsEvents() {
        const combinationSelect = document.getElementById('combinationSelect');
        const indicatorSelect = document.getElementById('indicatorSelect');
        const gameModeSelect = document.getElementById('gameModeSelect');
        const applyBtn = document.getElementById('applySettingsBtn');

        combinationSelect.addEventListener('change', (e) => {
            const combo = TitrationCalculator.acidBaseCombinations[e.target.value];
            document.getElementById('combinationDesc').textContent = combo.name;
            this.updateIndicatorRecommendations(e.target.value);
        });

        indicatorSelect.addEventListener('change', (e) => {
            const ind = TitrationCalculator.indicators[e.target.value];
            document.getElementById('indicatorRange').textContent = 
                `变色范围: pH ${ind.colorRange[0]} - ${ind.colorRange[1]}`;
        });

        gameModeSelect.addEventListener('change', (e) => {
            const unknownGroup = document.getElementById('unknownConcentrationGroup');
            unknownGroup.style.display = e.target.value === 'challenge' ? 'block' : 'none';
        });

        applyBtn.addEventListener('click', () => this.applySettings());
    }

    updateIndicatorRecommendations(combinationKey) {
        const combo = TitrationCalculator.acidBaseCombinations[combinationKey];
    }

    applySettings() {
        this.gameMode = document.getElementById('gameModeSelect').value;
        this.selectedCombination = document.getElementById('combinationSelect').value;
        this.selectedIndicator = document.getElementById('indicatorSelect').value;
        
        if (this.gameMode === 'challenge') {
            // 确保未知浓度能在50mL滴定管中完成滴定
            // C1*V1 = C2*V2 → V2 = (C1*V1)/C2
            // 要求等当点体积在 5mL 到 45mL 之间
            const acidVolume = 25;
            const baseConc = 0.1;
            const minEquivVol = 5;
            const maxEquivVol = 45;
            
            // 反算合理的酸浓度范围
            const minAcidConc = (minEquivVol * baseConc) / acidVolume;
            const maxAcidConc = (maxEquivVol * baseConc) / acidVolume;
            
            this.unknownConcentration = minAcidConc + Math.random() * (maxAcidConc - minAcidConc);
            // 四舍五入到3位小数
            this.unknownConcentration = Math.round(this.unknownConcentration * 1000) / 1000;
        } else {
            this.unknownConcentration = null;
        }
        
        this.reset();
        this.updateSettingsDisplay();
    }

    updateSettingsDisplay() {
        const combo = TitrationCalculator.acidBaseCombinations[this.selectedCombination];
        const instructions = document.querySelector('.instructions ul');
        const headerTitle = document.querySelector('header h1');
        
        headerTitle.innerHTML = this.gameMode === 'challenge' 
            ? '🎯 滴定挑战模式' 
            : '🧪 化学滴定实验模拟';

        if (this.gameMode === 'challenge') {
            instructions.innerHTML = `
                <li>🔍 锥形瓶中装有 25mL <strong>未知浓度</strong>的样品</li>
                <li>📏 滴定管中装有已知浓度的标准溶液</li>
                <li>🎨 使用${TitrationCalculator.indicators[this.selectedIndicator].name}作为指示剂</li>
                <li>🧮 准确滴定后，计算样品浓度！</li>
                <li>⚠️ 注意观察颜色变化，在变色瞬间停止滴定！</li>
            `;
        } else {
            instructions.innerHTML = `
                <li>锥形瓶中装有 25mL 0.1mol/L 酸溶液</li>
                <li>滴定管中装有 0.1mol/L 碱溶液</li>
                <li>使用${TitrationCalculator.indicators[this.selectedIndicator].name}作为指示剂</li>
                <li>理论终点：pH = ${combo.equivalencePH.toFixed(2)}</li>
                <li>在溶液刚好变色时关闭旋塞！</li>
            `;
        }
    }

    initGameMode() {
        this.phData = [];
        const combo = TitrationCalculator.acidBaseCombinations[this.selectedCombination];
        
        if (this.gameMode === 'challenge') {
            this.acidVolume = 25;
            this.acidConc = this.unknownConcentration;
            this.baseConc = 0.1;
            this.equivalenceVolume = (this.acidConc * this.acidVolume) / this.baseConc;
            this.currentPH = TitrationCalculator.calculatePH(
                this.selectedCombination, this.acidConc, this.baseConc, this.acidVolume, 0
            );
        } else {
            this.acidVolume = 25;
            this.acidConc = 0.1;
            this.baseConc = 0.1;
            this.equivalenceVolume = 25;
            this.currentPH = TitrationCalculator.calculatePH(
                this.selectedCombination, this.acidConc, this.baseConc, this.acidVolume, 0
            );
        }
        
        this.phData.push({ x: 0, y: this.currentPH });
        this.initChart();
        this.updateSettingsDisplay();
    }

    initChart() {
        const existingCanvas = document.getElementById('phChart');
        if (existingCanvas && existingCanvas.chart) {
            existingCanvas.chart.destroy();
        }
        
        const ctx = document.getElementById('phChart').getContext('2d');
        const combo = TitrationCalculator.acidBaseCombinations[this.selectedCombination];
        
        this.phChart = new Chart(ctx, {
            type: 'line',
            data: {
                datasets: [{
                    label: 'pH 变化曲线',
                    data: this.phData,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                scales: {
                    x: {
                        type: 'linear',
                        title: {
                            display: true,
                            text: '碱溶液体积 (mL)'
                        },
                        min: 0,
                        max: 50
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'pH 值'
                        },
                        min: 0,
                        max: 14
                    }
                }
            }
        });
        
        existingCanvas.chart = this.phChart;
    }

    initEventListeners() {
        this.speedBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.setSpeed(parseInt(btn.dataset.speed));
                this.speedBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        this.stopBtn.addEventListener('click', () => this.finishTitration());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.closeModalBtn.addEventListener('click', () => {
            this.resultModal.classList.remove('show');
        });
        this.saveRecordBtn.addEventListener('click', () => this.saveRecord());
    }

    setSpeed(speed) {
        this.currentSpeed = speed;
    }

    addDrop() {
        if (!this.isRunning || this.currentSpeed === 0) return;

        const dropVolume = 0.05 * this.currentSpeed;
        
        if (this.volumeUsed + dropVolume > this.maxVolume) {
            this.finishTitration();
            return;
        }

        // 先更新体积，确保pH计算使用最新的体积
        this.volumeUsed += dropVolume;
        
        // 使用最新体积计算pH，确保反应与实际体积同步
        this.currentPH = TitrationCalculator.calculatePH(
            this.selectedCombination, this.acidConc, this.baseConc, this.acidVolume, this.volumeUsed
        );
        
        this.updateDisplay();
        this.addDropAnimation();

        // 更频繁地更新pH曲线数据点，确保在等当点附近也有足够数据
        if (this.phData.length === 1 || 
            this.volumeUsed - this.phData[this.phData.length - 1].x >= 0.2) {
            this.phData.push({ x: this.volumeUsed, y: this.currentPH });
            this.phChart.update();
        }
    }

    addDropAnimation() {
        const drop = document.createElement('div');
        drop.className = 'drop';
        this.dropsContainer.appendChild(drop);
        setTimeout(() => drop.remove(), 800);
    }

    updateDisplay() {
        this.buretteLiquid.style.height = `${(1 - this.volumeUsed / this.maxVolume) * 100}%`;
        
        // 安全处理pH显示，防止出现NaN或乱码
        let displayPH = this.currentPH;
        if (isNaN(displayPH) || !isFinite(displayPH)) {
            displayPH = this.volumeUsed < this.equivalenceVolume ? 1.0 : 13.0;
        }
        this.currentPHElement.textContent = Math.max(0, Math.min(14, displayPH)).toFixed(2);
        
        this.volumeUsedElement.textContent = this.volumeUsed.toFixed(2);
        this.updateIndicatorColor();
    }

    updateIndicatorColor() {
        const indicator = TitrationCalculator.indicators[this.selectedIndicator];
        const indicatorEl = this.indicatorColorElement;
        const flaskLiquid = this.flaskLiquid;
        const ph = this.currentPH;

        if (this.selectedIndicator === 'mixed_universal') {
            this.updateMixedIndicatorColor(ph, indicator, indicatorEl, flaskLiquid);
        } else {
            this.updateSingleIndicatorColor(ph, indicator, indicatorEl, flaskLiquid);
        }
    }

    updateSingleIndicatorColor(ph, indicator, indicatorEl, flaskLiquid) {
        const [low, high] = indicator.colorRange;
        
        if (ph < low) {
            indicatorEl.textContent = '酸性';
            indicatorEl.style.background = '#e3f2fd';
            indicatorEl.style.color = '#1976d2';
            flaskLiquid.style.background = 'rgba(227, 242, 253, 0.8)';
        } else if (ph < high) {
            indicatorEl.textContent = '终点区域';
            indicatorEl.style.background = '#fff3e0';
            indicatorEl.style.color = '#f57c00';
            flaskLiquid.style.background = 'rgba(255, 243, 224, 0.8)';
        } else {
            indicatorEl.textContent = '碱性';
            indicatorEl.style.background = '#f3e5f5';
            indicatorEl.style.color = '#7b1fa2';
            flaskLiquid.style.background = 'rgba(243, 229, 245, 0.8)';
        }
    }

    updateMixedIndicatorColor(ph, indicator, indicatorEl, flaskLiquid) {
        let color = '#ff0000';
        let name = '红';
        
        if (ph < 3) {
            color = '#ff0000'; name = '红';
        } else if (ph < 5) {
            color = '#ff6600'; name = '橙红';
        } else if (ph < 7) {
            color = '#ffcc00'; name = '橙黄';
        } else if (ph < 9) {
            color = '#66cc66'; name = '绿';
        } else if (ph < 11) {
            color = '#3399ff'; name = '蓝';
        } else {
            color = '#9933cc'; name = '紫';
        }

        indicatorEl.textContent = name;
        indicatorEl.style.background = color;
        indicatorEl.style.color = this.getContrastColor(color);
        flaskLiquid.style.background = color + '99';
    }

    getContrastColor(hexColor) {
        const r = parseInt(hexColor.slice(1, 3), 16);
        const g = parseInt(hexColor.slice(3, 5), 16);
        const b = parseInt(hexColor.slice(5, 7), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance > 0.5 ? '#000000' : '#ffffff';
    }

    startTitration() {
        this.initEventListeners();
        this.titrationInterval = setInterval(() => {
            this.addDrop();
        }, 200);
    }

    finishTitration() {
        this.isRunning = false;
        clearInterval(this.titrationInterval);

        let errorPercent, score, calculatedConc = null;
        
        if (this.gameMode === 'challenge') {
            calculatedConc = TitrationCalculator.calculateConcentrationFromVolume(
                this.baseConc, this.volumeUsed, this.acidVolume
            );
            errorPercent = Math.abs((calculatedConc - this.acidConc) / this.acidConc * 100);
            score = this.calculateScore(errorPercent);
        } else {
            errorPercent = Math.abs((this.volumeUsed - this.equivalenceVolume) / this.equivalenceVolume * 100);
            score = this.calculateScore(errorPercent);
        }

        this.showResults(this.currentPH, this.volumeUsed, errorPercent, score, calculatedConc);
    }

    calculateScore(errorPercent) {
        if (errorPercent <= 0.1) return 100;
        if (errorPercent <= 0.3) return 98;
        if (errorPercent <= 0.5) return 95;
        if (errorPercent <= 1) return 90;
        if (errorPercent <= 2) return 85;
        if (errorPercent <= 3) return 80;
        if (errorPercent <= 5) return 70;
        if (errorPercent <= 10) return 50;
        return Math.max(0, 50 - Math.floor((errorPercent - 10) / 2));
    }

    showResults(ph, volume, error, score, calculatedConc) {
        const combo = TitrationCalculator.acidBaseCombinations[this.selectedCombination];
        
        document.getElementById('resultPH').textContent = ph.toFixed(2);
        document.getElementById('resultVolume').textContent = volume.toFixed(2) + ' mL';
        document.getElementById('resultError').textContent = error.toFixed(2) + '%';
        document.getElementById('resultScore').textContent = score;

        const resultDetails = document.getElementById('resultDetails');
        if (this.gameMode === 'challenge') {
            resultDetails.innerHTML = `
                <div class="detail-item">
                    <span>你的计算浓度:</span>
                    <strong>${calculatedConc.toFixed(4)} mol/L</strong>
                </div>
                <div class="detail-item">
                    <span>真实浓度:</span>
                    <strong>${this.acidConc.toFixed(4)} mol/L</strong>
                </div>
                <div class="detail-item">
                    <span>酸碱组合:</span>
                    <span>${combo.name}</span>
                </div>
            `;
        } else {
            resultDetails.innerHTML = `
                <div class="detail-item">
                    <span>理论终点体积:</span>
                    <strong>${this.equivalenceVolume.toFixed(2)} mL</strong>
                </div>
                <div class="detail-item">
                    <span>理论终点pH:</span>
                    <strong>${combo.equivalencePH.toFixed(2)}</strong>
                </div>
                <div class="detail-item">
                    <span>酸碱组合:</span>
                    <span>${combo.name}</span>
                </div>
            `;
        }

        const feedback = document.getElementById('resultFeedback');
        feedback.className = 'result-feedback';
        if (score >= 95) {
            feedback.classList.add('excellent');
            feedback.textContent = '🏆 完美！你是滴定大师！';
        } else if (score >= 85) {
            feedback.classList.add('excellent');
            feedback.textContent = '🎉 优秀！你的滴定技术非常精准！';
        } else if (score >= 70) {
            feedback.classList.add('good');
            feedback.textContent = '👍 不错！继续练习可以更精准！';
        } else {
            feedback.classList.add('poor');
            feedback.textContent = '💪 继续努力！注意观察颜色变化！';
        }

        this.resultModal.classList.add('show');
        this.recordForm.style.display = 'flex';
        
        this.finalScore = score;
        this.finalPH = ph;
        this.finalVolume = volume;
        this.finalError = error;
    }

    async saveRecord() {
        const playerName = this.playerNameInput.value.trim();
        if (!playerName) {
            alert('请输入你的名字！');
            return;
        }

        try {
            const response = await fetch('/api/records', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    player_name: playerName,
                    final_ph: this.finalPH,
                    volume_used: this.finalVolume,
                    error_percent: this.finalError,
                    score: this.finalScore,
                    game_mode: this.gameMode,
                    combination: this.selectedCombination
                })
            });

            if (response.ok) {
                alert('记录保存成功！');
                this.recordForm.style.display = 'none';
                this.playerNameInput.value = '';
                this.loadRecords();
            }
        } catch (error) {
            console.error('保存记录失败:', error);
            alert('保存记录失败，请稍后重试');
        }
    }

    async loadRecords() {
        try {
            const response = await fetch('/api/records');
            const records = await response.json();
            
            this.recordsBody.innerHTML = records.map((record, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${record.player_name}</td>
                    <td>${record.final_ph.toFixed(2)}</td>
                    <td>${record.volume_used.toFixed(2)}</td>
                    <td>${record.error_percent.toFixed(2)}</td>
                    <td><strong>${record.score}</strong></td>
                    <td>${record.game_mode === 'challenge' ? '🎯挑战' : '📝练习'}</td>
                    <td>${new Date(record.created_at).toLocaleString('zh-CN')}</td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('加载记录失败:', error);
        }
    }

    reset() {
        clearInterval(this.titrationInterval);
        this.volumeUsed = 0;
        this.currentSpeed = 2;
        this.isRunning = true;
        
        this.initGameMode();
        this.updateDisplay();
        this.startTitration();

        this.speedBtns.forEach(b => b.classList.remove('active'));
        this.speedBtns[2].classList.add('active');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new TitrationSimulator();
});
