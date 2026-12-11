// Offline helper: picks verified chunk lists for the "Afterglow" levels. Run once: node tools/gen_world4.js
// The printed id lists are pasted into js/sim.js (AFTERGLOW), so the game never solves anything while loading.
const { CHUNKS, rng, verifyChunks, pickChunk } = require('../js/sim.js');
const hasCoin = id => CHUNKS[id][1].some(c => c.includes('*'));
const plans = {
  e1: { seed: 4101, diffs: [3, 3, 4, 4, 4, 4, 4, 4, 5, 4, 4, 3], name: 'Afterglow', diff: 4, song: 0, bg: 2, pal: 3 },
  e2: { seed: 4202, diffs: [4, 4, 4, 5, 4, 5, 4, 5, 4, 5, 4, 4], name: 'Ember Maze', diff: 5, song: 3, bg: 3, pal: 1 },
  e3: { seed: 4303, diffs: [4, 5, 4, 5, 5, 4, 5, 5, 4, 5, 5, 4], name: 'Hollow Light', diff: 5, song: 4, bg: 5, pal: 5 },
  b4: { seed: 4404, diffs: [4, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 4, 5, 5], name: 'Signal Core', diff: 5, song: 5, bg: 5, pal: 0 },
};
for (const [id, p] of Object.entries(plans)) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const r = rng(p.seed + attempt * 7919), ids = p.diffs.map(d => pickChunk(r, d));
    const withCoin = ids.map((c, n) => hasCoin(c) ? n : -1).filter(n => n >= 0);
    if (withCoin.length < 3) continue;
    const keep = [withCoin[0], withCoin[Math.floor(withCoin.length / 2)], withCoin[withCoin.length - 1]];
    if (new Set(keep).size < 3) continue;
    const L = verifyChunks(ids, keep, { id, name: p.name, diff: p.diff, song: p.song, bg: p.bg, pal: p.pal }, r, 600000);
    if (L.verified) { console.log(id, JSON.stringify({ ids, keep }), L.cols.length, 'cols'); break; }
    if (attempt === 39) console.log(id, 'FAILED');
  }
}
