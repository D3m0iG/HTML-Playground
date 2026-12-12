// Pulse Runner — simulation and levels. No DOM here, so the solver and tests can run it anywhere.
'use strict';

const T = 48, FLOOR = 480;                        // tile size, ground y (the ceiling depends on level height)
const DT = 1 / 240, SPEED = 420;                  // fixed physics step, base speed (px/s)
const SIZE = 44, MINI = 24;
const GRAV = 4200, JUMP = 916, PAD = 1265;        // cube: jump ≈ 2 tiles high, pad ≈ 4
const BALL_G = 3600, SHIP_A = 1800, SHIP_MAX = 480, TOL = 12;
const HOP_V = 600, HOP_T = 0.25;                  // hopper: hold longer to jump higher (1 to 4 tiles)
const FLUT_G = 3000, FLUT_V = 620;                // flutter: every press is a small hop, even in the air
const FALL_DELAY = 0.35;                          // falling platforms drop this long after being touched
const GLIDE_V = 90, GLIDE_LIFT = 420, GLIDE_G = 5000;   // glider: held = slow sink, each press = small lift
const SLOW_T = 2;                                 // time crystal: slow motion for this long (counted in real time)
const SLAM_V = 1300;                              // slam mode: a press in the air dives at this speed and breaks frail blocks
const DRIFT_A = 900, DRIFT_MAX = 520, BOUNCE_V = 0.85, BOUNCE_DROP = 1000;   // drift: a ship with momentum; bounce: auto hops, press to drop
const ORB_T = 1.5, ORB_K = 1.35, BELT_F = 0.45, BELT_B = 0.35, ROT_R = 1.6 * T;   // speed orb, conveyor push, rotating laser radius
const CLIMB_V = 330, SLIDE_V = 160;                 // wall block: hold to climb it, let go to slide down
const ZONE_UP = 1.2, ZONE_DOWN = 0.8, ZONE_K = 0.5, KEY_T = 8, POGO_T = 0.4, NEAR = 5;   // speed ramp zone, timed key, pogo charge, near-miss margin
const SWIM_A = 2600, SWIM_MAX = 330, ELAS_L = 4 * T, ELAS_K = 45, ELAS_SNAP = 9 * T, WJ_K = 1.05;   // water, elastic link of two bodies, wall-jump kick
const ORB_R = 2.2 * T, ORB_MAX = 2 * Math.PI;   // orbit node: reach, and one full turn at most
const MAG_G = 9000;                               // magnet: pull toward the surface it sticks to
const ICE_DELAY = 0.12, SPRING_T = 0.6, CANNON_V = 1300, CANNON_G = 2400, WIND_A = 1500;
const CHASE_V = SPEED * 0.9, CHASE_GAP = 4 * T, CHASE_MAX = 6 * T, INV_T = 0.5;   // chaser: slower than normal speed, faster than slow
const BPMS = [128, 138, 150, 132, 144, 160, 136, 152];      // per song, must match SONGS in game.js
const SPEEDS = { 1: 0.8, 2: 1, 3: 1.25, 4: 1.5 };
const MODES = { C: 'cube', S: 'ship', B: 'ball', W: 'wave', H: 'hopper', K: 'blink', F: 'flutter', P: 'glider', N: 'magnet', 5: 'slam', 7: 'rope', '<': 'bounce', '/': 'drift', 'þ': 'pogo', 'ð': 'hook' };
const GATES = '1234CSBWHKFmMDdgGzZRrPNUVw(){}LXI57</þðßłŝ';   // full-height gates, triggered by crossing them
const TRIGS = '%$';                               // invisible triggers: crossing them only emits an event
const SOLIDS = '#=~fip[]Abye6+-9:?"\'ø¤';
const CELLS = '#^vs=~fxljJoqa*chE.kn[]ipuAb@!>tYyeOQT68+-09:;,_?\\"\'&|`çøµæœ¤' + TRIGS + GATES;   // every character a level may contain

// Cell characters:  # block   ^ spike   v ceiling spike   s small spike   = moving platform   ~ blinking block
//   f falling platform   x saw   l laser emitter (beam goes up to the next block)
//   j jump pad   J ceiling pad   o jump ring   q gravity ring   a dash ring (hold to fly straight)
//   * coin   c crystal (decoration)   h colour change   E finish
//   k/n key 1/2, [ ] door 1/2 (solid until its key is taken)   i ice block   p spring block   u cannon
//   A/b beat blocks (A solid on even beats, b on odd)   @ shield   ! light, > t Y arrows right/up/down (decoration)
//   % $ triggers: shake / flash event
//   y hold block (solid while you press)   e release block (solid while you do not)   O/Q portal in / out (O sends you to the next Q to its right, speed kept)
//   + - conveyor (forward / back push while you stand on it)   0 switch   9 barrier (solid until the switch)   : bridge (solid after it)
//   ; patrol (a spiked ball that moves up and down)   , speed orb (1.5 s faster)   _ rotating laser
//   ? climbing wall (you cling to its side: hold = climb, release = slide)   \ phantom coin (only counts while you have not crashed this run)
//   " press-beat block (solid only while you press on an even beat)   ' release-beat block (solid only while you let go on an odd beat)
//   & alternative portal exit (take it by pressing when you enter O)   | speed ramp zone (the longer you stay, up to 1.5x)   ` timed key (opens door 1 for 8 s)
//   ç pulse coin (only counts while the blink phase is on)
//   œ orbit node (cube: press in the air near it to circle it while you hold)   ¤ box (run into it to push it; it fills the first spike it meets)
//   ø wall-jump block (slide down its side, each press kicks you up)   µ laser mirror (a beam that reaches it turns right)   æ water (hold to swim up)
//   T time crystal (slows everything for 2 s)   6 frail block (a slam breaks it)   8 swing node (rope anchor)
// Gates:  1-4 speed   C S B W H K F P N mode   m/M mini/normal   D/d dual/single   G/g gravity up/down
//         z/Z zoom out/normal   R/r mirror on/off   U/V/w wind up/down/off   ( ) dark on/off   { } chaser on/off   L/X/I low / heavy / normal gravity   5 slam mode   7 rope mode   < bounce mode   / drift mode   þ pogo mode (hold in the air to charge the next bounce)   ð hook mode (press in the air to be pulled to the next swing node)
//         ß boss phase (next phase of the boss)   ł elastic link (two bodies pull each other; too far apart and it snaps)   ŝ shadow (a mirrored copy that must also survive)

const platOff = t => Math.sin(t * 2.2) * T;       // moving platforms: one tile up and down
const blinkOn = t => Math.floor(t / 0.5) % 2 === 0;
const laserOn = (t, i) => Math.floor((t + i * 0.13) / 0.6) % 2 === 0;
const beatOf = (L, t) => Math.floor(t * (L.bpm || BPMS[L.song || 0]) / 60);   // L.bpm: a music level follows the tempo of its own file

// A level is drawn as segments of text rows (top row first); they are joined left to right
// into columns stored bottom-up, which is also the format the editor saves.
function seg(...rows) {
  const w = Math.max(...rows.map(r => r.length)), cols = [];
  for (let x = 0; x < w; x++) {
    let col = '';
    for (let j = 0; j < rows.length; j++) col += rows[rows.length - 1 - j][x] || '.';
    cols.push(col.replace(/\.+$/, ''));
  }
  return cols;
}

function compile(L) {
  L.rows = Math.max(9, Math.min(18, L.rows || 9, 18), ...L.cols.map(c => c.length));
  L.rows = Math.min(18, L.rows);
  L.ceil = FLOOR - L.rows * T;
  L.gates = {}; L.lasers = {}; L.hb = {}; L.hbs = []; L.rots = {}; L.hues = []; L.coinsTotal = 0; L.endX = 0;
  L.cols.forEach((col, i) => {
    for (let j = 0; j < col.length; j++) {
      const c = col[j];
      if (GATES.includes(c) || TRIGS.includes(c)) (L.gates[i] = L.gates[i] || []).push(c);
      else if (c === 'h') L.hues.push(i * T);
      else if (c === '*' || c === '\\' || c === 'ç') L.coinsTotal++;
      else if (c === 'E' && !L.endX) L.endX = i * T;
      else if (c === '_') (L.rots[i] = L.rots[i] || []).push([i * T + T / 2, FLOOR - (j + 0.5) * T]);
      else if (c === 'l') {                        // beam runs from the emitter up to the next block (or the ceiling)
        let k = j + 1; while (k < L.rows && !SOLIDS.includes(col[k] || '.') && col[k] !== 'µ') k++;
        (L.lasers[i] = L.lasers[i] || []).push([j, k]);
        if (col[k] === 'µ') {                       // a mirror turns the beam right, up to the next block (at most 40 columns)
          let a = i + 1; while (a < Math.min(L.cols.length, i + 41) && !SOLIDS.includes((L.cols[a] || '')[k] || '.')) (L.hb[a] = L.hb[a] || []).push([k, i]), a++;
          L.hbs.push([i, k, a]);
        }
      }
    }
  });
  if (!L.endX) L.endX = (L.cols.length + 4) * T;
  return L;                                        // optional L.texts [{i, j, text}] is kept untouched
}

const newBody = L => ({ y: FLOOR - SIZE, vy: 0, g: 1, ground: true, rot: 0, boost: 0, dash: false, on: '', wait: 0, stand: 0, fly: false, slam: false, rope: null, hk: null, ch: 0, orb: null });
// mods (all optional): mini, flip (start upside down), speed (+N speed steps), mirror (view only), zen (cannot die)
function newState(L, mods) {
  mods = mods || {};
  const sp = mods.speed || 0;
  const S = { t: 0, x: 0, speed: SPEEDS[Math.max(1, Math.min(4, 2 + sp))], mode: 'cube', mini: false, zoom: 1, mirror: !!mods.mirror,
    held: false, click: false, dead: false, won: false, b: [newBody(L)], coins: [], used: [], fall: {}, ev: [],
    mods, sp, pb: null, bxn: 0, ph: 0, teth: false, gs: 1, zs: 0, zin: false, kt: 0, gz: [], flaw: true, sw: false, bst: 0, slow: 0, dt: DT, port: null, keys: [], shield: mods.shield ? 1 : 0, inv: 0, wind: 0, dark: false, chase: null };
  if (mods.mini) gate(S, 'm');
  if (mods.flip) Object.assign(S.b[0], { g: -1, y: L.ceil });
  S.ev.length = 0;
  return S;
}
const clone = S => ({ ...S, pb: S.pb && { ...S.pb }, b: S.b.map(b => ({ ...b, orb: b.orb && { ...b.orb } })), coins: S.coins.slice(), used: S.used.slice(), fall: { ...S.fall }, keys: S.keys.slice(), gz: S.gz.slice(), ev: [] });
const sizeOf = S => S.mini ? MINI : SIZE;

function isSolid(L, S, i, j) {
  const c = (L.cols[i] || '')[j];
  if (c === '#' || c === '=' || c === 'i' || c === 'p' || c === 'ø' || c === '?') return true;
  if (c === '¤') return !S.used.includes(i * 32 + j);      // a box that was pushed away is no longer here
  if (c === '~') return blinkOn(S.t);
  if (c === 'f') { const t0 = S.fall[i * 32 + j]; return t0 === undefined || S.t - t0 <= FALL_DELAY; }
  if (c === '[' || c === ']') return !S.keys.includes(c === '[' ? 1 : 2) && !(c === '[' && S.kt > 0);
  if (c === '"') return S.held && beatOf(L, S.t) % 2 === 0;      // mute blocks: solid only if you press on an even beat / let go on an odd beat
  if (c === '\'') return !S.held && beatOf(L, S.t) % 2 === 1;
  if (c === '9') return !S.sw;
  if (c === ':') return S.sw;
  if (c === '6') return !S.used.includes(i * 32 + j);
  if (c === 'y') return S.held;
  if (c === 'e') return !S.held;
  if (c === 'A' || c === 'b') return (beatOf(L, S.t) % 2 === 0) === (c === 'A');
  return false;
}

function gate(S, c) {
  if (c === '%' || c === '$') { S.ev.push(c === '%' ? 'shake' : 'flash'); return; }
  if (SPEEDS[c]) S.speed = SPEEDS[Math.max(1, Math.min(4, +c + (S.sp || 0)))];
  else if (c === 'U' || c === 'V' || c === 'w') S.wind = c === 'U' ? -1 : c === 'V' ? 1 : 0;
  else if (c === '(' || c === ')') S.dark = c === '(';
  else if (c === '{') { if (S.chase === null) S.chase = S.x - CHASE_GAP; }
  else if (c === '}') S.chase = null;
  else if (MODES[c]) { if (S.mode !== MODES[c]) { S.mode = MODES[c]; for (const b of S.b) { b.vy *= 0.5; b.boost = 0; b.dash = false; b.slam = false; b.rope = null; b.hk = null; b.orb = null; } } }
  else if (c === 'm' || c === 'M') {
    const mini = c === 'm';
    if (mini !== S.mini) { const d = SIZE - MINI; for (const b of S.b) if (b.g > 0) b.y += mini ? d : -d; S.mini = mini; }
  }
  else if (c === 'L' || c === 'X' || c === 'I') S.gs = c === 'L' ? 0.55 : c === 'X' ? 1.5 : 1;
  else if (c === 'D') { if (S.b.length < 2) S.b.push({ ...S.b[0], g: -S.b[0].g, vy: 0, ground: false, rope: null, slam: false, hk: null, orb: null }); for (const o of S.b) o.orb = null; }
  else if (c === 'd') { S.b.length = 1; S.teth = false; }
  else if (c === 'ß') { S.ph++; S.ev.push('phase'); return; }
  else if (c === 'ł') S.teth = true;
  else if (c === 'ŝ') { if (S.b.length < 2) S.b.push({ ...S.b[0], g: -S.b[0].g, vy: 0, ground: false, rope: null, slam: false, hk: null, fly: false, dash: false, sh: true }); }
  else if (c === 'z' || c === 'Z') S.zoom = c === 'z' ? 0.72 : 1;
  else if (c === 'R' || c === 'r') S.mirror = (c === 'R') !== !!(S.mods && S.mods.mirror);
  else if (S.b.length === 1) S.b[0].g = c === 'G' ? -1 : 1;   // gravity gates are ignored while dual
  S.ev.push('gate');
}

// y of the next surface the body would rest on when pulled in direction g (1 = down)
function surf(L, S, b, s, g) {
  let y = g > 0 ? FLOOR - s : L.ceil;
  for (let i = Math.floor(S.x / T); i <= Math.floor((S.x + s - 0.01) / T); i++) {
    for (let j = 0; j < L.rows; j++) {
      if (!isSolid(L, S, i, j)) continue;
      const top = FLOOR - (j + 1) * T;
      if (g > 0 && top >= b.y + s - 1) y = Math.min(y, top - s);
      if (g < 0 && top + T <= b.y + 1) y = Math.max(y, top + T);
    }
  }
  return y;
}
// blink mode: flip gravity and jump straight to the next surface in that direction
function teleport(L, S, b, s) { b.g = -b.g; b.vy = 0; b.y = surf(L, S, b, s, b.g); }

// ground jump strength: ice holds the jump back for ICE_DELAY, a spring charges while you stand on it
function groundJump(S, b) {
  if (b.on === 'i' && (b.wait += DT) < ICE_DELAY) return 0;
  return (S.mini ? 0.8 : 1) * (b.on === 'p' ? 1 + 0.5 * Math.min(1, b.stand / SPRING_T) : 1);
}

function stepBody(L, S, b, click) {
  const s = sizeOf(S), m = S.mode, k = S.mini ? 0.8 : 1, dt = S.dt, gs = S.gs;
  let usedClick = false, jk;
  if (!S.held || !b.ground) b.wait = 0;
  b.stand = b.ground && b.on === 'p' ? b.stand + dt : 0;
  if (b.dash && !S.held) b.dash = false;
  b.wet = false;
  for (let i = Math.floor(S.x / T); i <= Math.floor((S.x + s - 0.01) / T) && !b.wet; i++)
    for (let j = Math.max(0, Math.floor((FLOOR - b.y - s) / T)); j <= Math.floor((FLOOR - b.y - 0.01) / T); j++) if ((L.cols[i] || '')[j] === 'æ') { b.wet = true; break; }
  if (b.sh) b.vy = (L.ceil + FLOOR - S.b[0].y - s - b.y) / dt;     // shadow: always the mirror image of the first body
  else if (b.fly) b.vy += b.g * CANNON_G * dt;              // cannon: a fixed arc, input is ignored until landing
  else if (b.dash) b.vy = 0;
  else if (b.wet && m !== 'ship' && m !== 'wave' && m !== 'drift') {     // water: hold to swim up, let go to sink slowly
    b.vy = Math.max(-SWIM_MAX, Math.min(SWIM_MAX, b.vy + (S.held ? -1 : 1) * b.g * SWIM_A * dt));
  } else if (m === 'cube') {
    if (b.ground && S.held && (jk = groundJump(S, b))) { b.vy = -b.g * JUMP * jk; usedClick = true; S.ev.push('jump'); }
    else if (click && !b.ground && !b.orb && S.b.length === 1) {       // orbit: lock onto a node in reach
      const cx = S.x + s / 2, cy = b.y + s / 2;
      for (let i = Math.floor((cx - ORB_R) / T); i <= Math.floor((cx + ORB_R) / T) && !b.orb; i++) {
        const col = L.cols[i] || '';
        for (let j = 0; j < col.length; j++) if (col[j] === 'œ' && !S.used.includes(i * 32 + j)) {
          const nx = i * T + T / 2, ny = FLOOR - (j + 0.5) * T, R = Math.hypot(cx - nx, cy - ny);
          if (R <= ORB_R && R > 12) { S.used.push(i * 32 + j); b.orb = { cx: nx, cy: ny, R, a: Math.atan2(cy - ny, cx - nx), left: ORB_MAX }; usedClick = true; S.ev.push('rope'); break; }
        }
      }
    }
    if (b.orb && S.held && b.orb.left > 0 && S.b.length === 1) {        // clockwise on screen, at running speed
      const O = b.orb, da = SPEED * S.speed * dt / O.R; O.a += da; O.left -= da;
      S.x = O.cx + Math.cos(O.a) * O.R - s / 2;
      b.vy = (O.cy + Math.sin(O.a) * O.R - s / 2 - b.y) / dt;
    } else {
      if (b.orb) { b.vy = Math.cos(b.orb.a) * JUMP * 1.3; b.orb = null; }     // let go: flung along the circle (from its left side: high up)
      b.vy += b.g * GRAV * gs * dt;
    }
  } else if (m === 'slam') {                        // cube that can dive: a press in the air drops fast and breaks frail blocks
    if (b.ground && S.held && (jk = groundJump(S, b))) { b.vy = -b.g * JUMP * jk; usedClick = true; S.ev.push('jump'); }
    else if (click && !b.ground && !b.slam) { b.vy = b.g * SLAM_V; b.slam = true; usedClick = true; S.ev.push('slam'); }
    b.vy += b.g * GRAV * gs * dt;
  } else if (m === 'rope') {                        // cube that can grab a rope in the air: swing on the arc, let go to fly
    if (b.ground && S.held && (jk = groundJump(S, b))) { b.vy = -b.g * JUMP * jk; usedClick = true; S.ev.push('jump'); }
    else if (click && !b.ground && !b.rope) {
      const cx = S.x + s / 2, cy = b.y + s / 2;
      let ax = cx + 2 * T, ay = L.ceil;                // the ceiling two tiles ahead, or a swing node (8) that is closer
      for (let i = Math.floor(cx / T); i <= Math.floor((cx + 4 * T) / T); i++) {
        const j = (L.cols[i] || '').indexOf('8'); if (j < 0) continue;
        const nx = i * T + T / 2, ny = FLOOR - (j + 0.5) * T;
        if (nx > cx + T / 2 && Math.hypot(nx - cx, ny - cy) < Math.hypot(ax - cx, ay - cy)) { ax = nx; ay = ny; }
      }
      b.rope = { ax, ay, len: Math.hypot(ax - cx, ay - cy), up: cy < ay ? -1 : 1 }; usedClick = true; S.ev.push('rope');
    }
    if (b.rope && S.held) {
      const R = b.rope, dx = S.x + s / 2 - R.ax;
      if (Math.abs(dx) >= R.len) b.rope = null;
      else b.vy = (R.ay + R.up * Math.sqrt(R.len * R.len - dx * dx) - s / 2 - b.y) / dt;
    } else b.rope = null;
    if (!b.rope) b.vy += b.g * GRAV * gs * dt;
  } else if (m === 'bounce') {                      // hops by itself; a press in the air drops fast
    if (b.ground) { b.vy = -b.g * JUMP * BOUNCE_V * k; S.ev.push('jump'); }
    else if (click) { b.vy = b.g * BOUNCE_DROP; usedClick = true; S.ev.push('slam'); }
    b.vy += b.g * GRAV * gs * dt;
  } else if (m === 'pogo') {                        // bounces by itself; holding in the air charges the next bounce
    if (b.ground) { b.vy = -b.g * JUMP * (0.65 + 0.95 * Math.min(1, b.ch / POGO_T)) * k; b.ch = 0; S.ev.push('jump'); }
    else if (S.held) b.ch = Math.min(POGO_T, b.ch + dt);
    b.vy += b.g * GRAV * gs * dt;
  } else if (m === 'hook') {                        // cube; a press in the air hooks the next swing node ahead and pulls you to it
    if (b.ground && S.held && (jk = groundJump(S, b))) { b.vy = -b.g * JUMP * jk; usedClick = true; S.ev.push('jump'); }
    else if (click && !b.ground && !b.hk) {
      const cx = S.x + s / 2, cy = b.y + s / 2; let best = null;
      for (let i = Math.floor(cx / T) + 1; i <= Math.floor((cx + 6 * T) / T); i++) {
        const j = (L.cols[i] || '').indexOf('8'); if (j < 0) continue;
        best = { ax: i * T + T / 2, ay: FLOOR - (j + 0.5) * T, x0: cx, y0: cy }; break;
      }
      if (best) { b.hk = best; usedClick = true; S.ev.push('rope'); }
    }
    if (b.hk) {
      const H = b.hk, f = (S.x + s / 2 - H.x0) / (H.ax - H.x0);
      if (f >= 1) b.hk = null; else b.vy = (H.y0 + (H.ay - H.y0) * f - s / 2 - b.y) / dt;
    }
    if (!b.hk) b.vy += b.g * GRAV * gs * dt;
  } else if (m === 'drift') {                       // a ship with momentum: it keeps going after you let go
    b.vy = Math.max(-DRIFT_MAX, Math.min(DRIFT_MAX, b.vy + (S.held ? -1 : 1) * b.g * DRIFT_A * dt));
  } else if (m === 'glider') {
    let v = b.vy * b.g;
    if (click) { v = -GLIDE_LIFT * k; usedClick = true; S.ev.push('jump'); }
    else v = S.held ? v + (GLIDE_V - v) * Math.min(1, 6 * dt) : v + GLIDE_G * dt;
    b.vy = v * b.g;
  } else if (m === 'magnet') {                      // press: stick to the other surface, or the nearer one if airborne
    if (click) {
      b.g = b.ground ? -b.g : surf(L, S, b, s, 1) - b.y <= b.y - surf(L, S, b, s, -1) ? 1 : -1;
      usedClick = true; S.ev.push('snap');
    }
    b.vy += b.g * MAG_G * dt;
  } else if (m === 'hopper') {
    if (b.ground && S.held && (jk = groundJump(S, b))) { b.vy = -b.g * HOP_V * jk; b.boost = HOP_T; usedClick = true; S.ev.push('jump'); }
    else if (b.boost > 0 && S.held) { b.vy = -b.g * HOP_V * k; b.boost -= dt; }
    else { b.boost = 0; b.vy += b.g * GRAV * gs * dt; }
  } else if (m === 'flutter') {
    if (click) { b.vy = -b.g * FLUT_V * k; usedClick = true; S.ev.push('jump'); }
    b.vy += b.g * FLUT_G * gs * dt;
  } else if (m === 'blink') {
    if (b.ground && click) { teleport(L, S, b, s); usedClick = true; S.ev.push('blink'); }
    b.vy += b.g * GRAV * gs * dt;
  } else if (m === 'ball') {
    if (b.ground && click) { b.g = -b.g; b.vy = b.g * 250; usedClick = true; S.ev.push('jump'); }
    b.vy += b.g * BALL_G * gs * dt;
  } else if (m === 'ship') {
    b.vy = Math.max(-SHIP_MAX, Math.min(SHIP_MAX, b.vy + (S.held ? -1 : 1) * b.g * SHIP_A * dt));
  } else b.vy = (S.held ? -1 : 1) * b.g * SPEED * S.speed * (S.mini ? 2 : 1);   // wave: straight diagonals
  if (S.wind && m !== 'wave' && !b.dash && !b.fly && !b.sh) b.vy += S.wind * WIND_A * dt;
  b.vy = Math.max(-1500, Math.min(1500, b.vy));

  const py = b.y, free = m === 'ship' || m === 'wave' || m === 'drift';
  const wasG = b.ground;                            // on the ground before this step (a wall met on foot without pressing crashes you)
  b.y += b.vy * dt; b.ground = false; b.on = '';
  if (b.y + s >= FLOOR) { b.y = FLOOR - s; if (b.vy > 0) b.vy = 0; if (b.g > 0 || free) b.ground = true; }
  if (b.y <= L.ceil) { b.y = L.ceil; if (b.vy < 0) b.vy = 0; if (b.g < 0 || free) b.ground = true; }

  for (let i = Math.floor(S.x / T); i <= Math.floor((S.x + s - 0.01) / T); i++) {
    const col = L.cols[i]; if (!col) continue;
    const left = i * T;
    if (left >= S.x + s) continue;                 // a wall in an earlier column pushed you back out of this one
    for (let j = 0; j < col.length; j++) {
      const c = col[j]; if (c === '.') continue;
      const key = i * 32 + j; let top = FLOOR - (j + 1) * T;
      if (SOLIDS.includes(c)) {
        if (!isSolid(L, S, i, j)) continue;
        if (c === '=') top += platOff(S.t);
        if (b.y + s <= top || b.y >= top + T) continue;
        if (c === '6' && b.slam && b.vy > 0 && b.g > 0 && py + s <= top + TOL) { S.used.push(key); S.ev.push('smash'); continue; }
        let landed = true;
        if (m === 'wave') { S.dead = true; landed = false; }
        else if (b.vy >= 0 && py + s <= top + TOL && (b.g > 0 || free) && !(c === 'ø' && col[j + 1] === 'ø')) { b.y = top - s; b.vy = 0; b.ground = true; b.on = c; }
        else if (b.vy <= 0 && py >= top + T - TOL && (b.g < 0 || free) && !(c === 'ø' && col[j - 1] === 'ø')) { b.y = top + T; b.vy = 0; b.ground = true; b.on = c; }
        else if (c === '¤' && !S.pb && m !== 'wave' && !b.sh) {      // box: start pushing it
          S.used.push(key); S.pb = { j, x: S.x + s }; landed = false; S.ev.push('crack');
        }
        else if ((c === 'ø' || c === '?') && wasG && !S.held && m !== 'wave' && m !== 'bounce' && m !== 'pogo') { S.dead = true; landed = false; }   // no endless standing at a wall
        else if (c === 'ø' && m !== 'wave' && !b.sh) {       // wall jump: slide down the side; a press kicks you up
          S.x = Math.min(S.x, left - s - 0.01); landed = false;
          if (click) { b.vy = -b.g * JUMP * WJ_K * k; usedClick = true; S.ev.push('jump'); }
          else if (b.vy * b.g > -SLIDE_V) b.vy = b.g * SLIDE_V;
        }
        else if (c === '?' && m !== 'wave') { S.x = Math.min(S.x, left - s - 0.01); b.vy = S.held ? -b.g * CLIMB_V : b.g * SLIDE_V; landed = false; }
        else { S.dead = true; landed = false; }
        if (landed && c === 'f' && S.fall[key] === undefined) {      // the whole platform starts to drop
          for (let a = i; (L.cols[a] || '')[j] === 'f'; a--) if (S.fall[a * 32 + j] === undefined) S.fall[a * 32 + j] = S.t;
          for (let a = i + 1; (L.cols[a] || '')[j] === 'f'; a++) if (S.fall[a * 32 + j] === undefined) S.fall[a * 32 + j] = S.t;
          S.ev.push('crack');
        }
      } else if (c === '^' || c === 'v') {            // forgiving hitbox: the middle of the spike
        if (S.used.includes(key)) { /* filled by a box */ } else if (S.x + s > left + 14 && S.x < left + T - 14 &&
            (c === '^' ? b.y + s > top + 18 && b.y < top + T : b.y < top + 30 && b.y + s > top)) S.dead = true;
        else if (S.x + s > left + 14 - NEAR && S.x < left + T - 14 + NEAR && (c === '^' ? b.y + s > top + 18 - NEAR && b.y < top + T : b.y < top + 30 + NEAR && b.y + s > top) && !S.gz.includes(key)) { S.gz.push(key); S.ev.push('graze'); }
      } else if (c === 's') {
        if (!S.used.includes(key) && S.x + s > left + 16 && S.x < left + T - 16 && b.y + s > top + 34 && b.y < top + T) S.dead = true;
      } else if (c === ';') {                         // patrol: a spiked ball that rides up and down
        const cx = left + 24, cy = top + 24 + Math.sin(S.t * 2.2 + i) * T * 1.3;
        const dx = cx - Math.max(S.x, Math.min(cx, S.x + s)), dy = cy - Math.max(b.y, Math.min(cy, b.y + s));
        if (dx * dx + dy * dy < 17 * 17) S.dead = true;
      } else if (c === 'x') {                         // saw: circle against the body's square
        const cx = left + 24, cy = top + 24;
        const dx = cx - Math.max(S.x, Math.min(cx, S.x + s)), dy = cy - Math.max(b.y, Math.min(cy, b.y + s));
        if (dx * dx + dy * dy < 20 * 20) S.dead = true;
      } else if (b.y + s > top - 8 && b.y < top + T + 8) {
        if (c === '*') { if (!S.coins.includes(key)) { S.coins.push(key); S.ev.push('coin'); } }
        else if (c === '\\') { if (S.flaw && !S.coins.includes(key)) { S.coins.push(key); S.ev.push('coin'); } }
        else if (c === 'k' || c === 'n' || c === '@') {
          if (!S.used.includes(key)) {
            S.used.push(key);
            if (c === '@') { S.shield = 1; S.ev.push('shield'); }
            else { const id = c === 'k' ? 1 : 2; if (!S.keys.includes(id)) S.keys.push(id); S.ev.push('key'); }
          }
        } else if (c === '|') { S.zin = true;
        } else if (c === '`') {
          if (!S.used.includes(key)) { S.used.push(key); S.kt = KEY_T; S.ev.push('key'); }
        } else if (c === 'ç') { if (blinkOn(S.t) && !S.coins.includes(key)) { S.coins.push(key); S.ev.push('coin'); }
        } else if (c === '0' || c === ',') {
          if (!S.used.includes(key)) {
            S.used.push(key);
            if (c === '0') { S.sw = !S.sw; S.ev.push('switch'); } else { S.bst = ORB_T; S.ev.push('orb'); }
          }
        } else if (c === 'T') {
          if (!S.used.includes(key)) { S.used.push(key); S.slow = SLOW_T; S.ev.push('slow'); }
        } else if (c === 'O') {
          if (!S.used.includes(key) && !S.port) {
            let tc = 'Q';                                  // holding when you enter takes the & exit, if there is one ahead
            if (S.held) for (let pi = i + 1; pi < L.cols.length; pi++) if ((L.cols[pi] || '').includes('&')) { tc = '&'; break; }
            for (let pi = i + 1; pi < L.cols.length && !S.port; pi++) {
              const col = L.cols[pi] || '', pj = col.indexOf(tc);
              if (pj >= 0) S.port = { x: pi * T, y: FLOOR - (pj + 1) * T + (T - s) / 2, k: b };
            }
            if (S.port) { S.used.push(key); S.ev.push('portal'); }
          }
        } else if (c === 'u') {
          if (!b.fly) {
            b.fly = true; b.ground = false; b.dash = false; b.boost = 0;
            b.y = top + (T - s) / 2; b.vy = -b.g * CANNON_V; S.ev.push('cannon');
          }
        } else if (c === 'o' || c === 'q' || c === 'a') {
          if (click && !free && !S.used.includes(key)) {
            if (c === 'o') b.vy = -b.g * JUMP * k;
            else if (c === 'q') { b.g = -b.g; b.vy = b.g * 300; }
            else { b.dash = true; b.vy = 0; }
            b.boost = 0; usedClick = true; S.used.push(key); S.ev.push('ring');
          }
        } else if (c === 'j' ? b.g > 0 && b.y + s > top + T - 16 : c === 'J' && b.g < 0 && b.y < top + 16) {
          if (m !== 'wave') {
            b.vy = -b.g * PAD * k; b.boost = 0; b.dash = false;
            if (!S.used.includes(key)) { S.used.push(key); S.ev.push('pad'); }
          }
        }
      }
    }
    const ls = L.lasers[i];
    if (ls && laserOn(S.t, i) && S.x + s > left + 18 && S.x < left + 30)
      for (const [j, k2] of ls) if (b.y < FLOOR - (j + 1) * T && b.y + s > FLOOR - k2 * T) S.dead = true;
    for (const [k2, src] of L.hb[i] || []) {        // a beam turned by a mirror: a thin line across the row
      const yc = FLOOR - (k2 + 0.5) * T;
      if (laserOn(S.t, src) && b.y < yc + 5 && b.y + s > yc - 5) S.dead = true;
    }
  }
  for (let ci = Math.floor((S.x - ROT_R) / T); ci <= Math.floor((S.x + s + ROT_R) / T); ci++) {      // rotating lasers: a bar through the centre, tested at points along it
    for (const [rx, ry] of L.rots[ci] || []) {
      const a = S.t * 1.8 + ci;
      for (let q = -8; q <= 8; q++) {
        const px = rx + Math.cos(a) * ROT_R * q / 8, py2 = ry + Math.sin(a) * ROT_R * q / 8;
        if (px > S.x + 2 && px < S.x + s - 2 && py2 > b.y + 2 && py2 < b.y + s - 2) S.dead = true;
      }
    }
  }
  if (b.fly && b.ground) b.fly = false;
  if (b.ground) { b.slam = false; b.rope = null; b.hk = null; b.orb = null; }
  if (m === 'cube' || m === 'slam' || m === 'rope' || m === 'bounce' || m === 'pogo' || m === 'hook') b.rot = b.ground || b.dash ? Math.round(b.rot / 90) * 90 : b.rot + 400 * b.g * dt;
  else if (m === 'ball') b.rot += 520 * b.g * dt;
  else b.rot = 0;
  return usedClick;
}

function step(L, S, held) {
  if (held && !S.held) S.click = true;     // a press stays "live" until something uses it or it is released
  if (!held) S.click = false;
  S.held = held;
  const dt = S.dt = S.slow > 0 ? DT * 0.5 : DT;
  if (S.slow > 0) S.slow = Math.max(0, S.slow - DT);
  S.t += dt; S.zin = false; S.x += SPEED * S.speed * dt * (S.bst > 0 ? ORB_K : 1) * (1 + ZONE_K * S.zs);
  if (S.kt > 0) S.kt = Math.max(0, S.kt - DT);
  if (S.bst > 0) S.bst = Math.max(0, S.bst - DT);
  const s = sizeOf(S);
  for (let i = Math.floor(S.x / T); i <= Math.floor((S.x + s) / T); i++) {
    if (L.gates[i] && S.x + s >= i * T + T / 2 && !S.used.includes(-i - 1)) {
      S.used.push(-i - 1);
      for (const c of L.gates[i]) gate(S, c);
    }
  }
  const click = S.click, n = S.b.length;
  let used = false;
  for (let k = 0; k < n; k++) used = stepBody(L, S, S.b[k], click) || used;
  if (used) S.click = false;
  if (S.pb) {                              // a pushed box: it stays in front of you, drops into gaps, fills the first spike, is crushed by nothing
    const P = S.pb, by = S.b[0].y, top = FLOOR - (P.j + 1) * T;
    if (by + s > top + 4 && by < top + T - 4 && S.x + s >= P.x && S.x + s - P.x < T / 2) P.x = S.x + s;      // pushed only from behind at its height; jump over it and it stays
    const c0 = Math.floor(P.x / T), c1 = Math.floor((P.x + T - 1) / T);
    while (P.j > 0 && ![c0, c1].some(ci => isSolid(L, S, ci, P.j - 1))) P.j--;          // nothing below: it drops a row
    for (const ci of [c0, c1]) {
      const ch = (L.cols[ci] || '')[P.j], k2 = ci * 32 + P.j;
      if ((ch === '^' || ch === 's') && !S.used.includes(k2)) { S.used.push(k2); S.bxn++; S.pb = null; S.ev.push('smash'); break; }
      if (ci > c0 - 1 && isSolid(L, S, ci, P.j) && ci * T < P.x + T) { S.dead = true; S.pb = null; break; }   // pinned against a wall
    }
  }
  if (S.teth && n > 1) {                   // elastic link: past its rest length the two bodies pull toward each other
    const [a, c] = S.b, d = c.y - a.y, over = Math.abs(d) - ELAS_L;
    if (Math.abs(d) > ELAS_SNAP) { S.dead = true; S.ev.push('tear'); }
    else if (over > 0) { const f = Math.sign(d) * ELAS_K * over * dt; if (!a.sh && !a.ground) a.vy += f; if (!c.sh && !c.ground) c.vy -= f; }
  }
  S.zs = S.zin ? Math.min(1, S.zs + dt / ZONE_UP) : Math.max(0, S.zs - dt / ZONE_DOWN);
  { const bb = S.b.find(b => b.ground && (b.on === '+' || b.on === '-')); if (bb) S.x = Math.max(0, S.x + (bb.on === '+' ? BELT_F : -BELT_B) * SPEED * S.speed * dt); }
  if (S.port) {                            // portal: jump ahead to the matching exit, applying the gates we skip over
    const P = S.port; S.port = null;
    for (let gi = Math.floor(S.x / T); gi < Math.floor(P.x / T); gi++)
      if (L.gates[gi] && !S.used.includes(-gi - 1)) { S.used.push(-gi - 1); for (const c of L.gates[gi]) gate(S, c); }
    S.x = P.x; P.k.y = P.y;
    for (const o of S.b) o.orb = null;     // an orbit does not survive a jump through a portal
    for (const o of S.b) if (o !== P.k) o.y = o.g > 0 ? FLOOR - sizeOf(S) : L.ceil;     // a second body lands on its own floor / ceiling
  }
  if (S.chase !== null) {                  // the chaser wall never drops more than CHASE_MAX behind
    S.chase = Math.max(S.chase + CHASE_V * dt, S.x - CHASE_MAX);
    if (S.chase >= S.x) S.dead = true;
  }
  if (S.inv > 0) S.inv -= DT;
  if (S.dead && (S.inv > 0 || S.mods.zen)) S.dead = false;
  else if (S.dead && S.shield) { S.dead = false; S.shield = 0; S.inv = INV_T; S.ev.push('shieldbreak'); }
  if (S.dead) S.ev.push('die');
  else if (S.x >= L.endX) { S.won = true; S.ev.push('win'); }
}

// A state as if the player had reached x: every gate before it applied, standing on the floor (or ceiling).
// Used by the editor to start a test in the middle of a level. Keys and shields picked up before x are not given.
function stateAt(L, x, mods) {
  const S = newState(L, mods);
  for (let i = 0; i < Math.floor(x / T); i++) {
    S.t += T / (SPEED * S.speed); S.x = i * T;
    if (L.gates[i]) { S.used.push(-i - 1); for (const c of L.gates[i]) gate(S, c); }
  }
  S.x = x; S.ev.length = 0;
  if (S.chase !== null) S.chase = x - CHASE_GAP;
  for (const b of S.b) { b.y = b.g > 0 ? FLOOR - sizeOf(S) : L.ceil; b.vy = 0; }
  return S;
}

const coinKeys = L => L.cols.flatMap((col, i) => [...col].map((c, j) => c === '*' || c === '\\' || c === 'ç' ? i * 32 + j : -1)).filter(k => k >= 0);

// Depth-first search over "hold / release" choices. Proves a level can be finished and returns the
// winning inputs (one character per SOLVE_K steps). With allCoins it also has to pick up every coin,
// with coin (a cell key i * 32 + j) just that one. mods are passed to newState. With start (a state) and toX
// it only has to survive from that state until x reaches toX.
const SOLVE_K = 6;
function solve(L, { maxNodes = 600000, allCoins = false, coin, mods, start, toX = Infinity } = {}) {
  const seen = new Set(), first = start ? clone(start) : newState(L, mods); first.p = '';
  const got = N => allCoins ? N.coins.length : coin !== undefined ? +N.coins.includes(coin) : '';
  const need = coin !== undefined ? [coin] : allCoins ? coinKeys(L) : [];    // a coin left behind ends the branch
  const stack = [first];
  let nodes = 0, far = 0;
  while (stack.length && nodes < maxNodes) {
    const S = stack.pop();
    for (const held of [true, false]) {             // "release" is pushed last, so it is tried first
      const N = clone(S); N.p = S.p + (held ? '1' : '0');
      for (let k = 0; k < SOLVE_K && !N.dead && !N.won; k++) step(L, N, held);
      nodes++;
      if (N.dead || need.some(c => N.x > ((c >> 5) + 2) * T && !N.coins.includes(c))) continue;
      if (N.x >= toX) return { ok: true, nodes, path: N.p };
      if (N.won) {
        if ((!allCoins || N.coins.length === L.coinsTotal) && (coin === undefined || N.coins.includes(coin))) return { ok: true, nodes, path: N.p };
        continue;
      }
      far = Math.max(far, N.x);
      const key = Math.round(N.x) + '|' + (N.held ? 1 : 0) + (N.click ? 1 : 0) + N.mode + got(N) +
        N.keys.join('') + (N.shield ? 'S' : '') + (N.inv > 0 ? Math.round(N.inv * 40) : '') + (N.slow > 0 ? 'T' + Math.ceil(N.slow * 20) : '') + N.gs + (N.teth ? 'E' : '') + (N.pb ? 'B' + N.pb.j : '') + N.bxn + (N.sw ? 'W' : '') + (N.zs > 0 ? 'Z' + Math.round(N.zs * 10) : '') + (N.kt > 0 ? 'K' + Math.ceil(N.kt) : '') + (N.bst > 0 ? 'O' + Math.ceil(N.bst * 20) : '') +
        N.b.map(b => '|' + (b.sh ? 'h' : '') + Math.round(b.y / 2) + ',' + Math.round(b.vy / 20) + ',' + b.g + (b.ground ? 'g' : '') + (b.dash ? 'd' : '') + (b.ch > 0 ? 'c' + Math.round(b.ch * 20) : '') + (b.hk ? 'H' + Math.round(b.hk.ax) : '') + (b.orb ? 'Q' + Math.round(b.orb.a * 20) : '') + (b.slam ? 'm' : '') + (b.rope ? 'R' + Math.round(b.rope.ax) + '_' + Math.round(b.rope.ay) : '') + (b.boost > 0 ? Math.round(b.boost * 40) : '') +
          (b.fly ? 'F' : '') + (b.wait ? Math.round(b.wait * 240) : '') + (b.on === 'p' ? Math.round(Math.min(b.stand, SPRING_T) * 20) : '')).join('');
      if (seen.has(key)) continue;
      seen.add(key); stack.push(N);
    }
  }
  return { ok: false, nodes, column: Math.floor(far / T), percent: Math.floor(far / L.endX * 100) };
}

// ---------- built-in levels ----------
const E9 = n => '.'.repeat(n);   // an empty row
const LEVELS = [
  { id: 'l1', name: 'First Pulse', diff: 1, song: 0, bg: 0, pal: 0, cols: [].concat(
    seg(E9(40), E9(40), E9(40), E9(40), E9(40), E9(40), E9(40), E9(40),
        '..........c..^.......^......^^.......h..'),
    seg(E9(40), E9(40), E9(40), E9(40),
        '.............*..........................',
        E9(40), E9(40),
        '....................###.................',
        '.....###...j.^^.....###......^.....c....'),
    seg(E9(40), E9(40), E9(40),
        '............*...........................',
        E9(40),
        '..........o.............................',
        E9(40),
        '.......o................................',
        '.....^^^^^^^^^......###......^^...h.....'),
    seg('..............v.......vv................',
        E9(40),
        '..................*.....................',
        E9(40), E9(40), E9(40), E9(40), E9(40),
        '....G...^^^^^^^^^^^^^^^^^^^^^^g.....c...'),
    seg(E9(48), E9(48), E9(48), E9(48), E9(48), E9(48),
        '..................................####..........',
        '..............................########..........',
        '..3.......^.......^^......############....h...E.')) },

  { id: 'l2', name: 'Sky Circuit', diff: 2, song: 1, bg: 1, pal: 2, cols: [].concat(
    seg(E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36),
        '........^......^^.......###.....S...'),
    seg('..................##.........*........##................',
        '..................##..................##................',
        '..................##..................##................',
        '..................##....................................',
        E9(56),
        '............................##..........................',
        '........##..................##..........................',
        '........##..................##........##................',
        '........##......^^^.........##........##......m...h.....'),
    seg('......########..########..########......',
        '......########............########......',
        '......########............########......',
        '..........................########......',
        '................########................',
        '................########................',
        '......########..########................',
        '......########..########..########......',
        '......########..########..########..MB..'),
    seg('..................vvvvvv...vvvvvvvvvvvv..........',
        '...............*................................',
        E9(48), E9(48),
        '............................########............',
        E9(48), E9(48), E9(48),
        '........^^^^^^...............^^^^^......h.g3C...'),
    seg(E9(48), E9(48), E9(48), E9(48), E9(48),
        '........................*.......................',
        E9(48),
        '......................##..........##............',
        '......^^......^^^.....##....^^....##..........E.')) },

  { id: 'l3', name: 'Fracture Line', diff: 3, song: 2, bg: 2, pal: 4, cols: [].concat(
    seg(E9(40), E9(40), E9(40), E9(40),
        '...................*....................',
        E9(40), E9(40),
        '..........====...~~~~...====............',
        '........^^^^^^^^^^^^^^^^^^^^........W...'),
    seg('................##..............##..............',
        '................##..............##..............',
        '................##..............##..............',
        '................##..............##..............',
        '........................##......##..............',
        '........##..............##......................',
        '........##........*.....##......................',
        '........##..............##......................',
        '........##..............##............h...CD....'),
    seg('..........v.......vv.......v....................',
        E9(48), E9(48), E9(48), E9(48), E9(48),
        '..............*.................................',
        E9(48),
        '..........^.......^^.......^......^.....d.......'),
    seg('......................##........................',
        '......................##........................',
        '......................##........................',
        '......................##........................',
        '................................##..............',
        '............##..................##..............',
        '............##..................##..............',
        '............##..................##..............',
        '..S.G.......##..................##......g.C..4..'),
    seg(E9(52), E9(52), E9(52), E9(52), E9(52), E9(52),
        '..............................o.....................',
        E9(52),
        '........^^.......j...^^^..^^^^^^^^.......^^^..h.E...')) },

  { id: 'l4', name: 'Gear Garden', diff: 3, song: 3, bg: 3, pal: 3, cols: [].concat(
    seg(E9(40), E9(40), E9(40), E9(40), E9(40),
        '....................x...................',
        '.........*..............................',
        E9(40),
        '........s.s......x.......ss.....x..h....'),
    seg(E9(40), E9(40), E9(40), E9(40),
        '.................*......................',
        E9(40), E9(40),
        '.........ffff..ffff..ffff...............',
        '.......^^^^^^^^^^^^^^^^^^^^......H......'),
    seg(E9(48), E9(48), E9(48), E9(48),
        '...............................*................',
        E9(48),
        '.......x....x....x........###...................',
        '..........................###...................',
        '.......s....s....s........###.......^^^.....C...'),
    seg(E9(44), E9(44), E9(44), E9(44), E9(44),
        '..............x.............................',
        E9(44), E9(44),
        '......j.....ss....^^....x.....^....x..h.E...')) },

  { id: 'l5', name: 'Tower Climb', diff: 4, song: 4, bg: 4, pal: 1, rows: 15, cols: [].concat(
    seg(E9(44), E9(44), E9(44), E9(44), E9(44), E9(44), E9(44),
        '...................*........................',
        '......................F.....................',
        '................#########...................',
        E9(44),
        '.............j..............................',
        '........#######.............................',
        E9(44),
        '...z.j....^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'),
    seg('...........##.........#.........................',
        '...........##.........#.........................',
        '...........##.........#.........................',
        '...........##.........#.........................',
        '............*.........#.........C...............',
        '................##....#.......##################',
        '................##..............................',
        '......##........##..............................',
        '......##........##....#.........................',
        '......##........##..............................',
        '......##........##..............................',
        '......##........##..............................',
        '......##........##..............................',
        '......##........##..............................',
        '^^^^^^##^^^^^^^^##^^^^l^^^^^^^^^^^^^^^^^^^^^^^^^'),
    seg('....................v.......v.....Jvvv..........',
        E9(48),
        '........................*.......................',
        '............q...................................',
        E9(48),
        '###########.....................................',
        E9(48), E9(48), E9(48), E9(48), E9(48), E9(48), E9(48), E9(48),
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^g....'),
    seg(E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36), E9(36),
        '..Z.......^^....x.....ss..x....h..E.')) },

  { id: 'l6', name: 'Mirror Storm', diff: 5, song: 5, bg: 5, pal: 5, cols: [].concat(
    seg(E9(40), E9(40), E9(40), E9(40), E9(40), E9(40),
        '.........a.....*........................',
        E9(40),
        '..........^^^^^^^^^^......R.....K.......'),
    seg('............*.vvvvv...vvvvvvvvv.................',
        E9(48),
        E9(48),
        E9(48),
        '......................#########.................',
        E9(48), E9(48), E9(48),
        '......^^^^^...........^^^^^^^^^.....r...gC4.....'),
    seg(E9(56), E9(56), E9(56), E9(56),
        '...................*....................................',
        E9(56),
        '..............................o.........................',
        E9(56),
        '........^^.......j...^^^..^^^^^^^^.......x..x.....h.E...')) },
];
// hard presets (modifiers the solver proves finishable): speed +1 everywhere except l3, where it is impossible
LEVELS.forEach(L => { L.hard = L.id === 'l3' ? { flip: true, mirror: true } : { speed: 1, mirror: true }; compile(L); });

// rate(L, opts): difficulty 1..5 from a solver run. Every press of the found path is moved 1 to 4 solver steps
// (25 ms each) earlier and later; w = how many of those moves still leave a way through the next second.
// Each press counts 1 / (1 + w), and the sum per second of play gives the rating.
const RATE_STEPS = [0.2, 0.3, 0.5, 0.9];
function rateInfo(L, opts = {}) {
  const r = solve(L, opts); if (!r.ok) return { score: Infinity, rating: 5 };
  const p = r.path, S = newState(L, opts.mods), at = [];
  for (let n = 0; n <= p.length; n++) { at.push(clone(S)); for (let k = 0; k < SOLVE_K; k++) step(L, S, p[n] === '1'); }
  const stuck = (n, held, s) => {                  // from at[n], force `held` for s steps, then look for a way on
    const N = clone(at[n]); for (let k = 0; k < s * SOLVE_K && !N.dead; k++) step(L, N, held);
    return N.dead || !solve(L, { start: N, toX: N.x + SPEED, maxNodes: 5000 }).ok;
  };
  let tight = 0;
  for (let n = 1; n < p.length; n++) if (p[n] === '1' && p[n - 1] === '0') {
    let w = 0;
    for (let s = 1; s <= 4 && n - s >= 0 && !stuck(n - s, true, s); s++) w++;
    for (let s = 1; s <= 4 && !stuck(n, false, s); s++) w++;
    tight += 1 / (1 + w);
  }
  const score = tight / (p.length * SOLVE_K * DT);
  return { score, rating: 1 + RATE_STEPS.filter(v => score >= v).length };
}
const rate = (L, opts) => rateInfo(L, opts).rating;

// ---------- level generator ----------
// Chunks: [difficulty, columns]. Each starts and ends flat on the floor in cube mode, normal gravity,
// speed and size, and holds one coin (dailyLevel keeps three of them, endlessLevel none).
const CHUNKS = [
  [1, seg('..........*.............',
          '........................',
          '.....^.......^^.........')],
  [1, seg('...........*..............',
          '..........###.............',
          '....##....###......^......')],
  [1, seg('.....*..........',
          '................',
          '................',
          '...j.^^^^.......')],
  [1, seg('........*...........',
          '....................',
          '....^..^...^........')],
  [2, seg('...........*........',
          '....................',
          '.......o............',
          '....^^^^^^..........')],
  [2, seg('....................................',
          '..........##..........##............',
          '..........##..........##............',
          '....................................',
          '....................*...............',
          '....................................',
          '.................##.................',
          '.................##.................',
          '..S..............##..........C......')],
  [2, seg('............vvvvv...........',
          '............................',
          '............................',
          '............................',
          '..........*.................',
          '............................',
          '............................',
          '.......................g....',
          '..B..^^^^^.............C....')],
  [2, seg('.......x.......*......',
          '......................',
          '...s.....s.s....ss....')],
  [3, seg('...........vvvvvvv..........',
          '............................',
          '............................',
          '............................',
          '.............*..............',
          '............................',
          '............................',
          '............................',
          '..W..^^^^^^.......^^^^^.C...')],
  [3, seg('.............*.........',
          '.......................',
          '.......................',
          '.........#.............',
          '..H..^^^^#^^^^^...C....')],
  [3, seg('...........*..........',
          '......................',
          '...ffff..ffff.........',
          '.^^^^^^^^^^^^^^.......')],
  [3, seg('.........*.................',
          '...........................',
          '...........................',
          '...........................',
          '..Pj..^^^^^^^^^^^^^^...C...')],
  [3, seg('................*...........',
          '..............####..........',
          '..............####..........',
          '..............####..........',
          '..............####..........',
          '....pppppppp..####..........')],
  [3, seg('.........[........',
          '.........[........',
          '.........[........',
          '.........[........',
          '.........[........',
          '.........[...*....',
          '...k.....[........',
          '.........[........',
          '.........[........')],
  [4, seg('.........vvvvv.........vvvvv........',
          '....................................',
          '....................................',
          '....................................',
          '..............*.....................',
          '....................................',
          '....................................',
          '..............................g.....',
          '..N.^^^^^.........^^^^^.......C.....')],
  [4, seg('........................vvvvvv..........',
          '........##############..................',
          '........................................',
          '........................................',
          '........................................',
          '........................................',
          '....................*...................',
          '.................######.................',
          '..K.......^^^^^^^^^^^^......Cg..........')],
  [4, seg('..........vvvvvvvvvvvvvv..........',
          '..................................',
          '..................................',
          '..................................',
          '..............*...................',
          '..................................',
          '..................................',
          '..................................',
          '..F..^^^^^^^^^^^^^^^^^^^^^^.C.....')],
  [4, seg('..........vv......v..*.v.........',
          '.................................',
          '.................................',
          '.................................',
          '.................................',
          '.................................',
          '.................................',
          '.................................',
          '..G.............^^........g......')],
  [4, seg('..........*..............',
          '.........................',
          '....A..s.b..s.A..s.b.....')],
  [4, seg('................*.........',
          '..........................',
          '..........................',
          '..U...^^^^..........w.....')],

  [4, seg('.........*..............',
          '...V..#....#...#.##..w..')],
  [5, seg('...........*............',
          '........................',
          '........................',
          '........................',
          '...u.^^^^^^^............')],
  [5, seg('..........vvvvvvv.......vvvvvvv...........',
          '..........................................',
          '..........................................',
          '..........................................',
          '...............*..........................',
          '..........................................',
          '..........................................',
          '..........................................',
          '..mW...........^^^^^^^........^^^^^^.MC...')],
  [5, seg('...........v......v.......v...v.....',
          '....................................',
          '....................................',
          '....................................',
          '....................................',
          '....................................',
          '..............*.....................',
          '..............................d.....',
          '..D.......^.......^^.....^..........')],
  [5, seg('........................*.........',
          '..................................',
          '..................................',
          '..3..^....##..^^......^^^.....2...')],
  [5, seg('....x.......x.....*...........',
          '..............................',
          '..{1....^^.....^^.2.^......}..')],

];

// small seeded RNG (mulberry32), so generated levels are the same everywhere
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const strHash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const FLAT = n => Array(n).fill('');

// Joins chunk ids into a level, keeping coins only in the chunks listed in keep; returns where each chunk starts.
function buildChunks(ids, keep, meta) {
  let cols = FLAT(8); const at = [];
  ids.forEach((id, n) => { at.push(cols.length); cols = cols.concat(CHUNKS[id][1].map(c => keep.includes(n) ? c : c.replace(/\*/g, '.'))); });
  cols = cols.concat(FLAT(6), ['E']);
  return { L: compile({ ...meta, cols: cols.map(c => c.replace(/\.+$/, '')) }), at };
}
// Solves (and checks each kept coin on its own); when stuck, swaps the chunk where the solver got stuck
// for another of the same (or, after many tries, lower) difficulty.
function verifyChunks(ids, keep, meta, r, maxNodes = 300000) {
  for (let tries = 0; tries < ids.length * 3; tries++) {
    const { L, at } = buildChunks(ids, keep, meta);
    let res = solve(L, { maxNodes });
    for (const c of res.ok ? coinKeys(L) : []) if (!solve(L, { maxNodes, coin: c }).ok) { res = { ok: false, column: c >> 5 }; break; }
    if (res.ok) { L.verified = true; return L; }
    let n = at.length - 1; while (n > 0 && at[n] > res.column) n--;
    const d = Math.max(1, CHUNKS[ids[n]][0] - (tries >= ids.length ? 1 : 0)), pool = CHUNKS.map((c, k) => k).filter(k => CHUNKS[k][0] === d && k !== ids[n]);
    ids[n] = pool[Math.floor(r() * pool.length)];
  }
  const L = buildChunks(ids, keep, meta).L; L.verified = false; return L;
}
const pickChunk = (r, d) => { const pool = CHUNKS.map((c, k) => k).filter(k => CHUNKS[k][0] === d); return pool[Math.floor(r() * pool.length)]; };

// endlessLevel(seed, count, startDifficulty): count chunks, difficulty rising from startDifficulty to 5, no coins
function endlessLevel(seed, count = 10, start = 1) {
  const r = rng(seed), ids = [];
  for (let n = 0; n < count; n++) ids.push(pickChunk(r, Math.min(5, start + Math.floor(n * (6 - start) / count))));
  return verifyChunks(ids, [], { id: 'en' + seed, name: 'Endless ' + seed, diff: Math.min(5, start + 1), song: seed % 6, bg: seed % 6, pal: seed % 6 }, r);
}
// dailyLevel('YYYY-MM-DD'): about 45 s, difficulty 1 to 4, three coins, the same for everyone on that date
function dailyLevel(date) {
  const seed = strHash(date), r = rng(seed), ids = [];
  for (let n = 0; n < 15; n++) ids.push(pickChunk(r, 1 + Math.floor(n * 4 / 15)));
  const keep = [1 + Math.floor(r() * 4), 6 + Math.floor(r() * 4), 11 + Math.floor(r() * 4)];
  return verifyChunks(ids, keep, { id: 'd' + date, name: 'Daily ' + date, diff: 3, song: seed % 6, bg: (seed >> 3) % 6, pal: (seed >> 6) % 6 }, r);
}

// seedLevel(text): a random level of about 45 s from any text (the same text gives the same level), difficulty 1 to 4, three coins
function seedLevel(text, diff = 3) {
  const seed = strHash('seed' + text + diff), r = rng(seed), ids = [];
  for (let n = 0; n < 15; n++) ids.push(pickChunk(r, Math.max(1, Math.min(4, Math.round(diff * (0.5 + n / 14))))));
  const keep = [1 + Math.floor(r() * 4), 6 + Math.floor(r() * 4), 11 + Math.floor(r() * 4)];
  return verifyChunks(ids, keep, { id: 's' + seed.toString(36), name: 'Seed ' + String(text).slice(0, 14), diff, song: seed % 6, bg: (seed >> 3) % 6, pal: (seed >> 6) % 6 }, r);
}

// Level from music: times = seconds of the beats/onsets found in a song. A spike (sometimes two) sits where the player will be at
// that moment (speed 1 = 8.75 columns a second), at least 6 columns apart, a coin above every 6th one. The search bot has to finish it;
// where it gets stuck the nearest obstacles are dropped until it can. Returns a compiled level, or null if nothing playable came out.
// bpm (optional, the tempo found in the file): beat blocks are added and they switch on the song's own beat.
function levelFromOnsets(times, name, id, song, bpm) {
  const colOf = t => Math.round(t * SPEED / T), spots = [];
  let last = 10;
  for (const t of times.slice().sort((a, b) => a - b)) {
    const c = colOf(t);
    if (c < 14 || c - last < 6 || c > 1500) continue;
    spots.push(c); last = c;
  }
  if (spots.length < 3) return null;
  const items = () => {
    const it = [];
    spots.forEach((c, n) => { it.push([c, 0, n % 3 === 2 ? '^^' : '^']); if (n % 6 === 5) it.push([c + 1, 3, '*']); if (bpm && n % 2 === 1) it.push([c + 3, 0, n % 4 === 1 ? 'A' : 'b']); });
    const end = spots[spots.length - 1] + 14;
    it.push([end - 6, 0, 'h'], [end, 0, 'E']);
    return [end + 1, it];
  };
  for (let tries = 0; tries < 40; tries++) {
    const [w, it] = items(), L = compile({ id, name, diff: 2, song: song || 0, bg: 0, pal: 0, cols: lay(w, it), ...(bpm ? { bpm } : {}) });
    const r = solve(L, { maxNodes: 150000 });
    if (r.ok) return L;
    const cut = spots.findIndex(c => c >= r.column - 8);
    if (cut < 0) return null;
    spots.splice(Math.max(0, cut - 1), 3);       // drop the obstacles around the stuck column
    if (spots.length < 3) return null;
  }
  return null;
}

// Tempo of a song from its onset times: the most common gap between onsets (folded into 70..180 bpm), or 0 if unclear.
function tempoOf(times) {
  const votes = {};
  for (let i = 1; i < times.length; i++) for (let k = i - 1; k >= Math.max(0, i - 4); k--) {
    let b = 60 / (times[i] - times[k]); if (!(b > 0) || !isFinite(b)) continue;
    while (b < 70) b *= 2; while (b > 180) b /= 2;
    const r = Math.round(b); votes[r] = (votes[r] || 0) + 1;
  }
  let best = 0, bv = 0;
  for (const r in votes) { const v = (votes[r - 1] || 0) + votes[r] * 2 + (votes[+r + 1] || 0); if (v > bv) { bv = v; best = +r; } }
  return bv >= 6 ? best : 0;
}

// ---------- extra built-in levels ----------
// lay(width, items): items are [column, row, text, height = 1]; text is written left to right from (column, row)
// and repeated on `height` rows going up. Rows count from the floor (0).
function lay(w, items) {
  const g = Array.from({ length: 18 }, () => Array(w).fill('.'));
  for (const [i, j, s, h = 1] of items) for (let y = j; y < j + h; y++) for (let k = 0; k < s.length; k++) g[y][i + k] = s[k];
  return Array.from({ length: w }, (_, i) => g.map(r => r[i]).join('').replace(/\.+$/, ''));
}
const lvl = (id, name, diff, song, bg, pal, w, items, texts) => compile({ id, name, diff, song, bg, pal, cols: lay(w, items), texts });

// "Afterglow", the postgame world: verified chunk lists found offline with tools/gen_world4.js (nothing is solved while loading).
// chase = the boss: a chaser wall on from column 4 to 9 columns before the end.
function chunkLevel(meta, ids, keep, chase) {
  const L = buildChunks(ids.slice(), keep, meta).L;
  if (!chase) return L;
  const cols = L.cols.slice(); cols[4] = '{'; cols[cols.length - 9] = '}';
  return compile({ ...meta, cols });
}
const EXTRA = {
  afterglow: [
    chunkLevel({ id: 'e1', name: 'Afterglow', diff: 4, song: 6, bg: 2, pal: 3 }, [10, 10, 19, 17, 16, 16, 20, 17, 23, 17, 15, 12], [0, 6, 11]),
    chunkLevel({ id: 'e2', name: 'Ember Maze', diff: 5, song: 7, bg: 3, pal: 1 }, [20, 17, 17, 22, 17, 25, 15, 22, 17, 21, 17, 18], [0, 6, 11]),
    chunkLevel({ id: 'e3', name: 'Hollow Light', diff: 5, song: 6, bg: 5, pal: 5 }, [14, 22, 14, 21, 24, 16, 21, 25, 19, 22, 24, 19], [0, 6, 11]),
    chunkLevel({ id: 'b4', name: 'Signal Core', diff: 5, song: 7, bg: 5, pal: 0 }, [17, 23, 23, 14, 21, 25, 21, 14, 25, 23, 23, 19, 25, 23], [0, 7, 13], true),
  ],
  // "Pulse Lab": one level per new mechanic (hold/release blocks, portals, gravity zones and time crystals, two-lane routes)
  lab: [
    lvl('y1', 'Press & Hold', 2, 0, 0, 1, 130, [[14, 0, '^'], [22, 0, '^^'], [30, 0, '#'], [31, 0, '^^^^^^^'], [31, 1, 'yyyyyyy'], [38, 0, '#'], [32, 3, '*'],
      [52, 0, 'ee', 3], [60, 0, '^'], [56, 1, '*'], [70, 0, '#'], [71, 0, '^^^^^'], [71, 1, 'yyyyy'], [76, 0, '#'], [88, 0, '^'], [92, 0, '^^'],
      [100, 0, 'ee', 3], [102, 0, '^'], [104, 1, '*'], [112, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 4, text: 'Orange up-arrow blocks are solid while you press' }, { i: 46, j: 5, text: 'Blue down-arrow blocks are solid until you press' }]),
    lvl('y2', 'Wormholes', 2, 1, 1, 2, 140, [[10, 0, '^'], [18, 0, 'O'], [20, 0, '^^^^^^^^^^^^^^^^^^'], [40, 0, 'Q'], [14, 2, '*'], [44, 1, '*'], [50, 0, '^'],
      [56, 0, '#'], [57, 0, '#', 2], [58, 3, 'O'], [60, 0, '^^^^^^^^^^^^^^^^'], [79, 0, '#'], [79, 2, 'Q'], [80, 0, '#'], [82, 2, '*'], [92, 0, '^^'],
      [100, 0, '^'], [112, 0, 'h'], [132, 0, 'E']],
      [{ i: 4, j: 4, text: 'Enter orange, leave from blue' }]),
    lvl('y3', 'Slow & Heavy', 3, 2, 2, 3, 130, [[8, 0, 'L'], [12, 0, '^^^^^'], [14, 3, '*'], [19, 3, '*'], [24, 0, 'I'], [28, 0, '^'],
      [40, 0, 'X'], [46, 0, '^'], [54, 0, '^'], [62, 0, '^'], [66, 0, 'I'], [74, 0, 'T'], [78, 0, '^'], [82, 0, '^'], [86, 0, '^^'], [91, 0, '^'], [96, 2, '*'],
      [100, 0, 'h'], [122, 0, 'E']],
      [{ i: 4, j: 4, text: 'Low gravity: long floaty jumps' }, { i: 36, j: 4, text: 'Heavy: short snappy jumps' }, { i: 70, j: 4, text: 'Time crystal: 2 s of slow motion' }]),
    lvl('y4', 'High Road', 3, 3, 3, 4, 140, [[12, 0, '^'], [20, 0, '^^'], [28, 0, 'j'], [30, 0, '#', 3], [31, 0, '#', 3], [32, 2, '#'], [33, 2, '#########################'],
      [34, 3, '*'], [38, 3, '^'], [42, 4, '*'], [46, 3, '^^'], [52, 3, '*'], [56, 3, '^'], [62, 2, '#'], [63, 2, '#'], [64, 0, '^^^^'], [75, 0, 'h'], [90, 0, '^'], [96, 0, '^^'],
      [110, 0, 'h'], [132, 0, 'E']],
      [{ i: 20, j: 5, text: 'Jump the pad for the high road' }]),
    lvl('y5', 'Slam Dunk', 3, 4, 4, 5, 130, [[6, 0, '5'], [14, 0, '^'], [22, 0, '^^'], [30, 0, '#', 2], [31, 0, '#', 2], [32, 2, '66666666666'], [36, 0, '*'], [38, 3, '^^^^^^^'],
      [52, 0, '^'], [62, 0, '#', 2], [63, 0, '#', 2], [64, 2, '666666666666'], [69, 0, '*'], [71, 3, '^^^^^^^^'], [90, 0, '^'], [96, 0, '^^'], [102, 0, '*'],
      [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 4, text: 'Press in the air to dive' }, { i: 28, j: 6, text: 'Smash through the cracked lid' }]),
    lvl('y6', 'Swing Time', 4, 5, 5, 2, 130, [[6, 0, '7'], [10, 0, '#', 2], [11, 0, '#'], [12, 0, '^^^^^^^^^^^^^^'], [20, 5, '*'], [50, 0, '#', 2], [51, 0, '#', 2],
      [56, 0, '^^^^^^^^^^'], [58, 5, '8'], [64, 0, '#', 2], [62, 4, '*'], [96, 0, '*'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 4, text: 'Press in the air to grab the ceiling, hold to swing, let go to fly' }, { i: 46, j: 7, text: 'Round dots are swing posts' }]),
    lvl('y7', 'Switchboard', 3, 6, 0, 3, 130, [[8, 0, '0'], [14, 0, '9', 5], [22, 0, ':'], [24, 0, '^^^^^^^^^^'], [24, 1, ':::::::::'], [34, 0, '^'], [26, 2, '*'],
      [56, 0, ','], [60, 0, '^^^'], [62, 3, '*'], [80, 0, '^'], [86, 0, '^^'], [92, 0, '*'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 4, j: 4, text: 'Touch a switch: barriers open, bridges appear' }, { i: 50, j: 4, text: 'Speed orb: 1.5 s faster, jumps go further' }]),
    lvl('y8', 'Conveyor Club', 3, 7, 1, 5, 130, [[14, 0, ';'], [24, 0, ';'], [34, 2, ';'], [30, 0, '*'], [50, 0, '--------'], [59, 0, '^'], [58, 3, '*'],
      [76, 0, '++++++++'], [86, 0, '^^'], [80, 3, '*'], [104, 0, '^'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 4, text: 'Spiked balls ride up and down' }, { i: 46, j: 3, text: 'Belts push you back or forward while you stand on them' }]),
    lvl('y9', 'Laser Disco', 4, 3, 5, 0, 130, [[16, 3, '_'], [30, 3, '_'], [30, 0, '*'], [44, 4, '_'], [58, 3, '_'], [74, 3, '_'], [82, 1, '*'],
      [90, 0, '*'], [100, 0, '^'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 4, text: 'Time your run through the spinning beams' }]),
    lvl('y10', 'Bounce & Drift', 3, 4, 2, 1, 130, [[6, 0, '<'], [12, 0, '^'], [18, 0, '^'], [24, 0, '^'], [21, 2, '*'], [44, 0, 'C'], [52, 0, '/'], [64, 0, '#', 4], [64, 6, '#', 4],
      [74, 0, '#', 3], [74, 5, '#', 5], [70, 2, '*'], [90, 0, 'C'], [96, 0, '^'], [100, 0, '*'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 5, text: 'Bounce: it hops by itself, press in the air to drop' }, { i: 54, j: 7, text: 'Drift: hold to rise, but it keeps its momentum' }]),
    lvl('y11', 'Wall Run', 4, 5, 3, 2, 130, [[14, 0, '?', 4], [17, 0, '^^'], [28, 0, '?', 7], [32, 0, '^'], [22, 0, '\\'], [50, 0, '?', 5], [54, 0, '?', 5], [58, 0, '^^'], [52, 2, '*'],
      [80, 0, '^'], [90, 0, '^^'], [100, 0, '*'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 6, text: 'Hold against a wall to climb it, let go to slide' }, { i: 16, j: 3, text: 'The ghost coin only appears if you have not crashed yet' }]),
    // two roads: jump the pad for the high road (two coins, spikes) or jump over it and run the tunnel below (one coin); both reach the exit
    lvl('y12', 'Crossroads', 3, 6, 4, 4, 130, [[14, 0, '^'], [20, 0, '^^'], [28, 0, 'j'], [30, 2, '##########################'], [34, 3, '*'], [38, 3, '^'], [44, 3, '*'], [50, 3, '^^'],
      [40, 0, '*'], [62, 0, '^'], [70, 0, '^^'], [90, 0, '^'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 22, j: 5, text: 'Take the pad for the high road, or jump over it for the tunnel' }]),
    lvl('y13', 'Mute Beat', 4, 7, 5, 3, 130, [[16, 0, '^'], [22, 0, '"', 3], [23, 0, '"', 3], [26, 0, '^'], [28, 2, '*'], [40, 0, "'", 3], [41, 0, "'", 3], [44, 0, '^'], [50, 1, '*'],
      [64, 0, '^'], [70, 0, "'", 3], [71, 0, "'", 3], [74, 0, '^'], [90, 0, '^^'], [100, 0, '*'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 5, text: 'Striped walls: pressing or not pressing decides, on the beat' }]),
    lvl('y14', 'Forks & Ramps', 4, 0, 1, 5, 150, [[10, 0, 'O'], [12, 0, '^^^^^^^^^^^^'], [30, 0, 'Q'], [31, 0, '^'], [36, 0, '^'], [40, 0, '&'], [44, 1, '*'],
      [56, 0, '|||||||||||||'], [70, 0, '^^^'], [74, 3, '*'], [90, 0, '`'], [100, 0, '[', 6], [120, 1, 'ç'], [124, 0, '^'], [136, 0, 'h'], [142, 0, 'E']],
      [{ i: 4, j: 4, text: 'Press as you enter the orange portal to take the other exit' }, { i: 52, j: 5, text: 'Stay on the ramp: you gain speed' }, { i: 86, j: 5, text: 'The key only works for 8 seconds' }]),
    lvl('y15', 'Pogo & Hook', 4, 1, 2, 3, 130, [[6, 0, 'þ'], [14, 0, '^'], [20, 2, '*'], [28, 0, '^^'], [44, 0, 'C'], [52, 0, 'ð'], [58, 0, '^^^^^^^^'], [61, 3, '8'], [76, 1, '*'],
      [90, 0, '^'], [96, 0, '^^'], [100, 0, '*'], [110, 0, 'h'], [122, 0, 'E']],
      [{ i: 8, j: 5, text: 'Pogo: hold in the air to charge a higher bounce' }, { i: 54, j: 6, text: 'Hook: press in the air to be pulled to the post' }]),
    // phase 10: wall jumps and laser mirrors, water, shadow and elastic link, a boss in four phases
    lvl('y16', 'Wall Kick', 3, 2, 1, 4, 150, [[10, 0, '^'], [16, 0, 'ø', 3], [17, 0, '#', 3], [18, 3, '*'], [24, 0, '^^'], [32, 0, 'ø', 5], [33, 0, '#', 5], [41, 0, '^^'], [48, 0, 'l'], [48, 3, 'µ'], [50, 0, '^'], [58, 0, '#', 2], [62, 0, 'l'], [62, 1, 'µ'], [66, 3, '*'], [74, 0, '#', 2], [80, 0, '^^'], [90, 0, 'ø', 6], [91, 0, '#', 6], [92, 6, '*'], [97, 0, '^^'], [106, 0, 'l'], [106, 2, 'µ'], [111, 2, '#'], [114, 0, '#'], [118, 0, '^'], [134, 0, 'h'], [142, 0, 'E']],
      [{ i: 12, j: 5, text: 'Wall-jump block: press against it to kick upward' }, { i: 46, j: 6, text: 'A mirror turns the laser beam sideways' }]),
    lvl('y17', 'Deep Blue', 3, 3, 2, 1, 140, [[8, 0, '^'], [14, 0, 'æ'.repeat(30), 6], [20, 0, '^^^'], [26, 5, 'vvv'], [30, 3, '*'], [34, 0, '^^^^'], [40, 5, 'xx'], [52, 0, '^^'], [60, 0, 'æ'.repeat(26), 8], [66, 0, '^^^^^^'], [70, 4, '*'], [74, 6, 'vvvv'], [80, 0, '#', 3], [83, 6, '*'], [89, 0, '^^'], [100, 0, '^'], [110, 0, '^^'], [126, 0, 'h'], [134, 0, 'E']],
      [{ i: 15, j: 7, text: 'In water, hold to swim up and let go to sink' }]),
    lvl('y18', 'Shadow Pair', 4, 4, 5, 2, 150, [[6, 0, 'ŝ'], [14, 0, '^'], [20, 6, '*'], [24, 8, '#'], [30, 0, '^^'], [38, 7, '#'], [44, 0, 'd'], [50, 0, 'S'], [52, 0, 'D'], [53, 0, 'ł'], [60, 4, '#'], [66, 3, '*'], [72, 0, '^^^^'], [72, 8, 'vvvv'], [82, 3, '##'], [90, 0, 'd'], [92, 0, 'C'], [98, 0, '^'], [104, 0, '^^'], [106, 3, '*'], [112, 0, '^'], [134, 0, 'h'], [142, 0, 'E']],
      [{ i: 4, j: 5, text: 'Your shadow copies you upside down: keep both safe' }, { i: 52, j: 5, text: 'Elastic link: the two ships pull each other' }]),
    lvl('y19', 'Core Warden', 5, 7, 3, 0, 230, [[4, 0, '{'], [6, 0, 'ß'], [12, 0, '^'], [18, 0, '^^'], [24, 0, '#', 2], [30, 0, '^^'], [36, 3, '*'], [40, 0, '^^'], [50, 0, 'S'], [52, 0, 'ß'], [58, 0, '#', 3], [58, 6, '#', 3], [66, 0, '#', 2], [66, 5, '#', 4], [74, 3, '*'], [76, 0, '#', 4], [76, 7, '#', 2], [86, 0, '#', 2], [86, 5, '#', 4], [96, 0, 'C'], [100, 0, 'ß'], [104, 0, 'æ'.repeat(24), 6], [108, 0, '^^^^'], [114, 5, 'vv'], [118, 3, '*'], [122, 0, '^^^^'], [132, 0, 'l'], [132, 2, 'µ'], [138, 2, '#'], [141, 0, '#'], [146, 0, '^'], [152, 0, '^^'], [160, 0, 'ŝ'], [166, 0, '^'], [172, 0, '^^'], [180, 0, 'd'], [186, 0, '}'], [192, 0, 'ß'], [200, 0, 'h'], [212, 0, 'E']],
      [{ i: 8, j: 5, text: 'Boss: survive every phase' }]),
  ],
  tutorials: [
    lvl('t_cube', 'Cube Basics', 1, 0, 0, 0, 135, [[14, 0, '^'], [26, 0, '^'], [26, 2, '*'], [38, 0, '^^'], [50, 0, '######'], [53, 1, '###'], [54, 2, '*'],
      [66, 0, '^'], [72, 0, '^'], [82, 0, 'j'], [84, 0, '^^^^'], [86, 4, '*'], [97, 0, '^^^^^'], [99, 1, 'o'], [115, 0, '^^'], [120, 0, 'h'], [130, 0, 'E']],
      [{ i: 4, j: 3, text: 'Press to jump' }, { i: 46, j: 4, text: 'Land on blocks' }, { i: 78, j: 5, text: 'Pads launch you' }, { i: 93, j: 4, text: 'Press inside a ring to jump again' }]),
    lvl('t_ship', 'Ship Basics', 1, 1, 1, 2, 130, [[8, 0, 'S'], [20, 0, '##', 3], [26, 6, '*'], [32, 6, '##', 3], [44, 0, '##', 4], [45, 5, '*'], [56, 5, '##', 4],
      [70, 0, '##########', 2], [70, 7, '##########', 2], [80, 4, '*'], [100, 0, 'C'], [110, 0, 'h'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Hold to fly up, release to drop' }, { i: 66, j: 5, text: 'Stay in the middle' }]),
    lvl('t_ball', 'Ball Basics', 1, 2, 2, 4, 130, [[8, 0, 'B'], [16, 0, '^^^^'], [19, 8, '*'], [28, 8, 'vvvv'], [40, 0, '^^^^'], [52, 8, 'vvvv'], [54, 0, '*'],
      [74, 0, '^^^^^^'], [77, 8, '*'], [100, 0, 'C'], [100, 1, 'g'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Press to switch gravity' }]),
    lvl('t_wave', 'Wave Basics', 1, 3, 3, 3, 130, [[8, 0, 'W'], [18, 0, '^^^^^^'], [21, 3, '*'], [30, 8, 'vvvvvv'], [42, 0, '##', 3], [54, 6, '##', 3], [57, 3, '*'],
      [76, 0, '^^^^^^^^'], [76, 8, 'vvvvvvvv'], [80, 4, '*'], [100, 0, 'C'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Hold to go up, release to go down' }, { i: 40, j: 5, text: 'Never touch a block' }]),
    lvl('t_hopper', 'Hopper Basics', 1, 4, 4, 1, 130, [[8, 0, 'H'], [18, 0, '#'], [30, 0, '#', 2], [31, 3, '*'], [44, 0, '#', 3], [60, 0, '#', 4], [61, 4, '*'],
      [74, 0, '^^^^'], [90, 0, '#', 3], [91, 0, '^^^^'], [93, 4, '*'], [105, 0, 'C'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Hold longer to jump higher' }]),
    lvl('t_blink', 'Blink Basics', 1, 5, 5, 5, 130, [[8, 0, 'K'], [16, 0, '^^^^^^'], [18, 8, '*'], [30, 8, 'vvvvvv'], [33, 0, '*'], [44, 0, '^^^^^^'],
      [56, 0, '^^^^^^^'], [60, 8, '*'], [100, 0, 'C'], [100, 1, 'g'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Press to blink to the other side' }]),
    lvl('t_flutter', 'Flutter Basics', 1, 0, 1, 2, 130, [[8, 0, 'F'], [16, 0, '^^^^^'], [19, 3, '*'], [30, 0, '^^^^^^^'], [36, 4, '*'], [48, 0, '#', 2],
      [49, 0, '^^^^'], [64, 0, '^^^^^^^^^^'], [70, 5, '*'], [100, 0, 'C'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Every press is a small hop, even in the air' }]),
    lvl('t_glider', 'Glider Basics', 1, 1, 2, 4, 130, [[8, 0, 'P'], [14, 0, 'j'], [16, 0, '^^^^^^^^'], [20, 4, '*'], [40, 0, '##', 2], [42, 0, '^^^^^^^^'],
      [50, 2, '*'], [70, 0, '^^^^^^^^^^^^'], [78, 3, '*'], [100, 0, 'C'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Hold to glide, release to drop' }, { i: 66, j: 5, text: 'Press again for a little lift' }]),
    lvl('t_magnet', 'Magnet Basics', 1, 2, 3, 3, 130, [[8, 0, 'N'], [16, 0, '^^^^^^'], [19, 8, '*'], [30, 8, 'vvvvvv'], [33, 0, '*'], [44, 0, '^^^^^^'],
      [56, 0, '^^^^^^^'], [60, 8, '*'], [100, 0, 'C'], [100, 1, 'g'], [125, 0, 'E']],
      [{ i: 4, j: 4, text: 'Press to snap to the other side' }]),
  ],
  bosses: [
    // world 1: cube, pads and rings, gravity, ship, ball; chaser races in the slow parts
    lvl('b1', 'Pulse Warden', 3, 1, 1, 2, 215, [[5, 0, '{'], [10, 0, '^'], [13, 0, 's'], [16, 0, '^^'], [22, 0, 'x'], [26, 0, 'l'], [26, 3, '#'], [30, 0, '^^'],
      [36, 0, '1'], [40, 0, '^'], [45, 0, '^^'], [49, 0, '!'], [50, 0, '^'], [54, 0, '2'], [58, 2, 'k'], [60, 0, '^'], [66, 0, '[', 9], [64, 0, '%'],
      [73, 1, 'o'], [76, 2, '############'], [79, 3, '^'], [84, 3, '^'], [81, 5, 'x'], [86, 5, 'x'], [88, 3, '*'],
      [92, 0, '^^'], [96, 0, '>'], [100, 0, 'pppppp'], [114, 0, 's'], [108, 0, '#', 4], [108, 6, '*'], [118, 0, 'u'], [120, 0, '^^^^^^'], [123, 7, '*'], [132, 0, '1'],
      [136, 0, 'l'], [136, 2, '#'], [140, 0, '^^'], [146, 0, 'x'], [150, 0, '2'], [152, 0, '$'],
      [156, 0, 'S'], [160, 0, '##', 3], [164, 6, '##', 3], [168, 0, '##', 3], [172, 6, '##', 3], [176, 0, '##', 4], [180, 5, '##', 4], [184, 0, '##', 3],
      [188, 0, 'C'], [190, 0, '}'], [194, 0, '^'], [197, 0, 'h'], [206, 0, 'E']]),
    // world 2: saws, hopper, wave; beat walls, magnet, shield, wind and darkness
    lvl('b2', 'Gear Tyrant', 4, 3, 3, 3, 205, [[4, 0, '{'], [8, 0, '('], [12, 0, 'x'], [18, 0, 'x'], [24, 0, 's'], [26, 0, 's'], [30, 0, 'l'], [30, 3, '#'],
      [34, 0, 'H'], [40, 0, '#', 2], [46, 0, '^^^'], [52, 0, '#', 3], [53, 0, '^^^'], [52, 4, '*'], [62, 0, 'C'],
      [66, 0, '1'], [70, 0, 'A'], [72, 0, 's'], [74, 0, 'b'], [78, 0, 'A'], [80, 0, 's'], [82, 0, 'b'], [86, 0, '2'], [88, 0, ')'], [89, 0, '%'],
      [92, 0, 'N'], [95, 0, '^^^^^^'], [104, 8, 'vvvvvv'], [108, 0, '*'], [113, 0, '^^^^^^'], [122, 0, 'C'], [122, 1, 'g'],
      [126, 1, '@'], [130, 0, 'V'], [134, 0, '^'], [138, 0, '#'], [142, 0, '^'], [146, 0, 'w'],
      [150, 0, 'W'], [156, 4, '##############'], [158, 0, 's'], [164, 0, 's'], [160, 6, 'x'], [165, 7, 'x'], [167, 6, '*'], [176, 0, 'C'],
      [180, 0, '}'], [186, 0, 'h'], [198, 0, 'E']]),
    // world 3: gravity, mirror, flutter, speed; ice, key and door, glider, cannon in an up wind
    lvl('b3', 'Storm Sovereign', 5, 5, 5, 5, 225, [[4, 0, '{'], [6, 0, 'R'], [10, 0, 'iiiiii'], [16, 0, '^^'], [22, 0, '^'], [24, 0, 'j'], [26, 3, 'n'],
      [40, 0, ']', 9], [38, 0, '%'], [44, 0, 'P'], [46, 0, 'j'], [48, 0, '^^^^^^^^^^^^^^'], [52, 8, 'vvvvvv'], [56, 5, '*'], [66, 0, 'C'],
      [70, 0, '1'], [74, 0, 'x'], [79, 0, 'l'], [79, 3, '#'], [83, 0, '^^'], [88, 0, 'x'], [92, 0, '2'],
      [96, 0, 'F'], [99, 0, '^^^^^^^^^^'], [103, 8, 'vvvv'], [112, 0, 'C'],
      [119, 1, 'o'], [123, 2, '##########'], [126, 3, '^'], [130, 3, '^^'], [128, 5, 'x'], [133, 3, '*'],
      [140, 0, 'U'], [144, 0, 'u'], [146, 0, '^^^^^^^'], [149, 7, '*'], [158, 0, 'w'], [160, 0, '$'],
      [162, 0, '3'], [166, 0, '^'], [172, 0, '^^'], [178, 0, 'W'], [182, 0, '##', 4], [182, 6, '##', 3], [188, 2, '##', 4], [194, 0, '##', 3], [194, 5, '##', 4],
      [200, 0, 'C'], [201, 0, '2'], [204, 0, '}'], [206, 0, 'r'], [208, 0, 'h'], [218, 0, 'E']]),
  ],
  bonus: [
    lvl('x1', 'Frost Vault', 3, 0, 2, 4, 140, [[8, 3, '!'], [10, 0, '>'], [14, 0, 'iiiiiiii'], [22, 0, '^'], [24, 0, 'iiii'], [28, 0, '^^'],
      [33, 0, 't'], [34, 2, 'k'], [42, 0, '%'], [44, 0, '[', 9], [50, 0, 'pppppppp'], [60, 0, '#', 4], [60, 6, '*'], [58, 5, '!'],
      [68, 0, 'pppp'], [70, 3, 'n'], [78, 0, '$'], [80, 0, ']', 9], [86, 0, 'iiii'], [90, 0, '^'], [92, 0, 'pppp'], [98, 0, '#', 3], [99, 4, '*'],
      [112, 4, 'Y'], [118, 1, 'o'], [120, 4, '*'], [126, 0, 'h'], [135, 0, 'E']]),
    lvl('x2', 'Night Drift', 3, 3, 5, 1, 135, [[6, 0, '('], [10, 0, 'P'], [14, 0, 'j'], [16, 0, '^^^^^^^^^^'], [22, 5, '*'],
      [30, 0, 'U'], [32, 0, '^^^^^^^^^^^^^^'], [40, 8, 'vv'], [48, 0, 'V'], [50, 0, '^^^^'], [56, 0, 'w'], [60, 0, ')'], [62, 0, '$'],
      [64, 0, 'C'], [70, 0, 'U'], [76, 0, '#', 3], [77, 3, '*'], [82, 0, '^^^'], [88, 0, 'w'],
      [92, 0, '('], [94, 0, 'P'], [96, 0, 'j'], [98, 0, '^^^^^^^^^^^^^^^^'], [110, 2, '*'], [116, 0, 'C'], [118, 0, ')'], [130, 0, 'E']]),
    lvl('x3', 'Echo Engine', 4, 4, 3, 5, 150, [[6, 0, '{'], [12, 0, 'A'], [16, 0, 'b'], [20, 0, 'A'], [24, 0, 'b'],
      [30, 0, '^^^^^^^^^^^^'], [30, 1, 'AAAbbbAAAbbb'], [46, 1, '@'], [50, 0, '^^^^'], [56, 0, '%'],
      [60, 0, 'N'], [63, 0, '^^^^^^'], [72, 8, 'vvvvvv'], [76, 0, '*'], [81, 0, '^^^^^^'], [90, 0, 'C'], [90, 1, 'g'],
      [96, 0, 'u'], [98, 0, '^^^^^^^'], [101, 7, '*'], [110, 0, '1'], [114, 0, 'A'], [118, 0, 'b'], [118, 2, '*'], [122, 0, 's'], [126, 0, '2'],
      [130, 0, '}'], [136, 0, 'h'], [145, 0, 'E']]),
  ],
};

if (typeof module !== 'undefined') module.exports = { CELLS, lvl, seedLevel, levelFromOnsets, tempoOf, LEVELS, solve, compile, newState, step, stateAt, clone, T, EXTRA, lay,
  CHUNKS, rng, endlessLevel, dailyLevel, BPMS, beatOf, rate, rateInfo, isSolid, verifyChunks, buildChunks, pickChunk };
