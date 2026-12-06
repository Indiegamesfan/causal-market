import { describe, expect, it } from 'vitest';
import type { CausalEdge, CausalNode, MarketQuote, NodeImpact } from '../../types/graph';
import { computeDivergence } from '../divergence';
import { findCausalPaths } from '../pathfinder';
import { propagateShocks } from '../propagate';

function makeNode(id: string, category: CausalNode['category'] = 'driver'): CausalNode {
  return {
    id,
    label: id,
    category,
    subcategory: 'Test',
    region: 'Global',
    tags: [],
  };
}

function makeEdge(
  source: string,
  target: string,
  polarity: 1 | -1,
  strength: number,
  lag: CausalEdge['lag'] = 'immediate'
): CausalEdge {
  const lagDaysMap: Record<CausalEdge['lag'], 1 | 21 | 90 | 180> = {
    immediate: 1,
    weeks: 21,
    months: 90,
    quarters: 180,
  };
  return {
    id: `${source}__${target}`,
    source,
    target,
    polarity,
    strength,
    lag,
    lagDays: lagDaysMap[lag],
    confidence: 'high',
    mechanism: `${source} affects ${target}`,
  };
}

function makeQuote(nodeId: string, zScore: number): MarketQuote {
  return {
    ticker: 'TEST',
    nodeId,
    name: nodeId,
    price: 100,
    prevClose: 100,
    pctChange: zScore * 0.01,
    zScore,
    volatility60d: 0.01,
    sessionStatus: 'live',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

describe('propagateShocks', () => {
  it('applies damping and polarity accurately across multi-hop chains', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c')];
    const edges = [makeEdge('a', 'b', -1, 0.8), makeEdge('b', 'c', -1, 0.5)];

    const res = propagateShocks(nodes, edges, [{ nodeId: 'a', magnitude: 1.0 }], {
      damping: 0.8,
    });

    // Hop 1: 1.0 * (-1) * 0.8 * 0.8 = -0.64
    expect(res.nodeImpacts.b.rawSum).toBeCloseTo(-0.64, 6);
    expect(res.nodeImpacts.b.netImpact).toBeCloseTo(Math.tanh(-0.64), 6);
    expect(res.nodeImpacts.b.minHop).toBe(1);

    // Hop 2: (-0.64) * (-1) * 0.5 * 0.8 = +0.256
    expect(res.nodeImpacts.c.rawSum).toBeCloseTo(0.256, 6);
    expect(res.nodeImpacts.c.netImpact).toBeCloseTo(Math.tanh(0.256), 6);
    expect(res.nodeImpacts.c.minHop).toBe(2);
    expect(res.nodeImpacts.c.tension).toBeCloseTo(0, 6);
  });

  it('applies tanh saturation when multiple reinforcing paths converge', () => {
    const nodes = [makeNode('src'), makeNode('m1'), makeNode('m2'), makeNode('m3'), makeNode('dst')];
    const edges = [
      makeEdge('src', 'm1', 1, 1.0),
      makeEdge('src', 'm2', 1, 1.0),
      makeEdge('src', 'm3', 1, 1.0),
      makeEdge('m1', 'dst', 1, 1.0),
      makeEdge('m2', 'dst', 1, 1.0),
      makeEdge('m3', 'dst', 1, 1.0),
    ];

    const res = propagateShocks(nodes, edges, [{ nodeId: 'src', magnitude: 1.0 }], {
      damping: 0.9,
    });

    // Each 2-hop path contributes 1.0 * 0.9 * 0.9 = 0.81 -> rawSum = 2.43
    expect(res.nodeImpacts.dst.rawSum).toBeCloseTo(2.43, 6);
    expect(res.nodeImpacts.dst.netImpact).toBeCloseTo(Math.tanh(2.43), 6);
    expect(res.nodeImpacts.dst.netImpact).toBeLessThan(1);
    expect(res.nodeImpacts.dst.netImpact).toBeGreaterThan(0.95);
    expect(res.nodeImpacts.dst.tension).toBeCloseTo(0, 6);
  });

  it('computes tension score when opposing causal paths collide', () => {
    const nodes = [makeNode('src'), makeNode('bull'), makeNode('bear'), makeNode('dst')];
    const edges = [
      makeEdge('src', 'bull', 1, 1.0),
      makeEdge('src', 'bear', 1, 1.0),
      makeEdge('bull', 'dst', 1, 0.9),
      makeEdge('bear', 'dst', -1, 0.5),
    ];

    const res = propagateShocks(nodes, edges, [{ nodeId: 'src', magnitude: 1.0 }], {
      damping: 0.8,
    });

    // bull -> dst: +0.8 * 0.9 * 0.8 = +0.576
    // bear -> dst: +0.8 * (-0.5) * 0.8 = -0.320
    const expectedRaw = 0.576 - 0.32;
    const expectedAbs = 0.576 + 0.32;
    expect(res.nodeImpacts.dst.rawSum).toBeCloseTo(expectedRaw, 6);
    expect(res.nodeImpacts.dst.absSum).toBeCloseTo(expectedAbs, 6);
    expect(res.nodeImpacts.dst.tension).toBeCloseTo(expectedAbs - Math.abs(expectedRaw), 6);
    expect(res.nodeImpacts.dst.tension).toBeCloseTo(0.64, 6);
  });

  it('prevents infinite feedback loops and simple-path cycles', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c')];
    const edges = [
      makeEdge('a', 'b', 1, 0.9),
      makeEdge('b', 'c', 1, 0.9),
      makeEdge('c', 'a', 1, 0.9),
      makeEdge('b', 'a', 1, 0.9),
    ];

    const res = propagateShocks(nodes, edges, [{ nodeId: 'a', magnitude: 1.0 }], {
      maxDepth: 7,
      damping: 0.8,
    });

    // 'a' is the root of every simple path, so visited blocks returning to 'a'
    expect(res.nodeImpacts.a.rawSum).toBeCloseTo(1.0, 6);
    expect(res.nodeImpacts.a.topPaths).toHaveLength(0);
    expect(res.nodeImpacts.b.rawSum).toBeCloseTo(0.72, 6);
    expect(res.nodeImpacts.c.rawSum).toBeCloseTo(0.72 * 0.72, 6);
  });

  it('filters causal paths exceeding horizonDays based on cumulative lagDays', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c'), makeNode('d')];
    const edges = [
      makeEdge('a', 'b', 1, 0.8, 'immediate'), // 1 day
      makeEdge('b', 'c', 1, 0.8, 'weeks'), // +21 = 22 days
      makeEdge('c', 'd', 1, 0.8, 'months'), // +90 = 112 days
    ];

    const shortHorizon = propagateShocks(nodes, edges, [{ nodeId: 'a', magnitude: 1.0 }], {
      horizonDays: 7,
    });
    expect(shortHorizon.nodeImpacts.b.netImpact).toBeGreaterThan(0);
    expect(shortHorizon.nodeImpacts.c.rawSum).toBe(0);
    expect(shortHorizon.nodeImpacts.d.rawSum).toBe(0);

    const medHorizon = propagateShocks(nodes, edges, [{ nodeId: 'a', magnitude: 1.0 }], {
      horizonDays: 30,
    });
    expect(medHorizon.nodeImpacts.c.netImpact).toBeGreaterThan(0);
    expect(medHorizon.nodeImpacts.d.rawSum).toBe(0);

    const noLimit = propagateShocks(nodes, edges, [{ nodeId: 'a', magnitude: 1.0 }], {
      horizonDays: null,
    });
    expect(noLimit.nodeImpacts.d.netImpact).toBeGreaterThan(0);
  });
});

describe('findCausalPaths', () => {
  it('returns simple paths ranked by absolute contribution descending', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c'), makeNode('d')];
    const edges = [
      makeEdge('a', 'b', 1, 0.5, 'immediate'),
      makeEdge('b', 'd', 1, 0.5, 'immediate'), // 0.5*0.8 * 0.5*0.8 = 0.16
      makeEdge('a', 'c', 1, 0.9, 'weeks'),
      makeEdge('c', 'd', -1, 0.9, 'weeks'), // 0.9*0.8 * (-0.9)*0.8 = -0.5184
      makeEdge('d', 'a', 1, 0.9, 'immediate'), // cycle back should be ignored
    ];

    const paths = findCausalPaths(nodes, edges, 'a', 'd', 5, 0.8);
    expect(paths).toHaveLength(2);
    expect(paths[0].nodeIds).toEqual(['a', 'c', 'd']);
    expect(paths[0].contribution).toBeCloseTo(-0.5184, 6);
    expect(paths[0].cumulativeLagDays).toBe(42);
    expect(paths[1].nodeIds).toEqual(['a', 'b', 'd']);
    expect(paths[1].contribution).toBeCloseTo(0.16, 6);
  });

  it('returns empty array for same source/target or unknown node IDs', () => {
    const nodes = [makeNode('a'), makeNode('b')];
    const edges = [makeEdge('a', 'b', 1, 0.8)];

    expect(findCausalPaths(nodes, edges, 'a', 'a')).toEqual([]);
    expect(findCausalPaths(nodes, edges, 'a', 'missing')).toEqual([]);
  });
});

describe('computeDivergence', () => {
  const makeImpact = (netImpact: number): NodeImpact => ({
    nodeId: 'idx_test',
    isShocked: false,
    directShock: 0,
    rawSum: netImpact,
    absSum: Math.abs(netImpact),
    netImpact,
    tension: 0,
    minHop: 2,
    topPaths: [],
  });

  it('returns neutral when impact is minimal or quote is missing', () => {
    expect(computeDivergence(makeImpact(0.03), makeQuote('idx_test', 0.2)).status).toBe('neutral');
    expect(computeDivergence(makeImpact(0.5), undefined).status).toBe('neutral');
  });

  it('identifies lag_opportunity when causal signal is strong but price has not moved', () => {
    const div = computeDivergence(makeImpact(0.45), makeQuote('idx_test', 0.15));
    expect(div.status).toBe('lag_opportunity');
    expect(div.label).toBe('Unpriced Upside Lag');
  });

  it('identifies contrarian when market moves sharply opposite to predicted direction', () => {
    const div = computeDivergence(makeImpact(-0.45), makeQuote('idx_test', 1.6));
    expect(div.status).toBe('contrarian');
    expect(div.label).toBe('Moving Up vs Bearish Model');
  });

  it('identifies aligned when market moves meaningfully in the predicted direction', () => {
    const div = computeDivergence(makeImpact(0.45), makeQuote('idx_test', 1.4));
    expect(div.status).toBe('aligned');
    expect(div.label).toBe('Pricing In');
  });
});
