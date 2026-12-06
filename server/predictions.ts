import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SEED_EDGES, SEED_NODES } from '../src/data';
import { applyCalibrationToEdges } from '../src/engine/calibrate';
import { propagateShocks } from '../src/engine/propagate';
import type {
  CalibrationState,
  CausalNode,
  DetectedShock,
  DriverAccuracyStat,
  DriverContribution,
  DriverRegime,
  DriverStability,
  HorizonStats,
  MarketQuote,
  NodeImpact,
  PredictionAdjustment,
  PredictionOutcome,
  PredictionRecord,
  RegimeStats,
  ScorecardSummary,
} from '../src/types/graph';
import type { HistoryBar, HistoryCache } from './marketData';
import { loadCalibration } from './calibration';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const PREDICTIONS_LOG_PATH = path.join(DATA_DIR, 'predictions-log.json');
const HISTORY_CACHE_PATH = path.join(DATA_DIR, 'history-cache.json');
const DAILY_SNAPSHOT_PATH = path.join(DATA_DIR, 'daily-snapshot.json');

const MAX_RECORDS = 500;
const MIN_LOG_IMPACT = 0.08;

/**
 * Scorecard only tracks directly tradeable US ETFs and futures (excluding
 * foreign cash indices, spot FX pairs, and bond yields).
 */
export function isTradeableTicker(ticker: string): boolean {
  if (!ticker || ticker === 'ZT=F') return false;
  if (ticker.endsWith('=F')) return true;
  if (
    ticker.startsWith('^') ||
    ticker.endsWith('=X') ||
    ticker.endsWith('.SS') ||
    ticker.endsWith('.NYB')
  ) {
    return false;
  }
  return true;
}

interface PredictionsLogFile {
  updatedAt: string;
  records: PredictionRecord[];
}

export function getPacificDate(dateInput: Date | string = new Date()): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function classifyDriverRegime(node?: CausalNode): {
  regime: DriverRegime;
  stability: DriverStability;
} {
  if (!node) {
    return { regime: 'market_momentum', stability: 'moderate' };
  }

  const sub = node.subcategory.toLowerCase();
  const tags = node.tags.map((t) => t.toLowerCase());
  const idLower = node.id.toLowerCase();

  // Geopolitics, wars, chokepoints, trade bans -> volatile / headline-driven
  if (
    sub.includes('chokepoint') ||
    sub.includes('geopolit') ||
    sub.includes('trade policy') ||
    sub.includes('logistics') ||
    tags.some((t) =>
      ['chokepoint', 'geopolitics', 'war', 'blockade', 'export-ban', 'export-controls'].includes(t)
    )
  ) {
    return { regime: 'geopolitics', stability: 'volatile' };
  }

  // Climate, weather, physical crop/mine/oil/gas supply -> persistent physical cycles
  if (
    sub.includes('climate') ||
    sub.includes('supply') ||
    sub.includes('inventory') ||
    sub.includes('electricity') ||
    tags.some((t) =>
      ['climate', 'monsoon', 'drought', 'el-nino', 'yields', 'supply'].includes(t)
    )
  ) {
    return { regime: 'climate_supply', stability: 'persistent' };
  }

  // Central banks, yields, CPI, fiscal policy -> moderate / structural macro
  if (
    node.category === 'macro' ||
    sub.includes('policy') ||
    sub.includes('rate') ||
    sub.includes('inflation') ||
    idLower.startsWith('mac_') ||
    idLower.startsWith('fx_')
  ) {
    return { regime: 'macro_policy', stability: 'moderate' };
  }

  // Price-driven commodity/index/sector momentum shocks
  return { regime: 'market_momentum', stability: 'moderate' };
}

function buildDriverBreakdown(
  impact: NodeImpact,
  nodeMap: Map<string, CausalNode>
): DriverContribution[] {
  const byOrigin = new Map<string, number>();
  for (const p of impact.topPaths) {
    const originId = p.nodeIds[0];
    if (!originId) continue;
    byOrigin.set(originId, (byOrigin.get(originId) ?? 0) + p.contribution);
  }

  return Array.from(byOrigin.entries())
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 3)
    .map(([nodeId, contribution]) => {
      const originNode = nodeMap.get(nodeId);
      const { regime } = classifyDriverRegime(originNode);
      return {
        nodeId,
        label: originNode?.label ?? nodeId,
        contribution,
        regime,
      };
    });
}

function computeSkewNote(params: {
  tension: number;
  regime: DriverRegime;
  stability: DriverStability;
  breakdown: DriverContribution[];
  outcome1d?: PredictionOutcome;
  outcome5d?: PredictionOutcome;
}): string {
  const { tension, regime, stability, breakdown, outcome1d, outcome5d } = params;
  const primaryOutcome = outcome5d ?? outcome1d;
  const hasOpposingDrivers =
    breakdown.some((d) => d.contribution > 0.03) &&
    breakdown.some((d) => d.contribution < -0.03);

  if (primaryOutcome && !primaryOutcome.hit) {
    if (tension >= 0.25 || hasOpposingDrivers) {
      return `Miss skewed by cross-current tension (${tension.toFixed(2)})`;
    }
    if (regime === 'geopolitics' || stability === 'volatile') {
      return 'Miss — volatile geopolitical headline reversal';
    }
    if (regime === 'market_momentum') {
      return 'Miss — overnight price momentum mean-reverted';
    }
    return 'Miss despite clean structural signal';
  }

  if (tension >= 0.25 || hasOpposingDrivers) {
    return `Cross-current tension (${tension.toFixed(2)}) — competing drivers`;
  }
  if (regime === 'geopolitics' || stability === 'volatile') {
    return 'Volatile geopolitical risk — prone to headline reversals';
  }
  if (regime === 'climate_supply') {
    return 'Persistent physical supply / climate driver';
  }
  if (regime === 'macro_policy') {
    return 'Macro / rate policy transmission';
  }
  return 'Price-momentum spillover';
}

function evaluateHorizon(
  subsequentBars: HistoryBar[],
  offsetIndex: number,
  baselinePrice: number,
  direction: 'up' | 'down'
): PredictionOutcome | undefined {
  if (subsequentBars.length <= offsetIndex || baselinePrice <= 0) {
    return undefined;
  }
  const bar = subsequentBars[offsetIndex];
  if (!bar || !Number.isFinite(bar.close) || bar.close <= 0) {
    return undefined;
  }
  const actualReturn = (bar.close - baselinePrice) / baselinePrice;
  const hit = direction === 'up' ? actualReturn > 0 : actualReturn < 0;
  return {
    evalDate: bar.date,
    evalPrice: bar.close,
    actualReturn,
    hit,
  };
}

function gradeAllRecords(
  records: PredictionRecord[],
  historySeries: Record<string, HistoryBar[]>,
  quotes?: Record<string, MarketQuote>
): PredictionRecord[] {
  const todayPt = getPacificDate();

  return records.map((rec) => {
    const next: PredictionRecord = { ...rec };
    const regime: DriverRegime = next.driverRegime ?? 'market_momentum';
    const quote = quotes?.[rec.nodeId];

    // True forward grading: compare latest market price strictly against entry baselinePrice
    if (
      quote &&
      Number.isFinite(quote.price) &&
      quote.price > 0 &&
      Number.isFinite(rec.baselinePrice) &&
      rec.baselinePrice > 0
    ) {
      const forwardReturn = (quote.price - rec.baselinePrice) / rec.baselinePrice;
      if (Math.abs(forwardReturn) > 1e-6) {
        const hit = next.direction === 'up' ? forwardReturn > 0 : forwardReturn < 0;
        next.outcome1d = {
          evalDate: todayPt,
          evalPrice: quote.price,
          actualReturn: forwardReturn,
          hit,
        };
        next.lastDailyGradedBarDate = todayPt;
      }
    }

    const bars = historySeries[rec.nodeId];
    if (bars && bars.length > 0) {
      const anchorDate = rec.baselineBarDate || rec.date;
      const subsequentBars = bars.filter((b) => b.date > anchorDate);

      if (!next.outcome1d && subsequentBars.length > 0) {
        const lastBar = subsequentBars[subsequentBars.length - 1];
        const prevIdx = bars.indexOf(lastBar) - 1;
        const prevClose = prevIdx >= 0 ? bars[prevIdx].close : rec.baselinePrice;
        if (Number.isFinite(lastBar.close) && lastBar.close > 0 && Number.isFinite(prevClose) && prevClose > 0) {
          const actualReturn = (lastBar.close - prevClose) / prevClose;
          const hit = next.direction === 'up' ? actualReturn > 0 : actualReturn < 0;
          next.outcome1d = {
            evalDate: lastBar.date,
            evalPrice: lastBar.close,
            actualReturn,
            hit,
          };
          next.lastDailyGradedBarDate = lastBar.date;
        }
      }

      if (!next.outcome5d && subsequentBars.length > 0) {
        const out5 = evaluateHorizon(subsequentBars, 4, rec.baselinePrice, rec.direction);
        if (out5) next.outcome5d = out5;
      }
      if (!next.outcome20d && subsequentBars.length > 0) {
        const out20 = evaluateHorizon(subsequentBars, 19, rec.baselinePrice, rec.direction);
        if (out20) next.outcome20d = out20;
      }
    }

    next.skewNote = computeSkewNote({
      tension: next.tensionAtCall ?? 0,
      regime,
      stability: next.stability ?? 'moderate',
      breakdown: next.driverBreakdown ?? [],
      outcome1d: next.outcome1d,
      outcome5d: next.outcome5d,
    });

    return next;
  });
}

function computeHorizonStats(
  records: PredictionRecord[],
  picker: (r: PredictionRecord) => PredictionOutcome | undefined
): HorizonStats {
  let gradedCount = 0;
  let hits = 0;
  let alignedReturnSum = 0;

  for (const r of records) {
    const out = picker(r);
    if (!out) continue;
    gradedCount++;
    if (out.hit) hits++;
    alignedReturnSum += r.direction === 'up' ? out.actualReturn : -out.actualReturn;
  }

  return {
    gradedCount,
    hits,
    hitRate: gradedCount > 0 ? hits / gradedCount : null,
    avgAlignedReturn: gradedCount > 0 ? alignedReturnSum / gradedCount : null,
  };
}

function computeRegimeStats(
  records: PredictionRecord[],
  regime: DriverRegime
): RegimeStats {
  const subset = records.filter(
    (r) => (r.driverRegime ?? 'market_momentum') === regime
  );
  const d5 = computeHorizonStats(subset, (r) => r.outcome5d);
  if (d5.gradedCount > 0) {
    return {
      ...d5,
      totalLogged: subset.length,
      horizonLabel: '5D',
    };
  }
  const d1 = computeHorizonStats(subset, (r) => r.outcome1d);
  return {
    ...d1,
    totalLogged: subset.length,
    horizonLabel: '1D',
  };
}

function computeByDriverStats(
  records: PredictionRecord[],
  calibration?: CalibrationState | null
): DriverAccuracyStat[] {
  const map = new Map<
    string,
    { label: string; gradedCount: number; hits: number }
  >();

  for (const rec of records) {
    const out = rec.outcome5d ?? rec.outcome1d;
    const primaryDriver = rec.driverBreakdown?.[0];
    const driverId = primaryDriver?.nodeId ?? rec.topDriver;
    const label = primaryDriver?.label ?? rec.topDriver;
    if (!driverId) continue;

    const cur = map.get(driverId) ?? { label, gradedCount: 0, hits: 0 };
    if (out) {
      cur.gradedCount += 1;
      if (out.hit) cur.hits += 1;
    }
    map.set(driverId, cur);
  }

  const drvMults = calibration?.driverMultipliers ?? {};

  return Array.from(map.entries())
    .map(([driverNodeId, s]) => ({
      driverNodeId,
      label: s.label,
      gradedCount: s.gradedCount,
      hits: s.hits,
      hitRate: s.gradedCount > 0 ? s.hits / s.gradedCount : null,
      multiplier: drvMults[driverNodeId] ?? 1,
    }))
    .filter((s) => s.gradedCount > 0)
    .sort((a, b) => b.gradedCount - a.gradedCount);
}

export function buildScorecardSummary(
  records: PredictionRecord[],
  updatedAt: string,
  calibration?: CalibrationState | null
): ScorecardSummary {
  const sorted = [...records].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return Math.abs(b.predictedImpact) - Math.abs(a.predictedImpact);
  });

  return {
    updatedAt,
    totalLogged: sorted.length,
    horizons: {
      d1: computeHorizonStats(sorted, (r) => r.outcome1d),
      d5: computeHorizonStats(sorted, (r) => r.outcome5d),
      d20: computeHorizonStats(sorted, (r) => r.outcome20d),
    },
    byRegime: {
      geopolitics: computeRegimeStats(sorted, 'geopolitics'),
      climate_supply: computeRegimeStats(sorted, 'climate_supply'),
      macro_policy: computeRegimeStats(sorted, 'macro_policy'),
      market_momentum: computeRegimeStats(sorted, 'market_momentum'),
    },
    byDriver: computeByDriverStats(sorted, calibration),
    calibration: calibration ?? undefined,
    records: sorted,
  };
}

export async function logAndGradePredictions(
  quotes: Record<string, MarketQuote>,
  activeShocks: DetectedShock[],
  source: 'agent' | 'auto',
  calibrationOverride?: CalibrationState | null
): Promise<ScorecardSummary> {
  await mkdir(DATA_DIR, { recursive: true });

  const existing = await readJsonSafe<PredictionsLogFile>(PREDICTIONS_LOG_PATH);
  const historyCache = await readJsonSafe<HistoryCache>(HISTORY_CACHE_PATH);
  const historySeries = historyCache?.series ?? {};
  const calibration =
    calibrationOverride !== undefined ? calibrationOverride : await loadCalibration();
  const calibratedEdges = applyCalibrationToEdges(SEED_EDGES, calibration);

  const nodeMap = new Map(SEED_NODES.map((n) => [n.id, n]));
  const sim = propagateShocks(
    SEED_NODES,
    calibratedEdges,
    activeShocks
      .filter((s) => s.enabled)
      .map((s) => ({ nodeId: s.nodeId, magnitude: s.magnitude })),
    { horizonDays: 90, maxDepth: 5, damping: 0.65 }
  );

  const todayPt = getPacificDate();
  const nowIso = new Date().toISOString();
  const openByNode = new Map<string, PredictionRecord>();

  // Keep strictly 1 row per nodeId (newest active call)
  const priorRecords = [...(existing?.records ?? [])].sort((a, b) => {
    const aClosed = a.closedReason === 'direction_flipped' ? 1 : 0;
    const bClosed = b.closedReason === 'direction_flipped' ? 1 : 0;
    if (aClosed !== bClosed) return aClosed - bClosed;
    return (b.lastUpdatedAt ?? b.date).localeCompare(a.lastUpdatedAt ?? a.date);
  });

  for (const rec of priorRecords) {
    if (rec.closedReason === 'direction_flipped') continue;
    if (!isTradeableTicker(rec.ticker)) continue;
    if (!openByNode.has(rec.nodeId)) {
      openByNode.set(rec.nodeId, rec);
    }
  }

  for (const [nodeId, quote] of Object.entries(quotes)) {
    const impact = sim.nodeImpacts[nodeId];
    const node = nodeMap.get(nodeId);
    if (!impact || !node) continue;
    if (!isTradeableTicker(quote.ticker)) continue;
    if (impact.isShocked || Math.abs(impact.netImpact) < MIN_LOG_IMPACT) continue;
    if (!Number.isFinite(quote.price) || quote.price <= 0) continue;

    const prev = openByNode.get(nodeId);
    const bars = historySeries[nodeId];
    const latestBarDate =
      bars && bars.length > 0 ? bars[bars.length - 1].date : todayPt;

    const breakdown = buildDriverBreakdown(impact, nodeMap);
    const topOriginId = breakdown[0]?.nodeId ?? impact.topPaths[0]?.nodeIds[0];
    const topOriginNode = topOriginId ? nodeMap.get(topOriginId) : undefined;
    const topDriver = topOriginNode?.label ?? topOriginId ?? 'Multi-driver';
    const { regime, stability } = classifyDriverRegime(topOriginNode);
    const tensionAtCall = Number(impact.tension.toFixed(3));
    const newDirection: 'up' | 'down' = impact.netImpact > 0 ? 'up' : 'down';
    const newImpact = impact.netImpact;

    const skewNote = computeSkewNote({
      tension: tensionAtCall,
      regime,
      stability,
      breakdown,
      outcome1d: prev?.outcome1d,
      outcome5d: prev?.outcome5d,
    });

    if (prev) {
      const adjustments: PredictionAdjustment[] = [...(prev.adjustments ?? [])];
      const rawDirFlipped = prev.direction !== newDirection;
      // Flip hysteresis: only flip direction if conviction crosses >= 15%
      const dirFlipped = rawDirFlipped && Math.abs(newImpact) >= 0.15;
      const effectiveDirection = rawDirFlipped && !dirFlipped ? prev.direction : newDirection;
      const effectiveImpact = rawDirFlipped && !dirFlipped ? prev.predictedImpact : newImpact;
      const magChanged = Math.abs(effectiveImpact - prev.predictedImpact) >= 0.08;
      const driverChanged = prev.topDriver !== topDriver;
      const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)}%`;

      if (dirFlipped || prev.outcome20d) {
        const note = dirFlipped
          ? `Flipped ${prev.direction.toUpperCase()} (${fmtPct(prev.predictedImpact)}) → ${newDirection.toUpperCase()} (${fmtPct(newImpact)}) on ${topDriver}`
          : `New 20D cycle started (${fmtPct(newImpact)} via ${topDriver})`;

        adjustments.push({
          timestamp: nowIso,
          date: todayPt,
          prevImpact: prev.predictedImpact,
          newImpact,
          prevDirection: prev.direction,
          newDirection,
          note,
        });

        openByNode.set(nodeId, {
          id: nodeId,
          date: todayPt,
          baselineBarDate: latestBarDate,
          nodeId,
          label: node.label,
          ticker: quote.ticker,
          category: node.category,
          direction: newDirection,
          predictedImpact: newImpact,
          topDriver,
          driverRegime: regime,
          stability,
          tensionAtCall,
          driverBreakdown: breakdown,
          skewNote: computeSkewNote({
            tension: tensionAtCall,
            regime,
            stability,
            breakdown,
          }),
          lastUpdatedAt: nowIso,
          adjustments: adjustments.slice(-10),
          baselinePrice: quote.price,
          source,
        });
      } else {
        if (magChanged || driverChanged) {
          const note = driverChanged
            ? `Driver shifted to ${topDriver} (${fmtPct(prev.predictedImpact)} → ${fmtPct(effectiveImpact)})`
            : `Magnitude adjusted ${fmtPct(prev.predictedImpact)} → ${fmtPct(effectiveImpact)} (${topDriver})`;

          adjustments.push({
            timestamp: nowIso,
            date: todayPt,
            prevImpact: prev.predictedImpact,
            newImpact: effectiveImpact,
            prevDirection: prev.direction,
            newDirection: effectiveDirection,
            note,
          });
        }

        openByNode.set(nodeId, {
          ...prev,
          id: nodeId,
          direction: effectiveDirection,
          predictedImpact: effectiveImpact,
          topDriver,
          driverRegime: regime,
          stability,
          tensionAtCall,
          driverBreakdown: breakdown,
          skewNote,
          lastUpdatedAt: nowIso,
          adjustments: adjustments.slice(-10),
          source,
        });
      }
    } else {
      openByNode.set(nodeId, {
        id: nodeId,
        date: todayPt,
        baselineBarDate: latestBarDate,
        nodeId,
        label: node.label,
        ticker: quote.ticker,
        category: node.category,
        direction: newDirection,
        predictedImpact: newImpact,
        topDriver,
        driverRegime: regime,
        stability,
        tensionAtCall,
        driverBreakdown: breakdown,
        skewNote,
        lastUpdatedAt: nowIso,
        adjustments: [],
        baselinePrice: quote.price,
        source,
      });
    }
  }

  const allRecords = gradeAllRecords(
    Array.from(openByNode.values()),
    historySeries,
    quotes
  );
  allRecords.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return Math.abs(b.predictedImpact) - Math.abs(a.predictedImpact);
  });

  if (allRecords.length > MAX_RECORDS) {
    allRecords.length = MAX_RECORDS;
  }

  const updatedAt = new Date().toISOString();
  const logFile: PredictionsLogFile = {
    updatedAt,
    records: allRecords,
  };

  await writeFile(PREDICTIONS_LOG_PATH, JSON.stringify(logFile, null, 2), 'utf-8');
  return buildScorecardSummary(allRecords, updatedAt, calibration);
}

export async function getScorecardSummary(): Promise<ScorecardSummary> {
  const existing = await readJsonSafe<PredictionsLogFile>(PREDICTIONS_LOG_PATH);
  const historyCache = await readJsonSafe<HistoryCache>(HISTORY_CACHE_PATH);
  const snapshot = await readJsonSafe<{ quotes?: Record<string, MarketQuote> }>(DAILY_SNAPSHOT_PATH);
  const calibration = await loadCalibration();
  if (!existing) {
    return buildScorecardSummary([], new Date().toISOString(), calibration);
  }
  const tradeableRecords = existing.records.filter((r) => isTradeableTicker(r.ticker));
  const graded = gradeAllRecords(
    tradeableRecords,
    historyCache?.series ?? {},
    snapshot?.quotes
  );
  return buildScorecardSummary(graded, existing.updatedAt, calibration);
}
