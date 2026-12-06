import {
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  GitBranch,
  Search,
  Waypoints,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { findCausalPaths } from '../engine/pathfinder';
import { useGraphStore } from '../store/graphStore';
import {
  CATEGORY_META,
  formatLagDays,
  formatSignedPct,
  useUiStore,
} from '../store/uiStore';
import type { CausalNode } from '../types/graph';

interface NodePickerProps {
  label: string;
  nodes: CausalNode[];
  value: string;
  onChange: (id: string) => void;
}

function NodePicker({ label, nodes, value, onChange }: NodePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(
    () => nodes.find((n) => n.id === value),
    [nodes, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        (n.ticker && n.ticker.toLowerCase().includes(q)) ||
        n.region.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
    );
  }, [nodes, query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={containerRef} className="relative flex-1 min-w-[230px]">
      <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          setTimeout(() => inputRef.current?.focus(), 30);
        }}
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#0d1320] px-3 py-2 text-left text-xs text-slate-100 hover:border-sky-500/50 transition"
      >
        <div className="min-w-0 flex items-center gap-2">
          {selected && (
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                CATEGORY_META[selected.category].dotClass
              }`}
            />
          )}
          <span className="truncate font-medium">
            {selected ? selected.label : 'Select a node...'}
          </span>
          {selected?.ticker && (
            <span className="rounded bg-slate-800 px-1 py-0.2 font-mono text-[10px] text-slate-300 shrink-0">
              {selected.ticker}
            </span>
          )}
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 rounded-lg border border-slate-700 bg-[#0d1320] p-2 shadow-2xl">
          <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2 py-1 mb-1.5">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search node, ticker, region..."
              className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/70">
            {filtered.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onChange(n.id);
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs rounded hover:bg-slate-800/70 transition ${
                  n.id === value ? 'bg-sky-500/15 text-sky-200' : 'text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      CATEGORY_META[n.category].dotClass
                    }`}
                  />
                  <span className="truncate font-medium">{n.label}</span>
                </div>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">
                  {n.ticker ?? CATEGORY_META[n.category].shortLabel}
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="py-4 text-center text-xs text-slate-500">
                No matching nodes
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function PathFinderView() {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);

  const setHighlightedPath = useUiStore((s) => s.setHighlightedPath);
  const clearHighlightedPath = useUiStore((s) => s.clearHighlightedPath);
  const setSelectedNodeId = useUiStore((s) => s.setSelectedNodeId);
  const setActiveView = useUiStore((s) => s.setActiveView);

  const defaultSource = useMemo(
    () =>
      nodes.find((n) => n.category === 'driver')?.id ??
      nodes.find((n) => n.category === 'commodity')?.id ??
      nodes[0]?.id ??
      '',
    [nodes]
  );

  const defaultTarget = useMemo(
    () =>
      nodes.find((n) => n.category === 'index' && n.id !== defaultSource)?.id ??
      nodes.find((n) => n.id !== defaultSource)?.id ??
      '',
    [nodes, defaultSource]
  );

  const [sourceId, setSourceId] = useState(defaultSource);
  const [targetId, setTargetId] = useState(defaultTarget);
  const [sortBy, setSortBy] = useState<'impact' | 'lag'>('impact');

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const rawPaths = useMemo(
    () => findCausalPaths(nodes, edges, sourceId, targetId, 6, 0.8),
    [nodes, edges, sourceId, targetId]
  );

  const sortedPaths = useMemo(() => {
    const copy = [...rawPaths];
    if (sortBy === 'lag') {
      copy.sort(
        (a, b) =>
          a.cumulativeLagDays - b.cumulativeLagDays ||
          Math.abs(b.contribution) - Math.abs(a.contribution)
      );
    } else {
      copy.sort(
        (a, b) =>
          Math.abs(b.contribution) - Math.abs(a.contribution) ||
          a.cumulativeLagDays - b.cumulativeLagDays
      );
    }
    return copy;
  }, [rawPaths, sortBy]);

  const summary = useMemo(() => {
    if (rawPaths.length === 0) return null;
    const rawSum = rawPaths.reduce((acc, p) => acc + p.contribution, 0);
    const netCombined = Math.tanh(rawSum);
    const minLag = Math.min(...rawPaths.map((p) => p.cumulativeLagDays));
    const strongest = rawPaths[0];
    return { netCombined, minLag, strongest };
  }, [rawPaths]);

  const sourceNode = nodeMap.get(sourceId);
  const targetNode = nodeMap.get(targetId);

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#0a0e17] px-4 py-4 space-y-4">
      {/* Explorer Header & Pickers */}
      <div className="rounded-lg border border-slate-800 bg-[#111827] p-4 space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <GitBranch className="h-4 w-4 text-sky-400" />
              <span>How Does X Affect Y? — Causal Path Explorer</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Trace every simple causal transmission chain up to 6 hops with
              cumulative lag and unit-shock elasticity.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#090d16] p-0.5 text-xs">
            <span className="px-2 text-[10px] uppercase tracking-wider text-slate-500">
              Rank by
            </span>
            <button
              type="button"
              onClick={() => setSortBy('impact')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                sortBy === 'impact'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Impact
            </button>
            <button
              type="button"
              onClick={() => setSortBy('lag')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                sortBy === 'lag'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Fastest Lag
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <NodePicker
            label="Source Shock (X)"
            nodes={nodes}
            value={sourceId}
            onChange={setSourceId}
          />

          <button
            type="button"
            onClick={() => {
              const prevSrc = sourceId;
              setSourceId(targetId);
              setTargetId(prevSrc);
            }}
            className="mb-0.5 rounded-lg border border-slate-700 bg-slate-800/70 p-2 text-slate-300 hover:border-sky-500/50 hover:text-white transition"
            title="Swap Source and Target"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <NodePicker
            label="Target Market (Y)"
            nodes={nodes}
            value={targetId}
            onChange={setTargetId}
          />
        </div>
      </div>

      {/* Summary Strip */}
      {summary && sourceNode && targetNode && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
          <div className="rounded-lg border border-slate-800 bg-[#111827] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Combined Unit-Shock Effect
            </div>
            <div
              className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                summary.netCombined >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatSignedPct(summary.netCombined)}
            </div>
            <div className="text-[11px] text-slate-400">
              {sourceNode.label} → {targetNode.label}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#111827] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Simple Causal Chains
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {rawPaths.length}
            </div>
            <div className="text-[11px] text-slate-400">
              Strongest: {formatSignedPct(summary.strongest.contribution)} (
              {summary.strongest.hops}-hop)
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#111827] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Fastest Transmission
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-sky-300 tabular-nums">
              {formatLagDays(summary.minLag)}
            </div>
            <div className="text-[11px] text-slate-400">
              Cumulative edge lag
            </div>
          </div>
        </div>
      )}

      {/* Results List */}
      <div className="space-y-2.5 flex-1">
        {sourceId === targetId ? (
          <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
            Select two different nodes to explore causal pathways between them.
          </div>
        ) : sortedPaths.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
            No directed causal path found from{' '}
            <span className="text-slate-200 font-medium">
              {sourceNode?.label ?? sourceId}
            </span>{' '}
            to{' '}
            <span className="text-slate-200 font-medium">
              {targetNode?.label ?? targetId}
            </span>{' '}
            within 6 hops.
          </div>
        ) : (
          sortedPaths.map((path, index) => {
            const pos = path.contribution >= 0;
            return (
              <div
                key={`${path.edgeIds.join('-')}-${index}`}
                onMouseEnter={() =>
                  setHighlightedPath(path.nodeIds, path.edgeIds)
                }
                onMouseLeave={clearHighlightedPath}
                className="rounded-lg border border-slate-800 bg-[#111827] p-3.5 hover:border-sky-500/45 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                      #{index + 1}
                    </span>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        pos ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatSignedPct(path.contribution)}
                    </span>
                    <span className="rounded border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300 tabular-nums">
                      {path.hops} {path.hops === 1 ? 'hop' : 'hops'} ·{' '}
                      {formatLagDays(path.cumulativeLagDays)} lag
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setHighlightedPath(path.nodeIds, path.edgeIds);
                      setSelectedNodeId(targetId);
                      setActiveView('graph');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/25 transition"
                  >
                    <Waypoints className="h-3.5 w-3.5" />
                    <span>Inspect on Graph</span>
                  </button>
                </div>

                {/* Chain Pills */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {path.nodeIds.map((nid, stepIdx) => {
                    const n = nodeMap.get(nid);
                    const step = path.steps[stepIdx];
                    return (
                      <span
                        key={`${nid}-${stepIdx}`}
                        className="inline-flex items-center gap-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedNodeId(nid)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0d1320] px-2 py-1 text-xs font-medium text-slate-100 hover:border-sky-500/50 transition"
                        >
                          {n && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                CATEGORY_META[n.category].dotClass
                              }`}
                            />
                          )}
                          <span>{n?.label ?? nid}</span>
                        </button>
                        {step && (
                          <span
                            className={`inline-flex items-center gap-0.5 font-mono text-[11px] tabular-nums ${
                              step.polarity > 0
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }`}
                          >
                            <ArrowRight className="h-3 w-3" />
                            <span>
                              {step.polarity > 0 ? '+' : '-'}
                              {step.strength.toFixed(2)} (
                              {formatLagDays(step.lagDays)})
                            </span>
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>

                {/* Mechanisms per step */}
                <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-1.5">
                  {path.steps.map((step) => {
                    const src = nodeMap.get(step.sourceId);
                    const tgt = nodeMap.get(step.targetId);
                    return (
                      <div
                        key={step.edgeId}
                        className="rounded border border-slate-800/80 bg-[#0d1320]/80 px-2.5 py-1.5 text-[11px] text-slate-300"
                      >
                        <span className="font-medium text-slate-200">
                          {src?.label ?? step.sourceId} →{' '}
                          {tgt?.label ?? step.targetId}:{' '}
                        </span>
                        <span className="text-slate-400">{step.mechanism}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
