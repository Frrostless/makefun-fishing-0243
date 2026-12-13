// Hand-in program: copies game/ + screenshots/ to the output dir and writes dossier.json.
// Locally: MAKEFUN_OUTPUT_DIR=/tmp/fishout node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
const shots = readdirSync(join(out, 'screenshots')).filter(f => /\.(png|jpe?g)$/i.test(f)).sort();
if (shots.length < 3 || shots.length > 4) { console.error(`main.ts: ${shots.length} screenshots, brief wants 3 or 4`); process.exit(1); }
for (const s of shots) if (statSync(join(out, 'screenshots', s)).size > 262144) { console.error(`main.ts: ${s} over 256 KiB`); process.exit(1); }
const dossier = {
  title: 'REELBOUND — hold tension 35–85 to land fish and charge the Atlas Chain: in-band time upgrades rarity, unlocks waters and wakes legends; 324 fish, 24 waters, 36 legends, 96 quests, 48 gear',
  counts: { fish: 324, waters: 24, legends: 36, quests: 96, gear: 48, boats: 8, weathers: 8, seasons: 4, achievements: 36 },
  screenshots: shots, cover: shots[0], entry: 'game/index.html',
};
writeFileSync(join(out, 'dossier.json'), JSON.stringify(dossier, null, 2));
console.log(`REELBOUND: dossier.json written to ${out} (cover ${shots[0]})`);
