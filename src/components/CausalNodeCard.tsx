import { Handle, Position, useStore, type Node, type NodeProps } from '@xyflow/react';
import { Flame, Zap } from 'lucide-react';
import { memo } from 'react';
import { CATEGORY_META, formatSignedPct } from '../store/uiStore';
import type { CausalNode, MarketQuote, NodeImpact } from '../types/graph';

export interface CausalNodeCardData extends Record<string, unknown> {
  causalNode: CausalNode;
  impact?: NodeImpact;
  quote?: MarketQuote;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
}

export type CausalFlowNode = Node<CausalNodeCardData, 'causal'>;

export const CausalNodeCard = memo(function CausalNodeCard({
  data,
}: NodeProps<CausalFlowNode>) {
  const zoom = useStore((s) => s.transform[2]);
  const { causalNode, impact, quote, isSelected, isHighlighted, isDimmed } = data;
  const catMeta = CATEGORY_META[causalNode.category];

  const netImpact = impact?.netImpact ?? 0;
  const hasImpact = Math.abs(netImpact) >= 0.005;
  const isPositive = netImpact > 0;
  const isShocked = impact?.isShocked ?? false;
  const hasTension = (impact?.tension ?? 0) >= 0.15;

  const borderClass = isSelected
    ? 'border-sky-400 ring-2 ring-sky-400/35'
    : isHighlighted
      ? 'border-indigo-400 ring-2 ring-indigo-400/30'
      : isShocked
        ? 'border-amber-400/70'
        : 'border-slate-700/90 hover:border-slate-500';

  // Semantic zoom: compact pill when zoomed out (< 0.55)
  if (zoom < 0.55) {
    return (
      <div
        className={`w-[228px] h-[44px] rounded-full border bg-[#111827]/95 px-3 flex items-center justify-between gap-2 shadow-lg transition ${borderClass} ${
          isDimmed ? 'opacity-25' : 'opacity-100'
        }`}
      >
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2 !h-2 !bg-slate-500 !border-slate-900"
        />
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: catMeta.accentHex }}
          />
          <span className="text-xs font-semibold text-slate-100 truncate">
            {causalNode.label}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isShocked && <Zap className="h-3.5 w-3.5 text-amber-400" />}
          {hasImpact && (
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                isPositive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatSignedPct(netImpact, 0)}
            </span>
          )}
        </div>
        <Handle
          type="source"
          position={Position.Right}
          className="!w-2 !h-2 !bg-slate-500 !border-slate-900"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-[228px] min-h-[76px] rounded-lg border bg-[#111827]/95 shadow-xl overflow-hidden transition ${borderClass} ${
        isDimmed ? 'opacity-25' : 'opacity-100'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-slate-500 !border-slate-900"
      />

      {/* Category top accent strip */}
      <div
        className="h-1 w-full"
        style={{ backgroundColor: catMeta.accentHex }}
      />

      <div className="px-2.5 py-2">
        <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider text-slate-400">
          <span className="font-semibold" style={{ color: catMeta.accentHex }}>
            {catMeta.shortLabel}
          </span>
          <div className="flex items-center gap-1 font-mono">
            {causalNode.ticker && (
              <span className="rounded bg-slate-800 px-1 py-0.2 text-slate-200">
                {causalNode.ticker}
              </span>
            )}
            <span className="text-slate-500">{causalNode.region}</span>
          </div>
        </div>

        <div className="mt-1 text-xs font-semibold text-slate-100 leading-tight truncate">
          {causalNode.label}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1.5 tabular-nums">
          <div className="flex items-center gap-1">
            {hasImpact ? (
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                  isPositive
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {formatSignedPct(netImpact)}
              </span>
            ) : (
              <span className="font-mono text-[10px] text-slate-500">0.0%</span>
            )}

            {quote && (
              <span
                className={`font-mono text-[10px] ${
                  quote.pctChange >= 0 ? 'text-emerald-400/80' : 'text-rose-400/80'
                }`}
                title={`Overnight move (${quote.zScore.toFixed(1)}σ)`}
              >
                ({formatSignedPct(quote.pctChange, 1)})
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {isShocked && (
              <span
                className="inline-flex items-center rounded bg-amber-500/20 p-0.5 text-amber-300"
                title={`Shocked: ${formatSignedPct(impact?.directShock ?? 0, 0)}`}
              >
                <Zap className="h-3 w-3" />
              </span>
            )}
            {hasTension && (
              <span
                className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 border border-amber-500/30 px-1 py-0.5 font-mono text-[9px] font-semibold text-amber-300"
                title={`Cross-current tension: ${impact?.tension.toFixed(2)}`}
              >
                <Flame className="h-2.5 w-2.5" />
                {impact?.tension.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-slate-500 !border-slate-900"
      />
    </div>
  );
});
