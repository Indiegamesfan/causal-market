# Intraday Nasdaq Day Trading Strategies — Video Research Summary

**Purpose:** Structured reference for downstream agents summarizing three YouTube strategy analyses (WiseQuant / Algo Vibes) that test academic and community intraday trend/breakout strategies on US equity indices (primarily Nasdaq futures / `QQQ` / `TQQQ`).

**Common Thread:** All three strategies trade **intraday only (no overnight holds)**, rely on **directional momentum/breakouts**, perform best on the **Nasdaq**, and derive most of their profits from **rare high-trend days** while taking frequent small losses.

---

## Quick Comparison Matrix

| Strategy | Source Video | Underlying Paper / Origin | Instrument / Timeframe | Win Rate | Core Edge | Primary Failure Mode / Risk |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Noise Band Breakout** | [The Only Day Trading Strategy I Couldn't Break](https://www.youtube.com/watch?v=rnk-u1Wcn2A) | *"Beat the Market"* (2024; Zarattini, Aziz, Barbon / Univ. of St. Gallen) | Nasdaq futures (`MNQ`), 30-min checks from 10:00 AM NY | ~41% | Intraday expansion outside trailing 14-day time-of-day noise band | Fails on S&P 500, Dow, Russell 2000; ~1.5 yr drawdown; top 10 days drive most profit |
| **2. Viewer Multi-Filter Trend** | [A Viewer Built a Day Trading Strategy I Couldn't Break](https://www.youtube.com/watch?v=vP9YNnrftiA) | Viewer 32-page research doc (14 academic refs; 3,750 param combos) | Nasdaq futures / CFD, 5-min candles (9:40 AM–3:00 PM NY) | ~40% | Combines MA trend, 8-bar breakout, Efficiency Ratio > 0.4, and Noise Band | Fails on Russell 2000 (`-104R`), weak on S&P/Dow; 12-loss streaks; 304-day flat period; untested pre-2020 |
| **3. 5-Min Opening Range Breakout (ORB)** | [I Hate That I Couldn't Break This Day Trading Strategy](https://www.youtube.com/watch?v=hrsyFccgOOE) | *"Can Day Trading Really Be Profitable?"* (Zarattini & Aziz) | `QQQ` / `TQQQ`, first 5-min candle (9:30–9:35 AM NY) | ~24% (10R target) / ~11% (tight stop) | Direction of the opening 5-minute candle on `QQQ` (~80% of edge) | Tight-stop `TQQQ` variant (`+9,350%`) completely breaks under $0.02/share slippage & liquidity limits |

---

## 1. Noise Band Breakout Strategy

- **Video:** `https://www.youtube.com/watch?v=rnk-u1Wcn2A` (*"The Only Day Trading Strategy I Couldn't Break"*)
- **Source:** 2024 paper *"Beat the Market"* (co-authored by a finance professor at the University of St. Gallen; paper claimed `+1,985%` on S&P 500 from 2007–2024, ~20%/yr, Sharpe `1.33`).

### Rules
- **Noise Band Calculation:**
  - Look back over the last **14 days** to measure the average absolute move from the market open by each time of day (e.g., ~0.33% by 10:00 AM, ~0.6% by noon on Nasdaq).
  - Plot upper and lower bands around today's open.
  - **Overnight Gap Adjustment:** If there is an overnight gap, the band on the gap side starts from **yesterday's close** instead of today's open so an overnight gap alone does not trigger a trade.
- **Entry:** Check price **every 30 minutes starting at 10:00 AM NY time**.
  - Price above upper band → **Long**.
  - Price below lower band → **Short**.
- **Exit:**
  - Exit when price **moves back inside the noise band** OR **crosses session VWAP** (Volume-Weighted Average Price).
  - **End-of-Day:** Forced flat at market close (no overnight holds).

### Backtest & Stress-Test Results (2020 – Oct 2026 Futures Minute Data, 1 Contract + Commission + 1 Tick Slippage/Side)
- **S&P 500 (paper's original market):** Essentially dead (`+0.5 pts/trade`, t-stat ~`1`, negative in 2026).
- **Dow & Russell 2000:** Both lose money (Russell loss is statistically significant).
- **Nasdaq (`MNQ`, 1 Micro Contract):**
  - **1,564 trades**, average **`+6.8 pts/trade`** after costs (t-stat **`2.6`**).
  - Total PnL: **`+$19,354`** on 1 micro contract; **every year 2020–2026 positive** (`2020: +$977`, `2021: +$1,478`, `2022: +$4,010`, `2023: +$3,782`, `2024: +$3,267`, `2025: +$4,026`, `2026 thru Sep: +$1,813`).
  - Post-paper out-of-sample (since May 2024): **`+8.4 pts/trade`** across 549 trades.
- **Stress Tests Passed on Nasdaq:**
  - **No bull-market bias:** Near-zero daily correlation with Nasdaq direction; made **`+$8,536` on days the Nasdaq fell**.
  - **Coin-flip test (1,000 runs):** Randomizing long/short beat the real strategy only **4 out of 1,000** times; inverting all signals lost **`-7.4 pts/trade`**.
  - **Parameter sensitivity:** Lookbacks from **7 to 30 days** and check intervals of **30 or 60 minutes** all returned **`+6` to `+9 pts/trade`** (15-min checks dropped to `~+3 pts/trade` due to noise, still positive).
  - **4× Slippage (4 ticks/fill):** Still made **`+5.3 pts/trade`**.
  - **Independent rebuild:** Rebuilt from written rules only → `1,589` trades, **`+7.1 pts/trade`**, every year positive.

### Key Risks & Limitations
- **Extreme skew / tail dependency:** `41%` win rate (avg winner `+84 pts`, avg loser `-46 pts`). Lost `$37,000` on the quietest 80% of days and made `$56,000` on the biggest 20% of days.
- Removing the **10 best days** (~1,700 days total) cuts profit from `+$19,354` to `~$7,300`.
- In 2025, `$3,779` of the `$4,026` annual profit came from **April alone** (tariff crash/pause, including `+$3,018` on April 9).
- Experienced a **~1.5-year drawdown** (new equity high only reached in Sep 2026) and would have breached a typical `$2,000` prop-firm drawdown limit if started in 2025.

---

## 2. Viewer's Multi-Filter Intraday Trend Strategy

- **Video:** `https://www.youtube.com/watch?v=vP9YNnrftiA` (*"A Viewer Built a Day Trading Strategy I Couldn't Break"*)
- **Source:** Community submission (32-page PDF with 14 academic references, 3,750 parameter combinations tested, Deflated Sharpe Ratio, and overfitting checks). Builds directly on the 14-day Noise Band above.

### Rules (5-Minute Candles, Nasdaq)
**Long Entry (all 5 conditions must hold simultaneously; mirrored for Shorts):**
1. **Trend Filter:** Price is above a moving average, and that moving average is sloping upward.
2. **Breakout:** Price breaks above the highest high of the last **8 candles**.
3. **Efficiency Ratio (> 0.4):** Measures path cleanliness (`0` = choppy sideways walk, `1` = straight line). Only enters when directional efficiency exceeds `0.4`.
4. **Noise Band Breakout:** Price must be outside the trailing **14-day** time-of-day noise band (filtering out normal intraday noise).
5. **Time Window:** Entry occurs between **9:40 AM and 3:00 PM NY time**.

**Exits:**
- **Initial Stop-Loss:** `2 ×` average candle range from entry.
- **Trailing Stop:** Trails `3.5 ×` average candle range behind the highest point (for longs).
- **End-of-Day:** Forced flat at **3:55 PM NY time** (5 minutes before close; no overnight risk).

### Backtest & Stress-Test Results (2020 – Nov 2026 Exchange Futures Data)
- **Independent Data Replication:**
  - Viewer (broker CFD, 2020–2025): `940` trades, **`+154R`**, plus **`+33R`** out-of-sample in 2026.
  - Creator (exchange Nasdaq futures, 2020–2025): **`+156R`**.
  - Creator full period (2020–Nov 2026): `1,020` trades, **`+197R`**, Profit Factor **`1.4`**, every single year positive (`+41R` in 2026).
- **Coin-Flip Direction Test (100 runs):**
  - Random direction still yielded median **`+60R`** (due to asymmetric exit structure: fixed stop + hold to close), with the best random run at **`+131R`**.
  - Actual strategy (**`+197R`**) beat **100 out of 100** random runs.
- **Parameter & Cost Stress:**
  - **80 out of 80** parameter grid combinations remained profitable.
  - **4× worse costs** (1 full point per fill) still produced **`+157R`**.
- **Simpler Exit Discovery:**
  - Removing the trailing stop completely (using only the initial `2×` stop and exiting flat at 3:55 PM) **outperformed** the trailing stop on both datasets:
    - Creator futures data: **`+270R`** (vs. `+197R`), max drawdown reduced from `21R` to **`16R`**.
    - Viewer data: **`+222R`**.

### Market Dependency & Key Risks
- **Why Nasdaq works:** Hypothesized institutional order execution (e.g., large funds splitting multi-billion-dollar orders across the day, sustaining intraday trends).
- **Other Indices:**
  - **S&P 500:** Coin flip / mediocre.
  - **Dow:** Mediocre.
  - **Russell 2000 (small caps):** Breaks completely (**`-104R`**, 6 of 7 years negative) due to intraday mean reversion/chop.
- **Psychological / Execution Risks:**
  - **~40% win rate** (median trade is a loss).
  - Removing the **best 5% of trades** (~50 trades over 7 years) makes the strategy lose money.
  - Max consecutive losses: **12 in a row**.
  - Longest stagnation: **304 days** between equity highs.
- **Untested Data Gap:** Neither the viewer nor the creator tested **pre-2020** data.

---

## 3. 5-Minute Opening Range Breakout (ORB) on `QQQ` / `TQQQ`

- **Video:** `https://www.youtube.com/watch?v=hrsyFccgOOE` (*"I Hate That I Couldn't Break This Day Trading Strategy"*)
- **Source:** Paper *"Can Day Trading Really Be Profitable?"* by Carlo Zarattini and Andrew Aziz (original test: 2016–Feb 2023; `$25k → $192k` on `QQQ`, `+1,485%` on `TQQQ`, and `+9,350%` in a tight-stop side note).

### Rules (Baseline `QQQ` Version)
- **Frequency:** At most **1 trade per day**.
- **Signal (9:35 AM NY):** Inspect the **first 5-minute candle (9:30–9:35 AM)** on `QQQ`.
  - Green candle → **Long** at 9:35 AM.
  - Red candle → **Short** at 9:35 AM.
- **Stop-Loss:** Low of that first 5-min candle (longs) or high of that candle (shorts).
- **Profit Target:** **10× risk (`10R`)**.
- **End-of-Day:** If neither stop nor target hits, close flat at market close.
- **Sizing:** Risk **1% of account** per trade, capped at **4× intraday leverage**.

### Backtest & Stress-Test Results (May 2018 – Oct 2026 Nasdaq Minute Data, ~2,000 Trades)
- **Baseline Replication:** Matched the paper closely—**`24%` win rate** (paper: `24%`) and **`1.17` Sharpe ratio** (paper: `1.12`). Remained profitable out-of-sample after Feb 2023, though with lower returns.
- **Coin-Flip Direction Test (200 runs):** Coin reached the real result at most **1 out of 200** times; the first 5-minute candle direction accounts for roughly **80% of the strategy's edge**.

### The `9,350%` Tight-Stop `TQQQ` Variant — Why It Fails in Reality
- **Variant Rules:** Trade `TQQQ` with a stop at **5% of Average Daily Range** (`~$0.15`), no profit target, hold to close. Gets stopped out **89% of the time** (half within 2 minutes), with rare winners up to `45R`.
- **Zero-Slippage Illusion:** `$25,000 → $6.6 million` (`$6,592,088` verified in two independent rebuilds).
- **Reality Check (Slippage & Liquidity):**
  - Because the stop is only `~$0.15` and `TQQQ` has a lower share price (requiring more shares for equivalent exposure), `$0.02` slippage on entry and exit consumes **~25% of risked capital per trade** on a strategy that loses ~90% of the time.
  - **Slippage sensitivity (`$25,000` starting capital, 2018–Oct 2026):**
    - `$0.00/share`: **`$6.6M`**
    - `$0.005/share`: **`$1.1M`**
    - `$0.01/share`: **`$268,000`**
    - `$0.015/share`: **`$88,000`**
    - `$0.02/share`: **`-26%`** total return (**`96%` max drawdown**; `+$43k` / `90%` DD even with friendlier planned-price stop modeling)
    - `$0.03/share`: **`-95%`** total return
  - **Capacity Constraint:** Near peak compounding, single orders would be nearly **3× larger** than total `TQQQ` Nasdaq exchange volume in that minute.

### Realistic Cost-Surviving Variant (`QQQ` + Wider Stop)
- **Rules:** Plain `QQQ`, stop at **10% of Average Daily Range** (`~$0.60`), hold to close, pessimistic **`$0.02/share` slippage** on entry and exit.
- **Result:** `$25,000 → $105,000` (`~18%/yr`).
- **Properties:**
  - Near-zero market correlation (made **`+17%` in 2022** while `QQQ` fell `-33%`).
  - However, buy-and-hold `QQQ` made roughly the same total over 2018–2026, win rate is **< 20%** (loses >8/10 trades), worst drawdown was **`33%`**, 2023 was **`-9%`**, and in **85% of trades** the `4×` margin cap overrides the `1%` risk rule.

---

## Cross-Cutting Takeaways for Strategy Design & Backtesting

1. **Nasdaq has a distinct intraday trend regime (2020–2026):** Big-cap tech/Nasdaq (`MNQ`/`QQQ`) supports intraday momentum and opening-range continuation; small caps (`Russell 2000`) mean-revert and break trend-following rules.
2. **Simpler exits often beat complex trailing stops:** Holding to the close with an initial stop outperformed trailing stops (`+270R` vs `+197R` in Video 1) and eliminated parameter overfitting.
3. **Stop width dictates slippage survivability:** Any edge built on micro-stops (`5%` ADR / `~$0.15` on `TQQQ`) with zero-slippage assumptions is non-tradable; wider stops on `QQQ`/`MNQ` are required for friction survival.
4. **Tail-event & drawdown awareness:** All three edges exhibit low win rates (`20%–41%`), long underwater periods (`~1–1.5 years`), and heavy reliance on the top `5%–10%` of trend days. Missing volatile macro days destroys annual expectancy.
5. **Open validation gap:** Strategies #1 and #2 were stress-tested primarily on **2020–2026** exchange data; **pre-2020** futures validation remains an open test item.
