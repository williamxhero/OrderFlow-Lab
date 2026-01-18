// 成交明细组件
class TradesRenderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.maxItems = 50;
        this.trades = [];
    }

    // 聚合相近时间的成交（合并为一个明细条目）
    aggregateTrades(newTrades) {
        for (const trade of newTrades) {
            // 检查是否可以合并到最后一条
            if (this.trades.length > 0) {
                const last = this.trades[this.trades.length - 1];
                if (last.price === trade.price &&
                    last.direction === trade.aggressor &&
                    trade.time - last.time < 500) {
                    // 合并
                    last.qty += trade.qty;
                    last.amount += trade.amount;
                    last.count++;
                    last.time = trade.time;
                    continue;
                }
            }

            // 新增条目
            this.trades.push({
                time: trade.time,
                price: trade.price,
                qty: trade.qty,
                amount: trade.amount,
                direction: trade.aggressor,
                count: 1
            });
        }

        // 限制条目数
        if (this.trades.length > this.maxItems) {
            this.trades = this.trades.slice(-this.maxItems);
        }
    }

    render(newTrades = []) {
        if (newTrades.length > 0) {
            this.aggregateTrades(newTrades);
        }

        let html = '';

        // 正序显示（最新在底部）
        for (const trade of this.trades) {
            const timeStr = this.formatTime(trade.time);
            const dirClass = trade.direction === 'BUY' ? 'buy' : 'sell';
            const amountStr = this.formatAmount(trade.amount);

            html += `
                <div class="trade-row ${dirClass}">
                    <span>${timeStr}</span>
                    <span>${trade.price.toFixed(2)}</span>
                    <span>${trade.qty}</span>
                    <span>${amountStr}</span>
                    <span>${trade.count}</span>
                </div>
            `;
        }

        this.container.innerHTML = html;
        this.container.scrollTop = this.container.scrollHeight;  // 滚动到底部显示最新记录
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const h = date.getHours().toString().padStart(2, '0');
        const m = date.getMinutes().toString().padStart(2, '0');
        const s = date.getSeconds().toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    }

    formatAmount(amount) {
        if (amount >= 10000) {
            return (amount / 10000).toFixed(1) + '万';
        }
        return amount.toFixed(0);
    }

    clear() {
        this.trades = [];
        this.container.innerHTML = '';
    }
}

window.TradesRenderer = TradesRenderer;
