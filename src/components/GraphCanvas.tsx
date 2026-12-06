import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type NodeTypes,
} from '@xyflow/react';
import { Filter, LayoutGrid, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeGraphLayout, NODE_HEIGHT, NODE_WIDTH } from '../engine/layout';
import { useBriefingStore, useSimulation } from '../store/briefingStore';
import { useGraphStore } from '../store/graphStore';
import { CATEGORY_META, formatSignedPct, useUiStore } from '../store/uiStore';
import type { NodeCategory } from '../types/graph';
import { CausalNodeCard, type CausalFlowNode, type CausalNodeCardData } from './CausalNodeCard';

const NODE_TYPES: NodeTypes = {
  causal: CausalNodeCard as NodeTypes[string],
};

const CATEGORY_PILLS: { id: NodeCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'driver', label: 'Drivers' },
  { id: 'commodity', label: 'Commodities' },
  { id: 'macro', label: 'Macro' },
  { id: 'sector', label: 'Sectors' },
  { id: 'index', label: 'Indices' },
];

function GraphCanvasInner() {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const briefing = useBriefingStore((s) => s.briefing);

  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useUiStore((s) => s.setSelectedNodeId);
  const highlightedPathNodeIds = useUiStore((s) => s.highlightedPathNodeIds);
  const highlightedPathEdgeIds = useUiStore((s) => s.highlightedPathEdgeIds);
  const clearHighlightedPath = useUiStore((s) => s.clearHighlightedPath);
  const categoryFilter = useUiStore((s) => s.categoryFilter);
  const setCategoryFilter = useUiStore((s) => s.setCategoryFilter);
  const activeConeOnly = useUiStore((s) => s.activeConeOnly);
  const setActiveConeOnly = useUiStore((s) => s.setActiveConeOnly);
  const minImpactThreshold = useUiStore((s) => s.minImpactThreshold);
  const setMinImpactThreshold = useUiStore((s) => s.setMinImpactThreshold);
  const focusNodeId = useUiStore((s) => s.focusNodeId);
  const focusTick = useUiStore((s) => s.focusTick);

  const simulation = useSimulation();
  const { setCenter, fitView } = useReactFlow();
  const [layoutNonce, setLayoutNonce] = useState(0);

  const highlightedNodeSet = useMemo(
    () => new Set(highlightedPathNodeIds),
    [highlightedPathNodeIds]
  );
  const highlightedEdgeSet = useMemo(
    () => new Set(highlightedPathEdgeIds),
    [highlightedPathEdgeIds]
  );
  const hasPathHighlight =
    highlightedNodeSet.size > 0 || highlightedEdgeSet.size > 0;

  const hasAnyActiveShock = simulation.activeNodeIds.length > 0;

  // Determine visible causal nodes
  const visibleCausalNodes = useMemo(() => {
    return nodes.filter((node) => {
      if (node.id === selectedNodeId || highlightedNodeSet.has(node.id)) {
        return true;
      }
      if (categoryFilter !== 'all' && node.category !== categoryFilter) {
        return false;
      }
      if (activeConeOnly && hasAnyActiveShock) {
        const imp = simulation.nodeImpacts[node.id];
        if (!imp) return false;
        if (imp.isShocked) return true;
        return Math.abs(imp.netImpact) >= minImpactThreshold;
      }
      return true;
    });
  }, [
    nodes,
    selectedNodeId,
    highlightedNodeSet,
    categoryFilter,
    activeConeOnly,
    hasAnyActiveShock,
    simulation.nodeImpacts,
    minImpactThreshold,
  ]);

  const visibleNodeIdSet = useMemo(
    () => new Set(visibleCausalNodes.map((n) => n.id)),
    [visibleCausalNodes]
  );

  const visibleCausalEdges = useMemo(() => {
    return edges.filter(
      (e) => visibleNodeIdSet.has(e.source) && visibleNodeIdSet.has(e.target)
    );
  }, [edges, visibleNodeIdSet]);

  const positions = useMemo(() => {
    void layoutNonce;
    return computeGraphLayout(visibleCausalNodes, visibleCausalEdges);
  }, [visibleCausalNodes, visibleCausalEdges, layoutNonce]);

  const flowNodes: CausalFlowNode[] = useMemo(() => {
    const quotes = briefing?.quotes ?? {};
    return visibleCausalNodes.map((node) => {
      const pos = positions[node.id] ?? { x: 0, y: 0 };
      const isHighlighted = highlightedNodeSet.has(node.id);
      return {
        id: node.id,
        type: 'causal',
        position: pos,
        data: {
          causalNode: node,
          impact: simulation.nodeImpacts[node.id],
          quote: quotes[node.id],
          isSelected: selectedNodeId === node.id,
          isHighlighted,
          isDimmed: hasPathHighlight && !isHighlighted,
        },
      };
    });
  }, [
    visibleCausalNodes,
    positions,
    briefing?.quotes,
    simulation.nodeImpacts,
    selectedNodeId,
    highlightedNodeSet,
    hasPathHighlight,
  ]);

  const flowEdges: Edge[] = useMemo(() => {
    return visibleCausalEdges.map((edge) => {
      const signal = simulation.edgeSignals[edge.id] ?? 0;
      const absSig = Math.abs(signal);
      const isHighlighted = highlightedEdgeSet.has(edge.id);
      const isActiveSignal = absSig >= 0.01;

      const strokeColor = isHighlighted
        ? '#38bdf8'
        : isActiveSignal
          ? signal > 0
            ? '#10b981'
            : '#f43f5e'
          : edge.polarity > 0
            ? '#334155'
            : '#475569';

      const strokeWidth = isHighlighted
        ? 3.5
        : isActiveSignal
          ? Math.min(4.5, 1.5 + absSig * 5)
          : 1.25;

      const opacity = hasPathHighlight
        ? isHighlighted
          ? 1
          : 0.14
        : isActiveSignal
          ? 0.92
          : 0.4;

      const label =
        isHighlighted || absSig >= 0.05
          ? `${signal >= 0 && isActiveSignal ? '+' : ''}${
              isActiveSignal
                ? formatSignedPct(signal, 0)
                : edge.polarity > 0
                  ? `+${edge.strength.toFixed(1)}`
                  : `-${edge.strength.toFixed(1)}`
            }`
          : undefined;

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        animated: isHighlighted || absSig >= 0.03,
        label,
        labelStyle: {
          fill: isHighlighted ? '#e0f2fe' : '#cbd5e1',
          fontSize: 10,
          fontFamily: 'ui-monospace, monospace',
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: '#0d1320',
          fillOpacity: 0.88,
        },
        labelBgPadding: [4, 2] as [number, number],
        labelBgBorderRadius: 4,
        style: {
          stroke: strokeColor,
          strokeWidth,
          opacity,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: strokeColor,
          width: 16,
          height: 16,
        },
      };
    });
  }, [
    visibleCausalEdges,
    simulation.edgeSignals,
    highlightedEdgeSet,
    hasPathHighlight,
  ]);

  // Focus node on demand
  useEffect(() => {
    if (!focusNodeId || focusTick === 0) return;
    const pos = positions[focusNodeId];
    if (!pos) return;
    void setCenter(pos.x + NODE_WIDTH / 2, pos.y + NODE_HEIGHT / 2, {
      zoom: 1.0,
      duration: 450,
    });
  }, [focusNodeId, focusTick, positions, setCenter]);

  const handleRelayout = useCallback(() => {
    setLayoutNonce((n) => n + 1);
    setTimeout(() => {
      void fitView({ padding: 0.18, duration: 350 });
    }, 30);
  }, [fitView]);

  return (
    <div className="relative h-full w-full bg-[#0a0e17]">
      {/* Floating Filter Bar */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1320]/95 px-2.5 py-1.5 shadow-xl backdrop-blur">
          <button
            type="button"
            onClick={() => setActiveConeOnly(!activeConeOnly)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition ${
              activeConeOnly
                ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
            }`}
            title="Show only shocked nodes and downstream ripples"
          >
            <Filter className="h-3 w-3" />
            <span>Active Cone Only</span>
          </button>

          <div className="h-4 w-px bg-slate-800 hidden sm:block" />

          <div className="flex flex-wrap items-center gap-1">
            {CATEGORY_PILLS.map((pill) => {
              const active = categoryFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setCategoryFilter(pill.id)}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                    active
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {activeConeOnly && hasAnyActiveShock && (
            <>
              <div className="h-4 w-px bg-slate-800 hidden md:block" />
              <label className="flex items-center gap-2 text-[11px] text-slate-300 px-1">
                <span className="text-slate-400">Min Impact</span>
                <input
                  type="range"
                  min={0}
                  max={0.2}
                  step={0.01}
                  value={minImpactThreshold}
                  onChange={(e) =>
                    setMinImpactThreshold(parseFloat(e.target.value))
                  }
                  className="w-20 accent-sky-400 cursor-pointer"
                />
                <span className="font-mono text-[11px] w-8 tabular-nums text-sky-300">
                  {(minImpactThreshold * 100).toFixed(0)}%
                </span>
              </label>
            </>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {hasPathHighlight && (
            <button
              type="button"
              onClick={clearHighlightedPath}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/20 px-2.5 py-1.5 text-xs font-medium text-indigo-200 shadow-xl hover:bg-indigo-500/30 transition"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Highlighted Path</span>
            </button>
          )}
          <div className="rounded-lg border border-slate-800 bg-[#0d1320]/95 px-2.5 py-1.5 text-[11px] text-slate-400 tabular-nums shadow-xl">
            {visibleCausalNodes.length} nodes · {visibleCausalEdges.length} edges
          </div>
          <button
            type="button"
            onClick={handleRelayout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1320]/95 px-2.5 py-1.5 text-xs font-medium text-slate-200 shadow-xl hover:border-sky-500/40 hover:text-white transition"
            title="Recompute Dagre layout and fit view"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-sky-400" />
            <span>Re-layout</span>
          </button>
        </div>
      </div>

      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={NODE_TYPES}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.18}
        maxZoom={2}
        nodesDraggable={false}
        onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
        onPaneClick={() => {
          setSelectedNodeId(null);
          if (hasPathHighlight) clearHighlightedPath();
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#1e293b"
        />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => {
            const data = n.data as CausalNodeCardData | undefined;
            if (!data) return '#334155';
            const net = data.impact?.netImpact ?? 0;
            if (Math.abs(net) >= 0.03) {
              return net > 0 ? '#10b981' : '#f43f5e';
            }
            return CATEGORY_META[data.causalNode.category].accentHex;
          }}
        />
      </ReactFlow>
    </div>
  );
}

export function GraphCanvas() {
  return (
    <ReactFlowProvider>
      <GraphCanvasInner />
    </ReactFlowProvider>
  );
}
