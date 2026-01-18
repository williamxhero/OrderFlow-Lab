# A股交易模拟器

这是一个基于 Web 的A股盘口交易模拟器。它模拟了真实的Order Book（订单簿）撮合机制、K线绘制以及订单流生成逻辑。可以通过调整四种不同类型的挂单策略参数，来观察股价的变动和盘口形态的演变。

## 功能特性

*   **实时K线图**：支持红涨绿跌/绿涨红跌切换，动态显示最高/最低价。
*   **Level-2 盘口**：实时显示买一到买五、卖一到卖五的挂单情况（支持扩展到10档）。
*   **撮合引擎**：内置完整的订单撮合引擎，支持限价单（Limit Order）和市价单成交。
*   **涨跌停限制**：模拟A股 ±10% 的涨跌幅限制，超过限制的订单将被拒绝。
*   **可视化参数调整**：可以实时调整买卖双方的激进程度、挂单速度和撤单率。

---

## 订单流参数详解

模拟器核心逻辑由四种类型的订单生成器驱动。理解这些参数可以帮助你模拟出不同的市场情绪（如主力吸筹、洗盘、砸盘或散户交易）。

### 1. 对手价买单（主动买 / Active Buy）
这类订单代表市场上**急于买入**的资金（通常是多头主力或追涨散户）。即使盘口价格较高，他们也会主动去吃掉卖单。

*   **激进度 (Aggression)**:
    *   **1档**: 只吃卖一价（Best Ask）。如果不成交则挂在买一等待。
    *   **2-10档 (扫货)**: 会向上“扫货”，一次性吃掉卖一、卖二甚至更高档位的订单。值越大，向上攻击的意愿越强，越容易拉升股价。
*   **速度 (Rate)**: 每秒生成的订单批次数量。数值越高，买入频率越快。
*   **波动 (Variance)**: 速度的随机波动范围（%）。模拟市场的不均匀性。
*   **撤单率 (Cancel Rate)**: 对于未成交的主动单，每秒撤单的频率。
*   **撤单波动**: 撤单率的随机波动范围。

### 2. 对手价卖单（主动卖 / Active Sell）
这类订单代表市场上**急于卖出**的资金（通常是空头主力砸盘或恐慌出逃）。他们会主动去砸买单。

*   **激进度 (Aggression)**:
    *   **1档**: 只砸买一价（Best Bid）。
    *   **2-10档 (砸盘)**: 会向下“砸盘”，一次性且穿透买一、买二等支撑位。值越大，砸盘力度越猛，越容易导致股价跳水。
*   **速度 (Rate)**: 每秒生成的抛单频率。
*   **波动/撤单等**: 同上。

### 3. 高位挂卖单（被动卖 / Passive Sell）
这类订单代表**压盘资金**或正常的**卖出挂单**（Limit Sell）。它们**不会主动成交**，而是挂在卖一价上方的不同档位，形成“卖压”，阻碍股价上涨。

*   **机制**: 基于当前**最新成交价 (Last Price)** 向上分布。
    *   生成的订单价格 = `Last Price + (Level + 1) * Tick`。
    *   这意味着它们总是挂在最新价的上方至少 1 个 tick（1分钱）的位置，**不会与最新价重叠**，从而避免自成交。
*   **速度 (Rate)**: 每秒生成挂单的数量。速度越快，上方的卖盘（压单）越厚。
*   **撤单率 (Cancel Rate)**: 决定挂单保留的时间。如果撤单率低，卖盘会越堆越厚；如果撤单率高，卖盘会显得很薄，容易被吃掉。

### 4. 低位挂买单（被动买 / Passive Buy）
这类订单代表**托盘资金**或正常的**买入挂单**（Limit Buy）。它们挂在买一价下方的不同档位，形成“支撑”，减缓股价下跌。

*   **机制**: 基于当前**最新成交价 (Last Price)** 向下分布。
    *   生成的订单价格 = `Last Price - (Level + 1) * Tick`。
    *   这意味着它们总是挂在最新价的下方至少 1 个 tick 的位置，**不会与最新价重叠**。
*   **速度 (Rate)**: 每秒生成挂单的数量。速度越快，下方的买盘（托单）越厚。
*   **撤单率**: 同上。撤单率低意味着支撑强劲。

---

## 运行设置

*   **时长**: 设置自动停止模拟的时间。
*   **起始价**: 设置股票昨日收盘价（基准价）。
*   **初始量**: 模拟开始时，在初始盘口每一档位预埋的单量（手）。
*   **市值**: 用于计算换手率。

## 使用技巧

*   **模拟慢牛/吸筹**: 设置**主动买**速度适中，激进度1；设置**被动买**速度高（强支撑），撤单率低；**被动卖**撤单率高（卖压不重）。
*   **模拟崩盘**: 设置**主动卖**激进度拉满（扫货/砸盘），速度调高；同时大幅降低**被动买**的速度或提高撤单率（撤掉支撑）。
*   **模拟横盘震荡**: 将**主动买**和**主动卖**参数设为一致，并将**被动买**和**被动卖**设为较厚的状态（高速度、低撤单），锁住价格波动空间。

---

# A-Share Trading Simulator

This is a web-based **A-Share Trading Simulator** designed to replicate the microstructure of the Chinese stock market. It simulates the real mechanism of Order Book matching, K-line rendering, and order flow generation. Users can adjust parameters for four different types of order strategies to observe price movements and the evolution of the order book.

## Key Features

*   **Real-time K-Line Chart**: Supports toggling between "Red Up/Green Down" (Chinese style) and "Green Up/Red Down" (International style), dynamically showing High/Low prices.
*   **Level-2 Order Book**: Displays Bid 1-5 and Ask 1-5 in real-time (extensible to 10 levels).
*   **Matching Engine**: Built-in full order matching engine supporting Limit Orders and Market Orders.
*   **Price Limits**: Simulates the A-Share ±10% price limit rule; orders exceeding these limits will be rejected.
*   **Visual Parameter Tuning**: Allows real-time adjustment of aggression, order rate, and cancellation rate for both buyers and sellers.

---

## Order Flow Parameters

The simulator's core logic is driven by four types of order generators. Understanding these parameters helps you simulate different market sentiments (e.g., accumulation, wash trading, dumping, or retail trading).

### 1. Active Buy (Opponent Price Buy)
These orders represent capital that is **eager to buy** (usually bulls or chasing retail investors). They actively consume sell orders even if the price is higher.

*   **Aggression**:
    *   **Level 1**: Only takes the Best Ask price. If not filled, it rests at the Best Bid.
    *   **Level 2-10 (Sweep)**: Sweeps upward, consuming Ask 1, Ask 2, and even higher levels in one go. Higher values indicate stronger buying pressure and can easily push the price up.
*   **Rate**: The number of order batches generated per second. Higher values mean higher buying frequency.
*   **Variance**: The random fluctuation range (%) of the rate, simulating market unevenness.
*   **Cancel Rate**: The frequency of cancelling unfilled active orders per second.
*   **Cancel Variance**: The fluctuation range of the cancel rate.

### 2. Active Sell (Opponent Price Sell)
These orders represent capital that is **eager to sell** (usually bears dumping or panic selling). They actively hit buy orders.

*   **Aggression**:
    *   **Level 1**: Only hits the Best Bid price.
    *   **Level 2-10 (Dump)**: Dumps downward, penetrating Bid 1, Bid 2, and support levels in one go. Higher values indicate stronger selling pressure and can easily cause price dives.
*   **Rate**: The frequency of generated sell orders per second.
*   **Variance/Cancel Rate**: Same as above.

### 3. Passive Sell (High Limit Sell)
These orders represent **suppressing capital** or normal **Limit Sell** orders. They **do not initiate trades** but hang at different levels above the Best Ask, forming "Sell Pressure" that hinders price increases.

*   **Mechanism**: Distributed upwards based on the current **Last Price**.
    *   Generated Price = `Last Price + (Level + 1) * Tick`.
    *   This means they are always placed at least 1 tick above the Last Price, **never overlapping with it**, thus avoiding self-trade.
*   **Rate**: Number of orders generated per second. Faster rates mean a thicker sell wall (resistance).
*   **Cancel Rate**: Determines how long orders stay. Low cancel rates build up the wall; high cancel rates make it thin and easy to consume.

### 4. Passive Buy (Low Limit Buy)
These orders represent **supporting capital** or normal **Limit Buy** orders. They hang at different levels below the Best Bid, forming "Support" that slows down price drops.

*   **Mechanism**: Distributed downwards based on the current **Last Price**.
    *   Generated Price = `Last Price - (Level + 1) * Tick`.
    *   This means they are always placed at least 1 tick below the Last Price, **never overlapping with it**.
*   **Rate**: Number of orders generated per second. Faster rates mean stronger support.
*   **Cancel Rate**: Same as above. Low cancel rates mean solid support.

---

## Run Settings

*   **Duration**: Set the time for the simulation to stop automatically.
*   **Start Price**: Set the stock's previous closing price (Base Price).
*   **Initial Depth**: The volume (lots) pre-filled at each level of the initial order book when simulation starts.
*   **Market Cap**: Used to calculate the turnover rate.

## Usage Tips

*   **Simulate Slow Bull / Accumulation**: Set **Active Buy** rate to moderate, aggression to 1; set **Passive Buy** rate high (strong support) with low cancel rate; set **Passive Sell** cancel rate high (light resistance).
*   **Simulate Crash**: Set **Active Sell** aggression to max (dumping), rate high; simultaneously drastically reduce **Passive Buy** rate or increase cancel rate (remove support).
*   **Simulate Sideways / Consolidation**: Set parameters for **Active Buy** and **Active Sell** to be identical, and set **Passive Buy** and **Passive Sell** to be thick (high rate, low cancel), locking the price range.
