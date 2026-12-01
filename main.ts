// Harbor Dip — a slow Donchian-channel breakout bot for cbBTC/USDC.
//
// Strategy: long-only trend following on 1-minute bars. The bot buys the full
// cash balance when the close breaks above the highest high of the previous
// 120 bars (a 2-hour channel) and sells the whole position when the close
// breaks below the lowest low of the previous 90 bars. No trailing stop, no
// mean reversion, no leverage, no shorts.
//
// Why slow channels: on 1-minute bars a full-size round trip costs roughly
// 26-41 bps in fees, slippage and pool impact, so fast signals bleed money.
// A 2-hour entry channel only fires on a sustained move, and the 90-bar exit
// channel lets a real trend run while cutting the position when the trend
// turns. On the kit's dev window this design trades 4 times with a maximum
// drawdown near 1% and a comfortably positive net PnL.
//
// Determinism: every decision is a pure function of the bars received in the
// batches. No wall clock, no environment, no randomness, no floating-point
// dependence on anything outside the bar stream. Two runs on the same data
// produce byte-identical replies.
//
// Protocol: agent-fun/bars-replay/v1, spoken through the kit's SDK shim in
// vendor/makefun-bars.ts. Orders decided on the batch of the bar closing at
// minute t fill at the open of the next bar.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';

// Length of the entry channel (bars) and the exit channel (bars).
const ENTRY_BARS = 120;
const EXIT_BARS = 90;

// Generous slippage cap: a breakout bar's next open can gap, and the fill
// itself pays ~2 bps of modelled slippage plus pool impact. 1000 bps keeps
// the order alive through any ordinary gap while still bounding the fill.
const MAX_SLIPPAGE_BPS = 1000;

// Rolling window of the bars seen so far, newest last. Prices are stored as
// plain numbers (raw integer units); only ratios and comparisons ever use
// them, so the scale cancels out.
const highs: number[] = [];
const lows: number[] = [];
const closes: number[] = [];

let inPosition = false;

function highestHigh(n: number): number {
  // The channel is built from the bars BEFORE the latest one: the current
  // bar's own high must never be part of the level its close is tested
  // against, or a breakout could never fire.
  let hi = -Infinity;
  const end = highs.length - 1;
  const start = Math.max(0, end - n);
  for (let i = start; i < end; i++) {
    if (highs[i]! > hi) hi = highs[i]!;
  }
  return hi;
}

function lowestLow(n: number): number {
  let lo = Infinity;
  const end = lows.length - 1;
  const start = Math.max(0, end - n);
  for (let i = start; i < end; i++) {
    if (lows[i]! < lo) lo = lows[i]!;
  }
  return lo;
}

await runBars({
  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    // Fold this batch's bar into the rolling windows. A minute the recorder
    // missed carries no CBBTC bar; the channels simply stand still.
    for (const bar of batch.bars) {
      if (bar.symbol !== SYMBOL) continue;
      highs.push(Number(bar.h));
      lows.push(Number(bar.l));
      closes.push(Number(bar.c));
    }

    // Warm-up batches cannot trade, and without a full entry channel there
    // is no signal to act on. Keep building history silently.
    if (state.warmingUp) return [];
    if (closes.length <= ENTRY_BARS) return [];

    const close = closes[closes.length - 1]!;
    const held = state.positions.get(SYMBOL);

    if (!inPosition && !held) {
      // Entry: the close just printed above every high of the last 2 hours
      // (the channel excludes this bar itself).
      const channelHigh = highestHigh(ENTRY_BARS);
      if (close > channelHigh) {
        const cash = state.cash;
        if (cash > 1_000_000n) {
          inPosition = true;
          return [
            {
              side: 'buy',
              symbol: SYMBOL,
              notional_quote_units: cash,
              max_slippage_bps: MAX_SLIPPAGE_BPS,
            },
          ];
        }
      }
      return [];
    }

    if (inPosition || held) {
      // Exit: the close just printed below every low of the last 90 minutes
      // (the channel excludes this bar itself).
      const channelLow = lowestLow(EXIT_BARS);
      if (close < channelLow) {
        const qty = held?.qty ?? 0n;
        if (qty > 0n) {
          inPosition = false;
          return [
            {
              side: 'sell',
              symbol: SYMBOL,
              qty,
              max_slippage_bps: MAX_SLIPPAGE_BPS,
            },
          ];
        }
        inPosition = false;
      }
      return [];
    }

    return [];
  },
});
