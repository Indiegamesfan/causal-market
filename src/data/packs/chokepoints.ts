import { e, n, type DomainPack } from '../helpers';

export const chokepointsPack: DomainPack = {
  nodes: [
    n('drv_hormuz_disruption', 'Strait of Hormuz Disruption', 'driver', 'Chokepoint', 'Middle East', {
      tags: ['chokepoint', 'shipping', 'geopolitics', 'oil', 'lng'],
    }),
    n('drv_red_sea_disruption', 'Red Sea / Suez Disruption', 'driver', 'Chokepoint', 'Middle East', {
      tags: ['chokepoint', 'shipping', 'suez', 'container'],
    }),
    n('drv_panama_drought', 'Panama Canal Drought / Draft Limit', 'driver', 'Chokepoint', 'Americas', {
      tags: ['chokepoint', 'climate', 'shipping', 'lng', 'grain'],
    }),
    n('drv_malacca_disruption', 'Strait of Malacca Disruption', 'driver', 'Chokepoint', 'Asia', {
      tags: ['chokepoint', 'shipping', 'asia'],
    }),
    n('drv_bosporus_disruption', 'Bosporus Strait Disruption', 'driver', 'Chokepoint', 'Europe', {
      tags: ['chokepoint', 'grain', 'oil', 'black-sea'],
    }),
    n('drv_cape_rerouting', 'Cape of Good Hope Rerouting', 'driver', 'Logistics', 'Global', {
      tags: ['shipping', 'rerouting', 'ton-miles'],
    }),
    n('drv_war_risk_insurance', 'Marine War-Risk Insurance Spike', 'driver', 'Logistics', 'Global', {
      tags: ['insurance', 'shipping', 'freight'],
    }),
    n('drv_port_congestion', 'Global Port Congestion', 'driver', 'Logistics', 'Global', {
      tags: ['shipping', 'supply-chain', 'delays'],
    }),
    n('drv_bunker_fuel_cost', 'Marine Bunker Fuel Cost', 'commodity', 'Refined Fuel', 'Global', {
      tags: ['shipping', 'fuel', 'energy'],
    }),
    n('com_vlcc_rates', 'VLCC Tanker Freight Rates', 'commodity', 'Freight', 'Global', {
      unit: '$/day',
      tags: ['tanker', 'oil', 'freight'],
    }),
    n('com_lng_carrier_rates', 'LNG Carrier Charter Rates', 'commodity', 'Freight', 'Global', {
      unit: '$/day',
      tags: ['lng', 'shipping', 'freight'],
    }),
    n('com_scfi_container', 'Container Freight (SCFI)', 'commodity', 'Freight', 'Global', {
      ticker: 'SCFI',
      unit: 'pts',
      tags: ['container', 'shipping', 'goods-inflation'],
    }),
    n('idx_baltic_dry', 'Baltic Dry Index (BDI)', 'index', 'Freight Benchmark', 'Global', {
      ticker: 'BDI',
      unit: 'pts',
      tags: ['dry-bulk', 'commodities', 'shipping'],
    }),
    n('sec_tanker_operators', 'Crude & Product Tanker Operators', 'sector', 'Shipping', 'Global', {
      tags: ['tankers', 'shipping', 'windfall'],
    }),
    n('sec_container_liners', 'Container Shipping Liners', 'sector', 'Shipping', 'Global', {
      tags: ['container', 'freight', 'maersk', 'zim'],
    }),
    n('sec_dry_bulk_shippers', 'Dry Bulk Shippers', 'sector', 'Shipping', 'Global', {
      tags: ['bulk', 'shipping', 'bdi'],
    }),
    n('sec_marine_insurers', 'Marine Reinsurers / P&I Clubs', 'sector', 'Insurance', 'Europe', {
      tags: ['insurance', 'lloyds', 'reinsurance'],
    }),
    n('drv_global_supply_chain_stress', 'Global Supply Chain Pressure', 'macro', 'Logistics', 'Global', {
      tags: ['supply-chain', 'inflation', 'lead-times'],
    }),
    n('drv_suez_transit_vol', 'Suez Canal Transit Volume', 'driver', 'Logistics', 'Middle East', {
      tags: ['suez', 'egypt', 'shipping'],
    }),
    n('drv_panama_transit_slots', 'Panama Canal Daily Transit Slots', 'driver', 'Logistics', 'Americas', {
      tags: ['panama', 'shipping', 'draft'],
    }),
  ],
  edges: [
    e('drv_hormuz_disruption', 'drv_war_risk_insurance', 1, 0.9, 'immediate', 'high', 'Persian Gulf conflict immediately drives war-risk hull & cargo premiums sharply higher'),
    e('drv_hormuz_disruption', 'com_vlcc_rates', 1, 0.88, 'immediate', 'high', 'Strait blockade or harassment restricts VLCC availability and spikes spot tanker rates'),
    e('drv_hormuz_disruption', 'com_lng_carrier_rates', 1, 0.82, 'immediate', 'high', 'Qatar LNG vessels face delays or diversion, tightening global LNG carrier supply'),
    e('drv_red_sea_disruption', 'drv_suez_transit_vol', -1, 0.9, 'immediate', 'high', 'Houthi/maritime threats force carriers to suspend Red Sea and Suez transits'),
    e('drv_red_sea_disruption', 'drv_cape_rerouting', 1, 0.92, 'immediate', 'high', 'Asia-Europe and ME-Europe vessels divert around the Cape of Good Hope (+10-14 days)'),
    e('drv_red_sea_disruption', 'drv_war_risk_insurance', 1, 0.82, 'immediate', 'high', 'Red Sea transit risk pushes hull war-risk surcharges up'),
    e('drv_cape_rerouting', 'com_scfi_container', 1, 0.85, 'weeks', 'high', 'Longer voyages absorb global TEU capacity and lift spot container rates'),
    e('drv_cape_rerouting', 'com_vlcc_rates', 1, 0.65, 'weeks', 'high', 'Longer ton-mile tanker voyages tighten global crude vessel supply'),
    e('drv_cape_rerouting', 'drv_bunker_fuel_cost', 1, 0.55, 'weeks', 'medium', 'Higher steaming speeds and extra 3,500 nautical miles raise bunker fuel demand'),
    e('drv_cape_rerouting', 'drv_port_congestion', 1, 0.72, 'weeks', 'high', 'Bunched vessel arrivals cause transshipment hub congestion in Europe and Asia'),
    e('drv_panama_drought', 'drv_panama_transit_slots', -1, 0.92, 'weeks', 'high', 'Low Gatun Lake water levels cut daily Panama Canal vessel transits'),
    e('drv_panama_drought', 'com_lng_carrier_rates', 1, 0.68, 'weeks', 'high', 'US Gulf LNG cargoes forced onto longer Cape or Suez routes to Asia'),
    e('drv_panama_drought', 'idx_baltic_dry', 1, 0.55, 'weeks', 'medium', 'Dry bulk grain and coal vessels queue or reroute, lifting ton-mile demand'),
    e('drv_panama_drought', 'com_scfi_container', 1, 0.52, 'weeks', 'medium', 'East Coast US-Asia container capacity tightens under draft restrictions'),
    e('drv_malacca_disruption', 'com_scfi_container', 1, 0.8, 'immediate', 'high', 'Malacca bottleneck disrupts East Asia-to-Europe/Middle East container lanes'),
    e('drv_malacca_disruption', 'com_vlcc_rates', 1, 0.78, 'immediate', 'high', 'Eastbound Persian Gulf crude tankers must detour via Lombok/Sunda Straits'),
    e('drv_malacca_disruption', 'drv_port_congestion', 1, 0.75, 'weeks', 'high', 'Singapore and regional transshipment hubs back up rapidly'),
    e('drv_bosporus_disruption', 'idx_baltic_dry', 1, 0.62, 'immediate', 'high', 'Black Sea grain and iron ore vessels face queuing delays at Turkish straits'),
    e('drv_bosporus_disruption', 'com_vlcc_rates', 1, 0.55, 'immediate', 'medium', 'Kazakh CPC and Russian Black Sea Aframax/Suezmax crude exports delayed'),
    e('drv_war_risk_insurance', 'com_vlcc_rates', 1, 0.55, 'immediate', 'high', 'Shipowners pass surging war-risk premiums directly into charter freight rates'),
    e('drv_war_risk_insurance', 'sec_marine_insurers', -1, 0.45, 'weeks', 'medium', 'Higher potential claims losses weigh initially on marine underwriters before repricing'),
    e('drv_port_congestion', 'com_scfi_container', 1, 0.72, 'weeks', 'high', 'Vessels trapped waiting off ports shrink effective global fleet supply'),
    e('drv_port_congestion', 'drv_global_supply_chain_stress', 1, 0.85, 'weeks', 'high', 'Port bottlenecks lengthen supplier delivery times globally'),
    e('com_scfi_container', 'sec_container_liners', 1, 0.88, 'weeks', 'high', 'Rising freight rates expand liner EBIT margins sharply on operating leverage'),
    e('com_scfi_container', 'drv_global_supply_chain_stress', 1, 0.72, 'weeks', 'high', 'High container shipping costs signal tight physical goods logistics'),
    e('com_vlcc_rates', 'sec_tanker_operators', 1, 0.9, 'immediate', 'high', 'Surging time-charter equivalent (TCE) day rates flow straight to tanker earnings'),
    e('idx_baltic_dry', 'sec_dry_bulk_shippers', 1, 0.88, 'immediate', 'high', 'Higher Capesize and Panamax spot rates directly boost dry bulk cash flows'),
    e('drv_bunker_fuel_cost', 'sec_container_liners', -1, 0.38, 'weeks', 'high', 'Higher fuel expenses partially offset freight rate gains for shipping lines'),
    e('drv_bunker_fuel_cost', 'sec_dry_bulk_shippers', -1, 0.35, 'weeks', 'medium', 'Fuel costs compress dry bulk voyage margins'),
  ],
};
