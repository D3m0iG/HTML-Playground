// Self-check: a search bot must finish every built-in level.  Run: node tools/test.js [coins]
const sim = require('../js/sim.js');
const { LEVELS, EXTRA, solve, compile, newState, step, lay, rate, CHUNKS, endlessLevel, dailyLevel, T } = sim;
const allCoins = process.argv[2] === 'coins';
let fail = 0;
const line = (ok, text) => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`); };
const coinKeys = L => L.cols.flatMap((col, i) => [...col].map((c, j) => c === '*' || c === '\\' || c === 'ç' ? i * 32 + j : -1)).filter(k => k >= 0);

for (const L of LEVELS) {
  const t = Date.now(), r = solve(L, { allCoins, maxNodes: allCoins ? 3000000 : 600000 });
  line(r.ok, `${L.name.padEnd(14)} ${L.cols.length} cols, ${L.coinsTotal} coins, ${r.nodes} nodes, ${Date.now() - t} ms` +
    (r.ok ? `, rate ${rate(L)}` : `  -> stuck at column ${r.column} (${r.percent}%)`));
}
for (const L of LEVELS) {
  const t = Date.now(), r = solve(L, { mods: L.hard, maxNodes: 1500000 });
  line(r.ok && !!L.hard, `${L.name.padEnd(14)} hard ${JSON.stringify(L.hard)}, ${r.nodes} nodes, ${Date.now() - t} ms` + (r.ok ? '' : `  -> stuck at column ${r.column}`));
}
// new levels: finish, and every coin on its own
for (const L of [].concat(EXTRA.tutorials, EXTRA.bosses, EXTRA.bonus, EXTRA.afterglow, EXTRA.lab)) {
  const t = Date.now(), r = solve(L), coins = r.ok ? coinKeys(L).filter(c => solve(L, { coin: c, maxNodes: 1500000 }).ok).length : 0;
  line(r.ok && coins === 3 && L.coinsTotal === 3, `${L.id.padEnd(9)} ${L.name.padEnd(16)} ${L.cols.length} cols, coins ${coins}/${L.coinsTotal} reachable, ${r.nodes} nodes, ${Date.now() - t} ms` +
    (r.ok ? `, rate ${rate(L)}` : `  -> stuck at column ${r.column} (${r.percent}%)`));
}
// generator chunks: solvable alone, coin reachable, and they end flat in the normal state
{
  const bad = [];
  CHUNKS.forEach(([, cols], n) => {
    const L = compile({ cols: [].concat(Array(8).fill(''), cols, Array(6).fill(''), ['E']) }), r = solve(L);
    if (!r.ok || !solve(L, { coin: coinKeys(L)[0] }).ok) return bad.push(n);
    const S = newState(L);
    for (let k = 0; k < r.path.length * 6 && S.x < (8 + cols.length) * T; k++) step(L, S, r.path[Math.floor(k / 6)] === '1');
    if (S.mode !== 'cube' || S.b.length !== 1 || S.b[0].g !== 1 || S.speed !== 1 || S.mini || S.wind || S.chase !== null || S.dark) bad.push(n);
  });
  line(!bad.length && CHUNKS.length >= 20, `chunks    ${CHUNKS.length} chunks solvable, coin reachable, normal state at the end` + (bad.length ? `  -> bad: ${bad}` : ''));
}
for (const seed of [1, 2, 3]) {
  const t = Date.now(), L = endlessLevel(seed, 10, 1), again = endlessLevel(seed, 10, 1);
  line(L.verified && solve(L).ok && L.cols.join() === again.cols.join(), `endless   seed ${seed}, ${L.cols.length} cols, ${Date.now() - t} ms (two builds)`);
}
for (const date of ['2026-12-11', '2027-02-28', '2027-07-04']) {
  const t = Date.now(), L = dailyLevel(date), ms = Date.now() - t, coins = coinKeys(L).filter(c => solve(L, { coin: c }).ok).length;
  line(L.verified && solve(L).ok && coins === 3 && dailyLevel(date).cols.join() === L.cols.join() && ms < 1000,
    `daily     ${date}, ${L.cols.length} cols, coins ${coins}/3 reachable, built in ${ms} ms`);
}

// mechanics, each on a tiny level (rows are bottom-up columns from lay)
const run = (L, press, mods, until = L.endX) => {      // press(S) -> held; returns the final state and every event
  const S = newState(L, mods), ev = [];
  for (let k = 0; k < 4000 && !S.dead && !S.won && S.x < until; k++) { S.ev.length = 0; step(L, S, press(S)); ev.push(...S.ev); }
  S.all = ev; return S;
};
const col = S => S.x / T, peak = (L, press, mods) => { let h = 0; const S = newState(L, mods); for (let k = 0; k < 600; k++) { step(L, S, press(S)); h = Math.max(h, FLOOR_OF(S)); } return h; };
const FLOOR_OF = S => 480 - S.b[0].y - 44;
const mk = (w, items) => compile({ cols: lay(w, items).concat(['E']) });
{
  const L = mk(30, [[10, 0, '[', 9]]), K = mk(30, [[5, 0, 'k'], [10, 0, '[', 9]]);
  line(!solve(L).ok && solve(K).ok, 'mechanic  door blocks the way until its key is taken');
  const ice = mk(20, [[0, 0, 'iiiiiiiiiiiiiiiiiii']]), stone = mk(20, [[0, 0, '###################']]);
  const lift = L2 => { const S = newState(L2); S.b[0].y = 480 - 48 - 44; for (let k = 0; k < 24; k++) step(L2, S, false); let n = 0; while (S.b[0].vy >= 0 && n < 200) { step(L2, S, true); n++; } return n; };
  line(lift(ice) > lift(stone) + 20, `mechanic  ice delays the jump (${lift(stone)} vs ${lift(ice)} steps)`);
  const spr = mk(30, [[0, 0, 'ppppppppppppppppppppppppppppp']]);
  const sprH = wait => { const S = newState(spr); S.b[0].y = 480 - 48 - 44; let h = 0; for (let k = 0; k < 400; k++) { step(spr, S, k >= wait); h = Math.max(h, FLOOR_OF(S)); } return h; };
  line(sprH(150) > sprH(2) + 60, `mechanic  spring jumps higher after standing on it (${sprH(2).toFixed(0)} vs ${sprH(150).toFixed(0)} px)`);
  const can = run(mk(30, [[4, 0, 'u'], [6, 0, '^^^^^^']]), () => false);
  line(can.won && can.all.includes('cannon'), 'mechanic  cannon launches over a spike field with no input');
  const gl = mk(40, [[2, 0, 'P'], [3, 0, 'j']]);
  line(run(gl, () => true, null, 9 * T).b[0].y < run(gl, () => false, null, 9 * T).b[0].y - 40,
    'mechanic  glider sinks slower while held');
  const mgL = mk(20, [[2, 0, 'N']]), mg = run(mgL, S => col(S) > 4 && col(S) < 4.3, null, 12 * T);
  line(mg.b[0].g === -1 && mg.b[0].y === mgL.ceil && mg.b[0].ground && mg.all.includes('snap'), 'mechanic  magnet snaps to the ceiling and sticks');
  const wind = mk(30, [[2, 0, 'U']]), calm = mk(30, []);
  line(peak(wind, S => col(S) > 5) > peak(calm, S => col(S) > 5) + 30, 'mechanic  up wind makes jumps higher');
  const beat = mk(4, [[0, 0, 'A'], [1, 0, 'b']]), S0 = newState(beat), S1 = { ...S0, t: 60 / sim.BPMS[0] + 0.01 };
  const solid = (S, i) => sim.isSolid(beat, S, i, 0);
  line(solid(S0, 0) === true && solid(S0, 1) === false && solid(S1, 0) === false && solid(S1, 1) === true, 'mechanic  beat blocks A and b swap every beat');
  const spikes = mk(30, [[6, 0, '^^^^']]), shield = mk(30, [[3, 0, '@'], [6, 0, '^^^^']]);
  const sh = run(shield, () => false);
  line(run(spikes, () => false).dead && sh.won && sh.all.includes('shield') && sh.all.includes('shieldbreak'), 'mechanic  shield absorbs one hit');
  const chase = mk(80, [[2, 0, '{'], [3, 0, '1']]), chaseOff = mk(80, [[2, 0, '{'], [3, 0, '1'], [20, 0, '}']]);
  line(run(chase, () => false).dead && run(chaseOff, () => false).won, 'mechanic  chaser catches a slow player, off gate stops it');
  line(run(spikes, () => false, { zen: true }).won && run(chase, () => false, { zen: true }).won, 'mechanic  zen mode cannot die');
  const md = newState(spikes, { speed: 1, mini: true, flip: true, mirror: true });
  line(md.speed === 1.25 && md.mini && md.b[0].g === -1 && md.mirror && solve(mk(30, [[6, 0, '^']]), { mods: { speed: 1 } }).ok, 'mechanic  modifiers speed, mini, flip, mirror');
  const shs = newState(spikes, { shield: true });
  line(shs.shield === 1 && LEVELS.slice(0, 3).every(L => solve(L, { mods: { shield: true } }).ok), 'mechanic  start-with-shield modifier, levels 1-3 stay beatable');
  const fx = run(mk(30, [[4, 0, '%'], [6, 0, '$'], [8, 0, '!'], [9, 2, '>'], [10, 0, 't'], [11, 0, 'Y'], [12, 0, '(']]), () => false);
  line(fx.won && fx.all.includes('shake') && fx.all.includes('flash') && fx.dark, 'mechanic  triggers emit events, decorations never collide, dark gate');
  // phase 6: press blocks, portals, gravity zones, time crystals
  const held = mk(30, [[8, 0, 'e', 3]]), hold = mk(30, [[8, 0, 'y', 3]]);
  line(run(held, () => false).dead && run(held, () => true).won && run(hold, () => false).won && run(hold, () => true).dead,
    'mechanic  hold blocks are solid while pressed, release blocks while not pressed');
  const pt = mk(40, [[8, 0, 'O'], [10, 0, '^^^^^^^^'], [22, 0, 'Q']]);
  line(run(pt, () => false).won && run(pt, () => false).all.includes('portal') && run(mk(40, [[10, 0, '^^^^^^^^'], [22, 0, 'Q']]), () => false).dead,
    'mechanic  portal skips the stretch between O and Q, speed kept');
  const pg = mk(40, [[5, 0, '2'], [8, 0, 'O'], [10, 0, '4'], [22, 0, 'Q']]), pr = run(pg, () => false);
  line(pr.won && pr.speed === 1.5, 'mechanic  gates inside a portal jump are still applied');
  const lg = newState(mk(30, [[2, 0, 'L'], [4, 0, 'X'], [6, 0, 'I']]), {}), lo = mk(30, [[2, 0, 'L']]), hv = mk(30, [[2, 0, 'X']]);
  const apex = L => { const S = newState(L, {}); let m = 0; for (let k = 0; k < 4000 && !S.dead; k++) { step(L, S, k > 1500 && k < 1520 ? true : false); m = Math.max(m, 480 - 44 - S.b[0].y); } return m; };
  line(lg.gs === 1 && apex(lo) > apex(mk(30, [])) && apex(hv) < apex(mk(30, [])), 'mechanic  gravity gates change the jump height (low higher, heavy lower)');
  const cr = mk(40, [[6, 0, 'T']]), cs = newState(cr, {}); let tk = 0;
  while (!cs.won && tk++ < 20000) step(cr, cs, false);
  const base = newState(mk(40, []), {}); let tb = 0;
  while (!base.won && tb++ < 20000) step(mk(40, []), base, false);
  line(cs.won && tk > tb && cs.slow === 0, 'mechanic  time crystal slows the run for a while, then ends');
  // phase 7: switches, orbs, belts, patrols, rotating lasers, bounce and drift
  const swL = mk(40, [[6, 0, '0'], [12, 0, '9', 4]]), noSw = mk(40, [[12, 0, '9', 4]]), brL = mk(40, [[6, 0, '0'], [12, 0, ':', 1], [12, 1, '^']]);
  line(run(swL, () => false).won && run(noSw, () => false).dead, 'mechanic  a switch opens the barrier that blocks you otherwise');
  const orbS = run(mk(40, [[6, 0, ',']]), () => false), noOrb = run(mk(40, []), () => false);
  line(orbS.won && orbS.t < noOrb.t, 'mechanic  speed orb makes the run faster for a while');
  const beltP = newState(mk(40, [[2, 0, '+', 1]]), {}), x0 = beltP.x;
  line(solve(mk(30, [[6, 0, '+'], [10, 0, '^'], [14, 0, '^']]), {}).ok && x0 === 0, 'mechanic  belt blocks are solid platforms');
  const pat = mk(40, [[12, 0, ';']]);
  line(!!pat && (() => { const S = newState(pat, {}); let died = false; for (let k = 0; k < 30000 && !S.won; k++) { step(pat, S, false); if (S.dead) { died = true; break; } } return died; })(),
    'mechanic  a patrol ball on the ground line kills a runner who stands still');
  const rotL = mk(60, [[16, 0, '_'], [16, 1, '_']]);
  line((() => { let k = 0; const S = newState(rotL, {}); for (; k < 30000 && !S.won && !S.dead; k++) step(rotL, S, false); return S.dead || S.won; })(), 'mechanic  rotating laser runs without errors');
  const bn = mk(40, [[2, 0, '<']]), bs = newState(bn, {}); let hops = 0;
  for (let k = 0; k < 2400; k++) { step(bn, bs, false); hops += bs.ev.includes('jump') ? 1 : 0; }
  line(hops >= 3 && solve(mk(50, [[2, 0, '<'], [12, 0, '^'], [18, 0, '^']]), {}).ok, 'mechanic  bounce mode hops by itself and can be finished');
  line(solve(mk(70, [[6, 0, '/'], [14, 0, '#', 4], [14, 6, '#', 4], [24, 0, '#', 3], [24, 5, '#', 5]]), { maxNodes: 200000 }).ok, 'mechanic  drift mode can be finished');
  // phase 9
  const choice = mk(60, [[8, 0, 'O'], [10, 0, '^^^^^^^^^^^^'], [26, 0, 'Q'], [27, 0, '^'], [32, 0, '^^^'], [36, 0, '&']]);
  const choiceX = (hold) => { const S = newState(choice, {}); let seen = null; for (let k = 0; k < 6000 && !S.won && !S.dead && seen === null; k++) { step(choice, S, hold); if (S.ev.includes('portal')) seen = S.x; } return seen === null ? null : (step(choice, S, hold), S.x); };
  line(choiceX(false) !== null && choiceX(true) !== null && choiceX(true) > choiceX(false), 'mechanic  pressing when you enter the portal takes the other exit');
  const key = mk(60, [[4, 0, '`'], [12, 0, '[', 5]]), keyLate = mk(120, [[4, 0, '`'], [100, 0, '[', 5]]);
  line(run(key, () => false).won && run(keyLate, () => false).dead, 'mechanic  a timed key opens its door only for a while');
  const pc = mk(40, [[8, 1, 'ç']]);
  let pcOn = 0; for (let k = 0; k < 480; k++) { const S = newState(pc, {}); S.t = k * 0.01; S.x = 8 * T - 20; const b = S.b[0]; b.y = 480 - 48 - 44 + 20; step(pc, S, false); pcOn += S.coins.length; }
  line(pcOn > 0 && pcOn < 480, 'mechanic  the pulse coin only counts during half of the blink cycle');
  const rampL = mk(80, [[10, 0, '|'.repeat(13)]]), rS = newState(rampL, {}); let zmax = 0; for (let k = 0; k < 4000 && !rS.won; k++) { step(rampL, rS, false); zmax = Math.max(zmax, rS.zs); }
  line(zmax === 1 && rS.zs < 1, 'mechanic  the speed ramp builds up inside the zone and fades after it');
  const pog = mk(60, [[2, 0, 'þ']]); let pgMax = [0, 0];
  for (const [hold, idx] of [[false, 0], [true, 1]]) { const S = newState(pog, {}); let top = 0; for (let k = 0; k < 1800 && !S.won; k++) { step(pog, S, hold); if (k > 300) top = Math.max(top, 480 - 44 - S.b[0].y); } pgMax[idx] = top; }
  line(pgMax[1] > pgMax[0] + 20, 'mechanic  pogo bounces higher when you hold in the air to charge');
  const hk = mk(60, [[2, 0, 'ð'], [8, 0, '^^^^^^^^'], [11, 3, '8']]);
  line(solve(hk, {}).ok && !solve(compile({ ...hk, cols: hk.cols.map(c => c.replace('ð', 'C')) }), { maxNodes: 200000 }).ok, 'mechanic  the hook crosses a spike field a plain cube cannot');
  {   // near misses: the search bot's winning run of a level rubs past some spikes; standing still dies without counting more than it should
    const L = LEVELS[0], r = solve(L, {}), S = newState(L, {});
    for (let k = 0; k < r.path.length * 6 && !S.won && !S.dead; k++) step(L, S, r.path[Math.floor(k / 6)] === '1');
    line(S.won && S.gz.length > 0 && new Set(S.gz).size === S.gz.length, 'mechanic  near misses are counted once per spike (' + S.gz.length + ' on level 1)');
  }
  line(solve(mk(40, [[1, 0, 'þ'], [20, 0, '#', 2]]), { maxNodes: 600000 }).ok, 'mechanic  solver keeps pogo charge states apart (a 2-high block in pogo mode is solvable)');
  const sd1 = sim.seedLevel('pulse', 3), sd2 = sim.seedLevel('pulse', 3), sd3 = sim.seedLevel('other', 3);
  line(!!sd1 && JSON.stringify(sd1.cols) === JSON.stringify(sd2.cols) && JSON.stringify(sd1.cols) !== JSON.stringify(sd3.cols) && sd1.coinsTotal === 3 && solve(sd1, {}).ok,
    'mechanic  seed levels are repeatable, differ per seed, have 3 coins and finish');
  for (const [id, g] of [['y5', '5'], ['y6', '7']]) {          // the slam / rope levels need their mode: with a plain cube they cannot be finished
    const L = EXTRA.lab.find(l => l.id === id), plain = compile({ ...L, cols: L.cols.map(c => c.replace(g, 'C')) });
    line(solve(L).ok && !solve(plain, { maxNodes: 300000 }).ok, 'mechanic  ' + L.name + ' needs ' + (g === '5' ? 'slam' : 'rope') + ' mode (a cube alone cannot pass)');
  }
  {   // levels made from music: a steady beat every 0.5 s and a messy one, both must come out playable
    const steady = Array.from({ length: 60 }, (_, k) => 1 + k * 0.5), rng2 = (() => { let x = 7; return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; })();
    const messy = Array.from({ length: 150 }, () => 1 + rng2() * 55);
    for (const [nm, ts] of [['steady', steady], ['messy', messy]]) {
      const L = sim.levelFromOnsets(ts, 'Beat ' + nm, 'm_' + nm, 0);
      line(!!L && solve(L, { maxNodes: 200000 }).ok && L.cols.length > 100 && L.cols.every(c => c.length <= 18), 'music level ' + nm + ' is built and finishes (' + (L ? L.cols.length : 0) + ' cols)');
    }
    line(sim.levelFromOnsets([1, 2], 'x', 'x', 0) === null, 'music level refuses almost-empty input');
  }
  for (const L of EXTRA.lab) line(sim.clone(newState(L, {})).gs === 1 && (L.id === 'y12' ? coinKeys(L).every(c => solve(L, { coin: c, maxNodes: 600000 }).ok) : solve(L, { allCoins: true, maxNodes: 600000 }).ok),
    'lab level ' + L.id + ' ' + L.name + (L.id === 'y12' ? ' finishes, each coin reachable' : ' finishes with every coin'));
  {   // crossroads really has two roads: without the pad the tunnel road still finishes, and the coin below is only on that road
    const y12 = EXTRA.lab.find(l => l.id === 'y12'), low = compile({ ...y12, cols: y12.cols.map(c => c.replace('j', '.')) });
    line(solve(low, { maxNodes: 300000 }).ok && solve(y12, { maxNodes: 300000 }).ok && !solve(y12, { allCoins: true, maxNodes: 300000 }).ok, 'mechanic  crossroads: both roads finish, no run takes every coin');
  }
  const wl = mk(50, [[10, 0, '?', 4], [12, 0, '^^']]), nw = mk(50, [[10, 0, '#', 4], [12, 0, '^^']]);
  line(solve(wl, {}).ok && !solve(nw, { maxNodes: 200000 }).ok, 'mechanic  climbing wall can be scaled, a plain wall kills');
  const ph = mk(40, [[8, 0, '\\']]), phS = newState(ph, {}), phD = newState(ph, {}); phD.flaw = false;
  for (const S of [phS, phD]) for (let k = 0; k < 6000 && !S.won; k++) step(ph, S, false);
  line(ph.coinsTotal === 1 && phS.coins.length === 1 && phD.coins.length === 0, 'mechanic  phantom coin only counts while no crash has happened');
  const tx = compile({ cols: ['', 'E'], texts: [{ i: 0, j: 2, text: 'hi' }] });
  line(tx.texts.length === 1 && rate(LEVELS[0]) === rate(LEVELS[0]), 'mechanic  texts kept by compile, rate is deterministic');
  { // phase 10
  const run10 = (L, f, n = 9000) => { const S = newState(L, {}); for (let k = 0; k < n && !S.won && !S.dead; k++) step(L, S, f(S, k)); return S; };
  const wj = mk(50, [[10, 0, 'ø', 5], [11, 0, '#', 5]]);
  line(solve(wj, { maxNodes: 300000 }).ok && !run10(wj, () => true).won && !run10(wj, () => false).won, 'mechanic  wall-jump block: repeated presses climb it, holding or nothing does not');
  const mi = mk(40, [[6, 0, 'l'], [6, 1, 'µ'], [16, 0, '#', 3]]), mi2 = mk(40, [[6, 0, 'l'], [16, 0, '#', 3]]);
  line(mi.hbs.length === 1 && mi.hbs[0][2] === 16 && !mi2.hbs.length && run10(mi, () => false).dead && Math.floor(run10(mi, () => false).x / T) < 16, 'mechanic  a mirror turns a laser beam right up to the next block, and the beam kills');
  const wa = mk(40, [[8, 0, 'æ'.repeat(13), 6], [12, 0, '^^^^^^']]), wS = newState(wa, {});
  for (let k = 0; k < 400; k++) step(wa, wS, true);
  line(solve(wa, { maxNodes: 300000 }).ok && !run10(wa, () => false).won && wS.b[0].wet && wS.b[0].y < 300, 'mechanic  water: holding swims up, six spikes are crossed only by swimming');
  const sh = mk(60, [[4, 0, 'ŝ'], [14, 8, 'v'], [40, 0, 'd']]), shS = newState(sh, {});
  for (let k = 0; k < 300; k++) step(sh, shS, false);
  line(shS.b.length === 2 && shS.b[1].sh && Math.round(shS.b[1].y) === sh.ceil && run10(sh, () => false).dead && solve(sh, { maxNodes: 200000 }).ok, 'mechanic  shadow mirrors the body and dies on a ceiling spike unless you jump');
  const el = mk(60, [[4, 0, 'S'], [5, 0, 'D'], [6, 0, 'ł'], [40, 0, 'd']]), el0 = mk(60, [[4, 0, 'S'], [5, 0, 'D'], [40, 0, 'd']]);
  const gap = L => { const S = newState(L, {}); let m = 0; for (let k = 0; k < 600; k++) { step(L, S, k % 90 < 40); if (S.b.length > 1) m = Math.max(m, Math.abs(S.b[0].y - S.b[1].y)); } return [m, S]; };
  const [g1, eS] = gap(el), [g0] = gap(el0);
  line(eS.teth && g1 < g0 && !eS.dead, 'mechanic  elastic link pulls two ships closer than without it');
  const ph = mk(30, [[5, 0, 'ß'], [10, 0, 'ß']]);
  line(run10(ph, () => false).ph === 2, 'mechanic  boss phase gates count up');
  { // level goals: every STYLE target is reached by the bot's own winning run
    const src = require('fs').readFileSync(__dirname + '/../js/meta.js', 'utf8'), tbl = Function('return ' + src.match(/const GOAL_STY = (\{[^}]*\})/)[1])();
    const all = [...LEVELS, ...Object.values(EXTRA).flat()], bad = [];
    for (const [id, n] of Object.entries(tbl)) {
      const L = all.find(l => l.id === id); if (!L) { bad.push(id + '?'); continue; }
      const r = solve(L, { maxNodes: 600000 }); if (!r.ok) { bad.push(id + ' unsolved'); continue; }
      const S = newState(L, {}); for (const ch of r.path) for (let q = 0; q < 6 && !S.won && !S.dead; q++) step(L, S, ch === '1');
      if (!S.won || S.gz.length < n) bad.push(id + ' ' + S.gz.length + '<' + n);
    }
    line(!bad.length, 'goals     every STYLE goal is reached by the bot ' + bad.join(' '));
    const lg = Function('GOAL_STY', 'return ' + src.slice(src.indexOf('function levelGoal'), src.indexOf('const goalMet')))(tbl), gs = all.map(lg);
    const coinBad = all.filter((L, k) => gs[k] && gs[k].k === 'coins' && !solve(L, { allCoins: true, maxNodes: 1500000 }).ok).map(L => L.id);
    line(gs.filter(g => g && g.k === 'sty').length >= 10 && gs.filter(g => g && g.k === 'coins').length >= 10 && !coinBad.length, 'goals     both kinds of goal are handed out, and every coin goal can be done in one run ' + coinBad.join(' '));
  }
  { // orbit node and box
    const runB = (L, f, n = 9000) => { const S = newState(L, {}); for (let k = 0; k < n && !S.won && !S.dead; k++) step(L, S, f(S, k)); return S; };
    const it = [[12, 3, 'œ'], [16, 3, '######'], [16, 0, '^^^^^^^^^']], ob = mk(60, it), r = solve(ob, { maxNodes: 600000 });
    line(r.ok && r.path.length * 6 < 2600 && !solve(mk(60, it.slice(1)), { maxNodes: 400000 }).ok, 'mechanic  orbit node flings you onto a ledge that cannot be reached without it (one use)');
    const b1 = runB(mk(50, [[8, 0, '¤'], [18, 0, '^']]), () => false), b2 = runB(mk(50, [[8, 0, '¤'], [18, 0, '#']]), () => false), b0 = runB(mk(50, [[18, 0, '^']]), () => false);
    line(b1.won && b1.bxn === 1 && b2.dead && b0.dead, 'mechanic  a pushed box fills the first spike, and pins you against a wall');
  }
  { // tutorial mode: every lesson can be finished, uses only known cells, and ids are unique
    const { TUTOR } = require('../js/tutor.js'), CELLS = sim.CELLS, bad = [];
    for (const t of TUTOR) {
      if (!t.L.cols.every(c => c.length <= 18 && [...c].every(ch => CELLS.includes(ch)))) bad.push(t.id + ' cells');
      else if (!solve(t.L, { maxNodes: 400000 }).ok) bad.push(t.id + ' unsolved');
    }
    line(TUTOR.length >= 60 && new Set(TUTOR.map(t => t.id)).size === TUTOR.length && !bad.length, 'tutorial  all ' + TUTOR.length + ' lessons can be finished ' + bad.join(' '));
    const cw = mk(40, [[14, 0, '?', 4]]), cS = newState(cw, {}); for (let k = 0; k < 3000 && !cS.dead && !cS.won; k++) step(cw, cS, false);
    line(cS.dead && solve(mk(40, [[14, 0, '?', 4], [15, 0, '#', 4]]), { maxNodes: 300000 }).ok, 'mechanic  climbing wall is solid (walking into it without holding crashes) and can lead onto a block');
  }
  { // review fixes: a box you jump over stays behind; a mode gate or dual ends an orbit
    const L = mk(60, [[10, 0, '¤'], [30, 0, '^']]), S = newState(L, {}); let pushed = false;
    for (let k = 0; k < 9000 && !S.dead && !S.won; k++) { if (S.pb) pushed = true; step(L, S, pushed && S.x > 520 && S.x < 540); }
    line(pushed && S.dead && Math.floor(S.x / T) >= 29, 'review    a box you jump over stays behind (it does not jump ahead to fill the next spike)');
    const O = newState(mk(40, []), {}); O.b[0].orb = { cx: 300, cy: 300, R: 80, a: 3, left: 6 };
    const O2 = sim.clone(O);
    step(mk(40, [[0, 0, 'S']]), O, true); step(mk(40, [[0, 0, 'D']]), O2, true);
    line(O.b[0].orb === null && O2.b.every(b => !b.orb), 'review    a mode gate or a dual gate ends an orbit');
  }
  line(sim.tempoOf([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) === 120 && sim.tempoOf([0, 3]) === 0 && compile({ cols: ['A', 'E'], bpm: 90 }).bpm === 90 && sim.beatOf({ bpm: 120 }, 1.01) === 2, 'mechanic  tempo of a song from its beats, and a music level follows it');
  }
}
process.exit(fail ? 1 : 0);
