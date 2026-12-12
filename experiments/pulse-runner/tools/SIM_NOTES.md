# sim.js additions — notes for drawing and wiring in game.js

Everything below is in `js/sim.js` and checked by `node tools/test.js` (all PASS on 2026-12-11).
Nothing in game.js was changed. Old cell characters, the 6 levels and every existing global keep working.

## New characters

All are in `CELLS` (so editor import accepts them). Gates are also in `GATES`, so game.js already draws them
as full-height dashed lines, but **`GATE_LABEL` has no entry for them yet** (the label would read "undefined").

| Char | Kind | Meaning | Suggested look |
|---|---|---|---|
| `P` | gate | glider mode: hold = sink slowly, each press = small lift, release = fall fast | paper-plane/wing icon, label GLIDER |
| `N` | gate | magnet mode: press = stick to the other surface (or the nearer one when airborne) | horseshoe, label MAGNET |
| `U` / `V` / `w` | gates | wind up / wind down / wind off (`S.wind` -1 / 1 / 0) | streaks moving up/down across the screen while active |
| `(` / `)` | gates | darkness on / off (`S.dark`, sim does nothing else) | dim everything except a circle around the player |
| `{` / `}` | gates | chaser wall on / off | red wall at `S.chase` (see below) |
| `k` / `n` | cell | key 1 / key 2 (pickup) | key icon, colour 1 / colour 2; fade when `S.used` has its cell key |
| `[` / `]` | cell | door 1 / door 2: a solid block until its key is taken | bars in the key's colour; draw open (faint) when `S.keys` includes 1 / 2 |
| `i` | cell | ice block (solid): a jump from it starts `ICE_DELAY` (0.12 s) late | pale blue block with shine |
| `p` | cell | spring block (solid): jump up to 1.5x stronger after standing on it `SPRING_T` (0.6 s) | coil block; squash it by `b.stand / SPRING_T` |
| `u` | cell | cannon: touching it launches the body on a fixed arc, input ignored until landing | barrel pointing up-right |
| `A` / `b` | cell | beat blocks: `A` solid on even beats, `b` on odd beats | two colours; solid = full, off = outline. Use `isSolid(L, S, i, j)` |
| `@` | cell | shield pickup: absorbs one lethal hit, then `INV_T` (0.5 s) of invulnerability | bubble icon; bubble around the player while `S.shield`, blink while `S.inv > 0` |
| `!` | decoration | light | glowing lamp |
| `>` `t` `Y` | decoration | arrow right / up / down | arrows (they never collide) |
| `%` / `$` | trigger | emits `shake` / `flash` once when its column is crossed (not drawn in play) | draw only in the editor |

Levels may carry `texts: [{ i, j, text }]` (column, row from the floor, string). `compile()` keeps it untouched;
the tutorials use it for hints. Note: `bare()` in game.js currently drops `texts` when copying a level.

## New state fields (all in `newState`, copied by `clone`)

- `S.mods` the modifiers passed in (never undefined), `S.sp` speed steps added
- `S.keys` array of collected key ids (1, 2); collected key/shield cells are also in `S.used` (cell key `i * 32 + j`)
- `S.shield` 0/1, `S.inv` seconds of invulnerability left
- `S.wind` -1 up, 0 off, 1 down
- `S.dark` boolean
- `S.chase` world x of the chaser wall's front edge, or `null` when off. It moves at `CHASE_V` (0.9x normal speed),
  never falls more than `CHASE_MAX` (6 tiles) behind, and kills when it reaches `S.x`
- per body `b`: `b.fly` (in a cannon arc), `b.on` (character of the block stood on, '' for floor/ceiling),
  `b.wait` (ice delay so far), `b.stand` (seconds on a spring)
- modes `'glider'` and `'magnet'` in `S.mode`; magnet uses `b.g` like ball (body may be on the ceiling)
- beat phase: `beatOf(L, S.t)` (integer beat; even = `A` solid). It uses `BPMS[L.song]` = 128, 138, 150, 132, 144, 160,
  copied from SONGS in game.js. If the music does not start exactly at `S.t = 0`, the blocks and the music drift apart.

## New events in `S.ev`

`key`, `shield` (picked up), `shieldbreak` (hit absorbed), `cannon`, `snap` (magnet press), `shake`, `flash`.
Glider presses push the existing `jump`. In zen mode hits push nothing.

## Functions (new or changed; old calls still work)

- `newState(L, mods?)` — mods `{ mini, flip, speed, mirror, zen }`, all optional. `mirror` only flips `S.mirror`
  (R/r gates then toggle relative to it). `zen` = cannot die.
- `stateAt(L, x, mods?)` — same as before; keys/shields picked up before x are not given; chaser restarts 4 tiles behind.
- `solve(L, { maxNodes, allCoins, coin, mods, start, toX })` — `coin` = one cell key that must be taken;
  `start` + `toX` = survive from a state until x. A coin left 2 columns behind now ends the branch, so `allCoins`
  is much faster (the 6 levels pass `node tools/test.js coins`).
- `rate(L, opts?)` → 1..5, `rateInfo(L, opts?)` → `{ score, rating }`. Deterministic. Score = for every press on the
  solver's path, 1 / (1 + number of 25 ms shifts, up to 4 each way, that still have a way through), per second.
  Wave/flutter/glider paths have many presses and rate high; treat it as an estimate.
- `endlessLevel(seed, count = 10, startDifficulty = 1)` → compiled level, `L.verified` true when the solver finished it.
- `dailyLevel('YYYY-MM-DD')` → compiled ~45 s level (~400 columns), 3 coins each verified, `L.verified`; 70-170 ms in Node.
- `isSolid(L, S, i, j)` now exported too; `lay(width, items)` builds columns from `[col, row, text, height]` items.
- `LEVELS[n].hard` — mods preset proven by the solver: `{ speed: 1, mirror: true }`, except l3 `{ flip: true, mirror: true }`
  (speed +1 makes l3 impossible).
- `EXTRA = { tutorials, bosses, bonus }` — compiled levels with ids `t_cube t_ship t_ball t_wave t_hopper t_blink t_flutter
  t_glider t_magnet`, `b1 b2 b3` (bosses after l2, l4, l6), `x1 x2 x3` (secret). All have 3 coins, all verified one by one.
- Also exported: `CHUNKS`, `rng(seed)`, `BPMS`, `beatOf`.

## Boss forks (the hard route has the coin)

- b1 col 73: press in the ring to reach the upper platform (spikes, saws, coin at col 88); the floor below is the easy route.
- b2 col 156: wave splits around a divider; upper lane has saws and the coin (col 167), lower lane is easy.
- b3 col 119: ring up to a platform with spikes and a saw (coin col 133); floor is the easy route.

## New top-level names (sim.js is a classic script: game.js must not declare these again)

`GLIDE_V GLIDE_LIFT GLIDE_G MAG_G ICE_DELAY SPRING_T CANNON_V CANNON_G WIND_A CHASE_V CHASE_GAP CHASE_MAX INV_T BPMS TRIGS SOLIDS
beatOf surf groundJump coinKeys RATE_STEPS rateInfo rate CHUNKS rng strHash FLAT buildChunks verifyChunks pickChunk
endlessLevel dailyLevel lay lvl EXTRA`. No clash with game.js as of 2026-12-11.

## Not done / limits

- Nothing is drawn yet; game.js needs art, `GATE_LABEL` entries, editor palette entries, the dark overlay, shake/flash effects.
- Key/door pairs are by type: key 1 opens every `[` in the level, key 2 every `]`.
- Lasers, blink blocks and beat blocks depend on time, and time at a given x is fixed, so their open/closed pattern
  is the same on every attempt; the solver proves each placement.
- Difficulty of bosses vs their world, by `rate()`: b1 3 vs l1 1 / l2 3; b2 2 vs l3 2 / l4 2; b3 3 vs l5 5 / l6 2.
  b3 is denser than l6 but rates below l5 (l5's flutter section inflates its score). Nobody has played them by hand.

## Phase 6 additions
- Cells: `y` hold block, `e` release block, `O`/`Q` portal pair, `T` time crystal, `6` frail block, `8` swing node.
- Gates: `L` `X` `I` gravity scale (`S.gs` 0.55 / 1.5 / 1), `5` slam mode, `7` rope mode.
- `S.dt` is `DT` or `DT/2` while `S.slow > 0` (time crystal); everything physical in `stepBody` uses it, so slow motion changes
  reaction time, not geometry. `S.port` carries a pending portal jump applied at the end of `step`.
- Rope: `b.rope = {ax, ay, len, up}`; while held, `y` follows the circle around the anchor kinematically and `vy` is its derivative.

## Phase 7 additions
- Cells `0` switch (toggles S.sw), `9` barrier (solid while !sw), `:` bridge (solid while sw), `,` speed orb (S.bst, x1.35 for 1.5 s),
  `+`/`-` belts (push S.x while a body stands on them), `;` patrol ball, `_` rotating laser (L.rots), gates `<` bounce, `/` drift.

## Phase 8 additions
- `?` climbing wall: a side hit sets S.x back to the wall's left edge and vy to -CLIMB_V (held) or +SLIDE_V (released).
- `\` phantom coin: counts only while S.flaw (game.js clears it after a crash in a normal run).
- `"` / `'` beat walls: solid when (held and even beat) / (not held and odd beat).

## Phase 9 additions
- `&` second portal exit (taken when S.held at the moment of entering O), `|` ramp zone (S.zs 0..1 builds 1.2 s, fades 0.8 s, x1.5 speed),
  `` ` `` timed key (S.kt, opens door 1), `ç` pulse coin (counts only while blinkOn), gates `þ` pogo / `ð` hook (b.hk is a straight pull to a node).
- Near misses: spikes within NEAR px of the hitbox push their key in S.gz once (never kills). `seedLevel(text, diff)` builds a verified random level.

## Phase 10 additions
- `ø` wall-jump block: side hit clamps S.x; a click sets vy = -JUMP*1.05, otherwise slide at SLIDE_V. No landing on a wall cell that has another above it.
- `?` is now solid (it was missing from isSolid). Meeting `?`/`ø` from the ground without holding kills (no softlock). A column fully right of S.x+s is skipped.
- `µ` mirror: compile() stops a vertical beam at it and stores a horizontal beam in L.hb[col] = [[row, srcCol]] (max 40 columns), drawn and tested per column.
- `æ` water: b.wet from the overlapped cells; replaces mode physics (except ship, wave, drift) with swim acceleration SWIM_A, |vy| <= SWIM_MAX.
- `ŝ` shadow: a second body with b.sh whose vy is set to reach the mirror image of body 0; it collides normally. `ł` elastic: S.teth, a spring
  above ELAS_L on airborne bodies, death above ELAS_SNAP. `ß` boss phase: S.ph++ and a 'phase' event.
- `œ` orbit (cube only, single body): b.orb {cx, cy, R, a, left}; while held S.x and y follow the circle clockwise at running speed; on release vy = cos(a)*JUMP*1.3.
  Each node is single use (S.used).
- `¤` box: side hit starts S.pb {j, x}; the box stays in front of a body at its height, drops when unsupported, fills the first `^`/`s` it meets (S.used, S.bxn) and kills when pinned against a solid.
- L.bpm overrides the song tempo in beatOf. Solver key adds teth, pb row, bxn, shadow flag and orbit angle.
