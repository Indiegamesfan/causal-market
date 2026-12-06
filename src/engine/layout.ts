import dagre from '@dagrejs/dagre';
import type { CausalEdge, CausalNode, NodeCategory } from '../types/graph';

export const NODE_WIDTH = 228;
export const NODE_HEIGHT = 76;

const CATEGORY_RANK_HINT: Record<NodeCategory, number> = {
  driver: 0,
  commodity: 1,
  macro: 2,
  sector: 3,
  index: 4,
};

/**
 * Computes left-to-right layered positions using Dagre.
 * Returns a map from nodeId -> { x, y } top-left coordinates for React Flow.
 */
export function computeGraphLayout(
  nodes: CausalNode[],
  edges: CausalEdge[]
): Record<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: 'LR',
    align: 'UL',
    nodesep: 38,
    ranksep: 135,
    edgesep: 18,
    marginx: 40,
    marginy: 40,
  });
  g.setDefaultEdgeLabel(() => ({}));

  const sortedNodes = [...nodes].sort((a, b) => {
    const rankDiff = CATEGORY_RANK_HINT[a.category] - CATEGORY_RANK_HINT[b.category];
    if (rankDiff !== 0) return rankDiff;
    return a.id.localeCompare(b.id);
  });

  const nodeIds = new Set(sortedNodes.map((n) => n.id));

  for (const node of sortedNodes) {
    g.setNode(node.id, {
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    });
  }

  for (const edge of edges) {
    if (nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
      g.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(g);

  const positions: Record<string, { x: number; y: number }> = {};
  for (const node of sortedNodes) {
    const pos = g.node(node.id);
    if (pos) {
      positions[node.id] = {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
      };
    } else {
      positions[node.id] = { x: 0, y: 0 };
    }
  }

  return positions;
}
