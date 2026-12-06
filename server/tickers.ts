export interface TickerMapping {
  nodeId: string;
  ticker: string;
  name: string;
  category: 'index' | 'sector' | 'commodity' | 'macro' | 'fx';
  isFutures?: boolean;
}

export interface LeadLagPair {
  sourceId: string;
  targetId: string;
  expectedPolarity: 1 | -1;
}

/**
 * Tracked causal graph nodeIds mapped to Yahoo Finance symbols.
 * Prefers front-month futures (=F) for 24h / 6am PST overnight visibility.
 */
export const TRACKED_TICKERS: TickerMapping[] = [
  // Indices & Sectors
  { nodeId: 'idx_sp500', ticker: 'ES=F', name: 'S&P 500 Futures', category: 'index', isFutures: true },
  { nodeId: 'idx_nasdaq100', ticker: 'NQ=F', name: 'Nasdaq 100 Futures', category: 'index', isFutures: true },
  { nodeId: 'idx_dow', ticker: 'YM=F', name: 'Dow Jones Futures', category: 'index', isFutures: true },
  { nodeId: 'idx_ftse100', ticker: '^FTSE', name: 'FTSE 100', category: 'index' },
  { nodeId: 'idx_dax', ticker: '^GDAXI', name: 'DAX 40', category: 'index' },
  { nodeId: 'idx_nikkei225', ticker: '^N225', name: 'Nikkei 225', category: 'index' },
  { nodeId: 'idx_hang_seng', ticker: '^HSI', name: 'Hang Seng Index', category: 'index' },
  { nodeId: 'idx_csi300', ticker: '000300.SS', name: 'CSI 300', category: 'index' },
  { nodeId: 'idx_nifty50', ticker: '^NSEI', name: 'Nifty 50', category: 'index' },
  { nodeId: 'idx_kospi', ticker: '^KS11', name: 'KOSPI', category: 'index' },
  { nodeId: 'idx_msci_em', ticker: 'EEM', name: 'MSCI Emerging Markets (EEM)', category: 'index' },
  { nodeId: 'idx_ibovespa', ticker: '^BVSP', name: 'Ibovespa', category: 'index' },
  { nodeId: 'idx_xle', ticker: 'XLE', name: 'US Energy Sector (XLE)', category: 'sector' },
  { nodeId: 'idx_xlk', ticker: 'XLK', name: 'US Tech Sector (XLK)', category: 'sector' },
  { nodeId: 'idx_xli', ticker: 'XLI', name: 'US Industrials Sector (XLI)', category: 'sector' },
  { nodeId: 'idx_xlu', ticker: 'XLU', name: 'US Utilities Sector (XLU)', category: 'sector' },
  { nodeId: 'idx_jets', ticker: 'JETS', name: 'Global Airlines ETF (JETS)', category: 'sector' },
  { nodeId: 'idx_soxx', ticker: 'SOXX', name: 'Semiconductors ETF (SOXX)', category: 'sector' },
  { nodeId: 'idx_xme', ticker: 'XME', name: 'Metals & Mining ETF (XME)', category: 'sector' },
  { nodeId: 'com_uranium', ticker: 'URA', name: 'Uranium ETF (URA)', category: 'commodity' },

  // Commodities
  { nodeId: 'com_brent_crude', ticker: 'BZ=F', name: 'Brent Crude Oil', category: 'commodity', isFutures: true },
  { nodeId: 'com_wti_crude', ticker: 'CL=F', name: 'WTI Crude Oil', category: 'commodity', isFutures: true },
  { nodeId: 'com_us_natgas', ticker: 'NG=F', name: 'US Natural Gas (Henry Hub)', category: 'commodity', isFutures: true },
  { nodeId: 'com_gold', ticker: 'GC=F', name: 'Gold Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_silver', ticker: 'SI=F', name: 'Silver Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_copper', ticker: 'HG=F', name: 'Copper Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_rice', ticker: 'ZR=F', name: 'Rough Rice Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_wheat', ticker: 'ZW=F', name: 'Wheat Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_corn', ticker: 'ZC=F', name: 'Corn Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_soybeans', ticker: 'ZS=F', name: 'Soybean Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_coffee', ticker: 'KC=F', name: 'Coffee Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_cocoa', ticker: 'CC=F', name: 'Cocoa Futures', category: 'commodity', isFutures: true },
  { nodeId: 'com_sugar', ticker: 'SB=F', name: 'Raw Sugar #11 Futures', category: 'commodity', isFutures: true },

  // Macro & FX
  { nodeId: 'mac_fed_rate', ticker: 'ZT=F', name: 'US 2Y Treasury Futures (Fed Proxy)', category: 'macro', isFutures: true },
  { nodeId: 'mac_us_10y_yield', ticker: '^TNX', name: 'US 10Y Treasury Yield', category: 'macro' },
  { nodeId: 'fx_dxy', ticker: 'DX-Y.NYB', name: 'US Dollar Index (DXY)', category: 'fx' },
  { nodeId: 'fx_usdjpy', ticker: 'JPY=X', name: 'USD/JPY', category: 'fx' },
  { nodeId: 'fx_eurusd', ticker: 'EURUSD=X', name: 'EUR/USD', category: 'fx' },
  { nodeId: 'fx_usdcny', ticker: 'CNY=X', name: 'USD/CNY', category: 'fx' },
  { nodeId: 'fx_usdinr', ticker: 'INR=X', name: 'USD/INR', category: 'fx' },
  { nodeId: 'fx_usdbrl', ticker: 'BRL=X', name: 'USD/BRL', category: 'fx' },
];

export const TICKER_MAP: Record<string, TickerMapping> = Object.fromEntries(
  TRACKED_TICKERS.map((entry) => [entry.nodeId, entry])
);

/**
 * Key empirical lead-lag relationships evaluated against cached 2-year daily history.
 */
export const LEAD_LAG_PAIRS: LeadLagPair[] = [
  { sourceId: 'com_brent_crude', targetId: 'idx_xle', expectedPolarity: 1 },
  { sourceId: 'com_brent_crude', targetId: 'idx_jets', expectedPolarity: -1 },
  { sourceId: 'com_wti_crude', targetId: 'idx_xle', expectedPolarity: 1 },
  { sourceId: 'com_brent_crude', targetId: 'fx_usdinr', expectedPolarity: 1 },
  { sourceId: 'fx_dxy', targetId: 'com_gold', expectedPolarity: -1 },
  { sourceId: 'fx_dxy', targetId: 'idx_msci_em', expectedPolarity: -1 },
  { sourceId: 'fx_dxy', targetId: 'com_copper', expectedPolarity: -1 },
  { sourceId: 'mac_us_10y_yield', targetId: 'idx_nasdaq100', expectedPolarity: -1 },
  { sourceId: 'mac_us_10y_yield', targetId: 'com_gold', expectedPolarity: -1 },
  { sourceId: 'mac_us_10y_yield', targetId: 'idx_xlu', expectedPolarity: -1 },
  { sourceId: 'com_copper', targetId: 'idx_xme', expectedPolarity: 1 },
  { sourceId: 'com_copper', targetId: 'idx_hang_seng', expectedPolarity: 1 },
  { sourceId: 'com_rice', targetId: 'idx_nifty50', expectedPolarity: -1 },
  { sourceId: 'com_gold', targetId: 'com_silver', expectedPolarity: 1 },
  { sourceId: 'idx_soxx', targetId: 'idx_kospi', expectedPolarity: 1 },
  { sourceId: 'fx_usdjpy', targetId: 'idx_nikkei225', expectedPolarity: 1 },
];
