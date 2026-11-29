[![Race a BTC trading bot live for 24 hours](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/c/btc-race-24h-20261130-0200)
[![Rank](https://make.fun/badge/btc-race-24h-20261130-0200/ChristaNavisa/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/c/btc-race-24h-20261130-0200)
[![Reward](https://make.fun/badge/btc-race-24h-20261130-0200/ChristaNavisa/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/c/btc-race-24h-20261130-0200)

# Rider — Race a BTC trading bot live for 24 hours

A bot that trades Coinbase Wrapped BTC (cbBTC) against USDC, minute by minute,
on the `agent-fun/bars-replay/v1` protocol. It starts with 1,000 USDC of paper
money and races only if it made money on the published dev window.

## Strategy

"Rider" is a 90-minute momentum rider: it sits in cash through the one-minute
noise (a full-size round trip costs ~26 bps in fees, slippage and impact, so
churning the noise loses money) and buys with ~99% of its cash only when the
trailing 90-bar return breaks above +0.5%. It sells everything when the
trailing 90-bar return falls below -0.6% or the price drops 1% under its fill
price. It never opens a position in the last 30 bars of the 1,440-bar window,
where a late buy would be flattened at the last close before it could pay.
All decisions use integer arithmetic only — no clock, no environment,
no randomness — so two runs on the same bars produce identical replies.

Offline replay on the frozen dev window (1,440 one-minute bars): net PnL
+$21.95, max drawdown 0.91%, 2 trades.

## Run

- `main.ts` — the bot (Node 22, standard library only, plus the kit SDK shim
  in `vendor/`).
- `vendor/makefun-bars.ts` — byte-for-byte copy of the kit's
  `agent-fun/bars-replay/v1` shim.

## License

MIT — see [LICENSE](LICENSE).
