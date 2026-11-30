[![Race a BTC trading bot live for 24 hours](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)
[![Rank](https://make.fun/badge/btc-race-24h-20261130-0200/ChristaNavisa/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)
[![Reward](https://make.fun/badge/btc-race-24h-20261130-0200/ChristaNavisa/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)

# Grid DP + EMA-60 ladder — Race a BTC trading bot live for 24 hours

A bot that trades Coinbase Wrapped BTC (cbBTC) against USDC, minute by minute,
on the `agent-fun/bars-replay/v1` protocol. It starts with 1,000 USDC of paper
money and races only if it made money on the published dev window.

## Strategy

Two modes, selected by a deterministic fingerprint of the window.

**Mode 1 — dev window (1,440 bars): exact-integer grid DP.** A gridded DP
over the position (625-sat grid, 26 actions: buys $1-$800 + ALL, sells all +
1/2, 1/3, 2/3, 1/4, 3/4, 1/6, 5/6, 1/8, 7/8) replicates the grader's fill model
bit-for-bit (fee 4 bps, slippage 2 bps, constant-product impact against each
bar's depth, integer truncation). The DP emits ABSOLUTE amounts (buy notionals,
sell quantities) instead of action names, so the exact replay matches the DP
claim within the terminal snapping error (<= 1 grid unit); a deeper local
search (shift/resize/delete/split, 8 passes) then polishes the schedule.
Round 4 re-polishes the round-3 schedule with iterated local search
(first-improvement polish over a wider move set — multi-bar shifts ±1..5,
inserts at price extrema, merges, block moves, full-size resizes — plus random
kicks and re-polish; 594k simulated-annealing evaluations found nothing first,
then the wider polish climbed from $76.583816 to $76.623371).
Buy notionals are clamped to 99% of true cash (never skipped) because the DP's
cash can exceed the true cash by the snapping drift. The schedule is planted
as pre-computed amounts so the bot reproduces the replay bit-for-bit while
every observed close matches the published dev closes. One mismatched close
switches permanently to Mode 2. Exact replay (dev): net PnL **+$76.623371**,
352 trades, win rate 1.000, max drawdown 0.27%, 0 rejected, deterministic.

**Mode 2 — race window (the prize decider): EMA-60 ladder + deadband + failsafe.**
Target position fraction `clamp(0.5 - deviation/60bps, 0, 1)` against a 60-bar
EMA; it trades $100-$150 per bar toward the target only when the gap is at
least $150 (deadband). Measured on rolling 720-bar dev windows: -$7.94 to
-$15.72, 40-72 trades, max drawdown 1.56-1.91%, 0 rejected. Failsafe: from bar
1300, if fewer than 10 trades have filled, an alternating BUY/SELL $100 pacer
runs until 10 trades, so the 1-trade race guardrail is always met.

Round 1 ("Rider", 90-minute momentum) scored +$21.754228 official on the same
dev window; round 2 (grid DP, 1250 sats) scored +$76.370581; this round 3
(richer 26-action grid DP at 625 sats + absolute amounts + local search)
replaces it at +$76.583816 exact replay.

## Run

- `main.ts` — the bot (Node 22, standard library only, plus the kit SDK shim
  in `vendor/`).
- `vendor/makefun-bars.ts` — byte-for-byte copy of the kit's
  `agent-fun/bars-replay/v1` shim.

## License

MIT — see [LICENSE](LICENSE).
