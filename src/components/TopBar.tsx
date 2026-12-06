import {
  Activity,
  Clock,
  FileJson,
  GitBranch,
  Newspaper,
  RefreshCw,
  RotateCcw,
  Waypoints,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../data';
import { type HorizonOption, useBriefingStore } from '../store/briefingStore';
import { type ActiveView, formatRelativeTime, useUiStore } from '../store/uiStore';

const HORIZON_OPTIONS: { label: string; value: HorizonOption }[] = [
  { label: '1W', value: 7 },
  { label: '1M', value: 30 },
  { label: '3M', value: 90 },
  { label: '6M+', value: 180 },
  { label: 'All', value: null },
];

const VIEW_TABS: { id: ActiveView; label: string; icon: typeof Newspaper }[] = [
  { id: 'briefing', label: 'Morning Briefing', icon: Newspaper },
  { id: 'graph', label: 'Causal Graph', icon: Waypoints },
  { id: 'pathfinder', label: 'Path Finder', icon: GitBranch },
];

export function TopBar() {
  const activeView = useUiStore((s) => s.activeView);
  const setActiveView = useUiStore((s) => s.setActiveView);
  const setAuthoringOpen = useUiStore((s) => s.setAuthoringOpen);

  const briefing = useBriefingStore((s) => s.briefing);
  const isRefreshing = useBriefingStore((s) => s.isRefreshing);
  const isLoading = useBriefingStore((s) => s.isLoading);
  const horizonDays = useBriefingStore((s) => s.horizonDays);
  const setHorizonDays = useBriefingStore((s) => s.setHorizonDays);
  const activePresetId = useBriefingStore((s) => s.activePresetId);
  const mode = useBriefingStore((s) => s.mode);
  const loadPreset = useBriefingStore((s) => s.loadPreset);
  const exitPresetMode = useBriefingStore((s) => s.exitPresetMode);
  const refreshLive = useBriefingStore((s) => s.refreshLive);

  const activePreset = SCENARIO_PRESETS.find((p) => p.id === activePresetId);

  const renderStatusPill = () => {
    if (mode === 'preset' && activePreset) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Preset: {activePreset.name}
        </span>
      );
    }

    const src = briefing?.briefingSource;
    if (src === 'agent') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
          Agent Briefing
        </span>
      );
    }
    if (src === 'auto') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live Auto-Feed
        </span>
      );
    }
    if (src === 'cached') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Cached Feed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
        Offline
      </span>
    );
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0d1320] px-3 py-2 shrink-0 z-30">
      {/* Left: Brand + Status + Refresh */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-sky-500/25 to-indigo-500/25 border border-sky-500/30 text-sky-400">
            <Activity className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-semibold tracking-tight text-slate-100">
              CausalMarket
            </span>
            <span className="hidden xl:inline text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Macro Engine
            </span>
          </div>
        </div>

        <div className="h-4 w-px bg-slate-800 hidden sm:block" />

        {renderStatusPill()}

        <div
          className="hidden md:flex items-center gap-1 text-[11px] text-slate-400 tabular-nums"
          title={
            briefing?.generatedAt
              ? `Updated: ${new Date(briefing.generatedAt).toLocaleString()}`
              : 'No briefing loaded yet'
          }
        >
          <Clock className="h-3 w-3 text-slate-500" />
          <span>{formatRelativeTime(briefing?.generatedAt)}</span>
        </div>

        <button
          type="button"
          onClick={() => void refreshLive()}
          disabled={isRefreshing || isLoading}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-800 hover:text-white disabled:opacity-50"
          title="Fetch latest quotes, RSS headlines & lead-lag stats"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-sky-400 ${
              isRefreshing || isLoading ? 'animate-spin' : ''
            }`}
          />
          <span className="hidden sm:inline">
            {isRefreshing ? 'Refreshing...' : 'Refresh Now'}
          </span>
        </button>
      </div>

      {/* Center: View Tabs */}
      <nav className="flex items-center rounded-lg border border-slate-800 bg-[#090d16] p-0.5">
        {VIEW_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-slate-800 text-sky-300 shadow-sm border border-slate-700/80'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Horizon Scrubber + Stress-Test Presets + Edit/JSON */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center rounded-md border border-slate-800 bg-[#090d16] p-0.5"
          title="Causal transmission horizon filter"
        >
          <span className="hidden xl:inline px-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Horizon
          </span>
          {HORIZON_OPTIONS.map((opt) => {
            const active = horizonDays === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setHorizonDays(opt.value)}
                className={`rounded px-2 py-0.5 text-[11px] font-medium tabular-nums transition ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Stress-test preset scenario"
            value={mode === 'preset' && activePresetId ? activePresetId : ''}
            onChange={(e) => {
              const id = e.target.value;
              if (!id) {
                exitPresetMode();
                return;
              }
              const preset = SCENARIO_PRESETS.find((p) => p.id === id);
              if (preset) loadPreset(preset);
            }}
            className="max-w-[190px] rounded-md border border-slate-700/80 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
          >
            <option value="">Stress-Test Presets...</option>
            {SCENARIO_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>

          {mode === 'preset' && (
            <button
              type="button"
              onClick={exitPresetMode}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 transition"
              title="Exit stress-test preset and return to live morning shocks"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Back to Live</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setAuthoringOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:bg-slate-800 hover:text-white transition"
          title="Edit nodes, edges, or import/export graph JSON"
        >
          <FileJson className="h-3.5 w-3.5 text-slate-400" />
          <span className="hidden sm:inline">Edit / JSON</span>
        </button>
      </div>
    </header>
  );
}
