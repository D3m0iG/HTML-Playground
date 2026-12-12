// Pulse Runner — rendering, sound, menus, progression, practice mode and level editor. Physics live in sim.js.
'use strict';

const cv = document.getElementById('game'), ctx = cv.getContext('2d'), W = 960, H = 540, PX = 220;
const $ui = document.getElementById('ui'), $hud = document.getElementById('hud'), $toast = document.getElementById('toast');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------- saved data ----------
const SAVE_KEY = 'pulseRunner';
const save = Object.assign({ char: 0, hue: 186, trail: 1, music: 0.5, sfx: 0.6,
    fx: !matchMedia('(prefers-reduced-motion: reduce)').matches, stats: {}, totals: {}, ach: [], unl: 0, custom: [],
    // added with the meta layer; old saves simply get these defaults
    shards: 0, xp: 0, own: [], dfx: 'shatter', frm: '', fce: '', songPick: {}, camp: {}, mis: {}, theme: 'neon', cb: false, vib: false,
    ghost: true, oneBest: 0, misTotal: 0, keys: {}, wt: {}, wk: {}, rec: false, gr: 0, tut: [],
    // added with modes: endless best (tiles), two-player match counter, daily challenge records
    endBest: 0, duo: 0 },
  (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { return {}; } })());
save.totals = Object.assign({ jumps: 0, deaths: 0, time: 0, wins: 0, close: 0 }, save.totals);
save.keys = Object.assign({ jump: ' ', pause: 'escape', restart: 'r', cp: 'z' }, save.keys);
for (const k of ['stats', 'mis', 'camp', 'daily', 'totals', 'keys']) if (!save[k] || typeof save[k] !== 'object' || Array.isArray(save[k])) save[k] = {};      // a damaged save must not stop the game from starting
if (!Array.isArray(save.custom)) save.custom = [];
save.custom = save.custom.filter(c => c && typeof c === 'object' && Array.isArray(c.cols));
for (const id of Object.keys(save.stats)) if (!save.stats[id] || typeof save.stats[id] !== 'object') delete save.stats[id]; else if (!Array.isArray(save.stats[id].coins)) save.stats[id].coins = [];
save.camp = Object.assign({ story: {}, end: 0 }, save.camp);
if (!save.wt || typeof save.wt !== 'object' || Array.isArray(save.wt)) save.wt = {};
save.rec = save.rec === true;
save.tut = Array.isArray(save.tut) ? [...new Set(save.tut.filter(x => TUTOR.some(t => t.id === x)))] : [];      // tutorial mode: ids finished
save.gr = Number.isInteger(save.gr) && save.gr >= 0 ? Math.min(save.gr, 99999) : 0;
if (!save.wk || typeof save.wk !== 'object' || Array.isArray(save.wk)) save.wk = {};
for (const w of Object.keys(save.wk)) if (!/^\d{4}-W\d\d$/.test(w) || save.wk[w] !== true) delete save.wk[w];
for (const w of Object.keys(save.wt)) if (!['0', '1', '2', '3'].includes(w) || !isFinite(+save.wt[w]) || +save.wt[w] <= 1 || +save.wt[w] >= 99999) delete save.wt[w]; else save.wt[w] = +save.wt[w];
save.daily = Object.assign({ days: {}, last: '', streak: 0, top: 0 }, save.daily);
if (!THEMES[save.theme]) save.theme = 'neon';
if (save.mute) { save.music = 0; save.sfx = 0; } delete save.mute;            // version 2 had a single mute switch
if (localStorage.getItem('pulseRunnerBest') && !save.stats.l1)             // carry over the best score from version 1
  save.stats.l1 = { best: +localStorage.getItem('pulseRunnerBest'), pbest: 0, coins: [] };
save.custom.forEach(compile);
const saveData = () => ({ ...save, custom: save.custom.map(({ id, name, song, bg, pal, rows, cols, texts, rating, bpm }) => ({ id, name, song, bg, pal, rows, cols, texts, rating, bpm })) });
// Storage tight? Ghosts of custom levels go first, then every ghost; the rest of the save is never dropped.
function persist() {
  const ghosts = () => Object.entries(save.stats).filter(([, s]) => s.ghost);
  if (ghosts().reduce((n, [, s]) => n + s.ghost.length, 0) > 120000) for (const l of save.custom) if (save.stats[l.id]) delete save.stats[l.id].ghost;
  for (let pass = 0; pass < 3; pass++) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveData())); return true; }
    catch (e) {
      if (pass === 0) for (const l of save.custom) { if (save.stats[l.id]) delete save.stats[l.id].ghost; }
      else for (const [, s] of ghosts()) delete s.ghost;
    }
  }
  return false;
}
const stat = id => save.stats[id] || (save.stats[id] = { best: 0, pbest: 0, coins: [] });
const peek = id => save.stats[id] || { best: 0, pbest: 0, coins: [] };
const allLevels = () => baseLevels().concat(save.custom);

// ---------- progression: stars, unlocks, achievements ----------
const starsOf = L => { const st = peek(L.id); return (st.best >= 100) + (st.best >= 100 && st.coins.length >= L.coinsTotal) + !!st.flawless; };
// The one list that stars and coins totals (unlocks, world gates, achievements) are counted over: the 6 main levels,
// as REQ was balanced for 18 stars / 18 coins. Tutorials, bosses and bonus levels have their own totals (extraTotals).
const starLevels = () => LEVELS;
const extraTotals = () => { const ls = extraLevels(); return { s: ls.reduce((n, L) => n + starsOf(L), 0), ms: ls.length * 3,
  c: ls.reduce((n, L) => n + peek(L.id).coins.length, 0), mc: ls.reduce((n, L) => n + L.coinsTotal, 0) }; };
const totalStars = () => starLevels().reduce((n, L) => n + starsOf(L), 0);
const totalCoins = () => starLevels().reduce((n, L) => n + peek(L.id).coins.length, 0);
const maxCoins = () => starLevels().reduce((n, L) => n + L.coinsTotal, 0);
const CHARS = ['player', 'player2', 'player3', 'player4', 'player5', 'player6', 'player7', 'player8', 'crown'];   // 'crown' = campaign reward, drawn in code
const HUES = [186, 300, 110, 38, 265, 350];
const GLOWS = HUES.concat([160, 20]);      // glow colours of the cube: the level palette plus two earned by feats
const TRAILS = ['None', 'Line', 'Sparks', 'Rainbow', 'Comet'];
const REQ = {      // what each item needs: c = coins collected, s = stars earned
  char: [null, null, { c: 3 }, { s: 2 }, { c: 6 }, { s: 6 }, { c: 10 }, { s: 12 }, { f: campDone, t: 'Finish The Signal' }],
  hue: [null, null, null, { s: 1 }, { c: 5 }, { s: 9 }, { a: 'style' }, { a: 'goals' }],      // a = an achievement unlocks it
  trail: [null, null, { c: 4 }, { s: 8 }, { a: 'boss' }],
};
const unlocked = r => !r || (r.a ? save.ach.includes(r.a) : r.f ? r.f() : r.c ? totalCoins() >= r.c : totalStars() >= r.s);
const reqText = r => r.t || (r.a ? 'achievement ' + ((ACH.find(a => a[0] === r.a) || [])[1] || r.a) : r.c ? r.c + ' coins' : r.s + ' stars');
const ACH = [
  ['first', 'First Finish', 'Finish any level', () => save.totals.wins >= 1],
  ['all', 'Full Circuit', 'Finish all 6 levels', () => LEVELS.every(L => peek(L.id).best >= 100)],
  ['flawless', 'Untouchable', 'Finish a level on the first attempt', () => LEVELS.some(L => peek(L.id).flawless)],
  ['coins9', 'Collector', 'Collect 9 coins', () => totalCoins() >= 9],
  ['coins18', 'Treasure Hunter', 'Collect all 18 coins', () => totalCoins() >= 18],
  ['jumps', 'Spring Legs', 'Jump 500 times', () => save.totals.jumps >= 500],
  ['deaths', 'Stubborn', 'Crash 100 times', () => save.totals.deaths >= 100],
  ['practice', 'Homework', 'Finish a level in practice mode', () => LEVELS.some(L => peek(L.id).pbest >= 100)],
  ['builder', 'Architect', 'Save a level in the editor', () => save.custom.length > 0],
  ['time', 'Marathon', 'Play for 30 minutes', () => save.totals.time >= 1800],
  // added with the meta layer; a 5th entry of true means hidden until earned
  ['camp', 'Signal Found', 'Finish the campaign The Signal', () => campDone()],
  ['gold', 'Golden Pace', 'Earn a gold time medal', () => baseLevels().some(L => peek(L.id).medal === 3)],
  ['medals', 'Medal Rack', 'Earn a medal on 4 different levels', () => baseLevels().filter(L => peek(L.id).medal > 0).length >= 4],
  ['ghost', 'Race Yourself', 'Finish a level so your ghost is recorded', () => Object.values(save.stats).some(s => typeof s.ghost === 'string')],
  ['one', 'One Shot', 'Clear 3 levels in one life run', () => save.oneBest >= 300],
  ['lvl5', 'Rising Star', 'Reach player level 5', () => lvOf(save.xp).lv >= 5],
  ['shop', 'Fashionista', 'Own 3 shop items', () => save.own.length >= 3],
  ['weekly', 'Weekly Regular', 'Complete 3 weekly missions', () => save.misTotal >= 3],
  ['heart', 'Heartbreaker', 'Crash at 99% or more', () => save.totals.close >= 1, true],
  ['grit', 'Never Give Up', 'Crash 50 times on one level', () => Object.values(save.stats).some(s => s.hist && s.hist.reduce((a, b) => a + b, 0) >= 50), true],
  ['hat', 'Hat Trick', 'Finish 3 different levels on the first attempt', () => LEVELS.filter(L => peek(L.id).flawless).length >= 3, true],
  // phase 10: these also unlock cosmetics (see REQ)
  ['style', 'Showboat', 'Score STYLE 12 in one finished run', () => Object.values(save.stats).some(s => (s.sty || 0) >= 12)],
  ['goals', 'Goal Getter', 'Complete 5 level goals', () => Object.values(save.stats).filter(s => s.gl).length >= 5],
  ['boss', 'Warden Down', 'Beat the boss Core Warden', () => peek('y19').best >= 100],
  ['lab', 'Lab Graduate', 'Finish every Pulse Lab level', () => EXTRA.lab.every(L => peek(L.id).best >= 100)],
  ['tourney', 'Ghost Champion', 'Win a ghost race against 2 or more ghosts', () => save.gr >= 1],
  ['tutor', 'Fully Trained', 'Finish every lesson in tutorial mode', () => TUTOR.every(t => save.tut.includes(t.id))],
];
const tq = []; let tBusy = false;      // toasts wait in a queue so two achievements in one moment are both seen
function toast(msg) { tq.push(msg); if (!tBusy) nextToast(); }
function nextToast() {
  const m = tq.shift(); if (m === undefined) { tBusy = false; return; }
  tBusy = true; $toast.textContent = m; $toast.classList.remove('show'); void $toast.offsetWidth; $toast.classList.add('show');
  setTimeout(nextToast, 3000);
}
function checkProgress() {
  checkMissions();
  for (const [id, name, , test] of ACH) if (!save.ach.includes(id) && test()) { save.ach.push(id); toast('Achievement: ' + name); SFX.unlock(); }
  const n = [...REQ.char, ...REQ.hue, ...REQ.trail].filter(unlocked).length;
  if (n > save.unl) { if (save.unl) { toast('New item unlocked! See CHARACTER.'); SFX.unlock(); } save.unl = n; }
  persist();
}

// ---------- images ----------
const BGS = ['bg', 'bg2', 'bg3', 'bg4', 'bg5', 'bg6'];
const img = {};
for (const n of [...CHARS.filter(c => c !== 'crown'), ...BGS, 'crystal', 'portal', 'ball']) {
  const src = 'assets/' + n + (BGS.includes(n) ? '.jpg' : '.png');
  img[n] = new Image(); img[n].src = src;
  img[n].onerror = () => { img[n].onerror = null; setTimeout(() => img[n].src = src + '?retry', 600); };   // one retry if the download drops
}
const ready = n => img[n] && img[n].complete && img[n].naturalWidth > 0;

// ---------- sound (all generated in code) ----------
let AC, busM, busS, noiseBuf;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
  AC = new Ctor(); busM = AC.createGain(); busS = AC.createGain(); busM.connect(AC.destination); busS.connect(AC.destination);
  setVolumes();
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.4, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function setVolumes() { if (AC) { busM.gain.value = save.music; busS.gain.value = save.sfx; } }
function tone(bus, freq, dur, type = 'square', vol = 0.15, slide = 0, at = 0) {
  if (!AC) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(bus, dur, vol = 0.2) {
  if (!AC) return;
  const s = AC.createBufferSource(), g = AC.createGain(), t = AC.currentTime;
  s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(g).connect(bus); s.start(t); s.stop(t + dur);
}
const hz = m => 440 * 2 ** ((m - 69) / 12);
const SONGS = [   // original loops: tempo, root note, 4-bar chord steps, 16-step melody (-1 = rest), lead notes
  { name: 'Pulse', bpm: 128, root: 45, prog: [0, 0, 3, 5], arp: [0, 7, 12, 7, 3, 7, 12, 15, 0, 7, 12, 7, 3, 10, 12, 7], lead: [0, 3, 7, 5], wave: 'square' },
  { name: 'Skyline', bpm: 138, root: 43, prog: [0, 5, 7, 3], arp: [12, -1, 7, 12, -1, 15, 12, 7, 12, -1, 7, 12, 19, -1, 15, 12], lead: [7, 5, 3, 7], wave: 'sawtooth' },
  { name: 'Fracture', bpm: 150, root: 41, prog: [0, 3, -2, 5], arp: [0, 12, 3, 12, 7, 12, 3, 12, 0, 12, 3, 15, 7, 12, 10, 12], lead: [12, 10, 7, 3], wave: 'square' },
  { name: 'Clockwork', bpm: 132, root: 47, prog: [0, -2, 3, -4], arp: [0, 3, 7, 3, 12, 7, 3, 7, 0, 3, 7, 10, 12, 10, 7, 3], lead: [3, 7, 10, 7], wave: 'triangle' },
  { name: 'Ascent', bpm: 144, root: 40, prog: [0, 3, 5, 7], arp: [0, -1, 12, -1, 7, 12, 15, 12, 0, -1, 12, -1, 7, 12, 19, 15], lead: [0, 5, 7, 12], wave: 'square' },
  { name: 'Tempest', bpm: 160, root: 38, prog: [0, 0, -2, -4], arp: [12, 15, 12, 7, 12, 15, 19, 15, 12, 15, 12, 7, 10, 12, 15, 19], lead: [7, 7, 10, 3], wave: 'sawtooth' },
  { name: 'Afterglow', bpm: 136, root: 42, prog: [0, 5, 3, 7], arp: [0, 7, 12, -1, 10, 7, 12, 15, 0, 7, 12, -1, 8, 12, 15, 12], lead: [12, 8, 7, 3], wave: 'triangle' },
  { name: 'Signal Core', bpm: 152, root: 39, prog: [0, -2, 3, 5], arp: [12, 12, 7, 15, 12, 7, 19, 15, 12, 12, 8, 15, 12, 8, 20, 15], lead: [7, 10, 12, 8], wave: 'square' },
];
// Each song: 4-bar intro, then a 20-bar loop of main part (8), quiet break (4) and a busier second part (8).
function musicStep(n, song) {
  const s = n % 16, bar = Math.floor(n / 16), r = song.root + song.prog[bar % 4];
  const q = bar < 4 ? 0 : (bar - 4) % 20, part = bar < 4 ? 'intro' : q < 8 ? 'A' : q < 12 ? 'break' : 'B';
  const spb = 60 / song.bpm;
  if (part !== 'break' && s % 4 === 0) tone(busM, 150, 0.16, 'sine', 0.5, 40);
  if (part !== 'break' && part !== 'intro' && s % 8 === 4) { noise(busM, 0.12, 0.16); tone(busM, 190, 0.08, 'triangle', 0.15); }
  if (part !== 'intro' && s % 2 === 1) noise(busM, 0.03, 0.05);
  if (s % 4 !== 0 && part !== 'break') tone(busM, hz(r), 0.11, 'sawtooth', 0.09);
  if (s === 0 && part !== 'intro') for (const iv of [12, 15, 19]) tone(busM, hz(r + iv), spb * 3.8, 'triangle', part === 'break' ? 0.06 : 0.03);
  const a = part === 'B' ? song.arp[15 - s] : song.arp[s];
  if (a >= 0 && part !== 'intro' && (part !== 'break' || s % 2 === 0)) tone(busM, hz(r + 24 + a), 0.1, song.wave, 0.045);
  if (part === 'B' && s % 8 === 0) tone(busM, hz(r + 36 + song.lead[(bar + (s ? 2 : 0)) % 4]), spb * 1.6, 'triangle', 0.06);
}
const SFX = {
  jump: () => tone(busS, 330, 0.07, 'square', 0.07, 520),
  ring: () => tone(busS, 660, 0.12, 'triangle', 0.16, 1100),
  pad: () => tone(busS, 400, 0.16, 'triangle', 0.16, 900),
  gate: () => tone(busS, 220, 0.22, 'sawtooth', 0.1, 700),
  blink: () => tone(busS, 900, 0.09, 'sine', 0.16, 200),
  crack: () => noise(busS, 0.1, 0.12),
  coin: () => { tone(busS, 1320, 0.08, 'square', 0.1); tone(busS, 1760, 0.16, 'square', 0.1, 0, 0.07); },
  die: () => { noise(busS, 0.35, 0.35); tone(busS, 140, 0.35, 'sawtooth', 0.2, 35); },
  win: () => [0, 4, 7, 12, 16].forEach((n, i) => tone(busS, hz(69 + n), 0.25, 'triangle', 0.14, 0, i * 0.09)),
  unlock: () => [12, 19, 24].forEach((n, i) => tone(busS, hz(69 + n), 0.18, 'square', 0.08, 0, i * 0.07)),
  key: () => { tone(busS, 880, 0.08, 'triangle', 0.14); tone(busS, 1320, 0.14, 'triangle', 0.12, 1760, 0.06); },
  shield: () => tone(busS, 300, 0.3, 'sine', 0.18, 1200),
  shieldbreak: () => { noise(busS, 0.18, 0.2); tone(busS, 1000, 0.25, 'sine', 0.14, 180); },
  cannon: () => { noise(busS, 0.22, 0.28); tone(busS, 130, 0.3, 'sawtooth', 0.16, 50); },
  snap: () => tone(busS, 520, 0.08, 'square', 0.08, 260),
  phase: () => { tone(busS, 110, 0.5, 'sawtooth', 0.16, 55); tone(busS, 220, 0.4, 'square', 0.08, 880, 0.15); },
  tear: () => tone(busS, 900, 0.15, 'sawtooth', 0.12, 120),
  graze: () => tone(busS, 1500, 0.05, 'square', 0.05),
  switch: () => tone(busS, 500, 0.1, 'square', 0.12, 250),
  orb: () => tone(busS, 600, 0.2, 'triangle', 0.14, 1200),
  slam: () => tone(busS, 300, 0.12, 'sawtooth', 0.12, 60),
  smash: () => { noise(busS, 0.2, 0.25); tone(busS, 180, 0.18, 'square', 0.12, 50); },
  rope: () => tone(busS, 700, 0.1, 'triangle', 0.12, 1000),
  portal: () => tone(busS, 500, 0.25, 'sine', 0.16, 1400),
  slow: () => tone(busS, 900, 0.5, 'sine', 0.12, 200),
  shake: () => tone(busS, 70, 0.45, 'sine', 0.3, 40),
  flash: () => tone(busS, 1900, 0.12, 'sine', 0.08, 2600),
};

// ---------- state ----------
let screen = 'menu', held = false, G = null, ED = null, last = 0;

function ui(html) { if (html && screen !== 'play') recDrop(); $ui.innerHTML = html; const f = $ui.querySelector('[autofocus]'); if (f) f.focus(); }
function hud(html) { $hud.innerHTML = html; }

// ---------- playing ----------
// opts.bot: input string from the solver (watch the bot play); opts.start: state to begin from (editor "test here")
// opts.mode: 'tt' (time trial), 'one' (one life run; opts.run = {ids, i}), 'endless' (opts.run = {seed, n, dist}), 'daily' (opts.date).
// opts.mods: modifiers for newState ({mini, flip, speed, mirror, zen}); opts.hard: the run uses L.hard and counts for the hard mark only.
// from: 'levels' | 'camp' | 'one' | 'editor' | 'shared' (a level opened from a link; never saved) | 'endless' | 'daily'
function startLevel(L, practice, from = 'levels', opts = {}) {
  compile(L);
  const S = opts.start ? clone(opts.start) : newState(L, opts.mods);
  G = { L, practice, from, opts, S, state: 'run', attempts: 1, deaths: 0, cps: [], cpT: 0, acc: 0, timer: 0, lastN: -1, steps: 0, clock: 0,
    rw: [], rwLeft: opts.mods && opts.mods.rewind ? 1 : 0, combo: 0, bestCombo: 0, ck: null, ci: 0,
    parts: [], trail: [[], []], dust: 0, zoom: S.zoom, mir: S.mirror ? -1 : 1, camY: 0, shake: 0, fade: 1, flash: 0 };
  G.camY = camTarget();
  attemptSetup(); comboReset(); recStart();
  screen = 'play'; held = false; document.body.classList.remove('editing'); ui('');
  hud('<button data-a="pause" aria-label="Pause">II</button>' + (G.rwLeft ? '<button data-a="rewind" id="rwBtn" title="Go back 2 seconds (B)" aria-label="Rewind">REWIND 1</button>' : '') +
    (practice ? `<button data-a="cpAdd" title="Checkpoint (${esc(keyName(save.keys.cp))})" aria-label="Add checkpoint">&#9670;+</button><button data-a="cpDel" title="Remove checkpoint (X)" aria-label="Remove checkpoint">&#9670;&minus;</button><button data-a="loop" id="loopBtn" title="Repeat the part between your last checkpoint and here" aria-label="Loop this section">LOOP</button>` : ''));
  cv.focus();
}
const pct = () => clamp(Math.floor(G.S.x / G.L.endX * 100), 0, 100);
// only real runs of saved levels change the save file; zen runs and two-player matches never do
const counts = () => G.from !== 'editor' && G.from !== 'shared' && G.from !== 'challenge' && G.from !== 'race' && G.from !== 'tut' && G.from !== 'seed' && !G.opts.bot && G.opts.mode !== 'duo' && !(G.opts.mods && G.opts.mods.zen);
const MOD_NAMES = { mini: 'MINI', flip: 'FLIP', speed: 'SPEED+1', mirror: 'MIRROR', shield: 'SHIELD', rewind: 'REWIND' };
const modded = () => { const m = G.opts.mods || {}; return Object.keys(MOD_NAMES).some(k => m[k]); };      // no stars, medals, ghost
const ghostable = () => counts() && !G.practice && !G.opts.mode && !modded();      // runs that may become the stored ghost
function camTarget(g = G) {
  const vh = H / g.zoom, lo = G.L.ceil - 48, hi = FLOOR + 60 - vh;
  return lo > hi ? hi : clamp(g.S.b[0].y - vh * 0.55, lo, hi);
}
// Per-attempt setup: the input recording for the ghost, and the ghost of the best run, which is replayed by stepping a second state.
function attemptSetup() {
  G.rec = ghostable() ? [] : null; G.recH = false; G.gh = null;
  const st = peek(G.L.id), tog = G.opts.ghost ? ghostUnpack(G.opts.ghost) : save.ghost && !G.opts.ghosts && !G.practice && !G.opts.start && !G.opts.bot && !modded() ? ghostUnpack(st.ghost) : null;
  if (tog) { G.gh = newState(G.L); G.ghT = tog; G.ghI = 0; }
  G.ghs = Array.isArray(G.opts.ghosts) ? G.opts.ghosts.map((o, k) => ({ S: newState(G.L), T: ghostUnpack(o.g), I: 0, s: o.s, name: o.name, hue: save.hue + 70 * (k + 1) })) : null;     // ghost race
}

// optional video of the current attempt (no sound): the canvas is recorded and a download link appears when you win
let REC = null;
function recDrop() { if (REC) { try { if (REC.mr.state !== 'inactive') REC.mr.stop(); } catch (e) { /* already stopped */ } if (REC.url) URL.revokeObjectURL(REC.url); REC = null; } }
function recStart() {
  recDrop();
  if (!save.rec || !window.MediaRecorder || !cv.captureStream || G.opts.mode === 'duo' || G.opts.bot) return;
  try {
    const mr = new MediaRecorder(cv.captureStream(30), MediaRecorder.isTypeSupported('video/webm') ? { mimeType: 'video/webm' } : undefined), chunks = [];
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.start(1000); REC = { mr, chunks, url: null };
  } catch (e) { REC = null; }
}
function recFinish() {
  const r = REC; if (!r) return;
  r.mr.onstop = () => {
    if (REC !== r || !r.chunks.length) return;
    r.url = URL.createObjectURL(new Blob(r.chunks, { type: 'video/webm' }));
    const row = document.querySelector('#ui .row'); if (row && G && G.state === 'won') { const a = document.createElement('a'); a.href = r.url; a.download = 'pulse-run.webm'; a.className = 'btn'; a.textContent = 'SAVE VIDEO'; a.setAttribute('role', 'button'); row.appendChild(a); }
  };
  try { r.mr.stop(); } catch (e) { REC = null; }
}
function respawn() {
  G.attempts++;
  const cp = G.loop ? G.loop.a : G.practice && G.cps.length ? G.cps[G.cps.length - 1] : null;
  G.S = cp ? clone(cp) : G.opts.start ? clone(G.opts.start) : newState(G.L, G.opts.mods);
  G.steps = cp ? cp.steps : 0;
  if (!G.practice && !cp) G.S.flaw = G.attempts <= 1;      // phantom coins need a run without crashes
  G.state = 'run'; G.acc = 0; G.cpT = 0; G.trail = [[], []]; G.fade = 0.6;
  if (G.S.chase !== null) G.S.chase = Math.min(G.S.chase, G.S.x - CHASE_GAP);      // a checkpoint must not respawn you inside the chaser
  G.lastN = Math.floor(G.S.t * songOf(G.L).bpm / 15);
  attemptSetup(); comboReset(); G.rw = []; recStart();
}
function burst(x, y, hue, n, speed = 300, size = 6, list = G.parts) {
  if (!save.fx) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, v = speed * (0.3 + Math.random());
    list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, max: 0.9, hue, size: size * (0.6 + Math.random()) });
  }
}
const exitLabel = () => ({ editor: 'BACK TO EDITOR', camp: 'MAP', one: 'MENU', wt: 'MENU', seed: 'MENU', shared: 'MENU', challenge: 'MENU', race: 'GHOST RACE', tut: 'TUTORIALS', endless: 'PLAY MENU', daily: 'PLAY MENU', weekly: 'MENU', duo: 'LEVELS' }[G.from] || 'LEVELS');
// events every mode shares (also used by two-player matches, with p = that player's view)
function fxEvent(e, S, p) {
  const b = S.b[0], s = sizeOf(S), at = (h, n, sp) => burst(S.x + s / 2, b.y + s / 2, h, n, sp, 6, p.parts);
  if (SFX[e]) SFX[e]();
  if (e === 'coin') burst(S.x + s, b.y, 48, 10, 200, 6, p.parts);
  if (e === 'coin' && p === G) { G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo); if (G.combo >= 2) toast('Combo x' + G.combo); }
  else if (e === 'ring' || e === 'pad') burst(S.x + s / 2, b.y + s, 55, 8, 180, 6, p.parts);
  else if (e === 'blink' || e === 'snap') at(190, 12, 220);
  else if (e === 'gate') burst(S.x + s, b.y + s / 2, 0, 14, 260, 6, p.parts);
  else if (e === 'key') at(45, 14, 220);
  else if (e === 'shield') at(190, 16, 200);
  else if (e === 'shieldbreak') { at(190, 24, 340); if (save.fx) p.shake = Math.max(p.shake, 0.15); }
  else if (e === 'cannon') at(28, 18, 300);
  else if (e === 'phase') { at(0, 24, 320); if (save.fx) { p.shake = Math.max(p.shake, 0.3); p.flash = 0.35; } if (p === G) { const nb = bossPhases(G.L); toast(S.ph < nb ? 'Boss phase ' + S.ph : 'Boss beaten!'); } }
  else if (e === 'shake' && save.fx) p.shake = 0.4;          // reduced effects: no shake and no flash
  else if (e === 'flash' && save.fx) p.flash = 0.55;
}
function onEvent(e) {
  const S = G.S, s = sizeOf(S), mode = G.opts.mode;
  fxEvent(e, S, G);
  if ((e === 'jump' || e === 'ring') && counts()) { save.totals.jumps++; track('jumps'); }
  if (e === 'die') {
    if (save.fx) for (const body of S.b) (DEATH_FX[save.dfx] || DEATH_FX.shatter)(p => G.parts.push(p), S.x + s / 2, body.y + s / 2, save.hue);
    if (save.fx) G.shake = 0.3;
    if (save.vib && save.fx && navigator.vibrate) navigator.vibrate(60);
    G.deaths++;
    if (counts()) {
      const p = pct();
      save.totals.deaths++; track('deaths');
      if (mode === 'daily') dailyRec(p, 0);
      else if (mode === 'endless') { /* scored in endlessOver */ }
      else if (modded()) { if (G.opts.hard && !G.practice) { const st = stat(G.L.id); st.hb = Math.max(st.hb || 0, p); } }
      else {
      const st = stat(G.L.id), key = G.practice ? 'pbest' : 'best';
      if (p > st[key]) st[key] = p;
      if (!G.practice) {      // where do I die? 20 buckets of 5%
        if (!Array.isArray(st.hist) || st.hist.length !== 20) st.hist = Array(20).fill(0);
        st.hist[Math.min(19, Math.floor(p / 5))]++;
        if (p >= 99) save.totals.close++;
        if (p >= 10) addShards(1);
        addXP(Math.floor(p / 10));
      }
      }
      checkProgress();
    }
    if (mode === 'one') oneOver(); else if (mode === 'endless') endlessOver(); else { G.state = 'dead'; G.timer = G.practice ? 0.45 : 0.7; }
  } else if (e === 'win') {
    if (mode === 'endless') return endlessNext();
    const zen = G.opts.mods && G.opts.mods.zen;
    let extra = '', reward = '', title = G.opts.bot ? 'BOT FINISHED' : G.practice ? 'PRACTICE COMPLETE' : zen ? 'ZEN RUN COMPLETE' : 'LEVEL COMPLETE';
    if (zen) extra = ' &middot; zen mode: nothing was saved';
    else if (G.opts.hard && !G.opts.bot) extra = ' &middot; hard mode: its own mark, no stars or medals';
    else if (modded() && !G.opts.bot) extra = ' &middot; modifiers on: no stars, medals or ghost';
    if (counts() && (mode === 'daily' || modded())) {
      if (!G.practice) { save.totals.wins++; track('wins'); }
      if (mode === 'weekly' && !G.practice && !G.opts.bot && G.opts.week && !save.wk[G.opts.week]) { save.wk[G.opts.week] = true; addShards(30); reward = ' &middot; weekly rule done: +30 shards'; title = 'WEEKLY RULE DONE'; }
      if (mode === 'daily') { title = 'DAILY COMPLETE'; extra = dailyRec(100, S.coins.length); track('coins', S.coins.length); }
      else if (G.opts.hard && !G.practice) {
        const st = stat(G.L.id), first = (st.hb || 0) < 100; st.hb = 100; title = 'HARD MODE CLEARED';
        if (first) { addShards(25); addXP(60); reward = ' &middot; first hard clear! +25 shards, +60 XP'; }
      }
      checkProgress();
    } else if (counts()) {
      const st = stat(G.L.id), first = st.best < 100;
      if (G.practice) { st.pbest = 100; track('pwin'); }
      else {
        st.best = 100; st.coins = [...new Set(st.coins.concat(S.coins))];
        if (!G.deaths) st.flawless = true;
        save.totals.wins++; track('wins'); track('coins', S.coins.length);
        extra = ` &middot; stars ${'&#9733;'.repeat(starsOf(G.L))}${'&#9734;'.repeat(3 - starsOf(G.L))}` + (S.gz.length ? ` &middot; style ${S.gz.length} (best ${Math.max(st.sty || 0, S.gz.length)})` : '');
        st.sty = Math.max(st.sty || 0, S.gz.length);
        const goal = baseLevels().includes(G.L) ? levelGoal(G.L) : null;
        if (goal && !st.gl && goalMet(goal, S)) { st.gl = true; addShards(10); extra += ' &middot; goal done! +10 shards'; }
        else if (goal && !st.gl) extra += ' &middot; goal: ' + esc(goal.text);
        const cb = G.bestCombo >= 2 && S.coins.length >= G.L.coinsTotal ? Math.min(G.bestCombo - 1, 5) : 0;       // a full coin chain pays extra
        const sh = 5 + (first ? 15 : 0) + cb, xp = 40 + (first ? 60 : 0);
        addShards(sh); addXP(xp); reward = ` &middot; +${sh} shards, +${xp} XP` + (cb ? ` (coin chain bonus +${cb})` : '');
        if (ghostable()) {      // keep the run with the most coins; later runs win ties, so the ghost keeps up with you
          const sc = S.coins.length;
          if (typeof st.ghost !== 'string' || sc > (st.gc || 0) || (sc === (st.gc || 0) && G.steps <= (st.gs || 1e9))) {
            const gs = ghostPack(G.rec || []);
            if (gs.length <= 8000) { st.ghost = gs; st.gc = sc; st.gs = G.steps; }
          }
        }
        if (mode === 'tt') {
          const t = Math.round(G.clock * 100) / 100, old = st.medal || 0;
          track('trial');
          if (!st.tt || t < st.tt) st.tt = t;
          const m = medalOf(G.L, st.tt), gain = MEDAL_SHARDS[m] - MEDAL_SHARDS[old];
          extra = ` &middot; time ${fmtTime(t)} &middot; best ${fmtTime(st.tt)} &middot; ${MEDAL_NAMES[m]} medal`;
          if (m > old) { st.medal = m; addShards(gain); reward += ` &middot; new medal! +${gain} shards`; }
        }
        if (mode === 'one') {
          const r = G.opts.run; r.i++; track('olv');
          save.oneBest = Math.max(save.oneBest, r.i * 100);
          title = r.i >= r.ids.length ? 'RUN COMPLETE' : 'LEVEL CLEARED';
        }
      }
      checkProgress();
    }
    if (G.from === 'tut' && !G.opts.bot && Number.isInteger(G.opts.tut)) {      // tutorial mode: mark the lesson and offer the next one
      const t = TUTOR[G.opts.tut]; title = 'LESSON LEARNED';
      if (t && !save.tut.includes(t.id)) { save.tut.push(t.id); checkProgress(); }
      extra = ` &middot; ${save.tut.length} / ${TUTOR.length} mechanics learned`;
    }
    if (G.from === 'race' && G.ghs) {      // ghost race: your place among the ghosts by finishing time
      // a ghost's time is what its replay really did (o.fin), never the number written in its link; one still running is behind you
      const mine = G.steps, done = G.ghs.filter(o => o.fin !== undefined && o.fin < mine), place = 1 + done.length, friends = G.ghs.filter(o => o.name !== 'Your best');
      title = place === 1 ? 'YOU WIN THE RACE' : 'RACE FINISHED';
      extra = ` &middot; place ${place} of ${G.ghs.length + 1} &middot; ` + [{ name: 'You', fin: mine }, ...G.ghs].sort((a, b) => (a.fin === undefined ? 1e9 : a.fin) - (b.fin === undefined ? 1e9 : b.fin))
        .map(o => esc(o.name) + ' ' + (o.fin === undefined ? 'behind' : (o.fin * DT).toFixed(2) + ' s')).join(', ');
      if (place === 1 && friends.length >= 2 && !G.opts.bot) { save.gr++; checkProgress(); }      // Ghost Champion: at least two friends' ghosts
    }
    if (G.from === 'challenge') {      // a friend's ghost: compare the time of this attempt
      const mine = G.steps * DT, theirs = G.opts.ghostSteps * DT;
      extra = ` &middot; you ${mine.toFixed(2)} s, ghost ${theirs.toFixed(2)} s &middot; ${mine < theirs ? 'you beat the ghost!' : 'the ghost was faster'}`;
    }
    let wtMore = false;
    if (mode === 'wt' && !G.opts.bot) {
      const r = G.opts.run; r.total += G.clock; r.i++;
      if (r.i < r.ids.length) { wtMore = true; title = 'LEVEL CLEARED'; extra = ` &middot; trial time so far ${fmtTime(r.total)}`; }
      else {
        const t = Math.round(r.total * 100) / 100, old = save.wt[r.w], rec = !old || t < old; if (rec) save.wt[r.w] = t;
        title = 'WORLD TRIAL COMPLETE'; extra = ` &middot; total ${fmtTime(t)} &middot; ${rec ? 'new best!' : 'best ' + fmtTime(old)}`;
        if (rec && !old && counts()) { addShards(15); reward = ' &middot; first trial: +15 shards'; }
        persist();
      }
    }
    G.state = 'won'; recFinish();
    const r = G.opts.run, more = mode === 'one' && r.i < r.ids.length;
    const next = G.from === 'tut' && G.opts.tut + 1 < TUTOR.length ? `<button data-a="tutPlay" data-i="${G.opts.tut + 1}" autofocus>NEXT LESSON</button>` : G.from === 'camp' && !G.practice && !G.opts.hard ? '<button data-a="campNext" autofocus>NEXT</button>' : more ? '<button data-a="oneNext" autofocus>NEXT LEVEL</button>' : wtMore ? '<button data-a="wtNext" autofocus>NEXT LEVEL</button>' : '';
    ui(`<h1>${title}</h1>
      <p>${esc(G.L.name)} &middot; ${G.attempts} ${G.attempts === 1 ? 'attempt' : 'attempts'} &middot; coins ${S.coins.length} / ${G.L.coinsTotal}${extra}</p>
      ${reward ? `<p>${reward.slice(10)}</p>` : ''}
      <div class="row">${next}<button data-a="retry" ${next ? '' : 'autofocus'}>${mode === 'one' || mode === 'wt' ? 'NEW RUN' : 'PLAY AGAIN'}</button><button class="alt" data-a="exit">${exitLabel()}</button></div>`);
  }
}
// coin combo: every coin of the level in order; passing one without taking it breaks the chain
function comboReset() {
  const L = G.L, ks = coinKeys(L).map(k => ({ k, x: Math.floor(k / 32) * T })).sort((a, b) => a.x - b.x);
  G.ck = ks.map(o => o.x); G.ckKey = ks.map(o => o.k); G.combo = 0; G.bestCombo = 0; G.ci = 0;
  while (G.ci < G.ck.length && G.ck[G.ci] + T + 8 < G.S.x) G.ci++;
}
function addCheckpoint() {
  if (!G || !G.practice || G.state !== 'run') return;
  const c = clone(G.S); c.steps = G.steps;
  G.cps.push(c); if (G.cps.length > 60) G.cps.shift(); G.cpT = 0;
}
// Section loop (practice): repeat the stretch between the last checkpoint (or the start) and where you pressed LOOP.
function loopBack(g) {
  g.loop.reps++; g.S = clone(g.loop.a); g.steps = g.loop.a.steps || 0; g.trail = [[], []]; g.fade = 0.4; g.parts = [];
  g.lastN = Math.floor(g.S.t * songOf(g.L).bpm / 15); stopUser();
  if (g.S.chase !== null) g.S.chase = Math.min(g.S.chase, g.S.x - CHASE_GAP);
  { const sv = G; G = g; comboReset(); G = sv; }
  const b = document.getElementById('loopBtn'); if (b) b.textContent = 'LOOP ' + g.loop.reps;
}
function toggleLoop() {
  if (!G || !G.practice || G.state !== 'run') return;
  if (G.loop) { G.loop = null; const b = document.getElementById('loopBtn'); if (b) { b.textContent = 'LOOP'; b.setAttribute('aria-pressed', 'false'); } return toast('Loop off'); }
  const a = G.cps.length ? clone(G.cps[G.cps.length - 1]) : Object.assign(G.opts.start ? clone(G.opts.start) : newState(G.L, G.opts.mods), { steps: 0 });
  if (G.S.x < a.x + 3 * T) return toast('Play a little further first, then press LOOP');
  G.loop = { a, end: G.S.x, reps: 0 };
  const b = document.getElementById('loopBtn'); if (b) { b.textContent = 'LOOP 0'; b.setAttribute('aria-pressed', 'true'); }
  toast('Looping this section. Press LOOP again to stop');
}
function pause(on) {
  if (!G || (G.state !== 'run' && G.state !== 'paused')) return;
  G.state = on ? 'paused' : 'run'; held = false;
  if (on && counts()) persist();
  ui(on ? `<h2>PAUSED</h2><div class="col"><button data-a="resume" autofocus>RESUME</button><button data-a="retry">RESTART</button>
    ${G.opts.mode === 'duo' ? '<button data-a="duoEnd">END MATCH (FURTHEST WINS)</button>' : ''}
    <button class="alt" data-a="exit">${G.from === 'editor' ? 'BACK TO EDITOR' : 'EXIT'}</button></div>` : '');
  if (!on) { cv.focus(); if (G.opts.mode === 'duo') duoHeld.fill(false); }
}

const inputHeld = () => held || padJ;      // keyboard, pointer or gamepad
function updatePlay(dt) {
  const g = G;
  if (g.state !== 'run' && userSrc) stopUser();
  for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gr === undefined ? 600 : p.gr) * dt; p.life -= dt; if (p.gw) p.size += p.gw * dt; }
  g.parts = g.parts.filter(p => p.life > 0);
  g.shake = Math.max(0, g.shake - dt); g.fade = Math.max(0, g.fade - dt * 2.5); g.flash = Math.max(0, g.flash - dt * 1.5);
  g.zoom += (g.S.zoom - g.zoom) * Math.min(1, dt * 4);
  g.mir += ((g.S.mirror ? -1 : 1) - g.mir) * Math.min(1, dt * 7);
  g.camY += (camTarget() - g.camY) * Math.min(1, dt * 6);
  if (g.state === 'run' || g.state === 'dead') g.clock += dt;      // the time trial clock keeps running through crashes
  if (g.state === 'dead') { g.timer -= dt; if (g.timer <= 0) respawn(); return; }
  if (g.state !== 'run') return;
  if (counts()) { save.totals.time += dt; track('secs', dt); }
  g.acc += dt;
  while (g.acc >= DT && g.state === 'run') {
    g.acc -= DT;
    const S = g.S; S.ev.length = 0;
    const inp = g.opts.bot ? g.opts.bot[Math.floor(g.steps / SOLVE_K)] === '1' : inputHeld();
    if (g.rec && inp !== g.recH) { g.recH = inp; g.rec.push(g.steps); }
    if (g.gh && !g.gh.dead && !g.gh.won) {
      while (g.ghI < g.ghT.length && g.ghT[g.ghI] <= g.steps) g.ghI++;
      step(g.L, g.gh, (g.ghI & 1) === 1); g.gh.ev.length = 0;
    }
    if (g.ghs) for (const o of g.ghs) if (!o.S.dead && !o.S.won) { while (o.I < o.T.length && o.T[o.I] <= g.steps) o.I++; step(g.L, o.S, (o.I & 1) === 1); o.S.ev.length = 0; if (o.S.won) o.fin = g.steps + 1; }
    step(g.L, S, inp);
    g.steps++;
    for (const e of S.ev) onEvent(e);
    if (g.loop && g.state === 'run' && g.S.x >= g.loop.end) loopBack(g);
    if (g.rwLeft && g.state === 'run' && !S.dead && g.steps % 12 === 0) {        // rewind: a snapshot every 50 ms, the last 2.5 s
      g.rw.push({ S: clone(S), steps: g.steps, gh: g.gh ? clone(g.gh) : null, ghI: g.ghI, ghs: g.ghs ? g.ghs.map(o => ({ S: clone(o.S), I: o.I })) : null }); if (g.rw.length > 50) g.rw.shift();
    }
    if (g.ck && g.state === 'run') while (g.ci < g.ck.length && g.ck[g.ci] + T + 8 < S.x) { if (!S.coins.includes(g.ckKey[g.ci])) g.combo = 0; g.ci++; }
  }
  if (g.state !== 'run') return;
  const S = g.S, s = sizeOf(S), song = songOf(g.L), n = Math.floor(S.t * song.bpm / 15);
  if (useUser(g.L)) { if (!userSrc) startUser(S.t); }          // the player's own file replaces the generated music
  else if (n !== g.lastN) { g.lastN = n; musicStep(n, song); }
  S.b.forEach((b, k) => { const tr = g.trail[k]; tr.push({ x: S.x + s / 2, y: b.y + s / 2 }); if (tr.length > 36) tr.shift(); });
  g.dust += dt;
  if (g.dust > 0.04 && save.fx) {
    g.dust = 0;
    for (const b of S.b) {
      if (b.ground && S.mode !== 'wave')
        g.parts.push({ x: S.x, y: b.g > 0 ? b.y + s : b.y, vx: -80 - Math.random() * 80, vy: -b.g * Math.random() * 90, life: 0.35, max: 0.35, hue: save.hue, size: 5 });
      if (save.trail === 2 || b.dash || b.fly)
        g.parts.push({ x: S.x, y: b.y + Math.random() * s, vx: -160, vy: (Math.random() - 0.5) * 120, life: 0.5, max: 0.5, hue: save.hue + Math.random() * 60, size: 5 });
    }
  }
  if (g.practice && !g.loop) {      // automatic checkpoints, only at safe moments (not while a section loops)
    g.cpT += dt;
    if (g.cpT > 1.5 && (S.mode === 'ship' || S.mode === 'wave' || S.mode === 'drift' || S.b.every(b => b.ground))) addCheckpoint();
  }
}

// ---------- drawing ----------
const hsl = (h, l = 60, a = 1) => `hsla(${h}, ${TH.sat}%, ${Math.min(94, l + TH.dl)}%, ${a})`;
function glow(color, blur = 10, width = 2) { ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.lineWidth = width; }

function hueAt(L, x) {
  let i = L.pal || 0, h = HUES[i % HUES.length];
  for (const hx of L.hues || []) {
    if (x < hx) break;
    const next = HUES[++i % HUES.length], k = Math.min(1, (x - hx) / 300);
    h += (next - h) * k;
  }
  return h;
}

// a wooden-looking crate drawn in code, from y0 down h pixels (the caller translates to the cell)
function drawBox(y0, h) {
  ctx.fillStyle = hsl(32, 28); ctx.fillRect(2, y0, T - 4, h); glow(hsl(36, 70), 8, 3); ctx.strokeRect(2, y0, T - 4, h);
  ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(4, y0 + 2); ctx.lineTo(T - 4, y0 + h - 2); ctx.moveTo(T - 4, y0 + 2); ctx.lineTo(4, y0 + h - 2); ctx.stroke();
}
// water cells, and pieces that sit inside a body of water (so the water does not show holes around them)
const wetAt = (L, i, j) => { const at = (a, b) => (L.cols[a] || '')[b], c = at(i, j);
  return c === 'æ' || (!!c && c !== '.' && !SOLIDS.includes(c) && !GATES.includes(c) && (at(i, j + 1) === 'æ' || at(i, j - 1) === 'æ' || (at(i - 1, j) === 'æ' && at(i + 1, j) === 'æ'))); };
// a boss level: phase gates (ß); the last one means the boss is beaten, so a level with n of them has n - 1 phases
const bossPhases = L => Object.values(L.gates || {}).reduce((n, g) => n + g.filter(c => c === 'ß').length, 0);      // not cached: the editor changes levels in place
const GATE_LABEL = { 1: 'SLOW', 2: 'NORMAL', 3: 'FAST', 4: 'TURBO', C: 'CUBE', S: 'SHIP', B: 'BALL', W: 'WAVE', H: 'HOPPER', K: 'BLINK', F: 'FLUTTER',
  m: 'MINI', M: 'BIG', D: 'DUAL', d: 'SOLO', G: 'FLIP UP', g: 'FLIP DOWN', z: 'ZOOM OUT', Z: 'ZOOM IN', R: 'MIRROR', r: 'UNMIRROR',
  P: 'GLIDER', N: 'MAGNET', U: 'WIND UP', V: 'WIND DOWN', w: 'WIND OFF', '(': 'DARK', ')': 'LIGHT', '{': 'CHASER', '}': 'CHASER OFF', L: 'LOW GRAV', X: 'HEAVY', I: 'GRAV NORMAL', 5: 'SLAM', 7: 'ROPE', '<': 'BOUNCE', '/': 'DRIFT', 'þ': 'POGO', 'ð': 'HOOK', 'ß': 'BOSS PHASE', 'ł': 'ELASTIC', 'ŝ': 'SHADOW' };
const gateHue = c => '1234'.includes(c) ? 28 : 'CSBWHKFPN57</þð'.includes(c) ? 130 : 'mM'.includes(c) ? 320 : 'Ddłŝ'.includes(c) ? 200 : c === 'ß' ? 0 : 'zZRr'.includes(c) ? 280 :
  'UVw'.includes(c) ? 170 : '()'.includes(c) ? 240 : '{}'.includes(c) ? 0 : 'LXI'.includes(c) ? 100 : 58;

function drawBackground(bg, cam, hue, pulse, vw = W) {
  ctx.fillStyle = TH.base; ctx.fillRect(0, 0, vw, H);
  const name = BGS[bg || 0];
  if (TH.img && ready(name)) {       // parallax, mirrored every other tile so the seams do not show
    const im = img[name], bw = im.width * H / im.height, scroll = cam * 0.25, first = Math.floor(scroll / bw);
    for (let k = first; k <= first + Math.ceil(vw / bw) + 1; k++) {
      ctx.save();
      if (k % 2) { ctx.translate(k * bw - scroll + bw, 0); ctx.scale(-1, 1); } else ctx.translate(k * bw - scroll, 0);
      ctx.drawImage(im, 0, 0, bw + 1, H);
      ctx.restore();
    }
  }
  ctx.fillStyle = TH.veil; ctx.fillRect(0, 0, vw, H);
  ctx.fillStyle = hsl(hue, 60, pulse * 0.1); ctx.fillRect(0, 0, vw, H);      // pulse with the beat
}

// Colour-blind mode: white stripes (rows of dots for small spikes) over the current path, clipped to it. (x, y) = the cell's corner.
function hatch(x, y, dots) {
  ctx.save(); ctx.clip(); ctx.shadowBlur = 0; ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath();
  if (dots) { for (let a = 14; a < T - 8; a += 9) for (const d of [8, 16]) { ctx.moveTo(x + a + 2, y + T - d); ctx.arc(x + a, y + T - d, 2, 0, 7); } ctx.fill(); }
  else { for (let a = -T; a < T; a += 10) { ctx.moveTo(x + a, y + T); ctx.lineTo(x + a + T, y); } ctx.stroke(); }
  ctx.restore();
}
// Draws the level in world coordinates; the caller has already set the camera transform.
// v = visible area {x, y, w, h}; S = live state (or null in the editor); flip = world is mirrored.
function drawWorld(L, v, t, hue, pulse, S, editing, flip) {
  const line = TH.line || hsl(hue), spike = TH.spike || hsl(hue + 150, 62), bottom = v.y + v.h, cb = save.cb;
  ctx.fillStyle = TH.floor; ctx.fillRect(v.x, FLOOR, v.w, bottom - FLOOR);
  if (L.ceil > v.y) ctx.fillRect(v.x, v.y, v.w, L.ceil - v.y);
  ctx.save(); glow(line, 14);
  ctx.beginPath(); ctx.moveTo(v.x, FLOOR); ctx.lineTo(v.x + v.w, FLOOR); ctx.moveTo(v.x, L.ceil); ctx.lineTo(v.x + v.w, L.ceil); ctx.stroke();
  ctx.shadowBlur = 0; ctx.globalAlpha = 0.25;
  for (let x = Math.floor(v.x / T) * T; x < v.x + v.w + 40; x += T) { ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.lineTo(x - 30, bottom); ctx.stroke(); }
  ctx.restore();

  for (let i = Math.max(0, Math.floor(v.x / T) - 6); i <= Math.floor((v.x + v.w) / T) + 2; i++) {
    const col = L.cols[i] || ''; if (!col && !L.hb[i]) continue;      // an empty column may still carry a mirrored beam
    const x = i * T;
    for (let j = 0; j < col.length; j++) {
      const c = col[j]; if (c === '.') continue;
      let y = FLOOR - (j + 1) * T; const key = i * 32 + j, cx = x + T / 2;
      ctx.save();
      if (c !== 'æ' && wetAt(L, i, j)) { ctx.fillStyle = 'rgba(40, 120, 255, .28)'; ctx.fillRect(x, y, T, T); }     // a spike or coin under water
      if (c === '#' || c === '=' || c === '~' || c === 'f') {
        let dx = 0;
        if (c === '=') y += platOff(t);
        if (c === '~' && !blinkOn(t)) ctx.globalAlpha = 0.16;
        if (c === 'f' && S && S.fall[key] !== undefined) {      // shakes, then drops and fades
          const d = S.t - S.fall[key];
          if (d <= FALL_DELAY) dx = Math.sin(d * 90) * 2;
          else { y += (d - FALL_DELAY) ** 2 * 1600; ctx.globalAlpha = Math.max(0, 1 - (d - FALL_DELAY) * 2.5); }
        }
        ctx.translate(x + dx, y);
        ctx.fillStyle = hsl(hue, c === '#' ? 9 : 16); ctx.fillRect(0, 0, T, T);
        glow(c === '=' ? '#fff' : c === 'f' ? hsl(hue + 40, 70) : line, 8); if (c === '~') ctx.setLineDash([6, 5]);
        ctx.strokeRect(1, 1, T - 2, T - 2);
        ctx.shadowBlur = 0; ctx.globalAlpha *= 0.4;
        if (c === 'f') { ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(24, 24); ctx.lineTo(18, 40); ctx.moveTo(24, 24); ctx.lineTo(40, 14); ctx.stroke(); }
        else ctx.strokeRect(10, 10, T - 20, T - 20);
      } else if ((c === '^' || c === 's') && S && S.used.includes(key)) {     // a spike filled by a box: the box, flattened in the pit
        ctx.translate(x, y); drawBox(T - 14, 14);
      } else if (c === '^' || c === 'v' || c === 's') {
        const base = c === 'v' ? y : y + T, tip = c === 'v' ? y + T - 4 : c === 's' ? y + T - 20 : y + 4, inset = c === 's' ? 12 : 4;
        ctx.beginPath(); ctx.moveTo(x + inset, base); ctx.lineTo(cx, tip); ctx.lineTo(x + T - inset, base); ctx.closePath();
        ctx.fillStyle = hsl(hue + 150, 10); ctx.fill();
        if (cb) hatch(x, y, c === 's');      // colour-blind mode: hazards also carry a pattern
        glow(spike, 10); if (cb) ctx.setLineDash([5, 3]); ctx.stroke();
      } else if (c === 'x') {
        ctx.translate(cx, y + T / 2); ctx.rotate(t * 7);
        ctx.beginPath();
        for (let k = 0; k < 16; k++) { const r = k % 2 ? 13 : 21, a = k * Math.PI / 8; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fillStyle = hsl(hue + 150, 12); ctx.fill(); glow(spike, 10); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.stroke();
        if (cb) { ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.moveTo(12, -12); ctx.lineTo(-12, 12); ctx.stroke(); }
      } else if (c === 'l') {
        ctx.fillStyle = hsl(0, 30); ctx.fillRect(x + 12, y + T - 14, 24, 14); glow(hsl(0, 62), 8); ctx.strokeRect(x + 12, y + T - 14, 24, 14);
      } else if (c === 'j' || c === 'J') {
        const b0 = c === 'j' ? y + T : y, b1 = c === 'j' ? y + T - 12 : y + 12;
        ctx.beginPath(); ctx.moveTo(x + 4, b0); ctx.lineTo(x + 10, b1); ctx.lineTo(x + T - 10, b1); ctx.lineTo(x + T - 4, b0); ctx.closePath();
        ctx.fillStyle = hsl(55, 30); ctx.fill(); glow(hsl(55), 14 + pulse * 10); ctx.stroke();
      } else if (c === 'o' || c === 'q' || c === 'a') {
        const rh = c === 'o' ? 55 : c === 'q' ? 195 : 320, cy = y + T / 2;
        ctx.globalAlpha = S && S.used.includes(key) ? 0.3 : 1; glow(hsl(rh), 14, 3);
        ctx.beginPath(); ctx.arc(cx, cy, 15 + pulse * 4, 0, 7); ctx.stroke();
        ctx.fillStyle = hsl(rh, 80); ctx.shadowBlur = 0; ctx.beginPath();
        if (c === 'o') ctx.arc(cx, cy, 5, 0, 7);
        else if (c === 'q') { ctx.moveTo(cx - 6, cy - 2); ctx.lineTo(cx, cy - 9); ctx.lineTo(cx + 6, cy - 2); ctx.moveTo(cx - 6, cy + 2); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx + 6, cy + 2); }
        else { ctx.moveTo(cx - 7, cy - 7); ctx.lineTo(cx + 1, cy); ctx.lineTo(cx - 7, cy + 7); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy + 7); }
        ctx.fill();
      } else if (c === '*') {
        if (!(S && S.coins.includes(key))) {
          const w = 16 * Math.abs(Math.cos(t * 3));     // spinning coin
          ctx.fillStyle = hsl(45, 55); glow(hsl(45, 75), 12);
          ctx.beginPath(); ctx.ellipse(cx, y + T / 2, Math.max(2, w), 16, 0, 0, 7); ctx.fill(); ctx.stroke();
        }
      } else if (GATES.includes(c)) {
        const gh = gateHue(c), on = !(S && S.used.includes(-i - 1));
        ctx.globalAlpha = on ? 0.85 : 0.25; glow(hsl(gh), 16, 3); ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 40;
        ctx.beginPath(); ctx.moveTo(cx, L.ceil); ctx.lineTo(cx, FLOOR); ctx.stroke();
        ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.translate(cx, y + T / 2); ctx.rotate(-Math.PI / 2); if (flip) ctx.scale(1, -1);
        ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(GATE_LABEL[c]).width;
        ctx.fillStyle = '#0b0524'; ctx.fillRect(-22, -11, tw + 14, 22); ctx.strokeRect(-22, -11, tw + 14, 22);
        ctx.fillStyle = hsl(gh, 75); ctx.fillText(GATE_LABEL[c], -15, 1);
      } else if (c === 'i' || c === 'p' || c === 'A' || c === 'b' || c === '[' || c === ']' || c === 'y' || c === 'e' || c === '+' || c === '-' || c === '9' || c === ':' || c === '"' || c === '\'') {
        const on = !S || isSolid(L, S, i, j), num = (n, nx, ny) => { ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(nx, ny); if (flip) ctx.scale(-1, 1); ctx.fillText(n, 0, 0); ctx.restore(); };
        ctx.translate(x, y);
        if (c === 'i') {            // ice: a pale block with a shine
          ctx.fillStyle = hsl(195, 30); ctx.fillRect(0, 0, T, T); glow(TH.line || hsl(195, 80), 8); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255, 255, 255, .75)'; ctx.beginPath(); ctx.moveTo(8, 20); ctx.lineTo(20, 8); ctx.moveTo(10, 34); ctx.lineTo(34, 10); ctx.stroke();
        } else if (c === 'p') {     // spring: a coil that squashes while it charges under you
          const sq = S ? 12 * Math.max(0, ...S.b.map(b => b.on === 'p' && i >= Math.floor(S.x / T) && i <= Math.floor((S.x + sizeOf(S)) / T) ? Math.min(1, b.stand / SPRING_T) : 0)) : 0;
          ctx.fillStyle = hsl(hue, 9); ctx.fillRect(0, 0, T, T); glow(hsl(100, 65), 8); ctx.strokeRect(1, 1, T - 2, T - 2);
          glow(hsl(100 - sq * 4, 65 + sq * 2), 8 + sq); ctx.beginPath(); for (let k = 0; k <= 6; k++) ctx.lineTo(k % 2 ? T - 10 : 10, 9 + sq + k * (T - 14 - sq) / 6); ctx.stroke();
          ctx.shadowBlur = 0; ctx.fillStyle = hsl(100, 70); ctx.fillRect(4, 2, T - 8, 5);      // top plate stays; the coil compresses and warms up
        } else if (c === '+' || c === '-') {   // conveyor: chevrons that run in the push direction
          const dir = c === '+' ? 1 : -1, bh = c === '+' ? 140 : 10;
          ctx.fillStyle = hsl(bh, 16); ctx.fillRect(0, 0, T, T); glow(hsl(bh, 70), 8); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.shadowBlur = 0; ctx.beginPath();
          const off = ((t * 30 * dir) % 16 + 16) % 16;
          for (let k = -16; k < T + 16; k += 16) { const cx2 = k + off; ctx.moveTo(cx2 - 4 * dir, 14); ctx.lineTo(cx2 + 4 * dir, 24); ctx.lineTo(cx2 - 4 * dir, 34); }
          ctx.save(); ctx.beginPath(); ctx.rect(2, 2, T - 4, T - 4); ctx.clip(); ctx.stroke(); ctx.restore();
        } else if (c === '"' || c === '\'') {  // beat walls: solid only for the right press on the right beat, with a stripe pattern
          const bh = c === '"' ? 300 : 90;
          ctx.globalAlpha = on ? 1 : 0.35;
          if (on) { ctx.fillStyle = hsl(bh, 18); ctx.fillRect(0, 0, T, T); }
          glow(hsl(bh, 70), on ? 10 : 0); if (!on) ctx.setLineDash([2, 6]); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.beginPath();
          for (let k = 8; k < T; k += 8) { ctx.moveTo(k, 6); ctx.lineTo(k, T - 6); if (c === '"') { ctx.moveTo(6, k); ctx.lineTo(T - 6, k); } }
          ctx.stroke();
        } else if (c === '9' || c === ':') {   // barrier (solid until the switch) / bridge (solid after it)
          const bh = c === '9' ? 0 : 175;
          ctx.globalAlpha = on ? 1 : 0.35;
          if (on) { ctx.fillStyle = hsl(bh, 16); ctx.fillRect(0, 0, T, T); }
          glow(hsl(bh, 70), on ? 10 : 0); if (!on) ctx.setLineDash([4, 6]); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(T - 8, T - 8); ctx.moveTo(T - 8, 8); ctx.lineTo(8, T - 8); ctx.stroke();
        } else if (c === 'y' || c === 'e') {   // press-blocks: y is solid while you hold, e while you do not
          const bh = c === 'y' ? 25 : 215;
          ctx.globalAlpha = on ? 1 : 0.4;
          if (on) { ctx.fillStyle = hsl(bh, 18); ctx.fillRect(0, 0, T, T); }
          glow(hsl(bh, 75), on ? 10 : 0); if (!on) ctx.setLineDash([5, 5]); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.beginPath();
          if (c === 'y') { ctx.moveTo(24, 36); ctx.lineTo(24, 12); ctx.moveTo(15, 21); ctx.lineTo(24, 12); ctx.lineTo(33, 21); }
          else { ctx.moveTo(24, 12); ctx.lineTo(24, 36); ctx.moveTo(15, 27); ctx.lineTo(24, 36); ctx.lineTo(33, 27); }
          ctx.stroke();
        } else if (c === 'A' || c === 'b') {   // beat blocks: solid when on, dashed outline when off; A has stripes across, b stripes down
          const bh = c === 'A' ? 330 : 160;
          ctx.globalAlpha = on ? 1 : 0.4;
          if (on) { ctx.fillStyle = hsl(bh, 18); ctx.fillRect(0, 0, T, T); }
          glow(hsl(bh, 70), on ? 10 : 0); if (!on) ctx.setLineDash([5, 5]); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.beginPath();
          for (let k = 12; k < T; k += 12) if (c === 'A') { ctx.moveTo(6, k); ctx.lineTo(T - 6, k); } else { ctx.moveTo(k, 6); ctx.lineTo(k, T - 6); }
          ctx.stroke();
        } else {                    // doors: bars in their key's colour, with its number; faint once the key is taken
          const id = c === '[' ? 1 : 2, kh = id === 1 ? 45 : 190;
          ctx.globalAlpha = on ? 1 : 0.18; ctx.fillStyle = hsl(kh, 12); ctx.fillRect(0, 0, T, T);
          glow(hsl(kh, 65), 8); ctx.strokeRect(1, 1, T - 2, T - 2); ctx.beginPath();
          for (const bx of [10, 38]) { ctx.moveTo(bx, 3); ctx.lineTo(bx, T - 3); } ctx.stroke();
          ctx.fillStyle = '#0b0524'; ctx.beginPath(); ctx.arc(T / 2, T / 2, 10, 0, 7); ctx.fill(); ctx.stroke(); num(id, T / 2, T / 2 + 1);
        }
      } else if (c === 'k' || c === 'n') {     // keys: colour, number and teeth (1 or 2) match their doors
        const id = c === 'k' ? 1 : 2, kh = id === 1 ? 45 : 190, cy = y + T / 2 + Math.sin(t * 4) * 3;
        ctx.globalAlpha = S && S.used.includes(key) ? 0.15 : 1; glow(hsl(kh, 70), 12, 3);
        ctx.beginPath(); ctx.arc(cx - 8, cy, 8, 0, 7); ctx.moveTo(cx, cy); ctx.lineTo(cx + 16, cy);
        for (let k = 0; k < id; k++) { ctx.moveTo(cx + 14 - k * 6, cy); ctx.lineTo(cx + 14 - k * 6, cy + 7); }
        ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(cx - 8, cy + 1); if (flip) ctx.scale(-1, 1); ctx.fillText(id, 0, 0); ctx.restore();
      } else if (c === 'O' || c === 'Q') {     // portals: a ring that spins, orange to enter, blue to leave
        const ph = c === 'O' ? 28 : 200, cy = y + T / 2;
        glow(hsl(ph, 80), 14, 3);
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, 8 + k * 4 + pulse * 2, 21 - k * 3, 0, 0, 7); ctx.stroke(); }
        ctx.shadowBlur = 0; ctx.fillStyle = hsl(ph, 80, 0.5); ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
      } else if (c === '&') {                  // alternative portal exit: violet
        const cy = y + T / 2; glow(hsl(290, 80), 14, 3);
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, 8 + k * 4 + pulse * 2, 21 - k * 3, 0, 0, 7); ctx.stroke(); }
        ctx.shadowBlur = 0; ctx.fillStyle = hsl(290, 80, 0.5); ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
      } else if (c === '|') {                  // speed ramp zone: moving chevrons on a faint band
        ctx.globalAlpha = 0.18; ctx.fillStyle = hsl(30, 80); ctx.fillRect(x, y, T, T); ctx.globalAlpha = 0.8; glow(hsl(30, 80), 6);
        const off = (t * 40) % 16; ctx.beginPath(); for (let k = -16; k < T + 16; k += 16) { ctx.moveTo(x + k + off - 4, y + 14); ctx.lineTo(x + k + off + 4, y + 24); ctx.lineTo(x + k + off - 4, y + 34); } ctx.stroke();
      } else if (c === '`') {                  // timed key: a key with a clock face
        const cy = y + T / 2 + Math.sin(t * 4) * 3;
        ctx.globalAlpha = S && S.used.includes(key) ? 0.15 : 1; glow(hsl(60, 80), 12, 3);
        ctx.beginPath(); ctx.arc(cx - 6, cy, 9, 0, 7); ctx.moveTo(cx - 6, cy); ctx.lineTo(cx - 6, cy - 6); ctx.moveTo(cx - 6, cy); ctx.lineTo(cx - 2, cy + 2); ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 16, cy); ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 14, cy + 7); ctx.stroke();
      } else if (c === 'ç') {                  // pulse coin: solid while the blink phase is on, a dashed outline while it is off
        const on = !S ? blinkOn(t) : blinkOn(S.t);
        if (!(S && S.coins.includes(key))) {
          ctx.globalAlpha = on ? 1 : 0.35; if (!on) ctx.setLineDash([3, 4]); glow(hsl(120, 70), on ? 12 : 0);
          ctx.beginPath(); ctx.arc(cx, y + T / 2, 14, 0, 7); if (on) { ctx.fillStyle = hsl(120, 55, 0.4); ctx.fill(); } ctx.stroke();
        }
      } else if (c === '?') {                  // climbing wall: a block with grip ridges
        ctx.translate(x, y); ctx.fillStyle = hsl(hue, 10); ctx.fillRect(0, 0, T, T); glow(hsl(hue + 40, 60), 8); ctx.strokeRect(1, 1, T - 2, T - 2);
        ctx.shadowBlur = 0; ctx.beginPath(); for (let k = 10; k < T; k += 10) { ctx.moveTo(4, k); ctx.lineTo(T - 4, k - 5); } ctx.stroke();
      } else if (c === '¤') {                  // box (until it is pushed away)
        if (!(S && S.used.includes(key))) { ctx.translate(x, y); drawBox(0, T); }
      } else if (c === 'œ') {                  // orbit node: a ring with its reach drawn faintly
        const gone = S && S.used.includes(key);
        ctx.globalAlpha = gone ? 0.25 : 0.9; glow(hsl(50, 80), 12, 3);
        ctx.beginPath(); ctx.arc(cx, y + T / 2, 9 + pulse * 2, 0, 7); ctx.stroke();
        ctx.globalAlpha *= 0.35; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.arc(cx, y + T / 2, ORB_R, 0, 7); ctx.stroke();
      } else if (c === 'ø') {                  // wall-jump block: a block with upward chevrons on its face
        ctx.translate(x, y); ctx.fillStyle = hsl(hue, 10); ctx.fillRect(0, 0, T, T); glow(hsl(160, 65), 8); ctx.strokeRect(1, 1, T - 2, T - 2);
        ctx.shadowBlur = 0; ctx.beginPath(); for (const k of [16, 32]) { ctx.moveTo(10, k + 6); ctx.lineTo(T / 2, k - 6); ctx.lineTo(T - 10, k + 6); } ctx.stroke();
      } else if (c === 'µ') {                  // laser mirror: a slanted glass plate on a pin
        ctx.globalAlpha = 0.95; glow(hsl(0, 70), 10, 4); ctx.strokeStyle = '#e8f6ff';
        ctx.beginPath(); ctx.moveTo(x + 8, y + T - 8); ctx.lineTo(x + T - 8, y + 8); ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = hsl(0, 70); ctx.beginPath(); ctx.arc(cx, y + T / 2, 4, 0, 7); ctx.stroke();
      } else if (c === 'æ') {                  // water: a see-through blue cell, with a moving surface line on the top cell
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(40, 120, 255, .28)'; ctx.fillRect(x, y, T, T);
        if (!wetAt(L, i, j + 1)) {
          ctx.strokeStyle = 'rgba(150, 210, 255, .85)'; ctx.lineWidth = 2; ctx.beginPath();
          for (let k = 0; k <= T; k += 6) ctx.lineTo(x + k, y + 3 + Math.sin((x + k) / 14 + t * 3) * 2); ctx.stroke();
        }
      } else if (c === '\\') {                 // phantom coin: a see-through coin that is only real while you have not crashed
        const real = !S || S.flaw, w = 16 * Math.abs(Math.cos(t * 3));
        if (!(S && S.coins.includes(key))) {
          ctx.globalAlpha = real ? 0.85 : 0.3; if (!real) ctx.setLineDash([3, 4]); glow(hsl(190, 75), 12);
          ctx.beginPath(); ctx.ellipse(cx, y + T / 2, Math.max(2, w), 16, 0, 0, 7); ctx.stroke();
        }
      } else if (c === '0' || c === ',') {     // switch (a button) / speed orb (a ring that glows)
        const gone = S && S.used.includes(key);
        if (c === '0') {
          ctx.globalAlpha = gone ? 0.5 : 1; glow(hsl(50, 75), 10, 3); ctx.fillStyle = hsl(50, 40);
          ctx.fillRect(cx - 14, y + T - 12 + (gone ? 5 : 0), 28, gone ? 6 : 11); ctx.strokeRect(cx - 14, y + T - 12 + (gone ? 5 : 0), 28, gone ? 6 : 11);
        } else {
          ctx.globalAlpha = gone ? 0.15 : 1; glow(hsl(30, 85), 14, 3);
          ctx.beginPath(); ctx.arc(cx, y + T / 2, 13 + pulse * 3, 0, 7); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx - 6, y + T / 2 - 6); ctx.lineTo(cx + 2, y + T / 2); ctx.lineTo(cx - 6, y + T / 2 + 6); ctx.moveTo(cx, y + T / 2 - 6); ctx.lineTo(cx + 8, y + T / 2); ctx.lineTo(cx, y + T / 2 + 6); ctx.stroke();
        }
      } else if (c === ';') {                  // patrol: a spiked ball on a faint track
        const py = y + T / 2 + Math.sin(t * 2.2 + i) * T * 1.3;
        ctx.globalAlpha = 0.25; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(cx, y + T / 2 - T * 1.3); ctx.lineTo(cx, y + T / 2 + T * 1.3); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1; glow(hsl(0, 75), 12, 3); ctx.fillStyle = hsl(0, 30);
        ctx.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? 12 : 19; ctx.lineTo(cx + Math.cos(a + t * 2) * r, py + Math.sin(a + t * 2) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
        if (cb) { ctx.shadowBlur = 0; ctx.strokeStyle = '#000'; ctx.setLineDash([3, 3]); ctx.stroke(); }
      } else if (c === '_') {                  // rotating laser: a bar around a hub
        const a = t * 1.8 + i, R = ROT_R;
        ctx.globalAlpha = 1; glow(hsl(0, 75), 14, 3); ctx.lineWidth = 6; ctx.strokeStyle = hsl(0, 75);
        ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * R, y + T / 2 - Math.sin(a) * R); ctx.lineTo(cx + Math.cos(a) * R, y + T / 2 + Math.sin(a) * R); ctx.stroke();
        if (cb) { ctx.shadowBlur = 0; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.setLineDash([5, 7]); ctx.stroke(); }
        ctx.setLineDash([]); ctx.lineWidth = 3; ctx.fillStyle = '#0b0524'; ctx.strokeStyle = hsl(0, 75); ctx.beginPath(); ctx.arc(cx, y + T / 2, 9, 0, 7); ctx.fill(); ctx.stroke();
      } else if (c === '6') {                  // frail block: a cracked lid
        const on = !S || isSolid(L, S, i, j);
        if (on) {
          ctx.translate(x, y); ctx.fillStyle = hsl(30, 14); ctx.fillRect(0, 0, T, T); glow(hsl(30, 55), 8); ctx.strokeRect(1, 1, T - 2, T - 2);
          ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(20, 18); ctx.lineTo(14, 26); ctx.lineTo(26, 46); ctx.moveTo(20, 18); ctx.lineTo(36, 22); ctx.moveTo(38, 2); ctx.lineTo(30, 14); ctx.stroke();
        }
      } else if (c === '8') {                  // swing node: a post with a ring
        ctx.globalAlpha = 0.9; glow(hsl(hue + 100, 75), 12, 3);
        ctx.beginPath(); ctx.arc(cx, y + T / 2, 10 + pulse * 2, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, y + T / 2, 3, 0, 7); ctx.fillStyle = hsl(hue + 100, 75); ctx.fill();
      } else if (c === 'T') {                  // time crystal: a pale diamond with a clock hand
        const cy = y + T / 2 + Math.sin(t * 3) * 3;
        ctx.globalAlpha = S && S.used.includes(key) ? 0.15 : 1; glow(hsl(170, 75), 14, 3);
        ctx.beginPath(); ctx.moveTo(cx, cy - 17); ctx.lineTo(cx + 12, cy); ctx.lineTo(cx, cy + 17); ctx.lineTo(cx - 12, cy); ctx.closePath(); ctx.fillStyle = hsl(170, 60, 0.25); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 8); ctx.moveTo(cx, cy); ctx.lineTo(cx + 6, cy + 3); ctx.stroke();
      } else if (c === '@') {                  // shield pickup: a bubble with a crest
        const cy = y + T / 2;
        ctx.globalAlpha = S && S.used.includes(key) ? 0.15 : 1; glow(hsl(190, 75), 14, 3);
        ctx.beginPath(); ctx.arc(cx, cy, 15 + pulse * 3, 0, 7); ctx.fillStyle = hsl(190, 60, 0.25); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 7, cy - 7); ctx.lineTo(cx + 7, cy - 7); ctx.lineTo(cx + 7, cy + 1); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 7, cy + 1); ctx.closePath(); ctx.stroke();
      } else if (c === 'u') {                  // cannon: a barrel on a dome, aimed up and forward
        ctx.translate(cx, y + T); ctx.fillStyle = hsl(28, 20); glow(hsl(28, 70), 10, 3);
        ctx.save(); ctx.translate(0, -12); ctx.rotate(Math.PI / 4); ctx.fillRect(-7, -32, 14, 30); ctx.strokeRect(-7, -32, 14, 30); ctx.restore();
        ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (c === '!') {                  // light (decoration)
        const gr = ctx.createRadialGradient(cx, y + 12, 2, cx, y + 12, 44);
        gr.addColorStop(0, hsl(50, 75, 0.45 + pulse * 0.3)); gr.addColorStop(1, hsl(50, 75, 0)); ctx.fillStyle = gr; ctx.fillRect(x - 24, y - 32, T + 48, 88);
        ctx.strokeStyle = hsl(50, 35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, y + T); ctx.lineTo(cx, y + 16); ctx.stroke();
        ctx.fillStyle = hsl(50, 85); ctx.beginPath(); ctx.arc(cx, y + 12, 6, 0, 7); ctx.fill();
      } else if (c === '>' || c === 't' || c === 'Y') {   // arrows (decoration)
        ctx.translate(cx, y + T / 2); ctx.rotate(c === '>' ? 0 : c === 't' ? -Math.PI / 2 : Math.PI / 2);
        ctx.globalAlpha = 0.5 + pulse * 0.4; glow(hsl(hue + 60, 70), 10, 4); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-14, -11); ctx.lineTo(0, 0); ctx.lineTo(-14, 11); ctx.moveTo(0, -11); ctx.lineTo(14, 0); ctx.lineTo(0, 11); ctx.stroke();
      } else if ((c === '%' || c === '$') && editing) {   // triggers are invisible in play
        ctx.fillStyle = 'rgba(0, 0, 0, .6)'; ctx.fillRect(x + 2, y + 12, T - 4, 24); ctx.strokeStyle = c === '%' ? '#ff9b3e' : '#fff'; ctx.setLineDash([3, 3]); ctx.strokeRect(x + 2, y + 12, T - 4, 24);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c === '%' ? 'SHAKE' : 'FLASH', cx, y + T / 2);
      } else if (c === 'c') {
        if (ready('crystal')) { ctx.globalAlpha = 0.8; ctx.drawImage(img.crystal, x - 24, y + T - 104, 96, 107); }
      } else if (c === 'E') {
        if (ready('portal')) ctx.drawImage(img.portal, x - 50, y + T - 225, 148, 230);
        if (editing) { ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.fillText('FINISH', x, y + 12); }
      } else if (c === 'h' && editing) {
        ctx.fillStyle = hsl(hueAt(L, i * T + 300)); ctx.fillRect(x + 14, y + 14, 20, 20);
        ctx.strokeStyle = '#fff'; ctx.strokeRect(x + 14, y + 14, 20, 20);
      }
      ctx.restore();
    }
    for (const [j, k] of L.lasers[i] || []) {        // laser beams
      const y0 = FLOOR - k * T, y1 = FLOOR - (j + 1) * T;
      ctx.save();
      if (laserOn(t, i)) {
        ctx.fillStyle = hsl(0, 75); ctx.shadowColor = hsl(0, 60); ctx.shadowBlur = 16; ctx.fillRect(x + 20, y0, 8, y1 - y0);
        if (cb) { ctx.shadowBlur = 0; ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.moveTo(x + 24, y0); ctx.lineTo(x + 24, y1); ctx.stroke(); }
      }
      else { ctx.strokeStyle = hsl(0, 60, 0.35); ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.moveTo(x + 24, y0); ctx.lineTo(x + 24, y1); ctx.stroke(); }
      ctx.restore();
    }
    for (const [k, src] of L.hb[i] || []) {          // beams turned sideways by a mirror
      const yc = FLOOR - (k + 0.5) * T, x0 = src === i - 1 ? x - T / 2 : x;
      ctx.save();
      if (laserOn(t, src)) {
        ctx.fillStyle = hsl(0, 75); ctx.shadowColor = hsl(0, 60); ctx.shadowBlur = 16; ctx.fillRect(x0, yc - 4, x + T - x0, 8);
        if (cb) { ctx.shadowBlur = 0; ctx.strokeStyle = '#000'; ctx.lineWidth = 8; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x + T, yc); ctx.stroke(); }
      } else { ctx.strokeStyle = hsl(0, 60, 0.35); ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x + T, yc); ctx.stroke(); }
      ctx.restore();
    }
  }
  // level texts (hints): always canvas text, never HTML; kept readable when the world is mirrored
  ctx.save(); ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const tx of L.texts || []) {
    const x = tx.i * T, y = FLOOR - tx.j * T - T / 2, s = String(tx.text).slice(0, 60);
    if (x > v.x + v.w || x < v.x - 900) continue;
    ctx.save();
    if (flip) { const mx = x + ctx.measureText(s).width / 2; ctx.translate(mx, 0); ctx.scale(-1, 1); ctx.translate(-mx, 0); }
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5, 2, 15, .9)'; ctx.strokeText(s, x, y); ctx.fillStyle = TH.line || '#fff'; ctx.fillText(s, x, y);
    ctx.restore();
    if (editing) { ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(x + 2, y - T / 2 + 2, T - 4, T - 4); ctx.setLineDash([]); }
  }
  ctx.restore();
}

// The cube picture plus the equipped frame and face, drawn in code on any 2D context (the caller sets fill/stroke styles).
function paintCube(c, s, n, frame, face) {
  const base = n === 'crown' ? CHARS[0] : n;
  c.fillRect(-s / 2, -s / 2, s, s);
  if (ready(base)) c.drawImage(img[base], -s / 2, -s / 2, s, s);
  c.strokeRect(-s / 2, -s / 2, s, s);
  c.save(); c.shadowBlur = 0; c.lineWidth = 1;
  if (face && FACES[face]) FACES[face](c, s);
  if (frame && FRAMES[frame]) FRAMES[frame](c, s);
  if (n === 'crown') crownArt(c, s);
  c.restore();
}
const drawIcon = s => paintCube(ctx, s, CHARS[save.char], save.frm, save.fce);
function drawBody(b, S, hue, t) {
  const s = sizeOf(S), col = hsl(hue), m = S.mode;
  ctx.save(); ctx.translate(S.x + s / 2, b.y + s / 2);
  const rp = b.rope || b.hk;
  if (rp) {                          // the rope and its anchor
    ctx.save(); ctx.strokeStyle = hsl(hue, 80); ctx.lineWidth = 3; ctx.shadowBlur = 0;
    const rx = rp.ax - (S.x + s / 2), ry = rp.ay - (b.y + s / 2);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rx, ry); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, 7); ctx.fillStyle = hsl(hue, 80); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#0b0620'; glow(col, 12);
  if (b.dash || b.fly) {      // speed lines while dashing or flying from a cannon
    ctx.save(); ctx.globalAlpha = 0.6;
    for (const o of [-s * 0.3, 0, s * 0.3]) { ctx.beginPath(); ctx.moveTo(-s * 0.6, o); ctx.lineTo(-s * 1.5, o); ctx.stroke(); }
    ctx.restore();
  }
  if (m === 'ship') {
    ctx.rotate(b.vy / SHIP_MAX * 0.45); if (b.g < 0) ctx.scale(1, -1);
    ctx.beginPath(); ctx.moveTo(-s * 0.75, 0); ctx.lineTo(s * 0.85, s * 0.2); ctx.lineTo(s * 0.45, s * 0.5); ctx.lineTo(-s * 0.6, s * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.translate(-s * 0.02, -s * 0.2); drawIcon(s * 0.6);
  } else if (m === 'ball') {
    ctx.rotate(b.rot * Math.PI / 180);
    ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 7); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip(); ctx.shadowBlur = 0;
    if (ready('ball')) { const w = img.ball.width, h = img.ball.height; ctx.drawImage(img.ball, w * 0.1, h * 0.1, w * 0.8, h * 0.8, -s / 2, -s / 2, s, s); }
    ctx.restore(); ctx.shadowBlur = 0; drawIcon(s * 0.46);
  } else if (m === 'wave') {
    ctx.rotate(Math.atan2(b.vy, SPEED * S.speed));
    ctx.beginPath(); ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(s / 2, 0); ctx.lineTo(-s / 2, s / 2); ctx.lineTo(-s / 4, 0); ctx.closePath();
    ctx.fillStyle = hsl(hue, 25); ctx.fill(); ctx.stroke();
  } else {
    if (b.g < 0) ctx.scale(1, -1);
    if (m === 'hopper') {            // little spring legs that stretch in the air
      const leg = b.ground ? 5 : 12;
      ctx.beginPath();
      for (const o of [-s * 0.28, s * 0.28]) { ctx.moveTo(o, s * 0.3); ctx.lineTo(o - 4, s * 0.3 + leg); ctx.lineTo(o + 5, s * 0.3 + leg + 3); }
      ctx.stroke(); ctx.translate(0, -6); drawIcon(s * 0.82);
    } else if (m === 'flutter') {    // two flapping wings
      const flap = Math.sin(t * 22) * s * 0.25;
      ctx.beginPath();
      for (const d of [-1, 1]) { ctx.moveTo(d * s * 0.4, 0); ctx.lineTo(d * s * 0.95, -s * 0.2 + flap); ctx.lineTo(d * s * 0.4, s * 0.25); }
      ctx.stroke(); ctx.rotate(clamp(b.vy / 2500, -0.3, 0.3)); drawIcon(s * 0.8);
    } else if (m === 'glider') {     // a paper wing that tilts with the sink rate
      ctx.rotate(clamp(b.vy * b.g / 1600, -0.35, 0.45));
      ctx.beginPath(); ctx.moveTo(-s * 0.95, -s * 0.1); ctx.lineTo(s * 0.75, -s * 0.2); ctx.lineTo(-s * 0.45, -s * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.95, -s * 0.1); ctx.lineTo(-s * 0.2, -s * 0.3); ctx.stroke();
      ctx.translate(0, s * 0.12); drawIcon(s * 0.62);
    } else if (m === 'magnet') {     // a horseshoe whose poles face the surface it sticks to
      ctx.save(); ctx.lineWidth = s * 0.16; ctx.shadowBlur = 0;
      ctx.strokeStyle = hsl(0, 55); ctx.beginPath(); ctx.moveTo(-s * 0.55, s * 0.25); ctx.lineTo(-s * 0.55, 0); ctx.arc(0, 0, s * 0.55, Math.PI, 0); ctx.lineTo(s * 0.55, s * 0.25); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.beginPath(); for (const d of [-1, 1]) { ctx.moveTo(d * s * 0.55, s * 0.25); ctx.lineTo(d * s * 0.55, s * 0.5); } ctx.stroke();
      ctx.restore(); drawIcon(s * 0.6);
    } else if (m === 'slam') {       // two chevrons that point down, longer streaks while diving
      ctx.save(); ctx.shadowBlur = 0; ctx.beginPath();
      for (const o of [0, 9]) { ctx.moveTo(-9, s / 2 + 4 + o); ctx.lineTo(0, s / 2 + 12 + o); ctx.lineTo(9, s / 2 + 4 + o); }
      if (b.slam) for (const d of [-14, 0, 14]) { ctx.moveTo(d, -s / 2 - 4); ctx.lineTo(d, -s / 2 - 26); }
      ctx.stroke(); ctx.restore(); ctx.rotate(b.rot * Math.PI / 180); drawIcon(s);
    } else if (m === 'bounce') {     // a spring under the cube that squashes on landing
      ctx.save(); ctx.shadowBlur = 0; ctx.beginPath(); for (let k = 0; k <= 4; k++) ctx.lineTo(k % 2 ? -9 : 9, s / 2 + k * (b.ground ? 2 : 4)); ctx.stroke(); ctx.restore();
      ctx.rotate(b.rot * Math.PI / 180); drawIcon(s);
    } else if (m === 'drift') {      // fins that tilt with the vertical speed
      ctx.save(); ctx.shadowBlur = 0; ctx.rotate(clamp(b.vy / 1500, -0.5, 0.5)); ctx.beginPath(); ctx.moveTo(-s * 0.5, -4); ctx.lineTo(-s * 0.95, -s * 0.35); ctx.moveTo(-s * 0.5, 4); ctx.lineTo(-s * 0.95, s * 0.35); ctx.stroke(); ctx.restore();
      drawIcon(s * 0.9);
    } else if (m === 'rope') {       // a small hook on top
      ctx.save(); ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(0, -s / 2 - 5, 5, Math.PI * 0.2, Math.PI * 1.8); ctx.stroke(); ctx.restore();
      ctx.rotate(b.rot * Math.PI / 180); drawIcon(s);
    } else if (m === 'blink') {      // a diamond frame around the cube
      ctx.save(); ctx.rotate(Math.PI / 4); ctx.strokeRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84); ctx.restore();
      drawIcon(s * 0.56);
    } else { ctx.rotate(b.rot * Math.PI / 180); drawIcon(s); }
  }
  ctx.restore();
}

// One player's view of the level, drawn into 0..vw x 0..H (vw = W normally, 2 * W for a half of the two-player split screen).
// g = the view: G itself, or one player of a two-player match (same field names: S, zoom, camY, mir, shake, flash, trail, parts, cps, gh).
function drawScene(g, vw, dead) {
  const S = g.S, L = G.L, song = songOf(L), s = sizeOf(S);
  const pulse = G.state === 'run' && save.fx ? (1 - (S.t * song.bpm / 60) % 1) ** 2 : 0, hue = hueAt(L, S.x);
  const z = g.zoom, v = { x: S.x - PX, y: g.camY, w: vw / z, h: H / z };
  drawBackground(L.bg, v.x, hue, pulse, vw);
  ctx.save();
  if (g.shake > 0 && save.fx) ctx.translate((Math.random() - 0.5) * 40 * g.shake, (Math.random() - 0.5) * 40 * g.shake);
  ctx.translate(vw / 2, 0); ctx.scale(g.mir || 0.001, 1); ctx.translate(-vw / 2, 0);      // mirror gates flip the whole world
  ctx.scale(z, z); ctx.translate(-v.x, -v.y);
  drawWorld(L, v, S.t, hue, pulse, S, false, g.mir < 0);

  if (S.chase !== null) {        // the chaser wall: a toothed edge (shape, not colour alone) and a dark band behind it
    const cx = S.chase, red = TH.spike || hsl(0, 62);
    ctx.save(); ctx.fillStyle = hsl(0, 20, 0.55); ctx.fillRect(v.x - 10, L.ceil, cx - v.x + 10, FLOOR - L.ceil);
    ctx.beginPath(); ctx.moveTo(cx - 24, L.ceil);
    for (let y = L.ceil, k = 0; y < FLOOR; y += 24, k++) { ctx.lineTo(cx + (k % 2 ? 0 : 16), y + 12); ctx.lineTo(cx, y + 24); }
    ctx.lineTo(cx - 24, FLOOR); ctx.closePath(); ctx.fillStyle = hsl(0, 30); ctx.fill(); glow(red, 14, 3); ctx.stroke();

    ctx.restore();
  }
  for (const cp of g.cps) {       // practice checkpoints
    ctx.save(); ctx.translate(cp.x + 22, cp.b[0].y + 22); ctx.rotate(Math.PI / 4); glow('#7dff5a', 10); ctx.strokeRect(-7, -7, 14, 14); ctx.restore();
  }
  if (g.gh && !g.gh.dead && !g.gh.won && !dead) {       // ghost of your best run
    ctx.save(); ctx.globalAlpha = 0.32;
    g.gh.b.forEach(b => drawBody(b, g.gh, save.hue + 120, g.gh.t));
    ctx.restore();
  }
  if (S.pb) { ctx.save(); ctx.translate(S.pb.x, FLOOR - (S.pb.j + 1) * T); drawBox(0, T); ctx.restore(); }      // the box you are pushing
  if (!dead) for (const b of S.b) if (b.orb) {          // orbit: a tether to the node
    ctx.save(); glow(hsl(50, 80), 10, 2); ctx.beginPath(); ctx.moveTo(b.orb.cx, b.orb.cy); ctx.lineTo(S.x + s / 2, b.y + s / 2); ctx.stroke(); ctx.restore();
  }
  if (g.ghs && !dead) for (const o of g.ghs) {          // ghost race: every friend's run, with a name tag
    if (o.S.dead || o.S.won) continue;
    ctx.save(); ctx.globalAlpha = 0.38; o.S.b.forEach(b => drawBody(b, o.S, o.hue, o.S.t));
    ctx.globalAlpha = 0.8; ctx.fillStyle = hsl(o.hue, 75); ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(o.S.x + 22, o.S.b[0].y - 10); if (g.mir < 0) ctx.scale(-1, 1); ctx.fillText(o.name, 0, 0); ctx.restore(); ctx.restore();
  }
  if (!dead && S.teth && S.b.length > 1) {      // elastic link: a zigzag cord, red when it is close to snapping
    const a = S.b[0], c2 = S.b[1], d = Math.abs(c2.y - a.y), x0 = S.x + s / 2, n = 10;
    ctx.save(); glow(d > ELAS_SNAP * 0.8 ? hsl(0, 75) : hsl(200, 70), 10, 3); ctx.beginPath();
    for (let q = 0; q <= n; q++) ctx.lineTo(x0 + (q % 2 ? 8 : -8) * (q && q < n ? Math.max(0.2, 1 - d / ELAS_SNAP) : 0), a.y + s / 2 + (c2.y - a.y) * q / n);
    ctx.stroke(); ctx.restore();
  }
  if (!dead) S.b.forEach((b, k) => {
    if (b.sh) { ctx.save(); ctx.globalAlpha = 0.55; drawBody(b, S, 260, S.t); ctx.restore(); return; }     // the shadow: a dim violet copy
    const bh = (g.hue === undefined ? save.hue : g.hue) + k * 180, tr = g.trail[k], always = S.mode === 'ship' || S.mode === 'wave';
    if ((always || save.trail === 1 || save.trail === 3 || save.trail === 4) && tr.length > 1) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = S.mode === 'wave' ? 6 : 3;
      for (let n = 1; n < tr.length; n++) {
        if (save.trail === 4) ctx.lineWidth = 2 + 14 * n / tr.length;      // comet: a tail that widens toward the cube
        ctx.strokeStyle = save.trail === 3 ? hsl(n * 10 + S.t * 200, 60, n / tr.length) : hsl(bh, 60, 0.7 * n / tr.length);
        ctx.beginPath(); ctx.moveTo(tr[n - 1].x, tr[n - 1].y); ctx.lineTo(tr[n].x, tr[n].y); ctx.stroke();
      }
      ctx.restore();
    }
    drawBody(b, S, bh, S.t);
    if (S.shield || S.inv > 0) {      // shield aura; it blinks during the short invulnerability after a hit
      if (S.inv > 0 && Math.floor(S.inv * 16) % 2) return;
      ctx.save(); glow(hsl(190, 75), 16, 3); ctx.setLineDash(S.shield ? [] : [6, 6]);
      ctx.beginPath(); ctx.arc(S.x + s / 2, b.y + s / 2, s * 0.85 + (save.fx ? Math.sin(S.t * 8) * 2 : 0), 0, 7); ctx.stroke(); ctx.restore();
    }
  });
  for (const p of g.parts) {
    const a = Math.max(0, p.life / p.max);
    if (p.k === 'ring') { ctx.strokeStyle = hsl(p.hue, 65, a); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.stroke(); }
    else if (p.k === 'puff') { ctx.fillStyle = `rgba(175, 175, 200, ${a * 0.5})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = hsl(p.hue, p.hue ? 65 : 100, a); ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
  }
  ctx.restore();

  const nb = bossPhases(L);
  if (nb && S.ph > 0 && S.ph < nb) {      // the boss: a big eye at the right edge that watches you; its colour is the phase
    const eh = [0, 30, 280, 160][(S.ph - 1) % 4], ex = W - 110, ey = 150 + Math.sin(S.t * 1.7) * 30, look = Math.max(-1, Math.min(1, (S.b[0].y - 300) / 200));
    ctx.save(); ctx.globalAlpha = 0.85; glow(hsl(eh, 75), 24, 4); ctx.fillStyle = 'rgba(11, 5, 36, .85)';
    ctx.beginPath(); ctx.ellipse(ex, ey, 70, 44, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hsl(eh, 70); ctx.beginPath(); ctx.arc(ex - 22, ey + look * 18, 20 + (save.fx ? Math.sin(S.t * 6) * 3 : 0), 0, 7); ctx.fill();
    ctx.fillStyle = '#0b0524'; ctx.beginPath(); ctx.arc(ex - 26, ey + look * 18, 8, 0, 7); ctx.fill();
    ctx.restore();
  }

  if (S.wind) {           // wind zone: streaks drifting the way the wind pushes (slower with reduced effects)
    ctx.save(); ctx.strokeStyle = 'rgba(220, 240, 255, .5)'; ctx.lineWidth = 2.5; ctx.beginPath();
    const sp = save.fx ? 700 : 250;
    for (let k = 0; k < 28; k++) {
      const x = (k * 151 + 37) % vw, y = (((k * 97 + S.t * sp * S.wind) % H) + H) % H;
      ctx.moveTo(x, y - 34 * S.wind); ctx.lineTo(x, y); ctx.moveTo(x - 6, y - 9 * S.wind); ctx.lineTo(x, y); ctx.lineTo(x + 6, y - 9 * S.wind);      // arrow heads show the direction
    }
    ctx.stroke(); ctx.restore();
  }
  if (S.dark && !dead) {   // darkness: only a circle around the player stays visible
    const b = S.b[0], px = vw / 2 + ((S.x + s / 2 - v.x) * z - vw / 2) * g.mir, py = (b.y + s / 2 - v.y) * z;
    const gr = ctx.createRadialGradient(px, py, 90, px, py, 220);
    gr.addColorStop(0, 'rgba(2, 1, 8, 0)'); gr.addColorStop(1, 'rgba(2, 1, 8, .96)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, vw, H);
  }
  if (S.chase !== null) {     // the chaser is behind the screen edge: a toothed strip there that grows stronger as it closes in
    const sx = vw / 2 + ((S.chase - v.x) * z - vw / 2) * g.mir;
    if (g.mir > 0 ? sx < 0 : sx > vw) {
      const ex = g.mir > 0 ? 0 : vw, d = g.mir > 0 ? 1 : -1;
      ctx.save(); ctx.globalAlpha = clamp(1 - (S.x - S.chase) / CHASE_MAX, 0.3, 1); ctx.fillStyle = TH.spike || hsl(0, 55); ctx.beginPath(); ctx.moveTo(ex, 0);
      for (let y = 0, k = 0; y < H; y += 24, k++) { ctx.lineTo(ex + d * (k % 2 ? 4 : 18), y + 12); ctx.lineTo(ex + d * 4, y + 24); }
      ctx.lineTo(ex, H); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  if (g.flash > 0 && save.fx) { ctx.fillStyle = `rgba(255, 255, 255, ${g.flash})`; ctx.fillRect(0, 0, vw, H); }
}

function drawPlay() {
  const g = G, S = g.S, L = g.L, hue = hueAt(L, S.x);
  drawScene(g, W, g.state === 'dead');

  // top strip: attempt, progress, coins
  ctx.fillStyle = 'rgba(11, 5, 36, .7)'; ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillText((g.opts.bot ? 'BOT  ' : g.practice ? 'PRACTICE  ' : g.opts.mode === 'tt' ? 'TRIAL  ' : g.opts.mode === 'one' ? 'ONE LIFE  ' : g.opts.mode === 'daily' ? 'DAILY  ' : '') +
    (g.opts.mode === 'endless' ? 'ENDLESS  STRETCH ' + (g.opts.run.n + 1) : 'ATTEMPT ' + g.attempts), 16, 30);
  ctx.fillStyle = 'rgba(255, 255, 255, .15)'; ctx.fillRect(300, 20, 360, 8);
  ctx.fillStyle = g.practice ? '#7dff5a' : hsl(hue); ctx.fillRect(300, 20, 3.6 * pct(), 8);
  ctx.fillStyle = '#fff'; ctx.fillText(pct() + '%', 670, 30);
  if (L.coinsTotal) { ctx.fillStyle = hsl(45, 65); ctx.fillText('COINS ' + S.coins.length + '/' + L.coinsTotal, 730, 30); }
  { const nb = bossPhases(L), rows = [S.gz.length ? 1 : 0, S.kt > 0 ? 1 : 0].reduce((a, b) => a + b, 0);       // extra HUD lines get their own dark strip
    if (rows) { ctx.fillStyle = 'rgba(11, 5, 36, .7)'; ctx.fillRect(720, 44, 200, 6 + rows * 20); }
    if (nb && S.ph > 0) { ctx.fillStyle = 'rgba(11, 5, 36, .7)'; ctx.fillRect(0, 44, 230, 36); } }
  if (S.gz.length) { ctx.fillStyle = hsl(300, 70); ctx.fillText('STYLE ' + S.gz.length, 730, 62); }
  if (S.kt > 0) { ctx.fillStyle = hsl(60, 75); ctx.fillText('KEY ' + S.kt.toFixed(1) + ' s', 730, S.gz.length ? 82 : 62); }
  { const nb = bossPhases(L); if (nb && S.ph > 0) { ctx.fillStyle = hsl(0, 75); ctx.fillText(S.ph < nb ? 'BOSS PHASE ' + S.ph + ' / ' + (nb - 1) : 'BOSS DOWN', 16, 70); } }
  const m = g.opts.mode, mods = g.opts.mods || {}, line2 = [m === 'tt' ? 'TIME ' + fmtTime(g.clock) : m === 'one' ? 'LEVEL ' + (g.opts.run.i + 1) + ' / ' + g.opts.run.ids.length :
    m === 'wt' ? 'TRIAL ' + (g.opts.run.i + 1) + ' / ' + g.opts.run.ids.length + '  ' + fmtTime(g.opts.run.total + g.clock) :
    m === 'endless' ? 'DISTANCE ' + endlessDist() + '  BEST ' + save.endBest : m === 'daily' ? 'DAILY ' + g.opts.date + '  STREAK ' + save.daily.streak : '',
    g.opts.hard ? 'HARD MODE' : modded() ? 'MODS: ' + Object.keys(MOD_NAMES).filter(k => mods[k]).map(k => MOD_NAMES[k]).join(' ') + ' (no stars, medals or ghost)' : '',
    mods.zen ? 'ZEN: you cannot crash, nothing is saved' : ''].filter(Boolean).join('  \u00b7  ');
  if (line2) {
    ctx.fillStyle = 'rgba(11, 5, 36, .7)'; ctx.fillRect(0, 44, ctx.measureText(line2).width + 32, 26); ctx.fillStyle = '#fff'; ctx.fillText(line2, 16, 63);
  }
  if (g.fade > 0 && save.fx) { ctx.fillStyle = `rgba(5, 2, 15, ${g.fade})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- two players on one keyboard ----------
// Both play the same level with their own state; a crash puts that player back at their last automatic checkpoint.
// First to the finish wins (or the furthest run, if the match is ended from the pause menu). Only save.duo (matches started) is saved.
const duoHeld = [false, false], DUO_KEYS = ['W or Space (or tap the top half)', 'Up arrow (or tap the bottom half)'], DUO_HUE = [186, 38];
function startDuo(L) {
  compile(L); save.duo++; persist();
  const mk = k => { const S = newState(L); return { S, cp: clone(S), cpT: 0, acc: 0, dead: false, timer: 0, deaths: 0, best: 0,
    zoom: 1, camY: 0, mir: 1, shake: 0, flash: 0, trail: [[], []], parts: [], cps: [], hue: DUO_HUE[k] }; };
  G = { L, practice: false, from: 'duo', opts: { mode: 'duo' }, state: 'run', P: [mk(0), mk(1)], lastN: -1, attempts: 1, deaths: 0, parts: [] };
  G.S = G.P[0].S; G.P.forEach(p => { p.camY = camTarget(p); });
  duoHeld.fill(false); screen = 'play'; held = false; document.body.classList.remove('editing'); ui('');
  hud('<button data-a="pause" aria-label="Pause">II</button>'); cv.focus();
}
function updateDuo(dt) {
  if (G.state !== 'run') return;
  G.P.forEach((p, k) => {
    for (const q of p.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.gr === undefined ? 600 : q.gr) * dt; q.life -= dt; if (q.gw) q.size += q.gw * dt; }
    p.parts = p.parts.filter(q => q.life > 0);
    p.shake = Math.max(0, p.shake - dt); p.flash = Math.max(0, p.flash - dt * 1.5);
    p.zoom += (p.S.zoom - p.zoom) * Math.min(1, dt * 4); p.mir += ((p.S.mirror ? -1 : 1) - p.mir) * Math.min(1, dt * 7); p.camY += (camTarget(p) - p.camY) * Math.min(1, dt * 6);
    if (p.dead) {
      if ((p.timer -= dt) <= 0) { p.S = clone(p.cp); if (p.S.chase !== null) p.S.chase = Math.min(p.S.chase, p.S.x - CHASE_GAP); p.dead = false; p.trail = [[], []]; p.acc = 0; }
      return;
    }
    p.acc += dt;
    while (p.acc >= DT && !p.dead && G.state === 'run') {
      p.acc -= DT; const S = p.S; S.ev.length = 0;
      step(G.L, S, duoHeld[k] || (k === 0 && padJ));
      for (const e of S.ev) {
        fxEvent(e, S, p);
        if (e === 'die') { p.dead = true; p.timer = 0.6; p.deaths++; if (save.fx) DEATH_FX.shatter(q => p.parts.push(q), S.x + 22, S.b[0].y + 22, p.hue); }
        else if (e === 'win') { p.best = G.L.endX; duoOver(k, 'First to the finish of ' + G.L.name + '.'); }
      }
    }
    const S = p.S, s = sizeOf(S); p.best = Math.max(p.best, S.x);
    S.b.forEach((b, n) => { const tr = p.trail[n]; tr.push({ x: S.x + s / 2, y: b.y + s / 2 }); if (tr.length > 36) tr.shift(); });
    if (!p.dead && (p.cpT += dt) > 1.5 && !S.b.some(b => b.fly) && (S.mode === 'ship' || S.mode === 'wave' || S.mode === 'drift' || S.b.every(b => b.ground))) { p.cp = clone(S); p.cpT = 0; }
  });
  G.S = G.P[0].S;
  if (G.state !== 'run') return;
  const lead = G.P[0].S.x >= G.P[1].S.x ? G.P[0].S : G.P[1].S, song = songOf(G.L), n = Math.floor(lead.t * song.bpm / 15);
  if (n !== G.lastN) { G.lastN = n; musicStep(n, song); }
}
// k = winner, or undefined: the furthest run wins
function duoOver(k, why) {
  const P = G.P, pc = p => clamp(Math.floor(p.best / G.L.endX * 100), 0, 100);
  if (k === undefined) k = pc(P[0]) === pc(P[1]) ? -1 : P[0].best > P[1].best ? 0 : 1;
  G.state = 'won'; duoHeld.fill(false); if (k >= 0) SFX.win();
  ui(`<h1>${k < 0 ? 'A DRAW' : 'PLAYER ' + (k + 1) + ' WINS'}</h1><p>${esc(why)}</p>
    <p>Player 1: furthest ${pc(P[0])}%, ${P[0].deaths} crashes &middot; Player 2: furthest ${pc(P[1])}%, ${P[1].deaths} crashes</p>
    <div class="row"><button data-a="retry" autofocus>REMATCH</button><button class="alt" data-a="exit">LEVELS</button></div>`);
}
function drawDuo() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  G.P.forEach((p, k) => {
    const o = G.P[1 - k], pc = q => clamp(q.S.x / G.L.endX, 0, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(0, k * H / 2, W, H / 2); ctx.clip(); ctx.translate(0, k * H / 2); ctx.scale(0.5, 0.5);
    drawScene(p, W * 2, p.dead);
    ctx.fillStyle = 'rgba(11, 5, 36, .78)'; ctx.fillRect(0, 0, W * 2, 60);
    ctx.font = 'bold 28px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = hsl(p.hue, 65); ctx.fillText('PLAYER ' + (k + 1) + ':  ' + DUO_KEYS[k], 24, 31);
    ctx.fillStyle = 'rgba(255, 255, 255, .15)'; ctx.fillRect(980, 24, 440, 14);
    ctx.fillStyle = hsl(p.hue, 60); ctx.fillRect(980, 24, 440 * pc(p), 14);
    ctx.fillStyle = hsl(o.hue, 65); ctx.fillRect(976 + 440 * pc(o), 14, 8, 34);        // where the other player is
    ctx.fillStyle = '#fff'; ctx.fillText(Math.floor(pc(p) * 100) + '%  crashes ' + p.deaths, 1440, 31);
    ctx.restore();
  });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, H / 2 - 1, W, 2);
}

function drawIdle(t) { drawBackground(Math.floor(t / 12) % BGS.length, t * 60, HUES[0], 0); }   // moving backdrop behind the menus

// ---------- menus ----------
function showMenu() {
  screen = 'menu'; G = null; ED = null; document.body.classList.remove('editing'); hud('');
  const lv = lvOf(save.xp);
  ui(`<h1>PULSE RUNNER</h1><p>Jump to the beat. &nbsp; Level ${lv.lv} &middot; &#9670; ${save.shards} shards</p>
    <div class="col"><button data-a="playHub" autofocus>PLAY</button><button data-a="tutorials">TUTORIAL MODE<small class="blk">${save.tut.length} / ${TUTOR.length} mechanics learned</small></button>
    <div class="row"><button data-a="chars">CHARACTER</button><button data-a="shop">SHOP</button><button data-a="missions">MISSIONS</button></div>
    <div class="row"><button data-a="editorNew">LEVEL EDITOR</button><button data-a="stats">STATS</button><button class="alt" data-a="settings">SETTINGS</button></div></div>
    <p><small>${esc(keyName(save.keys.jump))}, click or tap to jump. Hold to keep jumping. ${esc(keyName(save.keys.pause))} to pause.</small></p>`);
}
function showLevels() {
  screen = 'menu'; G = null; hud('');
  const all = allLevels(), base = baseLevels().length, ex = extraTotals();
  const card = (L, i) => {
    const st = peek(L.id), custom = i >= base, m = medalOf(L, st.tt), lock = !custom && !bonusOpen(L.id) && bonusNeed(L.id);
    if (lock) return `<div class="card"><h3>${esc(L.name)}</h3><small>Bonus level &middot; &#128274; ${esc(lock)}</small></div>`;
    const hardOk = L.hard && st.best >= 100;
    return `<div class="card"><h3>${esc(L.name)}</h3>
      <small>${custom ? (L.rating ? 'Custom level &middot; difficulty ' + L.rating + '/5 (bot estimate)' : 'Custom level &middot; not rated yet (CHECK in the editor)') : 'Difficulty ' + L.diff + '/5 &middot; ' + '&#9733;'.repeat(starsOf(L)) + '&#9734;'.repeat(3 - starsOf(L))}<br>
      Best ${st.best}% &middot; Practice ${st.pbest}% &middot; Coins ${'&#9679;'.repeat(st.coins.length)}${'&#9675;'.repeat(Math.max(0, L.coinsTotal - st.coins.length))}<br>
      ${!custom && levelGoal(L) ? `Goal: ${esc(levelGoal(L).text)} ${st.gl ? '&#10003;' : ''}<br>` : ''}Trial ${st.tt ? fmtTime(st.tt) + ' ' + medalTag(m) : '--'}${L.hard ? ' &middot; Hard ' + (st.hb >= 100 ? '&#10003; cleared' : (st.hb || 0) + '%') : ''}</small>
      <label class="sm">Music ${songSelect(L)}</label>
      <div class="row"><button data-a="play" data-i="${i}" ${i ? '' : 'autofocus'}>PLAY</button><button data-a="practice" data-i="${i}">PRACTICE</button>
      <button data-a="trial" data-i="${i}">TRIAL</button><button data-a="modsMenu" data-i="${i}">MODS</button>
      ${L.hard ? `<button data-a="hard" data-i="${i}" ${hardOk ? '' : 'disabled'} aria-label="Hard mode${hardOk ? '' : ', locked: finish the level first'}">HARD${hardOk ? '' : '<span class="lock">finish first</span>'}</button>` : ''}
      ${custom ? `<button class="alt" data-a="edit" data-i="${i}">EDIT</button>` : ''}</div></div>`;
  };
  const sec = (title, from, to) => to > from ? `<h3>${title}</h3><div class="row">${all.slice(from, to).map((L, k) => card(L, from + k)).join('')}</div>` : '';
  ui(`<h2>FREE PLAY</h2><p>Main levels: &#9733; ${totalStars()} / ${starLevels().length * 3} &nbsp; &#9679; ${totalCoins()} / ${maxCoins()}
    &nbsp;&middot;&nbsp; Extras: &#9733; ${ex.s} / ${ex.ms} &nbsp; &#9679; ${ex.c} / ${ex.mc}</p>
    ${sec('Main levels', 0, LEVELS.length)}${sec('Tutorials, bosses and bonus levels', LEVELS.length, base)}${sec('Your levels', base, all.length)}
    <p><small>Stars: finish the level, collect all 3 coins, finish on the first attempt. Unlocks count the main levels only. TRIAL: a clock that keeps running when you crash; beat the medal times.
    MODS: mini, flip, faster, mirror or zen (no stars, medals or ghost). HARD: a tougher version with its own mark.</small></p>
  <button class="alt" data-a="playHub">BACK</button>`);
}
function pickRow(kind, items, cur, body) {
  return items.map((it, i) => {
    const req = REQ[kind][i], ok = unlocked(req);
    return `<button class="${kind === 'hue' ? 'sw' : 'pick'}" data-a="${kind}" data-i="${i}" aria-pressed="${cur === i}" ${ok ? '' : 'disabled'}
      aria-label="${kind} ${i + 1}${ok ? '' : ', locked: needs ' + reqText(req)}" ${ok ? '' : `title="Needs ${reqText(req)}"`} ${kind === 'hue' ? `style="background:${hsl(it)}"` : ''}>${body(it)}${ok ? '' : `<span class="lock">${req.a ? 'feat' : reqText(req)}</span>`}</button>`;
  }).join('');
}
function showChars() {
  screen = 'menu';
  ui(`<h2>CHOOSE YOUR CUBE</h2><p>&#9733; ${totalStars()} stars &nbsp; &#9679; ${totalCoins()} coins &nbsp; Frames, faces and crash effects are in the SHOP.</p>
    <div class="row">${pickRow('char', CHARS, save.char, n => `<img src="${n === 'crown' ? iconURL('crown', '', '') : 'assets/' + n + '.png'}" alt="">`)}</div>
    <p>Glow colour</p><div class="row">${pickRow('hue', GLOWS, GLOWS.indexOf(save.hue), () => '')}</div>
    <p>Trail</p><div class="row">${pickRow('trail', TRAILS, save.trail, n => `<b class="tr">${n}</b>`)}</div>
    <p><small>Items marked "feat" are earned with an achievement (see STATS).</small></p>
    <button class="alt" data-a="menu" autofocus>DONE</button>`);
}
function showStats() {
  screen = 'menu';
  const t = save.totals, lv = lvOf(save.xp);
  ui(`<h2>STATS</h2>
    <p>Player level ${lv.lv} (${lv.into} / ${lv.need} XP) &middot; &#9670; ${save.shards} shards &middot; Jumps ${t.jumps} &middot; Crashes ${t.deaths} &middot; Levels finished ${t.wins} &middot; Time played ${Math.floor(t.time / 60)} min &middot; &#9733; ${totalStars()} &middot; &#9679; ${totalCoins()}</p>
    <div class="ach">${ACH.map(([id, name, desc, , hidden]) => { const got = save.ach.includes(id);
      return `<div class="${got ? 'got' : ''}"><b>${got ? '&#10003;' : '&#9675;'} ${got || !hidden ? name : '???'}</b><small>${got || !hidden ? desc : 'Hidden achievement'}</small></div>`; }).join('')}</div>
    <div class="row"><button data-a="deaths">WHERE I CRASH</button><button data-a="records">RECORDS</button><button class="alt" data-a="menu" autofocus>BACK</button></div>`);
}
const SET_LABELS = { setFx: 'fx', setVib: 'vib', setCb: 'cb', setGhost: 'ghost', setPort: 'port', setRec: 'rec' };
function showSettings() {
  screen = 'menu'; recDrop();
  const th = Object.keys(THEMES).map(k => `<button data-a="theme" data-i="${k}" aria-pressed="${save.theme === k}">${THEMES[k].name}</button>`).join('');
  ui(`<h2>SETTINGS</h2><div class="col set">
    <label>Music volume <input type="range" id="setMusic" min="0" max="1" step="0.05" value="${save.music}"></label>
    <label>Effects volume <input type="range" id="setSfx" min="0" max="1" step="0.05" value="${save.sfx}"></label>
    <label><input type="checkbox" id="setFx" ${save.fx ? '' : 'checked'}> Reduce visual effects</label>
    <label><input type="checkbox" id="setVib" ${save.vib ? 'checked' : ''}> Vibrate when you crash (phones; off while effects are reduced)</label>
    <label><input type="checkbox" id="setCb" ${save.cb ? 'checked' : ''}> Colour-blind mode (hazards get patterns)</label>
    <label><input type="checkbox" id="setRec" ${save.rec ? 'checked' : ''}> Record a video of each attempt (no sound; a SAVE VIDEO button appears when you win)</label>
    <label><input type="checkbox" id="setPort" ${save.port ? 'checked' : ''}> Let me play with the phone upright (the picture is small; no "rotate your phone" screen)</label>
    <label><input type="checkbox" id="setGhost" ${save.ghost ? 'checked' : ''}> Show the ghost of your best run</label>
    <div class="row">Theme ${th}</div>
    <label>Your own music <input type="file" id="musicFile" accept="audio/*"></label>
    <small>${userAudio ? 'Loaded: ' + esc(userAudio.name) + '. ' : ''}Stays on this device and is never uploaded. It is forgotten when you reload the page; pick it per level in the music list.</small>
    <div class="row"><button data-a="controls">CONTROLS</button><button data-a="dataMenu">SAVE FILE</button><button data-a="fullscreen">FULL SCREEN</button></div>
    <button class="alt" data-a="menu" autofocus>DONE</button></div>`);
}
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'setMusic') save.music = +e.target.value;
  else if (id === 'setSfx') { save.sfx = +e.target.value; audioInit(); setVolumes(); SFX.coin(); }
  else if (id === 'setFx') { save.fx = !e.target.checked; document.body.classList.toggle('calm', !save.fx); }
  else if (SET_LABELS[id]) { save[SET_LABELS[id]] = e.target.checked; if (id === 'setPort') document.body.classList.toggle('port', save.port); }
  else return;
  setVolumes(); persist();
});

// ---------- level editor ----------
const TOOLS = [['#', 'Block'], ['^', 'Spike'], ['v', 'Ceiling spike'], ['s', 'Small spike'], ['x', 'Saw'], ['l', 'Laser'],
  ['=', 'Moving platform'], ['~', 'Blinking block'], ['f', 'Falling platform'],
  ['j', 'Jump pad'], ['J', 'Ceiling pad'], ['o', 'Jump ring'], ['q', 'Gravity ring'], ['a', 'Dash ring'], ['*', 'Coin'],
  ['G', 'Gravity up'], ['g', 'Gravity down'], ['1', 'Slow'], ['2', 'Normal speed'], ['3', 'Fast'], ['4', 'Turbo'],
  ['C', 'Cube'], ['S', 'Ship'], ['B', 'Ball'], ['W', 'Wave'], ['H', 'Hopper'], ['K', 'Blink'], ['F', 'Flutter'],
  ['m', 'Mini'], ['M', 'Big'], ['D', 'Dual'], ['d', 'Solo'], ['z', 'Zoom out'], ['Z', 'Zoom in'], ['R', 'Mirror'], ['r', 'Unmirror'],
  ['h', 'Colour change'], ['c', 'Crystal'], ['E', 'Finish'], ['.', 'Erase'], ['sel', 'Select columns'],
  ['i', 'Ice block'], ['p', 'Spring block'], ['A', 'Beat block A'], ['b', 'Beat block B'], ['[', 'Door 1'], [']', 'Door 2'],
  ['k', 'Key 1'], ['n', 'Key 2'], ['@', 'Shield'], ['T', 'Time crystal'], ['&', 'Portal exit B'], ['|', 'Speed ramp'], ['`', 'Timed key'], ['ç', 'Pulse coin'], ['þ', 'Pogo'], ['ð', 'Hook'], ['"', 'Press-beat wall'], ["'", 'Release-beat wall'], ['?', 'Climbing wall'], ['\\', 'Phantom coin'], ['+', 'Belt forward'], ['-', 'Belt back'], ['0', 'Switch'], ['9', 'Barrier'], [':', 'Bridge'], [';', 'Patrol ball'], [',', 'Speed orb'], ['_', 'Rotating laser'], ['<', 'Bounce'], ['/', 'Drift'], ['6', 'Frail block'], ['8', 'Swing node'], ['ø', 'Wall-jump block'], ['œ', 'Orbit node'], ['¤', 'Box'], ['µ', 'Laser mirror'], ['æ', 'Water'], ['ß', 'Boss phase'], ['ł', 'Elastic link'], ['ŝ', 'Shadow'], ['5', 'Slam'], ['7', 'Rope'], ['O', 'Portal in'], ['Q', 'Portal out'], ['y', 'Hold block'], ['e', 'Release block'], ['L', 'Low gravity'], ['X', 'Heavy gravity'], ['I', 'Normal gravity'], ['u', 'Cannon'], ['P', 'Glider'], ['N', 'Magnet'],
  ['U', 'Wind up'], ['V', 'Wind down'], ['w', 'Wind off'], ['(', 'Dark on'], [')', 'Dark off'], ['{', 'Chaser on'], ['}', 'Chaser off'],
  ['!', 'Light'], ['>', 'Arrow right'], ['t', 'Arrow up'], ['Y', 'Arrow down'], ['%', 'Shake trigger'], ['$', 'Flash trigger'], ['txt', 'Text']];
// palette tabs: which tools each tab shows; Erase, Select and Text are always shown
const TOOL_CATS = [['Blocks', '#=~fipAbye6+-9:?"\'[]øæ¤'], ['Hazards', '^vsxl;_µ'], ['Jumps', 'jJoqau'], ['Items', '*\\çkn`@TOQ&8,0|œ'], ['Modes', 'CSBWHKFPN57</þð'],
  ['Gates', '1234mMDdGgzZRrUVw(){}LXIßłŝ'], ['Decor', 'hc!>tYE'], ['Triggers', '%$']];
const TOOL_ALWAYS = ['.', 'sel', 'txt'];
const bare = L => ({ id: L.id, name: L.name, song: L.song || 0, bg: L.bg || 0, pal: L.pal || 0, rows: L.rows || 9, cols: L.cols.slice(), bpm: L.bpm || undefined,
  texts: L.texts && L.texts.length ? L.texts.map(o => ({ i: o.i, j: o.j, text: o.text })) : undefined, rating: L.rating });

// keep: a previous editor session to return to (after a test run), so undo history and scroll survive
function openEditor(L, keep) {
  ED = keep || { L: L ? bare(L) : { id: 'c' + Date.now(), name: 'My Level', song: 0, bg: 0, pal: 0, rows: 9, cols: [] },
    scroll: -PX, tool: '#', cat: 0, paint: null, undo: [], redo: [], sel: null, clip: null,
    msg: 'Click or drag on the grid to build. Right-click erases.' };
  compile(ED.L); G = null; screen = 'editor'; ui(''); hud(''); document.body.classList.add('editing');
  editorBars();
}
function editorBars() {
  const L = ED.L, opt = (n, cur, names) => names.map((v, i) => `<option value="${i}" ${i === cur ? 'selected' : ''}>${n} ${v}</option>`).join('');
  const btn = (a, label, alt, i) => `<button ${alt ? 'class="alt"' : ''} data-a="${a}" ${i !== undefined ? `data-i="${i}"` : ''}>${label}</button>`;
  document.getElementById('edTop').innerHTML =
    `<input id="edName" maxlength="24" value="${esc(L.name)}" aria-label="Level name">
     <select id="edSong" aria-label="Music">${opt('Music:', L.song, SONGS.map(s => s.name))}</select>
     <select id="edBg" aria-label="Background">${opt('Background', L.bg, ['1', '2', '3', '4', '5', '6'])}</select>
     <select id="edRows" aria-label="Level height">${[9, 12, 15, 18].map(r => `<option value="${r}" ${r === L.rows ? 'selected' : ''}>Height ${r}</option>`).join('')}</select>
     ${btn('edScroll', '&#9664;', 0, -8)}${btn('edScroll', '&#9654;', 0, 8)}${btn('edUndo', 'UNDO')}${btn('edRedo', 'REDO')}${btn('edCopy', 'COPY')}${btn('edPaste', 'PASTE')}
     ${btn('edTest', 'TEST')}${btn('edTestHere', 'TEST HERE')}${btn('edBot', 'WATCH BOT')}${btn('edCheck', 'CHECK')}${btn('edSave', 'SAVE')}
     <button data-a="edBeats" aria-pressed="${!!ED.beats}">BEATS</button>${btn('edTpl', 'BUILT-IN LEVELS')}
     ${btn('edExport', 'EXPORT')}${btn('edShare', 'SHARE LINK')}${btn('edImport', 'IMPORT')}${btn('edDelete', 'DELETE', 1)}${btn('menu', 'EXIT', 1)}
     <span id="edMsg" role="status">${esc(ED.msg)}</span>`;
  const tb = ([c, name]) => `<button data-a="tool" data-i="${esc(c)}" aria-pressed="${ED.tool === c}">${name}</button>`;
  document.getElementById('edTools').innerHTML = `<span class="tabs" role="group" aria-label="Piece groups">${TOOL_CATS.map(([n], k) =>
    `<button class="tab" data-a="edCat" data-i="${k}" aria-pressed="${ED.cat === k}">${n}</button>`).join('')}</span>
    ${TOOLS.filter(([c]) => TOOL_CATS[ED.cat][1].includes(c) && c.length === 1).map(tb).join('')}<span class="sep" aria-hidden="true">|</span>${TOOLS.filter(([c]) => TOOL_ALWAYS.includes(c)).map(tb).join('')}`;
}
function edMsg(m) { ED.msg = m; const el = document.getElementById('edMsg'); if (el) el.textContent = m; }
function edRead() {
  const L = ED.L;
  L.name = document.getElementById('edName').value.trim() || 'My Level';
  L.song = +document.getElementById('edSong').value; L.bg = +document.getElementById('edBg').value; L.pal = L.song % HUES.length;
  L.rows = +document.getElementById('edRows').value;
  if (!L.cols.some(c => c.includes('E'))) setCell(L, L.cols.length + 6, 0, 'E');
  compile(L);
}
document.addEventListener('change', e => { if (ED && e.target.closest('#edTop')) { edRead(); editorBars(); } });
function setCell(L, i, j, c) {
  if (typeof ED !== 'undefined' && ED) ED.hint = null;
  if (i < 0 || j < 0 || j >= L.rows || i >= 2000) return;
  while (L.cols.length <= i) L.cols.push('');
  const col = L.cols[i].padEnd(j + 1, '.');
  L.cols[i] = (col.slice(0, j) + c + col.slice(j + 1)).replace(/\.+$/, '');
  while (L.cols.length && !L.cols[L.cols.length - 1]) L.cols.pop();
  compile(L);
}
// undo snapshots hold the columns and the texts; any edit forgets the difficulty rating (CHECK computes it again)
const edShot = () => ({ c: ED.L.cols.slice(), t: (ED.L.texts || []).map(o => ({ ...o })) });
function edSnap() { ED.hint = null; ED.undo.push(edShot()); if (ED.undo.length > 100) ED.undo.shift(); ED.redo = []; delete ED.L.rating; }
function edSwap(from, to) {
  if (!from.length) return edMsg('Nothing to ' + (from === ED.undo ? 'undo' : 'redo') + '.');
  ED.hint = null; to.push(edShot()); const s = from.pop(); ED.L.cols = s.c; ED.L.texts = s.t; delete ED.L.rating; compile(ED.L);
}
// text tool: one text per cell; empty text deletes it. Max 30 texts of 60 characters (cleanLevel enforces the same on import).
function edText(i, j) {
  if (i > 2000 || i < 0) return edMsg('Texts must be inside the first 2000 columns.');
  const k = (ED.L.texts || []).findIndex(o => o.i === i && o.j === j), cur = k >= 0 ? ED.L.texts[k].text : '';
  if (k < 0 && (ED.L.texts || []).length >= 30) return edMsg('A level can hold 30 texts at most.');
  ED.txt = { i, j };
  ui(`<h2>${k >= 0 ? 'EDIT TEXT' : 'NEW TEXT'}</h2><p>Column ${i}, row ${j}. Shown in the level as a hint. Up to 60 characters.</p>
    <input id="txtIn" maxlength="60" value="${esc(cur)}" aria-label="Text" autofocus>
    <div class="row"><button data-a="edTextOk">SAVE</button>${k >= 0 ? '<button class="alt" data-a="edTextDel">DELETE</button>' : ''}<button class="alt" data-a="closeDialog">CANCEL</button></div>`);
}
function edTextSet(text) {
  const { i, j } = ED.txt, L = ED.L; edSnap();
  L.texts = (L.texts || []).filter(o => !(o.i === i && o.j === j));
  text = text.replace(/[\x00-\x1f\x7f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 60);
  if (text) L.texts.push({ i, j, text });
  ui(''); edMsg(text ? 'Text placed. Click it again with the Text tool to edit or delete it.' : 'Text deleted.');
}
function edView() {            // the editor zooms out so the whole level height fits
  const z = Math.min(1, 9 / ED.L.rows), h = H / z;
  return { z, x: ED.scroll, y: FLOOR + 60 - h, w: W / z, h };
}
function edCell(e) {
  const r = cv.getBoundingClientRect(), v = edView();
  const wx = (e.clientX - r.left) * W / r.width / v.z + v.x, wy = (e.clientY - r.top) * H / r.height / v.z + v.y;
  return [Math.floor(wx / T), Math.floor((FLOOR - wy) / T)];
}
const inStrip = e => { const r = cv.getBoundingClientRect(); return (e.clientY - r.top) * H / r.height < MM_H; };
function edMini(e) {          // click or drag on the mini-map: scroll so that spot is in the middle
  if (!ED.mm) return;
  const r = cv.getBoundingClientRect(), col = (e.clientX - r.left) * W / r.width / W * ED.mm.n;
  ED.scroll = Math.max(-PX, col * T - edView().w / 2);
}
function edPointer(e, down) {
  const [i, j] = edCell(e);
  if (ED.tool === 'sel') {
    if (down) ED.selFrom = i;
    ED.sel = [Math.max(0, Math.min(ED.selFrom, i)), Math.max(0, ED.selFrom, i)];
    edMsg(`Columns ${ED.sel[0]} to ${ED.sel[1]} selected. Press COPY, then PASTE, then click where it should go.`);
  } else if (ED.tool === 'paste') {
    if (!down || i < 0) return;
    if (i + ED.clip.length > 2000) return edMsg('A level can have 2000 columns at most; the copy does not fit there.');
    edSnap(); while (ED.L.cols.length < i) ED.L.cols.push('');
    ED.clip.forEach((c, k) => ED.L.cols[i + k] = c);
    compile(ED.L); edMsg('Pasted ' + ED.clip.length + ' columns at column ' + i + '.');
  } else if (ED.tool === 'txt') { if (down && i >= 0 && j >= 0 && j < ED.L.rows) edText(i, j); }
  else { if (down) edSnap(); setCell(ED.L, i, j, ED.paint); }
}
// the winning route of the test bot as points (x, y of the cube centre), for the editor's dashed hint
function tracePath(L, path) {
  const S = newState(L, {}), pts = [];
  for (let k = 0; k < path.length * SOLVE_K && !S.won && !S.dead; k++) {
    step(L, S, path[Math.floor(k / SOLVE_K)] === '1'); S.ev.length = 0;
    if (k % 6 === 0) pts.push([S.x + sizeOf(S) / 2, S.b[0].y + sizeOf(S) / 2]);
  }
  return pts;
}
function drawEditor(t) {
  const L = ED.L, v = edView(), hue = hueAt(L, v.x + v.w / 2);
  drawBackground(L.bg, v.x, hue, 0);
  ctx.save(); ctx.scale(v.z, v.z); ctx.translate(-v.x, -v.y);
  drawWorld(L, v, t, hue, 0, null, true, false);
  ctx.strokeStyle = 'rgba(255, 255, 255, .1)'; ctx.fillStyle = 'rgba(255, 255, 255, .6)'; ctx.font = '11px system-ui'; ctx.textAlign = 'left'; ctx.lineWidth = 1;
  for (let i = Math.floor(v.x / T); i <= Math.floor((v.x + v.w) / T); i++) {
    ctx.beginPath(); ctx.moveTo(i * T, L.ceil); ctx.lineTo(i * T, FLOOR); ctx.stroke();
    if (i >= 0 && i % 10 === 0) ctx.fillText(i, i * T + 3, L.ceil - 6);
  }
  for (let j = 0; j <= L.rows; j++) { ctx.beginPath(); ctx.moveTo(v.x, FLOOR - j * T); ctx.lineTo(v.x + v.w, FLOOR - j * T); ctx.stroke(); }
  if (ED.beats) {          // beat lines from the song's tempo; a brighter line starts every bar of 4 beats
    ctx.font = '11px system-ui';
    beatXs(L, v.x + v.w).forEach((x, k) => {
      if (x < v.x - 2) return;
      const bar = k % 4 === 0; ctx.strokeStyle = bar ? 'rgba(255, 210, 62, .75)' : 'rgba(255, 210, 62, .3)'; ctx.lineWidth = bar ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(x, L.ceil); ctx.lineTo(x, FLOOR); ctx.stroke();
      if (bar) { ctx.fillStyle = 'rgba(255, 210, 62, .9)'; ctx.fillText('bar ' + (k / 4 + 1), x + 3, FLOOR + 14); }
    });
    ctx.lineWidth = 1;
  }
  if (ED.sel) { ctx.fillStyle = 'rgba(34, 230, 255, .18)'; ctx.fillRect(ED.sel[0] * T, L.ceil, (ED.sel[1] - ED.sel[0] + 1) * T, FLOOR - L.ceil); }
  if (ED.hint && ED.hint.length > 1) {   // the way the test bot found, dashed
    ctx.save(); ctx.strokeStyle = 'rgba(255, 210, 62, .8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath();
    ED.hint.forEach(([hx, hy], k) => k ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy)); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, .6)'; glow(hsl(save.hue), 8); ctx.strokeRect(0, FLOOR - SIZE, SIZE, SIZE);
  ctx.shadowBlur = 0; ctx.fillText('START', 0, FLOOR - SIZE - 6);
  ctx.restore();
  drawMini(L, v);
}
// Beat positions: x of every beat of the song, following the speed gates (a column takes T / (SPEED * speed) seconds).
function beatXs(L, maxX) {
  const out = [], bt = 60 / SONGS[L.song || 0].bpm; let spd = 1, t = 0, nb = 0, x = 0;
  for (let i = 0; x <= maxX && i < 2100; i++) {
    for (const c of L.gates[i] || []) if (SPEEDS[c]) spd = SPEEDS[c];
    const dt = T / (SPEED * spd);
    while (nb * bt < t + dt) { out.push(x + (nb * bt - t) * SPEED * spd); nb++; }
    t += dt; x += T;
  }
  return out;
}
// Mini-map: the whole level as a strip along the top edge, cached until the level changes.
const MM_H = 26, MM_COL = { '#': '#8a8fb0', '=': '#8a8fb0', '~': '#8a8fb0', f: '#8a8fb0', '^': '#ff4d6d', v: '#ff4d6d', s: '#ff4d6d', x: '#ff4d6d', l: '#ff4d6d', '*': '#ffd23e', E: '#fff' };
function drawMini(L, v) {
  const key = L.rows + '|' + L.cols.join('|');
  if (!ED.mm || ED.mm.key !== key) {
    const n = Math.max(L.cols.length + 8, 60), c = document.createElement('canvas'); c.width = W; c.height = MM_H;
    const x = c.getContext('2d'), cw = W / n, ch = MM_H / L.rows;
    x.fillStyle = 'rgba(5, 2, 15, .8)'; x.fillRect(0, 0, W, MM_H);
    L.cols.forEach((col, i) => { for (let j = 0; j < col.length; j++) { const k = col[j]; if (k === '.') continue; x.fillStyle = MM_COL[k] || (GATES.includes(k) ? '#35e0a0' : '#c58bff'); x.fillRect(i * cw, MM_H - (j + 1) * ch, Math.max(1, cw), Math.max(1, ch)); } });
    ED.mm = { key, n, c };
  }
  ctx.drawImage(ED.mm.c, 0, 0);
  const cw = W / ED.mm.n; ctx.strokeStyle = '#22e6ff'; ctx.lineWidth = 2; ctx.strokeRect(Math.max(0, ED.scroll / T * cw), 1, Math.min(W, v.w / T * cw), MM_H - 2); ctx.lineWidth = 1;
}

// Level codes: plain JSON packed as text, checked strictly when loaded because they come from other people.
const packLevel = L => btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, name: L.name, song: L.song, bg: L.bg, rows: L.rows, cols: L.cols,
  ...(L.texts && L.texts.length ? { texts: L.texts.map(o => ({ i: o.i, j: o.j, text: o.text })) } : {}) }))));
const linkSafe = c => c.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');      // base64 that survives in a URL
function unpackLevel(code) {
  code = String(code).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (code.length > 120000 || !/^[A-Za-z0-9+/=]*$/.test(code)) throw new Error('bad code');
  return cleanLevel(JSON.parse(decodeURIComponent(escape(atob(code)))), 'c' + Date.now());
}

// ---------- input ----------
const ACTIONS = {
  menu: showMenu, levels: showLevels, chars: showChars, stats: showStats, settings: showSettings,
  fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => toast('Full screen is not available here'));
  },
  char(i) { save.char = +i; persist(); showChars(); },
  hue(i) { if (unlocked(REQ.hue[+i]) && GLOWS[+i] !== undefined) save.hue = GLOWS[+i]; persist(); showChars(); },
  trail(i) { if (unlocked(REQ.trail[+i]) && TRAILS[+i]) save.trail = +i; persist(); showChars(); },
  play(i) { startLevel(allLevels()[i], false); },
  trial(i) { startLevel(allLevels()[i], false, 'levels', { mode: 'tt' }); },
  practice(i) { startLevel(allLevels()[i], true); },
  edit(i) { openEditor(allLevels()[i]); },
  editorNew() { openEditor(null); },
  pause() { pause(G.state === 'run'); },
  resume() { pause(false); },
  retry() {
    const m = G.opts.mode;
    if (m === 'one') return ACTIONS.oneStart();
    if (m === 'wt') return ACTIONS.wtStart(G.opts.run.w);
    if (m === 'endless') return ACTIONS.endlessStart();
    if (m === 'duo') return startDuo(G.L);
    const keep = G.keep; startLevel(G.L, G.practice, G.from, G.opts); G.keep = keep;
  },
  exit() {
    recDrop();
    if (counts()) persist();
    ({ editor: () => openEditor(null, G.keep), camp: showCampaign, one: showPlayHub, wt: showWorldTrials, seed: showPlayHub, shared: showMenu, challenge: showMenu, race: showRace, tut: showTutorials, endless: showPlayHub, weekly: showPlayHub, daily: showDaily, duo: showDuo }[G.from] || showLevels)();
  },
  rewind() {
    if (!G || !G.rwLeft || !G.rw.length || (G.state !== 'run' && G.state !== 'dead')) return;
    const want = G.steps - 480, snap = [...G.rw].reverse().find(r => r.steps <= want) || G.rw[0];
    G.S = clone(snap.S); G.steps = snap.steps; if (snap.gh) { G.gh = clone(snap.gh); G.ghI = snap.ghI; } if (snap.ghs && G.ghs) snap.ghs.forEach((o, k) => { G.ghs[k].S = clone(o.S); G.ghs[k].I = o.I; });
    G.state = 'run'; G.acc = 0; G.trail = [[], []]; G.fade = 0.4; G.parts = []; G.rw = []; G.rwLeft--; held = false;
    G.lastN = Math.floor(G.S.t * songOf(G.L).bpm / 15); comboReset(); stopUser();
    const b = document.getElementById('rwBtn'); if (b) { b.textContent = 'REWIND 0'; b.disabled = true; }
    toast('Rewound 2 seconds');
  },
  cpAdd: addCheckpoint,
  loop: toggleLoop,
  cpDel() { if (G && G.practice) G.cps.pop(); },
  closeDialog() { ui(''); },
  tool(c) { ED.tool = c; if (c !== 'sel') ED.sel = null; editorBars(); if (c === 'txt') edMsg('Click a cell to place a text, or click a text (yellow box) to edit or delete it.'); },
  edCat(k) { ED.cat = clamp(+k || 0, 0, TOOL_CATS.length - 1); editorBars(); },
  edTextOk() { edTextSet(document.getElementById('txtIn').value); },
  edTextDel() { edTextSet(''); },
  edScroll(n) { ED.scroll = Math.max(-PX, ED.scroll + n * T); },
  edUndo() { edSwap(ED.undo, ED.redo); },
  edRedo() { edSwap(ED.redo, ED.undo); },
  edCopy() {
    if (!ED.sel) return edMsg('Pick "Select columns" and drag over the level first.');
    ED.clip = []; for (let i = ED.sel[0]; i <= ED.sel[1]; i++) ED.clip.push(ED.L.cols[i] || '');
    edMsg('Copied ' + ED.clip.length + ' columns. Press PASTE.');
  },
  edPaste() { if (!ED.clip) return edMsg('Nothing copied yet.'); ED.tool = 'paste'; ED.sel = null; editorBars(); edMsg('Click the column where the copy should start.'); },
  edRun(opts, practice) { edRead(); const keep = ED; startLevel(ED.L, practice, 'editor', opts); G.keep = keep; },
  edTest() { ACTIONS.edRun({}, true); },
  edTestHere() { edRead(); ACTIONS.edRun({ start: stateAt(ED.L, Math.max(0, Math.round(ED.scroll + PX))) }, true); },
  edBot() {
    edRead(); const r = solve(ED.L, { maxNodes: 400000 });
    if (r.ok) ACTIONS.edRun({ bot: r.path }, false); else edMsg(`The test bot could not get past column ${r.column} (${r.percent}%).`);
  },
  edCheck() {      // the difficulty estimate runs here (and for shared links), never on each edit
    edRead(); const r = solve(ED.L, { maxNodes: 400000 });
    if (r.ok) { ED.L.rating = rateInfo(ED.L, { maxNodes: 400000 }).rating; ED.hint = tracePath(ED.L, r.path); }
    if (!r.ok) ED.scroll = Math.max(-PX, (r.column - 6) * T);
    edMsg(r.ok ? `Check passed: the test bot finished this level. Estimated difficulty ${ED.L.rating}/5.` : `The test bot could not get past column ${r.column} (${r.percent}%). The editor jumped to that spot.`);
  },
  edSave() {
    edRead();
    const i = save.custom.findIndex(l => l.id === ED.L.id), copy = compile(bare(ED.L)), old = save.stats[ED.L.id];
    if (old) { delete old.ghost; delete old.gc; delete old.gs; }      // the level changed, so the old ghost no longer fits
    if (i < 0) save.custom.push(copy); else save.custom[i] = copy;
    checkProgress(); edMsg('Saved "' + ED.L.name + '". Find it under PLAY.');
  },
  edExport() {
    edRead();
    ui(`<h2>EXPORT LEVEL</h2><p>Copy this code and send it to a friend.</p><textarea id="code" readonly rows="6" aria-label="Level code">${esc(packLevel(ED.L))}</textarea>
      <div class="row"><button data-a="copyCode" autofocus>COPY</button><button class="alt" data-a="closeDialog">CLOSE</button></div>`);
  },
  copyCode() {
    const el = document.getElementById('code'); el.select();
    (navigator.clipboard ? navigator.clipboard.writeText(el.value) : Promise.reject()).then(() => toast('Level code copied'), () => toast('Press Ctrl+C to copy the selected code'));
  },
  edImport() {
    ui(`<h2>IMPORT LEVEL</h2><p>Paste a level code. It opens as a new level; the one you are editing is kept only if you saved it.</p>
      <textarea id="code" rows="6" autofocus aria-label="Level code"></textarea>
      <div class="row"><button data-a="loadCode">LOAD</button><button class="alt" data-a="closeDialog">CANCEL</button></div>`);
  },
  loadCode() {
    let L;
    try { L = unpackLevel(document.getElementById('code').value); } catch (err) { return toast('That is not a valid level code'); }
    openEditor(L); edMsg('Imported "' + L.name + '". Press SAVE to keep it.');
  },
  edDelete() {
    if (!confirm('Delete this level? This cannot be undone.')) return;
    save.custom = save.custom.filter(l => l.id !== ED.L.id); delete save.stats[ED.L.id]; delete save.songPick[ED.L.id]; persist(); showMenu();
  },
};
Object.assign(ACTIONS, SCREEN_ACTIONS);      // actions of the screens in screens.js
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  audioInit(); ACTIONS[b.dataset.a](b.dataset.i);
});

const isJump = k => k === save.keys.jump || k === 'arrowup' || k === 'w';       // arrow up and W always work as well
addEventListener('keydown', e => {
  if (e.target.id === 'txtIn' && e.key === 'Enter') return ACTIONS.edTextOk();
  if (e.target.matches('input, select, textarea')) return;
  const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey, K = save.keys;
  if (screen === 'play' && G.opts.mode === 'duo') {      // two players: W or Space = top player, Up arrow = bottom player
    const p = k === 'w' || k === ' ' ? 0 : k === 'arrowup' ? 1 : -1;
    if (p >= 0 && !e.target.matches('button')) { e.preventDefault(); audioInit(); if (!e.repeat && G.state === 'run') duoHeld[p] = true; }
    else if (k === K.pause || k === 'p' || k === 'escape') pause(G.state === 'run');
    else if (k === K.restart && G.state !== 'won') ACTIONS.retry();
  } else if (screen === 'play') {
    if (isJump(k) && !e.target.matches('button')) { e.preventDefault(); audioInit(); if (!e.repeat && G.state === 'run') held = true; }
    else if (k === K.pause || k === 'p') pause(G.state === 'run');
    else if (k === K.cp) addCheckpoint();
    else if (k === 'b') ACTIONS.rewind();
    else if (k === 'x' && G.practice) G.cps.pop();
    else if (k === K.restart && G.state !== 'won') ACTIONS.retry();
  } else if (screen === 'editor' && !$ui.innerHTML) {
    if (k === 'arrowright') ED.scroll += T * 4;
    else if (k === 'arrowleft') ED.scroll = Math.max(-PX, ED.scroll - T * 4);
    else if (ctrl && k === 'z') { e.preventDefault(); ACTIONS.edUndo(); }
    else if (ctrl && k === 'y') { e.preventDefault(); ACTIONS.edRedo(); }
    else if (ctrl && k === 'c') ACTIONS.edCopy();
    else if (ctrl && k === 'v') ACTIONS.edPaste();
  }
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (isJump(k)) held = false;
  if (k === 'w' || k === ' ') duoHeld[0] = false; else if (k === 'arrowup') duoHeld[1] = false;
});
const duoPtr = {};      // two players on a touch screen: the top half jumps the top player, the bottom half the bottom one
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audioInit();
  if (screen === 'play' && G.opts.mode === 'duo') { const r = cv.getBoundingClientRect(), p = e.clientY - r.top < r.height / 2 ? 0 : 1; if (G.state === 'run') { duoHeld[p] = true; duoPtr[e.pointerId] = p; } }
  else if (screen === 'play') { if (G.state === 'run') held = true; }
  else if (screen === 'editor') {
    if (inStrip(e)) { ED.mmDrag = true; cv.setPointerCapture(e.pointerId); edMini(e); return; }
    ED.paint = e.button === 2 ? '.' : ED.tool; cv.setPointerCapture(e.pointerId); edPointer(e, true);
  }
});
cv.addEventListener('pointermove', e => {
  if (screen !== 'editor') return;
  if (ED.mmDrag) edMini(e); else if (ED.paint && ED.tool !== 'paste') edPointer(e, false);
});
addEventListener('pointerup', e => { held = false; if (duoPtr[e.pointerId] !== undefined) { duoHeld[duoPtr[e.pointerId]] = false; delete duoPtr[e.pointerId]; } if (ED) { ED.paint = null; ED.mmDrag = false; } });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (screen === 'editor') { e.preventDefault(); ED.scroll = Math.max(-PX, ED.scroll + (e.deltaX || e.deltaY)); } }, { passive: false });
addEventListener('blur', () => { held = false; if (G && G.state === 'run') pause(true); });

// ---------- main loop ----------
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  padPoll();
  if (screen !== 'play' && userSrc) stopUser();
  if (screen === 'play' && portraitTouch.matches && !save.port && G.state === 'run') pause(true);      // the "rotate your phone" overlay is up
  if (screen === 'play' && G.opts.mode === 'duo') { updateDuo(dt); drawDuo(); }
  else if (screen === 'play') { updatePlay(dt); drawPlay(); }
  else if (screen === 'editor') drawEditor(now / 1000);
  else drawIdle(now / 1000);
  requestAnimationFrame(frame);
}

document.body.classList.toggle('calm', !save.fx);
setTheme(save.theme); document.body.classList.toggle('port', !!save.port);
if ('serviceWorker' in navigator && location.protocol.startsWith('http'))      // offline play once installed
  navigator.serviceWorker.register('sw.js').catch(() => {});
// Campaign gates added with the bosses: a save that could already open level 3 or 5 under the old rules (previous level finished
// and enough stars) keeps that access. Checked once per save; the result is stored in save.camp.old.
if (!save.camp.mig) { save.camp.mig = 1; save.camp.old = [['n3', 'l2', 3], ['n5', 'l4', 8]].filter(([, l, s]) => lvDone(l) && totalStars() >= s).map(a => a[0]); }
if (location.search.includes('test')) {     // self-check: the search bot must finish every built-in level, and each hard preset
  const res = (name, r) => (r.ok ? 'PASS  ' : 'FAIL  ') + name + (r.ok ? '' : ' (stuck at column ' + r.column + ')');
  const out = baseLevels().map(L => res(L.name, solve(L))).concat(baseLevels().filter(L => L.hard).map(L => res(L.name + ' (hard)', solve(L, { mods: L.hard }))));
  document.title = out.every(l => l.startsWith('PASS')) ? 'TEST PASS' : 'TEST FAIL';
  ui('<h2>' + document.title + '</h2><pre>' + esc(out.join('\n')) + '</pre><button data-a="menu">MENU</button>');
} else { showMenu(); openHash(); }
requestAnimationFrame(t => { last = t; frame(t); });
