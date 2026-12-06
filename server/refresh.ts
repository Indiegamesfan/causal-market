import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AgentBriefing, DailyBriefingPayload, DetectedShock } from '../src/types/graph';
import { computeAndSaveCalibration } from './calibration';
import { fetchAllMarketData, type HistoryBar, type HistoryCache } from './marketData';
import { getPacificDate, getScorecardSummary, logAndGradePredictions } from './predictions';
import { fetchAllRssFeeds } from './rssFeeds';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DAILY_SNAPSHOT_PATH = path.join(DATA_DIR, 'daily-snapshot.json');
export const RAW_MORNING_FEED_PATH = path.join(DATA_DIR, 'raw-morning-feed.json');
const AGENT_BRIEFING_PATH = path.join(DATA_DIR, 'agent-briefing.json');
const HISTORY_CACHE_PATH = path.join(DATA_DIR, 'history-cache.json');

function pctOverBars(bars: HistoryBar[] | undefined, lookback: number): number | null {
  if (!bars || bars.length <= lookback) return null;
  const latest = bars[bars.length - 1]?.close;
  const past = bars[bars.length - 1 - lookback]?.close;
  if (!Number.isFinite(latest) || !Number.isFinite(past) || past <= 0) return null;
  return Number((((latest - past) / past) * 100).toFixed(2));
}

async function computeFedSentiment(quotes: DailyBriefingPayload['quotes']) {
  let series: Record<string, HistoryBar[]> = {};
  try {
    const raw = await readFile(HISTORY_CACHE_PATH, 'utf-8');
    const cache = JSON.parse(raw) as HistoryCache;
    series = cache?.series ?? {};
  } catch {
    // Ignore if history cache missing
  }

  const q10y = quotes.mac_us_10y_yield;
  const q2y = quotes.mac_fed_rate;
  const bars10y = series.mac_us_10y_yield;
  const bars2y = series.mac_fed_rate;

  const us10yYield = q10y?.price ?? bars10y?.[bars10y.length - 1]?.close ?? null;
  const us10yChange5dPct = pctOverBars(bars10y, 5);
  const us10yChange20dPct = pctOverBars(bars10y, 20);

  const us2yFuturesPrice = q2y?.price ?? bars2y?.[bars2y.length - 1]?.close ?? null;
  const us2yChange5dPct = pctOverBars(bars2y, 5);
  const us2yChange20dPct = pctOverBars(bars2y, 20);

  // Note: Higher 10Y yield OR lower 2Y Treasury futures price = bond market pricing more hawkish Fed
  let pricedInStance: 'already_pricing_hawkish' | 'already_pricing_dovish' | 'neutral' = 'neutral';
  if (
    (us10yChange5dPct !== null && us10yChange5dPct >= 1.5) ||
    (us10yChange20dPct !== null && us10yChange20dPct >= 3.0) ||
    (us2yChange5dPct !== null && us2yChange5dPct <= -0.15)
  ) {
    pricedInStance = 'already_pricing_hawkish';
  } else if (
    (us10yChange5dPct !== null && us10yChange5dPct <= -1.5) ||
    (us10yChange20dPct !== null && us10yChange20dPct <= -3.0) ||
    (us2yChange5dPct !== null && us2yChange5dPct >= 0.15)
  ) {
    pricedInStance = 'already_pricing_dovish';
  }

  const note =
    pricedInStance === 'already_pricing_hawkish'
      ? 'Rates market is already pricing hawkish/sticky Fed (rising yields / softer 2Y futures); only fire mac_fed_rate on a genuine dovish surprise or incremental hawkish shock.'
      : pricedInStance === 'already_pricing_dovish'
        ? 'Rates market is already pricing dovish Fed expectations (falling yields / firmer 2Y futures); avoid chasing routine dovish headlines unless they surprise consensus.'
        : 'Rates market positioning is neutral over 5D/20D; evaluate Fed headlines on incremental surprise vs consensus.';

  return {
    us10yYield,
    us10yChange5dPct,
    us10yChange20dPct,
    us2yFuturesPrice,
    us2yChange5dPct,
    us2yChange20dPct,
    pricedInStance,
    note,
  };
}

let inFlightRefresh: Promise<DailyBriefingPayload> | null = null;

function mergeCandidateShocks(
  marketShocks: DetectedShock[],
  newsShocks: DetectedShock[]
): DetectedShock[] {
  // Keep both market z-score shocks and keyword news shocks, sorted by |magnitude|
  return [...marketShocks, ...newsShocks].sort(
    (a, b) => Math.abs(b.magnitude) - Math.abs(a.magnitude)
  );
}

async function executeMorningRefresh(): Promise<DailyBriefingPayload> {
  const startedAt = Date.now();
  await mkdir(DATA_DIR, { recursive: true });

  const [marketResult, rssResult] = await Promise.all([
    fetchAllMarketData(),
    fetchAllRssFeeds(),
  ]);

  const generatedAt = new Date().toISOString();
  const detectedShocks = mergeCandidateShocks(
    marketResult.marketShocks,
    rssResult.newsShocks
  );

  const priorScorecard = await getScorecardSummary();
  const calibration = await computeAndSaveCalibration(
    marketResult.leadLagStats,
    priorScorecard
  );

  const snapshot: DailyBriefingPayload = {
    generatedAt,
    briefingSource: 'auto',
    agentSummary: null,
    quotes: marketResult.quotes,
    leadLagStats: marketResult.leadLagStats,
    news: rssResult.news,
    detectedShocks,
    feedStatus: {
      marketCount: marketResult.marketCount,
      marketErrors: marketResult.marketErrors,
      rssCount: rssResult.rssCount,
      rssErrors: rssResult.rssErrors,
      historyBackfilledAt: marketResult.historyBackfilledAt,
    },
    calibration,
  };

  const topQuotes = Object.values(marketResult.quotes)
    .sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore))
    .slice(0, 20)
    .map((q) => ({
      nodeId: q.nodeId,
      ticker: q.ticker,
      name: q.name,
      price: q.price,
      pctChange: q.pctChange,
      zScore: Number(q.zScore.toFixed(2)),
      sessionStatus: q.sessionStatus,
    }));

  const fedSentiment = await computeFedSentiment(marketResult.quotes);

  const rawMorningFeed = {
    generatedAt,
    elapsedMs: Date.now() - startedAt,
    feedStatus: snapshot.feedStatus,
    fedSentiment,
    topQuotes,
    topHeadlines: rssResult.news.slice(0, 30),
    candidateShocks: detectedShocks,
  };

  await Promise.all([
    writeFile(DAILY_SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2), 'utf-8'),
    writeFile(RAW_MORNING_FEED_PATH, JSON.stringify(rawMorningFeed, null, 2), 'utf-8'),
  ]);

  let predShocks = detectedShocks;
  let predSource: 'agent' | 'auto' = 'auto';
  try {
    const rawAgent = await readFile(AGENT_BRIEFING_PATH, 'utf-8');
    const agent = JSON.parse(rawAgent) as AgentBriefing;
    if (agent?.generatedAt && getPacificDate(agent.generatedAt) === getPacificDate()) {
      predShocks = [...agent.shocks, ...marketResult.marketShocks];
      predSource = 'agent';
    }
  } catch {
    // No agent briefing yet
  }

  const scorecard = await logAndGradePredictions(
    marketResult.quotes,
    predShocks,
    predSource,
    calibration
  );

  console.log(
    `[refresh] Completed in ${Date.now() - startedAt}ms — ` +
      `quotes=${marketResult.marketCount} (errs=${marketResult.marketErrors}), ` +
      `news=${rssResult.rssCount} (errs=${rssResult.rssErrors}), ` +
      `shocks=${detectedShocks.length}, logged=${scorecard.totalLogged}, ` +
      `calibratedEdges=${calibration.adjustedEdgeCount}`
  );

  return snapshot;
}

export async function runMorningRefresh(): Promise<DailyBriefingPayload> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }
  inFlightRefresh = executeMorningRefresh().finally(() => {
    inFlightRefresh = null;
  });
  return inFlightRefresh;
}

const entryArg = process.argv[1] ? path.resolve(process.argv[1]).toLowerCase() : '';
const currentFile = fileURLToPath(import.meta.url).toLowerCase();

if (entryArg === currentFile) {
  runMorningRefresh()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error('[refresh] Fatal error:', err);
      process.exit(1);
    });
}
