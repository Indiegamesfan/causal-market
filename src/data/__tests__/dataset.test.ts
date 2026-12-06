import { describe, expect, it } from 'vitest';
import { findCausalPaths } from '../../engine/pathfinder';
import { propagateShocks } from '../../engine/propagate';
import { CausalEdgeSchema, CausalNodeSchema } from '../../types/schema';
import { SCENARIO_PRESETS, SEED_EDGES, SEED_NODES } from '../index';

describe('CausalMarket Knowledge Graph Dataset', () => {
  it('contains >= 180 nodes and >= 380 edges with valid schemas', () => {
    expect(SEED_NODES.length).toBeGreaterThanOrEqual(180);
    expect(SEED_EDGES.length).toBeGreaterThanOrEqual(380);

    for (const node of SEED_NODES) {
      expect(() => CausalNodeSchema.parse(node)).not.toThrow();
    }
    for (const edge of SEED_EDGES) {
      expect(() => CausalEdgeSchema.parse(edge)).not.toThrow();
    }
  });

  it('has zero duplicate node IDs, zero duplicate edge IDs, and zero duplicate (source, target) pairs', () => {
    const nodeIds = new Set<string>();
    for (const node of SEED_NODES) {
      expect(nodeIds.has(node.id), `Duplicate node ID: ${node.id}`).toBe(false);
      nodeIds.add(node.id);
    }

    const edgeIds = new Set<string>();
    const edgePairs = new Set<string>();
    for (const edge of SEED_EDGES) {
      expect(edgeIds.has(edge.id), `Duplicate edge ID: ${edge.id}`).toBe(false);
      edgeIds.add(edge.id);

      const pair = `${edge.source}->${edge.target}`;
      expect(edgePairs.has(pair), `Duplicate (source, target) pair: ${pair}`).toBe(false);
      edgePairs.add(pair);
    }
  });

  it('has zero dangling edge references and zero self-loops', () => {
    const nodeIds = new Set(SEED_NODES.map((n) => n.id));
    for (const edge of SEED_EDGES) {
      expect(nodeIds.has(edge.source), `Dangling edge source: ${edge.source} in ${edge.id}`).toBe(true);
      expect(nodeIds.has(edge.target), `Dangling edge target: ${edge.target} in ${edge.id}`).toBe(true);
      expect(edge.source).not.toBe(edge.target);
    }
  });

  it('includes all required core node IDs across techIndustrial, macroFx, and indices', () => {
    const nodeIds = new Set(SEED_NODES.map((n) => n.id));
    const requiredIds = [
      // techIndustrial
      'drv_taiwan_fab_bottleneck',
      'drv_korea_hbm_memory',
      'drv_eu_lithography',
      'drv_ai_datacenter_power',
      'drv_hyperscaler_capex',
      'sec_semis_equipment',
      'sec_cloud_ai',
      'sec_autos_evs',
      'sec_airlines',
      'sec_defense_aerospace',
      'sec_eu_chemicals',
      'sec_industrial_machinery',
      // macroFx
      'mac_fed_rate',
      'mac_ecb_rate',
      'mac_boe_rate',
      'mac_boj_rate',
      'mac_pboc_rate',
      'mac_rbi_rate',
      'mac_us_10y_yield',
      'mac_us_cpi',
      'mac_eu_cpi',
      'mac_india_cpi',
      'drv_china_fiscal_stimulus',
      'fx_dxy',
      'fx_usdjpy',
      'fx_eurusd',
      'fx_usdcny',
      'fx_usdinr',
      'fx_usdbrl',
      'mac_hy_credit_spreads',
      'mac_em_sovereign_spreads',
      'mac_global_risk_appetite',
      // indices
      'idx_sp500',
      'idx_nasdaq100',
      'idx_dow',
      'idx_ftse100',
      'idx_dax',
      'idx_nikkei225',
      'idx_hang_seng',
      'idx_csi300',
      'idx_nifty50',
      'idx_kospi',
      'idx_msci_em',
      'idx_bcom',
      'idx_xle',
      'idx_xlk',
      'idx_xli',
      'idx_xlu',
      'idx_jets',
      'idx_soxx',
      'idx_xme',
      'idx_ibovespa',
    ];

    for (const id of requiredIds) {
      expect(nodeIds.has(id), `Missing required node ID: ${id}`).toBe(true);
    }
  });

  it('has 6 valid scenario presets referencing existing nodes', () => {
    const nodeIds = new Set(SEED_NODES.map((n) => n.id));
    expect(SCENARIO_PRESETS).toHaveLength(6);

    const presetIds = new Set<string>();
    for (const preset of SCENARIO_PRESETS) {
      expect(preset.id.length).toBeGreaterThan(0);
      expect(presetIds.has(preset.id)).toBe(false);
      presetIds.add(preset.id);

      expect(preset.name.length).toBeGreaterThan(0);
      expect(preset.description.length).toBeGreaterThan(0);
      expect(preset.shocks.length).toBeGreaterThan(0);

      for (const shock of preset.shocks) {
        expect(nodeIds.has(shock.nodeId), `Preset ${preset.id} references unknown node ${shock.nodeId}`).toBe(true);
        expect(shock.magnitude).toBeGreaterThanOrEqual(-1);
        expect(shock.magnitude).toBeLessThanOrEqual(1);
      }
    }
  });

  it('propagates representative Asian Monsoon Deficit multi-hop chain', () => {
    // drv_asian_monsoon_deficit -> com_rice_yields -> com_rice -> mac_asian_food_cpi -> mac_rbi_rate -> idx_nifty50 / idx_msci_em / idx_hang_seng
    const pathsToNifty = findCausalPaths(
      SEED_NODES,
      SEED_EDGES,
      'drv_asian_monsoon_deficit',
      'idx_nifty50',
      6
    );
    expect(pathsToNifty.some((p) =>
      p.nodeIds.includes('com_rice_yields') &&
      p.nodeIds.includes('com_rice') &&
      p.nodeIds.includes('mac_asian_food_cpi') &&
      p.nodeIds.includes('mac_rbi_rate')
    )).toBe(true);

    const res = propagateShocks(SEED_NODES, SEED_EDGES, [
      { nodeId: 'drv_asian_monsoon_deficit', magnitude: 0.85 },
    ]);

    expect(res.nodeImpacts.com_rice_yields.netImpact).toBeLessThan(0);
    expect(res.nodeImpacts.com_rice.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.mac_asian_food_cpi.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.mac_rbi_rate.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.idx_nifty50.netImpact).toBeLessThan(0);
    expect(res.nodeImpacts.idx_msci_em.netImpact).toBeLessThan(0);
    expect(res.nodeImpacts.idx_hang_seng.netImpact).toBeLessThan(0);
  });

  it('propagates representative Strait of Hormuz Disruption multi-hop chain', () => {
    // drv_hormuz_disruption -> drv_persian_gulf_oil_exports & com_vlcc_rates -> com_brent_crude
    // -> drv_guyana_offshore_oil & drv_brazil_presalt_oil -> sec_us_eu_energy_majors -> idx_xle & idx_ftse100
    const pathsToXle = findCausalPaths(
      SEED_NODES,
      SEED_EDGES,
      'drv_hormuz_disruption',
      'idx_xle',
      6
    );
    expect(pathsToXle.some((p) =>
      p.nodeIds.includes('drv_persian_gulf_oil_exports') &&
      p.nodeIds.includes('com_brent_crude') &&
      p.nodeIds.includes('drv_guyana_offshore_oil') &&
      p.nodeIds.includes('sec_us_eu_energy_majors')
    )).toBe(true);

    const pathsToFtse = findCausalPaths(
      SEED_NODES,
      SEED_EDGES,
      'drv_hormuz_disruption',
      'idx_ftse100',
      6
    );
    expect(pathsToFtse.some((p) =>
      p.nodeIds.includes('com_brent_crude') &&
      p.nodeIds.includes('sec_us_eu_energy_majors')
    )).toBe(true);

    const res = propagateShocks(SEED_NODES, SEED_EDGES, [
      { nodeId: 'drv_hormuz_disruption', magnitude: 0.9 },
    ]);

    expect(res.nodeImpacts.drv_persian_gulf_oil_exports.netImpact).toBeLessThan(0);
    expect(res.nodeImpacts.com_vlcc_rates.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.com_brent_crude.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.drv_guyana_offshore_oil.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.drv_brazil_presalt_oil.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.sec_us_eu_energy_majors.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.idx_xle.netImpact).toBeGreaterThan(0);
    expect(res.nodeImpacts.idx_ftse100.netImpact).toBeGreaterThan(0);
  });

  it('propagates regional commodity origin substitution (Asia -> South America & Ex-China)', () => {
    const monsoonRes = propagateShocks(SEED_NODES, SEED_EDGES, [
      { nodeId: 'drv_asian_monsoon_deficit', magnitude: 0.85 },
    ]);
    expect(monsoonRes.nodeImpacts.com_sesame_specialty_oilseeds.netImpact).toBeGreaterThan(0);
    expect(monsoonRes.nodeImpacts.sec_latam_softs_producers.netImpact).toBeGreaterThan(0);
    expect(monsoonRes.nodeImpacts.sec_latam_agri_exporters.netImpact).toBeGreaterThan(0);

    const rareEarthRes = propagateShocks(SEED_NODES, SEED_EDGES, [
      { nodeId: 'drv_china_rare_earth_curbs', magnitude: 0.85 },
    ]);
    expect(rareEarthRes.nodeImpacts.sec_ex_china_rare_earths.netImpact).toBeGreaterThan(0);
    expect(rareEarthRes.nodeImpacts.idx_xme.netImpact).toBeGreaterThan(0);
  });
});
