import type {
  CausalEdge,
  CausalNode,
  CausalPath,
  CausalPathStep,
  NodeImpact,
  Shock,
  SimulationConfig,
  SimulationResult,
} from '../types/graph';

const DEFAULT_CONFIG: Required<SimulationConfig> = {
  maxDepth: 7,
  damping: 0.8,
  minSignal: 0.01,
  horizonDays: null,
};

const MAX_PATHS_PER_NODE = 8;

interface TraversalFrame {
  nodeId: string;
  signal: number;
  depth: number;
  cumulativeLagDays: number;
  nodeIds: string[];
  edgeIds: string[];
  steps: CausalPathStep[];
  visited: Set<string>;
}

/**
 * Pure, deterministic bounded-depth damped BFS propagation engine.
 * - Prevents feedback cycles per causal path using a simple-path visited set.
 * - Aggregates competing causal paths with tanh(sum) for diminishing returns.
 * - Computes tension score = sum(|dp|) - |sum(dp)| to highlight cross-currents.
 */
export function propagateShocks(
  nodes: CausalNode[],
  edges: CausalEdge[],
  shocks: Shock[],
  config: SimulationConfig = {}
): SimulationResult {
  const { maxDepth, damping, minSignal, horizonDays } = {
    ...DEFAULT_CONFIG,
    ...config,
  };

  const nodeMap = new Map<string, CausalNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const outgoing = new Map<string, CausalEdge[]>();
  for (const edge of edges) {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) continue;
    const list = outgoing.get(edge.source);
    if (list) {
      list.push(edge);
    } else {
      outgoing.set(edge.source, [edge]);
    }
  }

  const shockMap = new Map<string, number>();
  for (const shock of shocks) {
    if (!nodeMap.has(shock.nodeId)) continue;
    if (Math.abs(shock.magnitude) < 1e-6) continue;
    const prev = shockMap.get(shock.nodeId) ?? 0;
    const clamped = Math.max(-1, Math.min(1, prev + shock.magnitude));
    if (Math.abs(clamped) >= 1e-6) {
      shockMap.set(shock.nodeId, clamped);
    } else {
      shockMap.delete(shock.nodeId);
    }
  }

  const rawSumMap = new Map<string, number>();
  const absSumMap = new Map<string, number>();
  const minHopMap = new Map<string, number>();
  const pathsMap = new Map<string, CausalPath[]>();
  const edgeSignals: Record<string, number> = {};

  const recordContribution = (
    nodeId: string,
    contribution: number,
    hop: number,
    path?: CausalPath
  ) => {
    rawSumMap.set(nodeId, (rawSumMap.get(nodeId) ?? 0) + contribution);
    absSumMap.set(nodeId, (absSumMap.get(nodeId) ?? 0) + Math.abs(contribution));
    const prevMin = minHopMap.get(nodeId);
    if (prevMin === undefined || hop < prevMin) {
      minHopMap.set(nodeId, hop);
    }
    if (path) {
      const list = pathsMap.get(nodeId) ?? [];
      list.push(path);
      if (list.length > MAX_PATHS_PER_NODE * 4) {
        list.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
        list.length = MAX_PATHS_PER_NODE * 2;
      }
      pathsMap.set(nodeId, list);
    }
  };

  for (const [rootId, magnitude] of shockMap.entries()) {
    recordContribution(rootId, magnitude, 0);

    const queue: TraversalFrame[] = [
      {
        nodeId: rootId,
        signal: magnitude,
        depth: 0,
        cumulativeLagDays: 0,
        nodeIds: [rootId],
        edgeIds: [],
        steps: [],
        visited: new Set([rootId]),
      },
    ];

    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      if (current.depth >= maxDepth) continue;

      const outEdges = outgoing.get(current.nodeId);
      if (!outEdges) continue;

      for (const edge of outEdges) {
        if (current.visited.has(edge.target)) continue;

        const nextLagDays = current.cumulativeLagDays + edge.lagDays;
        if (horizonDays !== null && horizonDays !== undefined && nextLagDays > horizonDays) {
          continue;
        }

        const nextSignal = current.signal * edge.polarity * edge.strength * damping;
        if (Math.abs(nextSignal) < minSignal) {
          continue;
        }

        const nextDepth = current.depth + 1;
        const step: CausalPathStep = {
          edgeId: edge.id,
          sourceId: edge.source,
          targetId: edge.target,
          polarity: edge.polarity,
          strength: edge.strength,
          lagDays: edge.lagDays,
          mechanism: edge.mechanism,
        };

        const nextNodeIds = [...current.nodeIds, edge.target];
        const nextEdgeIds = [...current.edgeIds, edge.id];
        const nextSteps = [...current.steps, step];

        const causalPath: CausalPath = {
          nodeIds: nextNodeIds,
          edgeIds: nextEdgeIds,
          steps: nextSteps,
          contribution: nextSignal,
          cumulativeLagDays: nextLagDays,
          hops: nextDepth,
        };

        recordContribution(edge.target, nextSignal, nextDepth, causalPath);
        edgeSignals[edge.id] = (edgeSignals[edge.id] ?? 0) + nextSignal;

        if (nextDepth < maxDepth) {
          const nextVisited = new Set(current.visited);
          nextVisited.add(edge.target);
          queue.push({
            nodeId: edge.target,
            signal: nextSignal,
            depth: nextDepth,
            cumulativeLagDays: nextLagDays,
            nodeIds: nextNodeIds,
            edgeIds: nextEdgeIds,
            steps: nextSteps,
            visited: nextVisited,
          });
        }
      }
    }
  }

  const nodeImpacts: Record<string, NodeImpact> = {};
  const activeNodeIds: string[] = [];

  for (const node of nodes) {
    const rawSum = rawSumMap.get(node.id) ?? 0;
    const absSum = absSumMap.get(node.id) ?? 0;
    const directShock = shockMap.get(node.id) ?? 0;
    const isShocked = Math.abs(directShock) > 1e-6;
    const netImpact = Math.tanh(rawSum);
    const tension = Math.max(0, absSum - Math.abs(rawSum));
    const minHop = minHopMap.get(node.id) ?? (isShocked ? 0 : Infinity);
    const rawPaths = pathsMap.get(node.id) ?? [];
    rawPaths.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
    const topPaths = rawPaths.slice(0, MAX_PATHS_PER_NODE);

    nodeImpacts[node.id] = {
      nodeId: node.id,
      isShocked,
      directShock,
      rawSum,
      absSum,
      netImpact,
      tension,
      minHop,
      topPaths,
    };

    if (isShocked || absSum >= minSignal) {
      activeNodeIds.push(node.id);
    }
  }

  const activeEdgeIds = Object.keys(edgeSignals).filter(
    (edgeId) => Math.abs(edgeSignals[edgeId]) >= minSignal
  );

  return {
    nodeImpacts,
    edgeSignals,
    activeNodeIds,
    activeEdgeIds,
  };
}
