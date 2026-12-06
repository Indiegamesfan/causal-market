import {
  AlertTriangle,
  ArrowRight,
  Award,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  LayoutGrid,
  Newspaper,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Table2,
  TrendingDown,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SCENARIO_PRESETS } from '../data';
import { computeDivergence } from '../engine/divergence';
import { useBriefingStore, useSimulation } from '../store/briefingStore';
import { useGraphStore } from '../store/graphStore';
import {
  CATEGORY_META,
  formatLagDays,
  formatRelativeTime,
  formatSignedPct,
  useUiStore,
} from '../store/uiStore';
import type {
  CausalNode,
  CausalPath,
  DetectedShock,
  DriverRegime,
  NodeCategory,
  PredictionOutcome,
  ScorecardSummary,
} from '../types/graph';

type BriefingSubTab = 'takeaways' | 'markets' | 'shocks' | 'scorecard';

const REGIME_META: Record<
  DriverRegime,
  { label: string; stabilityTag: string; badgeClass: string }
> = {
  geopolitics: {
    label: 'Geopolitics / War',
    stabilityTag: 'Volatile',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  climate_supply: {
    label: 'Climate & Supply',
    stabilityTag: 'Persistent',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  macro_policy: {
    label: 'Macro & Policy',
    stabilityTag: 'Moderate',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  market_momentum: {
    label: 'Market Momentum',
    stabilityTag: 'Moderate',
    badgeClass: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  },
};

const FILTER_PILLS: { id: NodeCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'index', label: 'Indices' },
  { id: 'commodity', label: 'Commodities' },
  { id: 'macro', label: 'Macro & FX' },
  { id: 'sector', label: 'Sectors' },
  { id: 'driver', label: 'Drivers' },
];

const US_INVESTABLE_TICKERS = new Set([
  '^GSPC',
  'ES=F',
  '^NDX',
  'NQ=F',
  '^DJI',
  'YM=F',
  '^RUT',
  'XLE',
  'XLK',
  'XLI',
  'XLU',
  'XLP',
  'XLY',
  'XLF',
  'XLB',
  'JETS',
  'SOXX',
  'XME',
  'ITA',
  'GDX',
  'COPX',
  'URA',
  'DBA',
  'TLT',
  'EEM',
]);

function isUsInvestableNode(node: CausalNode): boolean {
  return Boolean(node.ticker && US_INVESTABLE_TICKERS.has(node.ticker));
}

function getSignalDescriptor(netImpact: number): {
  label: string;
  toneClass: string;
  barClass: string;
} {
  const abs = Math.abs(netImpact);
  const up = netImpact >= 0;
  if (abs >= 0.35) {
    return {
      label: up ? 'Strong ↑' : 'Strong ↓',
      toneClass: up
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
        : 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      barClass: up ? 'bg-emerald-400' : 'bg-rose-400',
    };
  }
  if (abs >= 0.14) {
    return {
      label: up ? 'Moderate ↑' : 'Moderate ↓',
      toneClass: up
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
        : 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      barClass: up ? 'bg-emerald-400/90' : 'bg-rose-400/90',
    };
  }
  if (abs >= 0.04) {
    return {
      label: up ? 'Mild ↑' : 'Mild ↓',
      toneClass: up
        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
        : 'bg-rose-500/10 text-rose-400 border-rose-500/25',
      barClass: up ? 'bg-emerald-500/70' : 'bg-rose-500/70',
    };
  }
  return {
    label: 'Flat',
    toneClass: 'bg-slate-800/80 text-slate-400 border-slate-700/70',
    barClass: 'bg-slate-600',
  };
}

function StrengthBar({ netImpact }: { netImpact: number }) {
  const pct = Math.min(100, Math.max(4, Math.round(Math.abs(netImpact) * 100)));
  const { barClass } = getSignalDescriptor(netImpact);
  return (
    <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800 shrink-0">
      <div
        className={`h-full rounded-full transition-all ${barClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function formatChainText(
  path: CausalPath | undefined,
  nodeMap: Map<string, CausalNode>,
  isShocked: boolean
): string {
  if (isShocked) return 'Direct overnight / event shock';
  if (!path || path.nodeIds.length === 0) return 'No active causal chain';
  const labels = path.nodeIds.map((id) => nodeMap.get(id)?.label ?? id);
  if (labels.length <= 3) return labels.join(' → ');
  return `${labels[0]} → ${labels[1]} → … → ${labels[labels.length - 1]}`;
}

export function MorningBriefingView() {
  const nodes = useGraphStore((s) => s.nodes);

  const briefing = useBriefingStore((s) => s.briefing);
  const error = useBriefingStore((s) => s.error);
  const isLoading = useBriefingStore((s) => s.isLoading);
  const mode = useBriefingStore((s) => s.mode);
  const activePresetId = useBriefingStore((s) => s.activePresetId);
  const detectedShocks = useBriefingStore((s) => s.detectedShocks);
  const manualShocks = useBriefingStore((s) => s.manualShocks);
  const toggleDetectedShock = useBriefingStore((s) => s.toggleDetectedShock);
  const updateDetectedShockMagnitude = useBriefingStore(
    (s) => s.updateDetectedShockMagnitude
  );
  const upsertManualShock = useBriefingStore((s) => s.upsertManualShock);
  const toggleManualShock = useBriefingStore((s) => s.toggleManualShock);
  const removeManualShock = useBriefingStore((s) => s.removeManualShock);
  const clearManualShocks = useBriefingStore((s) => s.clearManualShocks);
  const exitPresetMode = useBriefingStore((s) => s.exitPresetMode);

  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useUiStore((s) => s.setSelectedNodeId);
  const categoryFilter = useUiStore((s) => s.categoryFilter);
  const setCategoryFilter = useUiStore((s) => s.setCategoryFilter);
  const divergenceOnly = useUiStore((s) => s.divergenceOnly);
  const setDivergenceOnly = useUiStore((s) => s.setDivergenceOnly);

  const [subTab, setSubTab] = useState<BriefingSubTab>('takeaways');
  const [shocksExpanded, setShocksExpanded] = useState(false);
  const [hideLowSignal, setHideLowSignal] = useState(true);
  const [usTickersOnly, setUsTickersOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [injectOpen, setInjectOpen] = useState(false);
  const [injectQuery, setInjectQuery] = useState('');
  const [scorecard, setScorecard] = useState<ScorecardSummary | null>(null);
  const injectInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/scorecard')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ScorecardSummary | null) => {
        if (active && data) setScorecard(data);
      })
      .catch(() => {
        // Ignore when offline
      });
    return () => {
      active = false;
    };
  }, [briefing?.generatedAt]);

  const simulation = useSimulation();
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const activePreset = SCENARIO_PRESETS.find((p) => p.id === activePresetId);

  const displayedShocks: { shock: DetectedShock; isManual: boolean }[] = useMemo(() => {
    if (mode === 'preset') {
      return manualShocks.map((shock) => ({ shock, isManual: true }));
    }
    return [
      ...detectedShocks.map((shock) => ({ shock, isManual: false })),
      ...manualShocks.map((shock) => ({ shock, isManual: true })),
    ];
  }, [mode, detectedShocks, manualShocks]);

  const shockCounts = useMemo(() => {
    let agentNews = 0;
    let market = 0;
    let manual = 0;
    for (const { shock, isManual } of displayedShocks) {
      if (!shock.enabled) continue;
      if (isManual) manual++;
      else if (shock.source === 'market') market++;
      else agentNews++;
    }
    return {
      agentNews,
      market,
      manual,
      enabledTotal: agentNews + market + manual,
    };
  }, [displayedShocks]);

  const topActiveShocks = useMemo(
    () =>
      displayedShocks
        .filter((x) => x.shock.enabled)
        .sort((a, b) => Math.abs(b.shock.magnitude) - Math.abs(a.shock.magnitude))
        .slice(0, 4),
    [displayedShocks]
  );

  const injectCandidates = useMemo(() => {
    const q = injectQuery.trim().toLowerCase();
    const list = q
      ? nodes.filter(
          (n) =>
            n.label.toLowerCase().includes(q) ||
            (n.ticker && n.ticker.toLowerCase().includes(q)) ||
            n.region.toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q)
        )
      : nodes;
    return list.slice(0, 12);
  }, [nodes, injectQuery]);

  // Enriched market rows (used across Key Takeaways & All Markets)
  const enrichedMarkets = useMemo(() => {
    const quotes = briefing?.quotes ?? {};
    return nodes.map((node) => {
      const impact = simulation.nodeImpacts[node.id];
      const quote = quotes[node.id];
      const divergence = computeDivergence(impact, quote);
      return { node, impact, quote, divergence };
    });
  }, [nodes, simulation.nodeImpacts, briefing?.quotes]);

  // 60-Second Executive Takeaways
  const { lagOpportunities, topWinners, topLosers } = useMemo(() => {
    const lagOps = enrichedMarkets
      .filter(({ divergence }) => divergence.status === 'lag_opportunity')
      .sort(
        (a, b) =>
          Math.abs(b.impact?.netImpact ?? 0) - Math.abs(a.impact?.netImpact ?? 0)
      )
      .slice(0, 4);

    const winners = enrichedMarkets
      .filter(
        ({ impact }) =>
          impact && !impact.isShocked && impact.netImpact >= 0.04
      )
      .sort((a, b) => (b.impact?.netImpact ?? 0) - (a.impact?.netImpact ?? 0))
      .slice(0, 4);

    const losers = enrichedMarkets
      .filter(
        ({ impact }) =>
          impact && !impact.isShocked && impact.netImpact <= -0.04
      )
      .sort((a, b) => (a.impact?.netImpact ?? 0) - (b.impact?.netImpact ?? 0))
      .slice(0, 4);

    return { lagOpportunities: lagOps, topWinners: winners, topLosers: losers };
  }, [enrichedMarkets]);

  const usTickerCount = useMemo(
    () => nodes.filter((n) => isUsInvestableNode(n)).length,
    [nodes]
  );

  // All-Markets filtered table rows
  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedMarkets
      .filter(({ node, impact, quote, divergence }) => {
        if (usTickersOnly && !isUsInvestableNode(node)) {
          return false;
        }
        if (categoryFilter !== 'all' && node.category !== categoryFilter) {
          return false;
        }
        if (
          divergenceOnly &&
          divergence.status !== 'lag_opportunity' &&
          divergence.status !== 'contrarian'
        ) {
          return false;
        }
        if (
          hideLowSignal &&
          !usTickersOnly &&
          !q &&
          !divergenceOnly &&
          Math.abs(impact?.netImpact ?? 0) < 0.04 &&
          Math.abs(quote?.zScore ?? 0) < 1.2
        ) {
          return false;
        }
        if (q) {
          const matches =
            node.label.toLowerCase().includes(q) ||
            (node.ticker && node.ticker.toLowerCase().includes(q)) ||
            node.region.toLowerCase().includes(q) ||
            node.subcategory.toLowerCase().includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const absA = Math.abs(a.impact?.netImpact ?? 0);
        const absB = Math.abs(b.impact?.netImpact ?? 0);
        if (Math.abs(absB - absA) > 1e-6) return absB - absA;
        const zB = Math.abs(b.quote?.zScore ?? 0);
        const zA = Math.abs(a.quote?.zScore ?? 0);
        return zB - zA;
      });
  }, [enrichedMarkets, categoryFilter, divergenceOnly, hideLowSignal, usTickersOnly, searchQuery]);

  // Hidden 2nd-6th Order Ripples
  const { beneficiaries, casualties, tensionAlerts } = useMemo(() => {
    const impacts = Object.values(simulation.nodeImpacts);

    const winners = impacts
      .filter(
        (imp) =>
          imp.minHop >= 2 && Number.isFinite(imp.minHop) && imp.netImpact > 0.03
      )
      .sort((a, b) => b.netImpact - a.netImpact)
      .slice(0, 6);

    const losers = impacts
      .filter(
        (imp) =>
          imp.minHop >= 2 && Number.isFinite(imp.minHop) && imp.netImpact < -0.03
      )
      .sort((a, b) => a.netImpact - b.netImpact)
      .slice(0, 6);

    const tensions = impacts
      .filter((imp) => imp.tension >= 0.12)
      .sort((a, b) => b.tension - a.tension)
      .slice(0, 6);

    return { beneficiaries: winners, casualties: losers, tensionAlerts: tensions };
  }, [simulation.nodeImpacts]);

  const renderSourceBadge = (shock: DetectedShock) => {
    if (shock.source === 'market') {
      const quote = briefing?.quotes[shock.nodeId];
      const zLabel = quote ? `${Math.abs(quote.zScore).toFixed(1)}σ MKT` : 'MKT';
      return (
        <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
          {zLabel}
        </span>
      );
    }
    if (shock.source === 'news') {
      return (
        <span className="rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
          NEWS
        </span>
      );
    }
    if (shock.source === 'agent') {
      return (
        <span className="rounded bg-indigo-500/20 border border-indigo-500/40 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-300">
          AGENT
        </span>
      );
    }
    return (
      <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
        {mode === 'preset' ? 'PRESET' : 'WHAT-IF'}
      </span>
    );
  };

  const renderShockCard = ({
    shock,
    isManual,
  }: {
    shock: DetectedShock;
    isManual: boolean;
  }) => {
    const shockNode = nodeMap.get(shock.nodeId);
    const pos = shock.magnitude >= 0;
    return (
      <div
        key={shock.id}
        className={`rounded-md border p-2.5 transition ${
          shock.enabled
            ? 'border-slate-700/90 bg-[#0d1320]'
            : 'border-slate-800/70 bg-[#0b101b]/60 opacity-55'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {renderSourceBadge(shock)}
            <button
              type="button"
              onClick={() => setSelectedNodeId(shock.nodeId)}
              className="text-xs font-semibold text-slate-100 hover:text-sky-300 truncate text-left"
            >
              {shockNode?.label ?? shock.label}
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={shock.enabled}
              onClick={() =>
                isManual
                  ? toggleManualShock(shock.id)
                  : toggleDetectedShock(shock.id)
              }
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition ${
                shock.enabled ? 'bg-sky-500' : 'bg-slate-700'
              }`}
              title={shock.enabled ? 'Disable shock' : 'Enable shock'}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white transition ${
                  shock.enabled ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </button>
            {isManual && (
              <button
                type="button"
                onClick={() => removeManualShock(shock.nodeId)}
                className="text-slate-500 hover:text-rose-400 transition"
                title="Remove manual shock"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={shock.magnitude}
            onChange={(e) => {
              const mag = parseFloat(e.target.value);
              if (isManual) {
                upsertManualShock(shock.nodeId, mag, shock.label, shock.reason);
              } else {
                updateDetectedShockMagnitude(shock.id, mag);
              }
            }}
            className="flex-1 h-1.5 accent-sky-400 cursor-pointer"
          />
          <span
            className={`w-12 text-right font-mono text-xs font-semibold tabular-nums ${
              pos ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatSignedPct(shock.magnitude, 0)}
          </span>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="truncate" title={shock.reason}>
            {shock.reason}
          </span>
          {shock.url && (
            <a
              href={shock.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 text-sky-400 hover:underline shrink-0"
            >
              <span>Source</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#0a0e17] px-3 py-3 space-y-3">
      {/* Preset or Morning Agent Summary Banner */}
      {mode === 'preset' && activePreset ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/35 bg-gradient-to-r from-amber-950/50 via-[#111827] to-indigo-950/40 px-3.5 py-2.5 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <Zap className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Stress-Test Preset
                </span>
                <span className="text-xs font-medium text-slate-100">
                  {activePreset.name}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {activePreset.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={exitPresetMode}
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 transition shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Back to Live Briefing</span>
          </button>
        </div>
      ) : (
        briefing?.agentSummary && (
          <div className="rounded-lg border border-indigo-500/30 bg-gradient-to-r from-indigo-950/60 via-[#111827] to-sky-950/40 px-3.5 py-2.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                <span>6AM Morning Brief</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {briefing.feedStatus.marketCount} markets ·{' '}
                {briefing.feedStatus.rssCount} headlines ·{' '}
                {formatRelativeTime(briefing.generatedAt)}
              </div>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {briefing.agentSummary}
            </p>
          </div>
        )
      )}

      {error && !briefing && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 shrink-0">
          Live feed server unavailable ({error}). You can still run manual
          What-If shocks and Stress-Test Presets locally.
        </div>
      )}

      {/* Compact Collapsible Active Shocks Bar */}
      <section className="rounded-lg border border-slate-800/90 bg-[#111827]/95 px-3 py-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>Today&apos;s Drivers:</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
              {shockCounts.agentNews > 0 && (
                <span className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-indigo-300 font-medium">
                  {shockCounts.agentNews} News / Agent
                </span>
              )}
              {shockCounts.market > 0 && (
                <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 font-medium">
                  {shockCounts.market} Market Moves (≥1.5σ)
                </span>
              )}
              {shockCounts.manual > 0 && (
                <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-amber-300 font-medium">
                  {shockCounts.manual} {mode === 'preset' ? 'Preset' : 'What-If'}
                </span>
              )}
              {shockCounts.enabledTotal === 0 && (
                <span className="text-slate-500">
                  {isLoading ? 'Loading live feed...' : 'No active shocks'}
                </span>
              )}
            </div>

            {topActiveShocks.length > 0 && (
              <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-slate-800">
                {topActiveShocks.map(({ shock }) => {
                  const pos = shock.magnitude >= 0;
                  return (
                    <button
                      key={shock.id}
                      type="button"
                      onClick={() => setSelectedNodeId(shock.nodeId)}
                      className="inline-flex items-center gap-1 rounded bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/70 px-1.5 py-0.5 text-[11px] text-slate-200 transition"
                    >
                      <span className="truncate max-w-[110px]">
                        {nodeMap.get(shock.nodeId)?.label ?? shock.label}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          pos ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatSignedPct(shock.magnitude, 0)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 relative shrink-0">
            {manualShocks.length > 0 && mode === 'live' && (
              <button
                type="button"
                onClick={clearManualShocks}
                className="text-[11px] text-slate-400 hover:text-rose-300 transition"
              >
                Clear What-Ifs
              </button>
            )}

            <button
              type="button"
              onClick={() => setShocksExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700/70 transition"
            >
              <SlidersHorizontal className="h-3 w-3 text-slate-400" />
              <span>Manage ({displayedShocks.length})</span>
              {shocksExpanded ? (
                <ChevronUp className="h-3 w-3 text-slate-400" />
              ) : (
                <ChevronDown className="h-3 w-3 text-slate-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setInjectOpen((prev) => !prev);
                setTimeout(() => injectInputRef.current?.focus(), 40);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/25 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>What-If</span>
            </button>

            {injectOpen && (
              <div className="absolute right-0 top-8 z-50 w-80 rounded-lg border border-slate-700 bg-[#0d1320] p-2 shadow-2xl">
                <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2 py-1 mb-1.5">
                  <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <input
                    ref={injectInputRef}
                    type="text"
                    value={injectQuery}
                    onChange={(e) => setInjectQuery(e.target.value)}
                    placeholder="Search node or ticker to shock..."
                    className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setInjectOpen(false)}
                    className="text-slate-500 hover:text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/70">
                  {injectCandidates.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between gap-2 py-1.5 px-1.5 hover:bg-slate-800/60 rounded text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-200 truncate">
                          {n.label}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {CATEGORY_META[n.category].shortLabel}
                          {n.ticker ? ` · ${n.ticker}` : ''} · {n.region}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            upsertManualShock(
                              n.id,
                              0.35,
                              n.label,
                              'Manual +35% shock'
                            );
                            setInjectOpen(false);
                            setInjectQuery('');
                          }}
                          className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 hover:bg-emerald-500/30"
                        >
                          +35%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            upsertManualShock(
                              n.id,
                              -0.35,
                              n.label,
                              'Manual -35% shock'
                            );
                            setInjectOpen(false);
                            setInjectQuery('');
                          }}
                          className="rounded bg-rose-500/20 border border-rose-500/40 px-1.5 py-0.5 font-mono text-[10px] text-rose-300 hover:bg-rose-500/30"
                        >
                          -35%
                        </button>
                      </div>
                    </div>
                  ))}
                  {injectCandidates.length === 0 && (
                    <div className="py-3 text-center text-xs text-slate-500">
                      No matching nodes
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {shocksExpanded && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-800/90">
            {displayedShocks.length === 0 ? (
              <div className="py-3 text-center text-xs text-slate-400">
                No active shocks. Click <span className="text-sky-300">+ What-If</span>{' '}
                above or select a Stress-Test Preset in the top bar.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2">
                {displayedShocks.map(renderShockCard)}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Focused Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-2 shrink-0">
        <div className="flex items-center gap-1 rounded-lg bg-[#111827] border border-slate-800 p-1">
          <button
            type="button"
            onClick={() => setSubTab('takeaways')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              subTab === 'takeaways'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Key Takeaways</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('markets')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              subTab === 'markets'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>All Markets</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.2 font-mono text-[10px] text-slate-300 tabular-nums">
              {tableRows.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('shocks')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              subTab === 'shocks'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            <span>Shocks &amp; News</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.2 font-mono text-[10px] text-slate-300 tabular-nums">
              {briefing?.news.length ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('scorecard')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              subTab === 'scorecard'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Scorecard</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.2 font-mono text-[10px] text-slate-300 tabular-nums">
              {scorecard?.totalLogged ?? 0}
            </span>
          </button>
        </div>

        <div className="text-[11px] text-slate-400">
          Click any market card or row to inspect the full causal chain and historical hit rate.
        </div>
      </div>

      {/* TAB 1: KEY TAKEAWAYS (60-Second Morning Scan) */}
      {subTab === 'takeaways' && (
        <div className="space-y-3 pb-4">
          {/* 3-Column Executive Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Column 1: Unpriced Opportunities (Lag) */}
            <div className="rounded-lg border border-sky-500/30 bg-[#111827] p-3 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Unpriced Opportunities (Lag)</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Upstream shocks fired, asset hasn&apos;t moved yet
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDivergenceOnly(true);
                    setSubTab('markets');
                  }}
                  className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>See all</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              {lagOpportunities.length === 0 ? (
                <div className="flex-1 flex items-center justify-center rounded border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                  No major lag divergences detected right now.
                </div>
              ) : (
                <div className="space-y-2">
                  {lagOpportunities.map(({ node, impact, quote, divergence }) => {
                    const net = impact?.netImpact ?? 0;
                    const desc = getSignalDescriptor(net);
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className="w-full rounded-md border border-slate-800 bg-[#0d1320] p-2.5 text-left hover:border-sky-500/50 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-slate-100 truncate">
                              {node.label}
                            </span>
                            {node.ticker && (
                              <span className="rounded bg-slate-800 px-1 font-mono text-[10px] text-slate-300 shrink-0">
                                {node.ticker}
                              </span>
                            )}
                          </div>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${desc.toneClass}`}
                          >
                            {desc.label}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2">
                            <StrengthBar netImpact={net} />
                            <span className="text-sky-300 font-medium">
                              {divergence.label}
                            </span>
                          </div>
                          {quote && (
                            <span className="font-mono text-slate-400 tabular-nums shrink-0">
                              Now {formatSignedPct(quote.pctChange, 1)}
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 text-[11px] text-slate-400 truncate">
                          {formatChainText(
                            impact?.topPaths[0],
                            nodeMap,
                            Boolean(impact?.isShocked)
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Column 2: Biggest Downstream Winners */}
            <div className="rounded-lg border border-emerald-500/25 bg-[#111827] p-3 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Top Downstream Winners</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Strongest bullish ripple effects across markets
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDivergenceOnly(false);
                    setSubTab('markets');
                  }}
                  className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Full board</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              {topWinners.length === 0 ? (
                <div className="flex-1 flex items-center justify-center rounded border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                  No bullish downstream ripples &gt; 4% under current horizon.
                </div>
              ) : (
                <div className="space-y-2">
                  {topWinners.map(({ node, impact, quote }) => {
                    const net = impact?.netImpact ?? 0;
                    const desc = getSignalDescriptor(net);
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className="w-full rounded-md border border-slate-800 bg-[#0d1320] p-2.5 text-left hover:border-emerald-500/50 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-slate-100 truncate">
                              {node.label}
                            </span>
                            {node.ticker && (
                              <span className="rounded bg-slate-800 px-1 font-mono text-[10px] text-slate-300 shrink-0">
                                {node.ticker}
                              </span>
                            )}
                          </div>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${desc.toneClass}`}
                          >
                            {desc.label}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2">
                            <StrengthBar netImpact={net} />
                            <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                              {formatSignedPct(net)}
                            </span>
                          </div>
                          {quote ? (
                            <span className="font-mono text-slate-400 tabular-nums shrink-0">
                              Live {formatSignedPct(quote.pctChange, 1)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500">
                              {impact?.minHop}-hop
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 text-[11px] text-slate-400 truncate">
                          {formatChainText(
                            impact?.topPaths[0],
                            nodeMap,
                            Boolean(impact?.isShocked)
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Column 3: Biggest Downstream Casualties */}
            <div className="rounded-lg border border-rose-500/25 bg-[#111827] p-3 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                    <TrendingDown className="h-3.5 w-3.5" />
                    <span>Top Downstream Casualties</span>
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Strongest bearish pressure from active shocks
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDivergenceOnly(false);
                    setSubTab('markets');
                  }}
                  className="text-[11px] text-rose-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Full board</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              {topLosers.length === 0 ? (
                <div className="flex-1 flex items-center justify-center rounded border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
                  No bearish downstream ripples &lt; -4% under current horizon.
                </div>
              ) : (
                <div className="space-y-2">
                  {topLosers.map(({ node, impact, quote }) => {
                    const net = impact?.netImpact ?? 0;
                    const desc = getSignalDescriptor(net);
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className="w-full rounded-md border border-slate-800 bg-[#0d1320] p-2.5 text-left hover:border-rose-500/50 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-slate-100 truncate">
                              {node.label}
                            </span>
                            {node.ticker && (
                              <span className="rounded bg-slate-800 px-1 font-mono text-[10px] text-slate-300 shrink-0">
                                {node.ticker}
                              </span>
                            )}
                          </div>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${desc.toneClass}`}
                          >
                            {desc.label}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2">
                            <StrengthBar netImpact={net} />
                            <span className="font-mono text-rose-400 font-semibold tabular-nums">
                              {formatSignedPct(net)}
                            </span>
                          </div>
                          {quote ? (
                            <span className="font-mono text-slate-400 tabular-nums shrink-0">
                              Live {formatSignedPct(quote.pctChange, 1)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500">
                              {impact?.minHop}-hop
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 text-[11px] text-slate-400 truncate">
                          {formatChainText(
                            impact?.topPaths[0],
                            nodeMap,
                            Boolean(impact?.isShocked)
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Hidden 2nd-6th Order Ripples (2-column) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Hidden Beneficiaries */}
            <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Hidden 2nd–6th Order Winners</span>
                </h3>
                <span className="text-[10px] text-slate-500">
                  Excludes direct 1-hop moves
                </span>
              </div>
              {beneficiaries.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  No indirect 2+ hop upside ripples &gt; +3% under current horizon.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {beneficiaries.map((imp) => {
                    const n = nodeMap.get(imp.nodeId);
                    const topPath = imp.topPaths[0];
                    return (
                      <button
                        key={imp.nodeId}
                        type="button"
                        onClick={() => setSelectedNodeId(imp.nodeId)}
                        className="rounded-md border border-slate-800 bg-[#0d1320] px-2.5 py-2 text-left hover:border-emerald-500/40 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-100 truncate">
                            {n?.label ?? imp.nodeId}
                          </span>
                          <span className="font-mono text-xs font-semibold text-emerald-400 shrink-0 tabular-nums">
                            {formatSignedPct(imp.netImpact)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                          <span className="truncate">
                            {formatChainText(topPath, nodeMap, false)}
                          </span>
                          <span className="rounded bg-slate-800 px-1 py-0.2 text-slate-400 shrink-0">
                            {imp.minHop}-hop
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hidden Casualties */}
            <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>Hidden 2nd–6th Order Casualties</span>
                </h3>
                <span className="text-[10px] text-slate-500">
                  Excludes direct 1-hop moves
                </span>
              </div>
              {casualties.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  No indirect 2+ hop downside ripples &lt; -3% under current horizon.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {casualties.map((imp) => {
                    const n = nodeMap.get(imp.nodeId);
                    const topPath = imp.topPaths[0];
                    return (
                      <button
                        key={imp.nodeId}
                        type="button"
                        onClick={() => setSelectedNodeId(imp.nodeId)}
                        className="rounded-md border border-slate-800 bg-[#0d1320] px-2.5 py-2 text-left hover:border-rose-500/40 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-100 truncate">
                            {n?.label ?? imp.nodeId}
                          </span>
                          <span className="font-mono text-xs font-semibold text-rose-400 shrink-0 tabular-nums">
                            {formatSignedPct(imp.netImpact)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                          <span className="truncate">
                            {formatChainText(topPath, nodeMap, false)}
                          </span>
                          <span className="rounded bg-slate-800 px-1 py-0.2 text-slate-400 shrink-0">
                            {imp.minHop}-hop
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Cross-Current Tension Strip */}
          {tensionAlerts.length > 0 && (
            <div className="rounded-lg border border-amber-500/25 bg-[#111827] p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Cross-Current Tension Watch</span>
                </h3>
                <span className="text-[10px] text-slate-400">
                  Markets pulled in opposite directions by competing causal chains
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {tensionAlerts.map((imp) => {
                  const n = nodeMap.get(imp.nodeId);
                  return (
                    <button
                      key={imp.nodeId}
                      type="button"
                      onClick={() => setSelectedNodeId(imp.nodeId)}
                      className="flex items-center justify-between gap-2 rounded border border-amber-500/25 bg-[#0d1320] px-2.5 py-2 text-left hover:border-amber-500/50 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {n?.label ?? imp.nodeId}
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          Net {formatSignedPct(imp.netImpact)} · Gross{' '}
                          {(imp.absSum * 100).toFixed(0)}%
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300 shrink-0 tabular-nums">
                        <Flame className="h-2.5 w-2.5" />
                        {imp.tension.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live RSS Headlines Card on Key Takeaways */}
          {briefing?.news && briefing.news.length > 0 && (
            <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <Newspaper className="h-3.5 w-3.5" />
                  <span>Live RSS Headlines</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setSubTab('shocks')}
                  className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>All {briefing.news.length} headlines</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
                {briefing.news.slice(0, 8).map((item) => {
                  const matchedNode = item.matchedNodeId
                    ? nodeMap.get(item.matchedNodeId)
                    : undefined;
                  return (
                    <div
                      key={item.id}
                      className="rounded border border-slate-800/80 bg-[#0d1320] p-2 text-[11px] flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mb-1">
                          <span className="font-medium text-slate-400 truncate">
                            {item.source}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {formatRelativeTime(item.pubDate)}
                          </span>
                        </div>
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-slate-200 hover:text-sky-300 leading-snug line-clamp-2 block"
                        >
                          {item.title}
                        </a>
                      </div>
                      {matchedNode && (
                        <button
                          type="button"
                          onClick={() => setSelectedNodeId(matchedNode.id)}
                          className="self-start rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/25 truncate max-w-full"
                        >
                          {matchedNode.label}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL MARKETS TABLE */}
      {subTab === 'markets' && (
        <section className="flex flex-col rounded-lg border border-slate-800/90 bg-[#111827] flex-1 min-h-[420px] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !usTickersOnly;
                  setUsTickersOnly(next);
                  if (next) setCategoryFilter('all');
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition border ${
                  usTickersOnly
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-slate-800/70 text-slate-200 border-slate-700/80 hover:border-emerald-500/40 hover:text-emerald-200'
                }`}
                title="Show investable US ETFs, sector funds, and US equity/bond benchmarks"
              >
                <span>US Tickers</span>
                <span className="rounded bg-slate-900/80 px-1 font-mono text-[10px] text-slate-300 tabular-nums">
                  {usTickerCount}
                </span>
              </button>

              {FILTER_PILLS.map((pill) => {
                const active = !usTickersOnly && categoryFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setUsTickersOnly(false);
                      setCategoryFilter(pill.id);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-800/60'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0b101b] px-2 py-1">
                <Search className="h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter asset, ticker, region..."
                  className="w-40 sm:w-48 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-slate-500 hover:text-slate-300"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDivergenceOnly(!divergenceOnly)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  divergenceOnly
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:text-white'
                }`}
              >
                Lag / Divergence Only
              </button>

              <button
                type="button"
                onClick={() => setHideLowSignal((prev) => !prev)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  hideLowSignal
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:text-white'
                }`}
                title="Hide assets with < 4% predicted move and < 1.2σ overnight move"
              >
                {hideLowSignal ? 'Hiding Noise (<4%)' : 'Showing All 195'}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#0d1320] text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pl-3 pr-2">Asset / Market</th>
                  <th className="py-2 px-2">Predicted Signal</th>
                  <th className="py-2 px-2 text-right">Overnight Move</th>
                  <th className="py-2 px-2">Divergence / Status</th>
                  <th className="py-2 px-2 text-center">Tension</th>
                  <th className="py-2 pl-2 pr-3">Causal Chain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 tabular-nums">
                {tableRows.map(({ node, impact, quote, divergence }) => {
                  const isSelected = selectedNodeId === node.id;
                  const net = impact?.netImpact ?? 0;
                  const tension = impact?.tension ?? 0;
                  const topPath = impact?.topPaths[0];
                  const catMeta = CATEGORY_META[node.category];
                  const desc = getSignalDescriptor(net);
                  const chainSummary = formatChainText(
                    topPath,
                    nodeMap,
                    Boolean(impact?.isShocked)
                  );

                  return (
                    <tr
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`cursor-pointer transition ${
                        isSelected
                          ? 'bg-sky-500/15 hover:bg-sky-500/20'
                          : 'hover:bg-slate-800/45'
                      }`}
                    >
                      <td className="py-2 pl-3 pr-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${catMeta.dotClass}`}
                            title={catMeta.label}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-slate-100 truncate">
                                {node.label}
                              </span>
                              {node.ticker && (
                                <span className="rounded bg-slate-800 px-1 py-0.2 font-mono text-[10px] text-slate-300 border border-slate-700/70 shrink-0">
                                  {node.ticker}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                              <span>{node.region}</span>
                              {quote && (
                                <span
                                  className={`rounded px-1 font-semibold uppercase ${
                                    quote.sessionStatus === 'live'
                                      ? 'bg-emerald-500/15 text-emerald-400'
                                      : quote.sessionStatus === 'yesterday'
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {quote.sessionStatus === 'yesterday'
                                    ? 'YEST'
                                    : quote.sessionStatus.toUpperCase()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2 px-2 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <StrengthBar netImpact={net} />
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${desc.toneClass}`}
                          >
                            {desc.label}
                          </span>
                          <span
                            className={`font-mono text-[11px] ${
                              net > 0.01
                                ? 'text-emerald-400'
                                : net < -0.01
                                  ? 'text-rose-400'
                                  : 'text-slate-500'
                            }`}
                          >
                            {Math.abs(net) >= 0.005
                              ? formatSignedPct(net)
                              : '0.0%'}
                          </span>
                        </div>
                      </td>

                      <td className="py-2 px-2 text-right whitespace-nowrap">
                        {quote ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className={`font-mono font-medium ${
                                quote.pctChange > 0
                                  ? 'text-emerald-400'
                                  : quote.pctChange < 0
                                    ? 'text-rose-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {formatSignedPct(quote.pctChange, 2)}
                            </span>
                            <span className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-300">
                              {quote.zScore >= 0 ? '+' : ''}
                              {quote.zScore.toFixed(1)}σ
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>

                      <td className="py-2 px-2 whitespace-nowrap">
                        {divergence.status === 'lag_opportunity' ? (
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              net >= 0
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {divergence.label}
                          </span>
                        ) : divergence.status === 'contrarian' ? (
                          <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            {divergence.label}
                          </span>
                        ) : divergence.status === 'aligned' ? (
                          <span className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
                            Pricing In
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            {divergence.label}
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-2 text-center whitespace-nowrap">
                        {tension >= 0.15 ? (
                          <span
                            className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300"
                            title="Cross-current tension: competing positive & negative causal paths"
                          >
                            <Flame className="h-3 w-3" />
                            {tension.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-slate-700">—</span>
                        )}
                      </td>

                      <td className="py-2 pl-2 pr-3 max-w-[260px]">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="block truncate text-[11px] text-slate-300"
                            title={chainSummary}
                          >
                            {chainSummary}
                          </span>
                          {topPath && !impact?.isShocked && (
                            <span className="text-[10px] text-slate-500 shrink-0">
                              ({formatLagDays(topPath.cumulativeLagDays)})
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {tableRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      No markets match the current filter. Try toggling off &quot;Hiding Noise&quot;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: SHOCKS & NEWS */}
      {subTab === 'shocks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pb-4 flex-1 min-h-0">
          {/* Left 7 cols: Full Interactive Shocks */}
          <section className="lg:col-span-7 rounded-lg border border-slate-800/90 bg-[#111827] p-3 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Zap className="h-3.5 w-3.5 text-amber-400" />
                  <span>All Active &amp; Detected Shocks</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Toggle individual drivers on/off or drag sliders to test sensitivity.
                </p>
              </div>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                {shockCounts.enabledTotal} / {displayedShocks.length} enabled
              </span>
            </div>

            {displayedShocks.length === 0 ? (
              <div className="rounded border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
                No active shocks. Use <span className="text-sky-300">+ What-If</span>{' '}
                above or pick a Stress-Test Preset.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {displayedShocks.map(renderShockCard)}
              </div>
            )}
          </section>

          {/* Right 5 cols: Live RSS Headlines */}
          <section className="lg:col-span-5 rounded-lg border border-slate-800/90 bg-[#111827] p-3 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                <Newspaper className="h-3.5 w-3.5" />
                <span>Live RSS Headlines</span>
              </h3>
              <span className="text-[10px] text-slate-500 tabular-nums">
                {briefing?.news.length ?? 0} stories
              </span>
            </div>

            {!briefing?.news || briefing.news.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No RSS headlines loaded yet. Click Refresh Now in the top bar.
              </p>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1">
                {briefing.news.slice(0, 25).map((item) => {
                  const matchedNode = item.matchedNodeId
                    ? nodeMap.get(item.matchedNodeId)
                    : undefined;
                  return (
                    <div
                      key={item.id}
                      className="rounded border border-slate-800/80 bg-[#0d1320] p-2.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mb-1">
                        <span className="font-medium text-slate-400 truncate">
                          {item.source}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatRelativeTime(item.pubDate)}
                        </span>
                      </div>
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-slate-200 hover:text-sky-300 leading-snug block"
                      >
                        {item.title}
                      </a>
                      {matchedNode && (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedNodeId(matchedNode.id)}
                            className="rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/25"
                          >
                            {matchedNode.label}
                          </button>
                          {item.polarity && (
                            <span
                              className={`font-mono text-[10px] ${
                                item.polarity > 0
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                              }`}
                            >
                              {item.polarity > 0 ? '+Bull/Shock' : '-Bear/Drop'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: PREDICTION SCORECARD */}
      {subTab === 'scorecard' && (
        <div className="space-y-3 pb-4 flex-1 min-h-0 flex flex-col">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-lg border border-slate-800/90 bg-[#111827] p-3">
              <div className="text-[11px] font-medium text-slate-400">
                Predictions Logged
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-100 tabular-nums">
                {scorecard?.totalLogged ?? 0}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                Auto-saved daily for ≥8% ripples
              </div>
            </div>

            {(['d1', 'd5', 'd20'] as const).map((horizonKey) => {
              const label =
                horizonKey === 'd1'
                  ? '1-Day Hit Rate'
                  : horizonKey === 'd5'
                    ? '5-Day Hit Rate'
                    : '20-Day Hit Rate';
              const stats = scorecard?.horizons[horizonKey];
              const rate = stats?.hitRate;
              const avgRet = stats?.avgAlignedReturn;
              return (
                <div
                  key={horizonKey}
                  className="rounded-lg border border-slate-800/90 bg-[#111827] p-3"
                >
                  <div className="text-[11px] font-medium text-slate-400">
                    {label}
                  </div>
                  <div
                    className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                      rate === null || rate === undefined
                        ? 'text-slate-500'
                        : rate >= 0.55
                          ? 'text-emerald-400'
                          : rate >= 0.45
                            ? 'text-amber-300'
                            : 'text-rose-400'
                    }`}
                  >
                    {rate !== null && rate !== undefined
                      ? `${(rate * 100).toFixed(0)}%`
                      : 'Pending'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                    {stats && stats.gradedCount > 0
                      ? `${stats.hits}/${stats.gradedCount} calls · avg ${avgRet !== null && avgRet !== undefined ? formatSignedPct(avgRet, 2) : '—'}`
                      : 'Awaiting future price bars'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Driver Regime Breakdown */}
          {scorecard?.byRegime && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 shrink-0">
              {(
                [
                  'geopolitics',
                  'climate_supply',
                  'macro_policy',
                  'market_momentum',
                ] as DriverRegime[]
              ).map((regimeKey) => {
                const meta = REGIME_META[regimeKey];
                const rStats = scorecard.byRegime[regimeKey];
                const rate = rStats?.hitRate;
                return (
                  <div
                    key={regimeKey}
                    className="rounded-lg border border-slate-800/80 bg-[#0d1320] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-200 truncate">
                          {meta.label}
                        </span>
                        <span
                          className={`rounded border px-1 py-0.2 text-[9px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.stabilityTag}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                        {rStats?.totalLogged ?? 0} logged
                        {rStats && rStats.gradedCount > 0
                          ? ` · ${rStats.hits}/${rStats.gradedCount} (${rStats.horizonLabel})`
                          : ''}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        rate === null || rate === undefined
                          ? 'text-slate-500'
                          : rate >= 0.55
                            ? 'text-emerald-400'
                            : rate >= 0.45
                              ? 'text-amber-300'
                              : 'text-rose-400'
                      }`}
                    >
                      {rate !== null && rate !== undefined
                        ? `${(rate * 100).toFixed(0)}%`
                        : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Active Calibration Loop Banner */}
          {scorecard?.calibration && (
            <div className="rounded-lg border border-indigo-500/25 bg-[#0d1320] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                <span className="text-[11px] font-semibold text-indigo-300 shrink-0">
                  Self-Calibration Active
                </span>
                <span className="text-[11px] text-slate-300 truncate">
                  {scorecard.calibration.summaryNote}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums">
                {(
                  [
                    'geopolitics',
                    'climate_supply',
                    'macro_policy',
                    'market_momentum',
                  ] as DriverRegime[]
                ).map((r) => {
                  const mult = scorecard.calibration?.regimeMultipliers[r] ?? 1;
                  return (
                    <span
                      key={r}
                      className="rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-slate-300"
                    >
                      {REGIME_META[r].label.split(' ')[0]}: {mult.toFixed(2)}×
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Per-Driver Track Record */}
          {scorecard?.byDriver && scorecard.byDriver.length > 0 && (
            <div className="rounded-lg border border-slate-800/80 bg-[#0d1320] px-3 py-2 shrink-0">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-slate-200">
                  Per-Driver Track Record &amp; Live Weighting
                </span>
                <span className="text-[10px] text-slate-500">
                  Drivers &lt;40% (≥3 graded) are automatically dampened; ≥65% boosted
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {scorecard.byDriver.slice(0, 8).map((drv) => {
                  const rate = drv.hitRate;
                  const multChanged = Math.abs(drv.multiplier - 1) >= 0.01;
                  return (
                    <button
                      key={drv.driverNodeId}
                      type="button"
                      onClick={() => setSelectedNodeId(drv.driverNodeId)}
                      className="inline-flex items-center gap-1.5 rounded border border-slate-800 bg-[#111827] hover:border-sky-500/40 px-2 py-1 text-[11px] transition"
                    >
                      <span className="text-slate-200 font-medium truncate max-w-[150px]">
                        {drv.label}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          rate === null
                            ? 'text-slate-400'
                            : rate >= 0.6
                              ? 'text-emerald-400'
                              : rate >= 0.4
                                ? 'text-amber-300'
                                : 'text-rose-400'
                        }`}
                      >
                        {drv.hits}/{drv.gradedCount}
                      </span>
                      {multChanged && (
                        <span
                          className={`rounded px-1 font-mono text-[9px] font-semibold ${
                            drv.multiplier < 1
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {drv.multiplier.toFixed(2)}×
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Logged Predictions Table */}
          <section className="flex flex-col rounded-lg border border-slate-800/90 bg-[#111827] flex-1 min-h-[360px] overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3 py-2.5 shrink-0">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  <span>Prediction Tracking Log</span>
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Living per-asset calls graded 1, 5, and 20 trading days after entry, adjusted in place with notes when major news shifts the driver.
                </p>
              </div>
              {scorecard?.updatedAt && (
                <span className="text-[10px] text-slate-500 tabular-nums">
                  Updated {formatRelativeTime(scorecard.updatedAt)}
                </span>
              )}
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#0d1320] text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pl-3 pr-2">Opened / Updated</th>
                    <th className="py-2 px-2">Asset / Ticker</th>
                    <th className="py-2 px-2">Model Call</th>
                    <th className="py-2 px-2">Primary Driver &amp; Regime</th>
                    <th className="py-2 px-2">Skew / Competing Forces</th>
                    <th className="py-2 px-2 text-right">Entry</th>
                    <th className="py-2 px-2 text-center">1D</th>
                    <th className="py-2 px-2 text-center">5D</th>
                    <th className="py-2 pl-2 pr-3 text-center">20D</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 tabular-nums">
                  {(scorecard?.records ?? []).map((rec) => {
                    const regimeKey = rec.driverRegime ?? 'market_momentum';
                    const regimeMeta = REGIME_META[regimeKey];
                    const adjustments = rec.adjustments ?? [];
                    const latestAdj =
                      adjustments.length > 0
                        ? adjustments[adjustments.length - 1]
                        : undefined;
                    const breakdownTitle = (rec.driverBreakdown ?? [])
                      .map(
                        (d) =>
                          `${d.label}: ${formatSignedPct(d.contribution, 0)}`
                      )
                      .join(' | ');
                    const adjTitle = adjustments
                      .map((a) => `[${a.date}] ${a.note}`)
                      .join('\n');
                    const cellTitle = [breakdownTitle, adjTitle]
                      .filter(Boolean)
                      .join('\n\n');

                    const renderOutcome = (out?: PredictionOutcome) => {
                      if (!out) {
                        return (
                          <span className="rounded bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-500">
                            Pending
                          </span>
                        );
                      }
                      return (
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            out.hit
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                          }`}
                          title={`Graded on ${out.evalDate} @ ${out.evalPrice.toFixed(2)}`}
                        >
                          {out.hit ? 'HIT' : 'MISS'} {formatSignedPct(out.actualReturn, 1)}
                        </span>
                      );
                    };

                    return (
                      <tr
                        key={rec.id}
                        onClick={() => setSelectedNodeId(rec.nodeId)}
                        className="cursor-pointer hover:bg-slate-800/45 transition"
                      >
                        <td className="py-2 pl-3 pr-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          <div className="text-slate-300">{rec.date}</div>
                          {rec.lastUpdatedAt && (
                            <div className="text-[10px] text-slate-500">
                              Upd {formatRelativeTime(rec.lastUpdatedAt)}
                            </div>
                          )}
                          {rec.closedReason === 'direction_flipped' && (
                            <span className="mt-0.5 inline-block rounded bg-slate-800 px-1 py-0.2 text-[9px] text-slate-400">
                              Archived (Flipped)
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-100">
                              {rec.label}
                            </span>
                            <span className="rounded bg-slate-800 px-1 font-mono text-[10px] text-slate-300">
                              {rec.ticker}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-2 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-0.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                rec.direction === 'up'
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                  : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {rec.direction === 'up' ? 'BULLISH ↑' : 'BEARISH ↓'}{' '}
                              {formatSignedPct(rec.predictedImpact, 0)}
                            </span>
                            {adjustments.length > 0 && (
                              <span
                                className="rounded bg-sky-500/15 border border-sky-500/30 px-1 py-0.2 font-mono text-[9px] text-sky-300"
                                title={adjTitle}
                              >
                                Adjusted ×{adjustments.length}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2 max-w-[210px]">
                          <span className="block truncate text-[11px] text-slate-200">
                            {rec.topDriver}
                          </span>
                          <div className="mt-0.5 flex items-center gap-1">
                            <span
                              className={`rounded border px-1 py-0.2 text-[9px] font-semibold ${regimeMeta.badgeClass}`}
                            >
                              {regimeMeta.label} · {regimeMeta.stabilityTag}
                            </span>
                          </div>
                        </td>
                        <td
                          className="py-2 px-2 max-w-[240px]"
                          title={cellTitle || rec.skewNote}
                        >
                          <span className="block truncate text-[11px] text-slate-300">
                            {latestAdj ? latestAdj.note : (rec.skewNote ?? '—')}
                          </span>
                          <div className="mt-0.5 flex items-center gap-2">
                            {latestAdj && rec.skewNote && (
                              <span className="truncate text-[10px] text-slate-500">
                                {rec.skewNote}
                              </span>
                            )}
                            {rec.tensionAtCall !== undefined &&
                              rec.tensionAtCall >= 0.15 && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 font-mono shrink-0">
                                  <Flame className="h-2.5 w-2.5" />
                                  {rec.tensionAtCall.toFixed(2)}
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[11px] text-slate-300 whitespace-nowrap">
                          {rec.baselinePrice.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-2 px-2 text-center whitespace-nowrap">
                          {renderOutcome(rec.outcome1d)}
                        </td>
                        <td className="py-2 px-2 text-center whitespace-nowrap">
                          {renderOutcome(rec.outcome5d)}
                        </td>
                        <td className="py-2 pl-2 pr-3 text-center whitespace-nowrap">
                          {renderOutcome(rec.outcome20d)}
                        </td>
                      </tr>
                    );
                  })}
                  {(!scorecard || scorecard.records.length === 0) && (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-8 text-center text-xs text-slate-500"
                      >
                        No predictions logged yet. Run Refresh Now to log today&apos;s morning predictions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
