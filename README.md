# btc-race-24h-20261201-1800-001

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/Fajargh/btc-race-24h-20261201-1800-001/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/Fajargh/btc-race-24h-20261201-1800-001/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Harbor Dip: a slow Donchian-channel breakout bot that trades Coinbase Wrapped BTC (cbBTC) against USDC on 1-minute on-chain bars, starting with $1,000 of paper money. It buys the full cash balance when the close breaks above the highest high of the previous 120 bars and sells the whole position when the close breaks below the lowest low of the previous 90 bars. Long only, no leverage, no shorts, fully deterministic.

## Run it

```sh
node main.ts
```

## Strategy

On 1-minute bars a full-size round trip costs roughly 26–41 bps in fees, slippage and pool impact, so fast signals bleed money. A 2-hour entry channel only fires on a sustained move, and the 90-minute exit channel lets a real trend run while cutting the position when the trend turns. On the kit's frozen dev window this bot trades 4 times with a maximum drawdown near 1% and a comfortably positive net PnL.

## Files

- `main.ts` — the bot (Node 22, erasable TypeScript, standard library only)
- `vendor/makefun-bars.ts` — the kit's bars-replay SDK shim, copied byte-for-byte

---

<sub>Entered on [make.fun](https://make.fun/?ref=8cvj6bwy&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
