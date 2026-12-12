// Pulse Runner — tutorial mode: one short level per mechanic, in the order a new player meets them.
// Every level is checked by the search bot in tools/test.js. DOM-free, like sim.js.
'use strict';
const tutLvl = typeof module !== 'undefined' && typeof window === 'undefined' ? require('./sim.js').lvl : lvl;      // Node: from the module; browser: the global

// [id, group, name, tip, width, items, more texts]. The tip is also written into the level near its start.
const TUTOR_DATA = [
  // ---- basics
  ['u_jump', 'Basics', 'Jump', 'Press (or tap) to jump over spikes', 60, [[14, 0, '^'], [24, 0, '^'], [34, 0, '^^'], [44, 0, 's']]],
  ['u_block', 'Basics', 'Blocks', 'Land on top of blocks; running into their side crashes you', 64, [[14, 0, '#'], [22, 0, '##'], [23, 1, '#'], [32, 0, '###', 2], [44, 0, '^^'], [43, 0, '#']]],
  ['u_ceil', 'Basics', 'Ceiling spikes', 'Spikes can hang from above: do not jump into them', 60, [[14, 2, 'v'], [16, 0, '^'], [28, 2, 'vvv'], [40, 0, '^'], [42, 3, 'v']]],
  ['u_coin', 'Basics', 'Coins', 'Coins count for stars: grab all three in one run', 64, [[12, 2, '*'], [20, 0, '^'], [22, 3, '*'], [32, 0, '##'], [33, 3, '*'], [46, 0, '^']]],
  ['u_pad', 'Basics', 'Jump pads', 'Touch a pad to be launched high', 64, [[12, 0, 'j'], [14, 0, '^^^^'], [28, 0, 'j'], [30, 0, '^^^^'], [40, 0, 'G'], [44, 8, 'J'], [46, 8, 'vvvv'], [54, 0, 'g']]],
  ['u_ring', 'Basics', 'Jump rings', 'Press while inside a ring to jump again in the air', 64, [[12, 0, '^^^^^'], [14, 1, 'o'], [30, 0, '^^^^^'], [32, 1, 'o'], [46, 0, '^^']]],
  ['u_gring', 'Basics', 'Gravity rings', 'Press inside this ring to flip gravity', 66, [[12, 0, '^^^^^^^'], [12, 1, 'q'], [24, 8, 'v'], [32, 7, 'q'], [32, 8, 'vvvvvvv'], [46, 0, '^']]],
  ['u_dash', 'Basics', 'Dash rings', 'Press inside and hold to fly straight', 64, [[12, 0, '^^^^^^^^'], [12, 1, 'a'], [32, 0, '^^^^^^'], [32, 2, 'a'], [32, 4, '######']]],
  // ---- blocks
  ['u_move', 'Blocks', 'Moving platforms', 'Moving platforms rise and fall: time your landing', 66, [[14, 0, '^^^^^'], [15, 0, '==='], [32, 0, '^^^^^^'], [33, 0, '====']]],
  ['u_blink', 'Blocks', 'Blinking blocks', 'Blinking blocks are only solid half the time', 60, [[14, 0, '~'], [24, 0, '~~'], [36, 0, '~'], [36, 1, '~']]],
  ['u_fall', 'Blocks', 'Falling platforms', 'Falling platforms drop soon after you touch them: keep moving', 66, [[12, 0, '^^^'], [12, 1, 'fff'], [24, 0, '^^^'], [24, 1, 'fff'], [36, 0, '^^^'], [36, 1, 'fff']]],
  ['u_ice', 'Blocks', 'Ice', 'On ice the jump comes a moment late: press early', 66, [[12, 0, 'iiiiii'], [20, 0, '^'], [26, 0, 'iiii'], [32, 0, '^^'], [40, 0, 'iiiiii']]],
  ['u_spring', 'Blocks', 'Spring blocks', 'Stand on a spring longer for a higher jump', 66, [[12, 0, 'pppppp'], [19, 0, '#', 3], [26, 0, 'pppppppp'], [35, 0, '#', 3], [36, 0, '^^^']]],
  ['u_beat', 'Blocks', 'Beat blocks', 'A and B blocks swap on every beat of the music', 66, [[14, 0, 'A'], [20, 0, 'b'], [26, 0, 'A'], [32, 0, 'b'], [40, 0, 'A'], [41, 0, 'b']]],
  ['u_hold', 'Blocks', 'Hold blocks', 'Yellow blocks are solid only while you press, red only while you do not', 70, [[12, 0, '#'], [13, 0, '^^^^^^'], [13, 1, 'yyyyyy'], [19, 0, '#'], [32, 0, 'ee', 3], [40, 0, '^'], [36, 1, '*']]],
  ['u_frail', 'Blocks', 'Frail blocks', 'Slam mode: press in the air to dive and break frail blocks', 70, [[6, 0, '5'], [15, 0, '666'], [18, 1, '#####', 8], [34, 0, '666'], [37, 1, '#####', 8]]],
  ['u_belt', 'Blocks', 'Belts', 'Belts push you forward (+) or hold you back (-)', 66, [[12, 0, '++++++'], [20, 0, '^'], [28, 0, '------'], [36, 0, '^^']]],
  ['u_switch', 'Blocks', 'Switches', 'A switch removes barriers (9) and raises bridges (:)', 70, [[12, 0, '0'], [18, 0, '9', 4], [26, 0, '^^^^^'], [26, 1, ':::::'], [40, 0, '0'], [46, 0, '^^']]],
  ['u_climb', 'Blocks', 'Climbing walls', 'Hold against a climbing wall to scale it, let go to slide', 66, [[14, 0, '?', 4], [15, 0, '#', 4], [30, 0, '?', 5], [31, 0, '#', 5]]],
  ['u_wall', 'Blocks', 'Wall jumps', 'Against a wall-jump block, every press kicks you higher', 66, [[14, 0, 'ø', 3], [15, 0, '#', 3], [30, 0, 'ø', 5], [31, 0, '#', 5]]],
  ['u_mute', 'Blocks', 'Beat walls', 'Beat walls are solid only if you press (or let go) on the right beat', 70, [[14, 0, '#'], [15, 0, '^^^^'], [15, 1, '""""'], [19, 0, '#'], [32, 0, '\'', 3], [44, 0, '^']]],
  ['u_box', 'Blocks', 'Boxes', 'Run into a box to push it: it fills the first spike it meets', 64, [[12, 0, '¤'], [22, 0, '^'], [32, 0, '¤'], [42, 0, '^^']]],
  ['u_water', 'Blocks', 'Water', 'In water, hold to swim up and let go to sink', 70, [[12, 0, 'æ'.repeat(30), 6], [18, 0, '^^^^^^'], [30, 5, 'vvv'], [34, 0, '^^^^^^']]],
  // ---- hazards
  ['u_saw', 'Hazards', 'Saws', 'Saws are round: give them room', 60, [[14, 0, 'x'], [24, 2, 'x'], [34, 0, 'x'], [40, 2, 'x']]],
  ['u_laser', 'Hazards', 'Lasers', 'Lasers blink: pass when the beam is off', 66, [[14, 0, 'l'], [14, 4, '#'], [17, 0, '^'], [26, 0, 'l'], [26, 4, '#'], [29, 0, '^'], [38, 0, 'l'], [38, 4, '#'], [41, 0, '^']]],
  ['u_patrol', 'Hazards', 'Patrol balls', 'Patrol balls ride up and down: watch their rhythm', 64, [[14, 2, ';'], [26, 2, ';'], [38, 1, ';']]],
  ['u_rot', 'Hazards', 'Rotating lasers', 'A rotating laser sweeps around its hub', 66, [[12, 0, '^'], [18, 3, '_'], [24, 0, '^'], [36, 4, '_'], [42, 0, '^']]],
  ['u_mirror', 'Hazards', 'Laser mirrors', 'A mirror turns a laser beam sideways', 70, [[12, 0, 'l'], [12, 1, 'µ'], [22, 0, '#', 2], [30, 0, 'l'], [30, 3, 'µ'], [42, 3, '#']]],
  ['u_chase', 'Hazards', 'The chaser', 'The red wall chases you: do not slow down', 70, [[6, 0, '{'], [16, 0, '^'], [26, 0, '^^'], [36, 0, '^'], [46, 0, '}']]],
  // ---- items
  ['u_key', 'Items', 'Keys and doors', 'Take the key to open its door', 66, [[14, 0, 'k'], [24, 0, '[', 9], [34, 2, 'n'], [44, 0, ']', 9]]],
  ['u_tkey', 'Items', 'Timed keys', 'A timed key opens door 1 for 8 seconds only', 66, [[14, 0, '`'], [30, 0, '[', 9], [36, 0, '^']]],
  ['u_shield', 'Items', 'Shields', 'A shield takes one hit for you', 60, [[12, 0, '@'], [22, 0, '^^^^']]],
  ['u_cannon', 'Items', 'Cannons', 'A cannon fires you in a fixed arc', 70, [[14, 0, 'u'], [16, 0, '^^^^^^^^'], [34, 0, 'u'], [36, 0, '^^^^^^^^']]],
  ['u_portal', 'Items', 'Portals', 'A portal sends you to its exit ahead; press as you enter for the other exit (&)', 76, [[14, 0, 'O'], [16, 0, '^^^^^^^^'], [24, 0, 'Q'], [36, 0, 'O'], [38, 0, '#', 9], [46, 0, 'Q'], [50, 6, '&'], [48, 0, '^^']]],
  ['u_time', 'Items', 'Time crystals', 'A time crystal slows the world for two seconds', 66, [[12, 0, 'T'], [18, 0, 'l'], [18, 4, '#'], [20, 0, 'l'], [20, 4, '#'], [24, 0, '^^']]],
  ['u_orb', 'Items', 'Speed orbs', 'A speed orb makes you faster for a moment', 66, [[12, 0, ','], [20, 0, '^'], [30, 0, '^^'], [38, 0, ',']]],
  ['u_ramp', 'Items', 'Speed ramps', 'The longer you stay in a speed ramp, the faster you go', 70, [[12, 0, '|'.repeat(16)], [20, 0, '^'], [32, 0, '^^']]],
  ['u_phantom', 'Items', 'Phantom coins', 'A phantom coin only counts if you have not crashed yet', 60, [[14, 2, '\\'], [24, 0, '^'], [34, 2, '\\']]],
  ['u_pulse', 'Items', 'Pulse coins', 'A pulse coin only counts while it glows', 60, [[14, 2, 'ç'], [14, 0, '^'], [16, 2, 'ç'], [30, 2, 'ç'], [30, 0, '^'], [31, 2, 'ç']]],
  ['u_orbit', 'Items', 'Orbit nodes', 'Jump, press near the node and hold to circle it; let go to fly off', 70, [[12, 3, 'œ'], [16, 3, '######'], [16, 0, '^^^^^^^^^']]],
  // ---- gates and world
  ['u_speed', 'Gates', 'Speed gates', 'Speed gates change how fast you run', 70, [[10, 0, '3'], [18, 0, '^'], [26, 0, '4'], [34, 0, '^^'], [42, 0, '1'], [48, 0, '^'], [54, 0, '2']]],
  ['u_grav', 'Gates', 'Gravity gates', 'Gravity gates flip you onto the ceiling and back', 66, [[10, 0, 'G'], [18, 8, 'v'], [28, 8, 'vv'], [36, 0, 'g'], [44, 0, '^']]],
  ['u_gstr', 'Gates', 'Low and heavy gravity', 'Low gravity floats, heavy gravity drops fast', 70, [[10, 0, 'L'], [16, 0, '^^^'], [28, 0, 'X'], [34, 0, '^'], [42, 0, 'I'], [48, 0, '^^']]],
  ['u_mini', 'Gates', 'Mini', 'Mini makes you small: fit through tight gaps', 66, [[10, 0, 'm'], [16, 1, '########'], [30, 0, 'M'], [36, 0, '^']]],
  ['u_dual', 'Gates', 'Dual', 'Dual gives you a twin with the opposite gravity', 66, [[10, 0, 'D'], [18, 0, '^'], [26, 8, 'v'], [34, 0, 'd']]],
  ['u_mirrorg', 'Gates', 'Mirror', 'Mirror flips the screen: the controls stay the same', 60, [[10, 0, 'R'], [18, 0, '^'], [28, 0, '^^'], [36, 0, 'r']]],
  ['u_zoom', 'Gates', 'Zoom', 'Zoom gates show more of the level', 60, [[10, 0, 'z'], [18, 0, '^'], [28, 0, '^'], [36, 0, 'Z']]],
  ['u_wind', 'Gates', 'Wind', 'Wind pushes you up or down', 66, [[10, 0, 'U'], [16, 0, '^^^'], [26, 0, 'V'], [32, 0, '^'], [40, 0, 'w']]],
  ['u_dark', 'Gates', 'Darkness', 'In the dark you only see near you: trust the rhythm', 60, [[10, 0, '('], [18, 0, '^'], [28, 0, '^^'], [36, 0, ')']]],
  ['u_shadow', 'Gates', 'Shadow', 'Your shadow copies you upside down: keep both safe', 66, [[8, 0, 'ŝ'], [16, 8, '#'], [26, 0, '^'], [34, 8, '#'], [44, 0, 'd']]],
  ['u_elastic', 'Gates', 'Elastic link', 'Two linked ships pull each other: too far apart and it snaps', 76, [[6, 0, 'S'], [8, 0, 'D'], [9, 0, 'ł'], [20, 4, '#'], [32, 3, '##'], [44, 0, 'd'], [46, 0, 'C']]],
  ['u_boss', 'Gates', 'Boss phases', 'A boss has phases: each phase gate changes the fight', 76, [[6, 0, 'ß'], [14, 0, '^'], [22, 0, 'ß'], [24, 0, 'S'], [30, 0, '#', 2], [36, 6, '#', 3], [44, 0, 'C'], [46, 0, 'ß'], [52, 0, '^^'], [60, 0, 'ß']]],
  // ---- modes
  ['u_ship', 'Modes', 'Ship', 'Ship: hold to fly up, release to drop', 70, [[6, 0, 'S'], [16, 0, '##', 3], [26, 6, '##', 3], [36, 0, '##', 4], [50, 0, 'C']]],
  ['u_ball', 'Modes', 'Ball', 'Ball: press to switch gravity', 66, [[6, 0, 'B'], [14, 0, '^^^^'], [26, 8, 'vvvv'], [38, 0, '^^^'], [50, 0, 'C'], [50, 1, 'g']]],
  ['u_wave', 'Modes', 'Wave', 'Wave: hold to go up, release to go down; never touch a block', 70, [[6, 0, 'W'], [14, 0, '^^^^^^'], [26, 8, 'vvvvvv'], [38, 0, '##', 3], [52, 0, 'C']]],
  ['u_hopper', 'Modes', 'Hopper', 'Hopper: hold longer to jump higher', 70, [[6, 0, 'H'], [14, 0, '#'], [24, 0, '#', 3], [36, 0, '#', 2], [50, 0, 'C']]],
  ['u_blinkm', 'Modes', 'Blink', 'Blink: press to jump straight to the other side', 66, [[6, 0, 'K'], [14, 0, '^^^'], [24, 8, 'vvv'], [34, 0, '^^^'], [46, 0, 'C'], [46, 1, 'g']]],
  ['u_flutter', 'Modes', 'Flutter', 'Flutter: every press is a small hop, even in the air', 70, [[6, 0, 'F'], [14, 0, '^^^^^^'], [30, 0, '^^^^^^'], [48, 0, 'C']]],
  ['u_glider', 'Modes', 'Glider', 'Glider: hold to sink slowly, press for a little lift', 70, [[6, 0, 'P'], [8, 0, 'j'], [10, 0, '^^^^^^^^^^^^'], [30, 0, 'C']]],
  ['u_magnet', 'Modes', 'Magnet', 'Magnet: press to stick to the other surface', 66, [[6, 0, 'N'], [14, 0, '^^^^'], [26, 8, 'vvvv'], [38, 0, '^^^'], [50, 0, 'C'], [50, 1, 'g']]],
  ['u_slam', 'Modes', 'Slam', 'Slam: press in the air to dive', 66, [[6, 0, '5'], [14, 0, '#'], [16, 3, 'vvv'], [24, 0, '^'], [34, 0, 'C']]],
  ['u_rope', 'Modes', 'Rope', 'Rope: press in the air to grab a rope, hold to swing', 70, [[6, 0, '7'], [14, 0, '^^^^^^^'], [17, 4, '8'], [32, 0, '^^^^^^^'], [35, 4, '8'], [50, 0, 'C']]],
  ['u_bounce', 'Modes', 'Bounce', 'Bounce: you hop by yourself; press to drop fast', 66, [[6, 0, '<'], [16, 3, 'vvv'], [28, 3, 'vvv'], [40, 0, 'C']]],
  ['u_drift', 'Modes', 'Drift', 'Drift: a ship that keeps its momentum', 70, [[6, 0, '/'], [16, 0, '##', 3], [28, 6, '##', 3], [40, 0, '##', 3], [54, 0, 'C']]],
  ['u_pogo', 'Modes', 'Pogo', 'Pogo: you bounce by yourself; hold in the air to charge a higher bounce', 70, [[6, 0, 'þ'], [14, 0, '^'], [26, 0, '#', 2], [38, 0, '^^'], [50, 0, 'C']]],
  ['u_hook', 'Modes', 'Hook', 'Hook: press in the air to be pulled to the next post', 70, [[6, 0, 'ð'], [14, 0, '^^^^^^^^'], [17, 3, '8'], [34, 0, '^^^^^^^^'], [37, 3, '8'], [52, 0, 'C']]],
];

const TUTOR = TUTOR_DATA.map(([id, group, name, tip, w, items, more], k) => {
  const its = items.concat([[w - 10, 0, 'h'], [w - 4, 0, 'E']]);
  const L = tutLvl(id, name, 1, k % 8, k % 6, k % 6, w, its, [{ i: 2, j: 5, text: tip }].concat(more || []));
  return { id, group, name, tip, L };
});
const TUTOR_GROUPS = [...new Set(TUTOR.map(t => t.group))];

if (typeof module !== 'undefined') module.exports = { TUTOR, TUTOR_GROUPS };
