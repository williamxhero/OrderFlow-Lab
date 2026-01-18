// 撮合引擎 - 订单簿管理与撮合逻辑
class MatchingEngine {
    constructor() {
        this.bids = [];  // 买单队列 (价格降序)
        this.asks = [];  // 卖单队列 (价格升序)
        this.trades = [];
        this.orderIdCounter = 0;
        this.tradeIdCounter = 0;
        this.lastPrice = null;
        this.openPrice = null;
        this.highPrice = null;
        this.lowPrice = null;
        this.totalVolume = 0;
        this.outerVolume = 0;  // 外盘(主动买成交)
        this.innerVolume = 0;  // 内盘(主动卖成交)
    }

    reset(startPrice) {
        this.bids = [];
        this.asks = [];
        this.trades = [];
        this.orderIdCounter = 0;
        this.tradeIdCounter = 0;
        this.lastPrice = startPrice;
        this.openPrice = startPrice;
        this.highPrice = startPrice;
        this.lowPrice = startPrice;
        this.totalVolume = 0;
        this.outerVolume = 0;
        this.innerVolume = 0;

        // 计算涨跌停价格 (10%)
        this.limitUpPrice = parseFloat((startPrice * 1.10).toFixed(2));
        this.limitDownPrice = parseFloat((startPrice * 0.90).toFixed(2));
    }

    generateOrderId() {
        return `ORD${++this.orderIdCounter}`;
    }

    generateTradeId() {
        return `TRD${++this.tradeIdCounter}`;
    }

    // 提交限价单
    submitLimitOrder(side, price, qty, source = null) {
        const fixedPrice = parseFloat(price.toFixed(2));

        // 涨跌停检查
        if (fixedPrice > this.limitUpPrice || fixedPrice < this.limitDownPrice) {
            // 如果是自动单，静默失败；如果是手动单，这一步也会拦截
            // 这里我们返回一个空的 trades 数组和 rejected 状态
            return { order: null, trades: [], status: 'REJECTED', reason: 'Price out of limits' };
        }

        const order = {
            id: this.generateOrderId(),
            side: side,
            price: fixedPrice,
            qty: qty,
            remainingQty: qty,
            createTime: Date.now(),
            status: 'NEW',
            source: source  // 订单来源标签
        };

        const matchResult = this.matchOrder(order);

        if (order.remainingQty > 0) {
            this.addToBook(order);
        }

        return { order, trades: matchResult, status: 'ACCEPTED' };
    }

    // 提交市价单(主动吃单)
    submitMarketOrder(side, qty) {
        const order = {
            id: this.generateOrderId(),
            side: side,
            price: null,
            qty: qty,
            remainingQty: qty,
            createTime: Date.now(),
            status: 'NEW',
            isMarket: true
        };

        const matchResult = this.matchOrder(order);
        return { order, trades: matchResult };
    }

    // 撮合逻辑
    matchOrder(order) {
        const trades = [];
        const oppositeBook = order.side === 'BUY' ? this.asks : this.bids;

        while (order.remainingQty > 0 && oppositeBook.length > 0) {
            const bestOrder = oppositeBook[0];

            // 检查价格是否匹配
            if (!order.isMarket) {
                if (order.side === 'BUY' && order.price < bestOrder.price) break;
                if (order.side === 'SELL' && order.price > bestOrder.price) break;
            }

            const matchQty = Math.min(order.remainingQty, bestOrder.remainingQty);
            const matchPrice = bestOrder.price;

            // 生成成交记录
            const trade = {
                id: this.generateTradeId(),
                time: Date.now(),
                price: matchPrice,
                qty: matchQty,
                amount: matchQty * matchPrice * 100,
                aggressor: order.side,
                takerOrderId: order.id,
                makerOrderId: bestOrder.id,
                makerSource: bestOrder.source  // 保存maker来源用于统计
            };
            trades.push(trade);
            this.trades.push(trade);

            // 更新统计
            this.updateStats(trade);

            // 更新订单剩余量
            order.remainingQty -= matchQty;
            bestOrder.remainingQty -= matchQty;

            if (bestOrder.remainingQty === 0) {
                bestOrder.status = 'FILLED';
                oppositeBook.shift();
            }
        }

        if (order.remainingQty === 0) {
            order.status = 'FILLED';
        } else if (order.remainingQty < order.qty) {
            order.status = 'PARTIALLY_FILLED';
        }

        return trades;
    }

    updateStats(trade) {
        this.lastPrice = trade.price;
        this.totalVolume += trade.qty;

        if (this.openPrice === null) {
            this.openPrice = trade.price;
        }
        if (this.highPrice === null || trade.price > this.highPrice) {
            this.highPrice = trade.price;
        }
        if (this.lowPrice === null || trade.price < this.lowPrice) {
            this.lowPrice = trade.price;
        }

        // 外盘(主动买)/内盘(主动卖)
        if (trade.aggressor === 'BUY') {
            this.outerVolume += trade.qty;
        } else {
            this.innerVolume += trade.qty;
        }
    }

    // 添加到订单簿
    addToBook(order) {
        if (order.side === 'BUY') {
            this.bids.push(order);
            this.bids.sort((a, b) => b.price - a.price || a.createTime - b.createTime);
        } else {
            this.asks.push(order);
            this.asks.sort((a, b) => a.price - b.price || a.createTime - b.createTime);
        }
    }

    // 撤单
    cancelOrder(orderId) {
        for (let book of [this.bids, this.asks]) {
            const idx = book.findIndex(o => o.id === orderId);
            if (idx !== -1) {
                book[idx].status = 'CANCELED';
                book.splice(idx, 1);
                return true;
            }
        }
        return false;
    }

    // 随机撤单
    cancelRandomOrder(side) {
        const book = side === 'BUY' ? this.bids : this.asks;
        if (book.length === 0) return false;

        const idx = Math.floor(Math.random() * book.length);
        book[idx].status = 'CANCELED';
        book.splice(idx, 1);
        return true;
    }

    // 获取N档盘口
    getOrderBookLevels(n = 5) {
        const askLevels = [];
        const bidLevels = [];

        // 聚合卖单
        const askPriceMap = new Map();
        for (const order of this.asks) {
            const key = order.price;
            if (!askPriceMap.has(key)) {
                askPriceMap.set(key, { price: key, qty: 0, count: 0 });
            }
            const level = askPriceMap.get(key);
            level.qty += order.remainingQty;
            level.count++;
        }
        const sortedAsks = [...askPriceMap.values()].sort((a, b) => a.price - b.price);
        for (let i = 0; i < Math.min(n, sortedAsks.length); i++) {
            askLevels.push(sortedAsks[i]);
        }

        // 聚合买单
        const bidPriceMap = new Map();
        for (const order of this.bids) {
            const key = order.price;
            if (!bidPriceMap.has(key)) {
                bidPriceMap.set(key, { price: key, qty: 0, count: 0 });
            }
            const level = bidPriceMap.get(key);
            level.qty += order.remainingQty;
            level.count++;
        }
        const sortedBids = [...bidPriceMap.values()].sort((a, b) => b.price - a.price);
        for (let i = 0; i < Math.min(n, sortedBids.length); i++) {
            bidLevels.push(sortedBids[i]);
        }

        return { askLevels, bidLevels };
    }

    getBestBid() {
        return this.bids.length > 0 ? this.bids[0].price : null;
    }

    getBestAsk() {
        return this.asks.length > 0 ? this.asks[0].price : null;
    }

    getSpread() {
        const bid = this.getBestBid();
        const ask = this.getBestAsk();
        if (bid && ask) return ask - bid;
        return null;
    }

    getOHLC() {
        return {
            open: this.openPrice,
            high: this.highPrice,
            low: this.lowPrice,
            close: this.lastPrice,
            volume: this.totalVolume
        };
    }
}

window.MatchingEngine = MatchingEngine;
