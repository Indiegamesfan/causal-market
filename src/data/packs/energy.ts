import { e, n, type DomainPack } from '../helpers';

export const energyPack: DomainPack = {
  nodes: [
    n('drv_persian_gulf_oil_exports', 'Persian Gulf Crude Exports', 'driver', 'Oil Supply', 'Middle East', {
      unit: 'mb/d',
      tags: ['opec', 'crude', 'middle-east', 'supply'],
    }),
    n('drv_qatar_lng_exports', 'Qatar LNG Exports', 'driver', 'Gas Supply', 'Middle East', {
      tags: ['lng', 'qatar', 'gas'],
    }),
    n('drv_opec_spare_capacity', 'OPEC+ Spare Capacity Deployment', 'driver', 'Oil Policy', 'Middle East', {
      tags: ['opec', 'saudi', 'supply'],
    }),
    n('drv_guyana_offshore_oil', 'Guyana (Stabroek) Offshore Oil', 'sector', 'Non-OPEC Supply', 'Americas', {
      tags: ['guyana', 'stabroek', 'exxon', 'hess', 'atlantic-basin', 'windfall'],
    }),
    n('drv_brazil_presalt_oil', 'Brazil Pre-Salt Offshore Oil', 'sector', 'Non-OPEC Supply', 'Americas', {
      tags: ['brazil', 'petrobras', 'pre-salt', 'atlantic-basin', 'windfall'],
    }),
    n('drv_us_permian_shale', 'US Permian Shale Producers', 'sector', 'Non-OPEC Supply', 'North America', {
      tags: ['permian', 'shale', 'us-oil'],
    }),
    n('drv_us_lng_exports', 'US Gulf LNG Export Terminals', 'sector', 'Gas Supply', 'North America', {
      tags: ['lng', 'cheniere', 'us-exports', 'windfall'],
    }),
    n('drv_north_sea_oil', 'North Sea / Norway Producers', 'sector', 'Non-OPEC Supply', 'Europe', {
      tags: ['equinor', 'north-sea', 'energy'],
    }),
    n('com_brent_crude', 'Brent Crude Oil', 'commodity', 'Crude Oil', 'Global', {
      ticker: 'BZ=F',
      unit: '$/bbl',
      baselineVolatility: 0.022,
      tags: ['oil', 'brent', 'energy'],
    }),
    n('com_wti_crude', 'WTI Crude Oil', 'commodity', 'Crude Oil', 'North America', {
      ticker: 'CL=F',
      unit: '$/bbl',
      baselineVolatility: 0.024,
      tags: ['oil', 'wti', 'energy'],
    }),
    n('com_ttf_gas', 'European Natural Gas (TTF)', 'commodity', 'Natural Gas', 'Europe', {
      ticker: 'TTF',
      unit: 'EUR/MWh',
      tags: ['gas', 'europe', 'ttf'],
    }),
    n('com_asian_lng', 'Asian Spot LNG (JKM)', 'commodity', 'Natural Gas', 'Asia', {
      ticker: 'JKM',
      unit: '$/MMBtu',
      tags: ['lng', 'asia', 'jkm'],
    }),
    n('com_us_natgas', 'US Natural Gas (Henry Hub)', 'commodity', 'Natural Gas', 'North America', {
      ticker: 'NG=F',
      unit: '$/MMBtu',
      baselineVolatility: 0.038,
      tags: ['natgas', 'henry-hub', 'us'],
    }),
    n('com_thermal_coal', 'Thermal Coal (Newcastle)', 'commodity', 'Coal', 'Asia-Pacific', {
      unit: '$/t',
      tags: ['coal', 'power', 'substitution'],
    }),
    n('com_uranium', 'Uranium (U3O8)', 'commodity', 'Nuclear Fuel', 'Global', {
      ticker: 'URA',
      unit: '$/lb',
      tags: ['uranium', 'nuclear', 'baseload'],
    }),
    n('com_refining_margins', 'Global Crack Spreads / Refining Margins', 'commodity', 'Refined Products', 'Global', {
      tags: ['diesel', 'jet-fuel', 'refining'],
    }),
    n('com_diesel_gasoil', 'Diesel & Gasoil Prices', 'commodity', 'Refined Products', 'Global', {
      tags: ['diesel', 'freight', 'fuel'],
    }),
    n('drv_eu_power_prices', 'European Wholesale Power Prices', 'macro', 'Electricity', 'Europe', {
      unit: 'EUR/MWh',
      tags: ['electricity', 'europe', 'industrial-cost'],
    }),
    n('drv_us_power_prices', 'US Power Grid / Wholesale Electricity', 'macro', 'Electricity', 'North America', {
      tags: ['electricity', 'grid', 'us'],
    }),
    n('sec_us_eu_energy_majors', 'US & EU Integrated Energy Majors', 'sector', 'Energy Equities', 'Global', {
      tags: ['xom', 'cvx', 'shel', 'bp', 'tte', 'energy-majors'],
    }),
    n('sec_oilfield_services', 'Offshore & Oilfield Services', 'sector', 'Energy Services', 'Global', {
      tags: ['slb', 'hal', 'bkr', 'offshore', 'drilling'],
    }),
    n('sec_nuclear_utilities', 'Nuclear & Baseload Power Generators', 'sector', 'Power', 'Global', {
      tags: ['nuclear', 'ceg', 'vst', 'utilities'],
    }),
    n('sec_renewables_solar', 'Solar & Wind Equipment', 'sector', 'Clean Energy', 'Global', {
      tags: ['tan', 'clean-energy', 'renewables'],
    }),
    n('drv_spr_release', 'OECD Strategic Petroleum Reserve Release', 'driver', 'Oil Policy', 'Global', {
      tags: ['spr', 'iea', 'policy'],
    }),
    n('drv_eu_gas_storage', 'EU Underground Gas Storage Level', 'driver', 'Gas Inventory', 'Europe', {
      tags: ['gas', 'storage', 'winter'],
    }),
  ],
  edges: [
    e('drv_persian_gulf_oil_exports', 'com_brent_crude', -1, 0.92, 'immediate', 'high', 'Lower Persian Gulf seaborne crude supply tightens global waterborne Brent balance'),
    e('drv_qatar_lng_exports', 'com_ttf_gas', -1, 0.72, 'immediate', 'high', 'Reduced Qatari LNG cargoes force Europe to bid up TTF to attract flexible supply'),
    e('drv_qatar_lng_exports', 'com_asian_lng', -1, 0.82, 'immediate', 'high', 'Lower Qatari supply directly tightens Asian JKM spot LNG market'),
    e('drv_opec_spare_capacity', 'com_brent_crude', -1, 0.72, 'weeks', 'high', 'Deploying OPEC spare barrels cushions crude deficits'),
    e('drv_spr_release', 'com_brent_crude', -1, 0.45, 'weeks', 'high', 'Emergency strategic reserve drawdowns add temporary physical supply'),
    e('com_brent_crude', 'com_wti_crude', 1, 0.9, 'immediate', 'high', 'Global crude benchmarks arbitrage closely across Atlantic Basin grades'),
    e('com_brent_crude', 'drv_guyana_offshore_oil', 1, 0.82, 'immediate', 'high', 'Higher Brent price lifts realizations and free cash flow for low-breakeven Guyana Stabroek barrels'),
    e('com_brent_crude', 'drv_brazil_presalt_oil', 1, 0.78, 'immediate', 'high', 'Higher Brent lifts cash margins for uninterrupted Atlantic Basin Brazilian pre-salt exports'),
    e('com_brent_crude', 'drv_north_sea_oil', 1, 0.75, 'immediate', 'high', 'Safe North Sea crude captures both higher Brent flat price and security-of-supply premium'),
    e('com_brent_crude', 'com_diesel_gasoil', 1, 0.85, 'immediate', 'high', 'Crude feedstock cost transmits rapidly into middle distillate prices'),
    e('com_brent_crude', 'drv_spr_release', 1, 0.48, 'weeks', 'medium', 'Sharp Brent spikes increase likelihood of coordinated IEA reserve releases'),
    e('com_wti_crude', 'drv_us_permian_shale', 1, 0.8, 'immediate', 'high', 'Higher WTI prices expand Permian producer margins and drilling economics'),
    e('drv_guyana_offshore_oil', 'sec_us_eu_energy_majors', 1, 0.74, 'immediate', 'high', 'ExxonMobil and Chevron/Hess capture massive low-cost Guyana Stabroek windfall cash flow'),
    e('drv_brazil_presalt_oil', 'sec_us_eu_energy_majors', 1, 0.56, 'weeks', 'high', 'Shell, TotalEnergies, and Petrobras partners capture Atlantic Basin offshore margin expansion'),
    e('drv_us_permian_shale', 'sec_us_eu_energy_majors', 1, 0.65, 'weeks', 'high', 'Supermajors with scaled Permian acreage monetize higher domestic crude realizations'),
    e('drv_north_sea_oil', 'sec_us_eu_energy_majors', 1, 0.58, 'weeks', 'high', 'European majors benefit from uninterrupted Atlantic/North Sea production'),
    e('com_brent_crude', 'sec_oilfield_services', 1, 0.68, 'months', 'high', 'Sustained higher oil prices drive upstream offshore and onshore capex budgets'),
    e('com_ttf_gas', 'com_asian_lng', 1, 0.75, 'immediate', 'high', 'Europe and Asia compete for flexible Atlantic/US Gulf LNG cargoes'),
    e('com_ttf_gas', 'drv_eu_power_prices', 1, 0.88, 'immediate', 'high', 'Gas-fired plants set marginal wholesale electricity prices in Europe'),
    e('com_ttf_gas', 'com_thermal_coal', 1, 0.58, 'weeks', 'high', 'Expensive gas triggers coal-to-gas switching in reverse across power utilities'),
    e('com_asian_lng', 'drv_us_lng_exports', 1, 0.78, 'weeks', 'high', 'Wide JKM-Henry Hub spread maximizes liquefaction tolling and export margins for US LNG'),
    e('com_asian_lng', 'com_thermal_coal', 1, 0.62, 'weeks', 'high', 'Asian utilities burn more thermal coal when spot LNG prices surge'),
    e('drv_us_lng_exports', 'com_us_natgas', 1, 0.62, 'weeks', 'high', 'Maxed-out US LNG feedgas demand tightens domestic Henry Hub balances'),
    e('com_us_natgas', 'drv_us_power_prices', 1, 0.76, 'immediate', 'high', 'Natural gas is the marginal fuel across most US regional power grids'),
    e('drv_eu_gas_storage', 'com_ttf_gas', -1, 0.78, 'weeks', 'high', 'Full European gas storage cushions winter supply anxiety and depresses TTF'),
    e('com_diesel_gasoil', 'com_refining_margins', 1, 0.68, 'immediate', 'high', 'Tight middle distillate supply expands complex refinery crack spreads'),
    e('drv_eu_power_prices', 'sec_nuclear_utilities', 1, 0.6, 'weeks', 'medium', 'High wholesale power prices lift merchant nuclear generator margins'),
    e('drv_us_power_prices', 'sec_nuclear_utilities', 1, 0.65, 'weeks', 'high', 'Higher power forward curves boost merchant baseload nuclear power cash flows'),
    e('sec_nuclear_utilities', 'com_uranium', 1, 0.62, 'months', 'medium', 'Stronger nuclear utility economics support reactor restarts and long-term U3O8 contracting'),
    e('com_brent_crude', 'sec_renewables_solar', 1, 0.35, 'months', 'low', 'High fossil fuel prices incentivize clean energy substitution (though rate sensitivity offsets)'),
  ],
};
