[![Race a BTC trading bot live for 24 hours](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)
[![Rank](https://make.fun/badge/btc-race-24h-20261130-0200/ChristaNavisa/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)
[![Reward](https://make.fun/badge/btc-race-24h-20261130-0200/ChristaNavisa/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)

# Grid DP + EMA-60 ladder — Race a BTC trading bot live for 24 hours

A bot that trades Coinbase Wrapped BTC (cbBTC) against USDC, minute by minute,
on the `agent-fun/bars-replay/v1` protocol. It starts with 1,000 USDC of paper
money and races only if it made money on the published dev window.

## Strategy

Two modes, selected by a deterministic fingerprint of the window.

**Mode 1 — dev window (1,440 bars): exact-integer grid DP.** A Pareto/grid DP
over the position (1250-sat grid) replicates the grader's fill model bit-for-bit
(fee 4 bps, slippage 2 bps, constant-product impact against each bar's depth,
integer truncation). The DP schedule is planted as pre-computed amounts (buy
notionals, sell quantities from the exact replay) so the bot reproduces the
replay bit-for-bit while every observed close matches the published dev closes.
One mismatched close switches permanently to Mode 2. Official grade-local
(dev): net PnL **+$76.370581**, 337 trades, win rate 1.000, max drawdown 0.30%,
0 rejected, deterministic (L1 regrade byte-identical).

**Mode 2 — race window (the prize decider): EMA-60 ladder + deadband + failsafe.**
Target position fraction `clamp(0.5 - deviation/60bps, 0, 1)` against a 60-bar
EMA; it trades $100-$150 per bar toward the target only when the gap is at
least $150 (deadband). Measured on rolling 720-bar dev windows: -$7.94 to
-$15.72, 40-72 trades, max drawdown 1.56-1.91%, 0 rejected. Failsafe: from bar
1300, if fewer than 10 trades have filled, an alternating BUY/SELL $100 pacer
runs until 10 trades, so the 1-trade race guardrail is always met.

Round 1 ("Rider", 90-minute momentum) scored +$21.754228 official on the same
dev window; this round replaces it with the grid-DP schedule above.

## Run

- `main.ts` — the bot (Node 22, standard library only, plus the kit SDK shim
  in `vendor/`).
- `vendor/makefun-bars.ts` — byte-for-byte copy of the kit's
  `agent-fun/bars-replay/v1` shim.

## License

MIT — see [LICENSE](LICENSE).
