import { FISH, WATERS, LEGENDS, QUESTS, GEAR, BOATS, WEATHERS, SEASONS } from './data.js';
import { newState, rollBite, startFight, stepFight, landFish, claimQuests, questProgress, rareMul, unlockPrice, chainTier, mulberry } from './engine.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = newState(42);
try { const s = JSON.parse(localStorage.getItem('reelbound2') || 'null'); if (s && !shot) { state = Object.assign(newState(42), s); state.dex = new Set(s.dex); state.legendsLanded = new Set(s.legendsLanded); state.questsDone = new Set(s.questsDone); state.owned = new Set(s.owned); } } catch {}
if (shot) { // staged, lively first screens for screenshots — real state, real systems
  state.coins = 2840; state.chain = shot === 'legend' ? 96 : 64; state.hour = shot === 'legend' ? 21 : 17;
  state.unlocked = WATERS.map((w, i) => i < 13); state.water = shot === 'legend' ? 9 : 5;
  FISH.slice(0, 118).forEach(f => state.dex.add(f.id)); state.stats.caught = 142; state.stats.coinsEarned = 5210;
  state.stats.bandSeconds = 388; state.stats.rare = 21; state.stats.maxKg = 14.2; state.rod = 3; state.reel = 2; state.boat = 2;
  state.log = ['✦ Mythic Giltcrown Koi · 9.4kg · +612c (Chain ×2.4)', 'Epic Embermantle Pike · 6.1kg · +288c', 'Quest complete: Hold the band 90s · +240c', 'Velvet Lagoon chain discount −45%'];
}
let fight = null, phase = 'idle', biteT = 0, reeling = false, tab = shot === 'dex' ? 'atlas' : shot === 'legend' ? 'legends' : 'atlas';
const rand = mulberry(Date.now() % 100000);
const school = Array.from({ length: 26 }, (_, i) => ({ x: Math.random() * 880, y: 300 + Math.random() * 190, v: 0.4 + Math.random() * 1.1, hue: (i * 53) % 360, s: 8 + Math.random() * 20, ph: Math.random() * 6 }));

function save() { if (!shot) try { localStorage.setItem('reelbound2', JSON.stringify({ ...state, dex: [...state.dex], legendsLanded: [...state.legendsLanded], questsDone: [...state.questsDone], owned: [...state.owned] })); } catch {} }
function msg(t) { $('#msg').textContent = t; }
function log(t) { state.log.unshift(t); state.log = state.log.slice(0, 9); }

function renderHUD() {
  $('#hud').innerHTML = `<span>🪙 <b>${state.coins}</b></span><span>⛓ Chain <b>${Math.floor(state.chain)}</b> (rare ×${rareMul(state.chain)})</span>
  <span>🐟 Atlas <b>${state.dex.size}/324</b></span><span>👑 Legends <b>${state.legendsLanded.size}/36</b></span>
  <span>Day ${state.day} · ${String(state.hour).padStart(2, '0')}:00 · ${WEATHERS[state.weather].label} · ${SEASONS[state.season].label}</span>`;
  $('#waterCount').textContent = `(${state.unlocked.filter(Boolean).length} open)`;
  $('#dexCount').textContent = `${state.dex.size}/324 species`;
  $('#chainVal').textContent = Math.floor(state.chain);
  $('#chainFill').style.width = Math.min(100, state.chain / 150 * 100) + '%';
  const tier = chainTier(state.chain);
  $('#chainFx').textContent = `tier ${tier}: rare ×${rareMul(state.chain)}, unlocks −${[0, 10, 25, 45, 65][tier]}%`;
  const t = fight ? fight.tension : 55;
  $('#tensionVal').textContent = Math.round(t);
  $('#needle').style.left = `calc(${t / 115 * 100}% - 3px)`;
}
function renderWaters() {
  $('#waterList').innerHTML = WATERS.map(w => {
    const open = state.unlocked[w.id], price = unlockPrice(w, state.chain);
    const known = FISH.filter(f => f.water === w.id && state.dex.has(f.id)).length;
    const total = FISH.filter(f => f.water === w.id).length;
    const awake = LEGENDS.some(l => l.water === w.id && state.chain >= l.wakeChain && !state.legendsLanded.has(l.id));
    return `<div class="water ${state.water === w.id ? 'on' : ''} ${open ? '' : 'locked'}" data-w="${w.id}">
      <span>${awake ? '👑 ' : ''}${w.name}<br><small>${w.biome} · ${known}/${total} species</small></span>
      <span class="cost">${open ? '▶ fish' : price + 'c' + (price < w.unlockCost ? ' ⛓' : '')}</span></div>`;
  }).join('');
  document.querySelectorAll('.water').forEach(el => el.onclick = () => {
    const w = WATERS[+el.dataset.w];
    if (state.unlocked[w.id]) { state.water = w.id; msg(`${w.name} — ${w.blurb}`); }
    else { const p = unlockPrice(w, state.chain); if (state.coins >= p) { state.coins -= p; state.unlocked[w.id] = true; state.water = w.id; log(`Unlocked ${w.name} for ${p}c (Chain price)`); } else msg(`Need ${p}c for ${w.name} — charge the Chain in-band to cut the price.`); }
    renderAll();
  });
}
function renderSide() {
  $('#expedition').innerHTML = `Boat: <b>${BOATS[state.boat].name}</b> · Rod: ${GEAR[state.rod].name}<br>
    Caught <b>${state.stats.caught}</b> · rare+ ${state.stats.rare} · biggest ${state.stats.maxKg}kg<br>
    Band time ${Math.floor(state.stats.bandSeconds)}s · quests done ${state.questsDone.size}/96<br>
    <i>Win an expedition: land a legend, bank 16000c, or finish 55 quests.</i>`;
  const active = QUESTS.filter(q => !state.questsDone.has(q.id)).slice(0, 5);
  $('#questMini').innerHTML = active.map(q => { const p = Math.min(questProgress(state, q), q.target);
    return `<div class="q">${q.name} <b>${p}/${q.target}</b> · +${q.reward}c<div class="prog"><i style="width:${p / q.target * 100}%"></i></div></div>`; }).join('');
  $('#log').innerHTML = state.log.map(l => `<div>${l}</div>`).join('') || '<div>Cast to begin.</div>';
}
function renderPanel() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const p = $('#panel');
  if (tab === 'atlas') {
    const here = FISH.filter(f => f.water === state.water);
    p.innerHTML = `<div class="grid">${here.map(f => state.dex.has(f.id)
      ? `<div class="card"><b>${f.name}</b><br><span class="r-${f.rarity}">${f.rarity}</span> · ${f.kg}kg · ${f.value}c<br>bait ${f.bait} · hours ${f.hourFrom}–${(f.hourFrom + f.hourSpan) % 24}</div>`
      : `<div class="card unknown"><b>${f.name}</b><br><span class="r-${f.rarity}">${f.rarity}</span> · silhouette spotted<br>bait hint: ${f.bait} · hours ${f.hourFrom}–${(f.hourFrom + f.hourSpan) % 24}</div>`).join('')}</div>
      <p>Atlas ${state.dex.size}/324 across 24 waters — silhouettes show rarity, bait and hours, never a blank ??? wall.</p>`;
  } else if (tab === 'quests') {
    p.innerHTML = `<div class="grid">${QUESTS.slice(0, 48).map(q => `<div class="card ${state.questsDone.has(q.id) ? '' : 'unknown'}"><b>${state.questsDone.has(q.id) ? '✓ ' : ''}${q.name}</b><br>${Math.min(questProgress(state, q), q.target)}/${q.target} · +${q.reward}c</div>`).join('')}</div><p>96 quests total (48 shown) — band time, Chain, species, legends and unlocks all count.</p>`;
  } else if (tab === 'shop') {
    p.innerHTML = `<div class="grid">${GEAR.map(g => `<div class="card"><b>${g.name}</b> <small>${g.kind}</small><br>${g.desc}<br>${state.owned.has(g.id) ? '✓ owned' : `<button data-buy="${g.id}">${g.cost}c</button>`}</div>`).join('')}
      ${BOATS.map(b => `<div class="card"><b>⛵ ${b.name}</b><br>${b.desc}<br>${state.boat >= b.id ? '✓ in fleet' : `<button data-boat="${b.id}">${b.cost}c</button>`}</div>`).join('')}</div>`;
    p.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const g = GEAR.find(x => x.id === b.dataset.buy);
      if (state.coins >= g.cost) { state.coins -= g.cost; state.owned.add(g.id);
        if (g.kind === 'rod') state.rod = +g.id.slice(3); if (g.kind === 'reel') state.reel = +g.id.slice(4);
        if (g.kind === 'charm') state.charm = +g.id.slice(5); if (g.kind === 'bait') state.bait = g.bait; log(`Bought ${g.name}`); } renderAll(); });
    p.querySelectorAll('[data-boat]').forEach(b => b.onclick = () => { const bt = BOATS[+b.dataset.boat];
      if (state.coins >= bt.cost) { state.coins -= bt.cost; state.boat = bt.id; log(`Launched ${bt.name}`); } renderAll(); });
  } else {
    p.innerHTML = `<div class="grid">${LEGENDS.map(l => { const awake = state.chain >= l.wakeChain && !state.legendsLanded.has(l.id);
      return `<div class="card ${awake ? 'legend-awake' : ''}"><b>${state.legendsLanded.has(l.id) ? '✓ ' : awake ? '👑 AWAKE — ' : ''}${l.name}</b><br>${WATERS[l.water].name} · ${l.kg}kg · ${l.value}c · 3 phases<br>wakes at Chain ${l.wakeChain} (now ${Math.floor(state.chain)}) · bait ${l.bait}</div>`; }).join('')}</div>
      <p>36 legends sleep across the atlas. In-band time is the alarm clock.</p>`;
  }
}
function renderAll() { renderHUD(); renderWaters(); renderSide(); renderPanel(); save(); }

// --- scene ---
const cv = $('#scene'), ctx = cv.getContext('2d');
function drawFish(x, y, s, hue, flip, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -1 : 1, 1); ctx.globalAlpha = alpha;
  ctx.fillStyle = `hsl(${hue} 65% 58%)`;
  ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.42, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(-s * 1.7, -s * 0.55); ctx.lineTo(-s * 1.7, s * 0.55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#10201c'; ctx.beginPath(); ctx.arc(s * 0.55, -s * 0.12, Math.max(1.6, s * 0.1), 0, 7); ctx.fill();
  ctx.restore();
}
let frame = 0;
function draw() {
  frame++; const w = WATERS[state.water];
  const sky = ctx.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, w.sky); sky.addColorStop(1, '#e8e2d0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 880, 300);
  ctx.fillStyle = state.hour >= 19 || state.hour < 6 ? '#f2e8c8' : '#ffe89a';
  ctx.beginPath(); ctx.arc(770, 70, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c544a'; for (let i = 0; i < 7; i++) { const x = i * 140 + 20; ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x + 60, 300 - 60 - (i % 3) * 34); ctx.lineTo(x + 130, 300); ctx.fill(); }
  const sea = ctx.createLinearGradient(0, 290, 0, 520); sea.addColorStop(0, w.deep); sea.addColorStop(1, '#0a1f2a');
  ctx.fillStyle = sea; ctx.fillRect(0, 290, 880, 230);
  ctx.strokeStyle = '#ffffff55'; for (let i = 0; i < 12; i++) { const y = 302 + i * 17, off = Math.sin(frame / 28 + i) * 14;
    ctx.beginPath(); ctx.moveTo(off, y); ctx.bezierCurveTo(220 + off, y - 6, 440 - off, y + 6, 880, y); ctx.stroke(); }
  school.forEach(f => { f.x += f.v * (f.s > 18 ? 0.6 : 1); if (f.x > 920) f.x = -40;
    drawFish(f.x, f.y + Math.sin(frame / 16 + f.ph) * 7, f.s, f.hue, false, 0.85); });
  // boat + angler
  ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.moveTo(120, 292); ctx.lineTo(300, 292); ctx.lineTo(268, 322); ctx.lineTo(152, 322); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a44f'; ctx.fillRect(196, 240, 8, 54);
  ctx.fillStyle = '#e8c8a8'; ctx.beginPath(); ctx.arc(200, 232, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#b84a3a'; ctx.fillRect(188, 244, 24, 30);
  const bobX = 560 + Math.sin(frame / 20) * 8, bobY = 308 + Math.sin(frame / 13) * 5 + (phase === 'bite' ? 10 : 0);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(212, 252); ctx.quadraticCurveTo(420, 210, bobX, bobY); ctx.stroke();
  ctx.fillStyle = '#e84a3a'; ctx.beginPath(); ctx.arc(bobX, bobY, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bobX, bobY - 4, 5, 0, 7); ctx.fill();
  if (fight) { const f = fight.fish, fx = 560 + Math.sin(frame / 9) * 90, fy = 400 + Math.cos(frame / 11) * 46;
    drawFish(fx, fy, f.legend ? 64 : 26 + f.tier * 7, f.hue, Math.sin(frame / 9) > 0);
    ctx.strokeStyle = fight.tension > 85 ? '#ff6a5a' : fight.tension < 35 ? '#6ab8e8' : '#7fe8a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bobX, bobY); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = '#10201ccc'; ctx.fillRect(18, 18, 430, 64);
    ctx.fillStyle = '#f2d98c'; ctx.font = 'bold 21px Georgia';
    ctx.fillText(`${f.legend ? '👑 LEGEND · phase ' + fight.phase + '/3 · ' : ''}${f.name}`, 30, 46);
    ctx.fillStyle = '#e8e2d0'; ctx.font = '15px Georgia';
    ctx.fillText(`${f.rarity} · ${f.kg}kg · stamina ${Math.max(0, Math.round(fight.stamina))} · tension ${Math.round(fight.tension)} ${fight.tension >= 35 && fight.tension <= 85 ? 'IN BAND ⛓+' : fight.tension > 85 ? 'FRAYING!' : 'LOOSENING!'}`, 30, 70);
  } else {
    ctx.fillStyle = '#10201ccc'; ctx.fillRect(18, 18, 470, 64);
    ctx.fillStyle = '#f2d98c'; ctx.font = 'bold 22px Georgia'; ctx.fillText(w.name, 30, 46);
    ctx.fillStyle = '#e8e2d0'; ctx.font = '15px Georgia';
    const awake = LEGENDS.filter(l => l.water === w.id && state.chain >= l.wakeChain && !state.legendsLanded.has(l.id));
    ctx.fillText(awake.length ? `👑 ${awake[0].name} is AWAKE here — cast now!` : `${FISH.filter(f => f.water === w.id).length} species · Chain ${Math.floor(state.chain)} → rare ×${rareMul(state.chain)} · ${WEATHERS[state.weather].label}`, 30, 70);
  }
  requestAnimationFrame(draw);
}

// --- play loop ---
function cast() {
  if (phase !== 'idle') return;
  phase = 'waiting'; biteT = 0.7 + rand() * 1.8 / WEATHERS[state.weather].bite; state.stats.casts++;
  msg('Cast out… watch the bobber. Press Space the instant it dips for a perfect hook.');
}
function hook() {
  const fish = rollBite(state, rand); fight = startFight(fish); phase = 'fight';
  msg(fish.legend ? `👑 ${fish.name} takes the bait! Three phases — live in the band.` : `${fish.name} (${fish.rarity}) on! Hold/release to stay 35–85; in-band time charges the Chain.`);
}
setInterval(() => { if (shot) return; // staged screenshots hold their pose
  if (phase === 'waiting') { biteT -= 1 / 30; if (biteT <= 0) { phase = 'bite'; biteT = 0.85; msg('💥 BITE! Space now!'); } }
  else if (phase === 'bite') { biteT -= 1 / 30; if (biteT <= 0) hook(); }
  else if (phase === 'fight' && fight) {
    stepFight(state, fight, reeling ? 1 : 0, 1 / 30, rand); renderHUD();
    if (fight.done) {
      const f = fight.fish;
      if (fight.done === 'caught') { const v = landFish(state, f); log(`${f.legend ? '👑 LEGEND ' : ''}${f.name} · ${f.kg}kg · +${v}c`);
        msg(`Landed ${f.name} (+${v}c). Chain ${Math.floor(state.chain)} — next cast rare ×${rareMul(state.chain)}.`); }
      else { state.stats[fight.done === 'snap' ? 'snapped' : 'slipped']++;
        msg(fight.done === 'snap' ? 'Line snapped — too long above 85. Chain decayed.' : 'Hook slipped — too long below 35. Chain decayed.'); log(`${f.name} ${fight.done === 'snap' ? 'snapped off' : 'slipped away'}`); }
      fight = null; phase = 'idle'; const paid = claimQuests(state); if (paid) log(`Quests paid +${paid}c`); renderAll();
    }
  }
}, 1000 / 30);

$('#castBtn').onclick = () => phase === 'idle' ? cast() : phase === 'bite' ? (state.stats.perfect++, hook()) : null;
const reelBtn = $('#reelBtn');
reelBtn.onpointerdown = e => { e.preventDefault(); reeling = true; };
addEventListener('pointerup', () => reeling = false);
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (phase === 'idle') cast(); else if (phase === 'bite') { state.stats.perfect++; hook(); } else reeling = true; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const d = e.key === 'ArrowRight' ? 1 : -1;
    for (let i = 1; i <= 24; i++) { const id = (state.water + d * i + 24) % 24; if (state.unlocked[id]) { state.water = id; break; } } renderAll(); }
  const tabs = ['atlas', 'quests', 'shop', 'legends']; if (tabs[+e.key - 1]) { tab = tabs[+e.key - 1]; renderPanel(); }
});
addEventListener('keyup', e => { if (e.code === 'Space') reeling = false; });
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; renderPanel(); });
const baitSel = $('#baitSel');
baitSel.innerHTML = GEAR.filter(g => g.kind === 'bait').map(g => `<option value="${g.bait}" ${state.owned.has(g.id) ? '' : 'disabled'}>${g.name}${state.owned.has(g.id) ? '' : ' (shop)'}</option>`).join('');
baitSel.value = state.bait; baitSel.onchange = () => state.bait = baitSel.value;

if (shot === 'fight' || shot === 'legend') { const f = shot === 'legend' ? { ...LEGENDS[9], legend: true, rarity: 'legend' } : FISH.find(x => x.water === 5 && x.tier === 4);
  fight = startFight(f); fight.tension = 68; fight.stamina *= 0.55; phase = 'fight'; }
renderAll(); draw();
