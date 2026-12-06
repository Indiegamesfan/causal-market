import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SEED_EDGES } from '../src/data';
import type {
  CalibrationState,
  DriverRegime,
  HistoricalLeadLag,
  ScorecardSummary,
} from '../src/types/graph';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const CALIBRATION_PATH = path.join(DATA_DIR, 'calibration.json');

const REGIMES: DriverRegime[] = [
  'geopolitics',
  'climate_supply',
  'macro_policy',
  'market_momentum',
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export async function loadCalibration(): Promise<CalibrationState | null> {
  try {
    const raw = await readFile(CALIBRATION_PATH, 'utf-8');
    return JSON.parse(raw) as CalibrationState;
  } catch {
    return null;
  }
}

export async function computeAndSaveCalibration(
  leadLagStats: HistoricalLeadLag[],
  scorecard?: ScorecardSummary | null
): Promise<CalibrationState> {
  await mkdir(DATA_DIR, { recursive: true });

  const seedEdgeIds = new Set(SEED_EDGES.map((e) => e.id));
  const edgeMultipliers: Record<string, number> = {};

  for (const stat of leadLagStats) {
    if (stat.sampleSize < 8) continue;
    const edgeId = `${stat.sourceId}__${stat.targetId}`;
    if (!seedEdgeIds.has(edgeId)) continue;

    const rawMult = 1 + (stat.hitRate5d - 0.5) * 0.8;
    const bounded = Number(clamp(rawMult, 0.7, 1.25).toFixed(3));
    if (Math.abs(bounded - 1) >= 0.01) {
      edgeMultipliers[edgeId] = bounded;
    }
  }

  const regimeMultipliers: Record<DriverRegime, number> = {
    geopolitics: 1,
    climate_supply: 1,
    macro_policy: 1,
    market_momentum: 1,
  };

  let calibratedRegimeCount = 0;
  for (const regime of REGIMES) {
    const rStats = scorecard?.byRegime?.[regime];
    if (rStats && rStats.gradedCount >= 10 && rStats.hitRate !== null) {
      const rawRegimeMult = 1 + (rStats.hitRate - 0.5) * 0.8;
      regimeMultipliers[regime] = Number(clamp(rawRegimeMult, 0.75, 1.15).toFixed(3));
      calibratedRegimeCount++;
    }
  }

  // Per-driver live learning multipliers
  const driverMultipliers: Record<string, number> = {};
  const driverAcc = new Map<string, { hits: number; graded: number }>();

  for (const rec of scorecard?.records ?? []) {
    const out = rec.outcome5d ?? rec.outcome1d;
    const primaryDriverId = rec.driverBreakdown?.[0]?.nodeId;
    if (!out || !primaryDriverId) continue;
    const entry = driverAcc.get(primaryDriverId) ?? { hits: 0, graded: 0 };
    entry.graded += 1;
    if (out.hit) entry.hits += 1;
    driverAcc.set(primaryDriverId, entry);
  }

  let dampenedDrivers = 0;
  let boostedDrivers = 0;
  for (const [driverId, stats] of driverAcc.entries()) {
    if (stats.graded < 3) continue;
    const rate = stats.hits / stats.graded;
    if (rate < 0.4) {
      const mult = Number(clamp(0.55 + rate * 0.5, 0.55, 0.75).toFixed(3));
      driverMultipliers[driverId] = mult;
      dampenedDrivers++;
    } else if (rate >= 0.65) {
      const mult = Number(clamp(1 + (rate - 0.65) * 0.4, 1.02, 1.15).toFixed(3));
      driverMultipliers[driverId] = mult;
      boostedDrivers++;
    }
  }

  const adjustedEdgeCount = Object.keys(edgeMultipliers).length;
  const driverCount = Object.keys(driverMultipliers).length;
  const regimeNote =
    calibratedRegimeCount > 0
      ? `${calibratedRegimeCount} regime multiplier(s)`
      : 'regimes neutral (<10 graded)';
  const driverNote =
    driverCount > 0
      ? `${dampenedDrivers} driver(s) dampened, ${boostedDrivers} boosted`
      : 'per-driver weights neutral';

  const summaryNote = `Calibrated ${adjustedEdgeCount} edges (2y lead-lag), ${regimeNote}, ${driverNote}.`;

  const state: CalibrationState = {
    updatedAt: new Date().toISOString(),
    regimeMultipliers,
    edgeMultipliers,
    driverMultipliers,
    adjustedEdgeCount,
    summaryNote,
  };

  await writeFile(CALIBRATION_PATH, JSON.stringify(state, null, 2), 'utf-8');
  return state;
}
