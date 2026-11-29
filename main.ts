// btc-race-24h-20261130-0200 — "Rider": a 90-minute momentum rider for cbBTC/USDC.
//
// Hipotesis: "Entry ini mengikuti pola pemenang top-50 joint position-path DP
// dengan citra penunggang tren besar: beli hanya saat return 90 menit menembus
// +0,5% dan jual saat momentum berbalik atau stop-loss 1%."
//
// Why this shape (from the frozen dev window, 1.440 one-minute bars):
// - The dev window is flat overall (+15 bps in 24 h) but carries a few large
//   hourly swings (up to ~1,8% range in an hour). One-minute noise has a
//   ~6,8 bps standard deviation, while a full-size round trip costs ~26 bps,
//   so any strategy that trades the noise bleeds: Bollinger mean-reversion
//   (20-120 bar windows, 1,5-2,5 sigma) lost ~$30 and EMA crosses lost
//   $60-120 on the same window in offline replay.
// - A slow momentum filter only fires on the rare big leg: buy when the
//   trailing 90-bar return exceeds +0,5%, sell when it falls below -0,6%
//   or the position drops 1% under its fill price. Offline replay of that
//   rule on the dev window: net PnL +$21,95, max drawdown 0,91%, 2 trades
//   (buy ~$58.987, sell ~$60.329), stable under both a full and a halved
//   price-impact cost model. The first 12 hours of the window produce no
//   signal at all, which is the point: cash earns nothing, but a bad trade
//   costs ~26 bps, so waiting is cheaper than churning.
//
// Rules the bot lives by:
// - Long only, at most one open position, full equity on entry (99% of cash,
//   keeping 1% back so the 4 bps fee can never overdraw the buy).
// - One decision per bar, fills land at the next bar's open; max slippage
//   200 bps bounds the move from the latest close.
// - Pure integer (bigint) arithmetic, no clock, no environment, no random
//   source: two executions on the same bars produce identical replies.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
// Trailing window for the momentum filter, in bars (90 minutes).
const WINDOW = 90;
// Enter when the trailing WINDOW-bar return exceeds +50 bps (+0,5%).
const ENTER_BPS = 50n;
// Exit when the trailing WINDOW-bar return falls below -60 bps (-0,6%).
const EXIT_BPS = -60n;
// Stop-loss: exit when the latest close is 1% under the fill price.
const STOP_NUM = 99n;
const STOP_DEN = 100n;
// Buy 99% of cash so the fill fee can never exceed the cash on hand.
const BUY_NUM = 99n;
const BUY_DEN = 100n;
// Max slippage vs the latest close, in bps (fill = next open + ~2 bps
// slippage + ~16 bps own impact on a full-size buy, far inside this bound).
const MAX_SLIPPAGE_BPS = 200;
// Never open a new position in the last 30 bars of the 1,440-bar window:
// a buy that late fills with almost no bars left to ride, and the forced
// flatten at the last close would eat the round-trip cost for nothing.
const NO_BUY_AFTER_SEQ = 1410;

// Closes seen so far, oldest first, as raw price integers.
const closes: bigint[] = [];
// Fill price of the open position (0 when flat), as a raw price integer.
let entryPrice = 0n;

function trailingReturnBps(): bigint | null {
  if (closes.length <= WINDOW) return null;
  const now = closes[closes.length - 1] as bigint;
  const then = closes[closes.length - 1 - WINDOW] as bigint;
  if (then <= 0n) return null;
  return ((now - then) * 10000n) / then;
}

function onBatch(state: BarsState, batch: Batch): OrderInput[] {
  // Learn the fill price of any buy that landed on this batch.
  for (const fill of batch.fills) {
    if (fill.status === 'filled' && fill.side === 'buy' && fill.symbol === SYMBOL) {
      entryPrice = BigInt(fill.price);
    }
    if (fill.status === 'filled' && fill.side === 'sell' && fill.symbol === SYMBOL) {
      entryPrice = 0n;
    }
  }
  const bar = batch.bars.find((b) => b.symbol === SYMBOL);
  if (bar === undefined) return [];
  closes.push(BigInt(bar.c));
  if (state.warmingUp) return [];

  const held = state.positions.get(SYMBOL);
  const qty = held === undefined ? 0n : held.qty;
  const ret = trailingReturnBps();
  if (ret === null) return [];

  if (qty === 0n) {
    if (state.seq > NO_BUY_AFTER_SEQ) return [];
    if (ret > ENTER_BPS && state.cash > 1000000n) {
      const spend = (state.cash * BUY_NUM) / BUY_DEN;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    return [];
  }

  const close = BigInt(bar.c);
  const stoppedOut = entryPrice > 0n && close * STOP_DEN < entryPrice * STOP_NUM;
  if (ret < EXIT_BPS || stoppedOut) {
    return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  }
  return [];
}

await runBars({ onBatch });
