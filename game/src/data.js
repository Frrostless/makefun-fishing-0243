// REELBOUND data tables — deterministic, data-driven generation.
// 324 fish / 24 waters / 36 legends / 96 quests / 48 gear+baits,
// plus boats, weather, seasons, achievements. Every row is playable:
// fish carry rarity, hour window, preferred bait, weight, value, fight profile.

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

export const RARITIES = [
  { id: 'common', label: 'Common', weight: 100, valueMul: 1, color: '#9db8a4' },
  { id: 'uncommon', label: 'Uncommon', weight: 46, valueMul: 2.2, color: '#5fb8a6' },
  { id: 'rare', label: 'Rare', weight: 20, valueMul: 5, color: '#4f9fd8' },
  { id: 'epic', label: 'Epic', weight: 8, valueMul: 12, color: '#a678e8' },
  { id: 'mythic', label: 'Mythic', weight: 2.6, valueMul: 30, color: '#e8b64f' },
];

const WATER_DEFS = [
  ['Minnowbrook', 'stream', '#7fc7a8', '#2e6f5e'], ['Reedmere', 'marsh', '#8fbf7a', '#3c6b3a'],
  ['Copperpond', 'pond', '#d8a86a', '#7a5230'], ['Gullhaven Bay', 'bay', '#6ab8d8', '#2a5f7a'],
  ['Lantern Docks', 'harbor', '#e8c87a', '#6b5a2e'], ['Velvet Lagoon', 'lagoon', '#5fd8c8', '#1e6f6a'],
  ['Ashfall Lake', 'lake', '#b8a89a', '#5a4a3e'], ['Moonmilk Falls', 'falls', '#c8d8f0', '#4a5f8a'],
  ['Kelp Cathedral', 'reef', '#4fae7a', '#1e5a3e'], ['Ember Shoals', 'shoal', '#e88a5a', '#7a3a22'],
  ['Glasswater Deep', 'deep', '#5a8ae8', '#223a6b'], ['Thistledown Fen', 'fen', '#a8c87a', '#4a6b2e'],
  ['Saltmirror Flats', 'flats', '#e8e0c8', '#8a7a52'], ['Obsidian Trench', 'trench', '#6a6ae8', '#2a2a5a'],
  ['Peachblossom River', 'river', '#f0b8c8', '#8a4a5f'], ['Stormglass Cove', 'cove', '#7a9ab8', '#33475e'],
  ['Aurora Icehole', 'ice', '#a8e8e0', '#3e6b7a'], ['Cinnabar Springs', 'spring', '#e87a6a', '#7a2e22'],
  ['Mangrove Maze', 'mangrove', '#6aae6a', '#2e5a2e'], ['Starfall Basin', 'basin', '#8a7ae8', '#3a2e6b'],
  ['Honeycomb Reef', 'reef', '#e8c85a', '#7a5f1e'], ['Whispering Estuary', 'estuary', '#7ab8a8', '#33544a'],
  ['Dragonspine Tarn', 'tarn', '#9a8ae8', '#453a7a'], ['The Sunken Atlas', 'abyss', '#4fd8b8', '#123a33'],
];

export const WATERS = WATER_DEFS.map(([name, biome, sky, deep], i) => ({
  id: i, name, biome, sky, deep,
  unlockCost: i < 8 ? 0 : Math.round(120 * Math.pow(1.55, i - 8)),
  depth: 2 + i * 3, temp: 24 - Math.floor(i * 0.7),
  blurb: `${name}: ${biome} water, ${2 + i * 3}m deep. Chain charge cuts its unlock price.`,
}));

const PRE = ['Amber', 'Brine', 'Copper', 'Dapple', 'Ember', 'Frost', 'Gilt', 'Hollow', 'Ink', 'Jade', 'Kelp', 'Lantern', 'Mist', 'Night', 'Opal', 'Pearl', 'Quartz', 'Reed', 'Sable', 'Tide', 'Umber', 'Velvet', 'Willow', 'Zephyr', 'Coral', 'Drift', 'Echo', 'Flint', 'Garnet', 'Harbor'];
const CORE = ['fin', 'tail', 'scale', 'gill', 'whisker', 'spine', 'mantle', 'crest', 'belly', 'eye', 'horn', 'wing', 'shell', 'ribbon', 'crown'];
const KIND = ['Trout', 'Perch', 'Bream', 'Darter', 'Minnow', 'Pike', 'Carp', 'Eel', 'Ray', 'Koi', 'Bass', 'Loach', 'Sprat', 'Grouper', 'Chub', 'Goby', 'Mullet', 'Wrasse'];
const BAIT_IDS = ['worm', 'grub', 'shrimp', 'minnow-lure', 'spinner', 'fly', 'crab', 'squid', 'glow-jig', 'bread', 'leech', 'cricket', 'pearl-lure', 'ember-lure', 'moon-lure', 'atlas-lure'];

export const FISH = [];
{
  const r = rng(20261214); const used = new Set();
  WATERS.forEach((w, wi) => {
    const n = wi < 12 ? 14 : 13; // 12*14 + 12*13 = 324
    for (let k = 0; k < n; k++) {
      let name; do { name = `${pick(r, PRE)}${pick(r, CORE)} ${pick(r, KIND)}`; } while (used.has(name));
      used.add(name);
      const tier = k < 5 ? 0 : k < 8 ? 1 : k < 10 ? 2 : k < 12 ? 3 : 4;
      const kg = +(0.1 + Math.pow(r(), 1.6) * (2 + tier * 9 + wi * 0.8)).toFixed(2);
      FISH.push({
        id: FISH.length, name, water: wi, rarity: RARITIES[tier].id, tier,
        hourFrom: Math.floor(r() * 24), hourSpan: 4 + Math.floor(r() * 9),
        bait: pick(r, BAIT_IDS), kg,
        value: Math.round((3 + kg * 3.2) * RARITIES[tier].valueMul * (1 + wi * 0.06)),
        fight: +(0.35 + tier * 0.22 + r() * 0.35 + wi * 0.012).toFixed(2), // surge strength
        stamina: Math.round(30 + tier * 26 + kg * 4 + r() * 20),
        hue: Math.floor(r() * 360),
      });
    }
  });
}

const LEGEND_NAMES = ['Old Atlasback', 'The Gilded Leviathan', 'Mother of Reeds', 'Copperjaw', 'The Lantern King', 'Velvet Maw', 'Ashen Patriarch', 'Moonmilk Serpent', 'Kelp Bishop', 'Ember Sovereign', 'Glasswater Oracle', 'Thistledown Hag', 'Saltmirror Warden', 'Obsidian Choir', 'Peachblossom Bride', 'Stormglass Admiral', 'Aurora Reindeer-Fish', 'Cinnabar Phoenix Carp', 'Mangrove Labyrinthine', 'Starfall Cartographer', 'Honeycomb Empress', 'Whispering Ferryman', 'Dragonspine Elder', 'The Sunken Librarian', 'Nine-Tailed Koi', 'The Brass Krakenling', 'Sister of Tides', 'The Drowned Bell', 'King of Slack Water', 'The Ivory Angler', 'Grandmother Pike', 'The Clockwork Sturgeon', 'Empress of Slacktide', 'The Last Cartographer', 'Brother of Deep Places', 'The Atlas Itself'];
export const LEGENDS = LEGEND_NAMES.map((name, i) => ({
  id: i, name, water: i % 24, tier: 5,
  kg: +(18 + i * 3.7).toFixed(1), value: 700 + i * 180,
  fight: +(1.15 + (i % 6) * 0.14).toFixed(2), stamina: 190 + i * 14,
  phases: 3, wakeChain: 40 + (i % 5) * 15, // Atlas Chain needed to wake
  hourFrom: (i * 5) % 24, bait: BAIT_IDS[i % 16], hue: (i * 47) % 360,
  lore: `${name} sleeps in ${WATERS[i % 24].name}. Hold tension in-band to charge the Atlas Chain past ${40 + (i % 5) * 15} and it wakes — three phases, no mercy for a slack or screaming line.`,
}));

const QUEST_TEMPLATES = [
  ['Land {n} fish', 'catch', 6], ['Land {n} fish in one water', 'catchWater', 5],
  ['Catch {n} rare-or-better fish', 'rare', 3], ['Hold the band for {n} total seconds', 'bandSeconds', 45],
  ['Charge the Atlas Chain to {n}', 'chain', 60], ['Earn {n} coins from catches', 'coins', 400],
  ['Discover {n} new species', 'species', 8], ['Land a fish over {n} kg', 'bigKg', 6],
  ['Wake {n} legend(s)', 'wake', 1], ['Land {n} legend(s)', 'legend', 1],
  ['Unlock {n} waters', 'waters', 2], ['Perfect-hook {n} bites', 'perfect', 4],
];
export const QUESTS = [];
{
  const r = rng(777);
  for (let i = 0; i < 96; i++) {
    const [tpl, kind, base] = QUEST_TEMPLATES[i % 12];
    const scale = 1 + Math.floor(i / 12);
    const n = Math.round(base * scale * (0.9 + r() * 0.4));
    QUESTS.push({ id: i, name: tpl.replace('{n}', n), kind, target: n, reward: 60 + i * 9, water: i % 24 });
  }
}

const ROD_NAMES = ['Bamboo Starter', 'Reedwhip', 'Copperline', 'Glassfiber Pro', 'Tidecaller', 'Stormglass Rod', 'Kelpwood Longrod', 'Emberflex', 'Moonmilk Wand', 'Dragonspine Rod', 'Atlas Rod', 'The Sunken Sceptre'];
const REEL_NAMES = ['Tin Spool', 'Brass Clicker', 'Smoothdrag', 'Tidebrake', 'Stormdrag X', 'Velvet Spool', 'Clockwork Reel', 'Aurora Reel', 'Leviathan Winch', 'Atlas Winch'];
const CHARM_NAMES = ['Lucky Hook', 'Reed Knot', 'Pearl Bead', 'Tide Bell', 'Ember Charm', 'Moonstone', 'Kelp Ribbon', 'Star Chart', 'Ferryman Coin', 'Atlas Seal'];
const BAIT_NAMES = { worm: 'Garden Worm', grub: 'Fat Grub', shrimp: 'Brine Shrimp', 'minnow-lure': 'Minnow Lure', spinner: 'Copper Spinner', fly: 'Dawn Fly', crab: 'Pebble Crab', squid: 'Ink Squid', 'glow-jig': 'Glow Jig', bread: 'Honey Bread', leech: 'River Leech', cricket: 'Field Cricket', 'pearl-lure': 'Pearl Lure', 'ember-lure': 'Ember Lure', 'moon-lure': 'Moon Lure', 'atlas-lure': 'Atlas Lure' };
export const GEAR = [
  ...ROD_NAMES.map((name, i) => ({ id: 'rod' + i, kind: 'rod', name, cost: i * i * 90, power: 1 + i * 0.09, desc: `+${i * 9}% reel power, wider sweet spot.` })),
  ...REEL_NAMES.map((name, i) => ({ id: 'reel' + i, kind: 'reel', name, cost: i * i * 80, drag: 1 + i * 0.08, desc: `Drag control +${i * 8}%: tension moves slower.` })),
  ...CHARM_NAMES.map((name, i) => ({ id: 'charm' + i, kind: 'charm', name, cost: i * i * 70, luck: i * 0.04, desc: `Rare weight +${i * 4}%, Chain charges faster.` })),
  ...BAIT_IDS.map((id, i) => ({ id: 'bait-' + id, kind: 'bait', bait: id, name: BAIT_NAMES[id], cost: i * 45, desc: `Preferred by ${FISH.filter(f => f.bait === id).length} species.` })),
]; // 12 + 10 + 10 + 16 = 48

export const BOATS = ['Rowboat', 'Reed Skiff', 'Copper Dinghy', 'Lantern Sloop', 'Kelp Cutter', 'Stormglass Yacht', 'Aurora Icebreaker', 'Atlas Galleon']
  .map((name, i) => ({ id: i, name, cost: i * i * 400, range: i + 1, desc: `Reach waters up to tier ${i + 1}; +${i * 5}% catch value.` }));
export const WEATHERS = [
  { id: 'calm', label: 'Calm', bite: 1, rare: 1 }, { id: 'breeze', label: 'Breeze', bite: 1.15, rare: 1 },
  { id: 'rain', label: 'Rain', bite: 1.3, rare: 1.1 }, { id: 'storm', label: 'Storm', bite: 0.8, rare: 1.6 },
  { id: 'fog', label: 'Fog', bite: 0.95, rare: 1.35 }, { id: 'goldenhour', label: 'Golden Hour', bite: 1.2, rare: 1.45 },
  { id: 'moonlit', label: 'Moonlit', bite: 1.05, rare: 1.5 }, { id: 'aurora', label: 'Aurora', bite: 1.1, rare: 1.9 },
];
export const SEASONS = [
  { id: 'spring', label: 'Spring Run', rare: 1.1 }, { id: 'summer', label: 'High Summer', rare: 1 },
  { id: 'autumn', label: 'Autumn Feed', rare: 1.25 }, { id: 'winter', label: 'Deep Winter', rare: 0.9 },
];
export const ACHIEVEMENTS = Array.from({ length: 36 }, (_, i) => ({
  id: i, name: ['First Cast', 'Band Keeper', 'Chain Spark', 'Species Scout', 'Rare Hunter', 'Legend Waker'][i % 6] + ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][Math.floor(i / 6)],
  target: [1, 30, 50, 10, 5, 1][i % 6] * (1 + Math.floor(i / 6) * 2),
}));
