import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  DetectedShock,
  HistoricalLeadLag,
  MarketQuote,
  SessionStatus,
} from '../src/types/graph';
import { LEAD_LAG_PAIRS, TICKER_MAP, TRACKED_TICKERS, type TickerMapping } from './tickers';

export interface HistoryBar {
  date: string; // YYYY-MM-DD (UTC)
  close: number;
}

export interface HistoryCache {
  backfilledAt: string | null;
  series: Record<string, HistoryBar[]>;
}

export interface MarketFetchOutput {
  quotes: Record<string, MarketQuote>;
  leadLagStats: HistoricalLeadLag[];
  marketShocks: DetectedShock[];
  marketCount: number;
  marketErrors: number;
  historyBackfilledAt: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const HISTORY_CACHE_PATH = path.join(DATA_DIR, 'history-cache.json');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const BACKFILL_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const FETCH_CONCURRENCY = 4;
const FETCH_TIMEOUT_MS = 10_000;
const VOLATILITY_FLOOR = 0.004;
const SHOCK_Z_THRESHOLD = 2.0;
const MAX_CACHED_BARS = 550;

interface YahooChartMeta {
  regularMarketPrice?: number;
  previousClose?: number;
  chartPreviousClose?: number;
  marketState?: string;
  regularMarketTime?: number;
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: YahooChartMeta;
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
    error?: { code?: string; description?: string } | null;
  };
}

function toUtcDateString(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

function getPacificDateString(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

async function loadHistoryCache(): Promise<HistoryCache> {
  try {
    const raw = await readFile(HISTORY_CACHE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<HistoryCache>;
    return {
      backfilledAt: typeof parsed.backfilledAt === 'string' ? parsed.backfilledAt : null,
      series: parsed.series && typeof parsed.series === 'object' ? parsed.series : {},
    };
  } catch {
    return { backfilledAt: null, series: {} };
  }
}

async function saveHistoryCache(cache: HistoryCache): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(HISTORY_CACHE_PATH, JSON.stringify(cache), 'utf-8');
}

function mergeBars(existing: HistoryBar[] | undefined, incoming: HistoryBar[]): HistoryBar[] {
  const byDate = new Map<string, number>();
  if (existing) {
    for (const bar of existing) {
      if (bar.date && Number.isFinite(bar.close) && bar.close > 0) {
        byDate.set(bar.date, bar.close);
      }
    }
  }
  for (const bar of incoming) {
    if (bar.date && Number.isFinite(bar.close) && bar.close > 0) {
      byDate.set(bar.date, bar.close);
    }
  }
  const sorted = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, close]) => ({ date, close }));

  if (sorted.length > MAX_CACHED_BARS) {
    return sorted.slice(sorted.length - MAX_CACHED_BARS);
  }
  return sorted;
}

function inferSessionStatus(meta: YahooChartMeta | undefined, latestBarDate: string): SessionStatus {
  const state = meta?.marketState?.toUpperCase() ?? '';
  if (
    state === 'REGULAR' ||
    state === 'PRE' ||
    state === 'POST' ||
    state === 'PREPRE' ||
    state === 'POSTPOST'
  ) {
    return 'live';
  }

  const todayUtc = new Date().toISOString().slice(0, 10);
  const todayPt = getPacificDateString();
  const marketTimeDate =
    typeof meta?.regularMarketTime === 'number'
      ? toUtcDateString(meta.regularMarketTime)
      : latestBarDate;

  if (marketTimeDate === todayUtc || marketTimeDate === todayPt || latestBarDate === todayUtc) {
    return 'closed';
  }
  return 'yesterday';
}

function computeStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  let sqSum = 0;
  for (const v of values) {
    const diff = v - mean;
    sqSum += diff * diff;
  }
  return Math.sqrt(sqSum / (values.length - 1));
}

function computeTrailingVol60d(bars: HistoryBar[], endExclusive: number): number {
  // Compute daily returns on completed bars strictly prior to the latest bar when possible
  const startIdx = Math.max(1, endExclusive - 60);
  const returns: number[] = [];
  for (let i = startIdx; i < endExclusive; i++) {
    const prev = bars[i - 1].close;
    const curr = bars[i].close;
    if (prev > 0 && curr > 0) {
      returns.push((curr - prev) / prev);
    }
  }
  if (returns.length < 5) {
    return VOLATILITY_FLOOR;
  }
  return Math.max(VOLATILITY_FLOOR, computeStdDev(returns));
}

async function fetchYahooChart(
  ticker: string,
  range: '5d' | '2y'
): Promise<{ bars: HistoryBar[]; meta?: YahooChartMeta }> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=${range}&interval=1d`;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`Yahoo HTTP ${res.status} for ${ticker}`);
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
          continue;
        }
        throw lastError;
      }

      if (!res.ok) {
        throw new Error(`Yahoo HTTP ${res.status} for ${ticker}`);
      }

      const json = (await res.json()) as YahooChartResponse;
      const result = json.chart?.result?.[0];
      if (!result) {
        const desc = json.chart?.error?.description ?? 'Empty chart result';
        throw new Error(`Yahoo chart error for ${ticker}: ${desc}`);
      }

      const timestamps = result.timestamp ?? [];
      const closes = result.indicators?.quote?.[0]?.close ?? [];
      const barMap = new Map<string, number>();

      for (let i = 0; i < timestamps.length; i++) {
        const ts = timestamps[i];
        const close = closes[i];
        if (typeof ts === 'number' && typeof close === 'number' && Number.isFinite(close) && close > 0) {
          barMap.set(toUtcDateString(ts), close);
        }
      }

      const meta = result.meta;
      const livePrice = meta?.regularMarketPrice;
      if (typeof livePrice === 'number' && Number.isFinite(livePrice) && livePrice > 0) {
        const liveDate =
          typeof meta?.regularMarketTime === 'number'
            ? toUtcDateString(meta.regularMarketTime)
            : new Date().toISOString().slice(0, 10);
        const existingDates = Array.from(barMap.keys()).sort();
        const latestBarDate = existingDates[existingDates.length - 1];
        if (!latestBarDate || liveDate >= latestBarDate) {
          barMap.set(liveDate, livePrice);
        }
      }

      const bars = Array.from(barMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, close]) => ({ date, close }));

      return { bars, meta };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Failed fetching ${ticker}`);
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

function buildQuote(
  mapping: TickerMapping,
  bars: HistoryBar[],
  meta: YahooChartMeta | undefined,
  fromCacheFallback: boolean
): MarketQuote | null {
  if (bars.length === 0) return null;

  const latestBar = bars[bars.length - 1];
  const price =
    !fromCacheFallback &&
    typeof meta?.regularMarketPrice === 'number' &&
    Number.isFinite(meta.regularMarketPrice) &&
    meta.regularMarketPrice > 0
      ? meta.regularMarketPrice
      : latestBar.close;

  let prevClose = price;
  if (bars.length >= 2) {
    prevClose = bars[bars.length - 2].close;
  } else if (
    !fromCacheFallback &&
    typeof meta?.previousClose === 'number' &&
    Number.isFinite(meta.previousClose) &&
    meta.previousClose > 0
  ) {
    prevClose = meta.previousClose;
  }

  const pctChange = prevClose > 0 ? (price - prevClose) / prevClose : 0;
  const volEndExclusive = bars.length >= 15 ? bars.length - 1 : bars.length;
  const volatility60d = computeTrailingVol60d(bars, volEndExclusive);
  const zScore = pctChange / volatility60d;
  const sessionStatus: SessionStatus = fromCacheFallback
    ? 'yesterday'
    : inferSessionStatus(meta, latestBar.date);

  return {
    ticker: mapping.ticker,
    nodeId: mapping.nodeId,
    name: mapping.name,
    price,
    prevClose,
    pctChange,
    zScore,
    volatility60d,
    sessionStatus,
    updatedAt: new Date().toISOString(),
  };
}

function findTargetIndexOnOrAfter(targetBars: HistoryBar[], dateStr: string): number {
  let lo = 0;
  let hi = targetBars.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (targetBars[mid].date >= dateStr) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  if (ans === -1) return -1;

  // Ensure alignment is within 3 calendar days (handles international holidays / timezones)
  const srcMs = Date.parse(`${dateStr}T00:00:00Z`);
  const tgtMs = Date.parse(`${targetBars[ans].date}T00:00:00Z`);
  if (Number.isNaN(srcMs) || Number.isNaN(tgtMs)) return -1;
  const diffDays = (tgtMs - srcMs) / (24 * 60 * 60 * 1000);
  return diffDays <= 3 ? ans : -1;
}

export function computeLeadLagStats(series: Record<string, HistoryBar[]>): HistoricalLeadLag[] {
  const stats: HistoricalLeadLag[] = [];

  for (const pair of LEAD_LAG_PAIRS) {
    const sourceBars = series[pair.sourceId];
    const targetBars = series[pair.targetId];
    const sourceMeta = TICKER_MAP[pair.sourceId];
    const targetMeta = TICKER_MAP[pair.targetId];
    if (!sourceBars || !targetBars || !sourceMeta || !targetMeta) continue;
    if (sourceBars.length < 30 || targetBars.length < 30) continue;

    let sampleSize = 0;
    let sum1d = 0;
    let sum5d = 0;
    let sum20d = 0;
    let hits5d = 0;

    for (let i = 20; i < sourceBars.length; i++) {
      const prevClose = sourceBars[i - 1].close;
      const currClose = sourceBars[i].close;
      if (prevClose <= 0 || currClose <= 0) continue;

      const dailyRet = (currClose - prevClose) / prevClose;
      const vol60d = computeTrailingVol60d(sourceBars, i);
      const sigma = dailyRet / vol60d;

      if (Math.abs(sigma) < SHOCK_Z_THRESHOLD) continue;

      const t0 = findTargetIndexOnOrAfter(targetBars, sourceBars[i].date);
      if (t0 === -1 || t0 + 20 >= targetBars.length) continue;

      const base = targetBars[t0].close;
      if (base <= 0) continue;

      const triggerSign = dailyRet >= 0 ? 1 : -1;
      const r1 = ((targetBars[t0 + 1].close - base) / base) * triggerSign;
      const r5 = ((targetBars[t0 + 5].close - base) / base) * triggerSign;
      const r20 = ((targetBars[t0 + 20].close - base) / base) * triggerSign;

      sampleSize++;
      sum1d += r1;
      sum5d += r5;
      sum20d += r20;
      if (r5 * pair.expectedPolarity > 0) {
        hits5d++;
      }
    }

    stats.push({
      sourceId: pair.sourceId,
      targetId: pair.targetId,
      sourceTicker: sourceMeta.ticker,
      targetTicker: targetMeta.ticker,
      sampleSize,
      thresholdSigma: SHOCK_Z_THRESHOLD,
      avgReturn1d: sampleSize > 0 ? sum1d / sampleSize : 0,
      avgReturn5d: sampleSize > 0 ? sum5d / sampleSize : 0,
      avgReturn20d: sampleSize > 0 ? sum20d / sampleSize : 0,
      hitRate5d: sampleSize > 0 ? hits5d / sampleSize : 0,
    });
  }

  return stats;
}

export function detectMarketShocks(quotes: Record<string, MarketQuote>): DetectedShock[] {
  const shocks: DetectedShock[] = [];

  for (const quote of Object.values(quotes)) {
    if (Math.abs(quote.zScore) < SHOCK_Z_THRESHOLD) continue;

    const magnitude = Math.max(-1, Math.min(1, quote.zScore / 3.5));
    const zSign = quote.zScore >= 0 ? '+' : '';
    const pctSign = quote.pctChange >= 0 ? '+' : '';
    const moveDesc = quote.sessionStatus === 'live' ? 'overnight/live move' : 'daily move';
    const reason = `${zSign}${quote.zScore.toFixed(1)}σ ${moveDesc} (${pctSign}${(quote.pctChange * 100).toFixed(2)}%)`;

    shocks.push({
      id: `shock_mkt_${quote.nodeId}`,
      nodeId: quote.nodeId,
      magnitude,
      source: 'market',
      label: quote.name,
      reason,
      enabled: true,
    });
  }

  return shocks.sort((a, b) => Math.abs(b.magnitude) - Math.abs(a.magnitude));
}

export async function fetchAllMarketData(): Promise<MarketFetchOutput> {
  const cache = await loadHistoryCache();
  const backfillAgeMs = cache.backfilledAt
    ? Date.now() - Date.parse(cache.backfilledAt)
    : Number.POSITIVE_INFINITY;
  const needsFullBackfill = !cache.backfilledAt || Number.isNaN(backfillAgeMs) || backfillAgeMs > BACKFILL_MAX_AGE_MS;

  const quotes: Record<string, MarketQuote> = {};
  let marketErrors = 0;
  let didBackfillAny = false;

  await runWithConcurrency(TRACKED_TICKERS, FETCH_CONCURRENCY, async (mapping) => {
    const existingBars = cache.series[mapping.nodeId];
    const range: '5d' | '2y' =
      needsFullBackfill || !existingBars || existingBars.length < 30 ? '2y' : '5d';

    if (range === '2y') {
      didBackfillAny = true;
    }

    try {
      const { bars, meta } = await fetchYahooChart(mapping.ticker, range);
      const merged = mergeBars(existingBars, bars);
      cache.series[mapping.nodeId] = merged;

      const quote = buildQuote(mapping, merged, meta, false);
      if (quote) {
        quotes[mapping.nodeId] = quote;
      }
    } catch (err) {
      marketErrors++;
      console.warn(
        `[marketData] Failed to fetch ${mapping.ticker} (${mapping.nodeId}):`,
        err instanceof Error ? err.message : String(err)
      );
      if (existingBars && existingBars.length > 0) {
        const fallbackQuote = buildQuote(mapping, existingBars, undefined, true);
        if (fallbackQuote) {
          quotes[mapping.nodeId] = fallbackQuote;
        }
      }
    }
  });

  if (needsFullBackfill || (didBackfillAny && !cache.backfilledAt)) {
    cache.backfilledAt = new Date().toISOString();
  }

  await saveHistoryCache(cache);

  const leadLagStats = computeLeadLagStats(cache.series);
  const marketShocks = detectMarketShocks(quotes);

  return {
    quotes,
    leadLagStats,
    marketShocks,
    marketCount: Object.keys(quotes).length,
    marketErrors,
    historyBackfilledAt: cache.backfilledAt,
  };
}
