import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Crosshair,
  Flame,
  History,
  Trash2,
  Waypoints,
  X,
  Zap,
} from 'lucide-react';
import { useMemo } from 'react';
import { computeDivergence } from '../engine/divergence';
import { useBriefingStore, useSimulation } from '../store/briefingStore';
import { useGraphStore } from '../store/graphStore';
import {
  CATEGORY_META,
  formatLagDays,
  formatSignedPct,
  useUiStore,
} from '../store/uiStore';

const QUICK_SHOCK_LEVELS = [-0.5, -0.25, 0.25, 0.5];

export function NodeInspector() {
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useUiStore((s) => s.setSelectedNodeId);
  const setHighlightedPath = useUiStore((s) => s.setHighlightedPath);
  const clearHighlightedPath = useUiStore((s) => s.clearHighlightedPath);
  const focusNodeOnGraph = useUiStore((s) => s.focusNodeOnGraph);
  const setActiveView = useUiStore((s) => s.setActiveView);

  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);

  const briefing = useBriefingStore((s) => s.briefing);
  const manualShocks = useBriefingStore((s) => s.manualShocks);
  const upsertManualShock = useBriefingStore((s) => s.upsertManualShock);
  const removeManualShock = useBriefingStore((s) => s.removeManualShock);

  const simulation = useSimulation();

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const node = selectedNodeId ? nodeMap.get(selectedNodeId) : undefined;

  const incomingEdges = useMemo(
    () => (node ? edges.filter((e) => e.target === node.id) : []),
    [edges, node]
  );
  const outgoingEdges = useMemo(
    () => (node ? edges.filter((e) => e.source === node.id) : []),
    [edges, node]
  );

  const leadLagEntries = useMemo(() => {
    if (!node || !briefing?.leadLagStats) return [];
    return briefing.leadLagStats.filter(
      (entry) => entry.sourceId === node.id || entry.targetId === node.id
    );
  }, [briefing?.leadLagStats, node]);

  if (!node) return null;

  const impact = simulation.nodeImpacts[node.id];
  const quote = briefing?.quotes[node.id];
  const divergence = computeDivergence(impact, quote);
  const catMeta = CATEGORY_META[node.category];

  const manualShock = manualShocks.find((s) => s.nodeId === node.id);
  const currentManualMag = manualShock?.enabled ? manualShock.magnitude : 0;

  const netImpact = impact?.netImpact ?? 0;
  const tension = impact?.tension ?? 0;

  return (
    <aside className="fixed inset-y-0 right-0 top-[52px] z-40 flex w-full max-w-[400px] flex-col border-l border-slate-800 bg-[#0d1320] shadow-2xl lg:static lg:top-0 lg:z-20 lg:w-[390px] xl:w-[420px] shrink-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800/90 px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${catMeta.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${catMeta.dotClass}`} />
              {catMeta.shortLabel}
            </span>
            {node.ticker && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-200 border border-slate-700/80">
                {node.ticker}
              </span>
            )}
            <span className="text-[11px] text-slate-400">{node.region}</span>
          </div>
          <h2 className="text-base font-semibold text-slate-100 leading-snug">
            {node.label}
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">{node.subcategory}</p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => focusNodeOnGraph(node.id)}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/70 px-2 py-1 text-[11px] font-medium text-sky-300 hover:border-sky-500/50 hover:bg-slate-800 transition"
            title="Focus this node on the Causal Graph"
          >
            <Crosshair className="h-3 w-3" />
            <span>Graph</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedNodeId(null)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Live Quote + Model Prediction Summary */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-slate-800 bg-[#111827] p-2.5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-500">
              <span>Predicted Ripple</span>
              {impact && Number.isFinite(impact.minHop) && (
                <span className="font-mono text-slate-400">
                  {impact.minHop === 0 ? 'Direct' : `${impact.minHop}-hop`}
                </span>
              )}
            </div>
            <div
              className={`mt-1 text-lg font-semibold tabular-nums ${
                netImpact > 0.01
                  ? 'text-emerald-400'
                  : netImpact < -0.01
                    ? 'text-rose-400'
                    : 'text-slate-300'
              }`}
            >
              {formatSignedPct(netImpact)}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              {tension >= 0.15 && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 tabular-nums">
                  <Flame className="h-2.5 w-2.5" />
                  Tension {tension.toFixed(2)}
                </span>
              )}
              {impact?.isShocked && (
                <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                  <Zap className="h-2.5 w-2.5" />
                  Shocked
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#111827] p-2.5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-500">
              <span>Live Quote</span>
              {quote && (
                <span
                  className={`rounded px-1 py-0.2 text-[9px] font-semibold uppercase ${
                    quote.sessionStatus === 'live'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : quote.sessionStatus === 'yesterday'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-700/70 text-slate-300'
                  }`}
                >
                  {quote.sessionStatus}
                </span>
              )}
            </div>
            {quote ? (
              <>
                <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                  <span
                    className={`text-lg font-semibold ${
                      quote.pctChange > 0
                        ? 'text-emerald-400'
                        : quote.pctChange < 0
                          ? 'text-rose-400'
                          : 'text-slate-300'
                    }`}
                  >
                    {formatSignedPct(quote.pctChange, 2)}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    {quote.zScore >= 0 ? '+' : ''}
                    {quote.zScore.toFixed(1)}σ
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                  Px {quote.price.toFixed(2)} · 60d Vol{' '}
                  {(quote.volatility60d * 100).toFixed(1)}%
                </div>
              </>
            ) : (
              <div className="mt-2 text-xs text-slate-500">
                No live ticker feed
              </div>
            )}
          </div>
        </div>

        {/* Divergence Pill */}
        {divergence.status !== 'neutral' && (
          <div
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
              divergence.status === 'lag_opportunity'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : divergence.status === 'contrarian'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-sky-500/30 bg-sky-500/10 text-sky-200'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>{divergence.label}</span>
            </div>
            <span className="font-mono text-[11px] tabular-nums opacity-85">
              Gap {(divergence.gap * 100).toFixed(0)}pt
            </span>
          </div>
        )}

        {/* Inline What-If Shock Injector */}
        <div className="rounded-lg border border-slate-800 bg-[#111827] p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              Inject What-If Shock
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  currentManualMag > 0
                    ? 'text-emerald-400'
                    : currentManualMag < 0
                      ? 'text-rose-400'
                      : 'text-slate-400'
                }`}
              >
                {formatSignedPct(currentManualMag, 0)}
              </span>
              {manualShock && (
                <button
                  type="button"
                  onClick={() => removeManualShock(node.id)}
                  className="text-slate-400 hover:text-rose-400 transition"
                  title="Remove manual shock"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={currentManualMag}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (Math.abs(val) < 0.01) {
                removeManualShock(node.id);
              } else {
                upsertManualShock(
                  node.id,
                  val,
                  node.label,
                  'Manual what-if shock'
                );
              }
            }}
            className="w-full accent-sky-400 cursor-pointer"
          />

          <div className="mt-2 flex items-center justify-between gap-1">
            {QUICK_SHOCK_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() =>
                  upsertManualShock(
                    node.id,
                    lvl,
                    node.label,
                    'Manual what-if shock'
                  )
                }
                className={`flex-1 rounded border py-1 text-[11px] font-mono tabular-nums transition ${
                  Math.abs(currentManualMag - lvl) < 0.02
                    ? 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {lvl > 0 ? `+${lvl * 100}%` : `${lvl * 100}%`}
              </button>
            ))}
          </div>
        </div>

        {/* Historical Lead-Lag Calibration */}
        {leadLagEntries.length > 0 && (
          <section className="rounded-lg border border-slate-800 bg-[#111827] p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-2">
              <History className="h-3.5 w-3.5 text-indigo-400" />
              <span>Historical Lead-Lag Calibration</span>
            </div>
            <div className="space-y-2">
              {leadLagEntries.map((entry) => {
                const isSource = entry.sourceId === node.id;
                const peerId = isSource ? entry.targetId : entry.sourceId;
                const peerNode = nodeMap.get(peerId);
                return (
                  <div
                    key={`${entry.sourceId}-${entry.targetId}`}
                    className="rounded border border-slate-800/90 bg-[#0b101b] p-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(peerId)}
                        className="font-medium text-sky-300 hover:underline text-left truncate"
                      >
                        {isSource ? 'Drives → ' : 'Driven by ← '}
                        {peerNode?.label ?? peerId}
                      </button>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                        n={entry.sampleSize} (&gt;{entry.thresholdSigma}σ)
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-1 text-center tabular-nums">
                      <div className="rounded bg-slate-900/90 px-1 py-1">
                        <div className="text-[9px] text-slate-500">1D Avg</div>
                        <div
                          className={
                            entry.avgReturn1d >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }
                        >
                          {formatSignedPct(entry.avgReturn1d, 2)}
                        </div>
                      </div>
                      <div className="rounded bg-slate-900/90 px-1 py-1">
                        <div className="text-[9px] text-slate-500">5D Avg</div>
                        <div
                          className={
                            entry.avgReturn5d >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }
                        >
                          {formatSignedPct(entry.avgReturn5d, 2)}
                        </div>
                      </div>
                      <div className="rounded bg-slate-900/90 px-1 py-1">
                        <div className="text-[9px] text-slate-500">20D Avg</div>
                        <div
                          className={
                            entry.avgReturn20d >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }
                        >
                          {formatSignedPct(entry.avgReturn20d, 2)}
                        </div>
                      </div>
                      <div className="rounded bg-slate-900/90 px-1 py-1">
                        <div className="text-[9px] text-slate-500">5D Hit</div>
                        <div className="text-indigo-300 font-semibold">
                          {(entry.hitRate5d * 100).toFixed(0)}%
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Why Did This Move? (Top Causal Paths) */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Waypoints className="h-3.5 w-3.5 text-sky-400" />
              Why Did This Move?
            </h3>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {impact?.topPaths.length ?? 0} paths
            </span>
          </div>

          {!impact || impact.topPaths.length === 0 ? (
            <div className="rounded-lg border border-slate-800/80 bg-[#111827]/60 p-3 text-xs text-slate-500">
              {impact?.isShocked
                ? 'Directly shocked source node (no upstream causal paths arriving).'
                : 'No active causal signal reaching this node under current horizon & shocks.'}
            </div>
          ) : (
            <div className="space-y-2">
              {impact.topPaths.map((path, idx) => {
                const pos = path.contribution >= 0;
                return (
                  <div
                    key={`${path.edgeIds.join('-')}-${idx}`}
                    onMouseEnter={() =>
                      setHighlightedPath(path.nodeIds, path.edgeIds)
                    }
                    onMouseLeave={clearHighlightedPath}
                    className="group rounded-lg border border-slate-800 bg-[#111827] p-2.5 hover:border-sky-500/40 transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            pos ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {formatSignedPct(path.contribution)}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 tabular-nums">
                          {path.hops}h · {formatLagDays(path.cumulativeLagDays)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setHighlightedPath(path.nodeIds, path.edgeIds);
                          setActiveView('graph');
                        }}
                        className="text-[10px] font-medium text-sky-400 opacity-80 hover:opacity-100 hover:underline"
                      >
                        View in Graph →
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-200">
                      {path.nodeIds.map((nid, stepIdx) => {
                        const stepNode = nodeMap.get(nid);
                        const step = path.steps[stepIdx];
                        return (
                          <span
                            key={`${nid}-${stepIdx}`}
                            className="inline-flex items-center gap-1"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedNodeId(nid)}
                              className={`rounded px-1 py-0.5 transition ${
                                nid === node.id
                                  ? 'bg-sky-500/20 text-sky-200 font-medium'
                                  : 'bg-slate-800/80 text-slate-300 hover:text-white'
                              }`}
                            >
                              {stepNode?.label ?? nid}
                            </button>
                            {step && (
                              <span
                                title={step.mechanism}
                                className={`inline-flex items-center text-[10px] font-mono ${
                                  step.polarity > 0
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                <ArrowRight className="h-2.5 w-2.5 mx-0.5" />
                                ({step.polarity > 0 ? '+' : '-'}
                                {step.strength.toFixed(1)})
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    {path.steps.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
                        {path.steps[path.steps.length - 1].mechanism}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Direct Upstream Causes */}
        <section>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
            <ArrowDownRight className="h-3.5 w-3.5 text-amber-400" />
            Upstream Drivers ({incomingEdges.length})
          </h3>
          {incomingEdges.length === 0 ? (
            <p className="text-xs text-slate-500">No upstream links.</p>
          ) : (
            <div className="space-y-1.5">
              {incomingEdges.map((edge) => {
                const src = nodeMap.get(edge.source);
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => setSelectedNodeId(edge.source)}
                    className="w-full text-left rounded-md border border-slate-800/90 bg-[#111827] px-2.5 py-2 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {src?.label ?? edge.source}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold shrink-0 tabular-nums ${
                          edge.polarity > 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {edge.polarity > 0 ? '+' : '-'}
                        {edge.strength.toFixed(2)} · {formatLagDays(edge.lagDays)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                      {edge.mechanism}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Direct Downstream Effects */}
        <section>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
            <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400" />
            Downstream Effects ({outgoingEdges.length})
          </h3>
          {outgoingEdges.length === 0 ? (
            <p className="text-xs text-slate-500">No downstream links.</p>
          ) : (
            <div className="space-y-1.5">
              {outgoingEdges.map((edge) => {
                const tgt = nodeMap.get(edge.target);
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => setSelectedNodeId(edge.target)}
                    className="w-full text-left rounded-md border border-slate-800/90 bg-[#111827] px-2.5 py-2 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {tgt?.label ?? edge.target}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold shrink-0 tabular-nums ${
                          edge.polarity > 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {edge.polarity > 0 ? '+' : '-'}
                        {edge.strength.toFixed(2)} · {formatLagDays(edge.lagDays)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                      {edge.mechanism}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {node.tags.length > 0 && (
          <div className="pt-1 flex flex-wrap gap-1">
            {node.tags.map((tag) => (
              <span
                key={tag}
                className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-400"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {tension >= 0.15 && (
        <div className="border-t border-amber-500/20 bg-amber-500/10 px-4 py-2 flex items-center gap-2 text-[11px] text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span>
            High cross-current tension: offsetting bullish &amp; bearish causal
            forces converge here.
          </span>
        </div>
      )}
    </aside>
  );
}
