// 订单流生成器
class OrderFlowGenerator {
    constructor(engine) {
        this.engine = engine;
        this.params = {
            activeBuy: { rate: 3, rateVariance: 30, cancelRate: 1, cancelVariance: 30, aggression: 1 },
            activeSell: { rate: 3, rateVariance: 30, cancelRate: 1, cancelVariance: 30, aggression: 1 },
            passiveBuy: { rate: 5, rateVariance: 20, cancelRate: 2, cancelVariance: 20 },
            passiveSell: { rate: 5, rateVariance: 20, cancelRate: 2, cancelVariance: 20 }
        };
        this.tickSize = 0.01;
        this.limitUpRatio = 0.10;
        this.limitDownRatio = 0.10;

        this.stats = {
            activeBuy: { ordered: 0, filled: 0, canceled: 0 },
            activeSell: { ordered: 0, filled: 0, canceled: 0 },
            passiveBuy: { ordered: 0, filled: 0, canceled: 0 },
            passiveSell: { ordered: 0, filled: 0, canceled: 0 }
        };

        this.lastProcessedTradeIndex = 0;
    }

    resetStats() {
        for (const key in this.stats) {
            this.stats[key] = { ordered: 0, filled: 0, canceled: 0 };
        }
        this.lastProcessedTradeIndex = 0;
    }

    updateParams(type, params) {
        if (this.params[type]) {
            Object.assign(this.params[type], params);
        }
    }

    setBasePrice(price) {
        this.basePrice = price;
    }

    getLimitUpPrice() {
        return parseFloat((this.basePrice * (1 + this.limitUpRatio)).toFixed(2));
    }

    getLimitDownPrice() {
        return parseFloat((this.basePrice * (1 - this.limitDownRatio)).toFixed(2));
    }

    applyVariance(baseValue, variancePercent) {
        if (variancePercent === 0) return baseValue;
        const variance = baseValue * (variancePercent / 100);
        return Math.max(0, baseValue + (Math.random() - 0.5) * 2 * variance);
    }

    randomQty() {
        const weights = [40, 25, 15, 10, 5, 2, 1, 1, 0.5, 0.5];
        const total = weights.reduce((a, b) => a + b, 0);
        let rand = Math.random() * total;
        for (let i = 0; i < weights.length; i++) {
            rand -= weights[i];
            if (rand <= 0) return i + 1;
        }
        return 1;
    }

    randomLevel() {
        return Math.floor(Math.random() * 10);
    }

    // 处理新成交，更新被动方统计
    processNewTrades() {
        const trades = this.engine.trades;
        for (let i = this.lastProcessedTradeIndex; i < trades.length; i++) {
            const trade = trades[i];
            // 查找maker订单的source
            const makerOrder = this.findOrderByIdInBooks(trade.makerOrderId);
            if (makerOrder && makerOrder.source) {
                this.stats[makerOrder.source].filled += trade.qty;
            }
        }
        this.lastProcessedTradeIndex = trades.length;
    }

    findOrderByIdInBooks(orderId) {
        for (const order of [...this.engine.bids, ...this.engine.asks]) {
            if (order.id === orderId) return order;
        }
        // 可能已从订单簿移除，检查成交记录
        for (const trade of this.engine.trades) {
            if (trade.makerOrderId === orderId && trade.makerSource) {
                return { source: trade.makerSource };
            }
        }
        return null;
    }

    generateActiveBuy(deltaTime) {
        const p = this.params.activeBuy;
        const effectiveRate = this.applyVariance(p.rate, p.rateVariance);
        const orderCount = Math.floor(effectiveRate * deltaTime + (Math.random() < (effectiveRate * deltaTime % 1) ? 1 : 0));

        const bestAsk = this.engine.getBestAsk();
        if (!bestAsk) return;

        const limitUpPrice = this.getLimitUpPrice();
        const sweepRatio = (p.aggression - 1) / 9;

        for (let i = 0; i < orderCount; i++) {
            const qty = this.randomQty();
            const price = Math.random() < sweepRatio ? limitUpPrice : bestAsk;
            const result = this.engine.submitLimitOrder('BUY', price, qty, 'activeBuy');
            this.stats.activeBuy.ordered += qty;
            for (const trade of result.trades) {
                this.stats.activeBuy.filled += trade.qty;
            }
        }

        // 撤单: cancelRate 为每秒撤单次数
        const effectiveCancelRate = this.applyVariance(p.cancelRate, p.cancelVariance);
        const cancelCount = Math.floor(effectiveCancelRate * deltaTime + (Math.random() < (effectiveCancelRate * deltaTime % 1) ? 1 : 0));
        for (let i = 0; i < cancelCount; i++) {
            if (this.cancelRandomOrderBySource('BUY', 'activeBuy')) {
                this.stats.activeBuy.canceled += 1;
            }
        }
    }

    generateActiveSell(deltaTime) {
        const p = this.params.activeSell;
        const effectiveRate = this.applyVariance(p.rate, p.rateVariance);
        const orderCount = Math.floor(effectiveRate * deltaTime + (Math.random() < (effectiveRate * deltaTime % 1) ? 1 : 0));

        const bestBid = this.engine.getBestBid();
        if (!bestBid) return;

        const limitDownPrice = this.getLimitDownPrice();
        const sweepRatio = (p.aggression - 1) / 9;

        for (let i = 0; i < orderCount; i++) {
            const qty = this.randomQty();
            const price = Math.random() < sweepRatio ? limitDownPrice : bestBid;
            const result = this.engine.submitLimitOrder('SELL', price, qty, 'activeSell');
            this.stats.activeSell.ordered += qty;
            for (const trade of result.trades) {
                this.stats.activeSell.filled += trade.qty;
            }
        }

        const effectiveCancelRate = this.applyVariance(p.cancelRate, p.cancelVariance);
        const cancelCount = Math.floor(effectiveCancelRate * deltaTime + (Math.random() < (effectiveCancelRate * deltaTime % 1) ? 1 : 0));
        for (let i = 0; i < cancelCount; i++) {
            if (this.cancelRandomOrderBySource('SELL', 'activeSell')) {
                this.stats.activeSell.canceled += 1;
            }
        }
    }

    generatePassiveBuy(deltaTime) {
        const p = this.params.passiveBuy;
        const effectiveRate = this.applyVariance(p.rate, p.rateVariance);
        const orderCount = Math.floor(effectiveRate * deltaTime + (Math.random() < (effectiveRate * deltaTime % 1) ? 1 : 0));

        const lastPrice = this.engine.lastPrice || 10;

        for (let i = 0; i < orderCount; i++) {
            const level = this.randomLevel();
            // 基于最新成交价向下分布，填补买单空档，偏离1个tick避免自成交
            const price = lastPrice - (level + 1) * this.tickSize;
            const qty = this.randomQty();
            const result = this.engine.submitLimitOrder('BUY', price, qty, 'passiveBuy');
            this.stats.passiveBuy.ordered += qty;
        }

        const effectiveCancelRate = this.applyVariance(p.cancelRate, p.cancelVariance);
        const cancelCount = Math.floor(effectiveCancelRate * deltaTime + (Math.random() < (effectiveCancelRate * deltaTime % 1) ? 1 : 0));
        for (let i = 0; i < cancelCount; i++) {
            if (this.cancelRandomOrderBySource('BUY', 'passiveBuy')) {
                this.stats.passiveBuy.canceled += 1;
            }
        }
    }

    generatePassiveSell(deltaTime) {
        const p = this.params.passiveSell;
        const effectiveRate = this.applyVariance(p.rate, p.rateVariance);
        const orderCount = Math.floor(effectiveRate * deltaTime + (Math.random() < (effectiveRate * deltaTime % 1) ? 1 : 0));

        const lastPrice = this.engine.lastPrice || 10;

        for (let i = 0; i < orderCount; i++) {
            const level = this.randomLevel();
            // 基于最新成交价向上分布，填补卖单空档，偏离1个tick避免自成交
            const price = lastPrice + (level + 1) * this.tickSize;
            const qty = this.randomQty();
            const result = this.engine.submitLimitOrder('SELL', price, qty, 'passiveSell');
            this.stats.passiveSell.ordered += qty;
        }

        const effectiveCancelRate = this.applyVariance(p.cancelRate, p.cancelVariance);
        const cancelCount = Math.floor(effectiveCancelRate * deltaTime + (Math.random() < (effectiveCancelRate * deltaTime % 1) ? 1 : 0));
        for (let i = 0; i < cancelCount; i++) {
            if (this.cancelRandomOrderBySource('SELL', 'passiveSell')) {
                this.stats.passiveSell.canceled += 1;
            }
        }
    }

    cancelRandomOrderBySource(side, source) {
        const book = side === 'BUY' ? this.engine.bids : this.engine.asks;
        const candidates = book.filter(o => o.source === source);
        if (candidates.length === 0) return false;

        const order = candidates[Math.floor(Math.random() * candidates.length)];
        return this.engine.cancelOrder(order.id);
    }

    tick(deltaTime) {
        this.generateActiveBuy(deltaTime);
        this.generateActiveSell(deltaTime);
        this.generatePassiveBuy(deltaTime);
        this.generatePassiveSell(deltaTime);
        this.processNewTrades();
    }

    getStats() {
        return this.stats;
    }
}

window.OrderFlowGenerator = OrderFlowGenerator;
