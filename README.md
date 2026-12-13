# reelbound-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Frrostless/makefun-fishing-0243/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Frrostless/makefun-fishing-0243/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# REELBOUND — one band, two jobs

A complete fishing game for desktop Chrome. **Hold line tension inside
35–85.** That single band does two jobs at once:

- **Job 1 — land the fish.** Above 85 the line frays (2.5s cumulative =
  snap); below 35 the hook loosens (2.5s = slip). In-band reeling drains
  stamina fast; out-of-band barely scratches it. Fish surge in telegraphed
  pulses, so you feather the reel instead of mashing it.
- **Job 2 — charge the Atlas Chain.** Every in-band second charges the
  Chain; slack or screaming line decays it. Chain tiers multiply rare-fish
  weights on your next cast (up to ×5.5), cut water-unlock prices (up to
  −65%), and past a legend's wake threshold the legend wakes and can be
  hooked. Playing well doesn't just land this fish — it rigs the next hour.

## The atlas, in numbers

- **324 fish** across **24 waters** (8 open from the first screen), each
  with rarity (common→mythic), hour window, preferred bait, weight, value
  and fight profile. The Atlas shows silhouettes with rarity/bait/hour
  hints — never a wall of ???.
- **36 legends**, three-phase boss fights, each sleeping in a named water
  until your Chain wakes it.
- **96 quests** (band time, Chain, species, legends, unlocks…),
  **48 gear/baits** (12 rods, 10 reels, 10 charms, 16 baits), **8 boats**,
  **8 weathers**, **4 seasons**, **36 achievements**, day/night clock.
- First screen is already fishing: animated school, boat, bobber, permanent
  tension gauge + Chain meter, waters list, quests and catch log.
- Keyboard + mouse: **Space** cast / perfect-hook / hold-to-reel, **←/→**
  switch water, **1–4** tabs. Static files, no network, localStorage save.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then
http://localhost:8080). Pick a water, cast, press Space when the bobber
dips, then hold/release to live inside 35–85. Spend coins on gear and
waters — or charge the Chain first and buy them at a discount. Expedition
goal: land a legend, bank 16000 coins, or finish 55 quests in 60 casts.

## Verification

`node test/engine.test.mjs` — 23 checks: all counts asserted, band rule
both ways (always-reel snaps, never-reel slips), Chain charge/decay, rarity
and unlock effects, legend wake gating, and a bot playing 80 expeditions:
**52.5% win rate, 53.8/60 fish landed per expedition, 18 legends landed**.
