// Pulse Runner — screens and helpers of the meta layer: campaign map, shop, missions, controls, save file, shared links, gamepad, own music.
// Loaded after meta.js and BEFORE game.js: nothing here may touch game.js globals while loading, only inside functions.
// The actions of these screens are exported as SCREEN_ACTIONS; game.js merges them into ACTIONS.
'use strict';

let userAudio = null, userSrc = null;         // the player's own music file (memory only, never persisted or uploaded)
let padJ = false, padPrev = [];               // gamepad: jump held, previous button states
let rebinding = null, pendingImport = null, sharedLevel = null, pendingCh = null;
const portraitTouch = matchMedia('(orientation: portrait) and (pointer: coarse)');

// ---------- small helpers ----------
const KEY_NAMES = { ' ': 'Space', escape: 'Esc', arrowup: 'Up', arrowdown: 'Down', arrowleft: 'Left', arrowright: 'Right' };
const keyName = k => KEY_NAMES[k] || (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));
const medalTag = m => m ? `<span class="medal m${m}" role="img" aria-label="${MEDAL_NAMES[m]} medal">${'BSG'[m - 1]}</span>` : '';
function setTheme(name) { TH = THEMES[name] || THEMES.neon; document.body.dataset.theme = THEMES[name] ? name : 'neon'; }

// Which song plays in a level: the player's pick (saved per level), else the level's own. -1 = the loaded music file.
function songIdx(L) {
  const p = save.songPick[L.id];
  if (p === -1) return userAudio ? -1 : (L.song || 0);
  return Number.isInteger(p) && p >= 0 && p < SONGS.length ? p : (L.song || 0);
}
const songOf = L => SONGS[songIdx(L) < 0 ? (L.song || 0) : songIdx(L)];      // the generated song, whose tempo also drives the beat pulse
const useUser = L => songIdx(L) === -1;
// Beat blocks (A, b) always follow the tempo of the level's own song (sim.js BPMS), so another song only changes what you hear.
const songSelect = L => `<select data-song="${esc(L.id)}" aria-label="Music for ${esc(L.name)}">${SONGS.map((s, i) =>
  `<option value="${i}" ${songIdx(L) === i ? 'selected' : ''}>${s.name}${i === (L.song || 0) ? ' (default)' : ''}</option>`).join('')}${userAudio ?
  `<option value="-1" ${songIdx(L) === -1 ? 'selected' : ''}>Your file: ${esc(userAudio.name)}</option>` : ''}</select>${L.cols.some(c => /[Ab]/.test(c)) ?
  ' <small>(beat blocks keep the default song\'s tempo)</small>' : ''}`;
document.addEventListener('change', e => {
  const id = e.target.dataset && e.target.dataset.song; if (!id) return;
  const L = levelById(id), v = +e.target.value; if (!L || !Number.isInteger(v)) return;
  if (v === (L.song || 0)) delete save.songPick[id]; else save.songPick[id] = v;
  persist();
});

// A cube picture with frame and face as an image, for menus. Only cached once the cube image has loaded.
const iconCache = {};
function iconURL(n, frame, face) {
  const base = n === 'crown' ? CHARS[0] : n, key = n + '|' + frame + '|' + face;
  if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 72;
  const x = c.getContext('2d'); x.translate(36, 40); x.fillStyle = '#0b0620'; x.strokeStyle = '#22e6ff'; x.lineWidth = 2;
  paintCube(x, 48, n, frame, face);
  const url = c.toDataURL(); if (ready(base)) iconCache[key] = url;
  return url;
}

// ---------- currencies, XP, weekly missions ----------
const addShards = n => { save.shards += n; };
function addXP(n) {
  const a = lvOf(save.xp).lv; save.xp += n; const b = lvOf(save.xp).lv;
  if (b > a) { const g = (b - a) * 10; addShards(g); toast('Player level ' + b + '! +' + g + ' shards'); SFX.unlock(); }
}
let wkAt = 0, wkVal = '';
function weekOf() {
  const now = Date.now(); if (now - wkAt > 30000) { wkAt = now; wkVal = isoWeek(); }
  if (save.mis.wk !== wkVal) save.mis = { wk: wkVal, p: {}, done: [] };      // a new week: the three missions change and progress restarts
  return wkVal;
}
function track(key, n = 1) { weekOf(); save.mis.p[key] = (save.mis.p[key] || 0) + n; }
function checkMissions() {
  for (const m of weekMissions(weekOf())) {
    if (save.mis.done.includes(m.id) || (save.mis.p[m.key] || 0) < m.goal) continue;
    save.mis.done.push(m.id); save.misTotal++; addShards(20); addXP(40);
    toast('Mission complete: ' + m.text + ' (+20 shards)'); SFX.unlock();
  }
}

// ---------- own music file (through the music volume bus) ----------
function stopUser() { if (userSrc) { try { userSrc.stop(); } catch (e) { /* already stopped */ } userSrc = null; } }
function startUser(offset) {
  stopUser(); if (!AC || !userAudio) return;
  const s = AC.createBufferSource(); s.buffer = userAudio.buf; s.loop = true; s.connect(busM);
  s.start(0, offset % userAudio.buf.duration); userSrc = s;
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'musicFile') return;
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 40e6) return toast('That file is too big (40 MB at most)');
  audioInit(); if (!AC) return toast('Audio is not available here');
  try { userAudio = { name: f.name.slice(0, 40), buf: await AC.decodeAudioData(await f.arrayBuffer()) }; toast('Loaded ' + userAudio.name + '. Pick it in the music list of a level.'); showSettings(); }
  catch (err) { toast('That file could not be read as audio'); }
});

// ---------- gamepad: jump, pause, restart, checkpoint; D-pad and A in menus ----------
function padPoll() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [], p = pads.find(x => x && x.connected);
  if (!p) { padJ = false; padPrev = []; return; }
  const dn = i => !!(p.buttons[i] && p.buttons[i].pressed), edge = i => dn(i) && !padPrev[i];
  padJ = screen === 'play' && [0, 1, 5, 7, 12].some(dn);
  if (screen === 'play') {
    if (edge(9)) pause(G.state === 'run');
    if (edge(3) && G.state !== 'won') ACTIONS.retry();
    if (edge(2)) addCheckpoint();
  }
  if (screen !== 'play' || G.state !== 'run') {
    const a = document.activeElement;
    if (edge(0) && a && a.matches && a.matches('#ui button')) a.click();
    const d = edge(13) || edge(15) ? 1 : edge(12) || edge(14) ? -1 : 0, bs = [...$ui.querySelectorAll('button:not(:disabled)')];
    if (d && bs.length) bs[(bs.indexOf(a) + d + bs.length) % bs.length].focus();
  }
  padPrev = p.buttons.map(b => b.pressed);
}

// ---------- one life run ----------
function oneText(best, n) { return best >= n * 100 ? 'all ' + n + ' levels' : 'level ' + (Math.floor(best / 100) + 1) + ', ' + (best % 100) + '%'; }
function oneOver() {
  const r = G.opts.run, pts = r.i * 100 + pct(), fresh = pts > save.oneBest;
  if (fresh) save.oneBest = pts;
  persist(); G.state = 'over';
  ui(`<h1>RUN OVER</h1><p>You crashed in ${esc(G.L.name)} at ${pct()}% (level ${r.i + 1} of ${r.ids.length}).</p>
    <p>Best run: ${oneText(save.oneBest, r.ids.length)}${fresh ? ' (new!)' : ''}</p>
    <div class="row"><button data-a="retry" autofocus>NEW RUN</button><button class="alt" data-a="exit">MENU</button></div>`);
}

// ---------- endless and daily ----------
const endlessDist = () => { const r = G.opts.run; return Math.floor((r.dist + G.S.x) / T); };      // in tiles
// the next stretch is built a moment after the current one starts, so the swap at its end does not stall a frame
function endlessQueue() { const r = G.opts.run; setTimeout(() => { if (G && G.opts.run === r && !r.next) r.next = endlessLevel(r.seed + r.n + 1, 8, Math.min(5, 2 + r.n)); }, 60); }
// End of a stretch: carry on in the next one (both are flat at the seam, so the jump back to x = 0 does not show).
function endlessNext() {
  const r = G.opts.run; r.dist += G.L.endX; r.n++;
  const L = r.next || endlessLevel(r.seed + r.n, 8, Math.min(5, 1 + r.n)); r.next = null;
  G.L = compile(L); G.S = newState(L); G.lastN = -1; G.trail = [[], []]; G.cps = [];
  if (counts()) save.endBest = Math.max(save.endBest, Math.floor(r.dist / T));
  toast('Stretch ' + (r.n + 1) + ': harder'); endlessQueue();
}
function endlessOver() {
  const d = endlessDist(), fresh = d > (G.opts.run.best0 || 0);      // best0: the best before this run (endlessNext raises save.endBest as you go)
  save.endBest = Math.max(save.endBest, d);
  persist(); G.state = 'over';
  ui(`<h1>RUN OVER</h1><p>Distance ${d} &middot; stretch ${G.opts.run.n + 1}</p><p>Best: ${save.endBest}${fresh ? ' (new!)' : ''}</p>
    <div class="row"><button data-a="retry" autofocus>NEW RUN</button><button class="alt" data-a="exit">PLAY MENU</button></div>`);
}
const dayStr = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let dailyCache = null;
const dailyOf = date => (dailyCache && dailyCache.id === 'd' + date) ? dailyCache : (dailyCache = dailyLevel(date));
const streakNow = () => [dayStr(), dayStr(-1)].includes(save.daily.last) ? save.daily.streak : 0;      // a missed day breaks it
// One record per date: best percent and most coins. Finishing it on a new day extends the streak.
function dailyRec(p, coins) {
  const D = save.daily, d = G.opts.date, r = D.days[d] || (D.days[d] = { b: 0, c: 0 });
  r.b = Math.max(r.b, p); r.c = Math.max(r.c, coins);
  if (p >= 100 && D.last !== d) { const pv = new Date(d + 'T12:00:00'); pv.setDate(pv.getDate() - 1); const prev = pv.getFullYear() + '-' + String(pv.getMonth() + 1).padStart(2, '0') + '-' + String(pv.getDate()).padStart(2, '0'); D.streak = D.last === prev ? D.streak + 1 : 1; D.last = d; D.top = Math.max(D.top, D.streak); }
  const ks = Object.keys(D.days).sort(); while (ks.length > 60) delete D.days[ks.shift()];
  return ` &middot; best today ${r.b}%, ${r.c} / 3 coins &middot; streak ${streakNow()} ${streakNow() === 1 ? 'day' : 'days'}`;
}

// ---------- screens ----------
function showPlayHub() {
  screen = 'menu'; G = null; hud('');
  const today = save.daily.days[dayStr()];
  ui(`<h2>PLAY</h2><div class="row"><div class="col"><button data-a="camp" autofocus>THE SIGNAL<small class="blk">campaign &middot; ${campNodes().filter(n => lvDone(n.levelId)).length} / ${campNodes().length} done</small></button>
    <button data-a="levels">FREE PLAY<small class="blk">every level, practice, time trial, modifiers, hard mode</small></button>
    <button data-a="oneInfo">ONE LIFE RUN<small class="blk">campaign levels back to back</small></button>
    <button data-a="worldTrials">WORLD TRIALS<small class="blk">a whole world against the clock</small></button>
    <button data-a="weekly">WEEKLY RULE<small class="blk">a level with a special rule, new every week</small></button>
    <button data-a="seed">SEED LEVEL<small class="blk">a random level from any word</small></button>
    <button data-a="race">GHOST RACE<small class="blk">race several friends' ghosts at once</small></button>
    <button data-a="musicLevel">MUSIC LEVEL<small class="blk">build a level from your own song</small></button></div>
    <div class="col"><button data-a="daily">DAILY CHALLENGE<small class="blk">${today ? 'today: best ' + today.b + '%' : 'a new level every day'} &middot; streak ${streakNow()}</small></button>
    <button data-a="endless">ENDLESS<small class="blk">best distance ${save.endBest}</small></button>
    <button data-a="duo">TWO PLAYERS<small class="blk">split screen on one keyboard</small></button></div></div>
    <button class="alt" data-a="menu">BACK</button>`);
}
function showDaily() {
  screen = 'menu'; G = null; hud('');
  const d = dayStr(), r = save.daily.days[d], D = save.daily;
  ui(`<h2>DAILY CHALLENGE</h2><p>${d} &middot; the same level for everyone today, about 45 seconds, 3 coins.</p>
    <p>Today: ${r ? 'best ' + r.b + '%, ' + r.c + ' / 3 coins' : 'not played yet'} &middot; Streak ${streakNow()} ${streakNow() === 1 ? 'day' : 'days'} (finish it every day) &middot; Longest ${D.top}</p>
    <div class="row"><button data-a="dailyPlay" autofocus>PLAY</button><button class="alt" data-a="playHub">BACK</button></div>`);
}
function showEndless() {
  screen = 'menu'; G = null; hud('');
  ui(`<h2>ENDLESS</h2><p>A level that never ends: new stretches are built as you run, each one harder than the last. One crash ends the run.</p>
    <p>Best distance: ${save.endBest}</p>
    <div class="row"><button data-a="endlessStart" autofocus>START</button><button class="alt" data-a="playHub">BACK</button></div>`);
}
function showDuo() {
  screen = 'menu'; G = null; hud('');
  ui(`<h2>TWO PLAYERS</h2><p>Split screen on one keyboard. Top player: <b>W</b> or <b>Space</b>. Bottom player: <b>Up arrow</b>. On a touch screen, tap your half.</p>
    <p><small>A crash puts you back at your last checkpoint. First to the finish wins; END MATCH in the pause menu gives it to the furthest run. Nothing is saved.</small></p>
    <div class="row">${baseLevels().filter(L => !BONUS_OF[L.id] || bonusOpen(L.id)).map((L, i) => `<button data-a="duoGo" data-i="${esc(L.id)}" ${i ? '' : 'autofocus'}>${esc(L.name)}</button>`).join('')}</div>
    <button class="alt" data-a="playHub">BACK</button>`);
}
let modPick = {};      // the last modifiers chosen (this session only)
function showMods(i) {
  screen = 'menu'; const L = allLevels()[+i]; if (!L) return showLevels();
  const box = (k, label) => `<label><input type="checkbox" id="mod_${k}" ${modPick[k] ? 'checked' : ''}> ${label}</label>`;
  ui(`<h2>MODIFIERS</h2><p>${esc(L.name)}</p><div class="col set">${box('mini', 'Mini: a smaller cube')}${box('flip', 'Flip: start upside down')}
    ${box('rewind', 'Rewind: one button press takes you back 2 seconds, once per level')}${box('shield', 'Shield: start with a shield that absorbs one crash (an easier run)')}${box('speed', 'Speed +1: everything one step faster')}${box('mirror', 'Mirror: the screen is flipped')}${box('zen', 'Zen: you cannot crash')}</div>
    <p><small>Runs with mini, flip, shield, rewind, speed or mirror do not count for stars, medals or your ghost. Zen runs save nothing at all.</small></p>
    <p><small>Careful: some mixes can make a level impossible (for example Mini with Mirror on level 1). If so, use Zen or change the mix.</small></p>
    <div class="row"><button data-a="modsGo" data-i="${+i}" autofocus>PLAY</button><button class="alt" data-a="levels">BACK</button></div>`);
}
// world trial: the levels of one campaign world back to back, crashes allowed, total time (crash time included) is the score
const wtIds = w => campNodes().filter(n => n.world === w && (n.kind === 'level' || n.kind === 'boss')).map(n => n.levelId);
function showWorldTrials() {
  screen = 'menu'; G = null; hud('');
  const rows = CAMP_WORLDS.map((W, w) => {
    const ids = wtIds(w), open = ids.length > 0 && ids.every(lvDone);
    return `<button data-a="wtStart" data-i="${w}" ${open ? '' : 'disabled'}>${esc(W.name)}<small class="blk">${open ? (save.wt[w] ? 'best ' + fmtTime(save.wt[w]) : 'no time yet') + ' &middot; ' + ids.length + ' levels' : 'finish all its levels first'}</small></button>`;
  }).join('');
  ui(`<h2>WORLD TRIALS</h2><p>Play every level of a world in a row. You may crash; the clock keeps running. The total time is your score.</p><div class="col">${rows}</div><button class="alt" data-a="playHub">BACK</button>`);
}
// level from your own music: the beats of the file decide where the obstacles go (the file stays in memory, never uploaded)
function findOnsets(buf) {
  const sr = buf.sampleRate, d = buf.getChannelData(0), hop = 512, n = Math.min(Math.floor(d.length / hop), Math.floor(60 * sr / hop));
  const e = new Float32Array(n), flux = new Float32Array(n), out = [];
  for (let i = 0; i < n; i++) { let q = 0; for (let k = 0; k < hop; k++) { const v = d[i * hop + k]; q += v * v; } e[i] = Math.sqrt(q / hop); }
  for (let i = 1; i < n; i++) flux[i] = Math.max(0, e[i] - e[i - 1]);
  const w = Math.round(0.4 * sr / hop), gap = Math.round(0.22 * sr / hop); let last = -99;
  for (let i = 1; i < n - 1; i++) {
    let m = 0, c = 0; for (let k = Math.max(0, i - w); k <= Math.min(n - 1, i + w); k++) { m += flux[k]; c++; }
    if (flux[i] > (m / c) * 1.5 + 1e-4 && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1] && i - last >= gap) { out.push(i * hop / sr); last = i; }
  }
  return out;
}
function showMusicLevel() {
  screen = 'menu'; G = null; hud('');
  ui(`<h2>MUSIC LEVEL</h2><p>Pick a song from your device. The game finds its beats and builds a level where the obstacles fall on them (the first minute). The file stays on your device; nothing is uploaded.</p>
    <label>Song <input type="file" id="beatFile" accept="audio/*"></label>
    <p><small>The level is checked by the test bot, so it can always be finished. It is saved under PLAY &rarr; FREE PLAY &rarr; your levels.</small></p>
    <button class="alt" data-a="playHub">BACK</button>`);
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'beatFile') return;
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 40e6) return toast('That file is too big (40 MB at most)');
  audioInit(); if (!AC) return toast('Audio is not available here');
  let buf; try { buf = await AC.decodeAudioData(await f.arrayBuffer()); } catch (err) { return toast('That file could not be read as audio'); }
  toast('Listening for beats...');
  await new Promise(r => setTimeout(r, 30));
  const times = findOnsets(buf), id = 'c' + Date.now(), nm = f.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Music level';
  const bpm = tempoOf(times), L = levelFromOnsets(times, nm, id, 0, bpm || undefined);
  if (!L) return toast('Not enough clear beats in that file');
  if (bpm) toast('Tempo ' + bpm + ' bpm: the beat blocks switch on it');
  save.custom.push(compile(bare(L))); save.songPick[id] = -1; userAudio = { name: f.name.slice(0, 40), buf };
  checkProgress(); persist(); startLevel(save.custom[save.custom.length - 1], false, 'levels');
});
// weekly rule: one main level with one rule (a modifier), the same for everybody this week; the pair is checked by the search bot
const WEEK_RULES = [['Mini week', { mini: true }], ['Mirror week', { mirror: true }], ['Flip week', { flip: true }], ['Speed week', { speed: 1 }], ['Shield week', { shield: true }]];
let weeklyPick = null;
function weeklyOf(w = isoWeek()) {
  if (weeklyPick && weeklyPick.w === w) return weeklyPick;
  const r = seeded('weekly' + w);
  let a = Math.floor(r() * 1000);
  for (let n = 0; n < 40; n++, a++) {
    const L = LEVELS[a % LEVELS.length], rule = WEEK_RULES[Math.floor(a / LEVELS.length) % WEEK_RULES.length];
    if (solve(L, { mods: rule[1], maxNodes: 80000 }).ok) return (weeklyPick = { w, L, name: rule[0], mods: rule[1] });
  }
  return (weeklyPick = { w, L: LEVELS[0], name: 'Shield week', mods: { shield: true } });
}
function showWeekly() {
  screen = 'menu'; G = null; hud('');
  const P = weeklyOf(), done = save.wk[P.w];
  ui(`<h2>WEEKLY RULE</h2><p>${esc(P.w)} &middot; <b>${esc(P.name)}</b>: play ${esc(P.L.name)} with ${esc(Object.keys(P.mods).map(k => MOD_NAMES[k]).join(' + '))}. The same for everyone this week.</p>
    <p>${done ? 'Done this week.' : 'Finish it once this week for +30 shards.'} <small>(Modifier runs give no stars or medals.)</small></p>
    <div class="row"><button data-a="weeklyGo" autofocus>PLAY</button><button class="alt" data-a="playHub">BACK</button></div>`);
}
// random level from a seed: any text gives the same level every time; shared by telling a friend the text and the difficulty
function showSeed() {
  screen = 'menu'; G = null; hud('');
  ui(`<h2>SEED LEVEL</h2><p>Type any word. The same word and difficulty always make the same level (about 45 seconds, 3 coins), checked by the test bot.</p>
    <div class="col set"><label>Seed <input type="text" id="seedText" maxlength="24" value="${esc(seedLast.t)}"></label>
    <label>Difficulty <select id="seedDiff">${[1, 2, 3, 4].map(d => `<option value="${d}" ${d === seedLast.d ? 'selected' : ''}>${d}</option>`).join('')}</select></label></div>
    <div class="row"><button data-a="seedGo" autofocus>PLAY</button><button class="alt" data-a="playHub">BACK</button></div>`);
}
let seedLast = { t: 'pulse', d: 3 };
function showOneInfo() {
  screen = 'menu'; const n = campMain().length;
  ui(`<h2>ONE LIFE RUN</h2><p>Play the ${n} campaign levels back to back. One crash ends the run.</p>
    <p>Best: ${save.oneBest ? oneText(save.oneBest, n) : 'no run yet'}</p>
    <div class="row"><button data-a="oneStart" autofocus>START</button><button class="alt" data-a="playHub">BACK</button></div>`);
}

function showCampaign() {
  screen = 'menu'; G = null; hud('');
  const list = campNodes(), st = new Map(list.map(n => [n, campState(n)])), firstOpen = list.find(n => st.get(n).s === 'open');
  const nodeBtn = n => {
    const L = levelById(n.levelId), s = st.get(n), lockedNode = s.s === 'locked';
    return `<button class="node" data-a="campGo" data-i="${esc(n.id)}" ${lockedNode ? 'disabled' : ''} ${n === firstOpen ? 'autofocus' : ''}
      aria-label="${esc(L.name)}, ${s.s === 'done' ? 'finished' : lockedNode ? 'locked: ' + esc(s.why) : 'open'}">
      <b>${esc(L.name)}</b><span class="nl">${CAMP_KIND[n.kind] ? CAMP_KIND[n.kind] + (n.kind === 'tutorial' ? ' (optional)' : '') + ' &middot; ' : ''}${s.s === 'done' ? '&#10003; ' + '&#9733;'.repeat(starsOf(L)) + '&#9734;'.repeat(3 - starsOf(L)) + (peek(L.id).hb >= 100 ? ' &middot; hard &#10003;' : '') : lockedNode ? '&#128274; ' + esc(s.why) : 'Ready'}</span></button>`;
  };
  ui(`<h2>THE SIGNAL</h2><p>&#9733; ${totalStars()} stars &middot; follow the pulse through three worlds</p>
    <div class="row map">${CAMP_WORLDS.map((w, wi) => {
      const ns = list.filter(n => n.world === wi); if (!ns.length) return '';
      return `<div class="card"><h3>${esc(w.name)}</h3><small>${w.note ? esc(w.note) : w.stars ? (totalStars() >= w.stars ? '&#9733; ' + w.stars + ' needed: reached' : '&#9733; ' + w.stars + ' needed') : 'Where it starts'}</small>
        <div class="row">${ns.map(nodeBtn).join('<span aria-hidden="true">&rarr;</span>')}</div></div>`;
    }).join('<span class="route" aria-hidden="true">&rarr;</span>')}</div>
    <div class="row">${campDone() ? '<button data-a="credits">CREDITS</button>' : ''}<button class="alt" data-a="playHub" ${firstOpen ? '' : 'autofocus'}>BACK</button></div>`);
}
function showStory(n) {
  screen = 'menu'; G = null; const L = levelById(n.levelId);
  ui(`<h2>${esc(L.name)}</h2>${CAMP_KIND[n.kind] ? `<p>${CAMP_KIND[n.kind]}</p>` : ''}${(n.story || []).map(t => `<p>${esc(t)}</p>`).join('')}
    <label class="sm">Music ${songSelect(L)}</label>
    <div class="row"><button data-a="campPlay" data-i="${esc(n.id)}" autofocus>PLAY</button>
    ${L.hard ? `<button data-a="campHard" data-i="${esc(n.id)}" ${lvDone(L.id) ? '' : 'disabled'}>HARD MODE${lvDone(L.id) ? (peek(L.id).hb >= 100 ? ' &#10003;' : '') : '<span class="lock">finish it first</span>'}</button>` : ''}
    <button class="alt" data-a="camp">MAP</button></div>`);
}
function showCredits() {
  screen = 'menu'; G = null; hud(''); save.camp.end = 1; persist();
  ui(`<h1>THE SIGNAL</h1>${CAMP_END.map(t => `<p>${esc(t)}</p>`).join('')}
    <p>Neon City. The Deep. Stormfront. Every route runs.</p>
    <div class="card"><img src="${iconURL('crown', '', '')}" alt="" width="72" height="72"><h3>New cube: the Signal Crown</h3><small>Unlocked for finishing the campaign.</small>
    <button data-a="equipCrown">WEAR IT</button></div>
    <p><small>A Pulse Runner original. Music and effects are generated in code.</small></p>
    <button class="alt" data-a="camp" autofocus>MAP</button>`);
}

function showShop() {
  screen = 'menu'; hud('');
  const top = $ui.scrollTop, f = document.activeElement && document.activeElement.dataset;
  const sec = (kind, title) => `<h3>${title}</h3><div class="row">${SHOP.filter(it => it.kind === kind).map(it => {
    const own = it.cost === 0 || save.own.includes(it.id), eq = save[SHOP_SLOT[kind]] === it.v;
    const pv = kind === 'death' ? '' : `<img src="${iconURL(CHARS[save.char], kind === 'frame' ? it.v : save.frm, kind === 'face' ? it.v : save.fce)}" alt="" width="64" height="64">`;
    return `<div class="card shopi">${pv}<b>${esc(it.name)}</b>${own
      ? `<button data-a="equip" data-i="${it.id}" aria-pressed="${eq}">${eq ? 'EQUIPPED' : 'EQUIP'}</button>`
      : `<button data-a="buy" data-i="${it.id}" ${save.shards >= it.cost ? '' : 'disabled'} aria-label="Buy ${esc(it.name)} for ${it.cost} shards">&#9670; ${it.cost}</button>`}</div>`;
  }).join('')}</div>`;
  ui(`<h2>SHOP</h2><p>&#9670; ${save.shards} shards. You earn them by playing: attempts, finishing levels, medals, missions and level-ups. New cosmetics only; your unlocked cubes and colours stay as they are.</p>
    ${sec('death', 'Crash effects')}${sec('frame', 'Frames')}${sec('face', 'Faces')}<button class="alt" data-a="menu">BACK</button>`);
  $ui.scrollTop = top;
  if (f && f.a) { const b = $ui.querySelector(`[data-a="${f.a}"][data-i="${f.i}"]`) || $ui.querySelector(`[data-a="${f.a === 'buy' ? 'equip' : f.a}"][data-i="${f.i}"]`); if (b) b.focus({ preventScroll: true }); }
}
function showMissions() {
  screen = 'menu'; hud('');
  const wk = weekOf(), lv = lvOf(save.xp), v = m => Math.min(m.goal, Math.floor(save.mis.p[m.key] || 0));
  const fmt = (m, n) => m.key === 'secs' ? Math.floor(n / 60) + ' / ' + m.goal / 60 + ' min' : n + ' / ' + m.goal;
  ui(`<h2>WEEKLY MISSIONS</h2><p>Week ${wk}. The same three for everyone; they change every Monday. Each pays 20 shards and 40 XP.</p>
    <div class="col">${weekMissions(wk).map(m => `<div class="card"><h3>${save.mis.done.includes(m.id) ? '&#10003; ' : ''}${esc(m.text)}</h3>
      <progress max="${m.goal}" value="${v(m)}" aria-label="${esc(m.text)}: ${fmt(m, v(m))}"></progress> ${fmt(m, v(m))}</div>`).join('')}</div>
    <p>Player level ${lv.lv} <progress max="${lv.need}" value="${lv.into}" aria-label="XP"></progress> ${lv.into} / ${lv.need} XP &middot; &#9670; ${save.shards} shards</p>
    <button class="alt" data-a="menu" autofocus>BACK</button>`);
}
// a grey silhouette of the level (how high things stand in each 1% slice), drawn behind the crash bars
function levelProfile(L) {
  const n = L.cols.length; if (!n) return '';
  let d = '';
  for (let i = 0; i < 100; i++) {
    let hgt = 0; for (let c = Math.floor(i * n / 100); c < Math.max(Math.floor((i + 1) * n / 100), Math.floor(i * n / 100) + 1); c++) hgt = Math.max(hgt, ((L.cols[c] || '').replace(/\.+$/, '').length));
    if (hgt) d += `<rect x="${i}" y="${30 - Math.min(28, hgt * 3)}" width="1" height="${Math.min(28, hgt * 3)}" fill="#ffffff" opacity=".18"/>`;
  }
  return d;
}
function showDeaths() {
  screen = 'menu';
  const cards = allLevels().filter(L => peek(L.id).hist).map(L => {
    const h = peek(L.id).hist, mx = Math.max(1, ...h), tot = h.reduce((a, b) => a + b, 0), top = h.indexOf(Math.max(...h));
    return `<div class="card"><h3>${esc(L.name)}</h3>
      <svg viewBox="0 0 100 36" role="img" aria-label="Crashes by level percent; most at ${top * 5} to ${top * 5 + 5} percent">
      ${levelProfile(L)}
      ${h.map((n, i) => `<rect x="${i * 5 + 0.5}" y="${30 - 28 * n / mx}" width="4" height="${28 * n / mx}" fill="${i === top ? '#ff2bd6' : '#22e6ff'}"/>`).join('')}
      <text x="0" y="36">0%</text><text x="100" y="36" text-anchor="end">100%</text></svg>
      <small>${tot} ${tot === 1 ? 'crash' : 'crashes'} &middot; most between ${top * 5}% and ${top * 5 + 5}%</small>
      ${tot >= 5 && h[top] >= 3 ? `<button data-a="drill" data-i="${esc(L.id)}:${top}" aria-label="Practise the hardest spot of ${esc(L.name)}">DRILL THIS SPOT</button>` : ''}</div>`;
  });
  ui(`<h2>WHERE I CRASH</h2><p>Each bar is 5% of the level. Taller means more crashes there (normal runs only).</p>
    <p><small>DRILL THIS SPOT starts a practice loop of the part where you crash most: a few seconds before it, repeating until you press LOOP again.</small></p>
    <div class="row">${cards.join('') || '<p>No crashes recorded yet. Go and fail a little.</p>'}</div><button class="alt" data-a="stats" autofocus>BACK</button>`);
}
function showControls() {
  screen = 'menu'; const K = save.keys;
  ui(`<h2>CONTROLS</h2><div class="col set">${[['jump', 'Jump'], ['pause', 'Pause'], ['restart', 'Restart'], ['cp', 'Checkpoint (practice)']].map(([a, n]) =>
      `<label>${n} <button data-a="rebind" data-i="${a}" aria-label="${n}: ${rebinding === a ? 'press a key' : esc(keyName(K[a]))}. Activate to change">${rebinding === a ? 'Press a key...' : esc(keyName(K[a]))}</button></label>`).join('')}</div>
    <p><small>Up arrow and W always jump, P also pauses, X removes a checkpoint. Click or tap jumps too.<br>
    Gamepad: A, B, bumpers or D-pad up jump; Start pauses; Y restarts; X sets a checkpoint. In menus the D-pad moves and A selects.</small></p>
    <div class="row"><button data-a="keysReset">RESET KEYS</button><button class="alt" data-a="settings" autofocus>DONE</button></div>`);
}
addEventListener('keydown', e => {      // capture phase: while a key is being chosen, nothing else may see the press
  if (!rebinding || screen !== 'menu' || !$ui.querySelector('[data-a="rebind"]')) { rebinding = null; return; }
  e.preventDefault(); e.stopImmediatePropagation();
  const k = e.key.toLowerCase(), a = rebinding;
  if (['shift', 'control', 'alt', 'meta', 'capslock', 'dead'].includes(k)) return;
  const taken = Object.keys(save.keys).find(o => o !== a && save.keys[o] === k);
  if (['tab', 'enter', 'x'].includes(k) || (a !== 'jump' && (k === 'arrowup' || k === 'w')) || (a !== 'pause' && k === 'p')) toast('That key is reserved');
  else if (taken) toast('Already used for ' + taken);
  else { save.keys[a] = k; persist(); rebinding = null; }
  showControls();
}, true);

function showData() {
  screen = 'menu';
  ui(`<h2>SAVE FILE</h2><p>Keep a backup of your progress, or move it to another device. The file is checked strictly when imported, and you are asked before anything is replaced.</p>
    <div class="col"><button data-a="expSave">EXPORT SAVE</button><label>Import a save <input type="file" id="impFile" accept=".json,application/json"></label>
    <button class="alt" data-a="settings" autofocus>BACK</button></div>`);
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'impFile') return;
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 3e6) return toast('That file is too big to be a save');
  try { pendingImport = cleanSave(JSON.parse(await f.text())); } catch (err) { return toast('That file is not a valid Pulse Runner save'); }
  const p = pendingImport, done = Object.values(p.stats).filter(s => s.best >= 100).length;
  ui(`<h2>REPLACE YOUR PROGRESS?</h2><p>This file has: ${done} finished levels, player level ${lvOf(p.xp).lv}, ${p.shards} shards, ${p.custom.length} custom levels.</p>
    <p>You now have: ${Object.values(save.stats).filter(s => s.best >= 100).length} finished levels, player level ${lvOf(save.xp).lv}, ${save.shards} shards, ${save.custom.length} custom levels.</p>
    <p><b>Importing replaces everything on this device and cannot be undone.</b> Export a backup first if unsure.</p>
    <div class="row"><button class="alt" data-a="impGo">REPLACE MY PROGRESS</button><button data-a="dataMenu" autofocus>CANCEL</button></div>`);
});

// ---------- level links ----------
function openHash() {
  if (/^#ch=/.test(location.hash)) return openChallenge();
  const m = /^#lv=(.*)$/.exec(location.hash); if (!m || screen === 'play') return;
  if (ED || document.body.classList.contains('editing')) return toast('Save your level first, then open the link again');
  history.replaceState(null, '', location.pathname + location.search);       // do not reopen it on reload
  try { sharedLevel = unpackLevel(m[1]); } catch (e) { return toast('That shared level link is not valid'); }
  const L = sharedLevel; screen = 'menu'; G = null; ED = null; hud(''); document.body.classList.remove('editing');
  const ri = rateInfo(compile(L), { maxNodes: L.cols.length > 400 ? 20000 : 300000 });      // once, when the link is opened
  ui(`<h2>SHARED LEVEL</h2><p>&ldquo;${esc(L.name)}&rdquo; &middot; ${L.cols.length} columns &middot; music ${esc(SONGS[L.song].name)}</p>
    <p>${ri.score === Infinity ? 'The test bot could not finish this level: it may be impossible.' : 'Difficulty ' + ri.rating + '/5 (estimated by the test bot)'}</p>
    <p><small>Opened from a link and checked. Nothing is saved unless you open it in the editor and save it.</small></p>
    <div class="row"><button data-a="sharedPlay" autofocus>PLAY</button><button data-a="sharedEdit">OPEN IN EDITOR</button><button class="alt" data-a="menu">NO THANKS</button></div>`);
}
// ---------- records and challenge links (a friend's best run as a ghost; nothing is uploaded) ----------
function showRecords() {
  screen = 'menu';
  const rows = baseLevels().filter(L => { const s = peek(L.id); return s.best > 0 || s.tt; }).map(L => {
    const s = peek(L.id), m = s.tt ? medalOf(L, s.tt) : 0;
    return `<tr><th scope="row">${esc(L.name)}</th><td>${s.best}%</td><td>${'&#9733;'.repeat(starsOf(L)) || '-'}</td><td>${s.coins.length}/${L.coinsTotal}</td>
      <td>${s.tt ? fmtTime(s.tt) + (m ? ' ' + MEDAL_NAMES[m] : '') : '-'}</td><td>${s.hb >= 100 ? 'yes' : '-'}</td>
      <td>${typeof s.ghost === 'string' && s.gs ? `<button data-a="chLink" data-i="${esc(L.id)}" aria-label="Challenge link for ${esc(L.name)}">CHALLENGE</button>` : ''}</td></tr>`;
  });
  ui(`<h2>RECORDS</h2>${rows.length ? `<table class="rec"><thead><tr><th>Level</th><th>Best</th><th>Stars</th><th>Coins</th><th>Time trial</th><th>Hard</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table>`
    : '<p>Finish a level and your records appear here.</p>'}
    <p><small>CHALLENGE makes a link with your best run as a ghost. A friend who opens it races your ghost. Nothing is uploaded: the run is inside the link.</small></p>
    <div class="row"><button class="alt" data-a="stats" autofocus>BACK</button></div>`);
}
const chEncode = o => linkSafe(btoa(unescape(encodeURIComponent(JSON.stringify(o)))));
// a challenge code (the part after #ch=) -> { L, g, s } or null: a built-in level, a ghost that unpacks, a sane number of steps
function chDecode(code) {
  try {
    if (typeof code !== 'string' || code.length > 30000 || !/^[A-Za-z0-9_-]*$/.test(code)) return null;
    const o = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/'))))), L = typeof o.l === 'string' && baseLevels().find(x => x.id === o.l);
    const g = ghostUnpack(o.g);
    if (!L || !g || !g.length || !Number.isInteger(o.s) || o.s < 1 || o.s > 200000) return null;
    return { L, g: o.g, s: o.s };
  } catch (e) { return null; }
}
// tutorial mode: one short lesson per mechanic, grouped; WATCH lets the search bot show how it is done
function showTutorials() {
  screen = 'menu'; G = null; hud('');
  const groups = TUTOR_GROUPS.map(gn => `<h3>${esc(gn)}</h3><div class="row">${TUTOR.map((t, k) => t.group !== gn ? '' :
    `<div class="card tut"><b>${save.tut.includes(t.id) ? '&#10003; ' : ''}${esc(t.name)}</b><small>${esc(t.tip)}</small>
      <div class="row"><button data-a="tutPlay" data-i="${k}" aria-label="Play the lesson ${esc(t.name)}">PLAY</button><button class="alt" data-a="tutWatch" data-i="${k}" aria-label="Watch the bot play ${esc(t.name)}">WATCH</button></div></div>`).join('')}</div>`).join('');
  const first = TUTOR.findIndex(t => !save.tut.includes(t.id));
  ui(`<h2>TUTORIAL MODE</h2><p>${save.tut.length} / ${TUTOR.length} mechanics learned. Each lesson is short and saves nothing but its tick; crash as often as you like.</p>
    <div class="row">${first >= 0 ? `<button data-a="tutPlay" data-i="${first}" autofocus>CONTINUE: ${esc(TUTOR[first].name)}</button>` : ''}<button class="alt" data-a="menu" ${first >= 0 ? '' : 'autofocus'}>BACK</button></div>
    ${groups}<button class="alt" data-a="menu">BACK</button>`);
}
function tutStart(k, watch) {
  const t = TUTOR[Math.floor(+k)]; if (!t) return;
  let bot;
  if (watch) { const r = solve(t.L, { maxNodes: 400000 }); if (!r.ok) return toast('The bot could not find a way this time'); bot = r.path; }
  startLevel(t.L, false, 'tut', { tut: TUTOR.indexOf(t), bot });
  tq.length = 0; toast(watch ? 'Watch: ' + t.tip : t.tip);
}
// ghost race: paste up to 4 challenge links for the same level (and add your own best run) and race all of them at once
function showRace() {
  screen = 'menu'; G = null; hud('');
  ui(`<h2>GHOST RACE</h2><p>Paste up to 4 challenge links from friends, one per line, all for the same level. You race every ghost at once and see your place.</p>
    <textarea id="raceLinks" rows="5" aria-label="Challenge links, one per line" placeholder="One challenge link per line"></textarea>
    <label><input type="checkbox" id="raceMine" checked> Add my own best run on that level</label>
    <p><small>Make a link in STATS &rarr; RECORDS &rarr; CHALLENGE. Nothing is uploaded: each run is inside its link. Race results are not saved, except the Ghost Champion achievement.</small></p>
    <div class="row"><button data-a="raceGo">RACE</button><button class="alt" data-a="playHub">BACK</button></div>`);
}
function raceGo() {
  const lines = (document.getElementById('raceLinks').value || '').split(/\s+/).filter(Boolean).slice(0, 4), mine = document.getElementById('raceMine').checked;
  const list = []; let L = null;
  for (const ln of lines) {
    const k = ln.indexOf('#ch='), d = chDecode(k >= 0 ? ln.slice(k + 4) : ln);
    if (!d) return toast('Line ' + (lines.indexOf(ln) + 1) + ' is not a valid challenge link');
    if (L && d.L !== L) return toast('All links must be for the same level');
    L = d.L; list.push({ g: d.g, s: d.s, name: 'Ghost ' + (list.length + 1) });
  }
  if (!L) return toast('Paste at least one challenge link');
  const st = peek(L.id);
  if (mine && typeof st.ghost === 'string' && st.gs && ghostUnpack(st.ghost)) list.push({ g: st.ghost, s: st.gs, name: 'Your best' });
  startLevel(L, false, 'race', { ghosts: list });
}
function openChallenge() {
  const code = location.hash.slice(4);
  if (screen === 'play' || ED || document.body.classList.contains('editing')) return toast('Finish what you are doing, then open the challenge link again');
  history.replaceState(null, '', location.pathname + location.search);
  pendingCh = chDecode(code);
  if (!pendingCh) return toast('That challenge link is not valid');
  screen = 'menu'; G = null; hud('');
  ui(`<h2>CHALLENGE</h2><p>Race a friend's best run on <b>${esc(pendingCh.L.name)}</b>. Their time: ${(pendingCh.s * DT).toFixed(2)} s.</p>
    <p><small>Your run is not saved. The ghost is theirs.</small></p>
    <div class="row"><button data-a="chPlay" autofocus>RACE</button><button class="alt" data-a="menu">NO THANKS</button></div>`);
}
addEventListener('hashchange', openHash);

const SCREEN_ACTIONS = {
  drill(arg) {      // practice loop around the bucket where this level is lost most
    const [id, n] = String(arg).split(':'), L = allLevels().find(l => l.id === id), b = Math.max(0, Math.min(19, Math.floor(+n))); if (!L) return;
    compile(L); const x0 = Math.max(0, Math.floor(L.endX * b / 20) - 5 * T), x1 = Math.min(L.endX - 2 * T, Math.floor(L.endX * (b + 1) / 20) + 3 * T);
    const S0 = stateAt(L, x0); startLevel(L, true, 'levels', { start: S0 });
    G.loop = { a: Object.assign(clone(S0), { steps: 0 }), end: x1, reps: 0 };
    const lb = document.getElementById('loopBtn'); if (lb) { lb.textContent = 'LOOP 0'; lb.setAttribute('aria-pressed', 'true'); }
    toast('Looping the part where you crash most. Press LOOP to stop');
  },
  tutorials: showTutorials, tutPlay(k) { tutStart(k, false); }, tutWatch(k) { tutStart(k, true); }, race: showRace, raceGo, records: showRecords, chPlay() { if (pendingCh) startLevel(pendingCh.L, false, 'challenge', { ghost: pendingCh.g, ghostSteps: pendingCh.s }); },
  chLink(id) {
    const s = peek(id); if (!levelById(id) || typeof s.ghost !== 'string' || !s.gs) return;
    const url = location.href.split('#')[0] + '#ch=' + chEncode({ l: id, g: s.ghost, s: s.gs }), long = url.length > 2000;
    ui(`<h2>CHALLENGE LINK</h2><p>Send this link: the person who opens it races your best run on ${esc(levelById(id).name)}.</p>
      <textarea id="code" readonly rows="5" aria-label="Challenge link">${esc(url)}</textarea>
      <p class="${long ? 'warn' : ''}" role="status">Link length: ${url.length} characters.${long ? ' Long links may be cut by some chat apps.' : ''}</p>
      <div class="row"><button data-a="copyCode" autofocus>COPY</button><button class="alt" data-a="records">BACK</button></div>`);
  },
  playHub: showPlayHub, oneInfo: showOneInfo, camp: showCampaign, credits: showCredits, shop: showShop, missions: showMissions, deaths: showDeaths,
  controls: showControls, dataMenu: showData,
  campGo(id) { const n = campNodes().find(m => m.id === id); if (n && campState(n).s !== 'locked') showStory(n); },
  campPlay(id) { const n = campNodes().find(m => m.id === id); if (n && campState(n).s !== 'locked') startLevel(levelById(n.levelId), false, 'camp', { node: n.id }); },
  campHard(id) { const n = campNodes().find(m => m.id === id), L = n && levelById(n.levelId); if (L && L.hard && lvDone(L.id)) startLevel(L, false, 'camp', { node: n.id, mods: L.hard, hard: true }); },
  campNext() {      // the next node; optional ones that are still locked are skipped, and the last boss leads to the credits
    const list = campNodes(), i = list.findIndex(n => n.id === G.opts.node), cur = list[i];
    if (cur && cur.kind === 'boss' && !list.slice(i + 1).some(n => n.kind === 'boss' && !n.post)) return showCredits();
    const nx = list.slice(i + 1).find(n => (n.kind !== 'tutorial' && n.kind !== 'bonus') || campState(n, list).s !== 'locked');
    if (!nx) return showCredits();
    const s = campState(nx); if (s.s === 'locked') { toast(s.why); return showCampaign(); }
    showStory(nx);
  },
  equipCrown() { save.char = CHARS.indexOf('crown'); persist(); toast('Signal Crown equipped'); },
  weekly: showWeekly, weeklyGo() { const P = weeklyOf(); startLevel(P.L, false, 'weekly', { mode: 'weekly', mods: { ...P.mods }, week: P.w }); },
  seed: showSeed, seedGo() {
    const t = (document.getElementById('seedText').value || 'pulse').slice(0, 24), d = Math.max(1, Math.min(4, +document.getElementById('seedDiff').value || 3));
    seedLast = { t, d }; const L = seedLevel(t, d); if (!L) return toast('No level came out; try another word');
    startLevel(L, false, 'seed', { mode: 'seed' });
  },
  worldTrials: showWorldTrials, musicLevel: showMusicLevel,
  wtStart(w) { w = +w; const ids = wtIds(w); if (!ids.length || !ids.every(lvDone)) return; startLevel(levelById(ids[0]), false, 'wt', { mode: 'wt', run: { ids, i: 0, w, total: 0 } }); },
  wtNext() { const r = G.opts.run; startLevel(levelById(r.ids[r.i]), false, 'wt', { mode: 'wt', run: r }); },
  oneStart() { const ids = campMain().map(n => n.levelId); startLevel(levelById(ids[0]), false, 'one', { mode: 'one', run: { ids, i: 0 } }); },
  daily: showDaily,
  dailyPlay() { const date = dayStr(), L = dailyOf(date); startLevel(L, false, 'daily', { mode: 'daily', date }); },
  endless: showEndless,
  endlessStart() { const seed = 1 + Math.floor(Math.random() * 999999); startLevel(endlessLevel(seed, 8, 1), false, 'endless', { mode: 'endless', run: { seed, n: 0, dist: 0, best0: save.endBest } }); endlessQueue(); },
  duo: showDuo,
  duoGo(id) { const L = baseLevels().find(l => l.id === id); if (L) startDuo(L); },
  duoEnd() { if (G && G.opts.mode === 'duo') duoOver(undefined, 'Match ended: the furthest run wins.'); },
  modsMenu: showMods,
  modsGo(i) {
    const L = allLevels()[+i]; if (!L) return;
    modPick = {}; for (const k of ['mini', 'flip', 'speed', 'shield', 'rewind', 'mirror', 'zen']) { const el = document.getElementById('mod_' + k); if (el && el.checked) modPick[k] = k === 'speed' ? 1 : true; }
    startLevel(L, false, 'levels', Object.keys(modPick).length ? { mods: { ...modPick } } : {});
  },
  hard(i) { const L = allLevels()[+i]; if (L && L.hard && lvDone(L.id)) startLevel(L, false, 'levels', { mods: L.hard, hard: true }); },
  oneNext() { const r = G.opts.run; startLevel(levelById(r.ids[r.i]), false, 'one', { mode: 'one', run: r }); },
  buy(id) {
    const it = SHOP.find(s => s.id === id);
    if (!it || save.own.includes(id) || save.shards < it.cost) return;
    save.shards -= it.cost; save.own.push(id); save[SHOP_SLOT[it.kind]] = it.v; persist(); checkProgress(); toast('Bought and equipped: ' + it.name); showShop();
  },
  equip(id) { const it = SHOP.find(s => s.id === id); if (!it || !(it.cost === 0 || save.own.includes(id))) return; save[SHOP_SLOT[it.kind]] = it.v; persist(); showShop(); },
  theme(k) { if (!THEMES[k]) return; save.theme = k; setTheme(k); persist(); showSettings(); },
  rebind(a) { rebinding = rebinding === a ? null : a; showControls(); },
  keysReset() { save.keys = { jump: ' ', pause: 'escape', restart: 'r', cp: 'z' }; rebinding = null; persist(); showControls(); },
  expSave() {
    persist();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'pulse-runner', v: 3, save: saveData() })], { type: 'application/json' }));
    a.download = 'pulse-runner-save.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  impGo() { if (!pendingImport) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(pendingImport)); } catch (e) { return toast('Could not save: the browser storage is full'); } pendingImport = null; location.reload(); },
  sharedPlay() { if (sharedLevel) startLevel(sharedLevel, false, 'shared'); },
  sharedEdit() { if (sharedLevel) { openEditor(sharedLevel); edMsg('Opened from a link. Press SAVE to keep it.'); } },
  // editor extras
  edBeats() { ED.beats = !ED.beats; editorBars(); },
  edTpl() {
    ui(`<h2>BUILT-IN LEVELS</h2><p>Open a copy of any built-in level as a starting point. The original never changes. This replaces what you are editing now (unsaved changes are lost).</p>
      <div class="row">${baseLevels().map((L, i) => `<button data-a="edCopyOf" data-i="${i}" ${i ? '' : 'autofocus'}>${esc(L.name)}</button>`).join('')}</div>
      <button class="alt" data-a="closeDialog">CANCEL</button>`);
  },
  edCopyOf(i) {
    const L = baseLevels()[+i]; if (!L) return;
    const c = bare(L); c.id = 'c' + Date.now(); c.name = ('Copy of ' + L.name).slice(0, 24);
    openEditor(c); edMsg('Copy of "' + L.name + '". Press SAVE to keep it as your own level.');
  },
  edShare() {
    edRead();
    const url = location.href.split('#')[0] + '#lv=' + linkSafe(packLevel(ED.L)), long = url.length > 2000;
    ui(`<h2>SHARE LEVEL LINK</h2><p>Anyone who opens this link can play your level or open a copy in their editor. Nothing is uploaded: the level is inside the link.</p>
      <textarea id="code" readonly rows="5" aria-label="Level link">${esc(url)}</textarea>
      <p class="${long ? 'warn' : ''}" role="${long ? 'alert' : 'status'}">Link length: ${url.length} characters.${long ? ' WARNING: this link is long. Many chat apps and browsers cut links over about 2000 characters, so it may break. Use EXPORT to copy a code instead, or make the level shorter.' : ''}</p>
      <div class="row"><button data-a="copyCode" autofocus>COPY</button><button class="alt" data-a="closeDialog">CLOSE</button></div>`);
  },
};
