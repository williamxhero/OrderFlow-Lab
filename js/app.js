// 主应用控制器
class StockSimulatorApp {
    constructor() {
        this.engine = new MatchingEngine();
        this.orderFlow = new OrderFlowGenerator(this.engine);
        this.klineRenderer = new KLineRenderer('klineCanvas', 'volumeCanvas');
        this.orderbookRenderer = new OrderBookRenderer('askLevels', 'bidLevels');
        this.tradesRenderer = new TradesRenderer('tradesList');
        this.controls = new ControlsManager();

        this.state = 'idle';
        this.startTime = null;
        this.elapsedTime = 0;
        this.lastTickTime = null;
        this.animationId = null;
        this.pendingTrades = [];

        this.setupCallbacks();
    }

    setupCallbacks() {
        this.controls.callbacks.onStart = () => this.start();
        this.controls.callbacks.onPause = () => this.togglePause();
        this.controls.callbacks.onStop = () => this.stop();
        this.controls.callbacks.onManualOrder = (side, price, qty) => this.manualOrder(side, price, qty);
        this.controls.callbacks.onLevelToggle = (n) => this.orderbookRenderer.setLevels(n);
        this.controls.callbacks.onColorModeToggle = (redUp) => this.klineRenderer.setColorMode(redUp);
    }

    start() {
        const settings = this.controls.getSettings();
        this.engine.reset(settings.startPrice);
        this.klineRenderer.setBasePrice(settings.startPrice);
        this.orderFlow.setBasePrice(settings.startPrice);
        this.orderFlow.resetStats();
        this.tradesRenderer.clear();

        this.initOrderBook(settings.startPrice, settings.initialDepth);

        this.startTime = Date.now();
        this.lastTickTime = this.startTime;
        this.state = 'running';
        this.elapsedTime = 0;
        this.controls.setButtonState('running');

        this.tick();
    }

    initOrderBook(basePrice, qtyPerLevel) {
        // 初始买卖盘，每档固定手数
        for (let i = 1; i <= 10; i++) {
            const askPrice = basePrice + i * 0.01;
            const bidPrice = basePrice - i * 0.01;
            this.engine.submitLimitOrder('SELL', askPrice, qtyPerLevel, 'passiveSell');
            this.engine.submitLimitOrder('BUY', bidPrice, qtyPerLevel, 'passiveBuy');
        }
    }

    togglePause() {
        if (this.state === 'running') {
            this.state = 'paused';
            this.controls.setButtonState('paused');
            if (this.animationId) cancelAnimationFrame(this.animationId);
        } else if (this.state === 'paused') {
            this.state = 'running';
            this.lastTickTime = Date.now();
            this.controls.setButtonState('running');
            this.tick();
        }
    }

    stop() {
        this.state = 'idle';
        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.controls.setButtonState('idle');
    }

    manualOrder(side, price, qty) {
        if (this.state !== 'running') return;
        const result = this.engine.submitLimitOrder(side, price, qty);

        if (result.status === 'REJECTED') {
            alert(`下单失败: 价格超出涨跌停限制\n涨停价: ${this.engine.limitUpPrice}\n跌停价: ${this.engine.limitDownPrice}`);
            return;
        }

        if (result.trades.length > 0) {
            this.pendingTrades.push(...result.trades);
        }
    }

    tick() {
        if (this.state !== 'running') return;

        const now = Date.now();
        const deltaTime = (now - this.lastTickTime) / 1000;
        this.lastTickTime = now;
        this.elapsedTime = Math.floor((now - this.startTime) / 1000);

        // 更新参数
        const params = this.controls.getParams();
        for (const type in params) {
            this.orderFlow.updateParams(type, params[type]);
        }

        // 生成订单
        const tradesBefore = this.engine.trades.length;
        this.orderFlow.tick(deltaTime);
        const newTrades = this.engine.trades.slice(tradesBefore);
        this.pendingTrades.push(...newTrades);

        // 更新UI
        this.updateUI();

        // 检查时间限制
        const settings = this.controls.getSettings();
        if (settings.duration > 0 && this.elapsedTime >= settings.duration) {
            this.stop();
            return;
        }

        this.animationId = requestAnimationFrame(() => this.tick());
    }

    updateUI() {
        const settings = this.controls.getSettings();

        // K线
        this.klineRenderer.render(this.engine.getOHLC());

        // 盘口
        const levels = this.orderbookRenderer.levels;
        this.orderbookRenderer.render(this.engine.getOrderBookLevels(levels));

        // 成交明细
        if (this.pendingTrades.length > 0) {
            this.tradesRenderer.render(this.pendingTrades);
            this.pendingTrades = [];
        }

        // 统计
        this.controls.updateStats(this.engine, settings.marketCap);
        this.controls.updateTimer(this.elapsedTime);

        // 订单统计
        this.updateOrderStats();
    }

    updateOrderStats() {
        const stats = this.orderFlow.getStats();
        const update = (prefix, data) => {
            document.getElementById(prefix + 'Ordered').textContent = data.ordered;
            document.getElementById(prefix + 'Filled').textContent = data.filled;
            document.getElementById(prefix + 'Canceled').textContent = data.canceled;
        };
        update('activeBuy', stats.activeBuy);
        update('activeSell', stats.activeSell);
        update('passiveBuy', stats.passiveBuy);
        update('passiveSell', stats.passiveSell);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new StockSimulatorApp();
});
