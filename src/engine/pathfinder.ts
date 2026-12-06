import type { CausalEdge, CausalNode, CausalPath, CausalPathStep } from '../types/graph';

/**
 * Finds all simple causal paths from sourceId to targetId up to maxDepth hops,
 * ranked by absolute unit-shock contribution descending.
 */
export function findCausalPaths(
  nodes: CausalNode[],
  edges: CausalEdge[],
  sourceId: string,
  targetId: string,
  maxDepth = 6,
  damping = 0.8
): CausalPath[] {
  if (!sourceId || !targetId || sourceId === targetId) {
    return [];
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  if (!nodeIds.has(sourceId) || !nodeIds.has(targetId)) {
    return [];
  }

  const outgoing = new Map<string, CausalEdge[]>();
  for (const edge of edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue;
    const list = outgoing.get(edge.source);
    if (list) {
      list.push(edge);
    } else {
      outgoing.set(edge.source, [edge]);
    }
  }

  const results: CausalPath[] = [];
  const MAX_RESULTS = 40;

  interface Frame {
    nodeId: string;
    signal: number;
    depth: number;
    cumulativeLagDays: number;
    pathNodes: string[];
    pathEdges: string[];
    steps: CausalPathStep[];
    visited: Set<string>;
  }

  const queue: Frame[] = [
    {
      nodeId: sourceId,
      signal: 1.0,
      depth: 0,
      cumulativeLagDays: 0,
      pathNodes: [sourceId],
      pathEdges: [],
      steps: [],
      visited: new Set([sourceId]),
    },
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.depth >= maxDepth) continue;

    const outEdges = outgoing.get(cur.nodeId);
    if (!outEdges) continue;

    for (const edge of outEdges) {
      if (cur.visited.has(edge.target)) continue;

      const nextSignal = cur.signal * edge.polarity * edge.strength * damping;
      if (Math.abs(nextSignal) < 0.005) continue;

      const nextDepth = cur.depth + 1;
      const nextLag = cur.cumulativeLagDays + edge.lagDays;
      const step: CausalPathStep = {
        edgeId: edge.id,
        sourceId: edge.source,
        targetId: edge.target,
        polarity: edge.polarity,
        strength: edge.strength,
        lagDays: edge.lagDays,
        mechanism: edge.mechanism,
      };

      const nextNodes = [...cur.pathNodes, edge.target];
      const nextEdges = [...cur.pathEdges, edge.id];
      const nextSteps = [...cur.steps, step];

      if (edge.target === targetId) {
        results.push({
          nodeIds: nextNodes,
          edgeIds: nextEdges,
          steps: nextSteps,
          contribution: nextSignal,
          cumulativeLagDays: nextLag,
          hops: nextDepth,
        });
        continue;
      }

      if (nextDepth < maxDepth) {
        const nextVisited = new Set(cur.visited);
        nextVisited.add(edge.target);
        queue.push({
          nodeId: edge.target,
          signal: nextSignal,
          depth: nextDepth,
          cumulativeLagDays: nextLag,
          pathNodes: nextNodes,
          pathEdges: nextEdges,
          steps: nextSteps,
          visited: nextVisited,
        });
      }
    }
  }

  results.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return results.slice(0, MAX_RESULTS);
}
