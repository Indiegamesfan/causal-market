import { e, n, type DomainPack } from '../helpers';

export const techIndustrialPack: DomainPack = {
  nodes: [
    // Required nodes
    n('drv_taiwan_fab_bottleneck', 'Taiwan Advanced Fab Bottleneck', 'driver', 'Semiconductor Supply', 'Asia', {
      tags: ['tsmc', 'taiwan', 'foundry', 'leading-edge', 'geopolitics'],
    }),
    n('drv_korea_hbm_memory', 'Korea HBM / DRAM Supply Bottleneck', 'driver', 'Semiconductor Supply', 'Asia', {
      tags: ['hbm', 'sk-hynix', 'samsung', 'memory', 'ai'],
    }),
    n('drv_eu_lithography', 'EU EUV Lithography Supply', 'driver', 'Semiconductor Equipment', 'Europe', {
      tags: ['asml', 'euv', 'lithography', 'netherlands'],
    }),
    n('drv_ai_datacenter_power', 'AI Datacenter Power Demand', 'driver', 'AI Infrastructure', 'Global', {
      tags: ['ai', 'datacenter', 'power', 'electricity', 'cooling'],
    }),
    n('drv_hyperscaler_capex', 'Hyperscaler AI Capex Cycle', 'driver', 'AI Infrastructure', 'North America', {
      tags: ['hyperscalers', 'msft', 'googl', 'amzn', 'meta', 'capex'],
    }),
    n('sec_semis_equipment', 'Semiconductor Equipment Makers', 'sector', 'Semiconductors', 'Global', {
      tags: ['asml', 'amat', 'lrcx', 'klac', 'wfe'],
    }),
    n('sec_cloud_ai', 'Cloud & AI Compute Platforms', 'sector', 'Technology', 'North America', {
      tags: ['cloud', 'ai', 'nvda', 'hyperscalers'],
    }),
    n('sec_autos_evs', 'Global Autos & EV OEMs', 'sector', 'Automotive', 'Global', {
      tags: ['ev', 'autos', 'tsla', 'byd', 'vw'],
    }),
    n('sec_airlines', 'Global Commercial Airlines', 'sector', 'Transportation', 'Global', {
      tags: ['airlines', 'travel', 'fuel-sensitive'],
    }),
    n('sec_defense_aerospace', 'Defense & Aerospace Contractors', 'sector', 'Industrials', 'Global', {
      tags: ['defense', 'lmt', 'rtx', 'bae', 'aerospace'],
    }),
    n('sec_eu_chemicals', 'European Chemicals & Petrochemicals', 'sector', 'Chemicals', 'Europe', {
      tags: ['basf', 'chemicals', 'gas-intensive', 'europe'],
    }),
    n('sec_industrial_machinery', 'Industrial Machinery & Automation', 'sector', 'Industrials', 'Global', {
      tags: ['cat', 'de', 'siemens', 'fanuc', 'capex'],
    }),

    // Additional tech & industrial nodes (~24)
    n('drv_foundry_capex', 'Global Foundry Wafer Capex', 'driver', 'Semiconductor Supply', 'Global', {
      tags: ['foundry', 'wfe', 'capex', 'fabs'],
    }),
    n('drv_export_controls_semis', 'US-China Advanced Semi Export Controls', 'driver', 'Trade Policy', 'Global', {
      tags: ['export-controls', 'sanctions', 'chips', 'china'],
    }),
    n('drv_china_ev_price_war', 'China EV Overcapacity & Price War', 'driver', 'Automotive', 'China', {
      tags: ['ev', 'byd', 'china', 'pricing'],
    }),
    n('drv_global_auto_demand', 'Global Light Vehicle Demand', 'driver', 'Automotive', 'Global', {
      tags: ['autos', 'consumer', 'credit-sensitive'],
    }),
    n('drv_global_air_travel', 'Global Air Passenger & Cargo Demand', 'driver', 'Transportation', 'Global', {
      tags: ['aviation', 'travel', 'tourism'],
    }),
    n('drv_nato_defense_spend', 'NATO & Allied Defense Spending', 'driver', 'Geopolitics', 'Global', {
      tags: ['nato', 'defense-budget', 'rearmament'],
    }),
    n('drv_eu_industrial_output', 'European Industrial Production', 'driver', 'Manufacturing', 'Europe', {
      tags: ['pmi', 'germany', 'manufacturing', 'europe'],
    }),
    n('drv_us_reshoring_capex', 'US Reshoring & Manufacturing Capex', 'driver', 'Manufacturing', 'North America', {
      tags: ['reshoring', 'chips-act', 'ira', 'capex'],
    }),
    n('drv_consumer_electronics', 'Global PC & Smartphone Upgrade Cycle', 'driver', 'Technology', 'Global', {
      tags: ['smartphones', 'pc', 'consumer-tech'],
    }),
    n('drv_grid_transformer_shortage', 'High-Voltage Transformer & Switchgear Shortage', 'driver', 'Power Equipment', 'Global', {
      tags: ['transformers', 'grid', 'lead-times'],
    }),
    n('com_memory_dram_nand', 'DRAM & NAND Flash Pricing', 'commodity', 'Semiconductors', 'Asia', {
      tags: ['dram', 'nand', 'hbm', 'memory'],
    }),
    n('com_silicon_wafers', 'Leading-Edge Foundry Wafer Pricing', 'commodity', 'Semiconductors', 'Asia', {
      tags: ['wafers', '3nm', '5nm', 'tsmc'],
    }),
    n('com_jet_fuel', 'Jet Fuel / Kerosene Crack', 'commodity', 'Refined Products', 'Global', {
      tags: ['jet-fuel', 'kerosene', 'aviation'],
    }),
    n('com_industrial_plastics', 'Ethylene & Industrial Polymers', 'commodity', 'Chemicals', 'Global', {
      tags: ['ethylene', 'petrochemicals', 'plastics'],
    }),
    n('sec_foundries_logic', 'Pure-Play Logic Foundries', 'sector', 'Semiconductors', 'Asia', {
      tags: ['tsmc', 'foundry', 'semis'],
    }),
    n('sec_memory_makers', 'Memory & HBM Manufacturers', 'sector', 'Semiconductors', 'Asia', {
      tags: ['micron', 'sk-hynix', 'samsung', 'hbm'],
    }),
    n('sec_analog_auto_chips', 'Analog & Automotive Semiconductors', 'sector', 'Semiconductors', 'Global', {
      tags: ['nxpi', 'txn', 'ifx', 'auto-chips'],
    }),
    n('sec_enterprise_software', 'Enterprise SaaS & Software', 'sector', 'Technology', 'North America', {
      tags: ['saas', 'software', 'ai-monetization'],
    }),
    n('sec_consumer_hardware', 'Consumer Hardware & Devices', 'sector', 'Technology', 'Global', {
      tags: ['aapl', 'devices', 'supply-chain'],
    }),
    n('sec_power_grid_equipment', 'Grid & Electrical Equipment Makers', 'sector', 'Industrials', 'Global', {
      tags: ['etn', 'gev', 'schneider', 'abb', 'grid'],
    }),
    n('sec_eu_autos', 'European Automakers', 'sector', 'Automotive', 'Europe', {
      tags: ['vw', 'bmw', 'mercedes', 'stellantis'],
    }),
    n('sec_air_freight', 'Air Freight & Express Couriers', 'sector', 'Transportation', 'Global', {
      tags: ['fdx', 'ups', 'dhl', 'air-cargo'],
    }),
    n('sec_commercial_aerospace', 'Commercial Aircraft OEMs', 'sector', 'Industrials', 'Global', {
      tags: ['boeing', 'airbus', 'aircraft'],
    }),
    n('sec_robotics_automation', 'Factory Robotics & Industrial Software', 'sector', 'Industrials', 'Global', {
      tags: ['robotics', 'fanuc', 'rockwell', 'automation'],
    }),
  ],
  edges: [
    // Semiconductor & AI cluster
    e('drv_hyperscaler_capex', 'drv_ai_datacenter_power', 1, 0.86, 'months', 'high', 'Multi-billion-dollar AI cluster buildouts drive surging baseload datacenter electricity load'),
    e('drv_hyperscaler_capex', 'sec_cloud_ai', 1, 0.84, 'immediate', 'high', 'Hyperscaler capex flows directly into AI accelerator, server, and cloud infrastructure revenues'),
    e('drv_hyperscaler_capex', 'drv_korea_hbm_memory', 1, 0.78, 'weeks', 'high', 'AI GPU racks require dense high-bandwidth memory stacks, tightening Korean HBM supply'),
    e('drv_hyperscaler_capex', 'drv_taiwan_fab_bottleneck', 1, 0.74, 'weeks', 'high', 'Surging AI accelerator orders strain CoWoS advanced packaging and 3nm/4nm capacity in Taiwan'),
    e('drv_taiwan_fab_bottleneck', 'com_silicon_wafers', 1, 0.85, 'weeks', 'high', 'Tight advanced-node foundry & CoWoS capacity gives Taiwan foundries strong wafer pricing power'),
    e('drv_taiwan_fab_bottleneck', 'sec_cloud_ai', -1, 0.72, 'weeks', 'high', 'Leading-edge fab/packaging bottlenecks cap AI GPU shipments and delay cloud deployments'),
    e('drv_taiwan_fab_bottleneck', 'sec_consumer_hardware', -1, 0.68, 'weeks', 'high', 'Smartphone and PC SoC supply tightens when Taiwan leading-edge capacity is constrained'),
    e('drv_taiwan_fab_bottleneck', 'drv_foundry_capex', 1, 0.76, 'months', 'high', 'Acute wafer and packaging bottlenecks force accelerated global fab capacity expansion'),
    e('drv_korea_hbm_memory', 'com_memory_dram_nand', 1, 0.88, 'immediate', 'high', 'Reallocation of DRAM wafers to HBM starves standard DRAM/NAND supply and lifts memory prices'),
    e('drv_korea_hbm_memory', 'sec_memory_makers', 1, 0.7, 'weeks', 'high', 'Severe HBM scarcity drives exceptional gross margin expansion for qualified HBM suppliers'),
    e('drv_korea_hbm_memory', 'sec_cloud_ai', -1, 0.55, 'weeks', 'high', 'HBM stack shortages bottleneck AI accelerator module assembly'),
    e('drv_eu_lithography', 'sec_semis_equipment', 1, 0.82, 'immediate', 'high', 'Strong EUV/High-NA lithography demand anchors order backlogs across wafer fab equipment'),
    e('drv_eu_lithography', 'drv_taiwan_fab_bottleneck', -1, 0.58, 'quarters', 'medium', 'Faster EUV tool deliveries and installations expand leading-edge node capacity'),
    e('drv_foundry_capex', 'sec_semis_equipment', 1, 0.9, 'weeks', 'high', 'Fab construction and node migrations translate straight into etch, deposition, and lithography orders'),
    e('drv_export_controls_semis', 'sec_semis_equipment', -1, 0.62, 'immediate', 'high', 'Tighter licensing rules curb advanced tool sales into Chinese fabs'),
    e('drv_export_controls_semis', 'sec_cloud_ai', -1, 0.45, 'immediate', 'high', 'AI accelerator export restrictions shrink addressable Chinese datacenter revenue'),
    e('drv_export_controls_semis', 'drv_foundry_capex', 1, 0.48, 'months', 'medium', 'Geopolitical bifurcation spurs redundant sovereign fab buildouts in US, EU, and Japan'),
    e('com_silicon_wafers', 'sec_foundries_logic', 1, 0.72, 'weeks', 'high', 'Higher leading-edge wafer ASPs boost pure-play foundry gross margins unless capacity is offline'),
    e('com_memory_dram_nand', 'sec_memory_makers', 1, 0.9, 'immediate', 'high', 'Memory makers exhibit extreme earnings torque to DRAM and NAND contract price cycles'),
    e('com_memory_dram_nand', 'sec_consumer_hardware', -1, 0.42, 'months', 'medium', 'Higher BOM memory costs compress hardware OEM gross margins'),
    e('drv_consumer_electronics', 'sec_consumer_hardware', 1, 0.84, 'weeks', 'high', 'Device replacement cycles lift unit shipments for smartphones, PCs, and wearables'),
    e('drv_consumer_electronics', 'com_memory_dram_nand', 1, 0.62, 'weeks', 'high', 'Stronger PC/phone builds absorb commodity DRAM and NAND inventory'),
    e('drv_consumer_electronics', 'sec_foundries_logic', 1, 0.65, 'weeks', 'high', 'Mobile SoC volume recovery boosts utilization at logic foundries'),
    e('sec_cloud_ai', 'sec_enterprise_software', 1, 0.68, 'months', 'high', 'Lower inference friction and hyperscaler AI adoption pull through enterprise SaaS upgrades'),

    // Power grid, industrials, reshoring, defense, autos, airlines
    e('drv_ai_datacenter_power', 'drv_grid_transformer_shortage', 1, 0.82, 'months', 'high', 'Massive datacenter interconnect queues worsen multi-year transformer and switchgear backlogs'),
    e('drv_grid_transformer_shortage', 'sec_power_grid_equipment', 1, 0.88, 'weeks', 'high', 'Multi-year grid equipment backlogs drive pricing power and margin expansion for electrical OEMs'),
    e('drv_us_reshoring_capex', 'sec_industrial_machinery', 1, 0.8, 'months', 'high', 'Domestic factory and infrastructure construction boosts heavy equipment and automation orders'),
    e('drv_us_reshoring_capex', 'sec_power_grid_equipment', 1, 0.72, 'months', 'high', 'New industrial plants require substations, switchgear, and backup power'),
    e('drv_us_reshoring_capex', 'sec_robotics_automation', 1, 0.76, 'months', 'high', 'High domestic labor costs push reshoring factories toward industrial robotics'),
    e('drv_eu_industrial_output', 'sec_eu_chemicals', 1, 0.75, 'weeks', 'high', 'European manufacturing activity drives base chemical and polymer volumes'),
    e('drv_eu_industrial_output', 'sec_industrial_machinery', 1, 0.68, 'weeks', 'high', 'European factory utilization supports machinery capital expenditure'),
    e('drv_eu_industrial_output', 'sec_robotics_automation', 1, 0.6, 'months', 'medium', 'Industrial expansion lifts European factory automation bookings'),
    e('com_industrial_plastics', 'sec_eu_chemicals', -1, 0.45, 'weeks', 'medium', 'Volatile feedstock/polymer costs challenge specialty chemical converters when demand is weak'),
    e('drv_nato_defense_spend', 'sec_defense_aerospace', 1, 0.9, 'weeks', 'high', 'Multi-year defense budget increases expand missile, munitions, and platform order books'),
    e('drv_global_auto_demand', 'sec_autos_evs', 1, 0.86, 'weeks', 'high', 'Higher global vehicle unit sales expand OEM revenue and factory utilization'),
    e('drv_global_auto_demand', 'sec_analog_auto_chips', 1, 0.72, 'weeks', 'high', 'Rising vehicle production and EV content lift analog/MCU semiconductor demand'),
    e('drv_global_auto_demand', 'sec_eu_autos', 1, 0.78, 'weeks', 'high', 'Global auto demand supports European OEM volumes'),
    e('drv_china_ev_price_war', 'sec_autos_evs', -1, 0.68, 'immediate', 'high', 'Aggressive Chinese EV discounting compresses global EV gross margins'),
    e('drv_china_ev_price_war', 'sec_eu_autos', -1, 0.74, 'weeks', 'high', 'Low-cost Chinese EV imports and China market share losses pressure European legacy OEMs'),
    e('sec_autos_evs', 'sec_analog_auto_chips', 1, 0.65, 'months', 'high', 'Higher EV/ADAS penetration increases silicon content per vehicle'),
    e('drv_global_air_travel', 'sec_airlines', 1, 0.85, 'immediate', 'high', 'Strong passenger load factors and RASM drive airline operating leverage'),
    e('drv_global_air_travel', 'com_jet_fuel', 1, 0.55, 'weeks', 'high', 'Higher flight capacity increases global aviation kerosene demand'),
    e('drv_global_air_travel', 'sec_commercial_aerospace', 1, 0.75, 'months', 'high', 'Airline traffic growth drives narrowbody and widebody jet orders and aftermarket MRO'),
    e('com_jet_fuel', 'sec_airlines', -1, 0.82, 'immediate', 'high', 'Jet fuel is ~25-30% of airline operating costs; spikes directly erode carrier profitability'),
    e('com_jet_fuel', 'sec_air_freight', -1, 0.52, 'immediate', 'high', 'Higher aviation fuel costs pressure express air cargo margins before fuel surcharges catch up'),
  ],
};
