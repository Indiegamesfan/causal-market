import type { DetectedShock, NewsItem } from '../src/types/graph';

export interface RssFeedSource {
  name: string;
  url: string;
}

export interface RssFetchOutput {
  news: NewsItem[];
  newsShocks: DetectedShock[];
  rssCount: number;
  rssErrors: number;
}

const RSS_TIMEOUT_MS = 8_000;
const MAX_NEWS_ITEMS = 60;

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const RSS_FEEDS: RssFeedSource[] = [
  {
    name: 'BBC Business',
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
  },
  {
    name: 'CNBC World',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362',
  },
  {
    name: 'CNBC Markets',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839069',
  },
  {
    name: 'gCaptain Maritime',
    url: 'https://gcaptain.com/feed/',
  },
  {
    name: 'OilPrice',
    url: 'https://oilprice.com/rss/main',
  },
  {
    name: 'Google News (Chokepoints)',
    url: 'https://news.google.com/rss/search?q=Strait+of+Hormuz+OR+Red+Sea+shipping&hl=en-US&gl=US&ceid=US:en',
  },
  {
    name: 'Google News (Monsoon/Rice)',
    url: 'https://news.google.com/rss/search?q=Asian+monsoon+rice+drought&hl=en-US&gl=US&ceid=US:en',
  },
  {
    name: 'Google News (Semiconductors)',
    url: 'https://news.google.com/rss/search?q=Taiwan+semiconductor+TSMC+supply&hl=en-US&gl=US&ceid=US:en',
  },
];

interface KeywordRule {
  nodeId: string;
  label: string;
  /** Regex that triggers a match on the headline */
  match: RegExp;
  /** Default polarity when neither positive nor negative modifier matches */
  defaultPolarity: 1 | -1;
  /** Default severity (0..1) */
  baseSeverity: number;
  /** Optional regex flipping polarity to +1 */
  positiveCue?: RegExp;
  /** Optional regex flipping polarity to -1 */
  negativeCue?: RegExp;
  /** Optional stronger severity boost */
  urgentCue?: RegExp;
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    nodeId: 'drv_hormuz_disruption',
    label: 'Strait of Hormuz Disruption',
    match: /\b(strait of hormuz|hormuz|persian gulf tanker|iran.*tanker|tanker.*seized)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.55,
    positiveCue: /\b(attack|seize|seized|blockade|threat|closure|mine|strike|clash|drone|missile|disrupt|halt)\b/i,
    negativeCue: /\b(reopen|ceasefire|de-escalat|ease|resume|escort clears)\b/i,
    urgentCue: /\b(blockade|closed|closure|missile|attack|seized)\b/i,
  },
  {
    nodeId: 'drv_red_sea_disruption',
    label: 'Red Sea / Suez Disruption',
    match: /\b(red sea|houthi|bab el-mandeb|bab al-mandab|suez canal.*(attack|divert|reroute|suspend|disrupt))\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.5,
    positiveCue: /\b(attack|strike|missile|drone|sunk|divert|reroute|suspend|threat|hit)\b/i,
    negativeCue: /\b(ceasefire|truce|resume|safe transit|reopen)\b/i,
    urgentCue: /\b(sunk|struck|hit|missile|suspend)\b/i,
  },
  {
    nodeId: 'drv_panama_drought',
    label: 'Panama Canal Drought / Draft Limit',
    match: /\b(panama canal).*(drought|water|draft|slot|queue|delay|gatun|restriction|transit)/i,
    defaultPolarity: 1,
    baseSeverity: 0.45,
    positiveCue: /\b(drought|low water|cut|reduce|limit|draft|restriction|backlog|delay)\b/i,
    negativeCue: /\b(rain|raise|increase|restore|ease|lift)\b/i,
  },
  {
    nodeId: 'drv_malacca_disruption',
    label: 'Strait of Malacca Disruption',
    match: /\b(strait of malacca|malacca strait).*(disrupt|block|collision|piracy|closure|congestion)/i,
    defaultPolarity: 1,
    baseSeverity: 0.45,
  },
  {
    nodeId: 'drv_india_rice_export_ban',
    label: 'India Rice Export Restrictions',
    match: /\b(india.*rice.*(ban|curb|restrict|duty|tariff|export)|rice export ban)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.55,
    positiveCue: /\b(ban|curb|restrict|tariff|duty|halt|extend)\b/i,
    negativeCue: /\b(lift|remove|ease|resume|scrap)\b/i,
  },
  {
    nodeId: 'drv_asian_monsoon_deficit',
    label: 'Asian Monsoon Rainfall Deficit',
    match: /\b(monsoon.*(deficit|weak|delay|drought|fail|below normal)|asian.*drought.*rice|rice.*drought)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.45,
    positiveCue: /\b(deficit|weak|delay|drought|below|heatwave|dry)\b/i,
    negativeCue: /\b(normal|abundant|surplus|strong|recover)\b/i,
  },
  {
    nodeId: 'drv_el_nino',
    label: 'El Nino Climate Anomaly',
    match: /\b(el nino|el niño)\b.*(drought|crop|heat|flood|intensif|alert)/i,
    defaultPolarity: 1,
    baseSeverity: 0.4,
  },
  {
    nodeId: 'drv_black_sea_grain',
    label: 'Black Sea Grain Corridor Disruption',
    match: /\b(black sea.*(grain|wheat|port|corridor|ship)|odessa.*(grain|port|strike))\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.5,
    positiveCue: /\b(strike|attack|block|halt|withdraw|threat|mine)\b/i,
    negativeCue: /\b(renew|extend|deal|resume|corridor opens)\b/i,
  },
  {
    nodeId: 'idx_soxx',
    label: 'Semiconductors ETF (SOXX)',
    match: /\b(tsmc|taiwan.*(chip|semiconductor|fab|earthquake)|taiwan strait.*(blockade|drill|tension)|chip.*export curb|asml.*ban)\b/i,
    defaultPolarity: -1,
    baseSeverity: 0.5,
    negativeCue: /\b(disrupt|earthquake|blockade|drill|ban|curb|shortage|halt|delay|warning|tariff)\b/i,
    positiveCue: /\b(surge|beat|boom|record|raise guidance|expand)\b/i,
    urgentCue: /\b(earthquake|blockade|halt|shutdown|ban)\b/i,
  },
  {
    nodeId: 'drv_china_steel_demand',
    label: 'China Property & Infrastructure Steel Demand',
    match: /\b(china.*(stimulus|pboc|fiscal|property rescue|infrastructure spending|rate cut)|beijing.*stimulus)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.45,
    positiveCue: /\b(stimulus|cut|easing|rescue|support|package|boost|bond)\b/i,
    negativeCue: /\b(slump|default|contraction|disappoint|hold off|deflation)\b/i,
  },
  {
    nodeId: 'mac_us_10y_yield',
    label: 'US 10Y Treasury Yield',
    match: /\b(fed|fomc|powell|federal reserve).*(hawkish|rate hike|rate cut|dovish|higher for longer|inflation|pause)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.4,
    positiveCue: /\b(hawkish|hike|hot|higher for longer|sticky inflation|delay cut|tighten)\b/i,
    negativeCue: /\b(dovish|rate cut|cut rates|cooling|pivot|ease)\b/i,
  },
  {
    nodeId: 'com_brent_crude',
    label: 'Brent Crude Oil',
    match: /\b(opec\+?|saudi arabia).*(cut|output|supply|surge|production|quota)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.45,
    positiveCue: /\b(output cut|supply cut|extend cut|curb|slash|disruption|sanction)\b/i,
    negativeCue: /\b(boost output|raise output|increase supply|unwind cut|glut|higher quota|raise quota)\b/i,
  },
  {
    nodeId: 'com_us_natgas',
    label: 'US Natural Gas (Henry Hub)',
    match: /\b(lng|natural gas|freeport).*(outage|freeze|shortage|strike|halt|surge)\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.4,
    positiveCue: /\b(freeze|cold snap|shortage|strike|surge)\b/i,
    negativeCue: /\b(warm|glut|record storage|outage)\b/i,
  },
  {
    nodeId: 'drv_china_rare_earth_curbs',
    label: 'China Rare Earth & Critical Mineral Export Curbs',
    match: /\b(china.*(rare earth|gallium|germanium|antimony|graphite).*(ban|curb|export|restrict))\b/i,
    defaultPolarity: 1,
    baseSeverity: 0.5,
  },
];

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const n = Number.parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const n = Number.parseInt(hex, 16);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    })
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? decodeEntities(match[1]) : '';
}

function extractLink(block: string): string {
  const rssLink = extractTag(block, 'link');
  if (rssLink) return rssLink;
  const atomHref = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  return atomHref ? decodeEntities(atomHref[1]) : '';
}

function parseRssXml(xml: string, sourceName: string): NewsItem[] {
  const items: NewsItem[] = [];
  const itemMatches = xml.match(/<(?:item|entry)\b[^>]*>[\s\S]*?<\/(?:item|entry)>/gi) ?? [];

  for (let idx = 0; idx < itemMatches.length; idx++) {
    const block = itemMatches[idx];
    const title = extractTag(block, 'title');
    if (!title) continue;

    const link = extractLink(block);
    const rawDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'dc:date');

    const rawSummary =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content:encoded');
    const summary =
      rawSummary && rawSummary !== title
        ? rawSummary.length > 420
          ? `${rawSummary.slice(0, 417).trimEnd()}...`
          : rawSummary
        : undefined;

    const parsedMs = rawDate ? Date.parse(rawDate) : Number.NaN;
    const pubDate = Number.isNaN(parsedMs) ? new Date().toISOString() : new Date(parsedMs).toISOString();

    const matched = matchHeadline(title);
    const idSeed = link || `${sourceName}_${title}`;
    const id = `news_${Buffer.from(idSeed).toString('base64url').slice(0, 20)}`;

    items.push({
      id,
      title,
      ...(summary ? { summary } : {}),
      link,
      source: sourceName,
      pubDate,
      ...(matched
        ? {
            matchedNodeId: matched.nodeId,
            polarity: matched.polarity,
            severity: matched.severity,
          }
        : {}),
    });
  }

  return items;
}

interface HeadlineMatch {
  nodeId: string;
  label: string;
  polarity: 1 | -1;
  severity: number;
}

export function matchHeadline(title: string): HeadlineMatch | null {
  for (const rule of KEYWORD_RULES) {
    if (!rule.match.test(title)) continue;

    let polarity: 1 | -1 = rule.defaultPolarity;
    if (rule.negativeCue && rule.negativeCue.test(title)) {
      polarity = -1;
    } else if (rule.positiveCue && rule.positiveCue.test(title)) {
      polarity = 1;
    }

    let severity = rule.baseSeverity;
    if (rule.urgentCue && rule.urgentCue.test(title)) {
      severity = Math.min(0.85, severity + 0.15);
    }

    return {
      nodeId: rule.nodeId,
      label: rule.label,
      polarity,
      severity,
    };
  }
  return null;
}

async function fetchSingleFeed(feed: RssFeedSource): Promise<NewsItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RSS_TIMEOUT_MS);
  try {
    const res = await fetch(feed.url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`RSS HTTP ${res.status}`);
    }
    const xml = await res.text();
    return parseRssXml(xml, feed.name);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAllRssFeeds(): Promise<RssFetchOutput> {
  const results = await Promise.allSettled(RSS_FEEDS.map((feed) => fetchSingleFeed(feed)));

  const allItems: NewsItem[] = [];
  let rssErrors = 0;

  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      allItems.push(...result.value);
    } else {
      rssErrors++;
      console.warn(
        `[rssFeeds] Failed to fetch ${RSS_FEEDS[i].name}:`,
        result.reason instanceof Error ? result.reason.message : String(result.reason)
      );
    }
  });

  // Deduplicate by normalized title and sort newest first
  const seenTitles = new Set<string>();
  const deduped = allItems
    .sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate))
    .filter((item) => {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!key || seenTitles.has(key)) return false;
      seenTitles.add(key);
      return true;
    })
    .slice(0, MAX_NEWS_ITEMS);

  // Build deterministic keyword news shocks (highest-severity item per matched nodeId)
  const shockByNode = new Map<string, DetectedShock>();
  for (const item of deduped) {
    if (!item.matchedNodeId || !item.polarity || !item.severity) continue;

    const rule = KEYWORD_RULES.find((r) => r.nodeId === item.matchedNodeId);
    const magnitude = Math.max(-1, Math.min(1, item.polarity * item.severity));
    const existing = shockByNode.get(item.matchedNodeId);

    if (!existing || Math.abs(magnitude) > Math.abs(existing.magnitude)) {
      shockByNode.set(item.matchedNodeId, {
        id: `shock_news_${item.matchedNodeId}`,
        nodeId: item.matchedNodeId,
        magnitude,
        source: 'news',
        label: rule?.label ?? item.matchedNodeId,
        reason: `[${item.source}] ${item.title}`,
        url: item.link || undefined,
        enabled: true,
      });
    }
  }

  const newsShocks = Array.from(shockByNode.values()).sort(
    (a, b) => Math.abs(b.magnitude) - Math.abs(a.magnitude)
  );

  return {
    news: deduped,
    newsShocks,
    rssCount: deduped.length,
    rssErrors,
  };
}
