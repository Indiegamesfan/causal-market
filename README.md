# CausalMarket

A local-first, zero-API-key **cross-market causal connection graph, daily briefing, and forward-graded prediction engine**.

CausalMarket connects real-world geopolitical, climate, maritime chokepoint, macro, and sector shocks across **202 nodes** and **458 causal edges** to surface 1st- through 5th-order market ripples, regional origin substitution winners, and live divergences — calibrated against real market prices and RSS news feeds.

---

## Key Features

- **Zero-API-Key Live Data Pipeline (`server/`)**
  - Pulls **41 global tickers** (US futures `ES=F`, `NQ=F`, `YM=F`, commodities, global indices, FX, and US sector ETFs) from Yahoo Finance's public chart endpoint.
  - Caches a 2-year daily price history (`data/history-cache.json`) for 60-day volatility, $\sigma$-normalized z-score shock detection ($\ge 2.0\sigma$), and empirical 1D/5D/20D lead-lag hit rates.
  - Aggregates **8 public RSS feeds** (CNBC, BBC Business, gCaptain Maritime, OilPrice, and targeted Google News queries) including article `<description>` summaries.
  - Computes a **Fed Sentiment Pre-Check** (`^TNX` 10Y yield + `ZT=F` 2Y Treasury futures 5D/20D trends) to avoid firing on already-priced-in rate headlines.

- **Morning Briefing & Discovery UI (`src/components/`)**
  - **Key Takeaways:** 60-second executive view highlighting *Unpriced Opportunities (Lag)*, *Top Downstream Winners*, *Top Downstream Casualties*, *Hidden 2nd–5th Order Ripples*, *Cross-Current Tension*, and *Live RSS Headlines*.
  - **All Markets:** Filterable table with a dedicated **US Tickers** view for directly tradeable US ETFs & equity/commodity futures, plus *Lag / Divergence Only* filtering.
  - **Scorecard & Self-Calibration:** Tracks living per-asset predictions on directly tradeable US ETFs & futures, grades forward returns (`1D` / `5D` / `20D`), tags driver stability regimes, and automatically calibrates edge and per-driver weights from historical and live hit rates.
  - **Interactive Causal Graph & Path Finder:** React Flow (`@xyflow/react`) layered visualization with Dagre layout, semantic zoom, time-horizon scrubbing (`1W` / `1M` / `3M` / `6M+`), *How does X affect Y?* path tracing, and Zod-validated JSON import/export.

---

## Quick Start

### Prerequisites
- **Node.js** 20+ and **npm**

### 1. Install Dependencies
```bash
npm install
```

### 2. Fetch Initial Market History & Live Feeds
Backfills the 2-year historical cache (first run) and builds `data/daily-snapshot.json` and `data/raw-morning-feed.json`:
```bash
npm run refresh-data
```

### 3. Start the App (Backend API + Vite Frontend)
```bash
npm run dev
```
Then open the Vite URL printed in your terminal (typically `http://localhost:5173`).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts both the local API server (`:3001`, auto-reloading) and Vite client |
| `npm run refresh-data` | Fetches latest Yahoo Finance bars + RSS headlines, updates calibration & scorecard |
| `npm run test` | Runs the Vitest unit test suite (propagation engine & dataset integrity) |
| `npm run build` | Runs `tsc -b` typechecking and builds production assets into `dist/` |

---

## Project Structure

```text
├── data/                    # Runtime JSON caches (gitignored except .gitkeep)
├── server/
│   ├── calibration.ts       # 2y lead-lag & live per-driver weight calibration
│   ├── index.ts             # Local HTTP API (:3001) & scheduled refresh runner
│   ├── marketData.ts        # Yahoo Finance 2y backfill & daily incremental quotes
│   ├── predictions.ts       # Living per-ticker prediction log & forward grading
│   ├── refresh.ts           # CLI data refresh + Fed sentiment pre-check
│   ├── rssFeeds.ts          # Multi-feed RSS parser & article summary extractor
│   └── tickers.ts           # 41 tracked symbols & empirical lead-lag pairs
└── src/
    ├── components/          # Briefing, Scorecard, Node Inspector, Graph, Path Finder
    ├── data/                # 7 modular domain packs, cross-links, and 6 presets
    ├── engine/              # Pure TS propagation, calibration, pathfinder, divergence
    ├── store/               # Zustand stores (graph, briefing, UI)
    └── types/               # TypeScript domain interfaces & Zod schemas
```

---

## Optional: Agent Briefing Hook (`data/agent-briefing.json`)

The local server automatically merges `data/agent-briefing.json` (validated against `AgentBriefingSchema` in `src/types/schema.ts`) when present for the current day, allowing an external or scheduled agent to read `data/raw-morning-feed.json` and publish calibrated headline shocks (`POST /api/agent-briefing` or direct file write).

---

## Disclaimer

CausalMarket is an analytical research and visualization tool for educational and informational use only. It does **not** constitute financial or investment advice.
