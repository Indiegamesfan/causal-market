import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SEED_EDGES, SEED_NODES } from '../data';
import type { CausalEdge, CausalNode } from '../types/graph';
import { GraphExportSchema } from '../types/schema';

export interface ImportGraphResult {
  ok: boolean;
  error?: string;
  nodeCount?: number;
  edgeCount?: number;
}

interface GraphState {
  nodes: CausalNode[];
  edges: CausalEdge[];
  addNode: (node: CausalNode) => void;
  updateNode: (id: string, patch: Partial<CausalNode>) => void;
  deleteNode: (id: string) => void;
  addEdge: (edge: CausalEdge) => void;
  updateEdge: (id: string, patch: Partial<CausalEdge>) => void;
  deleteEdge: (id: string) => void;
  importGraph: (input: string | unknown) => ImportGraphResult;
  resetToDefault: () => void;
}

export const useGraphStore = create<GraphState>()(
  persist(
    (set) => ({
      nodes: SEED_NODES,
      edges: SEED_EDGES,

      addNode: (node) =>
        set((state) => {
          const exists = state.nodes.some((n) => n.id === node.id);
          if (exists) {
            return {
              nodes: state.nodes.map((n) => (n.id === node.id ? node : n)),
            };
          }
          return { nodes: [...state.nodes, node] };
        }),

      updateNode: (id, patch) =>
        set((state) => ({
          nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
        })),

      deleteNode: (id) =>
        set((state) => ({
          nodes: state.nodes.filter((n) => n.id !== id),
          edges: state.edges.filter((e) => e.source !== id && e.target !== id),
        })),

      addEdge: (edge) =>
        set((state) => {
          const exists = state.edges.some((e) => e.id === edge.id);
          if (exists) {
            return {
              edges: state.edges.map((e) => (e.id === edge.id ? edge : e)),
            };
          }
          return { edges: [...state.edges, edge] };
        }),

      updateEdge: (id, patch) =>
        set((state) => ({
          edges: state.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),

      deleteEdge: (id) =>
        set((state) => ({
          edges: state.edges.filter((e) => e.id !== id),
        })),

      importGraph: (input) => {
        let parsedJson: unknown = input;
        if (typeof input === 'string') {
          try {
            parsedJson = JSON.parse(input);
          } catch (err) {
            return {
              ok: false,
              error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unknown error'}`,
            };
          }
        }

        const result = GraphExportSchema.safeParse(parsedJson);
        if (!result.success) {
          const firstIssue = result.error.issues[0];
          const path = firstIssue?.path.join('.') || 'root';
          return {
            ok: false,
            error: `Schema validation failed at "${path}": ${firstIssue?.message ?? 'Invalid structure'}`,
          };
        }

        const { nodes, edges } = result.data;
        const nodeIdSet = new Set(nodes.map((n) => n.id));
        const validEdges = edges.filter(
          (e) => nodeIdSet.has(e.source) && nodeIdSet.has(e.target) && e.source !== e.target
        );

        set({ nodes, edges: validEdges });
        return {
          ok: true,
          nodeCount: nodes.length,
          edgeCount: validEdges.length,
        };
      },

      resetToDefault: () =>
        set({
          nodes: SEED_NODES,
          edges: SEED_EDGES,
        }),
    }),
    {
      name: 'causal-market-graph-v1',
      partialize: (state) => ({
        nodes: state.nodes,
        edges: state.edges,
      }),
    }
  )
);
