import type { CausalEdge } from '../types/graph';
import { e } from './helpers';

export const crossLinks: CausalEdge[] = [
  // =========================================================================
  // 1. Chokepoints <-> Energy
  // =========================================================================
  e('drv_hormuz_disruption', 'drv_persian_gulf_oil_exports', -1, 0.94, 'immediate', 'high', 'Closure or mining of the Strait of Hormuz halts ~20% of global petroleum liquid flows'),
  e('drv_hormuz_disruption', 'drv_qatar_lng_exports', -1, 0.92, 'immediate', 'high', 'Qatari Ras Laffan LNG tankers must transit the Strait of Hormuz to reach global buyers'),
  e('drv_hormuz_disruption', 'drv_opec_spare_capacity', -1, 0.68, 'immediate', 'high', 'Most OPEC spare capacity sits in Saudi Arabia and UAE and relies on Hormuz shipping lanes'),
  e('drv_hormuz_disruption', 'com_brent_crude', 1, 0.65, 'immediate', 'high', 'Immediate geopolitical risk premium spikes Brent futures ahead of physical cargo delays'),
  e('com_vlcc_rates', 'com_brent_crude', 1, 0.36, 'immediate', 'medium', 'Surging VLCC freight raises landed crude costs and signals physical tanker scarcity'),
  e('drv_red_sea_disruption', 'com_brent_crude', 1, 0.42, 'immediate', 'high', 'Suez/Bab el-Mandeb diversions lengthen oil transit times and tighten floating supply'),
  e('drv_red_sea_disruption', 'com_diesel_gasoil', 1, 0.56, 'weeks', 'high', 'Middle East & India middle distillate flows to Europe face costly Cape rerouting'),
  e('drv_red_sea_disruption', 'com_ttf_gas', 1, 0.48, 'weeks', 'high', 'Qatari LNG cargoes bound for Europe detour around Africa or stall, tightening TTF'),
  e('drv_malacca_disruption', 'com_asian_lng', 1, 0.58, 'immediate', 'high', 'Malacca strait disruption bottlenecks LNG & crude deliveries to China, Japan, and Korea'),
  e('drv_malacca_disruption', 'com_brent_crude', 1, 0.45, 'immediate', 'high', 'Eastbound crude tankers face detours and delays through Indonesian archipelagic straits'),
  e('drv_bosporus_disruption', 'com_brent_crude', 1, 0.44, 'immediate', 'medium', 'Delays to Kazakh CPC and Russian Black Sea crude tighten Mediterranean sour balances'),
  e('drv_panama_drought', 'drv_us_lng_exports', -1, 0.48, 'weeks', 'high', 'Canal slot limits force US Gulf LNG exporters onto longer routes to East Asia'),
  e('drv_panama_drought', 'com_asian_lng', 1, 0.42, 'weeks', 'medium', 'Longer US-to-Asia LNG transit legs tighten Pacific spot cargo availability'),
  e('com_brent_crude', 'drv_bunker_fuel_cost', 1, 0.88, 'immediate', 'high', 'Marine VLSFO and bunker fuel prices track Brent crude tightly'),
  e('com_diesel_gasoil', 'drv_bunker_fuel_cost', 1, 0.65, 'immediate', 'high', 'Marine gasoil (MGO) tracks global middle distillate crack spreads'),

  // =========================================================================
  // 2. Chokepoints <-> Agriculture
  // =========================================================================
  e('drv_bosporus_disruption', 'drv_black_sea_grain', 1, 0.85, 'immediate', 'high', 'Turkish Strait congestion directly chokes Ukrainian and Russian grain vessel exits'),
  e('drv_panama_drought', 'com_corn', 1, 0.38, 'weeks', 'medium', 'Draft cuts raise US Gulf grain barge-to-vessel freight rates to Asia'),
  e('drv_panama_drought', 'com_soybeans', 1, 0.36, 'weeks', 'medium', 'Longer Cape routes for US Gulf soy exports tighten Asian landed bean supply'),
  e('drv_red_sea_disruption', 'com_palm_oil', 1, 0.35, 'weeks', 'medium', 'Delayed Asian vegetable oil shipments to Europe lift European edible oil premiums'),
  e('drv_red_sea_disruption', 'com_coffee', 1, 0.42, 'weeks', 'medium', 'Vietnamese Robusta shipments to Europe face Suez detour delays and container surcharges'),
  e('com_scfi_container', 'sec_packaged_food', -1, 0.32, 'months', 'medium', 'Elevated container freight rates compress margins on imported food ingredients'),

  // =========================================================================
  // 3. Chokepoints <-> Tech & Industrial
  // =========================================================================
  e('drv_red_sea_disruption', 'sec_eu_autos', -1, 0.48, 'weeks', 'high', 'Just-in-time Asian auto parts delays disrupt European assembly lines'),
  e('drv_red_sea_disruption', 'sec_air_freight', 1, 0.62, 'weeks', 'high', 'Ocean shipping delays push time-sensitive electronics and apparel onto air cargo'),
  e('drv_malacca_disruption', 'sec_foundries_logic', -1, 0.45, 'weeks', 'medium', 'Malacca disruption delays semiconductor chemicals, substrates, and wafer shipments'),
  e('drv_malacca_disruption', 'sec_memory_makers', -1, 0.42, 'weeks', 'medium', 'Regional maritime delays disrupt Asian semiconductor assembly and test flows'),
  e('drv_port_congestion', 'sec_autos_evs', -1, 0.5, 'weeks', 'high', 'Port bottlenecks stall Ro-Ro vehicle carriers and imported battery/component deliveries'),
  e('drv_port_congestion', 'sec_consumer_hardware', -1, 0.48, 'weeks', 'high', 'Container port delays extend lead times for consumer electronics retail launches'),
  e('drv_global_supply_chain_stress', 'sec_industrial_machinery', -1, 0.52, 'months', 'high', 'Component shortages and logistics friction delay heavy machinery deliveries'),
  e('drv_global_supply_chain_stress', 'sec_commercial_aerospace', -1, 0.55, 'months', 'high', 'Tier-2/3 aerospace supply chain bottlenecks constrain commercial jet production rates'),
  e('com_scfi_container', 'sec_air_freight', 1, 0.52, 'weeks', 'medium', 'High ocean container rates narrow the spread to air freight and boost cargo yields'),

  // =========================================================================
  // 4. Chokepoints <-> Macro & FX
  // =========================================================================
  e('drv_global_supply_chain_stress', 'mac_us_cpi', 1, 0.52, 'months', 'high', 'Supply chain bottlenecks pass through into core goods inflation'),
  e('drv_global_supply_chain_stress', 'mac_eu_cpi', 1, 0.58, 'months', 'high', 'Container and input delays lift European core goods prices'),
  e('drv_red_sea_disruption', 'mac_eu_cpi', 1, 0.42, 'months', 'high', 'Asia-to-Europe shipping detours disproportionately raise European import costs'),
  e('drv_hormuz_disruption', 'mac_vix_volatility', 1, 0.78, 'immediate', 'high', 'Middle East energy chokepoint crisis triggers sharp cross-asset volatility spikes'),
  e('drv_hormuz_disruption', 'mac_global_risk_appetite', -1, 0.74, 'immediate', 'high', 'Acute oil supply shock fears spark global risk-off positioning'),
  e('drv_red_sea_disruption', 'mac_vix_volatility', 1, 0.4, 'immediate', 'medium', 'Escalating maritime attacks raise geopolitical tail-risk premia'),

  // =========================================================================
  // 5. Energy <-> Agriculture
  // =========================================================================
  e('com_ttf_gas', 'com_ammonia_urea', 1, 0.78, 'weeks', 'high', 'Natural gas is ~75% of European nitrogen fertilizer production cost; TTF spikes shutter plants'),
  e('com_us_natgas', 'com_ammonia_urea', 1, 0.45, 'weeks', 'high', 'Higher Henry Hub gas raises North American ammonia feedstock costs'),
  e('com_brent_crude', 'com_sugar', 1, 0.5, 'weeks', 'high', 'Higher oil prices boost Brazilian sugarcane ethanol parity, diverting cane from sugar'),
  e('com_brent_crude', 'com_corn', 1, 0.46, 'weeks', 'high', 'Higher crude/gasoline prices lift US corn-ethanol blending economics'),
  e('com_brent_crude', 'com_palm_oil', 1, 0.52, 'weeks', 'high', 'Higher diesel prices improve biodiesel blending economics for palm and soy oil'),
  e('com_brent_crude', 'com_soybeans', 1, 0.42, 'weeks', 'medium', 'Renewable diesel demand links soybean oil crush values to crude prices'),
  e('com_diesel_gasoil', 'drv_global_crop_yields', -1, 0.35, 'months', 'medium', 'Higher agricultural diesel and transport costs squeeze farm input budgets'),

  // =========================================================================
  // 6. Energy <-> Metals
  // =========================================================================
  e('drv_eu_power_prices', 'com_aluminum', 1, 0.58, 'weeks', 'high', 'Power-intensive European aluminum smelters curtail output when electricity spikes'),
  e('drv_us_power_prices', 'com_aluminum', 1, 0.38, 'weeks', 'medium', 'Higher industrial power tariffs lift aluminum smelting marginal costs'),
  e('com_brent_crude', 'com_aluminum', 1, 0.4, 'months', 'medium', 'Higher energy and freight costs raise the global cost floor for primary aluminum'),
  e('com_brent_crude', 'com_gold', 1, 0.38, 'immediate', 'medium', 'Energy shocks lift inflation hedging demand and safe-haven gold flows'),
  e('sec_renewables_solar', 'com_silver', 1, 0.58, 'months', 'high', 'Solar photovoltaic cell manufacturing is a fast-growing industrial sink for silver'),
  e('sec_renewables_solar', 'com_copper', 1, 0.52, 'months', 'high', 'Utility-scale solar and wind farms require high copper intensity per MW'),
  e('drv_us_power_prices', 'drv_grid_electrification', 1, 0.45, 'months', 'medium', 'Tight power markets incentivize utility grid expansion and transmission upgrades'),

  // =========================================================================
  // 7. Energy <-> Tech & Industrial
  // =========================================================================
  e('com_brent_crude', 'com_jet_fuel', 1, 0.88, 'immediate', 'high', 'Jet fuel/kerosene tracks global Brent crude flat price closely'),
  e('com_diesel_gasoil', 'com_jet_fuel', 1, 0.78, 'immediate', 'high', 'Jet fuel and ULSD compete directly in the refinery middle distillate cut'),
  e('com_brent_crude', 'com_industrial_plastics', 1, 0.74, 'weeks', 'high', 'Naphtha-linked petrochemical polymers reprice higher with crude oil'),
  e('com_brent_crude', 'sec_autos_evs', 1, 0.35, 'months', 'medium', 'High gasoline prices accelerate consumer payback math toward EVs and hybrids'),
  e('com_ttf_gas', 'sec_eu_chemicals', -1, 0.84, 'immediate', 'high', 'European chemical giants face severe margin compression and shutdowns when TTF surges'),
  e('drv_eu_power_prices', 'sec_eu_chemicals', -1, 0.72, 'immediate', 'high', 'High wholesale electricity erodes European basic chemical competitiveness'),
  e('drv_eu_power_prices', 'drv_eu_industrial_output', -1, 0.7, 'weeks', 'high', 'Industrial electricity spikes curb European energy-intensive manufacturing output'),
  e('drv_ai_datacenter_power', 'drv_us_power_prices', 1, 0.74, 'months', 'high', 'Hyperscale AI clusters tighten PJM and ERCOT reserve margins, lifting power prices'),
  e('drv_ai_datacenter_power', 'drv_eu_power_prices', 1, 0.45, 'months', 'medium', 'European datacenter expansion adds baseload electricity demand'),
  e('drv_ai_datacenter_power', 'sec_nuclear_utilities', 1, 0.82, 'weeks', 'high', '24/7 carbon-free AI power PPAs drive valuation re-rating for nuclear utilities'),
  e('drv_ai_datacenter_power', 'com_us_natgas', 1, 0.58, 'months', 'high', 'Fast-to-deploy gas turbines bridge AI datacenter power deficits, lifting Henry Hub demand'),
  e('drv_ai_datacenter_power', 'sec_renewables_solar', 1, 0.52, 'months', 'high', 'Hyperscalers sign massive solar and storage PPAs to meet clean power mandates'),

  // =========================================================================
  // 8. Energy <-> Macro & FX
  // =========================================================================
  e('com_brent_crude', 'mac_us_cpi', 1, 0.72, 'weeks', 'high', 'Gasoline and energy services pass rapidly into headline US CPI and inflation expectations'),
  e('com_brent_crude', 'mac_eu_cpi', 1, 0.68, 'weeks', 'high', 'Higher crude oil lifts European motor fuel and transport inflation'),
  e('com_brent_crude', 'mac_uk_cpi', 1, 0.6, 'weeks', 'high', 'Oil price spikes push UK pump prices and headline inflation higher'),
  e('com_brent_crude', 'mac_india_cpi', 1, 0.66, 'weeks', 'high', 'India imports >85% of its crude; oil spikes feed inflation and widen current account deficits'),
  e('com_brent_crude', 'mac_jp_cpi', 1, 0.52, 'weeks', 'medium', 'Imported oil costs lift Japanese energy inflation'),
  e('com_brent_crude', 'fx_usdinr', 1, 0.62, 'immediate', 'high', 'Higher crude oil widens India oil import bill and weakens INR (higher USD/INR)'),
  e('com_brent_crude', 'fx_usdbrl', -1, 0.42, 'weeks', 'medium', 'Brazil is a growing Atlantic oil exporter; higher Brent supports BRL trade terms'),
  e('com_brent_crude', 'fx_usdjpy', 1, 0.4, 'weeks', 'medium', 'Higher energy import bills deteriorate Japan trade balance and weigh on JPY'),
  e('com_brent_crude', 'mac_us_consumer_spend', -1, 0.54, 'weeks', 'high', 'Higher pump prices act as a regressive tax on discretionary US household spending'),
  e('drv_eu_power_prices', 'mac_eu_cpi', 1, 0.68, 'weeks', 'high', 'Wholesale electricity and gas prices pass into Eurozone utility bills'),
  e('drv_eu_power_prices', 'mac_eu_gdp_growth', -1, 0.65, 'months', 'high', 'Energy cost shocks act as a negative terms-of-trade hit to Eurozone GDP'),
  e('com_ttf_gas', 'fx_eurusd', -1, 0.56, 'immediate', 'high', 'European gas spikes worsen Eurozone trade balance and weigh on EUR/USD'),
  e('com_us_natgas', 'mac_us_cpi', 1, 0.35, 'months', 'medium', 'Higher US gas lifts residential heating and electricity bills'),

  // =========================================================================
  // 9. Agriculture <-> Macro & FX (including Representative Monsoon Chain)
  // =========================================================================
  e('mac_asian_food_cpi', 'mac_india_cpi', 1, 0.84, 'weeks', 'high', 'Food accounts for ~45% of India CPI basket; rice and staple spikes drive headline CPI'),
  e('mac_asian_food_cpi', 'mac_rbi_rate', 1, 0.78, 'weeks', 'high', 'Food price shocks across Asia compel RBI to maintain restrictive repo rates'),
  e('mac_global_food_cpi', 'mac_us_cpi', 1, 0.4, 'months', 'high', 'Global agricultural inflation passes into US grocery and restaurant CPI'),
  e('mac_global_food_cpi', 'mac_eu_cpi', 1, 0.46, 'months', 'high', 'Food inflation contributes materially to Eurozone headline HICP'),
  e('mac_global_food_cpi', 'mac_em_sovereign_spreads', 1, 0.48, 'months', 'medium', 'Food-importing emerging markets face fiscal subsidy strain and social stress'),
  e('com_soybeans', 'fx_usdbrl', -1, 0.45, 'weeks', 'medium', 'Stronger soybean export prices boost Brazilian agricultural FX inflows (lower USD/BRL)'),

  // =========================================================================
  // 10. Metals <-> Tech & Industrial
  // =========================================================================
  e('com_copper', 'sec_power_grid_equipment', -1, 0.38, 'months', 'medium', 'Surging copper conductor costs squeeze fixed-price transformer contracts'),
  e('com_copper', 'sec_autos_evs', -1, 0.36, 'months', 'medium', 'EVs use 3-4x more copper than ICE vehicles, lifting automaker BOM costs'),
  e('com_copper', 'sec_industrial_machinery', 1, 0.45, 'months', 'medium', 'Strong copper prices incentivize mining capex and heavy equipment orders'),
  e('com_aluminum', 'sec_commercial_aerospace', -1, 0.4, 'months', 'medium', 'Higher aerospace-grade aluminum costs pressure airframe margins'),
  e('com_aluminum', 'sec_autos_evs', -1, 0.38, 'months', 'medium', 'Lightweighting aluminum costs affect auto OEM body-in-white margins'),
  e('com_rare_earths', 'sec_defense_aerospace', -1, 0.45, 'months', 'medium', 'Rare earth magnet shortages constrain missile guidance and radar production'),
  e('com_rare_earths', 'sec_autos_evs', -1, 0.48, 'months', 'high', 'NdPr magnet supply bottlenecks raise EV traction motor costs'),
  e('com_rare_earths', 'sec_robotics_automation', -1, 0.42, 'months', 'medium', 'Permanent magnet scarcity lifts actuator and servo motor costs'),
  e('drv_china_rare_earth_curbs', 'sec_semis_equipment', -1, 0.42, 'weeks', 'medium', 'Gallium, germanium, and specialty mineral curbs complicate advanced wafer/tool supply'),
  e('sec_battery_cell_cost', 'sec_autos_evs', -1, 0.68, 'months', 'high', 'Higher battery pack costs delay EV price parity and compress EV maker margins'),
  e('drv_grid_electrification', 'sec_power_grid_equipment', 1, 0.85, 'months', 'high', 'Global grid modernization drives multi-year order books for electrical equipment OEMs'),
  e('drv_ai_datacenter_power', 'com_copper', 1, 0.56, 'months', 'high', 'Hyperscale datacenters and substation builds add structural copper demand'),

  // =========================================================================
  // 11. Metals <-> Macro & FX
  // =========================================================================
  e('drv_china_fiscal_stimulus', 'drv_china_steel_demand', 1, 0.88, 'weeks', 'high', 'Beijing infrastructure and property backstops directly lift Chinese steel consumption'),
  e('drv_china_fiscal_stimulus', 'com_copper', 1, 0.62, 'immediate', 'high', 'China fiscal stimulus expectations trigger immediate rallies in industrial metals'),
  e('drv_china_fiscal_stimulus', 'com_iron_ore', 1, 0.68, 'immediate', 'high', 'Stimulus announcements lift Chinese steel mill restocking and iron ore futures'),
  e('mac_china_credit_impulse', 'drv_china_steel_demand', 1, 0.76, 'months', 'high', 'Expanded Chinese credit impulse fuels local infrastructure and construction starts'),
  e('mac_china_credit_impulse', 'com_copper', 1, 0.65, 'months', 'high', 'China credit cycle leads global industrial metal demand by 1-2 quarters'),
  e('com_copper', 'fx_audusd', 1, 0.58, 'immediate', 'high', 'Commodity export strength supports the Australian dollar'),
  e('com_iron_ore', 'fx_audusd', 1, 0.72, 'immediate', 'high', 'Iron ore is Australia top export; price surges lift AUD/USD'),
  e('com_iron_ore', 'fx_usdbrl', -1, 0.5, 'immediate', 'medium', 'Higher iron ore boosts Vale/Brazil export receipts, strengthening BRL'),
  e('mac_us_real_yield', 'com_gold', -1, 0.84, 'immediate', 'high', 'Higher TIPS real yields raise the opportunity cost of holding non-yielding gold'),
  e('mac_us_real_yield', 'com_silver', -1, 0.68, 'immediate', 'high', 'Real yield spikes weigh on precious metals across gold and silver'),
  e('fx_dxy', 'com_gold', -1, 0.78, 'immediate', 'high', 'Stronger US dollar lowers dollar-denominated gold prices'),
  e('fx_dxy', 'com_copper', -1, 0.64, 'immediate', 'high', 'USD strength tightens non-US commodity purchasing power and weighs on copper'),
  e('fx_dxy', 'com_brent_crude', -1, 0.56, 'immediate', 'high', 'Stronger dollar increases local-currency oil costs abroad, dampening crude'),
  e('mac_global_risk_appetite', 'com_copper', 1, 0.58, 'immediate', 'high', 'Risk-on macro flows boost cyclical Doctor Copper positioning'),
  e('mac_global_risk_appetite', 'com_gold', -1, 0.35, 'immediate', 'medium', 'Risk-on rotation reduces defensive safe-haven demand for gold'),

  // =========================================================================
  // 12. Tech & Industrial <-> Macro & FX
  // =========================================================================
  e('drv_taiwan_fab_bottleneck', 'fx_usdtwd', 1, 0.62, 'immediate', 'high', 'Taiwan fab disruption fears trigger foreign equity outflows and TWD depreciation'),
  e('drv_taiwan_fab_bottleneck', 'mac_vix_volatility', 1, 0.72, 'immediate', 'high', 'Advanced semiconductor supply shock spikes global equity volatility'),
  e('drv_taiwan_fab_bottleneck', 'mac_global_risk_appetite', -1, 0.7, 'immediate', 'high', 'Taiwan silicon bottleneck triggers sharp global tech and risk-off repricing'),
  e('drv_taiwan_fab_bottleneck', 'mac_us_cpi', 1, 0.35, 'months', 'medium', 'Chip shortages lift prices for electronics, autos, and capital goods'),
  e('drv_korea_hbm_memory', 'fx_usdkrw', -1, 0.45, 'weeks', 'medium', 'Booming Korean HBM exports improve trade surplus and support KRW'),
  e('mac_us_10y_yield', 'sec_cloud_ai', -1, 0.62, 'immediate', 'high', 'Higher long-term discount rates compress high-multiple AI and growth equity valuations'),
  e('mac_us_10y_yield', 'sec_enterprise_software', -1, 0.74, 'immediate', 'high', 'Long-duration SaaS valuations are highly sensitive to 10-year Treasury yields'),
  e('mac_us_10y_yield', 'drv_hyperscaler_capex', -1, 0.35, 'quarters', 'medium', 'Sustained higher cost of capital moderates marginal datacenter capex pacing'),
  e('mac_us_10y_yield', 'drv_global_auto_demand', -1, 0.6, 'months', 'high', 'Higher benchmark yields lift auto loan APRs and cool vehicle affordability'),
  e('mac_us_10y_yield', 'sec_nuclear_utilities', -1, 0.35, 'immediate', 'medium', 'Higher risk-free yields compete with defensive utility dividend yields'),
  e('mac_fed_rate', 'drv_us_reshoring_capex', -1, 0.42, 'months', 'medium', 'Restrictive Fed rates raise corporate borrowing costs for domestic factory projects'),
  e('mac_fed_rate', 'sec_consumer_hardware', -1, 0.48, 'weeks', 'high', 'Higher rates weigh on discretionary device financing and tech multiples'),
  e('mac_us_consumer_spend', 'drv_consumer_electronics', 1, 0.75, 'weeks', 'high', 'Resilient US consumer spending drives smartphone and PC upgrade demand'),
  e('mac_us_consumer_spend', 'drv_global_air_travel', 1, 0.72, 'weeks', 'high', 'Strong household incomes support leisure and business air travel demand'),
  e('mac_us_consumer_spend', 'drv_global_auto_demand', 1, 0.76, 'weeks', 'high', 'US household demand anchors global light vehicle sales'),
  e('mac_eu_gdp_growth', 'drv_eu_industrial_output', 1, 0.78, 'weeks', 'high', 'Broad Eurozone macro growth lifts industrial orders and factory utilization'),
  e('drv_us_tariff_escalation', 'sec_consumer_hardware', -1, 0.68, 'immediate', 'high', 'Tariffs on China-assembled electronics squeeze hardware OEM margins and demand'),
  e('drv_us_tariff_escalation', 'sec_eu_autos', -1, 0.64, 'immediate', 'high', 'US auto import tariffs directly hit European luxury and volume auto exporters'),
  e('drv_us_tariff_escalation', 'sec_industrial_machinery', -1, 0.52, 'weeks', 'high', 'Retaliatory tariffs and higher steel/component costs weigh on machinery exporters'),
  e('drv_china_fiscal_stimulus', 'sec_industrial_machinery', 1, 0.62, 'weeks', 'high', 'Chinese infrastructure spending lifts demand for excavators and industrial equipment'),
  e('drv_china_fiscal_stimulus', 'sec_autos_evs', 1, 0.5, 'weeks', 'medium', 'Consumer trade-in subsidies boost Chinese auto and EV retail sales'),
  e('fx_usdjpy', 'sec_industrial_machinery', 1, 0.38, 'weeks', 'medium', 'Weaker yen boosts export price competitiveness of Japanese robotics and machinery'),

  // =========================================================================
  // 13. Sectors, Commodities & Macro -> Equity / Bond / Commodity Indices
  // =========================================================================

  // US Benchmarks (S&P 500, Nasdaq 100, Dow, Russell 2000)
  e('sec_cloud_ai', 'idx_nasdaq100', 1, 0.88, 'immediate', 'high', 'Mega-cap cloud and AI leaders dominate Nasdaq-100 index weighting'),
  e('sec_enterprise_software', 'idx_nasdaq100', 1, 0.72, 'immediate', 'high', 'Enterprise software represents a core pillar of Nasdaq-100 earnings'),
  e('sec_consumer_hardware', 'idx_nasdaq100', 1, 0.68, 'immediate', 'high', 'Apple and hardware ecosystems hold heavy Nasdaq-100 market cap weight'),
  e('sec_foundries_logic', 'idx_nasdaq100', 1, 0.42, 'immediate', 'high', 'Fabless and foundry chip supply directly drives Nasdaq-100 semiconductor constituents'),
  e('mac_us_10y_yield', 'idx_nasdaq100', -1, 0.66, 'immediate', 'high', 'Higher 10Y Treasury yields compress long-duration tech equity multiples'),
  e('sec_cloud_ai', 'idx_sp500', 1, 0.74, 'immediate', 'high', 'Big Tech AI leaders account for ~30% of S&P 500 market capitalization'),
  e('sec_us_eu_energy_majors', 'idx_sp500', 1, 0.25, 'immediate', 'medium', 'Energy sector earnings provide modest offset to broader market oil headwinds'),
  e('mac_global_risk_appetite', 'idx_sp500', 1, 0.84, 'immediate', 'high', 'Broad institutional risk appetite drives S&P 500 index flows'),
  e('mac_us_10y_yield', 'idx_sp500', -1, 0.56, 'immediate', 'high', 'Higher risk-free yields weigh on S&P 500 equity risk premium'),
  e('mac_hy_credit_spreads', 'idx_sp500', -1, 0.68, 'immediate', 'high', 'Widening corporate credit spreads correlate tightly with S&P 500 drawdowns'),
  e('mac_vix_volatility', 'idx_sp500', -1, 0.78, 'immediate', 'high', 'VIX spikes coincide with systematic equity de-risking on the S&P 500'),
  e('sec_industrial_machinery', 'idx_dow', 1, 0.68, 'immediate', 'high', 'Caterpillar, Boeing, and industrial blue chips carry heavy Dow price weight'),
  e('sec_commercial_aerospace', 'idx_dow', 1, 0.52, 'immediate', 'high', 'Aerospace and defense primes are major Dow Jones Industrial components'),
  e('mac_us_consumer_spend', 'idx_dow', 1, 0.58, 'weeks', 'high', 'US consumer and financial blue chips track domestic demand closely'),
  e('mac_hy_credit_spreads', 'idx_rut', -1, 0.8, 'immediate', 'high', 'Small-cap Russell 2000 firms carry higher floating-rate debt and credit sensitivity'),
  e('mac_fed_rate', 'idx_rut', -1, 0.72, 'immediate', 'high', 'Tighter Fed policy squeezes small-cap interest coverage ratios'),
  e('drv_us_reshoring_capex', 'idx_rut', 1, 0.54, 'months', 'medium', 'Domestic industrial capex benefits US-focused Russell 2000 suppliers'),

  // US Sector ETFs (XLE, XLK, XLI, XLU, JETS, SOXX, SMH, XME, XLP, XLY, XLF, XLB, ITA, GDX, COPX)
  e('sec_us_eu_energy_majors', 'idx_xle', 1, 0.9, 'immediate', 'high', 'ExxonMobil and Chevron alone exceed 40% of XLE'),
  e('com_brent_crude', 'idx_xle', 1, 0.84, 'immediate', 'high', 'Crude oil price momentum directly drives XLE upstream and integrated energy inflows'),
  e('sec_oilfield_services', 'idx_xle', 1, 0.62, 'immediate', 'high', 'Oilfield service names reinforce energy sector breadth inside XLE'),
  e('sec_cloud_ai', 'idx_xlk', 1, 0.84, 'immediate', 'high', 'Microsoft, NVIDIA, and cloud software anchor XLK performance'),
  e('sec_enterprise_software', 'idx_xlk', 1, 0.72, 'immediate', 'high', 'SaaS constituents represent a major share of XLK'),
  e('sec_consumer_hardware', 'idx_xlk', 1, 0.68, 'immediate', 'high', 'Apple is one of the largest weights in XLK'),
  e('sec_industrial_machinery', 'idx_xli', 1, 0.82, 'immediate', 'high', 'Heavy machinery and automation leaders anchor XLI'),
  e('sec_defense_aerospace', 'idx_xli', 1, 0.72, 'immediate', 'high', 'Defense and aerospace primes make up a core slice of XLI'),
  e('sec_power_grid_equipment', 'idx_xli', 1, 0.68, 'immediate', 'high', 'Electrical grid equipment makers (GEV, ETN) are major XLI drivers'),
  e('sec_nuclear_utilities', 'idx_xlu', 1, 0.82, 'immediate', 'high', 'Nuclear and power generators have driven XLU leadership on AI power demand'),
  e('drv_us_power_prices', 'idx_xlu', 1, 0.68, 'weeks', 'high', 'Stronger forward power curves lift utility earnings growth expectations'),
  e('mac_us_10y_yield', 'idx_xlu', -1, 0.64, 'immediate', 'high', 'Higher Treasury yields reduce the relative appeal of regulated utility dividends'),
  e('sec_airlines', 'idx_jets', 1, 0.94, 'immediate', 'high', 'JETS directly tracks global and US commercial airline equities'),
  e('com_jet_fuel', 'idx_jets', -1, 0.7, 'immediate', 'high', 'Jet fuel spikes compress airline margins and weigh on JETS'),
  e('sec_foundries_logic', 'idx_soxx', 1, 0.84, 'immediate', 'high', 'Logic foundries and fabless chip designers drive SOXX'),
  e('sec_semis_equipment', 'idx_soxx', 1, 0.78, 'immediate', 'high', 'WFE makers (AMAT, LRCX, KLAC, ASML) are major SOXX weights'),
  e('sec_memory_makers', 'idx_soxx', 1, 0.7, 'immediate', 'high', 'Micron and memory names drive cyclical SOXX moves'),
  e('sec_analog_auto_chips', 'idx_soxx', 1, 0.62, 'immediate', 'high', 'Analog/MCU chipmakers (TXN, ADI, NXPI) carry significant SOXX weight'),
  e('sec_foundries_logic', 'idx_smh', 1, 0.86, 'immediate', 'high', 'TSMC is a top holding in SMH alongside NVIDIA'),
  e('sec_semis_equipment', 'idx_smh', 1, 0.8, 'immediate', 'high', 'ASML and US WFE leaders carry heavy SMH weights'),
  e('sec_cloud_ai', 'idx_smh', 1, 0.78, 'immediate', 'high', 'NVIDIA (~20% weight) drives SMH sensitivity to AI compute supply/demand'),
  e('sec_copper_miners', 'idx_xme', 1, 0.8, 'immediate', 'high', 'Copper and base metal miners are core XME holdings'),
  e('sec_diversified_miners', 'idx_xme', 1, 0.76, 'immediate', 'high', 'Steel, coal, and diversified miners drive XME'),
  e('sec_gold_miners', 'idx_xme', 1, 0.45, 'immediate', 'medium', 'Precious metal miners contribute partial weight to XME'),
  e('sec_packaged_food', 'idx_xlp', 1, 0.78, 'immediate', 'high', 'Packaged food and beverage leaders are core Consumer Staples (XLP) constituents'),
  e('mac_us_10y_yield', 'idx_xlp', -1, 0.4, 'immediate', 'medium', 'Defensive staples face valuation pressure when bond yields rise sharply'),
  e('sec_autos_evs', 'idx_xly', 1, 0.65, 'immediate', 'high', 'Tesla and automotive names carry major weight in Consumer Discretionary (XLY)'),
  e('mac_us_consumer_spend', 'idx_xly', 1, 0.82, 'immediate', 'high', 'Household discretionary spending directly drives retail, travel, and auto earnings in XLY'),
  e('mac_us_10y_yield', 'idx_xlf', 1, 0.48, 'immediate', 'medium', 'Steeper yield curves support bank net interest margins in XLF'),
  e('mac_hy_credit_spreads', 'idx_xlf', -1, 0.74, 'immediate', 'high', 'Credit spread widening triggers bank loan-loss provision fears across XLF'),
  e('sec_fertilizer_producers', 'idx_xlb', 1, 0.62, 'immediate', 'high', 'Fertilizer and agri-chemical firms are key Materials (XLB) constituents'),
  e('sec_copper_miners', 'idx_xlb', 1, 0.68, 'immediate', 'high', 'Freeport-McMoRan and miners lift XLB on metal rallies'),
  e('sec_defense_aerospace', 'idx_ita', 1, 0.92, 'immediate', 'high', 'Defense primes (RTX, LMT, NOC, GD) dominate ITA'),
  e('sec_commercial_aerospace', 'idx_ita', 1, 0.7, 'immediate', 'high', 'Boeing and aerospace suppliers form a large share of ITA'),
  e('sec_gold_miners', 'idx_gdx', 1, 0.94, 'immediate', 'high', 'GDX directly tracks global senior and mid-tier gold miners'),
  e('sec_copper_miners', 'idx_copx', 1, 0.94, 'immediate', 'high', 'COPX directly tracks global pure-play copper mining equities'),

  // Europe & UK Indices (FTSE 100, DAX, Euro Stoxx 50, CAC 40)
  e('sec_us_eu_energy_majors', 'idx_ftse100', 1, 0.68, 'immediate', 'high', 'Shell and BP give FTSE 100 heavy positive leverage to oil & gas prices'),
  e('sec_diversified_miners', 'idx_ftse100', 1, 0.65, 'immediate', 'high', 'Rio Tinto, Anglo American, and Glencore anchor FTSE 100 commodity exposure'),
  e('sec_defense_aerospace', 'idx_ftse100', 1, 0.38, 'immediate', 'medium', 'BAE Systems and Rolls-Royce provide defense/aerospace support to FTSE 100'),
  e('fx_gbpusd', 'idx_ftse100', -1, 0.48, 'immediate', 'high', 'Over 70% of FTSE 100 revenues are foreign; weaker GBP boosts translated earnings'),
  e('sec_eu_chemicals', 'idx_dax', 1, 0.72, 'immediate', 'high', 'BASF and industrial chemical names are core DAX components'),
  e('sec_eu_autos', 'idx_dax', 1, 0.78, 'immediate', 'high', 'Volkswagen, Mercedes, and BMW carry major weight in Germany DAX 40'),
  e('sec_industrial_machinery', 'idx_dax', 1, 0.72, 'immediate', 'high', 'Siemens and German capital goods drive DAX sensitivity to global capex'),
  e('mac_ecb_rate', 'idx_dax', -1, 0.56, 'immediate', 'high', 'Restrictive ECB rates tighten Eurozone credit and weigh on DAX valuations'),
  e('sec_eu_autos', 'idx_stoxx50', 1, 0.6, 'immediate', 'high', 'European automakers are major Euro Stoxx 50 cyclical constituents'),
  e('sec_eu_chemicals', 'idx_stoxx50', 1, 0.56, 'immediate', 'high', 'European chemicals and energy users weigh on Euro Stoxx 50 during gas spikes'),
  e('drv_eu_lithography', 'idx_stoxx50', 1, 0.72, 'immediate', 'high', 'ASML is one of the largest single constituents of Euro Stoxx 50'),
  e('mac_eu_gdp_growth', 'idx_stoxx50', 1, 0.78, 'immediate', 'high', 'Eurozone domestic growth drives Euro Stoxx 50 banks and cyclicals'),
  e('sec_commercial_aerospace', 'idx_cac40', 1, 0.58, 'immediate', 'high', 'Airbus and Safran are heavyweight French CAC 40 industrial leaders'),
  e('mac_eu_gdp_growth', 'idx_cac40', 1, 0.66, 'immediate', 'high', 'Eurozone demand supports French industrial and consumer leaders'),

  // Asia & EM Indices (Nikkei, Hang Seng, CSI 300, NIFTY 50, KOSPI, TAIEX, MSCI EM, Ibovespa, TSX, ASX)
  e('fx_usdjpy', 'idx_nikkei225', 1, 0.74, 'immediate', 'high', 'Weaker yen (higher USD/JPY) boosts translated overseas profits of Japanese exporters'),
  e('sec_robotics_automation', 'idx_nikkei225', 1, 0.66, 'immediate', 'high', 'Fanuc, Keyence, and automation giants are major Nikkei 225 weights'),
  e('sec_semis_equipment', 'idx_nikkei225', 1, 0.64, 'immediate', 'high', 'Tokyo Electron and Advantest give Nikkei high semiconductor beta'),
  e('mac_boj_rate', 'idx_nikkei225', -1, 0.68, 'immediate', 'high', 'BOJ rate hikes unwind yen carry trades and tighten Japanese financial conditions'),
  e('drv_china_fiscal_stimulus', 'idx_hang_seng', 1, 0.84, 'immediate', 'high', 'China fiscal stimulus expectations drive rapid re-rating in Hong Kong equities'),
  e('mac_asian_food_cpi', 'idx_hang_seng', -1, 0.44, 'weeks', 'medium', 'Rising Asian food inflation limits regional central bank easing and squeezes EM consumption'),
  e('mac_em_capital_flows', 'idx_hang_seng', 1, 0.76, 'immediate', 'high', 'Foreign institutional EM flows drive Hang Seng liquidity'),
  e('fx_usdcny', 'idx_hang_seng', -1, 0.62, 'immediate', 'high', 'Yuan depreciation (higher USD/CNY) weighs on USD-translated Hong Kong listings'),
  e('drv_china_fiscal_stimulus', 'idx_csi300', 1, 0.86, 'immediate', 'high', 'Beijing fiscal and infrastructure support directly lifts onshore A-shares'),
  e('mac_china_credit_impulse', 'idx_csi300', 1, 0.74, 'weeks', 'high', 'Domestic credit expansion supports mainland banks, industrials, and CSI 300'),
  e('mac_pboc_rate', 'idx_csi300', -1, 0.58, 'immediate', 'high', 'PBOC rate cuts lower domestic funding costs and support A-share valuations'),
  e('mac_rbi_rate', 'idx_nifty50', -1, 0.64, 'weeks', 'high', 'Tighter RBI policy rates increase domestic borrowing costs and cool Indian equity multiples'),
  e('mac_india_cpi', 'idx_nifty50', -1, 0.56, 'weeks', 'high', 'Elevated Indian CPI erodes household discretionary budgets and delays RBI easing'),
  e('com_brent_crude', 'idx_nifty50', -1, 0.62, 'immediate', 'high', 'Oil spikes hurt India trade deficit, corporate margins, and NIFTY 50 sentiment'),
  e('mac_em_capital_flows', 'idx_nifty50', 1, 0.64, 'immediate', 'high', 'Foreign portfolio inflows support Indian large-cap equities'),
  e('sec_memory_makers', 'idx_kospi', 1, 0.86, 'immediate', 'high', 'Samsung Electronics and SK Hynix dominate KOSPI market cap'),
  e('drv_korea_hbm_memory', 'idx_kospi', 1, 0.66, 'immediate', 'high', 'Korean HBM leadership drives KOSPI earnings upgrades'),
  e('sec_autos_evs', 'idx_kospi', 1, 0.52, 'immediate', 'high', 'Hyundai/Kia and battery supply chain carry significant KOSPI weight'),
  e('fx_usdkrw', 'idx_kospi', -1, 0.58, 'immediate', 'high', 'Won depreciation often reflects foreign KOSPI equity selling'),
  e('sec_foundries_logic', 'idx_taiex', 1, 0.88, 'immediate', 'high', 'TSMC alone exceeds 30% of the Taiwan TAIEX index'),
  e('drv_taiwan_fab_bottleneck', 'idx_taiex', -1, 0.74, 'immediate', 'high', 'Physical fab disruptions or geopolitical shocks directly hit TAIEX'),
  e('mac_rbi_rate', 'idx_msci_em', -1, 0.42, 'weeks', 'medium', 'Higher Indian and EM policy rates tighten regional financial conditions'),
  e('mac_asian_food_cpi', 'idx_msci_em', -1, 0.56, 'weeks', 'high', 'Asian staple food inflation erodes EM real incomes and constrains EM central banks'),
  e('fx_dxy', 'idx_msci_em', -1, 0.82, 'immediate', 'high', 'Stronger US dollar is a primary headwind for MSCI Emerging Markets'),
  e('mac_em_capital_flows', 'idx_msci_em', 1, 0.84, 'immediate', 'high', 'EM portfolio inflows directly lift EEM benchmark performance'),
  e('drv_china_fiscal_stimulus', 'idx_msci_em', 1, 0.68, 'immediate', 'high', 'China represents ~25-30% of MSCI EM and drives EM cyclical sentiment'),
  e('drv_brazil_presalt_oil', 'idx_ibovespa', 1, 0.58, 'weeks', 'high', 'Petrobras pre-salt windfall cash flows lift heavyweight energy shares in Ibovespa'),
  e('sec_diversified_miners', 'idx_ibovespa', 1, 0.68, 'immediate', 'high', 'Vale iron ore earnings are a dominant driver of Brazil Ibovespa'),
  e('fx_usdbrl', 'idx_ibovespa', -1, 0.64, 'immediate', 'high', 'BRL depreciation tightens domestic inflation/Selic expectations and weighs on USD-linked flows'),
  e('sec_us_eu_energy_majors', 'idx_tsx', 1, 0.64, 'immediate', 'high', 'Energy producers represent a major pillar of Canada S&P/TSX'),
  e('sec_gold_miners', 'idx_tsx', 1, 0.58, 'immediate', 'high', 'Canadian gold and base metal miners carry heavy TSX weight'),
  e('sec_diversified_miners', 'idx_asx200', 1, 0.78, 'immediate', 'high', 'BHP, Rio Tinto, and Fortescue dominate Australia ASX 200'),
  e('com_iron_ore', 'idx_asx200', 1, 0.68, 'immediate', 'high', 'Iron ore prices directly drive Australian national income and ASX miners'),

  // Commodity & Fixed Income Benchmarks (BCOM, DBA, TLT)
  e('com_brent_crude', 'idx_bcom', 1, 0.72, 'immediate', 'high', 'Energy carries the largest single sector weight in the Bloomberg Commodity Index'),
  e('com_copper', 'idx_bcom', 1, 0.58, 'immediate', 'high', 'Copper leads industrial metals weighting inside BCOM'),
  e('com_gold', 'idx_bcom', 1, 0.56, 'immediate', 'high', 'Gold is the top precious metal constituent in BCOM'),
  e('com_wheat', 'idx_dba', 1, 0.64, 'immediate', 'high', 'Wheat futures are a core grain holding in DBA'),
  e('com_corn', 'idx_dba', 1, 0.66, 'immediate', 'high', 'Corn futures carry major weight in DBA'),
  e('com_soybeans', 'idx_dba', 1, 0.64, 'immediate', 'high', 'Soybeans are a primary oilseed component of DBA'),
  e('com_coffee', 'idx_dba', 1, 0.48, 'immediate', 'high', 'Coffee futures contribute meaningful softs weight to DBA'),
  e('com_cocoa', 'idx_dba', 1, 0.46, 'immediate', 'high', 'Cocoa futures contribute softs weight to DBA'),
  e('com_sugar', 'idx_dba', 1, 0.48, 'immediate', 'high', 'Sugar #11 futures are a key holding in DBA'),
  e('mac_us_10y_yield', 'idx_tlt', -1, 0.92, 'immediate', 'high', 'Long-duration Treasury bond prices move inversely to US Treasury yields'),

  // Regional Commodity Origin Substitution -> FX & Country/Sector Indices
  e('sec_latam_agri_exporters', 'fx_usdbrl', -1, 0.52, 'weeks', 'high', 'Stronger South American agricultural export inflows strengthen the Brazilian real (lower USD/BRL)'),
  e('sec_latam_agri_exporters', 'idx_ibovespa', 1, 0.56, 'weeks', 'high', 'Agribusiness export windfalls lift Brazilian commodity and logistics equities in Ibovespa'),
  e('sec_latam_softs_producers', 'idx_ibovespa', 1, 0.42, 'weeks', 'medium', 'Higher South American coffee, cocoa, and specialty oilseed revenues support Brazilian agri-exporter earnings'),
  e('sec_us_grain_exporters', 'sec_agri_traders', 1, 0.72, 'weeks', 'high', 'North American export volume rerouting boosts terminal utilization and merchandising margins for ADM/Bunge'),
  e('sec_australia_grain_exporters', 'idx_asx200', 1, 0.45, 'weeks', 'medium', 'Higher Australian wheat and canola export revenues support regional agri-logistics and ASX breadth'),
  e('sec_na_copper_producers', 'idx_xme', 1, 0.62, 'immediate', 'high', 'Uninterrupted North American copper producers gain pricing power and lift US Metals & Mining (XME)'),
  e('sec_ex_china_rare_earths', 'idx_xme', 1, 0.52, 'immediate', 'high', 'Ex-China critical mineral windfalls boost US-listed rare earth and specialty mining equities in XME'),
];
