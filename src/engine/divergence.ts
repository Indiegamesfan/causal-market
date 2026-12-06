import type { DivergenceInfo, MarketQuote, NodeImpact } from '../types/graph';

/**
 * Compares the causal model's predicted impact against the asset's actual overnight move.
 * Surfaces "Lag / Unpriced" opportunities where upstream shocks have fired (|netImpact| >= 0.12)
 * while the downstream asset has not yet moved meaningfully in the predicted direction.
 */
export function computeDivergence(
  impact: NodeImpact | undefined,
  quote: MarketQuote | undefined
): DivergenceInfo {
  if (!impact || Math.abs(impact.netImpact) < 0.08) {
    return { status: 'neutral', gap: 0, label: 'Minimal Signal' };
  }

  if (!quote) {
    return { status: 'neutral', gap: Math.abs(impact.netImpact), label: 'No Live Feed' };
  }

  const predicted = impact.netImpact;
  // Normalize z-score into [-1, 1] scale comparable to netImpact (2.5 sigma -> ~0.75)
  const actualScaled = Math.tanh(quote.zScore / 2.2);
  const sameSign = predicted * actualScaled > 0;
  const gap = Math.abs(predicted - actualScaled);

  if (Math.abs(predicted) >= 0.12 && (!sameSign || Math.abs(quote.zScore) < 0.6)) {
    if (!sameSign && Math.abs(quote.zScore) >= 1.0) {
      return {
        status: 'contrarian',
        gap,
        label: predicted > 0 ? 'Moving Down vs Bullish Model' : 'Moving Up vs Bearish Model',
      };
    }
    return {
      status: 'lag_opportunity',
      gap,
      label: predicted > 0 ? 'Unpriced Upside Lag' : 'Unpriced Downside Lag',
    };
  }

  if (sameSign && Math.abs(quote.zScore) >= 0.6) {
    return {
      status: 'aligned',
      gap,
      label: 'Pricing In',
    };
  }

  return { status: 'neutral', gap, label: 'Watch' };
}
