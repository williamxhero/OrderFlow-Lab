// 盘口展示组件
class OrderBookRenderer {
    constructor(askContainerId, bidContainerId) {
        this.askContainer = document.getElementById(askContainerId);
        this.bidContainer = document.getElementById(bidContainerId);
        this.levels = 5;
        this.maxQty = 100;
    }

    setLevels(n) {
        this.levels = n;
    }

    render(orderBookData) {
        const { askLevels, bidLevels } = orderBookData;

        // 计算最大数量用于深度条
        let maxQty = 1;
        for (const level of [...askLevels, ...bidLevels]) {
            if (level.qty > maxQty) maxQty = level.qty;
        }
        this.maxQty = maxQty;

        this.renderAsks(askLevels);
        this.renderBids(bidLevels);
    }

    renderAsks(levels) {
        let html = '';

        // 从高到低显示
        const displayLevels = levels.slice(0, this.levels).reverse();

        for (let i = 0; i < this.levels; i++) {
            const levelNum = this.levels - i;
            const level = displayLevels[i];

            if (level) {
                const depthPercent = (level.qty / this.maxQty) * 100;
                html += `
                    <div class="level-row ask" style="--level-bg: linear-gradient(to left, rgba(239,83,80,0.2) ${depthPercent}%, transparent ${depthPercent}%)">
                        <span class="level-name">卖${levelNum}</span>
                        <span>${level.price.toFixed(2)}</span>
                        <span>${level.qty}</span>
                    </div>
                `;
            } else {
                html += `
                    <div class="level-row ask">
                        <span class="level-name">卖${levelNum}</span>
                        <span>--</span>
                        <span>--</span>
                    </div>
                `;
            }
        }

        this.askContainer.innerHTML = html;
    }

    renderBids(levels) {
        let html = '';

        for (let i = 0; i < this.levels; i++) {
            const levelNum = i + 1;
            const level = levels[i];

            if (level) {
                const depthPercent = (level.qty / this.maxQty) * 100;
                html += `
                    <div class="level-row bid" style="--level-bg: linear-gradient(to left, rgba(38,166,154,0.2) ${depthPercent}%, transparent ${depthPercent}%)">
                        <span class="level-name">买${levelNum}</span>
                        <span>${level.price.toFixed(2)}</span>
                        <span>${level.qty}</span>
                    </div>
                `;
            } else {
                html += `
                    <div class="level-row bid">
                        <span class="level-name">买${levelNum}</span>
                        <span>--</span>
                        <span>--</span>
                    </div>
                `;
            }
        }

        this.bidContainer.innerHTML = html;
    }
}

window.OrderBookRenderer = OrderBookRenderer;
