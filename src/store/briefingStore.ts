import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { applyCalibrationToEdges } from '../engine/calibrate';
import { propagateShocks } from '../engine/propagate';
import type {
  DailyBriefingPayload,
  DetectedShock,
  ScenarioPreset,
  Shock,
  SimulationResult,
} from '../types/graph';
import { useGraphStore } from './graphStore';

export type HorizonOption = 7 | 30 | 90 | 180 | null;

function clampMagnitude(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

function normalizeHorizon(days: number | null | undefined): HorizonOption {
  if (days === 7 || days === 30 || days === 90 || days === 180 || days === null) {
    return days;
  }
  return 90;
}

function mergeDetectedShocks(
  incoming: DetectedShock[],
  existing: DetectedShock[]
): DetectedShock[] {
  const prevById = new Map(existing.map((s) => [s.id, s]));
  return incoming.map((shock) => {
    const prev = prevById.get(shock.id);
    if (!prev) return shock;
    return {
      ...shock,
      enabled: prev.enabled,
      magnitude: prev.magnitude,
    };
  });
}

interface BriefingState {
  briefing: DailyBriefingPayload | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  detectedShocks: DetectedShock[];
  manualShocks: DetectedShock[];
  horizonDays: HorizonOption;
  activePresetId: string | null;
  mode: 'live' | 'preset';

  loadBriefing: () => Promise<void>;
  refreshLive: () => Promise<void>;
  toggleDetectedShock: (id: string) => void;
  updateDetectedShockMagnitude: (id: string, mag: number) => void;
  upsertManualShock: (
    nodeId: string,
    magnitude: number,
    label: string,
    reason?: string
  ) => void;
  toggleManualShock: (id: string) => void;
  removeManualShock: (nodeId: string) => void;
  clearManualShocks: () => void;
  loadPreset: (preset: ScenarioPreset) => void;
  exitPresetMode: () => void;
  setHorizonDays: (horizon: HorizonOption) => void;
}

export const useBriefingStore = create<BriefingState>()(
  persist(
    (set, get) => ({
      briefing: null,
      isLoading: false,
      isRefreshing: false,
      error: null,
      detectedShocks: [],
      manualShocks: [],
      horizonDays: 90,
      activePresetId: null,
      mode: 'live',

      loadBriefing: async () => {
        set({ isLoading: true, error: null });
        try {
          const res = await fetch('/api/briefing');
          if (!res.ok) {
            throw new Error(`Briefing request failed (${res.status})`);
          }
          const payload = (await res.json()) as DailyBriefingPayload;
          set((state) => ({
            briefing: payload,
            detectedShocks: mergeDetectedShocks(
              payload.detectedShocks ?? [],
              state.detectedShocks
            ),
            isLoading: false,
            error: null,
          }));
        } catch (err) {
          set({
            isLoading: false,
            error:
              err instanceof Error
                ? err.message
                : 'Unable to reach live briefing server',
          });
        }
      },

      refreshLive: async () => {
        set({ isRefreshing: true, error: null });
        try {
          const res = await fetch('/api/refresh', { method: 'POST' });
          if (!res.ok) {
            throw new Error(`Refresh failed (${res.status})`);
          }
          const data = (await res.json()) as
            | DailyBriefingPayload
            | { briefing?: DailyBriefingPayload };
          if ('quotes' in data && 'detectedShocks' in data) {
            set((state) => ({
              briefing: data,
              detectedShocks: mergeDetectedShocks(
                data.detectedShocks ?? [],
                state.detectedShocks
              ),
              isRefreshing: false,
              error: null,
            }));
          } else if ('briefing' in data && data.briefing) {
            const payload = data.briefing;
            set((state) => ({
              briefing: payload,
              detectedShocks: mergeDetectedShocks(
                payload.detectedShocks ?? [],
                state.detectedShocks
              ),
              isRefreshing: false,
              error: null,
            }));
          } else {
            await get().loadBriefing();
            set({ isRefreshing: false });
          }
        } catch (err) {
          set({
            isRefreshing: false,
            error:
              err instanceof Error ? err.message : 'Failed to refresh live feeds',
          });
        }
      },

      toggleDetectedShock: (id) =>
        set((state) => ({
          detectedShocks: state.detectedShocks.map((s) =>
            s.id === id ? { ...s, enabled: !s.enabled } : s
          ),
        })),

      updateDetectedShockMagnitude: (id, mag) =>
        set((state) => ({
          detectedShocks: state.detectedShocks.map((s) =>
            s.id === id ? { ...s, magnitude: clampMagnitude(mag) } : s
          ),
        })),

      upsertManualShock: (nodeId, magnitude, label, reason) =>
        set((state) => {
          const clamped = clampMagnitude(magnitude);
          const existing = state.manualShocks.find((s) => s.nodeId === nodeId);
          if (existing) {
            return {
              manualShocks: state.manualShocks.map((s) =>
                s.nodeId === nodeId
                  ? {
                      ...s,
                      magnitude: clamped,
                      label,
                      reason: reason ?? s.reason,
                      enabled: true,
                    }
                  : s
              ),
            };
          }
          const newShock: DetectedShock = {
            id: `manual-${nodeId}`,
            nodeId,
            magnitude: clamped,
            source: 'manual',
            label,
            reason: reason ?? 'Manual what-if shock',
            enabled: true,
          };
          return { manualShocks: [...state.manualShocks, newShock] };
        }),

      toggleManualShock: (id) =>
        set((state) => ({
          manualShocks: state.manualShocks.map((s) =>
            s.id === id ? { ...s, enabled: !s.enabled } : s
          ),
        })),

      removeManualShock: (nodeId) =>
        set((state) => ({
          manualShocks: state.manualShocks.filter((s) => s.nodeId !== nodeId),
        })),

      clearManualShocks: () =>
        set({
          manualShocks: [],
          activePresetId: null,
          mode: 'live',
        }),

      loadPreset: (preset) =>
        set((state) => ({
          mode: 'preset',
          activePresetId: preset.id,
          horizonDays:
            preset.horizonDays !== undefined
              ? normalizeHorizon(preset.horizonDays)
              : state.horizonDays,
          manualShocks: preset.shocks.map((s) => ({
            id: `preset-${preset.id}-${s.nodeId}`,
            nodeId: s.nodeId,
            magnitude: clampMagnitude(s.magnitude),
            source: 'manual',
            label: preset.name,
            reason: preset.description,
            enabled: true,
          })),
        })),

      exitPresetMode: () =>
        set({
          mode: 'live',
          activePresetId: null,
          manualShocks: [],
        }),

      setHorizonDays: (horizon) => set({ horizonDays: horizon }),
    }),
    {
      name: 'causal-market-briefing-v1',
      partialize: (state) => ({
        manualShocks: state.manualShocks,
        horizonDays: state.horizonDays,
        activePresetId: state.activePresetId,
        mode: state.mode,
      }),
    }
  )
);

export function useEffectiveShocks(): Shock[] {
  const mode = useBriefingStore((s) => s.mode);
  const detectedShocks = useBriefingStore((s) => s.detectedShocks);
  const manualShocks = useBriefingStore((s) => s.manualShocks);

  return useMemo(() => {
    const active =
      mode === 'preset'
        ? manualShocks.filter((s) => s.enabled)
        : [
            ...detectedShocks.filter((s) => s.enabled),
            ...manualShocks.filter((s) => s.enabled),
          ];
    return active.map((s) => ({ nodeId: s.nodeId, magnitude: s.magnitude }));
  }, [mode, detectedShocks, manualShocks]);
}

export function useSimulation(): SimulationResult {
  const nodes = useGraphStore((s) => s.nodes);
  const edges = useGraphStore((s) => s.edges);
  const horizonDays = useBriefingStore((s) => s.horizonDays);
  const calibration = useBriefingStore((s) => s.briefing?.calibration);
  const shocks = useEffectiveShocks();

  const calibratedEdges = useMemo(
    () => applyCalibrationToEdges(edges, calibration),
    [edges, calibration]
  );

  return useMemo(
    () =>
      propagateShocks(nodes, calibratedEdges, shocks, {
        horizonDays,
        maxDepth: 5,
        damping: 0.65,
        minSignal: 0.01,
      }),
    [nodes, calibratedEdges, shocks, horizonDays]
  );
}
