export type NodeCategory = 'driver' | 'commodity' | 'macro' | 'sector' | 'index';

export type LagBucket = 'immediate' | 'weeks' | 'months' | 'quarters';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface CausalNode {
  id: string;
  label: string;
  category: NodeCategory;
  subcategory: string;
  region: string;
  ticker?: string;
  unit?: string;
  baselineVolatility?: number;
  tags: string[];
}

export interface CausalEdge {
  id: string;
  source: string;
  target: string;
  polarity: 1 | -1;
  strength: number; // 0..1 elasticity
  lag: LagBucket;
  lagDays: 1 | 21 | 90 | 180;
  confidence: ConfidenceLevel;
  mechanism: string;
}

export interface Shock {
  nodeId: string;
  magnitude: number; // -1..+1 (-100% to +100%)
}

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  shocks: Shock[];
  horizonDays?: number | null;
}

export interface CausalPathStep {
  edgeId: string;
  sourceId: string;
  targetId: string;
  polarity: 1 | -1;
  strength: number;
  lagDays: number;
  mechanism: string;
}

export interface CausalPath {
  nodeIds: string[];
  edgeIds: string[];
  steps: CausalPathStep[];
  contribution: number; // signed raw signal arriving at target
  cumulativeLagDays: number;
  hops: number;
}

export interface NodeImpact {
  nodeId: string;
  isShocked: boolean;
  directShock: number;
  rawSum: number;
  absSum: number;
  netImpact: number; // tanh(rawSum), in (-1, +1)
  tension: number; // absSum - |rawSum|, >= 0
  minHop: number; // 0 for directly shocked, 1+ for downstream
  topPaths: CausalPath[];
}

export interface SimulationConfig {
  maxDepth?: number;
  damping?: number;
  minSignal?: number;
  horizonDays?: number | null;
}

export interface SimulationResult {
  nodeImpacts: Record<string, NodeImpact>;
  edgeSignals: Record<string, number>;
  activeNodeIds: string[];
  activeEdgeIds: string[];
}

// --- Live Morning Briefing, Historical Calibration & Divergence Types ---

export type SessionStatus = 'live' | 'closed' | 'yesterday';

export interface MarketQuote {
  ticker: string;
  nodeId: string;
  name: string;
  price: number;
  prevClose: number;
  pctChange: number; // e.g. 0.025 for +2.5%
  zScore: number; // today's move / 60d daily vol
  volatility60d: number; // daily std dev (fraction, e.g. 0.015 = 1.5%)
  sessionStatus: SessionStatus;
  updatedAt: string;
}

export interface HistoricalLeadLag {
  sourceId: string;
  targetId: string;
  sourceTicker: string;
  targetTicker: string;
  sampleSize: number;
  thresholdSigma: number;
  avgReturn1d: number;
  avgReturn5d: number;
  avgReturn20d: number;
  hitRate5d: number; // 0..1 fraction moving in expected causal direction
}

export interface NewsItem {
  id: string;
  title: string;
  summary?: string;
  link: string;
  source: string;
  pubDate: string;
  matchedNodeId?: string;
  polarity?: 1 | -1;
  severity?: number;
}

export type ShockSource = 'market' | 'news' | 'agent' | 'manual';

export interface DetectedShock {
  id: string;
  nodeId: string;
  magnitude: number; // -1..+1
  source: ShockSource;
  label: string;
  reason: string;
  url?: string;
  enabled: boolean;
}

export interface AgentBriefing {
  generatedAt: string;
  summary: string;
  shocks: DetectedShock[];
}

export interface FeedStatus {
  marketCount: number;
  marketErrors: number;
  rssCount: number;
  rssErrors: number;
  historyBackfilledAt: string | null;
}

export interface CalibrationState {
  updatedAt: string;
  regimeMultipliers: Record<DriverRegime, number>;
  edgeMultipliers: Record<string, number>;
  driverMultipliers?: Record<string, number>;
  adjustedEdgeCount: number;
  summaryNote: string;
}

export interface DailyBriefingPayload {
  generatedAt: string;
  briefingSource: 'agent' | 'auto' | 'cached' | 'offline';
  agentSummary: string | null;
  quotes: Record<string, MarketQuote>; // keyed by nodeId
  leadLagStats: HistoricalLeadLag[];
  news: NewsItem[];
  detectedShocks: DetectedShock[];
  feedStatus: FeedStatus;
  calibration?: CalibrationState;
}

export type DivergenceStatus = 'lag_opportunity' | 'aligned' | 'contrarian' | 'neutral';

export interface DivergenceInfo {
  status: DivergenceStatus;
  gap: number; // predictedDirection - actualZ normalized
  label: string;
}

export type DriverRegime =
  | 'geopolitics'
  | 'climate_supply'
  | 'macro_policy'
  | 'market_momentum';

export type DriverStability = 'volatile' | 'moderate' | 'persistent';

export interface DriverContribution {
  nodeId: string;
  label: string;
  contribution: number;
  regime: DriverRegime;
}

export interface PredictionOutcome {
  evalDate: string; // YYYY-MM-DD
  evalPrice: number;
  actualReturn: number; // fraction e.g. 0.021 = +2.1%
  hit: boolean;
}

export interface PredictionAdjustment {
  timestamp: string;
  date: string; // YYYY-MM-DD (America/Los_Angeles)
  prevImpact: number;
  newImpact: number;
  prevDirection: 'up' | 'down';
  newDirection: 'up' | 'down';
  note: string;
}

export interface PredictionRecord {
  id: string; // `${date}__${nodeId}`
  date: string; // YYYY-MM-DD (America/Los_Angeles)
  baselineBarDate: string; // YYYY-MM-DD of latest cached price bar at logging time
  nodeId: string;
  label: string;
  ticker: string;
  category: NodeCategory;
  direction: 'up' | 'down';
  predictedImpact: number; // netImpact in (-1, 1)
  topDriver: string;
  driverRegime?: DriverRegime;
  stability?: DriverStability;
  tensionAtCall?: number;
  driverBreakdown?: DriverContribution[];
  skewNote?: string;
  lastUpdatedAt?: string;
  lastDailyGradedBarDate?: string;
  adjustments?: PredictionAdjustment[];
  closedReason?: '20d_complete' | 'direction_flipped';
  baselinePrice: number;
  source: 'agent' | 'auto';
  outcome1d?: PredictionOutcome;
  outcome5d?: PredictionOutcome;
  outcome20d?: PredictionOutcome;
}

export interface HorizonStats {
  gradedCount: number;
  hits: number;
  hitRate: number | null; // 0..1
  avgAlignedReturn: number | null; // return signed in predicted direction
}

export interface RegimeStats extends HorizonStats {
  totalLogged: number;
  horizonLabel: '5D' | '1D';
}

export interface DriverAccuracyStat {
  driverNodeId: string;
  label: string;
  gradedCount: number;
  hits: number;
  hitRate: number | null;
  multiplier: number;
}

export interface ScorecardSummary {
  updatedAt: string;
  totalLogged: number;
  horizons: {
    d1: HorizonStats;
    d5: HorizonStats;
    d20: HorizonStats;
  };
  byRegime: Record<DriverRegime, RegimeStats>;
  byDriver?: DriverAccuracyStat[];
  calibration?: CalibrationState;
  records: PredictionRecord[];
}
