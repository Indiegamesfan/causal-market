import { e, n, type DomainPack } from '../helpers';

export const metalsPack: DomainPack = {
  nodes: [
    n('drv_chile_peru_copper', 'Chile / Peru Copper Mine Supply', 'driver', 'Mining Supply', 'Latin America', {
      tags: ['copper', 'chile', 'peru', 'mining'],
    }),
    n('drv_china_steel_demand', 'China Property & Infrastructure Steel Demand', 'driver', 'Industrial Demand', 'China', {
      tags: ['steel', 'china', 'property', 'infrastructure'],
    }),
    n('drv_grid_electrification', 'Global Grid & Electrification Capex', 'driver', 'Secular Demand', 'Global', {
      tags: ['copper', 'grid', 'electrification', 'ev'],
    }),
    n('drv_china_rare_earth_curbs', 'China Rare Earth & Critical Mineral Export Curbs', 'driver', 'Trade Policy', 'China', {
      tags: ['rare-earths', 'gallium', 'germanium', 'export-controls'],
    }),
    n('com_copper', 'Copper (COMEX / LME)', 'commodity', 'Base Metals', 'Global', {
      ticker: 'HG=F',
      unit: '$/lb',
      baselineVolatility: 0.017,
      tags: ['copper', 'doctor-copper', 'electrification'],
    }),
    n('com_iron_ore', 'Iron Ore (62% Fe)', 'commodity', 'Ferrous Metals', 'Asia', {
      unit: '$/t',
      tags: ['iron-ore', 'steel', 'australia', 'brazil'],
    }),
    n('com_aluminum', 'Aluminum (LME)', 'commodity', 'Base Metals', 'Global', {
      unit: '$/t',
      tags: ['aluminum', 'smelting', 'power-intensive'],
    }),
    n('com_nickel', 'Nickel (LME)', 'commodity', 'Base Metals', 'Global', {
      unit: '$/t',
      tags: ['nickel', 'stainless', 'batteries', 'indonesia'],
    }),
    n('com_gold', 'Gold', 'commodity', 'Precious Metals', 'Global', {
      ticker: 'GC=F',
      unit: '$/oz',
      baselineVolatility: 0.011,
      tags: ['gold', 'safe-haven', 'real-yields'],
    }),
    n('com_silver', 'Silver', 'commodity', 'Precious Metals', 'Global', {
      ticker: 'SI=F',
      unit: '$/oz',
      baselineVolatility: 0.02,
      tags: ['silver', 'solar', 'precious'],
    }),
    n('com_lithium', 'Lithium Carbonate', 'commodity', 'Battery Metals', 'Global', {
      unit: '$/t',
      tags: ['lithium', 'ev', 'batteries'],
    }),
    n('com_cobalt', 'Cobalt', 'commodity', 'Battery Metals', 'Global', {
      unit: '$/lb',
      tags: ['cobalt', 'drc', 'batteries'],
    }),
    n('com_rare_earths', 'Rare Earth Oxides (NdPr)', 'commodity', 'Critical Minerals', 'Global', {
      tags: ['rare-earths', 'magnets', 'defense', 'ev'],
    }),
    n('sec_copper_miners', 'Global Copper Miners', 'sector', 'Metals & Mining', 'Global', {
      tags: ['fcx', 'scco', 'copa', 'copper'],
    }),
    n('sec_gold_miners', 'Gold & Precious Metal Miners', 'sector', 'Metals & Mining', 'Global', {
      tags: ['gdx', 'nem', 'gold'],
    }),
    n('sec_diversified_miners', 'Diversified Miners (BHP / Rio / Vale)', 'sector', 'Metals & Mining', 'Global', {
      tags: ['bhp', 'rio', 'vale', 'iron-ore', 'copper'],
    }),
    n('sec_battery_cell_cost', 'EV Battery Pack Manufacturing Cost', 'sector', 'Clean Tech', 'Global', {
      tags: ['batteries', 'catl', 'ev-cost'],
    }),
    n('sec_na_copper_producers', 'North American & African Copper Producers', 'sector', 'Regional Metal Substitution', 'Global', {
      tags: ['copper', 'us', 'canada', 'zambia', 'substitution', 'windfall'],
    }),
    n('sec_ex_china_rare_earths', 'Ex-China Rare Earths & Critical Minerals', 'sector', 'Regional Metal Substitution', 'Global', {
      tags: ['rare-earths', 'lynas', 'mp', 'australia', 'us', 'substitution', 'windfall'],
    }),
  ],
  edges: [
    e('drv_chile_peru_copper', 'com_copper', -1, 0.85, 'weeks', 'high', 'Andean mine disruptions tighten global copper concentrate supply (~40% of world output)'),
    e('drv_grid_electrification', 'com_copper', 1, 0.72, 'months', 'high', 'Transformer, cabling, and renewable interconnect buildouts are highly copper-intensive'),
    e('drv_grid_electrification', 'com_aluminum', 1, 0.55, 'months', 'high', 'High-voltage overhead transmission lines drive aluminum conductor demand'),
    e('drv_china_steel_demand', 'com_iron_ore', 1, 0.88, 'weeks', 'high', 'China produces >50% of global steel and imports ~70% of seaborne iron ore'),
    e('drv_china_steel_demand', 'com_copper', 1, 0.62, 'weeks', 'high', 'Chinese construction and appliance activity accounts for half of global refined copper use'),
    e('drv_china_steel_demand', 'com_nickel', 1, 0.5, 'weeks', 'medium', 'Chinese stainless steel mills anchor global nickel consumption'),
    e('drv_china_rare_earth_curbs', 'com_rare_earths', 1, 0.86, 'immediate', 'high', 'Chinese refining/export restrictions choke ~85% of global rare earth magnet supply'),
    e('com_copper', 'sec_copper_miners', 1, 0.9, 'immediate', 'high', 'Operating leverage gives copper producers amplified earnings sensitivity to spot copper'),
    e('com_copper', 'sec_diversified_miners', 1, 0.6, 'immediate', 'high', 'Copper is a major growth and EBITDA pillar for BHP, Rio Tinto, and Glencore'),
    e('com_iron_ore', 'sec_diversified_miners', 1, 0.82, 'immediate', 'high', 'Iron ore generates the majority of cash flow for Vale, Rio Tinto, and BHP'),
    e('com_gold', 'sec_gold_miners', 1, 0.88, 'immediate', 'high', 'Gold producers capture strong margin expansion above all-in sustaining costs'),
    e('com_gold', 'com_silver', 1, 0.78, 'immediate', 'high', 'Silver trades as high-beta precious metal alongside gold'),
    e('com_silver', 'sec_gold_miners', 1, 0.4, 'immediate', 'medium', 'Precious metal miners often produce significant byproduct silver'),
    e('com_lithium', 'sec_battery_cell_cost', 1, 0.72, 'months', 'high', 'Lithium carbonate is a primary cathode cost driver in LFP and NMC batteries'),
    e('com_cobalt', 'sec_battery_cell_cost', 1, 0.45, 'months', 'medium', 'Cobalt pricing affects NMC EV battery pack costs'),
    e('com_nickel', 'sec_battery_cell_cost', 1, 0.48, 'months', 'medium', 'Class-1 nickel is key for high-energy-density EV cathodes'),
    // Regional Origin-to-Origin Substitution
    e('drv_chile_peru_copper', 'sec_na_copper_producers', -1, 0.74, 'weeks', 'high', 'Andean copper mine shortfalls lift realized margins for uninterrupted North American and African copper producers'),
    e('drv_china_rare_earth_curbs', 'sec_ex_china_rare_earths', 1, 0.85, 'immediate', 'high', 'Chinese rare earth export curbs trigger urgent Western stockpiling and windfall contracts for Australian/US producers'),
    e('com_rare_earths', 'sec_ex_china_rare_earths', 1, 0.78, 'immediate', 'high', 'Higher NdPr oxide prices directly expand margins for ex-China rare earth miners and processors'),
  ],
};
