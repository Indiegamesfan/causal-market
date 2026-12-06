import type { CalibrationState, CausalEdge } from '../types/graph';

/**
 * Applies bounded empirical calibration multipliers (per-edge 2y lead-lag + per-driver live hit rate)
 * to causal edge strengths. Pure helper shared between backend and client-side simulation.
 */
export function applyCalibrationToEdges(
  edges: CausalEdge[],
  calibration?: CalibrationState | null
): CausalEdge[] {
  if (!calibration) return edges;
  const edgeMultipliers = calibration.edgeMultipliers ?? {};
  const driverMultipliers = calibration.driverMultipliers ?? {};
  if (
    Object.keys(edgeMultipliers).length === 0 &&
    Object.keys(driverMultipliers).length === 0
  ) {
    return edges;
  }

  return edges.map((edge) => {
    const edgeMult = edgeMultipliers[edge.id] ?? 1;
    const drvMult = driverMultipliers[edge.source] ?? 1;
    const totalMult = edgeMult * drvMult;
    if (Math.abs(totalMult - 1) < 1e-4) {
      return edge;
    }
    const calibratedStrength = Math.max(
      0.05,
      Math.min(0.98, Number((edge.strength * totalMult).toFixed(4)))
    );
    return {
      ...edge,
      strength: calibratedStrength,
    };
  });
}
