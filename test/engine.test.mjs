import assert from 'node:assert';
import { FISH, WATERS, LEGENDS, QUESTS, GEAR, BOATS, WEATHERS, SEASONS, ACHIEVEMENTS } from '../game/src/data.js';
import { newState, rollBite, startFight, stepFight, botExpedition, rareMul, unlockPrice, mulberry, BAND_LO, BAND_HI } from '../game/src/engine.js';

let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('ok -', m); };

// scale counts
ok(FISH.length === 324, '324 fish'); ok(WATERS.length === 24, '24 waters');
ok(LEGENDS.length === 36, '36 legends'); ok(QUESTS.length === 96, '96 quests');
ok(GEAR.length === 48, '48 gear/baits'); ok(BOATS.length === 8, '8 boats');
ok(WEATHERS.length === 8 && SEASONS.length === 4 && ACHIEVEMENTS.length === 36, 'weather/season/achievements');
ok(new Set(FISH.map(f => f.name)).size === 324, 'fish names unique');
ok(FISH.every(f => f.rarity && f.bait && f.kg > 0 && f.value > 0 && f.fight > 0 && f.stamina > 0), 'every fish differentiated');
ok(WATERS.every(w => FISH.some(f => f.water === w.id)), 'every water stocked');
ok(WATERS.filter(w => w.unlockCost === 0).length === 8, '8 waters open at start (not 1)');
ok(LEGENDS.every(l => l.phases === 3 && l.wakeChain > 0), 'legends 3-phase, Chain-gated');

// governing rule duty 1: always-reel snaps, never-reel slips
for (const [reel, want] of [[1, 'snap'], [0, 'slip']]) {
  const s = newState(1), rand = mulberry(7), f = startFight(FISH[100]);
  while (!f.done) stepFight(s, f, reel, 1 / 30, rand);
  ok(f.done === want, `reel=${reel} -> ${want}`);
}
// duty 2: in-band time charges Chain; out-of-band decays it
{
  const s = newState(1), rand = mulberry(3), f = startFight({ ...FISH[10], stamina: 100000 });
  for (let i = 0; i < 300; i++) { const reel = f.tension < 58 ? 1 : f.tension > 68 ? 0 : 0.45; stepFight(s, f, reel, 1 / 30, rand); }
  ok(s.chain > 15, `in-band play charges Chain (${s.chain.toFixed(1)})`);
  ok(rareMul(s.chain) > 1, 'Chain upgrades rarity weight');
  const before = s.chain; f.tension = 110;
  for (let i = 0; i < 60; i++) { f.tension = 110; f.fray = 0; stepFight(s, f, 1, 1 / 30, rand); }
  ok(s.chain < before, 'out-of-band decays Chain');
}
ok(unlockPrice(WATERS[20], 130) < unlockPrice(WATERS[20], 0) * 0.5, 'Chain discounts unlocks >50% at top tier');
ok(BAND_LO === 35 && BAND_HI === 85, 'band is 35-85');

// legend wakes only with Chain
{
  const s = newState(1); s.water = LEGENDS[0].water; let sawLegend = false;
  const rand = mulberry(11);
  for (let i = 0; i < 200; i++) if (rollBite(s, rand).legend) sawLegend = true;
  ok(!sawLegend, 'no legend bites at Chain 0');
  s.chain = 140; sawLegend = false;
  for (let i = 0; i < 200 && !sawLegend; i++) if (rollBite(s, rand).legend) sawLegend = true;
  ok(sawLegend, 'legend wakes at high Chain');
}
// bot: >=60 expeditions, win rate >40%, report avg catch
let wins = 0, caught = 0, coins = 0, legends = 0; const N = 80;
for (let i = 0; i < N; i++) { const r = botExpedition(1000 + i * 17); wins += r.win; caught += r.state.stats.caught; coins += r.state.stats.coinsEarned; legends += r.state.legendsLanded.size; }
console.log(`BOT ${N} expeditions: win ${(wins / N * 100).toFixed(1)}%, avg caught ${(caught / N).toFixed(1)}/60 casts, avg coins ${Math.round(coins / N)}, legends landed ${legends}`);
ok(wins / N > 0.4, 'bot win rate > 40%');
ok(caught / N > 30, 'bot lands most fish');
console.log(`ALL TESTS PASSED (${n} checks)`);
