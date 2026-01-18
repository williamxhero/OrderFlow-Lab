// K线渲染组件
class KLineRenderer {
    constructor(klineCanvasId, volumeCanvasId) {
        this.klineCanvas = document.getElementById(klineCanvasId);
        this.volumeCanvas = document.getElementById(volumeCanvasId);
        this.klineCtx = this.klineCanvas.getContext('2d');
        this.volumeCtx = this.volumeCanvas.getContext('2d');

        // 默认红涨绿跌
        this.redUp = true;
        this.updateColors();

        this.basePrice = 10;
        this.priceRange = 0.3;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    updateColors() {
        this.colors = {
            up: this.redUp ? '#ef5350' : '#26a69a',
            down: this.redUp ? '#26a69a' : '#ef5350',
            bg: '#161b22',
            grid: '#21262d',
            text: '#8b949e'
        };
    }

    setColorMode(redUp) {
        this.redUp = redUp;
        this.updateColors();
    }

    resize() {
        const klineRect = this.klineCanvas.parentElement.getBoundingClientRect();
        this.klineCanvas.width = klineRect.width - 32;
        this.klineCanvas.height = Math.max(200, klineRect.height - 150);

        this.volumeCanvas.width = klineRect.width - 32;
        this.volumeCanvas.height = 80;
    }

    setBasePrice(price) {
        this.basePrice = price;
    }

    render(ohlc) {
        this.renderKLine(ohlc);
        this.renderVolume(ohlc.volume);
    }

    renderKLine(ohlc) {
        const ctx = this.klineCtx;
        const w = this.klineCanvas.width;
        const h = this.klineCanvas.height;

        ctx.fillStyle = this.colors.bg;
        ctx.fillRect(0, 0, w, h);

        // 计算价格范围
        const minPrice = this.basePrice * (1 - this.priceRange);
        const maxPrice = this.basePrice * (1 + this.priceRange);
        const priceToY = (p) => h - ((p - minPrice) / (maxPrice - minPrice)) * h;

        // 绘制网格和刻度
        ctx.strokeStyle = this.colors.grid;
        ctx.lineWidth = 1;
        ctx.font = '11px Consolas';
        ctx.fillStyle = this.colors.text;

        const priceStep = this.basePrice * 0.1;
        for (let p = minPrice; p <= maxPrice; p += priceStep) {
            const y = priceToY(p);
            ctx.beginPath();
            ctx.moveTo(50, y);
            ctx.lineTo(w, y);
            ctx.stroke();
            ctx.fillText(p.toFixed(2), 5, y + 4);
        }

        // 绘制基准价格线
        ctx.strokeStyle = '#58a6ff44';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(50, priceToY(this.basePrice));
        ctx.lineTo(w, priceToY(this.basePrice));
        ctx.stroke();
        ctx.setLineDash([]);

        if (!ohlc.open) return;

        // 绘制K线
        const isUp = ohlc.close >= ohlc.open;
        const color = isUp ? this.colors.up : this.colors.down;

        const centerX = w / 2 + 25;
        const candleWidth = 60;
        const wickWidth = 2;

        const openY = priceToY(ohlc.open);
        const closeY = priceToY(ohlc.close);
        const highY = priceToY(ohlc.high);
        const lowY = priceToY(ohlc.low);

        // K线实体
        const bodyTop = Math.min(openY, closeY);
        const bodyBottom = Math.max(openY, closeY);
        const bodyHeight = Math.max(bodyBottom - bodyTop, 1);

        // 上影线（从最高点到实体顶部）
        ctx.fillStyle = color;
        ctx.fillRect(centerX - wickWidth / 2, highY, wickWidth, bodyTop - highY);

        // 下影线（从实体底部到最低点）
        ctx.fillRect(centerX - wickWidth / 2, bodyBottom, wickWidth, lowY - bodyBottom);

        if (isUp) {
            // 涨：空心
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.strokeRect(centerX - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
        } else {
            // 跌：实体
            ctx.fillRect(centerX - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
        }

        // 当前价格标签
        ctx.fillStyle = color;
        ctx.fillRect(w - 70, closeY - 10, 65, 20);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Consolas';
        ctx.fillText(ohlc.close.toFixed(2), w - 65, closeY + 4);
    }

    renderVolume(volume) {
        const ctx = this.volumeCtx;
        const w = this.volumeCanvas.width;
        const h = this.volumeCanvas.height;

        ctx.fillStyle = this.colors.bg;
        ctx.fillRect(0, 0, w, h);

        if (!volume) return;

        // 估算最大成交量用于缩放
        const maxVolume = Math.max(volume * 1.5, 100);
        const barHeight = (volume / maxVolume) * (h - 20);

        const centerX = w / 2 + 25;
        const barWidth = 60;

        ctx.fillStyle = '#58a6ff88';
        ctx.fillRect(centerX - barWidth / 2, h - barHeight - 10, barWidth, barHeight);

        // 成交量标签
        ctx.fillStyle = this.colors.text;
        ctx.font = '11px Consolas';
        ctx.fillText(`${volume}手`, centerX - 20, h - barHeight - 15);
    }
}

window.KLineRenderer = KLineRenderer;
