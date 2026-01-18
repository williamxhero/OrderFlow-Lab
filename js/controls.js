// 参数控制面板
class ControlsManager {
    constructor() {
        this.callbacks = {};
        this.storageKey = 'stockSimulatorParams';
        this.loadSavedParams();
        this.bindEvents();
    }

    loadSavedParams() {
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                const params = JSON.parse(saved);
                const setVal = (id, val) => {
                    const el = document.getElementById(id);
                    if (el && val !== undefined) el.value = val;
                };

                // 主动买
                setVal('activeBuyRate', params.activeBuyRate);
                setVal('activeBuyRateVariance', params.activeBuyRateVariance);
                setVal('activeBuyCancelRate', params.activeBuyCancelRate);
                setVal('activeBuyCancelVariance', params.activeBuyCancelVariance);
                setVal('activeBuyAggression', params.activeBuyAggression);
                // 主动卖
                setVal('activeSellRate', params.activeSellRate);
                setVal('activeSellRateVariance', params.activeSellRateVariance);
                setVal('activeSellCancelRate', params.activeSellCancelRate);
                setVal('activeSellCancelVariance', params.activeSellCancelVariance);
                setVal('activeSellAggression', params.activeSellAggression);
                // 被动买
                setVal('passiveBuyRate', params.passiveBuyRate);
                setVal('passiveBuyRateVariance', params.passiveBuyRateVariance);
                setVal('passiveBuyCancelRate', params.passiveBuyCancelRate);
                setVal('passiveBuyCancelVariance', params.passiveBuyCancelVariance);
                // 被动卖
                setVal('passiveSellRate', params.passiveSellRate);
                setVal('passiveSellRateVariance', params.passiveSellRateVariance);
                setVal('passiveSellCancelRate', params.passiveSellCancelRate);
                setVal('passiveSellCancelVariance', params.passiveSellCancelVariance);
                // 设置
                setVal('duration', params.duration);
                setVal('marketCap', params.marketCap);
                setVal('startPrice', params.startPrice);
                setVal('manualPrice', params.manualPrice);
                setVal('manualQty', params.manualQty);
                setVal('initialDepth', params.initialDepth);

                if (params.toggle10Levels !== undefined) {
                    document.getElementById('toggle10Levels').checked = params.toggle10Levels;
                }
                if (params.toggleColorMode !== undefined) {
                    document.getElementById('toggleColorMode').checked = params.toggleColorMode;
                }

                // 更新滑杆显示值
                this.updateSliderDisplay('activeBuyAggression');
                this.updateSliderDisplay('activeSellAggression');
            }
        } catch (e) {
            console.warn('加载参数失败:', e);
        }
    }

    updateSliderDisplay(id) {
        const slider = document.getElementById(id);
        const display = document.getElementById(id + 'Val');
        if (slider && display) {
            display.textContent = slider.value;
        }
    }

    updateButtonColors(redUp) {
        const root = document.documentElement;
        const outerEl = document.getElementById('outerVolume');
        const innerEl = document.getElementById('innerVolume');

        if (redUp) {
            root.style.setProperty('--btn-buy-color', '#ef5350');
            root.style.setProperty('--btn-sell-color', '#26a69a');
            if (outerEl) outerEl.style.color = '#ef5350';
            if (innerEl) innerEl.style.color = '#26a69a';
        } else {
            root.style.setProperty('--btn-buy-color', '#26a69a');
            root.style.setProperty('--btn-sell-color', '#ef5350');
            if (outerEl) outerEl.style.color = '#26a69a';
            if (innerEl) innerEl.style.color = '#ef5350';
        }
    }

    saveParams() {
        try {
            const params = {
                activeBuyRate: document.getElementById('activeBuyRate').value,
                activeBuyRateVariance: document.getElementById('activeBuyRateVariance').value,
                activeBuyCancelRate: document.getElementById('activeBuyCancelRate').value,
                activeBuyCancelVariance: document.getElementById('activeBuyCancelVariance').value,
                activeBuyAggression: document.getElementById('activeBuyAggression').value,
                activeSellRate: document.getElementById('activeSellRate').value,
                activeSellRateVariance: document.getElementById('activeSellRateVariance').value,
                activeSellCancelRate: document.getElementById('activeSellCancelRate').value,
                activeSellCancelVariance: document.getElementById('activeSellCancelVariance').value,
                activeSellAggression: document.getElementById('activeSellAggression').value,
                passiveBuyRate: document.getElementById('passiveBuyRate').value,
                passiveBuyRateVariance: document.getElementById('passiveBuyRateVariance').value,
                passiveBuyCancelRate: document.getElementById('passiveBuyCancelRate').value,
                passiveBuyCancelVariance: document.getElementById('passiveBuyCancelVariance').value,
                passiveSellRate: document.getElementById('passiveSellRate').value,
                passiveSellRateVariance: document.getElementById('passiveSellRateVariance').value,
                passiveSellCancelRate: document.getElementById('passiveSellCancelRate').value,
                passiveSellCancelVariance: document.getElementById('passiveSellCancelVariance').value,
                duration: document.getElementById('duration').value,
                marketCap: document.getElementById('marketCap').value,
                startPrice: document.getElementById('startPrice').value,
                manualPrice: document.getElementById('manualPrice').value,
                manualQty: document.getElementById('manualQty').value,
                toggle10Levels: document.getElementById('toggle10Levels').checked,
                toggleColorMode: document.getElementById('toggleColorMode').checked,
                initialDepth: document.getElementById('initialDepth').value
            };
            localStorage.setItem(this.storageKey, JSON.stringify(params));
        } catch (e) {
            console.warn('保存参数失败:', e);
        }
    }

    bindEvents() {
        document.getElementById('btnStart').addEventListener('click', () => {
            if (this.callbacks.onStart) this.callbacks.onStart();
        });
        document.getElementById('btnPause').addEventListener('click', () => {
            if (this.callbacks.onPause) this.callbacks.onPause();
        });
        document.getElementById('btnStop').addEventListener('click', () => {
            if (this.callbacks.onStop) this.callbacks.onStop();
        });
        document.getElementById('manualBuy').addEventListener('click', () => {
            const price = parseFloat(document.getElementById('manualPrice').value);
            const qty = parseInt(document.getElementById('manualQty').value);
            if (this.callbacks.onManualOrder) this.callbacks.onManualOrder('BUY', price, qty);
        });
        document.getElementById('manualSell').addEventListener('click', () => {
            const price = parseFloat(document.getElementById('manualPrice').value);
            const qty = parseInt(document.getElementById('manualQty').value);
            if (this.callbacks.onManualOrder) this.callbacks.onManualOrder('SELL', price, qty);
        });
        document.getElementById('toggle10Levels').addEventListener('change', (e) => {
            if (this.callbacks.onLevelToggle) this.callbacks.onLevelToggle(e.target.checked ? 10 : 5);
            this.saveParams();
        });
        document.getElementById('toggleColorMode').addEventListener('change', (e) => {
            if (this.callbacks.onColorModeToggle) this.callbacks.onColorModeToggle(e.target.checked);
            this.updateButtonColors(e.target.checked);
            this.saveParams();
        });

        // 初始化按钮颜色
        this.updateButtonColors(document.getElementById('toggleColorMode').checked);

        // 滑杆事件
        ['activeBuyAggression', 'activeSellAggression'].forEach(id => {
            const slider = document.getElementById(id);
            if (slider) {
                slider.addEventListener('input', () => {
                    this.updateSliderDisplay(id);
                    this.saveParams();
                });
            }
        });

        document.querySelectorAll('input, select').forEach(input => {
            input.addEventListener('change', () => this.saveParams());
        });

        document.querySelectorAll('input[type="number"]').forEach(input => {
            input.addEventListener('wheel', (e) => {
                e.preventDefault();
                const step = parseFloat(input.step) || 1;
                const min = parseFloat(input.min) || -Infinity;
                const max = parseFloat(input.max) || Infinity;
                let value = parseFloat(input.value) || 0;
                value = e.deltaY < 0 ? Math.min(max, value + step) : Math.max(min, value - step);
                if (step < 1) {
                    input.value = value.toFixed(step.toString().split('.')[1]?.length || 2);
                } else {
                    input.value = Math.round(value);
                }
                input.dispatchEvent(new Event('change'));
            });
        });

        // 初始化滑杆显示
        this.updateSliderDisplay('activeBuyAggression');
        this.updateSliderDisplay('activeSellAggression');
    }

    getParams() {
        return {
            activeBuy: {
                rate: parseFloat(document.getElementById('activeBuyRate').value),
                rateVariance: parseFloat(document.getElementById('activeBuyRateVariance').value),
                cancelRate: parseFloat(document.getElementById('activeBuyCancelRate').value),
                cancelVariance: parseFloat(document.getElementById('activeBuyCancelVariance').value),
                aggression: parseInt(document.getElementById('activeBuyAggression').value)
            },
            activeSell: {
                rate: parseFloat(document.getElementById('activeSellRate').value),
                rateVariance: parseFloat(document.getElementById('activeSellRateVariance').value),
                cancelRate: parseFloat(document.getElementById('activeSellCancelRate').value),
                cancelVariance: parseFloat(document.getElementById('activeSellCancelVariance').value),
                aggression: parseInt(document.getElementById('activeSellAggression').value)
            },
            passiveBuy: {
                rate: parseFloat(document.getElementById('passiveBuyRate').value),
                rateVariance: parseFloat(document.getElementById('passiveBuyRateVariance').value),
                cancelRate: parseFloat(document.getElementById('passiveBuyCancelRate').value),
                cancelVariance: parseFloat(document.getElementById('passiveBuyCancelVariance').value)
            },
            passiveSell: {
                rate: parseFloat(document.getElementById('passiveSellRate').value),
                rateVariance: parseFloat(document.getElementById('passiveSellRateVariance').value),
                cancelRate: parseFloat(document.getElementById('passiveSellCancelRate').value),
                cancelVariance: parseFloat(document.getElementById('passiveSellCancelVariance').value)
            }
        };
    }

    getSettings() {
        return {
            duration: parseInt(document.getElementById('duration').value),
            marketCap: parseFloat(document.getElementById('marketCap').value),
            startPrice: parseFloat(document.getElementById('startPrice').value),
            initialDepth: parseInt(document.getElementById('initialDepth').value) || 10
        };
    }

    setButtonState(state) {
        const btnStart = document.getElementById('btnStart');
        const btnPause = document.getElementById('btnPause');
        const btnStop = document.getElementById('btnStop');
        if (state === 'idle') {
            btnStart.disabled = false; btnStart.textContent = '开始';
            btnPause.disabled = true; btnStop.disabled = true;
        } else if (state === 'running') {
            btnStart.disabled = true; btnPause.disabled = false;
            btnPause.textContent = '暂停'; btnStop.disabled = false;
        } else if (state === 'paused') {
            btnStart.disabled = true; btnPause.disabled = false;
            btnPause.textContent = '继续'; btnStop.disabled = false;
        }
    }

    updateTimer(elapsedSeconds) {
        const mins = Math.floor(elapsedSeconds / 60).toString().padStart(2, '0');
        const secs = (elapsedSeconds % 60).toString().padStart(2, '0');
        document.getElementById('elapsedTime').textContent = `${mins}:${secs}`;
    }

    updateStats(engine, marketCap) {
        const outerEl = document.getElementById('outerVolume');
        const innerEl = document.getElementById('innerVolume');
        const redUp = document.getElementById('toggleColorMode').checked;

        outerEl.textContent = engine.outerVolume;
        innerEl.textContent = engine.innerVolume;

        // 设置内外盘颜色
        if (redUp) {
            outerEl.style.color = '#ef5350'; // 外盘(买): 红
            innerEl.style.color = '#26a69a'; // 内盘(卖): 绿
        } else {
            outerEl.style.color = '#26a69a'; // 外盘(买): 绿
            innerEl.style.color = '#ef5350'; // 内盘(卖): 红
        }

        const floatShares = marketCap * 100000000 / engine.lastPrice;
        const turnover = (engine.totalVolume * 100 / floatShares * 100).toFixed(4);
        document.getElementById('turnoverRate').textContent = turnover + '%';

        if (engine.lastPrice) {
            const priceEl = document.getElementById('currentPrice');
            const startPrice = this.getSettings().startPrice;
            const isUp = engine.lastPrice >= startPrice;
            const redUp = document.getElementById('toggleColorMode').checked;

            priceEl.textContent = engine.lastPrice.toFixed(2);

            // 根据涨跌和颜色模式决定颜色
            if (engine.lastPrice === startPrice) {
                priceEl.style.color = '#e6edf3'; // 平盘白色
            } else if (redUp) {
                // 红涨绿跌
                priceEl.style.color = isUp ? '#ef5350' : '#26a69a';
            } else {
                // 绿涨红跌
                priceEl.style.color = isUp ? '#26a69a' : '#ef5350';
            }
        }
    }
}
window.ControlsManager = ControlsManager;
