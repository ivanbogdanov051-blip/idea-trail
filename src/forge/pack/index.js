// The big pack: 5,300 named elements, builds, ways to wreck things, spells, projectiles, attacks, moves and ways to travel. Each line of data becomes one word or phrase the forge knows.
import { ELEMENTS } from '../elements.js';
import { ELEMENT_DATA } from './elements.js';
import { BUILD_DATA } from './builds.js';
import { WRECK_DATA } from './wrecks.js';
import { SPELL_DATA } from './spells.js';
import { MOVE_DATA } from './moves.js';
import { TRAVEL_DATA } from './travels.js';
import { MORE } from './more.js';
const rows = (t) => t.trim().split('\n').map((x) => x.trim()).filter((x) => x && x[0] !== '#').map((x) => x.split(/\s+/)), hex = (c) => parseInt(c.length === 3 ? [...c].map((x) => x + x).join('') : c, 16), none = (x) => (x === '-' || x === undefined ? undefined : x);
export const title = (s) => s.replace(/_/g, ' ').replace(/(^|\s)[a-z]/g, (c) => c.toUpperCase());

/** What each trait does when a hit lands, in words. */
export const TRAITS = { spread: 'jumps on to someone nearby', echo: 'hits again a moment later', burst: 'bursts on impact', leech: 'feeds you health', heavy: 'hits like a truck', swift: 'speeds you up with every hit', shatter: 'smashes the ground around them', ward: 'shields you for a moment', combo: 'grows stronger with every hit in a row', execute: 'hits weak targets much harder', opener: 'hits fresh targets much harder', skyborne: 'hits harder in mid-air', linger: 'leaves a pool behind', quake: 'drives spikes up under them', quicken: 'recharges your abilities', chaos: 'adds a random effect', reel: 'drags them toward you', toss: 'throws them into the air', feather: 'makes you light as a feather', whirl: 'leaves a small tornado' };

/** name colour colour status trait, under a line that names the base */
let base = 'phys';
export const NEW_ELEMENTS = rows(ELEMENT_DATA + MORE.elements).map(([id, a, b, st, tr]) => { if (id === '=') { base = a; return null; } ELEMENTS[id] = { name: title(id), col: hex(a), col2: hex(b), st, adj: title(id), base, tr }; return id; }).filter(Boolean);
/** Any element to one the engine draws, with its own colours and trait. */
export const unfold = (a, el) => { const E = ELEMENTS[el]; return E && E.base ? { ...a, el: E.base, xe: el, st: E.st, tr: E.tr, ...(a.pc === undefined || a.xe ? { pc: E.col, pc2: E.col2 } : {}) } : { ...a, el, st: E ? E.st : null }; };

/** name generator arguments material */
export const NEW_BUILDS = new Map(rows(BUILD_DATA + MORE.builds).map((r) => { const mat = /^@/.test(r.at(-1)) ? r.pop().slice(1) : undefined, [id, gen, ...args] = r; return [id, { gen, args, mat, lift: gen === 'tower' && args[6] === '1' }]; }));
/** name pattern tool fling count size thing element */
export const WRECKS = new Map(rows(WRECK_DATA + MORE.wrecks).map(([id, pat, tool, fling, n, s, arch, el]) => [id, { pat, tool, fling, n: +n, s: +s, arch: none(arch), el: none(el) }]));
/** name path count thing element ending */
export const SPELLS = new Map(rows(SPELL_DATA).map(([id, path, n, arch, el, end]) => [id, { path, n: +n, arch: none(arch) || 'orb', el: none(el), end: none(end) }]));
/** name flight count thing element ending */
export const SHOTS = new Map(rows(MORE.shots).map(([id, path, n, arch, el, end]) => [id, { path, n: +n, arch: none(arch) || 'orb', el: none(el), end: none(end) }]));
/** name strikes thing element ending */
export const COMBOS = new Map(rows(MORE.combos).map(([id, seq, arch, el, end]) => [id, { seq, arch: none(arch), el: none(el), end: none(end) }]));
/** name path pose hit thing element */
export const MOVES = new Map(rows(MOVE_DATA + MORE.moves).map(([id, path, pose, hit, arch, el]) => [id, { path, pose: none(pose), hit: none(hit), arch: none(arch), el: none(el) }]));
/** name trip look tuning element hit */
export const TRAVELS = new Map(rows(TRAVEL_DATA + MORE.travels).map(([id, tid, look, tune, el, hit]) => [id, { tid, look: none(look), tune: none(tune), el: el === 'phys' ? undefined : none(el), hit: none(hit) }]));

/** Everything in the pack, for the browse screen and the tests. */
export const PACK = [
  { name: 'New elements', kind: 'element', list: NEW_ELEMENTS }, { name: 'New builds', kind: 'build', list: [...NEW_BUILDS.keys()] }, { name: 'Destruction', kind: 'wreck', list: [...WRECKS.keys()] }, { name: 'New spells', kind: 'spell', list: [...SPELLS.keys()] }, { name: 'New moves', kind: 'move', list: [...MOVES.keys()] }, { name: 'Projectiles', kind: 'shot', list: [...SHOTS.keys()] }, { name: 'Attacks', kind: 'combo', list: [...COMBOS.keys()] }, { name: 'Travel', kind: 'travel', list: [...TRAVELS.keys()] },
].map((x) => ({ ...x, list: x.list.map((t) => t.replace(/_/g, ' ')) }));
/** Add every name to the forge's dictionary. Names it already knew keep their old meaning. */
export function teach(LEX) {
  const clash = [], put = (w, e) => { if (LEX.has(w)) clash.push(w); else LEX.set(w, { ...e, w }); };
  for (const id of NEW_ELEMENTS) put(id, { c: 'el', el: id });
  for (const [id, b] of NEW_BUILDS) put(id, { c: 'act', act: 'build', form: id, ...(b.mat ? { mat: b.mat } : {}) });
  for (const [id, b] of WRECKS) put(id, { c: 'act', act: 'wreck', pid: id, arch: b.arch, el: b.el, pn: b.n });
  for (const [id, b] of SPELLS) put(id, { c: 'act', act: 'rite', pid: id, arch: b.arch, el: b.el, pn: b.n });
  for (const [id, b] of SHOTS) put(id, { c: 'act', act: 'shot', pid: id, arch: b.arch, el: b.el, pn: b.n });
  for (const [id, b] of COMBOS) put(id, { c: 'act', act: 'combo', pid: id, arch: b.arch, el: b.el, pn: 1 });
  for (const [id, b] of MOVES) put(id, { c: 'mov', m: 'path', pid: id, el: b.el });
  for (const [id, b] of TRAVELS) put(id, { c: 'mov', m: 'trip', tid: b.tid, look: b.look, tune: b.tune, pid: id, el: b.el });
  return clash;
}
