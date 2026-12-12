// Pulse Runner — data and pure helpers for the meta layer: campaign map, shop, missions, themes, ghosts, strict validators.
// Loaded after sim.js and before game.js. Nothing here runs at load; functions use game.js globals (save, peek, SONGS...) only when called.
'use strict';

// ---------- level lists ----------
// sim.js will export EXTRA = {tutorials, bosses, bonus} (arrays or id->level maps). Until then this is simply LEVELS.
const extraLevels = () => {
  try {
    if (typeof EXTRA !== 'object' || !EXTRA) return [];
    const ids = new Set(LEVELS.map(L => L.id));
    return [EXTRA.tutorials, EXTRA.bosses, EXTRA.bonus, EXTRA.afterglow, EXTRA.lab].flatMap(g => !g ? [] : Array.isArray(g) ? g : Object.values(g))
      .filter(L => L && typeof L.id === 'string' && Array.isArray(L.cols) && !ids.has(L.id));
  } catch (e) { return []; }
};
const baseLevels = () => LEVELS.concat(extraLevels());               // every built-in level; stars and coins totals use this list
const levelById = id => baseLevels().concat(save.custom).find(L => L.id === id);
const lvDone = id => peek(id).best >= 100;
// Hard presets for the bosses (main levels get theirs from sim.js). Each one is proven by the solver in ?test.
// b1 is only finishable with the mirror (speed +1, flip and mini all fail), so its hard mode is the mirrored view.
const BOSS_HARD = { b1: { mirror: true }, b2: { speed: 1, mirror: true }, b3: { speed: 1, mirror: true } };
extraLevels().forEach(L => { if (BOSS_HARD[L.id]) L.hard = BOSS_HARD[L.id]; });
// Bonus levels open when every coin of their world's main levels is collected.
const BONUS_OF = { x1: ['l1', 'l2'], x2: ['l3', 'l4'], x3: ['l5', 'l6'] };
const bonusNeed = id => { const ls = (BONUS_OF[id] || []).map(i => LEVELS.find(L => L.id === i)).filter(Boolean);
  return ls.some(L => peek(L.id).coins.length < L.coinsTotal) ? 'Collect every coin in ' + ls.map(L => L.name).join(' and ') : ''; };
const bonusOpen = id => lvDone(id) || !bonusNeed(id);

// ---------- campaign "The Signal" ----------
// A node: {id, world, kind: 'level'|'tutorial'|'boss'|'bonus', levelId, requires: {prev: nodeId, stars: n} | {with: nodeId} | {bonus: 1}, story: [sentences]}.
// Tutorials ({with}) open together with the node they come before and never block anything; bosses close a world (the next world
// needs them); bonus nodes ({bonus}) open with all coins of the world's main levels (BONUS_OF).
// Nodes whose level does not exist (yet) are skipped; a node that required a skipped node inherits that node's own requirement.
// To add content later: push a node here, e.g. {id:'t1', world:0, kind:'tutorial', levelId:'<id from EXTRA.tutorials>', requires:{}, story:[...]}.
const CAMP_WORLDS = [{ name: 'Neon City', stars: 0 }, { name: 'The Deep', stars: 3 }, { name: 'Stormfront', stars: 8 }, { name: 'Afterglow', stars: 0, note: 'After the credits: harder levels' }];
const CAMP_NODES = [
  { id: 'tc', world: 0, kind: 'tutorial', levelId: 't_cube', requires: { with: 'n1' }, story: ['Before the run: how a runner moves. Optional, but it helps.'] },
  { id: 'n1', world: 0, kind: 'level', levelId: 'l1', requires: {},
    story: ['A pulse has woken in the sleeping grid of Neon City, and nobody remembers who sends it.', 'You are the only runner fast enough to follow it.'] },
  { id: 'ts', world: 0, kind: 'tutorial', levelId: 't_ship', requires: { with: 'n2' }, story: ['The sky circuits need wings. Learn to fly before you climb.'] },
  { id: 'tb', world: 0, kind: 'tutorial', levelId: 't_ball', requires: { with: 'n2' }, story: ['Some runners roll. A short lesson in turning the world over.'] },
  { id: 'n2', world: 0, kind: 'level', levelId: 'l2', requires: { prev: 'n1' },
    story: ['The signal climbs above the rooftops, into the old sky circuits.', 'Follow the glow before the towers go dark.'] },
  { id: 'b1', world: 0, kind: 'boss', levelId: 'b1', requires: { prev: 'n2' },
    story: ['A guardian of light blocks the way down, and it does not like to be followed.', 'Outrun the wall at your back.'] },
  { id: 'x1', world: 0, kind: 'bonus', levelId: 'x1', requires: { bonus: 1 }, story: ['Every coin of Neon City found. A frozen door opens somewhere below the streets.'] },
  { id: 'tw', world: 1, kind: 'tutorial', levelId: 't_wave', requires: { with: 'n3' }, story: ['The cracks are narrow. The wave slips through where nothing else fits.'] },
  { id: 'n3', world: 1, kind: 'level', levelId: 'l3', requires: { prev: 'b1', stars: 3 },
    story: ['Beneath the city the ground has split open. The signal is faint down here.', 'The walls are not where you left them.'] },
  { id: 'th', world: 1, kind: 'tutorial', levelId: 't_hopper', requires: { with: 'n4' }, story: ['Spring legs for the gear garden: the longer you hold, the higher you go.'] },
  { id: 'n4', world: 1, kind: 'level', levelId: 'l4', requires: { prev: 'n3' },
    story: ['Old machines still turn in the dark, tending a garden of gears.', 'They have never met a visitor, and they are not sure about you.'] },
  { id: 'tm', world: 1, kind: 'tutorial', levelId: 't_magnet', requires: { with: 'b2' }, story: ['A magnet clings to floor and ceiling alike. The tyrant ahead uses one.'] },
  { id: 'b2', world: 1, kind: 'boss', levelId: 'b2', requires: { prev: 'n4' },
    story: ['The oldest machine wakes up and turns the lights off.', 'Keep moving. It keeps time better than you do.'] },
  { id: 'x2', world: 1, kind: 'bonus', levelId: 'x2', requires: { bonus: 1 }, story: ['Every coin of The Deep found. Something drifts in the dark between the gears.'] },
  { id: 'tf', world: 2, kind: 'tutorial', levelId: 't_flutter', requires: { with: 'n5' }, story: ['To climb the tower you will need to flap. Every press is a hop.'] },
  { id: 'n5', world: 2, kind: 'level', levelId: 'l5', requires: { prev: 'b2', stars: 8 },
    story: ['The pulse leads upward now, to a tower that touches the storm.', 'Every step is a bet against gravity.'] },
  { id: 'tk', world: 2, kind: 'tutorial', levelId: 't_blink', requires: { with: 'n6' }, story: ['In the folded storm you can jump from floor to ceiling in a blink.'] },
  { id: 'n6', world: 2, kind: 'level', levelId: 'l6', requires: { prev: 'n5' },
    story: ['At the heart of the storm the world folds in on itself.', 'The signal is close. You can feel it humming in your corners.'] },
  { id: 'tg', world: 2, kind: 'tutorial', levelId: 't_glider', requires: { with: 'b3' }, story: ['The last climb ends in open air. Learn to glide.'] },
  { id: 'b3', world: 2, kind: 'boss', levelId: 'b3', requires: { prev: 'n6' },
    story: ['The storm has a voice, and it is the signal itself.', 'Show it the runner it was waiting for.'] },
  // postgame world: `post` nodes never count as story levels (credits, the crown and the one life run stay as before)
  { id: 'p1', world: 3, kind: 'level', post: true, levelId: 'e1', requires: { prev: 'b3' }, story: ['The storm is gone, but the grid is still glowing.', 'Something is left running, and it is harder than before.'] },
  { id: 'p2', world: 3, kind: 'level', post: true, levelId: 'e2', requires: { prev: 'p1' }, story: ['Embers drift through a maze of old circuits.', 'Take it slowly. Or do not.'] },
  { id: 'p3', world: 3, kind: 'level', post: true, levelId: 'e3', requires: { prev: 'p2' }, story: ['A hollow light fills the last corridor.', 'Whatever follows you here keeps pace.'] },
  { id: 'pb', world: 3, kind: 'boss', post: true, levelId: 'b4', requires: { prev: 'p3' }, story: ['The core of the signal wakes. It chases the last runner.', 'No hints now.'] },
  { id: 'x3', world: 2, kind: 'bonus', levelId: 'x3', requires: { bonus: 1 }, story: ['Every coin of Stormfront found. An echo of the whole journey is waiting.'] },
];
const CAMP_END = ['The storm falls silent.', 'The signal was never calling for help. It was an invitation: the grid wanted a runner worth following, and now it has one.'];
const CAMP_KIND = { level: '', tutorial: 'Tutorial', boss: 'Boss', bonus: 'Bonus' };
const campNodes = () => { const ids = new Set(baseLevels().map(L => L.id)); return CAMP_NODES.filter(n => ids.has(n.levelId)); };
const campMain = () => campNodes().filter(n => n.kind === 'level' && !n.post);      // the six story levels (one life run, the crown)
// Finishing the last story level (Mirror Storm) still finishes the campaign, as before the bosses existed: nothing earned is lost.
const campDone = () => { const l = campMain(); return l.length > 0 && lvDone(l[l.length - 1].levelId); };
// -> {s: 'done'|'open'|'locked', why: text}. Finished levels always show as done, and a story level or boss is open if any later one
// is finished (old saves were not gated, so someone who finished level 3 first must not find it locked); save.camp.old keeps
// story levels that were open before the bosses were added.
function campState(n, list = campNodes()) {
  if (lvDone(n.levelId)) return { s: 'done' };
  const r = n.requires || {}, why = [], main = m => (m.kind === 'level' || m.kind === 'boss') && !m.post;
  if (r.with) { const m = list.find(x => x.id === r.with); return !m || campState(m, list).s !== 'locked' ? { s: 'open' } : { s: 'locked', why: 'Opens with ' + levelById(m.levelId).name }; }
  if (r.bonus) { const w = bonusNeed(n.levelId); return w ? { s: 'locked', why: w } : { s: 'open' }; }
  if ((save.camp.old || []).includes(n.id)) return { s: 'open' };
  if (main(n) && list.slice(list.indexOf(n) + 1).some(m => main(m) && lvDone(m.levelId))) return { s: 'open' };
  let pid = r.prev, guard = 20;
  while (pid && !list.some(m => m.id === pid) && guard--) { const sk = CAMP_NODES.find(m => m.id === pid); pid = sk && sk.requires && sk.requires.prev; }
  const p = list.find(m => m.id === pid);
  if (p && !lvDone(p.levelId)) why.push('Finish ' + levelById(p.levelId).name + ' first');
  if (r.stars && totalStars() < r.stars) why.push(r.stars + ' stars needed (you have ' + totalStars() + ')');
  return why.length ? { s: 'locked', why: why.join(' · ') } : { s: 'open' };
}

// ---------- time medals ----------
// Seconds of a clean run, from the speed gates (a column takes T / (SPEED * speed) seconds).
function runTime(L) {
  let spd = 1, t = 0;
  for (let i = 0, n = Math.ceil(L.endX / T); i < n; i++) { for (const c of L.gates[i] || []) if (SPEEDS[c]) spd = SPEEDS[c]; t += T / (SPEED * spd); }
  return t;
}
const medalTimes = L => { const b = runTime(L); return [b * 1.15 + 1, b * 1.7 + 2, b * 2.8 + 3]; };   // gold, silver, bronze
const medalOf = (L, t) => { if (!t) return 0; const m = medalTimes(L); return t <= m[0] ? 3 : t <= m[1] ? 2 : t <= m[2] ? 1 : 0; };
const MEDAL_NAMES = ['None', 'Bronze', 'Silver', 'Gold'], MEDAL_SHARDS = [0, 10, 25, 50];   // cumulative shard reward
const fmtTime = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');

// ---------- player level ----------
const xpNeed = lv => 100 + (lv - 1) * 60;
function lvOf(xp) { let lv = 1; while (xp >= xpNeed(lv)) { xp -= xpNeed(lv); lv++; } return { lv, into: xp, need: xpNeed(lv) }; }

// ---------- weekly missions (same three for everyone in an ISO week) ----------
const MISSION_POOL = [
  { id: 'j300', key: 'jumps', goal: 300, text: 'Jump 300 times' }, { id: 'j600', key: 'jumps', goal: 600, text: 'Jump 600 times' },
  { id: 'w2', key: 'wins', goal: 2, text: 'Finish 2 levels' }, { id: 'w4', key: 'wins', goal: 4, text: 'Finish 4 levels' },
  { id: 'c6', key: 'coins', goal: 6, text: 'Collect 6 coins' }, { id: 'd40', key: 'deaths', goal: 40, text: 'Crash 40 times' },
  { id: 't15', key: 'secs', goal: 900, text: 'Play for 15 minutes' }, { id: 'tt1', key: 'trial', goal: 1, text: 'Finish a level in time trial' },
  { id: 'p1', key: 'pwin', goal: 1, text: 'Finish a level in practice mode' }, { id: 'o2', key: 'olv', goal: 2, text: 'Clear 2 levels in a one life run' },
];
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), dn = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dn);
  const y = t.getUTCFullYear();
  return y + '-W' + String(Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0');
}
function seeded(str) {      // string -> deterministic random function
  let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function weekMissions(wk) {
  const r = seeded('signal' + wk); let pool = MISSION_POOL.slice(); const out = [];
  while (out.length < 3) { const m = pool.splice(Math.floor(r() * pool.length), 1)[0]; out.push(m); pool = pool.filter(p => p.key !== m.key); }
  return out;
}

// ---------- level goals: one extra goal per built-in level ----------
// STYLE targets were measured on the search bot's own winning run (tools/test.js checks that the bot still reaches each one).
const GOAL_STY = { l1: 4, l2: 6, l3: 7, l4: 4, l5: 3, l6: 5, e1: 10, e2: 12, e3: 12, b4: 12, y1: 5, y2: 4, y3: 5, y4: 6, y5: 5, y6: 10, y10: 3, y12: 5,
  y13: 4, y15: 5, y16: 5, y17: 8, y18: 4, y19: 12, t_cube: 4, t_ball: 4, t_wave: 4, t_blink: 3, t_flutter: 4, t_glider: 4, t_magnet: 3, b1: 5, b2: 5, b3: 12, x2: 8, x3: 6 };
function levelGoal(L) {
  if (!L || typeof L.id !== 'string') return null;
  let h = 0; for (const ch of L.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const n = GOAL_STY[L.id];
  // y12: its two roads split the coins, so no single run takes all three: it always gets the STYLE goal
  if (n && (h % 2 || !L.coinsTotal || L.id === 'y12')) return { k: 'sty', n, text: 'Score STYLE ' + n + ' in one run (skim close past spikes)' };
  if (L.coinsTotal) return { k: 'coins', n: L.coinsTotal, text: 'Finish one run with all ' + L.coinsTotal + ' coins' };
  return null;
}
const goalMet = (g, S) => !!g && (g.k === 'sty' ? S.gz.length >= g.n : S.coins.length >= g.n);

// ---------- ghosts: the held-input toggles of a run, as base-36 deltas ----------
const ghostPack = tog => tog.map((v, i) => (v - (tog[i - 1] || 0)).toString(36)).join(',');
function ghostUnpack(s) {
  if (typeof s !== 'string' || s.length > 9000 || !/^[0-9a-z,]*$/.test(s)) return null;
  const out = []; let a = 0;
  for (const p of s.split(',')) if (p) { a += parseInt(p, 36); out.push(a); }
  return out;
}

// ---------- themes (canvas colours; the DOM side is CSS under body[data-theme]) ----------
const THEMES = {
  neon: { name: 'Neon', sat: 100, dl: 0, base: '#0a0420', veil: 'rgba(6, 2, 24, .55)', floor: '#0b0524', img: 1, line: null, spike: null },
  pastel: { name: 'Pastel', sat: 70, dl: 16, base: '#2a2347', veil: 'rgba(52, 40, 92, .4)', floor: '#3a3166', img: 1, line: null, spike: null },
  contrast: { name: 'High contrast', sat: 100, dl: 8, base: '#000', veil: 'rgba(0, 0, 0, .86)', floor: '#000', img: 0, line: '#fff', spike: '#ffe600' },
};
let TH = THEMES.neon;

// ---------- cosmetics drawn in code (c = a 2D context centred on the cube, s = its size) ----------
const FRAMES = {
  gold: (c, s) => { c.strokeStyle = '#ffd23e'; c.lineWidth = Math.max(2, s / 12); c.strokeRect(-s / 2, -s / 2, s, s); c.lineWidth = 1; c.strokeRect(-s / 2 + s * 0.12, -s / 2 + s * 0.12, s * 0.76, s * 0.76); },
  corners: (c, s) => {
    const a = s * 0.28, h = s / 2; c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, s / 14); c.beginPath();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(x * h, y * (h - a)); c.lineTo(x * h, y * h); c.lineTo(x * (h - a), y * h); }
    c.stroke();
  },
  dots: (c, s) => { c.fillStyle = '#ff9bf0'; for (let k = 0; k < 5; k++) { const p = -s / 2 + s * (k + 0.5) / 5; for (const [x, y] of [[p, -s / 2], [p, s / 2], [-s / 2, p], [s / 2, p]]) { c.beginPath(); c.arc(x, y, Math.max(1.5, s / 18), 0, 7); c.fill(); } } },
  bolt: (c, s) => { c.strokeStyle = '#ffe600'; c.lineWidth = Math.max(1.5, s / 18); c.beginPath(); for (const y of [-s / 2, s / 2]) { c.moveTo(-s / 2, y); for (let k = 1; k <= 6; k++) c.lineTo(-s / 2 + s * k / 6, y + (k % 2 ? -1 : 1) * s * 0.07); } c.stroke(); },
};
FRAMES.neon = (c, s) => { c.strokeStyle = '#22e6ff'; c.lineWidth = Math.max(2, s / 14); c.strokeRect(-s / 2 + 1, -s / 2 + 1, s - 2, s - 2); c.strokeStyle = '#ff2bd6'; c.lineWidth = 1; c.strokeRect(-s / 2 + s * 0.1, -s / 2 + s * 0.1, s * 0.8, s * 0.8); };
FRAMES.stripes = (c, s) => { c.strokeStyle = '#ffe600'; c.lineWidth = Math.max(2, s / 12); c.beginPath(); for (let k = -3; k <= 3; k++) { const o = k * s * 0.18; c.moveTo(-s / 2, o + s * 0.5); c.lineTo(-s / 2 + (s * 0.5 - o), s / 2 + 0); } c.stroke(); c.strokeStyle = '#05020f'; c.lineWidth = Math.max(2, s / 14); c.strokeRect(-s / 2, -s / 2, s, s); };
const FACES = {
  smile: (c, s) => { c.fillStyle = '#fff'; c.fillRect(-s * 0.24, -s * 0.18, s * 0.13, s * 0.18); c.fillRect(s * 0.11, -s * 0.18, s * 0.13, s * 0.18);
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s / 16); c.beginPath(); c.arc(0, s * 0.04, s * 0.22, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); },
  visor: (c, s) => { c.fillStyle = 'rgba(0, 0, 0, .78)'; c.fillRect(-s * 0.42, -s * 0.22, s * 0.84, s * 0.24); c.fillStyle = '#22e6ff'; c.fillRect(-s * 0.34, -s * 0.14, s * 0.68, s * 0.08); },
  cat: (c, s) => { c.fillStyle = '#ffb3e6'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * s * 0.5, -s * 0.5); c.lineTo(d * s * 0.5, -s * 0.78); c.lineTo(d * s * 0.16, -s * 0.5); c.closePath(); c.fill(); }
    c.fillStyle = '#fff'; for (const d of [-1, 1]) c.fillRect(d * s * 0.2 - s * 0.04, -s * 0.2, s * 0.08, s * 0.22); c.fillStyle = '#ff6fae'; c.fillRect(-s * 0.05, s * 0.06, s * 0.1, s * 0.07); },
  sleepy: (c, s) => { c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s / 16); for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.2, -s * 0.06, s * 0.1, 0, Math.PI); c.stroke(); }
    c.fillStyle = '#fff'; c.font = 'bold ' + Math.round(s * 0.3) + 'px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('z', s * 0.28, -s * 0.2); },
};
FACES.angry = (c, s) => { c.fillStyle = '#fff'; for (const d of [-1, 1]) c.fillRect(d * s * 0.2 - s * 0.06, -s * 0.12, s * 0.12, s * 0.16); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s / 14);
  for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * s * 0.34, -s * 0.28); c.lineTo(d * s * 0.08, -s * 0.16); c.stroke(); } c.beginPath(); c.arc(0, s * 0.3, s * 0.16, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); };
FACES.stars = (c, s) => { c.fillStyle = '#ffe600'; for (const d of [-1, 1]) { c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.05 : s * 0.12, a = k * Math.PI / 5 - Math.PI / 2; c.lineTo(d * s * 0.22 + Math.cos(a) * r, -s * 0.08 + Math.sin(a) * r); } c.closePath(); c.fill(); }
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s / 16); c.beginPath(); c.arc(0, s * 0.08, s * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); };
FACES.wink = (c, s) => { c.fillStyle = '#fff'; c.fillRect(-s * 0.26, -s * 0.18, s * 0.13, s * 0.18); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s / 16); c.beginPath(); c.moveTo(s * 0.1, -s * 0.08); c.lineTo(s * 0.26, -s * 0.08); c.stroke();
  c.beginPath(); c.arc(0, s * 0.06, s * 0.22, 0.1 * Math.PI, 0.7 * Math.PI); c.stroke(); };
function crownArt(c, s) {     // the Signal skin: a gold frame and crown over the robot cube
  FRAMES.gold(c, s); c.fillStyle = '#ffd23e'; c.strokeStyle = '#8a6a00'; c.lineWidth = 1; c.beginPath();
  const y = -s / 2, u = s * 0.3;
  c.moveTo(-u, y); c.lineTo(-u, y - u * 0.8); c.lineTo(-u * 0.5, y - u * 0.4); c.lineTo(0, y - u * 1.1); c.lineTo(u * 0.5, y - u * 0.4); c.lineTo(u, y - u * 0.8); c.lineTo(u, y); c.closePath(); c.fill(); c.stroke();
}

// Death effects: add(particle) pushes into the live particle list. Kinds: default square, 'puff' (smoke), 'ring'.
const DEATH_FX = {
  shatter: (add, x, y, h) => { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 340 * (0.3 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, max: 0.9, hue: h, size: 11 * (0.6 + Math.random()) }); } },
  pixels: (add, x, y, h) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) add({ x: x + a * 8, y: y + b * 8, vx: a * 110 + (Math.random() - 0.5) * 50, vy: b * 110 - 140, life: 1, max: 1, hue: h, size: 7 }); },
  smoke: (add, x, y) => { for (let i = 0; i < 16; i++) add({ k: 'puff', x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 90, gr: -60, gw: 26, life: 0.9 + Math.random() * 0.5, max: 1.4, hue: 0, size: 9 + Math.random() * 8 }); },
  rings: (add, x, y, h) => { for (let i = 0; i < 3; i++) add({ k: 'ring', x, y, vx: 0, vy: 0, gr: 0, gw: 170, life: 0.55 + i * 0.12, max: 0.55 + i * 0.12, hue: h + i * 40, size: 6 + i * 10 }); },
  confetti: (add, x, y) => { for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, v = 260 * (0.3 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, gr: 900, life: 1 + Math.random() * 0.5, max: 1.5, hue: Math.random() * 360, size: 5 + Math.random() * 5 }); } },
};

DEATH_FX.sparks = (add, x, y) => { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, v = 420 * (0.4 + Math.random()); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, gr: 1100, life: 0.4 + Math.random() * 0.4, max: 0.8, hue: 50 + Math.random() * 20, size: 3 }); } };
DEATH_FX.bubbles = (add, x, y, h) => { for (let i = 0; i < 9; i++) add({ k: 'ring', x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 90, gr: -40, gw: 16, life: 0.7 + Math.random() * 0.5, max: 1.2, hue: h + i * 12, size: 4 + Math.random() * 6 }); };

// ---------- shop (new cosmetics only; v = the value stored when equipped) ----------
const SHOP = [
  { id: 'd_shatter', kind: 'death', v: 'shatter', name: 'Shatter', cost: 0 }, { id: 'd_pixels', kind: 'death', v: 'pixels', name: 'Pixel burst', cost: 60 },
  { id: 'd_smoke', kind: 'death', v: 'smoke', name: 'Smoke puff', cost: 80 }, { id: 'd_rings', kind: 'death', v: 'rings', name: 'Shock rings', cost: 100 },
  { id: 'd_confetti', kind: 'death', v: 'confetti', name: 'Confetti', cost: 120 },
  { id: 'f_none', kind: 'frame', v: '', name: 'No frame', cost: 0 }, { id: 'f_gold', kind: 'frame', v: 'gold', name: 'Gold border', cost: 50 },
  { id: 'f_corners', kind: 'frame', v: 'corners', name: 'Corner brackets', cost: 70 }, { id: 'f_dots', kind: 'frame', v: 'dots', name: 'Bead edge', cost: 80 },
  { id: 'f_bolt', kind: 'frame', v: 'bolt', name: 'Lightning edge', cost: 100 },
  { id: 'x_none', kind: 'face', v: '', name: 'No face', cost: 0 }, { id: 'x_smile', kind: 'face', v: 'smile', name: 'Smile', cost: 40 },
  { id: 'x_visor', kind: 'face', v: 'visor', name: 'Visor', cost: 60 }, { id: 'x_cat', kind: 'face', v: 'cat', name: 'Cat ears', cost: 70 },
  { id: 'x_sleepy', kind: 'face', v: 'sleepy', name: 'Sleepy', cost: 50 },
  { id: 'f_neon', kind: 'frame', v: 'neon', name: 'Neon double', cost: 90 }, { id: 'f_stripes', kind: 'frame', v: 'stripes', name: 'Hazard stripes', cost: 110 },
  { id: 'x_angry', kind: 'face', v: 'angry', name: 'Angry', cost: 60 }, { id: 'x_stars', kind: 'face', v: 'stars', name: 'Star eyes', cost: 80 }, { id: 'x_wink', kind: 'face', v: 'wink', name: 'Wink', cost: 60 },
  { id: 'd_sparks', kind: 'death', v: 'sparks', name: 'Sparks', cost: 90 }, { id: 'd_bubbles', kind: 'death', v: 'bubbles', name: 'Bubbles', cost: 110 },
];
const SHOP_SLOT = { death: 'dfx', frame: 'frm', face: 'fce' };

// ---------- strict validators (level codes, links and imported saves come from other people) ----------
function cleanLevel(o, id, withPal) {
  const int = (v, lo, hi) => clamp(Math.floor(+v) || 0, lo, hi);
  if (!o || typeof o !== 'object' || !Array.isArray(o.cols) || o.cols.length > 2000) throw new Error('bad level');
  for (const c of o.cols) if (typeof c !== 'string' || c.length > 18 || [...c].some(ch => !CELLS.includes(ch))) throw new Error('bad column');
  const song = int(o.song, 0, SONGS.length - 1);
  // texts: at most 30, each a whole cell position and 1 to 60 printable characters (no control or direction-override characters)
  let texts;
  if (o.texts !== undefined) {
    if (!Array.isArray(o.texts) || o.texts.length > 30) throw new Error('bad texts');
    texts = o.texts.map(t => {
      if (!t || typeof t !== 'object' || !Number.isInteger(t.i) || t.i < 0 || t.i > 2000 || !Number.isInteger(t.j) || t.j < 0 || t.j > 17 ||
        typeof t.text !== 'string' || !/^[^\x00-\x1f\x7f\u2028-\u202e\u2066-\u2069]{1,60}$/.test(t.text)) throw new Error('bad text');
      return { i: t.i, j: t.j, text: t.text };
    });
  }
  const L = { id, name: String(o.name || 'Imported').slice(0, 24), song, bg: int(o.bg, 0, BGS.length - 1), pal: (withPal ? int(o.pal, 0, 99) : song) % HUES.length, rows: int(o.rows, 9, 18), cols: o.cols.slice() };
  if (texts && texts.length) L.texts = texts;
  if (Number.isInteger(o.bpm) && o.bpm >= 60 && o.bpm <= 200) L.bpm = o.bpm;      // a music level keeps the tempo of its file
  if (withPal && Number.isInteger(o.rating) && o.rating >= 1 && o.rating <= 5) L.rating = o.rating;      // own saves only; links are rated again
  return L;
}

// A whole save from a file -> a clean copy with only known fields of the right type, or an Error.
function cleanSave(w) {
  if (!w || typeof w !== 'object' || w.app !== 'pulse-runner' || !w.save || typeof w.save !== 'object' || Array.isArray(w.save)) throw new Error('This is not a Pulse Runner save file.');
  const o = w.save, num = (v, lo, hi, d = 0) => { v = +v; return Number.isFinite(v) ? clamp(v, lo, hi) : d; };
  const int = (v, lo, hi, d = 0) => Math.floor(num(v, lo, hi, d));
  const bool = (v, d) => typeof v === 'boolean' ? v : d;
  const ids = (a, n, ok) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && /^[a-z][a-z0-9_]{0,23}$/i.test(x) && (!ok || ok(x))))].slice(0, n) : [];
  const out = {
    char: int(o.char, 0, CHARS.length - 1), hue: GLOWS.includes(o.hue) ? o.hue : HUES[0], trail: int(o.trail, 0, TRAILS.length - 1, 1),
    music: num(o.music, 0, 1, 0.5), sfx: num(o.sfx, 0, 1, 0.6), fx: bool(o.fx, true), unl: int(o.unl, 0, 99),
    shards: int(o.shards, 0, 1e7), xp: int(o.xp, 0, 1e8), own: ids(o.own, 40, x => SHOP.some(s => s.id === x)),
    dfx: SHOP.some(s => s.kind === 'death' && s.v === o.dfx) ? o.dfx : 'shatter', frm: SHOP.some(s => s.kind === 'frame' && s.v === o.frm) ? o.frm : '',
    fce: SHOP.some(s => s.kind === 'face' && s.v === o.fce) ? o.fce : '', theme: THEMES[o.theme] ? o.theme : 'neon',
    cb: bool(o.cb, false), vib: bool(o.vib, false), port: bool(o.port, false), ghost: bool(o.ghost, true), oneBest: int(o.oneBest, 0, 99999), misTotal: int(o.misTotal, 0, 99999), wt: {}, wk: {}, rec: bool(o.rec, false), gr: int(o.gr, 0, 99999), tut: ids(o.tut, 200, x => TUTOR.some(t => t.id === x)),
    ach: ids(o.ach, 60), stats: {}, totals: {}, songPick: {}, keys: {}, custom: [], mis: { wk: '', p: {}, done: [] },
    camp: { story: {}, end: o.camp && o.camp.end ? 1 : 0, mig: o.camp && o.camp.mig ? 1 : 0, old: o.camp && Array.isArray(o.camp.old) ? o.camp.old.filter(x => x === 'n3' || x === 'n5') : [] },
    endBest: int(o.endBest, 0, 1e7), duo: int(o.duo, 0, 1e7), daily: { days: {}, last: '', streak: 0, top: 0 },
  };
  if (o.wt && typeof o.wt === 'object') for (const w of ['0', '1', '2', '3']) { const v = +o.wt[w]; if (isFinite(v) && v > 1 && v < 99999) out.wt[w] = Math.round(v * 100) / 100; }
  if (o.wk && typeof o.wk === 'object') for (const w of Object.keys(o.wk).slice(0, 200)) if (/^\d{4}-W\d\d$/.test(w) && o.wk[w] === true) out.wk[w] = true;
  const day = /^\d{4}-\d\d-\d\d$/, dy = o.daily && typeof o.daily === 'object' ? o.daily : {};
  if (dy.days && typeof dy.days === 'object') for (const d of Object.keys(dy.days).filter(k => day.test(k)).sort().slice(-60)) {
    const r = dy.days[d]; if (r && typeof r === 'object') out.daily.days[d] = { b: int(r.b, 0, 100), c: int(r.c, 0, 3) };
  }
  if (day.test(dy.last)) out.daily.last = dy.last;
  out.daily.streak = int(dy.streak, 0, 99999); out.daily.top = int(dy.top, 0, 99999);
  const t = o.totals && typeof o.totals === 'object' ? o.totals : {};
  for (const k of ['jumps', 'deaths', 'time', 'wins', 'close']) out.totals[k] = num(t[k], 0, 1e9);
  const st = o.stats && typeof o.stats === 'object' && !Array.isArray(o.stats) ? o.stats : {};
  for (const id of Object.keys(st).slice(0, 300)) {
    if (!/^[a-z][a-z0-9_]{0,23}$/i.test(id) || !st[id] || typeof st[id] !== 'object') continue;
    const s = st[id], r = { best: int(s.best, 0, 100), pbest: int(s.pbest, 0, 100), coins: [] };
    if (Array.isArray(s.coins)) r.coins = [...new Set(s.coins.map(v => int(v, 0, 70000, -1)).filter(v => v >= 0))].slice(0, 40);
    if (s.flawless) r.flawless = true;
    if (+s.tt > 0) r.tt = num(s.tt, 0.1, 36000); if (s.medal) r.medal = int(s.medal, 0, 3);
    if (s.hb) r.hb = int(s.hb, 0, 100); if (s.sty) r.sty = int(s.sty, 0, 9999); if (s.gl === true) r.gl = true;
    if (Array.isArray(s.hist) && s.hist.length === 20) r.hist = s.hist.map(v => int(v, 0, 65535));
    if (typeof s.ghost === 'string' && ghostUnpack(s.ghost)) { r.ghost = s.ghost; r.gc = int(s.gc, 0, 12); r.gs = int(s.gs, 0, 1e7); }
    out.stats[id] = r;
  }
  const sp = o.songPick && typeof o.songPick === 'object' ? o.songPick : {};
  for (const id of Object.keys(sp).slice(0, 120)) if (/^[a-z][a-z0-9_]{0,23}$/i.test(id) && Number.isInteger(sp[id]) && sp[id] >= -1 && sp[id] < SONGS.length) out.songPick[id] = sp[id];
  const ky = o.keys && typeof o.keys === 'object' ? o.keys : {};
  for (const a of ['jump', 'pause', 'restart', 'cp']) if (typeof ky[a] === 'string' && /^[\x20-\x7e]{1,12}$/.test(ky[a])) out.keys[a] = ky[a].toLowerCase();
  if (o.camp && o.camp.story && typeof o.camp.story === 'object') for (const id of Object.keys(o.camp.story).slice(0, 60)) if (/^[a-z][a-z0-9_]{0,23}$/i.test(id)) out.camp.story[id] = 1;
  if (o.mis && typeof o.mis === 'object') {
    out.mis.wk = /^\d{4}-W\d\d$/.test(o.mis.wk) ? o.mis.wk : '';
    for (const m of MISSION_POOL) { if (o.mis.p && Number.isFinite(+o.mis.p[m.key])) out.mis.p[m.key] = num(o.mis.p[m.key], 0, 1e7); }
    out.mis.done = ids(o.mis.done, 12, x => MISSION_POOL.some(m => m.id === x));
  }
  if (Array.isArray(o.custom)) {
    const seen = new Set();
    for (const c of o.custom.slice(0, 200)) {
      if (!c || typeof c.id !== 'string' || !/^c\d{1,16}$/.test(c.id) || seen.has(c.id)) continue;
      seen.add(c.id); try { out.custom.push(cleanLevel(c, c.id, true)); } catch (e) { /* one bad level must not lose the whole backup */ }
    }
  }
  return out;
}
