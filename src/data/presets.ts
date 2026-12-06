import type { ScenarioPreset } from '../types/graph';

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'preset_asian_monsoon_deficit',
    name: 'Asian Monsoon Deficit',
    description:
      'Severe El Nino / monsoon rainfall shortfall across India and ASEAN cuts rice yields, triggers Indian export curbs, spikes Asian food CPI, constrains RBI easing, and weighs on NIFTY 50 & EM equities.',
    shocks: [{ nodeId: 'drv_asian_monsoon_deficit', magnitude: 0.85 }],
    horizonDays: 90,
  },
  {
    id: 'preset_hormuz_disruption',
    name: 'Strait of Hormuz Disruption',
    description:
      'Maritime blockade in the Strait of Hormuz chokes Persian Gulf crude and Qatari LNG exports, spikes VLCC tanker rates and Brent crude, lifts Atlantic Basin offshore oil (Guyana/Brazil) & energy majors (XLE/FTSE 100), and pressures airlines & CPI.',
    shocks: [{ nodeId: 'drv_hormuz_disruption', magnitude: 0.9 }],
    horizonDays: 21,
  },
  {
    id: 'preset_red_sea_chokepoint',
    name: 'Red Sea / Suez Chokepoint',
    description:
      'Sustained Red Sea vessel attacks slash Suez transits, force Cape of Good Hope rerouting, surge container freight (SCFI) and war-risk insurance, lift liner windfalls, and re-ignite goods inflation.',
    shocks: [{ nodeId: 'drv_red_sea_disruption', magnitude: 0.85 }],
    horizonDays: 90,
  },
  {
    id: 'preset_taiwan_fab_bottleneck',
    name: 'Taiwan Fab Bottleneck',
    description:
      'Acute leading-edge foundry & CoWoS packaging disruption in Taiwan chokes AI compute and consumer hardware shipments, spikes wafer pricing and VIX, and hits SOXX, SMH, and TAIEX.',
    shocks: [{ nodeId: 'drv_taiwan_fab_bottleneck', magnitude: 0.9 }],
    horizonDays: 21,
  },
  {
    id: 'preset_hawkish_fed_surprise',
    name: 'Hawkish Fed Surprise',
    description:
      'Sticky inflation forces a hawkish Fed rate repricing, pushing 2Y/10Y Treasury yields and DXY higher, tightening EM sovereign spreads, and pressuring long-duration Nasdaq-100, TLT, gold, and EM assets.',
    shocks: [{ nodeId: 'mac_fed_rate', magnitude: 0.75 }],
    horizonDays: 21,
  },
  {
    id: 'preset_china_fiscal_stimulus',
    name: 'China Fiscal Stimulus',
    description:
      'Major Beijing fiscal and infrastructure bond stimulus accelerates China credit impulse, lifts steel, iron ore, and copper demand, strengthens AUD, and sparks rallies across CSI 300, Hang Seng, and global miners.',
    shocks: [{ nodeId: 'drv_china_fiscal_stimulus', magnitude: 0.85 }],
    horizonDays: 90,
  },
];
