import { create } from 'zustand';
import type { NodeCategory } from '../types/graph';

export type ActiveView = 'briefing' | 'graph' | 'pathfinder';

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  accentHex: string;
  badgeClass: string;
  dotClass: string;
}

export const CATEGORY_META: Record<NodeCategory, CategoryMeta> = {
  driver: {
    label: 'Drivers & Geopolitics',
    shortLabel: 'DRIVER',
    accentHex: '#a78bfa',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    dotClass: 'bg-violet-400',
  },
  commodity: {
    label: 'Commodities',
    shortLabel: 'CMDTY',
    accentHex: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  macro: {
    label: 'Macro & FX',
    shortLabel: 'MACRO',
    accentHex: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400',
  },
  sector: {
    label: 'Sectors',
    shortLabel: 'SECTOR',
    accentHex: '#2dd4bf',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    dotClass: 'bg-teal-400',
  },
  index: {
    label: 'Indices & Equities',
    shortLabel: 'INDEX',
    accentHex: '#818cf8',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-400',
  },
};

export function formatSignedPct(value: number, decimals = 1): string {
  const pct = value * 100;
  if (Math.abs(pct) < 0.05) return `0.${'0'.repeat(decimals)}%`;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(decimals)}%`;
}

export function formatLagDays(days: number): string {
  if (!Number.isFinite(days)) return '—';
  if (days <= 1) return '1d';
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  return `${months}m`;
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

interface UiState {
  activeView: ActiveView;
  selectedNodeId: string | null;
  highlightedPathEdgeIds: string[];
  highlightedPathNodeIds: string[];
  authoringOpen: boolean;
  categoryFilter: NodeCategory | 'all';
  divergenceOnly: boolean;
  activeConeOnly: boolean;
  minImpactThreshold: number;
  focusNodeId: string | null;
  focusTick: number;

  setActiveView: (view: ActiveView) => void;
  setSelectedNodeId: (id: string | null) => void;
  setHighlightedPath: (nodeIds: string[], edgeIds: string[]) => void;
  clearHighlightedPath: () => void;
  setAuthoringOpen: (open: boolean) => void;
  setCategoryFilter: (category: NodeCategory | 'all') => void;
  setDivergenceOnly: (val: boolean) => void;
  setActiveConeOnly: (val: boolean) => void;
  setMinImpactThreshold: (val: number) => void;
  focusNodeOnGraph: (nodeId: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  activeView: 'briefing',
  selectedNodeId: null,
  highlightedPathEdgeIds: [],
  highlightedPathNodeIds: [],
  authoringOpen: false,
  categoryFilter: 'all',
  divergenceOnly: false,
  activeConeOnly: true,
  minImpactThreshold: 0.02,
  focusNodeId: null,
  focusTick: 0,

  setActiveView: (activeView) => set({ activeView }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setHighlightedPath: (highlightedPathNodeIds, highlightedPathEdgeIds) =>
    set({ highlightedPathNodeIds, highlightedPathEdgeIds }),
  clearHighlightedPath: () =>
    set({ highlightedPathNodeIds: [], highlightedPathEdgeIds: [] }),
  setAuthoringOpen: (authoringOpen) => set({ authoringOpen }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  setDivergenceOnly: (divergenceOnly) => set({ divergenceOnly }),
  setActiveConeOnly: (activeConeOnly) => set({ activeConeOnly }),
  setMinImpactThreshold: (minImpactThreshold) => set({ minImpactThreshold }),
  focusNodeOnGraph: (nodeId) =>
    set((state) => ({
      activeView: 'graph',
      selectedNodeId: nodeId,
      focusNodeId: nodeId,
      focusTick: state.focusTick + 1,
    })),
}));
