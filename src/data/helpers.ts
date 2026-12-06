import type { CausalEdge, CausalNode, ConfidenceLevel, LagBucket, NodeCategory } from '../types/graph';

export interface DomainPack {
  nodes: CausalNode[];
  edges: CausalEdge[];
}

export function n(
  id: string,
  label: string,
  category: NodeCategory,
  subcategory: string,
  region: string,
  opts?: { ticker?: string; unit?: string; baselineVolatility?: number; tags?: string[] }
): CausalNode {
  return {
    id,
    label,
    category,
    subcategory,
    region,
    ticker: opts?.ticker,
    unit: opts?.unit,
    baselineVolatility: opts?.baselineVolatility,
    tags: opts?.tags ?? [],
  };
}

const LAG_DAYS: Record<LagBucket, 1 | 21 | 90 | 180> = {
  immediate: 1,
  weeks: 21,
  months: 90,
  quarters: 180,
};

export function e(
  source: string,
  target: string,
  polarity: 1 | -1,
  strength: number,
  lag: LagBucket,
  confidence: ConfidenceLevel,
  mechanism: string
): CausalEdge {
  return {
    id: `${source}__${target}`,
    source,
    target,
    polarity,
    strength,
    lag,
    lagDays: LAG_DAYS[lag],
    confidence,
    mechanism,
  };
}
