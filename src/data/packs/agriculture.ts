import { e, n, type DomainPack } from '../helpers';

export const agriculturePack: DomainPack = {
  nodes: [
    n('drv_asian_monsoon_deficit', 'Asian Monsoon Rainfall Deficit', 'driver', 'Climate', 'Asia', {
      tags: ['monsoon', 'drought', 'rainfall', 'india', 'thailand', 'climate'],
    }),
    n('drv_el_nino', 'El Nino Climate Anomaly', 'driver', 'Climate', 'Global', {
      tags: ['el-nino', 'weather', 'drought', 'climate'],
    }),
    n('drv_black_sea_grain', 'Black Sea Grain Corridor Disruption', 'driver', 'Geopolitics', 'Europe', {
      tags: ['ukraine', 'russia', 'wheat', 'corn', 'black-sea'],
    }),
    n('drv_india_rice_export_ban', 'India Rice Export Restrictions', 'driver', 'Trade Policy', 'Asia', {
      tags: ['rice', 'india', 'export-ban', 'protectionism'],
    }),
    n('com_rice_yields', 'Asian Rice Crop Yields', 'driver', 'Agri Supply', 'Asia', {
      tags: ['rice', 'yields', 'paddy', 'asia'],
    }),
    n('com_rice', 'Rough Rice', 'commodity', 'Grains', 'Global', {
      ticker: 'ZR=F',
      unit: '$/cwt',
      baselineVolatility: 0.018,
      tags: ['rice', 'food', 'asia'],
    }),
    n('com_wheat', 'Wheat', 'commodity', 'Grains', 'Global', {
      ticker: 'ZW=F',
      unit: 'cents/bu',
      baselineVolatility: 0.022,
      tags: ['wheat', 'grain', 'food'],
    }),
    n('com_corn', 'Corn', 'commodity', 'Grains', 'Global', {
      ticker: 'ZC=F',
      unit: 'cents/bu',
      baselineVolatility: 0.019,
      tags: ['corn', 'ethanol', 'feed'],
    }),
    n('com_soybeans', 'Soybeans', 'commodity', 'Oilseeds', 'Global', {
      ticker: 'ZS=F',
      unit: 'cents/bu',
      baselineVolatility: 0.017,
      tags: ['soy', 'oilseed', 'protein'],
    }),
    n('com_palm_oil', 'Malaysian/Indonesian Palm Oil', 'commodity', 'Edible Oils', 'Asia', {
      unit: 'MYR/t',
      tags: ['palm-oil', 'southeast-asia', 'biodiesel'],
    }),
    n('com_coffee', 'Coffee (Arabica/Robusta)', 'commodity', 'Softs', 'Global', {
      ticker: 'KC=F',
      unit: 'cents/lb',
      baselineVolatility: 0.024,
      tags: ['coffee', 'brazil', 'vietnam'],
    }),
    n('com_cocoa', 'Cocoa', 'commodity', 'Softs', 'Global', {
      ticker: 'CC=F',
      unit: '$/t',
      baselineVolatility: 0.032,
      tags: ['cocoa', 'west-africa', 'softs'],
    }),
    n('com_sugar', 'Raw Sugar #11', 'commodity', 'Softs', 'Global', {
      ticker: 'SB=F',
      unit: 'cents/lb',
      baselineVolatility: 0.021,
      tags: ['sugar', 'brazil', 'india', 'ethanol'],
    }),
    n('com_ammonia_urea', 'Ammonia & Urea Nitrogen Fertilizer', 'commodity', 'Fertilizers', 'Global', {
      unit: '$/t',
      tags: ['fertilizer', 'urea', 'ammonia', 'nitrogen'],
    }),
    n('com_potash', 'Potash & Phosphate Fertilizers', 'commodity', 'Fertilizers', 'Global', {
      unit: '$/t',
      tags: ['potash', 'fertilizer', 'nutrien'],
    }),
    n('drv_global_crop_yields', 'Global Grain Crop Yields', 'driver', 'Agri Supply', 'Global', {
      tags: ['yields', 'harvest', 'agri'],
    }),
    n('sec_fertilizer_producers', 'Global Fertilizer Producers', 'sector', 'Agribusiness', 'Global', {
      tags: ['ntr', 'mos', 'cf', 'fertilizer'],
    }),
    n('sec_agri_traders', 'Agri Trading & Processing Houses', 'sector', 'Agribusiness', 'Global', {
      tags: ['adm', 'bg', 'grain-trading'],
    }),
    n('sec_packaged_food', 'Packaged Food & Beverage Margin', 'sector', 'Consumer Staples', 'Global', {
      tags: ['consumer-staples', 'food-cost', 'margins'],
    }),
    n('mac_asian_food_cpi', 'Asian Food CPI', 'macro', 'Inflation', 'Asia', {
      tags: ['food-inflation', 'asia', 'cpi'],
    }),
    n('mac_global_food_cpi', 'Global Food Inflation (FAO)', 'macro', 'Inflation', 'Global', {
      tags: ['food-inflation', 'fao', 'cpi'],
    }),
    n('com_sesame_specialty_oilseeds', 'Sesame & Specialty Oilseeds', 'commodity', 'Oilseeds', 'Global', {
      tags: ['sesame', 'oilseeds', 'asia', 'latam'],
    }),
    n('sec_latam_agri_exporters', 'South America Agri Exporters (Brazil / Arg)', 'sector', 'Regional Agri Substitution', 'Latin America', {
      tags: ['brazil', 'argentina', 'soy', 'sugar', 'substitution', 'windfall'],
    }),
    n('sec_latam_softs_producers', 'LatAm Cocoa, Coffee & Sesame Producers', 'sector', 'Regional Agri Substitution', 'Latin America', {
      tags: ['brazil', 'colombia', 'ecuador', 'sesame', 'cocoa', 'coffee', 'windfall'],
    }),
    n('sec_us_grain_exporters', 'US & Canadian Grain Exporters', 'sector', 'Regional Agri Substitution', 'North America', {
      tags: ['wheat', 'corn', 'north-america', 'substitution', 'windfall'],
    }),
    n('sec_australia_grain_exporters', 'Australian Grain & Oilseed Exporters', 'sector', 'Regional Agri Substitution', 'Asia-Pacific', {
      tags: ['australia', 'wheat', 'canola', 'substitution', 'windfall'],
    }),
  ],
  edges: [
    e('drv_el_nino', 'drv_asian_monsoon_deficit', 1, 0.8, 'months', 'high', 'El Nino suppresses Indian and Southeast Asian summer monsoon precipitation'),
    e('drv_el_nino', 'com_palm_oil', 1, 0.68, 'months', 'high', 'El Nino drought in Indonesia/Malaysia stresses oil palm fresh fruit bunch yields'),
    e('drv_el_nino', 'com_sugar', 1, 0.62, 'months', 'high', 'Dry weather across India and Thailand cuts cane crushing and sugar output'),
    e('drv_el_nino', 'com_coffee', 1, 0.6, 'months', 'medium', 'Drought in Vietnam Robusta and Brazil Arabica belts tightens global coffee supply'),
    e('drv_el_nino', 'com_cocoa', 1, 0.58, 'months', 'medium', 'Harmattan dryness and heat stress West African cocoa pods'),
    e('drv_asian_monsoon_deficit', 'com_rice_yields', -1, 0.88, 'weeks', 'high', 'Insufficient monsoon rainfall shrinks paddy acreage and rice yields across India, Thailand, Vietnam'),
    e('drv_asian_monsoon_deficit', 'com_sugar', 1, 0.52, 'months', 'medium', 'Weak monsoon reduces Indian sugarcane reservoir irrigation'),
    e('com_rice_yields', 'com_rice', -1, 0.88, 'weeks', 'high', 'Lower Asian rice harvests tighten exportable paddy stockpiles'),
    e('com_rice_yields', 'drv_india_rice_export_ban', -1, 0.78, 'weeks', 'high', 'Domestic rice supply shortfall prompts India to restrict non-basmati exports to protect local stocks'),
    e('drv_india_rice_export_ban', 'com_rice', 1, 0.85, 'immediate', 'high', 'India (~40% of global rice trade) export curbs trigger panic import buying'),
    e('drv_black_sea_grain', 'com_wheat', 1, 0.85, 'immediate', 'high', 'Black Sea port/shipping disruption threatens ~25% of global wheat exports'),
    e('drv_black_sea_grain', 'com_corn', 1, 0.72, 'immediate', 'high', 'Ukrainian Black Sea corn export bottleneck tightens global feed balances'),
    e('com_ammonia_urea', 'drv_global_crop_yields', -1, 0.62, 'months', 'high', 'High nitrogen fertilizer prices force farmers to cut application rates, hurting yields'),
    e('com_potash', 'drv_global_crop_yields', -1, 0.48, 'months', 'medium', 'Expensive potash/phosphate reduces balanced crop fertilization'),
    e('com_ammonia_urea', 'sec_fertilizer_producers', 1, 0.82, 'immediate', 'high', 'Higher urea and ammonia prices boost North American/low-gas-cost fertilizer margins'),
    e('com_potash', 'sec_fertilizer_producers', 1, 0.78, 'immediate', 'high', 'Higher potash prices expand miner EBITDA margins'),
    e('drv_global_crop_yields', 'com_wheat', -1, 0.75, 'months', 'high', 'Lower global yields reduce ending stocks-to-use ratios for wheat'),
    e('drv_global_crop_yields', 'com_corn', -1, 0.75, 'months', 'high', 'Lower yields tighten global corn supply'),
    e('drv_global_crop_yields', 'com_soybeans', -1, 0.72, 'months', 'high', 'Lower yields lift soybean futures'),
    e('com_wheat', 'com_corn', 1, 0.58, 'weeks', 'high', 'Feed substitution links wheat and corn pricing'),
    e('com_soybeans', 'com_palm_oil', 1, 0.62, 'weeks', 'high', 'Soyoil and palm oil substitute across global edible oil & biodiesel markets'),
    e('com_rice', 'mac_asian_food_cpi', 1, 0.85, 'weeks', 'high', 'Rice is the core caloric staple across Asia; price spikes feed straight into food CPI'),
    e('com_palm_oil', 'mac_asian_food_cpi', 1, 0.52, 'weeks', 'high', 'Cooking oil prices are a major household inflation component in India and ASEAN'),
    e('com_wheat', 'mac_global_food_cpi', 1, 0.68, 'months', 'high', 'Higher wheat prices lift global bread and flour staples'),
    e('com_corn', 'mac_global_food_cpi', 1, 0.55, 'months', 'high', 'Higher corn feed costs flow into meat, poultry, and dairy prices'),
    e('com_sugar', 'mac_global_food_cpi', 1, 0.42, 'months', 'medium', 'Sugar prices feed into global processed food inflation'),
    e('mac_asian_food_cpi', 'mac_global_food_cpi', 1, 0.6, 'weeks', 'high', 'Asian staple inflation contributes materially to global FAO food price index'),
    e('com_wheat', 'sec_agri_traders', 1, 0.5, 'weeks', 'medium', 'Crop volatility and regional dislocations widen merchandising spreads for ABCD grain traders'),
    e('mac_global_food_cpi', 'sec_packaged_food', -1, 0.58, 'months', 'high', 'Higher agricultural input costs squeeze gross margins for packaged food makers'),
    // Regional Origin-to-Origin Substitution
    e('drv_asian_monsoon_deficit', 'com_sesame_specialty_oilseeds', 1, 0.72, 'weeks', 'high', 'Weak Indian/Southeast Asian monsoon tightens Asian sesame and specialty oilseed export supply'),
    e('com_sesame_specialty_oilseeds', 'sec_latam_softs_producers', 1, 0.76, 'weeks', 'high', 'Asian sesame shortfalls shift global buyer demand and pricing power to South/Central American producers'),
    e('drv_india_rice_export_ban', 'sec_latam_agri_exporters', 1, 0.62, 'weeks', 'high', 'Indian rice export curbs redirect Asian and African import demand toward South American grain/rice exporters'),
    e('com_palm_oil', 'sec_latam_agri_exporters', 1, 0.68, 'weeks', 'high', 'Higher Southeast Asian palm oil prices lift substitute soyoil export margins for Brazil and Argentina'),
    e('com_sugar', 'sec_latam_agri_exporters', 1, 0.75, 'immediate', 'high', 'Indian/Thai sugar shortfalls hand windfall export pricing and market share to Brazilian cane mills'),
    e('drv_black_sea_grain', 'sec_us_grain_exporters', 1, 0.78, 'weeks', 'high', 'Black Sea shipping bottlenecks shift global wheat and corn tenders toward North American ports'),
    e('drv_black_sea_grain', 'sec_australia_grain_exporters', 1, 0.72, 'weeks', 'high', 'Black Sea wheat disruptions boost Asian and Middle Eastern import demand for Australian wheat'),
    e('com_cocoa', 'sec_latam_softs_producers', 1, 0.75, 'weeks', 'high', 'West African cocoa pod shortfalls drive record realizations for Ecuadorian and Brazilian cocoa growers'),
    e('com_coffee', 'sec_latam_softs_producers', 1, 0.72, 'immediate', 'high', 'Vietnamese Robusta or regional supply shocks lift pricing power for Brazilian and Colombian coffee exporters'),
  ],
};
