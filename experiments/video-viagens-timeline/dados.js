// Timeline.json + GSHHG + Natural Earth + GeoNames -> cena.json (tudo local, nada sai do PC)
// node dados.js <ano> <Timeline.json> <cena.json>
const fs = require('fs'), assert = require('assert'), path = require('path'), zlib = require('zlib');
const [, , ano, inp, out] = process.argv;
const mapa = f => zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'mapa', f + '.gz')));
const T_VIAGENS = 24.6, EXP = 0.5, T_BATIDA = 0.12; // segundos
const r = Math.PI / 180;
const ll = s => s.match(/-?\d+(\.\d+)?/g).slice(0, 2).map(Number);
const hav = (a, b) => 12742 * Math.asin(Math.sqrt(Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2));
const merc = (la, lo) => [(lo + 180) / 360, (1 - Math.asinh(Math.tan(la * r)) / Math.PI) / 2];
// coordenadas locais (inteiros curtos no JSON e sem perda de precisão no canvas)
const loc = (la, lo) => { const m = merc(la, lo); return [+((m[0] - 0.5) * 1e5).toFixed(2), +((m[1] - 0.35) * 1e5).toFixed(2)]; };
function arco(a, b, n = 48) { // círculo máximo, para os voos
  const v = p => [Math.cos(p[0] * r) * Math.cos(p[1] * r), Math.cos(p[0] * r) * Math.sin(p[1] * r), Math.sin(p[0] * r)];
  const D = hav(a, b) / 6371, A = v(a), B = v(b), o = [];
  for (let i = 0; i <= n; i++) {
    const p = Math.sin((1 - i / n) * D) / Math.sin(D), q = Math.sin(i / n * D) / Math.sin(D), c = A.map((x, k) => p * x + q * B[k]);
    o.push([Math.atan2(c[2], Math.hypot(c[0], c[1])) / r, Math.atan2(c[1], c[0]) / r]);
  }
  return o;
}
function dp(pts, tol) { // Douglas-Peucker iterativo
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let m = 0, mi = 0; const [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][0] - ax, py = pts[i][1] - ay, t = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0, e = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (e > m) { m = e; mi = i; }
    }
    if (m > tol * tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------- viagens ----------
const d = JSON.parse(fs.readFileSync(inp, 'utf8'));
const P = []; for (const s of d.semanticSegments) if (s.timelinePath) for (const p of s.timelinePath) P.push([+new Date(p.time), ...ll(p.point)]);
P.sort((a, b) => a[0] - b[0]);
assert(d.semanticSegments, 'este ficheiro não é uma Timeline exportada do Android');
const A = d.semanticSegments.filter(s => s.activity && s.startTime.startsWith(ano + '-')).sort((a, b) => a.startTime < b.startTime ? -1 : 1);
assert(A.length, 'a Timeline não tem deslocações em ' + ano);
const vis = new Set(); let j = 0;
const trips = A.map(s => {
  const a = +new Date(s.startTime), b = +new Date(s.endTime), ini = ll(s.activity.start.latLng), fim = ll(s.activity.end.latLng);
  const voo = s.activity.topCandidate.type === 'FLYING' && hav(ini, fim) > 1, km = (s.activity.distanceMeters || 0) / 1000;
  while (j < P.length && P[j][0] < a) j++;
  let q = [ini]; for (let i = j; i < P.length && P[i][0] <= b; i++) q.push(P[i].slice(1)); q.push(fim);
  if (voo) q = arco(ini, fim);
  // território novo vale tempo inteiro; zonas já percorridas passam depressa
  let ef = 0; for (let i = 1; i < q.length; i++) { const c = q[i].map(v => Math.round(v * 10)).join(); ef += hav(q[i - 1], q[i]) * (vis.has(c) ? 0.5 : 1); vis.add(c); }
  const p = voo ? q.map(x => loc(...x)) : dp(q.map(x => loc(...x)), 0.15);
  if (p.length < 2) p.push(p[0]);
  return { km, voo, mes: new Date(a + (s.startTimeTimezoneUtcOffsetMinutes || 0) * 6e4).getUTCMonth(), ef, p };
});
// duração de cada viagem: voos fixos, o resto cresce com ef^0.6 até encher T_VIAGENS
const T_VOO = Math.min(0.45, 12 / trips.filter(t => t.voo).length); // com muitos voos, metade do vídeo no máximo
const livres = trips.filter(t => !t.voo), alfa = (T_VIAGENS - T_VOO * (trips.length - livres.length)) / livres.reduce((s, t) => s + t.ef ** EXP, 0);
for (const t of trips) t.t = t.voo ? T_VOO : alfa * t.ef ** EXP;
// batidas: viagens compridas têm batida própria; as curtas juntam-se até T_BATIDA e a maior leva o ponto branco
const beats = []; let g = [], gt = 0, clock = 0;
const fecha = () => { if (!g.length) return; beats.push({ t0: clock, t1: clock += gt, ids: g, dest: g.reduce((m, i) => trips[i].km > trips[m].km ? i : m, g[0]) }); g = []; gt = 0; };
trips.forEach((t, i) => { if (t.t >= T_BATIDA) { fecha(); g = [i]; gt = t.t; fecha(); } else { g.push(i); gt += t.t; if (gt >= T_BATIDA) fecha(); } });
fecha();
assert(Math.abs(clock - T_VIAGENS) < 1e-6); assert.equal(beats.reduce((s, b) => s + b.ids.length, 0), trips.length);
const total = trips.reduce((s, t) => s + t.km, 0), mesT = Array(12).fill(0); for (const t of trips) mesT[t.mes] += t.t;
console.log('viagens', trips.length, 'km', total.toFixed(1), 'voos', trips.filter(t => t.voo).length, 'batidas', beats.length, 'pontos', trips.reduce((s, t) => s + t.p.length, 0));
console.log('segundos por mês', mesT.map(x => x.toFixed(1)).join(' '), '| batida mais longa', Math.max(...beats.map(b => b.t1 - b.t0)).toFixed(2));

// ---------- câmara: enquadra o que acontece à volta de cada instante e depois suaviza ----------
const W = 1080, H = 1920, FPS = 60, NF = 28 * FPS, FY = 0.55, MINW = 230, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ponto = (t, u) => { const L = [0]; for (let i = 1; i < t.p.length; i++) L.push(L[i - 1] + Math.hypot(t.p[i][0] - t.p[i - 1][0], t.p[i][1] - t.p[i - 1][1])); const k = L.at(-1) * u; let i = 1; while (i < L.length - 1 && L[i] < k) i++; const f = clamp((k - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), a = t.p[i - 1], b = t.p[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
const caixa = ps => ps.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
const cab = [], tudo = caixa(trips.flatMap(t => t.p)), NV = Math.round(T_VIAGENS * FPS);
for (let f = 0, b = 0; f < NV; f++) { while (b < beats.length - 1 && f / FPS >= beats[b].t1) b++; cab.push(ponto(trips[beats[b].dest], clamp((f / FPS - beats[b].t0) / (beats[b].t1 - beats[b].t0), 0, 1))); }
const alvo = [...Array(NF)].map((_, f) => { const fim = f > NV - 9, b = fim ? tudo : caixa(cab.slice(Math.max(0, f - 20), f + 26)), m = fim ? 1.14 : 1.4;
  return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.log(Math.max((b[2] - b[0]) * m, (b[3] - b[1]) * m * W / (H * 0.66), MINW))]; });
const sg = 0.22 * FPS, K = [...Array(Math.ceil(sg * 6) | 1)].map((_, i, a) => Math.exp(-((i - (a.length >> 1)) ** 2) / 2 / sg / sg)), Ks = K.reduce((a, b) => a + b);
const suaviza = () => alvo.map((_, f) => { const o = [0, 0, 0]; K.forEach((g, i) => alvo[clamp(f + i - (K.length >> 1), 0, NF - 1)].forEach((v, e) => o[e] += v * g / Ks)); return { x: +o[0].toFixed(3), y: +o[1].toFixed(3), s: +(W / Math.exp(o[2])).toFixed(5) }; });
const saiu = () => cab.flatMap((c, f) => { const X = (c[0] - cam[f].x) * cam[f].s + W / 2, Y = (c[1] - cam[f].y) * cam[f].s + H * FY; return X < 30 || X > W - 30 || Y < 330 || Y > H - 140 ? [f] : []; });
let cam = suaviza(), fora = saiu(); // onde o ponto branco sai do ecrã, afasta um pouco a câmara e volta a suavizar
for (let k = 0; k < 60 && fora.length; k++) { const z = new Set(fora.flatMap(f => [...Array(17)].map((_, i) => clamp(f + i - 8, 0, NF - 1)))); for (const f of z) alvo[f][2] += 0.05; cam = suaviza(); fora = saiu(); }
fora = fora.length; assert.equal(fora, 0, 'ponto branco fora do ecrã');
const vel = Math.max(...cam.slice(1).map((c, i) => Math.hypot(c.x - cam[i].x, c.y - cam[i].y) * c.s));
console.log('ponto fora da zona visível em', fora, 'de', NV, 'quadros | deslocação máxima', vel.toFixed(0), 'px/quadro');
// ---------- costa (GSHHG, binário big-endian) ----------
// shortcut: não trata viagens que atravessem o Pacífico (longitude 180°); rever loc() e arco() se acontecer
const BB = [-25, 27, 25, 62]; // lon/lat: Europa Ocidental, alargada se a câmara for mais longe
for (const c of cam) for (const [px, py] of [[-W / 2, -H * FY], [W / 2, H * (1 - FY)]]) {
  const lo = clamp(((c.x + px / c.s) / 1e5 + 0.5) * 360 - 180, -180, 180), la = clamp(Math.atan(Math.sinh(Math.PI * (1 - 2 * ((c.y + py / c.s) / 1e5 + 0.35)))) / r, -80, 84);
  BB[0] = Math.min(BB[0], lo); BB[2] = Math.max(BB[2], lo); BB[1] = Math.min(BB[1], la); BB[3] = Math.max(BB[3], la);
}
function corta(pts) { // Sutherland-Hodgman contra BB
  const lados = [[0, BB[0], 1], [0, BB[2], -1], [1, BB[1], 1], [1, BB[3], -1]];
  for (const [e, v, s] of lados) {
    const o = []; for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + pts.length - 1) % pts.length], ip = (p[e] - v) * s >= 0, iq = (q[e] - v) * s >= 0;
      if (ip !== iq) { const f = (v - q[e]) / (p[e] - q[e]); o.push([q[0] + f * (p[0] - q[0]), q[1] + f * (p[1] - q[1])]); }
      if (ip) o.push(p);
    } pts = o; if (!pts.length) break;
  } return pts;
}
const B = mapa('gshhs_h.b'), terra = [], lagos = [];
for (let o = 0; o < B.length;) {
  const n = B.readInt32BE(o + 4), nivel = B.readInt32BE(o + 8) & 255; let W = B.readInt32BE(o + 12) / 1e6, E = B.readInt32BE(o + 16) / 1e6, Sg = B.readInt32BE(o + 20) / 1e6, N = B.readInt32BE(o + 24) / 1e6;
  o += 44; const fimO = o + n * 8;
  const wrap = W >= 180 && E >= 180; if (wrap) { W -= 360; E -= 360; }
  if (nivel <= 2 && N > BB[1] && Sg < BB[3] && E > BB[0] && W < BB[2] || (nivel <= 2 && W < 180 && E > 180 && N > BB[1] && Sg < BB[3])) {
    let pts = []; for (let k = o; k < fimO; k += 8) { let x = B.readInt32BE(k) / 1e6; if (x > (E > 180 ? 270 : 180)) x -= 360; pts.push([x, B.readInt32BE(k + 4) / 1e6]); }
    pts = corta(pts); if (pts.length > 3) (nivel === 1 ? terra : lagos).push(pts.map(p => loc(p[1], p[0])));
  }
  o = fimO;
}
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a / 2); };
const lod = (ps, tol, amin) => ps.filter(p => area(p) > amin).map(p => dp([...p, p[0]], tol)).filter(p => p.length > 3);
const costa = [lod(terra, 0.12, 0.3), lod(terra, 0.9, 6), lod(terra, 4, 60)], lag = [lod(lagos, 0.12, 2), lod(lagos, 0.9, 40), lod(lagos, 4, 600)];
console.log('costa', costa.map(c => c.length + ' pol/' + c.reduce((s, p) => s + p.length, 0) + ' pts').join(' | '), 'lagos', lag.map(c => c.length).join('/'));

// ---------- estradas (shapefile de linhas) e fronteiras (só arcos partilhados por dois países) ----------
const Z = mapa('ne_10m_roads.shp'), estradas = [], X = mapa('ne_10m_roads.dbf'), xh = X.readUInt16LE(8), xr = X.readUInt16LE(10); let xo = 1, xl = 0;
for (let o = 32; X[o] !== 13; o += 32) { if (X.toString('latin1', o, o + 5) === 'type\0') { xl = X[o + 16]; break; } xo += X[o + 16]; } assert(xl);
let rec = -1;
for (let o = 100; o < Z.length;) {
  const len = Z.readInt32BE(o + 4) * 2, c = o + 8; o = c + len; rec++; if (Z.readInt32LE(c) !== 3 || X.toString('latin1', xh + rec * xr + xo, xh + rec * xr + xo + xl).startsWith('Ferry')) continue;
  const [w, s, e, n] = [4, 12, 20, 28].map(k => Z.readDoubleLE(c + k)); if (e < BB[0] || w > BB[2] || n < BB[1] || s > BB[3]) continue;
  const np = Z.readInt32LE(c + 36), nt = Z.readInt32LE(c + 40), ini = [...Array(np)].map((_, i) => Z.readInt32LE(c + 44 + i * 4)); ini.push(nt);
  for (let i = 0; i < np; i++) { const l = []; for (let k = ini[i]; k < ini[i + 1]; k++) { const x = c + 44 + np * 4 + k * 16; l.push(loc(Z.readDoubleLE(x + 8), Z.readDoubleLE(x))); } estradas.push(dp(l, 0.4)); }
}
const topo = JSON.parse(mapa('countries-10m.json')), { scale: sc, translate: tr } = topo.transform, uso = {};
(function conta(a) { if (typeof a === 'number') { const k = a < 0 ? ~a : a; uso[k] = (uso[k] || 0) + 1; } else a.forEach(conta); })(topo.objects.countries.geometries.map(g => g.arcs || []));
const front = topo.arcs.filter((_, i) => uso[i] > 1).map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sc[0] + tr[0], y * sc[1] + tr[1]]; }); }).filter(l => l.some(p => p[0] > BB[0] && p[0] < BB[2] && p[1] > BB[1] && p[1] < BB[3])).map(l => l.map(p => loc(p[1], p[0])));
console.log('estradas', estradas.length, 'fronteiras', front.length);

// ---------- cidades: zoom a partir do qual o nome cabe sem chocar com cidades maiores ----------
const NOME = { 'Colônia': 'Colónia', 'Amesterdã': 'Amesterdão', 'Mastrique': 'Maastricht', 'Arnhemia': 'Arnhem', 'Dordreque': 'Dordrecht', 'Utreque': 'Utrecht', 'Coriovalo': 'Heerlen', 'Nimega': 'Nijmegen', 'Aquisgrano': 'Aachen' };
const C = JSON.parse(mapa('cidades.json')).filter(c => c[6] >= 20000 && c[4] > BB[0] && c[4] < BB[2] && c[5] > BB[1] && c[5] < BB[3] && !/ - |-Centrum|-Zuidoost|-Oost|-Noord|-West/.test(c[1]));
const cap = c => c[6] * (c[7] ? 6 : 1); C.sort((a, b) => cap(b) - cap(a));
const cid = [];
for (const c of C) {
  const [x, y] = loc(c[5], c[4]), nome = NOME[c[1]] || c[1], meia = nome.length * 8 + 14; let z = 0; // z = px por unidade local (ecrã de 1080)
  for (const k of cid) { const dx = Math.abs(k.x - x), dy = Math.abs(k.y - y), px = (meia + k.meia) / Math.max(dx, 1e-6), py = 62 / Math.max(dy, 1e-6); z = Math.max(z, Math.min(px, py)); }
  if (c[6] < 60000) z = Math.max(z, 2.2); else if (c[6] < 250000) z = Math.max(z, 0.75); else if (c[6] < 700000 && !c[7]) z = Math.max(z, 0.35);
  if (z < 8) cid.push({ x, y, nome, meia, z: +z.toFixed(3) });
}
console.log('cidades', cid.length);
fs.writeFileSync(out, JSON.stringify({ ano, total, cam, trips: trips.map(({ km, voo, mes, p }) => ({ km: +km.toFixed(3), voo, mes, p })), beats, costa, lagos: lag, estradas, front, cid }));
console.log('MB', (fs.statSync(out).size / 1e6).toFixed(1));
