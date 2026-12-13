// REELBOUND engine — pure logic, shared by the browser UI and node tests.
//
// GOVERNING RULE, DOUBLE DUTY: hold line tension inside 35–85.
//  Duty 1 (land it): above 85 the line frays (2.5s cumulative = snap),
//    below 35 the hook loosens (2.5s cumulative = slip). In-band reeling
//    drains the fish's stamina; out-of-band barely does.
//  Duty 2 (charge the Atlas Chain): every in-band second charges the Chain.
//    Chain tiers multiply rare-fish weights on the next cast, discount water
//    unlocks, and past a legend's wake threshold the legend wakes and can be
//    hooked. Slack or screaming line decays the Chain.
import { FISH, WATERS, LEGENDS, QUESTS, GEAR, BOATS, WEATHERS, SEASONS, RARITIES } from './data.js';

export const BAND_LO = 35, BAND_HI = 85;
export const CHAIN_TIERS = [ // [chain needed, rare-weight multiplier, unlock discount]
  [0, 1, 0], [25, 1.6, 0.1], [50, 2.4, 0.25], [80, 3.6, 0.45], [120, 5.5, 0.65],
];
export const chainTier = (chain) => { let t = 0; CHAIN_TIERS.forEach((c, i) => { if (chain >= c[0]) t = i; }); return t; };
export const rareMul = (chain) => CHAIN_TIERS[chainTier(chain)][1];
export const unlockPrice = (water, chain) => Math.round(water.unlockCost * (1 - CHAIN_TIERS[chainTier(chain)][2]));

export function newState(seed = 1) {
  return {
    seed, coins: 150, chain: 0, hour: 9, day: 1, season: 0, weather: 5,
    water: 0, bait: 'worm', rod: 0, reel: 0, charm: 0, boat: 0,
    unlocked: WATERS.map(w => w.unlockCost === 0), owned: new Set(['rod0', 'reel0', 'charm0', 'bait-worm']),
    dex: new Set(), legendsLanded: new Set(), questsDone: new Set(),
    stats: { casts: 0, caught: 0, snapped: 0, slipped: 0, bandSeconds: 0, perfect: 0, coinsEarned: 0, rare: 0, maxKg: 0, wakes: 0, perWater: {} },
    log: [],
  };
}

export function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const hourOk = (f, hour) => { const d = (hour - f.hourFrom + 24) % 24; return d < f.hourSpan; };

// Pick what bites: water pool, hour window, bait preference, weather/season,
// and the Atlas Chain rare multiplier (duty 2 paying out).
export function rollBite(state, rand) {
  const awake = LEGENDS.filter(l => l.water === state.water && state.chain >= l.wakeChain && !state.legendsLanded.has(l.id));
  if (awake.length && rand() < 0.1) { state.stats.wakes++; return { ...awake[0], legend: true, rarity: 'legend', tier: 5 }; }
  const pool = FISH.filter(f => f.water === state.water);
  const wMul = WEATHERS[state.weather].rare * SEASONS[state.season].rare * rareMul(state.chain) * (1 + state.charm * 0.04);
  let total = 0; const weights = pool.map(f => {
    let w = RARITIES[f.tier].weight * (f.tier >= 2 ? wMul : 1);
    if (f.bait === state.bait) w *= 2.2;
    if (!hourOk(f, state.hour)) w *= 0.25;
    total += w; return w;
  });
  let x = rand() * total;
  for (let i = 0; i < pool.length; i++) { x -= weights[i]; if (x <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

// One fight, stepped at dt seconds. input.reel in [0,1] (hold Space / mouse).
// Returns fight object mutated; fight.done = 'caught'|'snap'|'slip'|null.
export function startFight(fish) {
  return { fish, tension: 55, stamina: fish.stamina, fray: 0, loosen: 0, t: 0, phase: 1, surge: 0, surgeT: 1.2, done: null, bandTime: 0 };
}
export function stepFight(state, fight, reel, dt, rand) {
  if (fight.done) return fight;
  const f = fight.fish; fight.t += dt;
  // Fish surges: telegraphed pulses, stronger in later legend phases.
  fight.surgeT -= dt;
  if (fight.surgeT <= 0) { fight.surge = (0.5 + rand()) * f.fight * (f.legend ? 0.8 + fight.phase * 0.35 : 1); fight.surgeT = 1.4 + rand() * 1.8; }
  fight.surge *= Math.pow(0.35, dt);
  const rod = GEAR[state.rod], reelG = GEAR[12 + state.reel];
  const pull = (reel * 52 * rod.power) - 20 - fight.surge * 44;
  fight.tension = Math.max(0, Math.min(115, fight.tension + pull * dt / reelG.drag));
  const inBand = fight.tension >= BAND_LO && fight.tension <= BAND_HI;
  if (inBand) {
    fight.bandTime += dt; state.stats.bandSeconds += dt;
    state.chain = Math.min(150, state.chain + dt * (3.1 + state.charm * 0.2)); // duty 2
    fight.stamina -= dt * (5.5 + reel * 7) * rod.power;
    fight.fray = Math.max(0, fight.fray - dt * 0.6); fight.loosen = Math.max(0, fight.loosen - dt * 0.6);
  } else {
    state.chain = Math.max(0, state.chain - dt * 3.5);
    fight.stamina -= dt * 1.2;
    if (fight.tension > BAND_HI) fight.fray += dt; else fight.loosen += dt;
    if (fight.fray >= 2.5) fight.done = 'snap';
    if (fight.loosen >= 2.5) fight.done = 'slip';
  }
  if (f.legend && fight.stamina < f.stamina * (1 - fight.phase / 3) && fight.phase < 3) { fight.phase++; fight.tension = 60; }
  if (fight.stamina <= 0 && !fight.done) fight.done = 'caught';
  if (fight.t > 90 && !fight.done) fight.done = 'slip';
  return fight;
}

export function landFish(state, fish) {
  const value = Math.round(fish.value * (1 + state.boat * 0.05));
  state.coins += value; state.stats.coinsEarned += value; state.stats.caught++;
  state.stats.perWater[fish.water] = (state.stats.perWater[fish.water] || 0) + 1;
  if (fish.tier >= 2) state.stats.rare++;
  state.stats.maxKg = Math.max(state.stats.maxKg, fish.kg);
  if (fish.legend) { state.legendsLanded.add(fish.id); state.chain = Math.min(state.chain, 30); } else state.dex.add(fish.id);
  state.hour = (state.hour + 1) % 24;
  if (state.hour === 0) { state.day++; state.season = Math.floor(state.day / 7) % 4; }
  state.weather = (state.weather + (state.stats.caught % 3 === 0 ? 1 : 0)) % WEATHERS.length;
  return value;
}

export function questProgress(state, q) {
  const s = state.stats;
  const map = { catch: s.caught, catchWater: Math.max(0, ...Object.values(s.perWater), 0), rare: s.rare,
    bandSeconds: Math.floor(s.bandSeconds), chain: Math.floor(state.chain), coins: s.coinsEarned,
    species: state.dex.size, bigKg: Math.floor(s.maxKg), wake: s.wakes, legend: state.legendsLanded.size,
    waters: state.unlocked.filter(Boolean).length - 8, perfect: s.perfect };
  return map[q.kind] ?? 0;
}
export function claimQuests(state) {
  let paid = 0;
  for (const q of QUESTS) if (!state.questsDone.has(q.id) && questProgress(state, q) >= q.target) {
    state.questsDone.add(q.id); state.coins += q.reward; paid += q.reward;
  }
  return paid;
}

// Bot expedition: 60 casts; win = land a legend OR bank 16000 coins OR finish
// 55 quests. Policy: reel to hold tension near 62, ease off during surges.
export function botExpedition(seed) {
  const rand = mulberry(seed); const state = newState(seed);
  // bot spends sensibly: unlock a mid water when affordable, upgrade rod once
  for (let cast = 0; cast < 60; cast++) {
    state.stats.casts++;
    if (cast === 20 && state.coins > 500) { state.rod = 2; state.coins -= 360; }
    if (cast % 6 === 5) { // rotate among unlocked waters for species/quests
      const open = WATERS.filter(w => state.unlocked[w.id]); state.water = open[Math.floor(rand() * open.length)].id;
    }
    const fish = rollBite(state, rand);
    const fight = startFight(fish);
    while (!fight.done) {
      const target = 62 - fight.surge * 14;
      const reel = fight.tension < target - 4 ? 1 : fight.tension > target + 6 ? 0 : 0.45;
      stepFight(state, fight, reel, 1 / 30, rand);
    }
    if (fight.done === 'caught') landFish(state, fish);
    else if (fight.done === 'snap') state.stats.snapped++; else state.stats.slipped++;
    claimQuests(state);
    // unlock next water when chain discount makes it cheap
    const next = WATERS.find(w => !state.unlocked[w.id]);
    if (next && state.coins > unlockPrice(next, state.chain) + 300) { state.coins -= unlockPrice(next, state.chain); state.unlocked[next.id] = true; }
  }
  const win = state.legendsLanded.size >= 1 || state.stats.coinsEarned >= 16000 || state.questsDone.size >= 55;
  return { win, state };
}
