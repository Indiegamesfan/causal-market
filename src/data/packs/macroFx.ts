import { e, n, type DomainPack } from '../helpers';

export const macroFxPack: DomainPack = {
  nodes: [
    // Required nodes (20)
    n('mac_fed_rate', 'Federal Reserve Policy Rate', 'macro', 'Central Bank', 'North America', {
      unit: '%',
      tags: ['fed', 'fomc', 'rates', 'usd'],
    }),
    n('mac_ecb_rate', 'ECB Deposit Facility Rate', 'macro', 'Central Bank', 'Europe', {
      unit: '%',
      tags: ['ecb', 'eurozone', 'rates'],
    }),
    n('mac_boe_rate', 'Bank of England Bank Rate', 'macro', 'Central Bank', 'Europe', {
      unit: '%',
      tags: ['boe', 'uk', 'rates'],
    }),
    n('mac_boj_rate', 'Bank of Japan Policy Rate', 'macro', 'Central Bank', 'Asia', {
      unit: '%',
      tags: ['boj', 'japan', 'rates', 'carry-trade'],
    }),
    n('mac_pboc_rate', 'PBOC Policy / LPR Rate', 'macro', 'Central Bank', 'China', {
      unit: '%',
      tags: ['pboc', 'china', 'easing', 'rates'],
    }),
    n('mac_rbi_rate', 'Reserve Bank of India Repo Rate', 'macro', 'Central Bank', 'Asia', {
      unit: '%',
      tags: ['rbi', 'india', 'rates'],
    }),
    n('mac_us_10y_yield', 'US 10-Year Treasury Yield', 'macro', 'Rates', 'North America', {
      ticker: '^TNX',
      unit: '%',
      baselineVolatility: 0.018,
      tags: ['treasury', 'rates', 'duration', 'discount-rate'],
    }),
    n('mac_us_cpi', 'US Headline & Core CPI', 'macro', 'Inflation', 'North America', {
      unit: '% YoY',
      tags: ['cpi', 'inflation', 'us'],
    }),
    n('mac_eu_cpi', 'Eurozone HICP Inflation', 'macro', 'Inflation', 'Europe', {
      unit: '% YoY',
      tags: ['hicp', 'inflation', 'europe'],
    }),
    n('mac_india_cpi', 'India Headline CPI Inflation', 'macro', 'Inflation', 'Asia', {
      unit: '% YoY',
      tags: ['cpi', 'inflation', 'india'],
    }),
    n('drv_china_fiscal_stimulus', 'China Fiscal & Infrastructure Stimulus', 'driver', 'Fiscal Policy', 'China', {
      tags: ['china', 'stimulus', 'fiscal', 'infrastructure'],
    }),
    n('fx_dxy', 'US Dollar Index (DXY)', 'macro', 'FX', 'Global', {
      ticker: 'DX-Y.NYB',
      unit: 'pts',
      baselineVolatility: 0.005,
      tags: ['usd', 'dxy', 'fx', 'liquidity'],
    }),
    n('fx_usdjpy', 'USD/JPY Exchange Rate', 'macro', 'FX', 'Asia', {
      ticker: 'JPY=X',
      unit: 'JPY per USD',
      baselineVolatility: 0.007,
      tags: ['jpy', 'carry-trade', 'fx'],
    }),
    n('fx_eurusd', 'EUR/USD Exchange Rate', 'macro', 'FX', 'Europe', {
      ticker: 'EURUSD=X',
      unit: 'USD per EUR',
      baselineVolatility: 0.005,
      tags: ['eur', 'fx'],
    }),
    n('fx_usdcny', 'USD/CNY Exchange Rate', 'macro', 'FX', 'China', {
      ticker: 'CNY=X',
      unit: 'CNY per USD',
      baselineVolatility: 0.003,
      tags: ['cny', 'rmb', 'fx', 'china'],
    }),
    n('fx_usdinr', 'USD/INR Exchange Rate', 'macro', 'FX', 'Asia', {
      ticker: 'INR=X',
      unit: 'INR per USD',
      baselineVolatility: 0.003,
      tags: ['inr', 'india', 'fx'],
    }),
    n('fx_usdbrl', 'USD/BRL Exchange Rate', 'macro', 'FX', 'Latin America', {
      ticker: 'BRL=X',
      unit: 'BRL per USD',
      baselineVolatility: 0.011,
      tags: ['brl', 'brazil', 'fx'],
    }),
    n('mac_hy_credit_spreads', 'US High-Yield Credit Spreads', 'macro', 'Credit', 'North America', {
      unit: 'bps',
      tags: ['credit', 'high-yield', 'spreads', 'stress'],
    }),
    n('mac_em_sovereign_spreads', 'EM Sovereign Credit Spreads (EMBI)', 'macro', 'Credit', 'Emerging Markets', {
      unit: 'bps',
      tags: ['em', 'sovereign', 'spreads', 'debt'],
    }),
    n('mac_global_risk_appetite', 'Global Equity Risk Appetite', 'macro', 'Sentiment', 'Global', {
      tags: ['risk-on', 'risk-off', 'liquidity'],
    }),

    // Additional macro & FX nodes (~20)
    n('mac_us_2y_yield', 'US 2-Year Treasury Yield', 'macro', 'Rates', 'North America', {
      unit: '%',
      tags: ['rates', 'fed-expectations', 'short-end'],
    }),
    n('mac_us_real_yield', 'US 10-Year TIPS Real Yield', 'macro', 'Rates', 'North America', {
      unit: '%',
      tags: ['real-yield', 'tips', 'gold-driver'],
    }),
    n('mac_de_10y_bund', 'German 10-Year Bund Yield', 'macro', 'Rates', 'Europe', {
      unit: '%',
      tags: ['bund', 'europe', 'rates'],
    }),
    n('mac_jp_10y_jgb', 'Japan 10-Year JGB Yield', 'macro', 'Rates', 'Asia', {
      unit: '%',
      tags: ['jgb', 'japan', 'ycc'],
    }),
    n('mac_uk_cpi', 'UK Headline CPI Inflation', 'macro', 'Inflation', 'Europe', {
      unit: '% YoY',
      tags: ['uk', 'cpi', 'inflation'],
    }),
    n('mac_jp_cpi', 'Japan Core CPI Inflation', 'macro', 'Inflation', 'Asia', {
      unit: '% YoY',
      tags: ['japan', 'cpi', 'inflation'],
    }),
    n('mac_china_cpi', 'China CPI / PPI Inflation', 'macro', 'Inflation', 'China', {
      unit: '% YoY',
      tags: ['china', 'deflation', 'ppi'],
    }),
    n('mac_us_wage_growth', 'US Wage Growth & Labor Tightness', 'macro', 'Labor', 'North America', {
      tags: ['wages', 'services-inflation', 'labor'],
    }),
    n('mac_us_consumer_spend', 'US Household Real Consumption', 'macro', 'Growth', 'North America', {
      tags: ['consumer', 'retail', 'us-gdp'],
    }),
    n('mac_eu_gdp_growth', 'Eurozone Economic Growth Momentum', 'macro', 'Growth', 'Europe', {
      tags: ['gdp', 'europe', 'pmi'],
    }),
    n('mac_china_credit_impulse', 'China Total Social Financing / Credit Impulse', 'macro', 'Credit', 'China', {
      tags: ['tsf', 'china', 'credit-impulse'],
    }),
    n('mac_em_capital_flows', 'Emerging Market Portfolio Capital Flows', 'macro', 'Liquidity', 'Emerging Markets', {
      tags: ['em', 'flows', 'liquidity'],
    }),
    n('mac_vix_volatility', 'Equity Implied Volatility (VIX)', 'macro', 'Volatility', 'Global', {
      ticker: '^VIX',
      unit: 'pts',
      baselineVolatility: 0.065,
      tags: ['vix', 'volatility', 'hedging'],
    }),
    n('mac_ig_credit_spreads', 'Investment-Grade Corporate Spreads', 'macro', 'Credit', 'North America', {
      unit: 'bps',
      tags: ['ig-credit', 'spreads'],
    }),
    n('mac_us_fiscal_deficit', 'US Federal Fiscal Deficit Issuance', 'macro', 'Fiscal Policy', 'North America', {
      tags: ['deficit', 'treasury-supply', 'term-premium'],
    }),
    n('drv_us_tariff_escalation', 'US Broad Import Tariff Escalation', 'driver', 'Trade Policy', 'Global', {
      tags: ['tariffs', 'trade-war', 'inflation'],
    }),
    n('fx_gbpusd', 'GBP/USD Exchange Rate', 'macro', 'FX', 'Europe', {
      ticker: 'GBPUSD=X',
      unit: 'USD per GBP',
      baselineVolatility: 0.006,
      tags: ['gbp', 'uk', 'fx'],
    }),
    n('fx_usdkrw', 'USD/KRW Exchange Rate', 'macro', 'FX', 'Asia', {
      ticker: 'KRW=X',
      unit: 'KRW per USD',
      baselineVolatility: 0.006,
      tags: ['krw', 'korea', 'fx'],
    }),
    n('fx_usdtwd', 'USD/TWD Exchange Rate', 'macro', 'FX', 'Asia', {
      ticker: 'TWD=X',
      unit: 'TWD per USD',
      baselineVolatility: 0.004,
      tags: ['twd', 'taiwan', 'fx'],
    }),
    n('fx_audusd', 'AUD/USD Exchange Rate', 'macro', 'FX', 'Asia-Pacific', {
      ticker: 'AUDUSD=X',
      unit: 'USD per AUD',
      baselineVolatility: 0.007,
      tags: ['aud', 'commodity-fx', 'fx'],
    }),
  ],
  edges: [
    // Inflation -> Central Banks
    e('mac_us_wage_growth', 'mac_us_cpi', 1, 0.72, 'months', 'high', 'Sticky services wage growth sustains core US inflation pressures'),
    e('mac_us_cpi', 'mac_fed_rate', 1, 0.86, 'weeks', 'high', 'Above-target US inflation forces the Federal Reserve toward tighter policy'),
    e('mac_eu_cpi', 'mac_ecb_rate', 1, 0.84, 'weeks', 'high', 'Elevated Eurozone HICP compels ECB rate hikes or delayed cuts'),
    e('mac_uk_cpi', 'mac_boe_rate', 1, 0.84, 'weeks', 'high', 'Persistent UK inflation forces tighter Bank of England policy'),
    e('mac_jp_cpi', 'mac_boj_rate', 1, 0.76, 'months', 'high', 'Sustained Japanese inflation enables Bank of Japan policy normalization'),
    e('mac_india_cpi', 'mac_rbi_rate', 1, 0.84, 'weeks', 'high', 'Higher Indian headline CPI constrains RBI rate cuts and tightens liquidity'),

    // Tariffs & US Fiscal
    e('drv_us_tariff_escalation', 'mac_us_cpi', 1, 0.62, 'months', 'high', 'Broad import tariffs raise goods prices for US households and businesses'),
    e('drv_us_tariff_escalation', 'fx_dxy', 1, 0.58, 'immediate', 'medium', 'Tariff escalation typically strengthens USD on trade-balance and rate-differential expectations'),
    e('drv_us_tariff_escalation', 'fx_usdcny', 1, 0.72, 'immediate', 'high', 'US tariffs pressure China trade surplus and depreciate the yuan (higher USD/CNY)'),
    e('drv_us_tariff_escalation', 'mac_global_risk_appetite', -1, 0.65, 'immediate', 'high', 'Trade war escalation dampens global risk appetite and growth outlook'),
    e('mac_us_fiscal_deficit', 'mac_us_10y_yield', 1, 0.68, 'months', 'high', 'Heavy Treasury coupon issuance pushes term premium and 10Y yields higher'),

    // Policy rates -> Sovereign yields
    e('mac_fed_rate', 'mac_us_2y_yield', 1, 0.92, 'immediate', 'high', 'Front-end Treasury yields track Fed Funds expectations tightly'),
    e('mac_fed_rate', 'mac_us_10y_yield', 1, 0.76, 'immediate', 'high', 'Higher Fed policy rate path lifts intermediate and long-end Treasury yields'),
    e('mac_us_2y_yield', 'mac_us_10y_yield', 1, 0.78, 'immediate', 'high', '2Y repricing propagates along the Treasury curve into 10Y yields'),
    e('mac_us_10y_yield', 'mac_us_real_yield', 1, 0.82, 'immediate', 'high', 'Nominal yield surges with anchored breakevens lift TIPS real yields'),
    e('mac_ecb_rate', 'mac_de_10y_bund', 1, 0.82, 'immediate', 'high', 'ECB policy expectations anchor German Bund yields'),
    e('mac_boj_rate', 'mac_jp_10y_jgb', 1, 0.85, 'immediate', 'high', 'BOJ hikes and YCC adjustments lift Japanese 10Y JGB yields'),

    // Rates -> FX
    e('mac_fed_rate', 'fx_dxy', 1, 0.82, 'immediate', 'high', 'Hawkish Fed rate differentials attract global capital into USD'),
    e('mac_us_2y_yield', 'fx_dxy', 1, 0.8, 'immediate', 'high', 'US front-end yield advantage directly drives the broad US Dollar index'),
    e('mac_ecb_rate', 'fx_eurusd', 1, 0.72, 'immediate', 'high', 'Higher ECB rates narrow US-EU yield differentials and support EUR/USD'),
    e('mac_boe_rate', 'fx_gbpusd', 1, 0.7, 'immediate', 'high', 'Higher UK rates support sterling via carry and yield differentials'),
    e('mac_boj_rate', 'fx_usdjpy', -1, 0.84, 'immediate', 'high', 'BOJ tightening narrows US-Japan rate gap and unwinds yen carry trades (lower USD/JPY)'),
    e('mac_jp_10y_jgb', 'fx_usdjpy', -1, 0.68, 'immediate', 'high', 'Rising JGB yields encourage Japanese capital repatriation, strengthening JPY'),
    e('fx_dxy', 'fx_eurusd', -1, 0.92, 'immediate', 'high', 'EUR carries ~57% weight in DXY, creating near-inverse movement'),
    e('fx_dxy', 'fx_gbpusd', -1, 0.82, 'immediate', 'high', 'Broad USD strength weighs directly on GBP/USD'),
    e('fx_dxy', 'fx_audusd', -1, 0.78, 'immediate', 'high', 'Stronger USD depresses AUD/USD alongside tighter global liquidity'),
    e('fx_dxy', 'fx_usdjpy', 1, 0.76, 'immediate', 'high', 'Broad USD strength lifts USD/JPY unless offset by BOJ intervention'),
    e('fx_dxy', 'fx_usdcny', 1, 0.72, 'immediate', 'high', 'Stronger USD puts depreciation pressure on CNY'),
    e('fx_dxy', 'fx_usdinr', 1, 0.74, 'immediate', 'high', 'Dollar strength pressures the Indian rupee via import bills and outflows'),
    e('fx_dxy', 'fx_usdbrl', 1, 0.76, 'immediate', 'high', 'Higher DXY triggers EM carry unwind and BRL depreciation'),
    e('fx_dxy', 'fx_usdkrw', 1, 0.78, 'immediate', 'high', 'USD strength weakens the trade-sensitive Korean won'),
    e('fx_dxy', 'fx_usdtwd', 1, 0.72, 'immediate', 'high', 'Broad USD rally lifts USD/TWD as foreign equity flows rotate'),

    // China stimulus & PBOC
    e('drv_china_fiscal_stimulus', 'mac_china_credit_impulse', 1, 0.86, 'weeks', 'high', 'Fiscal bond issuance and policy bank lending directly boost China credit impulse'),
    e('drv_china_fiscal_stimulus', 'mac_china_cpi', 1, 0.45, 'months', 'medium', 'Fiscal demand stimulus helps counter domestic deflationary pressures'),
    e('drv_china_fiscal_stimulus', 'mac_global_risk_appetite', 1, 0.58, 'immediate', 'high', 'Major Beijing stimulus announcements spark global cyclical risk-on rallies'),
    e('drv_china_fiscal_stimulus', 'fx_audusd', 1, 0.68, 'immediate', 'high', 'China stimulus boosts Australian commodity export outlook and AUD'),
    e('mac_pboc_rate', 'mac_china_credit_impulse', -1, 0.65, 'weeks', 'high', 'Lower PBOC policy/LPR rates reduce borrowing costs and stimulate credit creation'),
    e('mac_pboc_rate', 'fx_usdcny', -1, 0.55, 'immediate', 'medium', 'Lower Chinese rates widen US-China negative carry, weakening CNY (higher USD/CNY)'),

    // Financial conditions, credit, volatility, risk appetite
    e('mac_us_10y_yield', 'mac_hy_credit_spreads', 1, 0.52, 'weeks', 'medium', 'Rapidly rising Treasury yields raise refinancing stress for leveraged borrowers'),
    e('mac_us_10y_yield', 'mac_us_consumer_spend', -1, 0.55, 'months', 'high', 'Higher mortgage and auto loan rates cool US household spending'),
    e('mac_fed_rate', 'mac_hy_credit_spreads', 1, 0.58, 'weeks', 'high', 'Tighter monetary liquidity raises default expectations and widens HY spreads'),
    e('mac_fed_rate', 'mac_em_sovereign_spreads', 1, 0.68, 'weeks', 'high', 'Tighter Fed policy tightens global dollar funding and widens EM sovereign spreads'),
    e('fx_dxy', 'mac_em_capital_flows', -1, 0.78, 'immediate', 'high', 'Stronger USD drains global dollar liquidity and reverses EM portfolio inflows'),
    e('mac_em_capital_flows', 'mac_em_sovereign_spreads', -1, 0.72, 'immediate', 'high', 'EM fund outflows widen sovereign credit spreads'),
    e('mac_hy_credit_spreads', 'mac_ig_credit_spreads', 1, 0.8, 'immediate', 'high', 'Credit risk repricing transmits across high-yield and investment-grade curves'),
    e('mac_hy_credit_spreads', 'mac_global_risk_appetite', -1, 0.82, 'immediate', 'high', 'Widening credit spreads signal tighter financial conditions and risk aversion'),
    e('mac_vix_volatility', 'mac_global_risk_appetite', -1, 0.88, 'immediate', 'high', 'Volatility spikes force systematic vol-targeting de-grossing and risk-off positioning'),
    e('mac_global_risk_appetite', 'mac_em_capital_flows', 1, 0.76, 'immediate', 'high', 'Risk-on sentiment channels institutional allocations into emerging markets'),
    e('mac_global_risk_appetite', 'mac_vix_volatility', -1, 0.72, 'immediate', 'high', 'Broad risk appetite compresses implied equity volatility'),
    e('mac_ecb_rate', 'mac_eu_gdp_growth', -1, 0.55, 'months', 'high', 'Restrictive ECB policy dampens Eurozone bank lending and investment'),
  ],
};
