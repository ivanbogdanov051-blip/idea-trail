// Attack Forge: turns a free-text idea into a playable ability spec (plain JSON, safe to send over the network).
import { ITEMS } from './words-items.js';
import { ACTIONS, STOP } from './words-actions.js';
import { ALL_IDEAS } from './ideas.js';
import { ELEMENTS } from './elements.js';
import { COLOURS, ALSO_COLOUR, BUILD_WORDS, builds, clauses, owned, wording } from './extras.js';
import { BUILD_INFO } from './builds-info.js';
import { PACK, teach, title, NEW_BUILDS, WRECKS, SPELLS, SHOTS, COMBOS, MOVES, TRAVELS, TRAITS } from './pack/index.js';
import { HITS, trackTime } from '../sim/pack-acts.js';
import { FLY, HAND, comboTime } from '../sim/shots.js';
import { steadySay, lasting, TRIPS, tripTime } from '../sim/travel.js';
import { TRAVEL_WORDS } from './travel-words.js';
import { FEAT_WORDS, FEATS, PERKS, feats, feated, perks } from './feat-words.js';
export { ELEMENTS };

// Characters people name when they mean a power.
const HEROES = [['mov', { m: 'fly' }, 'superman supergirl superhero ironman iron_man peter_pan astronaut'], ['mov', { m: 'dash' }, 'the_flash speedster sonic roadrunner'], ['wpn', { arch: 'hammer', a: 'smash', el: 'lightning' }, 'thor mjolnir'], ['act', { act: 'giant' }, 'hulk godzilla'], ['act', { act: 'spray', el: 'ice' }, 'elsa frozone ice_king'], ['act', { act: 'spray', el: 'fire' }, 'charizard'], ['act', { act: 'chain', el: 'lightning' }, 'pikachu zeus'], ['wpn', { arch: 'claws', a: 'claw' }, 'wolverine'], ['wpn', { arch: 'saber', a: 'slash' }, 'jedi sith darth_vader'], ['wpn', { arch: 'trident', a: 'thrust', el: 'water' }, 'poseidon aquaman'], ['act', { act: 'invis' }, 'ninja_vanish batman'], ['cre', { arch: 'snowman' }, 'frosty olaf']];
export const LEX = new Map();
const PRE = BUILD_WORDS.map(([form, w]) => ['act', { act: 'build', form }, w]);
for (const [c, p, words] of [...HEROES, ...FEAT_WORDS, ...TRAVEL_WORDS, ...PRE, ...COLOURS, ...ITEMS, ...ACTIONS]) {
  for (const raw of words.trim().split(/\s+/)) {
    const [k, s] = raw.toLowerCase().split('*');
    if (LEX.has(k)) { const o = LEX.get(k); if (o.act === 'build' && !o.alt && ['obj', 'veh', 'cre'].includes(c)) o.alt = { c, ...p, w: k }; continue; }
    const e = c === 'col' ? { c, hex: p.c, w: k } : c === 'cdr' ? { c, cdr: p.c, w: k } : c === 'whn' ? { c, wh: p.w, w: k } : { c, ...p, w: k };
    if (s) e.scale = (p.scale || 1) * +s;
    LEX.set(k, e);
  }
}
export let WORD_COUNT = LEX.size;
for (const [k, e] of LEX) if (e.c === 'el' && k.includes('_')) { const q = LEX.get(k.split('_')[0]); if (q && q.c === 'col') e.hex = q.hex; } // "blue_fire" is fire that looks blue
// A phrase inherits what its own words say: "ice_bomb" is icy, "giant_hammer" is big, "homing_missile" seeks.
const LITERAL = new Set('fire_truck fire_engine fire_hydrant fire_extinguisher fire_axe water_gun water_cannon ice_cream ice_cream_truck ice_cream_cone lead_pipe steel_pipe iron_fist iron_skin sound_wave light_bulb wood_axe hot_dog hot_rod hot_sauce hot_tub blood_red snow_white electric_blue light_blue dark_blue neon_green neon_pink ice_pick shadow_clone shadow_clones spring_glove cold_wave heat_wave storm_power'.split(' '));
for (const [k, e] of LEX) {
  if (!k.includes('_') || LITERAL.has(k) || e.act === 'build' || !['wpn', 'obj', 'veh', 'cre', 'act', 'atk', 'mov'].includes(e.c)) continue;
  for (const part of k.split('_')) {
    const q = LEX.get(part); if (!q) continue;
    if (q.c === 'el' && !['magic', 'spell', 'light', 'sound', 'energy', 'metal', 'steel', 'iron', 'wood', 'wooden', 'silver', 'bass', 'space', 'ground', 'time', 'power', 'christmas', 'plant'].includes(part)) e.el = q.el;
    if (q.c === 'siz' && !e.scale && e.c !== 'mov') e.sizeHint = q.s;
    if (q.c === 'mod' && q.homing) e.homing = 1;
    if (e.c === 'atk' && q.c === 'wpn' && !e.arch) e.arch = q.arch;
    if (e.act === 'strike' && q.c === 'obj' && !e.arch) { e.arch = q.arch; e.el ||= q.el; }
  }
  if (e.act === 'strike' && !e.arch) { if (k.startsWith('star')) { e.arch = 'star'; e.el = 'light'; } if (/lightning|thunder/.test(k)) e.el = 'lightning'; }
}
Object.assign(LEX.get('starfall'), { arch: 'star', el: 'light' }); Object.assign(LEX.get('hailstorm'), { arch: 'icicle', el: 'ice' }); LEX.get('thunderstorm').el = 'lightning';
for (const k of ['stop_time', 'time_stop', 'timestop', 'freeze_time', 'slow_time', 'bullet_time']) LEX.get(k).el = 'time';
LEX.get('curling_stone').el = 'ice';

/** Names in the big pack that the forge already used for something else (there should be none). */
export let CLASH = [];
const ST_EL = { burn: 'fire', freeze: 'ice', stun: 'lightning', poison: 'poison', drain: 'blood', root: 'nature', blind: 'light', bleed: 'blood', confuse: 'arcane', shrink: 'arcane', slow: 'ice', slip: 'water', weaken: 'shadow' };
export const ST_LABEL = { burn: 'burns', freeze: 'freezes', stun: 'stuns', slow: 'slows', poison: 'poisons', bleed: 'causes bleeding', knock: 'knocks back', launch: 'launches upward', root: 'holds in place', blind: 'blinds', drain: 'steals health', confuse: 'scrambles controls', weaken: 'weakens', shrink: 'shrinks', slip: 'makes slippery', pull: 'pulls in' };
export const CAT_LABEL = { wpn: 'weapon', obj: 'object', veh: 'vehicle', cre: 'creature', mov: 'movement', atk: 'attack', act: 'power', el: 'element', st: 'effect', mod: 'modifier', trg: 'trigger', whn: 'timing', tgt: 'aim', siz: 'size', spd: 'speed', rng: 'range', bst: 'boost', cdr: 'cooldown', num: 'amount', col: 'colour', key: 'button', tim: 'time' };

const MAT = { tree: 'nature', leaf: 'nature', log: 'nature', flower: 'nature', cactus: 'nature', crystal: 'crystal', rock: 'earth', icicle: 'ice', bone: null, spike: null, gear: null, star: 'light', candy: 'candy' }; // things that mostly say what something is made of
const WEAK_EL = new Set(['spell', 'spells', 'magic', 'magical', 'power', 'energy', 'light', 'dark', 'bass', 'time', 'sound', 'enchanted', 'space', 'ground', 'glowing', 'shining', 'bright', 'steel', 'iron', 'metal', 'wood', 'wooden']);
const GENERIC_ATK = new Set(['hit', 'attack', 'strike', 'melee', 'fight', 'combo', 'combo_attack', 'swing', 'beat', 'assault', 'flurry', 'cleaving', 'whack', 'smack', 'swat']);
const RIDE = new Set(['drive', 'drives', 'driving', 'drove', 'ride', 'rides', 'riding', 'rode', 'mount', 'mounts', 'mounted', 'pilot', 'piloting', 'steer', 'steering', 'cruise', 'cruising', 'ridable']);
const MORPH = new Set(['transform', 'transformation', 'turn_into', 'become', 'morph', 'shapeshift', 'shape_shift', 'metamorphosis']);
const NEG = new Set(['no', 'without', 'dont', "don't", 'not', 'never', 'wont', 'doesnt']);
const AFFIX = new Set(['hold', 'holding', 'held']);

function stems(w) {
  const o = [];
  const add = (x) => { if (x.length > 2) o.push(x); };
  if (w.endsWith('ves')) { add(w.slice(0, -3) + 'fe'); add(w.slice(0, -3) + 'f'); }
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('s')) add(w.slice(0, -1));
  if (w.endsWith('es')) add(w.slice(0, -2));
  for (const suf of ['ing', 'ed', 'er', 'ers', 'y', 'ly', 'ish', 'like', 'ness']) {
    if (!w.endsWith(suf)) continue;
    const b = w.slice(0, -suf.length);
    add(b); add(b + 'e'); add(b + 'y');
    if (b.length > 3 && b.at(-1) === b.at(-2)) add(b.slice(0, -1));
  }
  return o;
}
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); if (v < lo) lo = v;
    }
    if (lo > max) return 9;
    p2 = p; p = c;
  }
  return p[b.length];
}
const BUCKET = new Map();
for (const k of LEX.keys()) if (k.length > 3 && !k.includes('_')) { const b = k[0]; if (!BUCKET.has(b)) BUCKET.set(b, []); BUCKET.get(b).push(k); }
CLASH = teach(LEX); WORD_COUNT = LEX.size;
const STOPL = [...STOP].filter((s) => s.length > 3);
const memo = new Map();
function lookupWord(w) {
  if (memo.has(w)) return memo.get(w);
  let r = null;
  if (LEX.has(w)) r = LEX.get(w);
  if (!r) for (const s of stems(w)) if (LEX.has(s) && !STOP.has(s)) { r = LEX.get(s); break; }
  if (!r && w.length >= 7) { // compound such as "firesword"
    for (let i = w.length - 3; i >= 3; i--) {
      const a = w.slice(0, i), b = w.slice(i);
      if (LEX.has(a) && LEX.has(b) && !STOP.has(a) && !STOP.has(b)) { r = [LEX.get(a), LEX.get(b)]; break; }
    }
  }
  if (!r && w.length >= 4) {
    const max = w.length >= 7 ? 2 : 1; let best = 9, bk = null;
    for (const k of BUCKET.get(w[0]) || []) { const d = dist(w, k, max); if (d < best) { best = d; bk = k; if (d === 1) break; } }
    let sd = 9; for (const s of STOPL) if (s[0] === w[0]) sd = Math.min(sd, dist(w, s, max));
    if (bk && best <= max && best < sd) r = LEX.get(bk);
  }
  if (memo.size > 4000) memo.clear();
  memo.set(w, r); return r;
}

const KEYS = { space: 'Space', spacebar: 'Space', shift: 'ShiftLeft', ctrl: 'ControlLeft', control: 'ControlLeft', alt: 'AltLeft', tab: 'Tab', enter: 'Enter' };
// Keys the base controls already use can't be rebound to an ability.
const RESERVED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyX', 'KeyZ', 'KeyP', 'Space', 'ShiftLeft', 'Tab', 'Enter']);

const split = (text) => String(text).toLowerCase().slice(0, 240).replace(/[’`]/g, "'").replace(/([,.;!?:&+/()])/g, ' , ').replace(/[^a-z0-9ñ' ,-]/g, ' ').split(/\s+/).filter(Boolean);
export function tokenize(text) {
  const words = split(text);
  const out = []; let clause = 0, neg = false, at = 0;
  const push = (e, w, x) => { if (neg) { neg = false; out.push({ c: 'neg', w, clause }); return; } out.push({ ...e, typed: w, clause, i: out.length, at, to: at + w.split(' ').length - 1, before: words[at - 1], next: words[at + w.split(' ').length], ...x }); };
  for (let i = 0; i < words.length; i++) {
    const w = words[i]; at = i;
    if (w === ',') { clause++; continue; }
    if (w === 'and' || w === 'also') { clause += 0.5; if (!(words[i + 1] === 'then')) continue; }
    // time and key patterns
    const num = /^x?(\d+)x?$/.exec(w), secs = /^(\d+)(s|sec|secs|seconds?)$/.exec(w);
    const isSec = (z) => /^(s|secs?|seconds?)$/.test(z || '');
    if (w === 'every' || w === 'each') {
      const n = /^\d+$/.test(words[i + 1]) ? +words[i + 1] : ({ one: 1, two: 2, three: 3, four: 4, five: 5, few: 3, ten: 10 })[words[i + 1]];
      if (isSec(words[i + 1])) { out.push({ c: 'tim', every: 1, typed: w + ' second', clause }); i++; continue; }
      if (n && isSec(words[i + 2])) { out.push({ c: 'tim', every: Math.max(0.6, n), typed: `every ${n} seconds`, clause }); i += 2; continue; }
    }
    if (secs || (num && isSec(words[i + 1]))) { const n = +(secs || num)[1]; out.push({ c: 'tim', dur: n, typed: `${n} seconds`, clause }); if (!secs) i++; continue; }
    if (num) { push({ c: 'num', n: Math.max(1, Math.min(25, +num[1])) }, w); continue; }
    if ((w === 'press' || w === 'pressing' || w === 'hold' || w === 'holding' || w === 'click' || w === 'tap' || w === 'hit')) {
      let j = i + 1; while (['the', 'my', 'key', 'button', 'on'].includes(words[j])) j++;
      const k = words[j];
      if (k && (/^[a-z]$/.test(k) && k !== 'a' && k !== 'i' || (KEYS[k] && k !== 'control') || (/^[a-z]$/.test(k) && ['key', 'button'].includes(words[j + 1])))) {
        const code = KEYS[k] || 'Key' + k.toUpperCase();
        out.push({ c: 'key', key: RESERVED.has(code) ? null : code, typed: `${w} ${k.toUpperCase()}`, clause });
        if (w.startsWith('hold')) out.push({ c: 'mod', charge: 1, typed: w, clause, w: 'hold' });
        i = j; if (['key', 'button'].includes(words[i + 1])) i++; continue;
      }
    }
    // longest phrase first
    let hit = null, len = 0;
    for (let n = Math.min(5, words.length - i); n >= 1 && !hit; n--) {
      const seg = words.slice(i, i + n); if (seg.includes(',')) continue;
      if (n === 1) break;
      const key = seg.join('_');
      if (LEX.has(key)) { hit = LEX.get(key); len = n; break; }
      const last = seg.at(-1);
      for (const s of LEX.has(last) ? stems(last).filter((z) => last === z + 's' || last === z + 'es') : stems(last)) { const k2 = [...seg.slice(0, -1), s].join('_'); if (LEX.has(k2)) { hit = LEX.get(k2); len = n; break; } }
      if (!hit && n === 2) for (const s of stems(seg[0])) { const k3 = s + '_' + seg[1]; if (LEX.has(k3)) { hit = LEX.get(k3); len = 2; break; } }
      if (!hit && n > 2) for (const s of stems(seg[0])) { const k4 = [s, ...seg.slice(1)].join('_'); if (LEX.has(k4)) { hit = LEX.get(k4); len = n; break; } }
    }
    if (hit) { push(hit, words.slice(i, i + len).join(' ')); if (hit.c === 'whn') clause++; i += len - 1; continue; }
    if (NEG.has(w)) { neg = true; continue; }
    if (RIDE.has(w)) { push({ c: 'ride', w }, w); continue; }
    if (w === 'leaves' && (/^(that|which|it|who|and)$/.test(words[i - 1] || '') && words[i + 1] && !LEX.get(words[i + 1])?.act || /^(a|an|the|behind|my|its)$/.test(words[i + 1] || ''))) continue; // the verb, not foliage
    if (STOP.has(w)) continue;
    if (AFFIX.has(w) && /^(a|an|the|my|two|\d+)$/.test(words[i + 1] || '') && !/button|key|attack/.test(words.slice(i + 1, i + 4).join(' '))) continue;
    let r = lookupWord(w); if (w === 'bat' && /summon|cloud|swarm|vampire|cave|turn into|become|ride|wings|fruit/.test(text.toLowerCase()) && !/baseball|cricket/.test(text)) r = LEX.get('bats');
    if (!r && w.includes('-')) { const parts = w.split('-').map(lookupWord).filter(Boolean).flat(); if (parts.length) r = parts; }
    if (!r) { out.push({ c: 'unk', typed: w, clause }); continue; }
    if (Array.isArray(r)) r.forEach((e) => push(e, w)); else push(r, w);
    if ((r.c || '') === 'whn') clause++;
  }
  return out;
}

const FIGHTER = { tank: 1, heli: 1, plane: 1, ufo: 1, car: 1, motorbike: 1 }; // vehicles that can be called in to fight on their own
const DMG = { melee: 21, proj: 19, beam: 30, spray: 26, chain: 18, nova: 21, strike: 30, spikes: 21, zone: 6, tornado: 20, wave: 22, trap: 28, summon: 7, orbit: 9, build: 9, wreck: 25, rite: 26, shot: 21, combo: 25, ride: 14, aura: 6, trail: 7, push: 8, pull: 8, grapple: 8 };
const COST = { melee: 0.6, proj: 1.1, beam: 3.4, spray: 2.8, chain: 1.8, nova: 2.4, strike: 3.6, spikes: 2.6, zone: 3.2, tornado: 3.2, wave: 2.4, wall: 2.6, build: 3.4, wreck: 3.1, rite: 2.7, shot: 1.5, combo: 0.9, trap: 2, summon: 5, clone: 4.5, shield: 5, heal: 6, grapple: 1.4, pull: 2, push: 1.8, orbit: 4, trail: 1, aura: 3.4, giant: 7, invis: 6, power: 6, ride: 5, dance: 2 };
const MCOST = { dash: 1.3, leap: 1.4, blink: 2.2, fly: 3.9, roll: 1, spin: 1.2, slam: 1.8, speed: 4, slide: 1.2, path: 1.3, trip: 3 };
const BUILD_LIFT = new Set(['tower', 'pillar', 'platform', 'pyramid', 'slide', ...[...NEW_BUILDS].filter(([, b]) => b.lift).map(([k]) => k)]), BUILD_LIFE = { cage: 3.4, dome: 11, house: 14, castle: 15, ladder: 18, trampoline: 18, bridge: 16, tower: 15, path: 7 }, BCOST = { ladder: 0.5, trampoline: 0.6, boost: 0.7, bridge: 0.8, ramp: 0.7, stairs: 0.8, steps: 0.8, platform: 0.8, pillar: 0.9, spiral: 0.9, castle: 1.4, maze: 1.3, cage: 1.3 };
/** The strongest attacks never come back quickly, whatever sets them off. */
const isUlt = (s) => { const a = s.acts.find((x) => x.k === 'feat' && FEATS[x.form].cd); return a ? FEATS[a.form].cd * 0.7 : 0; };
export const AREA_KINDS = new Set(['spikes', 'nova', 'zone', 'wave', 'wall', 'strike', 'tornado', 'wreck']);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ───── ground spikes: things that come up out of the floor ─────
const UP_ALWAYS = /(spikes?|stalagmites?|spires?|stakes?|pillars?|columns?|thorns?)$/, UP_MAYBE = /(swords?|blades?|bones?|crystals?|spears?|lances?|tusks?|knives|daggers?|tridents?|hands?|cactus|cacti|trees?|icicles?|needles?|swordfish|katanas?|shards?|rocks?|roots?|tentacles?|rebar|anvils?|candy canes?)$/;
const FROM_UP = /\b(from|out of|through|up) (the |under |their |your |my )*(ground|floor|earth|below|underground|beneath|under|underneath|snow|feet|dirt)\b|\b(erupt|sprout)/, UP_HINT = /\b(ground|floor|below|under\w*|beneath|eruptions?|erupt\w*|bursts?|rise|rises|rising|raise|lines?|rows?|rings?|circle|cage|prison|jail|field|forest|garden|waves?|cross|spiral\w*|zig ?zag\w*|fan|path|around|stalagmites?)\b/;
const FORMS = [['cage', /\b(cage|prison|jail|trap (them|enem\w*|people|him|her))\b/], ['ring', /\b(rings?|circles?|around (me|you|myself)|circular|all sides|bursts?|star shape)\b/], ['zigzag', /\bzig ?-?zag\w*|snaking|winding/], ['spiral', /\b(spiral\w*|swirl\w*)\b/], ['cross', /\b(cross|four (lines|directions|ways)|every direction|all directions|plus shape)\b/], ['fan', /\b(fan|cone|wide|three lines|spread\w*|claw)\b/], ['under', /\b(under|beneath|underneath|below) (them|him|her|their|the enem\w*|enem\w*|my enem\w*|people|everyone|someone|players?|the target|foes?)\b|\bimpal\w*/], ['field', /\b(field|forest|garden|bed|everywhere|random|area|minefield|patch)\b/]];
const FORM_WORD = /^(erupt\w*|bursts?|bursting|burst out|burst up|explode out|rise|rises|rising|raise|waves?|field|forest|garden|bed|circles?|rings?|cages?|cage of|prison|jail|spiral\w*|swirl\w*|fan|cone|everywhere|storm|nova|explosion|explode|below|impal\w*|shoot|shooting|launch|summon|spawn|stab|up|jump|line of|area|patch|around|trap|traps?|minefield)$/;
function groundSpikes(T, text) {
  const busy = T.some((t) => ['throw', 'strike', 'orbit', 'wall', 'shield'].includes(t.act) && !/^(raise|storm|erupt\w*)$/.test(t.w)), low = text.toLowerCase();
  const parts = low.split(/,|;|\bthen\b|\band\b|\+/);
  T.forEach((t, i) => { const n = T.slice(i + 1).find((q) => q.c !== 'num' && q.c !== 'el' && q.c !== 'col' && q.c !== 'mod'); if (n && (n.pid || NEW_BUILDS.has(n.form)) && /^(casts?|casting|launch(es|ing)?|use|uses|using|perform(s|ing)?|do|does|doing|unleash(es)?|fires?|shoots?|sends?|summons?|builds?|make|makes|create|creates|raise|raises|spawns?|start|starts|drops?|throws?)$/.test(t.typed)) t.c = 'mod'; });
  for (const t of T) if (t.c === 'num' && /^(directions?|lines?|ways|sides)$/.test(t.next || '') && UP_ALWAYS.test(low.split(t.typed)[0].trim().split(' ').slice(0, -1).join(' '))) t.c = 'mod';
  for (const t of T) if (t.c === 'obj' && ['rock', 'crystal', 'icicle', 'leaf', 'star'].includes(t.arch) && T.some((q) => q.at === t.to + 1 && q.c === 'atk' && ['punch', 'kick', 'uppercut'].includes(q.a))) Object.assign(t, { c: 'el', el: MAT[t.arch], arch: undefined }); // "rock kick" is a kick made of stone
  for (const t of T) {
    const seg = parts.find((q) => q.includes(t.typed)) || low, noun = ['obj', 'wpn'].includes(t.c) || t.c === 'unk' || t.c === 'el' && /^(crystals?|roots?|thorns?)$/.test(t.typed);
    const of = T.find((q) => q.to === t.at - 1 && q.c === 'obj' && q.arch in MAT && MAT[q.arch]); // "crystal spikes"
    let on = t.act === 'spikes';
    if (!on && noun && UP_ALWAYS.test(t.typed)) on = FROM_UP.test(low) || !busy && (of || UP_HINT.test(low) && !/\b(shield|armou?r|ball|club|bat|gloves?|boots?|shoes?|tyres?|tires?|car|wall)\b/.test(seg) || T.every((q) => q === t || q === of || !['act', 'atk', 'wpn', 'obj', 'veh', 'cre'].includes(q.c)));
    if (!on && noun && UP_MAYBE.test(t.typed)) on = FROM_UP.test(seg);
    if (!on) continue;
    if (T.some((q) => q.up && q !== t && q.clause === t.clause)) { t.c = 'mod'; continue; }
    const arch = t.arch && !['spike', 'icicle', 'rock', 'log', 'crystal'].includes(t.arch) ? t.arch : undefined, el = t.act ? t.el : t.el || (t.arch === 'log' ? undefined : t.arch in MAT ? MAT[t.arch] || undefined : undefined) || (/thorn|root/.test(t.typed) ? 'nature' : undefined);
    if (of) { of.c = 'el'; of.el = MAT[of.arch]; }
    for (const k of ['a', 'm', 'shot', 'n', 'pattern', 'scale', 'boom']) delete t[k];
    Object.assign(t, { c: 'act', act: 'spikes', arch, el: of ? undefined : el, up: 1, form: (FORMS.find(([, r]) => r.test(seg)) || [/geyser/.test(t.typed) ? 'under' : 'line'])[0] });
    for (const q of T) if (q !== t && Math.abs((q.clause ?? 0) - t.clause) < 0.4 && !q.up && FORM_WORD.test(q.typed) || q !== t && q.t === undefined && q.c === 'mov' && q.m === 'fly' && /^(rise|rises|rising|up)$/.test(q.typed)) { q.c = 'mod'; for (const k of ['pattern', 'el', 'st']) delete q[k]; }
  }
}
// ───── mixed elements ─────
const LINK = new Set([',', 'and', 'plus', 'then', 'or', 'mixed', 'with', 'to', 'into']), MUSH = new Set(['time', 'times', 'magic', 'magical', 'spell', 'spells', 'power', 'energy', 'space', 'ground', 'glowing', 'shining', 'bright', 'enchanted', 'wood', 'wooden']);
export const FUSE = { 'fire+ice': 'Frostfire', 'fire+water': 'Steam', 'fire+wind': 'Firestorm', 'fire+lightning': 'Stormfire', 'earth+fire': 'Magma', 'ice+lightning': 'Thunderfrost', 'ice+wind': 'Blizzard', 'lightning+water': 'Tempest', 'light+shadow': 'Twilight', 'earth+water': 'Mudslide', 'nature+poison': 'Venomwood', 'fire+poison': 'Toxic Flame', 'ice+water': 'Deep Freeze', 'earth+ice': 'Permafrost', 'lightning+wind': 'Thunderstorm', 'fire+shadow': 'Hellfire', 'ice+shadow': 'Black Ice', 'earth+lightning': 'Lodestone', 'ice+lava': 'Obsidian', 'lava+water': 'Obsidian', 'fire+nature': 'Wildfire', 'earth+wind': 'Sandstorm', 'poison+water': 'Venom Tide', 'crystal+light': 'Prism', 'gravity+lightning': 'Pulsar', 'metal+lightning': 'Railgun', 'lightning+plasma': 'Ion Storm' };
const MULTI = new Set(['wreck', 'rite', 'shot', 'combo', 'melee', 'nova', 'wave', 'push', 'chain', 'tornado', 'spray', 'beam', 'zone', 'orbit', 'aura', 'trail', 'strike', 'spikes', 'proj']);

const isTool = (w) => { const e = lookupWord(w); return !!e && !Array.isArray(e) && (e.c === 'wpn' || e.c === 'obj' && ['arrow', 'orb', 'missile', 'bullet', 'boomerang', 'shuriken'].includes(e.arch)); };
/** What a bare element does when a hit sets it off. */
const SPARK = { lightning: ['strike', { n: 2 }], light: ['strike', { n: 2 }], plasma: ['strike', { n: 2 }], ice: ['spikes', { form: 'under', n: 7 }], earth: ['spikes', { form: 'under', n: 7 }], crystal: ['spikes', { form: 'under', n: 7 }], metal: ['spikes', { form: 'under', n: 7 }], nature: ['spikes', { form: 'under', n: 7 }], water: ['spikes', { form: 'under', n: 6 }], lava: ['spikes', { form: 'under', n: 6 }], wind: ['tornado', {}], poison: ['zone', {}], acid: ['zone', {}], smoke: ['zone', {}], gravity: ['zone', { pull: 1 }], time: ['zone', {}] };
function spark(spec, sentence) { // "spawns lightning": turn the plain bolt into something that appears on the spot
  const many = /\b(storm|rain\w*|shower|barrage|\d+|many|lots|several|swarm)\b/.test(sentence);
  for (const a of spec.acts) {
    if (a.k === 'proj' && a.word === 'bolt' && a.arch === 'orb' && !a.els || a.k === 'strike' && !a.arch && !many) { const [k, x] = SPARK[a.el] || ['nova', {}]; for (const q of ['arch', 'pattern', 'boom', 'n']) delete a[q]; Object.assign(a, { k, n: 1 }, x); a.dmg = +((DMG[k] || 20) * 0.75).toFixed(1); }
    if (a.k === 'spikes' && a.form === 'line') a.form = /ring|around|circle/.test(sentence) ? 'ring' : 'under'; if (a.k === 'summon') a.n = Math.min(a.n, 2); if (['strike', 'proj'].includes(a.k)) a.n = Math.min(a.n, 6);
  }
  return spec;
}
const alive = (s) => s.acts.length && !(s.acts.length === 1 && s.acts[0].word === 'bolt' && s.el === 'phys');
/** Read an idea. "When it hits ..." and "when I block ..." are read on their own, then joined to the main move. */
/** "spawns spikes" is only spikes, "grows vines" does not make you grow. */
const tidyHit = (S, said) => { const A = S.acts, real = A.filter((a) => a.k !== 'giant' && !(a.k === 'summon' && a.arch === 'human')); if (real.length && real.length < A.length) { if (!/\b(giant|huge|big|bigger|person|people|human|soldiers?|knights?|warriors?|army|ninjas?|clones?|zombies?|skeletons?)\b/.test(said)) S.acts = real; } const seen = new Set(); S.acts = S.acts.filter((a) => { const k = [a.k, a.k === 'spikes' ? '' : a.arch, a.el, a.form].join(); return !seen.has(k) && seen.add(k); }); return S; };
export function forge(text) {
  const raw = String(text), pk = perks(raw); if (pk) return perked(raw, pk);
  const own = !HAVE && owned(raw); if (own) return having(raw, own);
  text = wording(feats(raw)); const c = clauses(text, isTool), whole = () => tokenize(text), chips = (s) => { Object.defineProperty(s, 'chips', { enumerable: false, configurable: true, value: chipsOf(whole()) }); s.text = raw.slice(0, 240); return s; };
  if (/^\s*(?:(?:the|a|my|super|strong|better|perfect|ultimate|mega|energy|magic|force|shield)\s+)*(?:block|blocking|guard)\s*$/i.test(text)) return chips(build('shield'));
  if (c && c.block) { const s = spark(tidyHit(build(c.block), c.block), c.block); if (s.acts.length || s.moves.length) { s.trigger = 'block'; s.every = 0; for (const a of s.acts) if (['strike', 'proj'].includes(a.k) && a.n > 6) a.n = 6; s.cd = +(isUlt(s) || clamp(0.8 + s.cd * 0.45, 1, 6)).toFixed(1); s.name = 'Counter ' + s.name; s.name = s.name.slice(0, 30).trim(); return chips(s); } }
  if (c && c.hit) {
    const only = tokenize(c.hit).filter((t) => t.c !== 'unk'), H = tidyHit(build(c.hit), c.hit), plain = only.length && only.every((t) => ['st', 'mod', 'tgt', 'bst'].includes(t.c)) && only.some((t) => t.c === 'st' || t.st), drain = /\b(heals?|healing|life ?steal|steals? (life|health))\b/.test(c.hit);
    if (!c.main) { spark(H, c.hit); if (alive(H) || H.moves.length) { if (drain && H.acts.length === 1 && H.acts[0].k !== 'heal') H.acts = build('heal').acts; H.trigger = 'onhit'; H.every = 0; for (const a of H.acts) a.dmg = +((a.dmg || 0) * 0.6).toFixed(1); H.cd = +(isUlt(H) || clamp(H.cd * 0.38, 0.9, 5)).toFixed(1); if (!/^Hit/.test(H.name)) H.name = (H.name + ' Fists').slice(0, 30); return chips(H); } }
    else {
      const M = build(c.main); if (plain || H.acts.length === 1 && H.acts[0].k === 'nova' && H.acts[0].el === 'phys' && M.acts.some((a) => a.k === 'proj')) { const Z = build(c.main + ' that ' + c.hit); if (plain || Z.acts.some((a) => a.k === 'proj')) return chips(Z); }
      spark(H, c.hit); if (M.acts.length && alive(H)) {
        const room = Math.max(1, 5 - M.acts.length); M.acts.length = Math.min(4, M.acts.length); const hits = H.acts.filter((a) => !['ride', 'melee'].includes(a.k)).slice(0, room); if (hits.length) {
          for (const a of hits) { a.when = 'hit'; delete a.step; delete a.wait; delete a.link; delete a.els; a.dmg = +((a.dmg || 0) * (a.k === 'build' ? 0.6 : 0.5)).toFixed(1); a.gap = a.k === 'feat' && FEATS[a.form].cd ? FEATS[a.form].cd * 0.7 : a.k === 'feat' ? 2 : ['summon', 'build', 'zone', 'tornado', 'clone', 'giant', 'shield', 'power', 'invis'].includes(a.k) ? 2 : ['nova', 'spikes', 'wave'].includes(a.k) ? 0.7 : 0.45; M.acts.push(a); }
          M.onhit = 1; M.cd = +clamp(M.cd + 0.4 + H.cd * 0.12, 0.9, 14).toFixed(1); const h0 = hits[0], tail = h0.k === 'build' ? cap(BUILD_INFO[h0.form] || 'Walls') + 's' : h0.arch && h0.arch !== 'orb' && h0.word ? cap(h0.word) : h0.el !== 'phys' ? ELEMENTS[h0.el].name : KNOUN[h0.k]; if (!M.name.includes(tail)) M.name = (M.name + ' of ' + tail).slice(0, 34); return chips(M);
        }
      }
    }
  }
  return chips(build(text));
}
let HAVE = 0;
/** "I can always fly and shoot fire": the flying is simply there, the fire goes on a button. */
function having(raw, { have, rest }) {
  HAVE = 1; let O, M = null; try { O = forge('always ' + (/balloon/.test(have) ? 'balloon ride' : have)); if (rest) M = forge(rest); } finally { HAVE = 0; } const use = M && M.chips.some((c) => c.c !== 'unk') && (alive(M) || M.moves.length) ? M : null; if (!use || !O.moves.length) { if (use && !O.moves.length) { HAVE = 1; try { return forge(raw); } finally { HAVE = 0; } } O.text = raw.slice(0, 240); return O; }
  if (use.moves.length && lasting(use.moves[0]) && !use.every) { HAVE = 1; try { const A = forge('always ' + rest); A.text = raw.slice(0, 240); return A; } finally { HAVE = 0; } }
  if (use.trigger === 'passive' && !use.every && !use.moves.length) { use.moves = O.moves; } else use.own = O.moves; use.name = (use.name + ' + ' + (O.moves[0].tid ? TRIPS[O.moves[0].tid].noun : MNOUN[O.moves[0].m])).slice(0, 34); use.text = raw.slice(0, 240); if (use.style === 'support') use.style = 'support'; Object.defineProperty(use, 'chips', { enumerable: false, configurable: true, value: [...O.chips.filter((c) => c.w !== 'always'), ...use.chips] }); return use;
}
/** "Every hit can be charged": always on, on its own or together with anything else in the sentence. */
function perked(raw, { mods, rest }) {
  const P = mods.map((k) => PERKS[k]), more = rest ? forge(rest) : null, use = more && more.chips.some((c) => c.c !== 'unk' && c.label !== 'not used') && (alive(more) || more.moves.length) ? more : null, said = new Set(rest.split(/[^a-z']+/));
  const guard = mods.every((k) => ['parry', 'wide', 'iron'].includes(k)), s = use || { v: 1, text: '', trigger: 'passive', every: 0, dur: 6, cd: 0, el: 'phys', col: null, key: null, moves: [], acts: [], style: 'support' };
  s.mods = mods; s.text = raw.slice(0, 240); const own = P.map((p) => p.name).join(' and '); s.name = (use ? P[0].name + ' + ' + use.name : P.length > 1 ? own : P[0].name).slice(0, 34); s.guard = guard ? 1 : undefined;
  const chips = raw.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length > 2 && !said.has(w) && !STOP.has(w)).map((w) => ({ w, c: guard ? 'act' : 'atk', label: 'Every hit or block' })); Object.defineProperty(s, 'chips', { enumerable: false, configurable: true, value: [...chips, ...(use ? use.chips : [])] }); return s;
}
const chipsOf = (T) => T.filter((t) => t.c !== 'neg').map((t) => ({ w: t.typed, c: t.c === 'ride' ? 'veh' : t.c, label: t.c === 'unk' ? 'not used' : CAT_LABEL[t.c === 'ride' ? 'veh' : t.c] }));
/** Fruit names are colours when a thing follows. */
function shades(T) { for (const t of T) { const c = ALSO_COLOUR[t.typed]; if (c === undefined || t.c === 'col') continue; const n = T.find((q) => q.at === t.to + 1); if (n && ['wpn', 'obj', 'veh', 'cre', 'act', 'atk', 'el', 'col'].includes(n.c)) { for (const k of ['arch', 'el', 'a', 'boom', 'n', 'pattern', 'color']) delete t[k]; t.c = 'col'; t.hex = c; } } }
function build(text) {
  const T = tokenize(text); shades(T); const mixing = /\b(fusion|fuse|combo|mix\w*|blend\w*|combin\w*|elemental|elements?|infused|dual|alternat\w*|cycl\w*|switching)\b/i.test(text);
  for (let i = 0; i < T.length; i++) { const t = T[i], nx = T[i + 1]; if (t.w === 'elemental' && t.c === 'cre' && nx && nx.at === t.to + 1 && !['veh', 'unk', 'neg'].includes(nx.c) && !T.some((q) => q.act === 'summon')) { const many = T.filter((q) => q.c === 'el').length; Object.assign(t, many ? { c: 'mod' } : { c: 'el', el: 'fire', els: ['fire', 'ice', 'lightning', 'earth'] }); delete t.arch; delete t.scale; delete t.color; } if (t.w === 'fusion' && T.some((q) => q.c === 'el' && q !== t)) { t.c = 'mod'; delete t.el; } }
  feated(T, text); builds(T, text); groundSpikes(T, text);
  const has = (c, f = () => true) => T.some((t) => t.c === c && f(t));
  const find = (c, f = () => true) => T.find((t) => t.c === c && f(t));

  // 1. attach describing words to the thing they describe
  const HEAD = new Set(['wpn', 'obj', 'veh', 'cre', 'mov', 'atk', 'act']);
  const heads = []; let pend = {}, pendAny = false, tail = null, step = 0;
  const attach = (h, p) => { for (const k in p) if (h[k] === undefined || k === 'mods') h[k] = k === 'mods' ? { ...h.mods, ...p.mods } : p[k]; };
  let after = 0;
  for (const t of T) {
    if (t.c === 'whn') { after = t.wh; if (t.wh === 'after') {
        step++; const z = heads.at(-1);
        if (pend.el && pend.el !== 'time' && !WEAK_EL.has(pend.ew) && /then|after|next|follow/.test(t.typed)) { // "water splash then lightning strike": the first half is a move of its own
          if (z && z.el === undefined && Math.floor(z.clause) === Math.floor(t.clause) && z.c !== 'mov') attach(z, pend); else heads.push({ t: { c: 'act', act: 'shoot', w: 'bolt', typed: 'bolt', at: -9, to: -9 }, c: 'act', clause: t.clause, i: t.i, mods: {}, when: null, step: step - 1, ...pend });
          pend = {}; pendAny = false;
        }
      } continue; }
    if (HEAD.has(t.c)) {
      const h = { t, c: t.c, clause: t.clause, i: t.i, mods: {}, when: after || null, step }; tail = null;
      if (t.fl) h.mods.fl = t.fl;
      if (t.el) h.el = t.el;
      if (pend.el && !(pend.elw && t.el)) h.el = pend.el;
      if (t.el && pend.el && t.el !== pend.el && t.w.includes('_') && ['and', ',', 'plus'].includes(t.before) && !pend.els) h.els = [pend.el, t.el]; // "poison and fire breath"
      if (t.sizeHint) h.s = t.sizeHint;
      if (t.homing) h.mods.homing = 1;
      attach(h, pend); pend = {}; pendAny = false; heads.push(h); continue;
    }
    const last = heads.at(-1), near = last && last.clause === t.clause;
    const put = (k, v) => { if (near && last[k] === undefined && !['num', 'siz', 'col', 'el'].includes(t.c)) last[k] = v; else { pend[k] = v; pendAny = true; } };
    if (t.c === 'el') {
      if (t.hex !== undefined && pend.col === undefined) { pend.col = t.hex; pendAny = true; }
      const link = (mixing || LINK.has(t.before)) && !MUSH.has(t.w), lone = !T.some((q) => q.at === t.to + 1 && HEAD.has(q.c));
      if (tail && link && lone) { const m = tail.els || [tail.el]; if (!m.includes(t.el)) tail.els = [...m, t.el]; continue; } // "wave of fire and ice"
      if (t.before === 'of' && last && near && lone && !WEAK_EL.has(t.w) && !T.some((q) => q.at === t.to + 1 && q.c === 'el') && (last.el === undefined || last.el === t.el) && !t.els) { last.el = t.el; tail = last; continue; }
      if (t.els) { pend.els = t.els; pend.el = t.el; pend.elw = false; pendAny = true; }
      else if (pend.el && link && !MUSH.has(pend.ew)) { const m = pend.els || [pend.el]; if (!m.includes(t.el)) pend.els = [...m, t.el].slice(0, 6); }
      else if (pend.els) { /* already mixed */ }
      else if (!(WEAK_EL.has(t.w) && pend.el)) { pend.el = t.el; pend.elw = WEAK_EL.has(t.w); pend.ew = t.w; pendAny = true; } }
    else if (t.c === 'num') put('n', t.n);
    else if (t.c === 'siz') put('s', t.s);
    else if (t.c === 'col') { if (pend.col !== undefined && pend.col !== t.hex) pend.col2 ??= pend.col; put('col', t.hex); }
    else if (t.c === 'spd') put('v', t.v);
    else if (t.c === 'rng') put('r', t.r);
    else if (t.c === 'mod') { const m = {}; for (const k of ['homing', 'bounce', 'pierce', 'boom', 'ret', 'split', 'pattern', 'sticky', 'grav', 'fl']) if (t[k]) m[k] = t[k]; if (Object.keys(m).length) { if (last && !(t.pattern && (t.next === 'of' || last.c === 'mov'))) last.mods = { ...last.mods, ...m }; else { pend.mods = { ...pend.mods, ...m }; pendAny = true; } } }
  }
  if (pendAny && heads.length) { const h = heads.at(-1); if (pend.el && !pend.elw && h.el === h.t.el && !(h.t.c === 'obj' && h.t.boom)) h.el = pend.el; attach(h, pend); } // "tornado of fire"

  // What stands right next to what: "pizza bomb" is one thing, "ghost horse" is a horse, "rocks fly" is not about you.
  const adj = (a, b) => a && b && b.t.at === a.t.to + 1, RAWREL = /^(that|which|who)$/, OTHERS = /^(them|enemy|enemies|people|everyone|players?|opponents?|foes?|someone|him|her)$/;
  heads.forEach((h, k) => {
    const nx = heads[k + 1], pv = heads[k - 1], noun = (z) => z && ['wpn', 'obj', 'cre', 'veh'].includes(z.c), THROWN = ['missile', 'bomb', 'firework', 'launcher', 'cannonball', 'boomerang', 'rocketride'];
    if (h.eaten) return;
    const give = (to, el = h.el || h.t.el || (h.t.arch in MAT ? MAT[h.t.arch] : undefined) || undefined) => { h.eaten = 1; if (to.el === undefined) to.el = el; for (const q of ['n', 's', 'col', 'els']) if (to[q] === undefined && h[q] !== undefined) to[q] = h[q]; };
    // "a bomb that explodes", "traps that explode"
    if (h.t.act === 'nova' && RAWREL.test(h.t.before || '') && pv && (pv.c === 'obj' || ['trap', 'clone', 'wall'].includes(pv.t.act)) && !has('ride') && !/shockwave|quake/.test(h.t.w)) { h.eaten = 1; pv.mods.boom = 1; return; }
    if (noun(h) && nx && adj(h, nx)) {
      if (h.c !== 'veh' && ['shield', 'trail', 'aura'].includes(nx.t.act) || h.c === 'cre' && ['beam', 'spray', 'wave', 'tornado'].includes(nx.t.act)) return give(nx, h.el || h.t.el || (h.t.arch === 'shark' ? 'water' : MAT[h.t.arch]) || undefined); // "cookie shield", "snail trail"
      if (nx.t.arch === 'turret' && nx.c === 'cre' && h.c !== 'cre') return give(nx);
      if (h.c === 'wpn' && nx.c === 'wpn' && !THROWN.includes(nx.t.arch) && h.t.arch !== nx.t.arch || h.c === 'cre' && nx.c === 'wpn' && ['slash', 'claw', 'whip', 'stab', 'chop', 'smash', 'thrust', 'overhead', 'whirl', 'punch'].includes(nx.t.a)) return give(nx); // "tongue whip", "demon claws"
      if (h.c === 'obj' && nx.c === 'obj' && !THROWN.includes(nx.t.arch)) return give(nx); // "cotton candy cloud"
    }
    if (h.c === 'obj' && pv && pv.c === 'obj' && h.t.before === 'of') { h.eaten = 1; if (pv.el === undefined || pv.el === pv.t.el) pv.el = h.el || pv.el; if (h.t.boom) pv.mods.boom = 1; return; } // "bowl of soup"
    if (h.c === 'mov' && ['fly', 'leap', 'dash', 'slide', 'roll'].includes(h.t.m)) {
      if (h.t.typed === 'flying' && noun(nx) && adj(h, nx) || noun(pv) && adj(pv, h) && /s$/.test(pv.t.typed) && /^(fly|flying)$/.test(h.t.typed) || OTHERS.test(h.t.next || '') && h.t.m === 'fly' || RAWREL.test(h.t.before || '') && noun(pv) && !has('ride') && !['shoe', 'gauntlet', 'broomride', 'carpet', 'hammer'].includes(pv.t.arch)) { h.eaten = 1; if (h.t.m === 'fly' && h.t.typed === 'flying' && noun(nx)) nx.fly = 1; }
      return;
    }
    if (h.c === 'cre' && nx && adj(h, nx) && (nx.c === 'cre' || nx.c === 'veh' && !THROWN.includes(nx.t.arch))) { h.eaten = 1; if (nx.el === undefined) nx.el = h.el || h.t.el; for (const q of ['n', 's', 'col', 'one']) if (nx[q] === undefined && h[q] !== undefined) nx[q] = h[q]; return; }
    if (h.c === 'obj' && nx && adj(h, nx) && nx.c === 'wpn' && !THROWN.includes(nx.t.arch) && ['slash', 'overhead', 'stab', 'chop', 'smash', 'whirl', 'thrust', 'whip', 'grind'].includes(nx.t.a)) { // "bamboo sword" is a green sword, "sausage nunchucks" are sausages
      const M = MAT, glass = h.t.w === 'glass';
      h.eaten = 1; if (glass || h.t.arch in M) { if (nx.el === undefined) nx.el = h.el || (glass ? 'crystal' : M[h.t.arch]) || undefined; } else { nx.look = h.t.arch; nx.lookw = h.t.w + ' ' + nx.t.w; if (nx.el === undefined) nx.el = h.el || h.t.el; } for (const q of ['n', 's', 'col', 'one']) if (nx[q] === undefined && h[q] !== undefined) nx[q] = h[q];
    }
  });
  for (let k = heads.length - 1; k >= 0; k--) if (heads[k].eaten) heads.splice(k, 1);

  for (const h of heads.filter((x) => x.t.act === 'feat')) if (h.t.arch) { h.arch = h.t.arch; } for (const h of heads.filter((x) => x.t.act === 'feat')) { const drop = ['throw', 'shoot', 'strike', 'summon', 'trap', ...(h.t.form === 'orbital' ? ['orbit'] : []), ...(h.t.form.startsWith('rip') ? ['wall', 'build'] : [])]; for (let k = heads.length - 1; k >= 0; k--) { const q = heads[k], nx = heads[k + 1]; if (q !== h && drop.includes(q.t.act) && Math.abs(q.clause - h.clause) < 1 && (nx === h || k > heads.indexOf(h) && !nx)) { if (h.n === undefined) h.n = q.n; heads.splice(k, 1); } } } // "throw a banana peel" is one thing

  // 2. ability-wide properties
  const elTok = T.filter((t) => t.c === 'el');
  const stTok = T.filter((t) => t.c === 'st');
  let el = (elTok.find((t) => !WEAK_EL.has(t.w)) || {}).el || heads.map((h) => h.t.el).find(Boolean) || (elTok[0] || {}).el || (stTok.map((t) => t.el || ST_EL[t.st]).find(Boolean)) || null;
  const st = stTok.length ? stTok.at(-1).st : null;
  const st2 = stTok.length > 1 ? stTok[0].st : null;
  const colT = find('col') || T.find((t) => t.c === 'el' && t.hex !== undefined); const col = colT ? colT.hex : null;
  const tim = (k) => (T.find((t) => t.c === 'tim' && t[k]) || {})[k];
  const mod = (k) => T.some((t) => t.c === 'mod' && t[k]);
  let trg = (find('trg', (t) => t.t !== 'press') || {}).t || 'press';
  if (tim('every')) trg = 'every';
  const boost = has('bst') ? 1.45 : 1;
  const spdG = (find('spd') || {}).v || 1, sizG = (find('siz') || {}).s || 1, rngG = (find('rng') || {}).r || 1;
  const riding = has('ride');

  // 3. movement
  const during = has('whn', (t) => t.wh === 'during');
  const nounHeads = heads.filter((h) => ['wpn', 'obj', 'veh', 'cre'].includes(h.c));
  let verbs = heads.filter((h) => h.c === 'atk' || h.c === 'act');
  const moves = [], high = /\b(high|higher|super|mega|giant|big|huge|rocket|sky|skyward|upwards?|moon|soar|launch|catapult)/i.test(text); let spinHint = false;
  for (const h of heads.filter((x) => x.c === 'mov')) {
    if (h.t.m === 'spin' && (nounHeads.some((n) => n.c === 'wpn') || verbs.some((v) => v.c === 'atk'))) { spinHint = true; continue; }
    if (h.t.m === 'fly' && moves.length && (h.when === 'during' || during)) { moves[0].hang = 1; continue; }
    if (moves.some((m) => m.m === h.t.m && m.pid === h.t.pid && m.tid === h.t.tid) || moves.length >= 2) continue;
    if (h.t.m === 'slide' && riding) continue;
    if (['fly', 'leap'].includes(h.t.m) && moves.length === 1 && moves[0].tid && (h.t.at - moves[0].at < 3 || h.t.m === 'leap' && ['pogo', 'moon', 'airjump'].includes(moves[0].tid))) continue; // "jetpack flight" is one thing
    if (h.t.tid && moves.length === 1 && ['fly', 'blink', 'leap', 'slide', 'speed', 'roll', 'dash'].includes(moves[0].m) && !moves[0].pid && h.t.at - moves[0].at < 3 && !/\b(then|and|after)\b/i.test(text)) moves.pop();
    moves.push({ m: h.t.m, ...(h.t.pid ? { pid: h.t.pid } : {}), ...(h.t.tid ? { tid: h.t.tid, ...(h.t.look ? { look: h.t.look } : {}), ...(h.t.tune ? { tune: h.t.tune } : {}) } : {}), at: h.t.at, pow: clamp((h.s && h.s > 1 ? 1.2 : 1) * (h.v || 1) ** 0.4 * (h.r || 1) ** 0.6 * (h.t.m === 'leap' && high ? 1.35 : 1) * boost, 0.7, 1.8), dir: has('tgt', (t) => t.g === 'back' && (/^(backwards?|backstep|retreat|escape|run_away|flee|disengage)$/.test(t.w) || t.w === 'back' && (t.at === h.t.to + 1 || t.to === h.t.at - 1))) ? -1 : 1, ...(h.t.m === 'blink' && /behind\s+(them|him|her|someone|enem|people|my enem|the enem|an enem|foe|player|everyone)/i.test(text) ? { behind: 1 } : {}) });
  }
  if (during && moves.length === 2 && moves[1].m === 'fly') { moves.pop(); moves[0].hang = 1; }

  // 4. pair verbs with things
  const acts = [];
  const add = (k, h, x = {}) => {
    if (acts.length >= 5) return null;
    const a = { k, el: (h && h.elw && el ? el : h && h.el) || el || 'phys', n: h && h.n, s: (h && h.s) || (acts.length ? 1 : sizG), v: (h && h.v) || spdG, r: (h && h.r) || rngG, ...(h ? h.mods : {}), when: h && h.when, step: h && h.step, els: h && h.els, ...x };
    if (h && h.look && k === 'melee') { a.arch = h.look; a.word = h.lookw; }
    if (h && h.t.arch && !a.arch) a.arch = h.t.arch;
    if (a.els) a.el = a.els[0];
    if (k === 'melee' && h && h.step && !h.el && !h.t.el) a.plain = 1;
    if (k === 'spikes' && h) a.form = h.t.form;
    if (h && h.fly) a.fly = 1;
    if (h && a.n === undefined && ['strike', 'summon', 'clone', 'orbit'].includes(k) && single(h)) { a.n = 1; if (k === 'strike' && !h.s) a.s = Math.max(a.s, 1.5); }
    if (h && h.t.scale) a.scale = h.t.scale;
    if (h && h.t.color && !a.color) a.color = h.t.color;
    if (h && h.col != null) { a.color = a.pc = h.col; if (h.col2 != null) a.pc2 = h.col2; } else if (col != null && a.k !== 'hit') { a.color = a.pc = col; } if (a.pc === -1) delete a.color;
    if (k === 'build') { const t = (h && h.t) || {}; a.form = t.form || 'fort'; if (t.mat) a.mat = t.mat; a.life = tim('dur') || BUILD_LIFE[a.form]; a.n = undefined; if (a.form === 'cage' && a.el === 'phys') a.mat ||= 'metal'; }
    if (h && !a.word) a.word = h.t.w;
    if (k === 'feat') { const F = FEATS[h.t.form]; a.form = h.t.form; if (F.arch) { a.arch = h.t.arch || F.arch; if (h.t.arch) a.word = h.t.w; } if (a.n === undefined) a.n = (a.form === 'peel' || F.trap) && /s$/.test(h.t.typed) ? 3 : 1; a.n = Math.min(a.n, F.max); if (F.el && !h.t.el && a.el === 'phys') a.el = F.el; if (F.field && /\b(around|on|over|near) (me|myself|my body)\b|\bat my feet\b|\bfollows? me\b/i.test(text)) a.self = 1; }
    if (h && ['wreck', 'rite', 'shot', 'combo'].includes(k)) { a.pid = h.t.pid; a.n ??= h.t.pn; }
    acts.push(a); return a;
  };
  // "drop a whale" is one whale; "rain whales" and "whale storm" are many
  const many = /\b(rain\w*|storms?|shower|swarm|pack|army|horde|flock|bombard\w*|barrage|volley)\b/i.test(text), single = (h) => ['wpn', 'obj', 'cre', 'veh'].includes(h.c) && !many && (!/(s|men|mice|geese|fish|sheep)$/.test(h.t.typed) || /(us|ss)$/.test(h.t.typed));
  const used = new Set(), morphVerb = verbs.find((v) => v.t.act === 'giant' && MORPH.has(v.t.w));
  const verbFor = (n) => {
    let best = null, bd = 99;
    for (const v of verbs) {
      const cd = Math.abs(v.clause - n.clause); if (cd > 0.5 && used.has(v)) continue; if (cd > 1.2) continue;
      if (['shield', 'heal', 'invis', 'power', 'dance', 'giant', 'grapple', 'spikes', 'build', 'wreck', 'rite', 'shot', 'combo', 'feat'].includes(v.t.act)) continue;
      if (used.has(v) && v.i > n.i || v.step !== n.step) continue;
      if (v.i > n.i && ['throw', 'shoot', 'summon', 'strike', 'orbit', 'wall', 'trap'].includes(v.t.act) && nounHeads.some((m) => m.i > v.i && Math.abs(m.clause - v.clause) < 1 && !verbs.some((o) => o.i > v.i && o.i < m.i))) continue;
      const d = Math.abs(v.i - n.i) + cd * 3 + (v.i > n.i ? 0.4 : 0) + (v.t.act === 'aura' || v.t.act === 'trail' ? 6 : 0) + (v.i > n.i && !adj(n, v) ? 1.6 : 0);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  };
  const wantCharge = mod('charge');
  for (const n of nounHeads) {
    if (n.eaten) continue; const nx = heads[heads.indexOf(n) + 1]; // "shark missile", "chicken cannon"
    if ((n.c === 'cre' || n.c === 'obj') && !(riding && n.c === 'cre') && adj(n, nx) && (['missile', 'bomb', 'launcher', 'cannonball', 'bullet', 'pistol', 'rifle', 'firework', 'minigun', 'shotgun', 'crossbow', 'bow', 'boomerang', 'shuriken'].includes(nx.t.arch) || nx.t.arch === 'rocketride' && !riding && n.c === 'obj')) { nx.eaten = 1; for (const k of ['el', 'n', 's', 'v', 'r']) if (n[k] === undefined && nx[k] !== undefined && !(k === 'el' && nx.el === nx.t.el)) n[k] = nx[k]; const w = verbFor(n); if (w && ['throw', 'shoot', 'strike', 'orbit', 'trap'].includes(w.t.act || w.t.a)) used.add(w); const wk = w && ['strike', 'orbit', 'trap'].includes(w.t.act) ? w.t.act : 'proj'; if (wk !== 'proj' && w.n && !n.n) n.n = w.n; add(wk, n, { creature: n.c === 'cre' && wk === 'proj' ? 1 : 0, ret: nx.t.ret || undefined, word: n.t.w + ' ' + nx.t.w.replace('rocketride', 'rocket'), boom: ['missile', 'bomb', 'firework', 'launcher', 'cannonball', 'rocketride'].includes(nx.t.arch) ? 1 : 0, homing: n.mods.homing || nx.mods.homing || (nx.t.arch === 'missile' ? 1 : 0), n: n.n || nx.n || (wk !== 'proj' ? undefined : nx.t.arch === 'minigun' ? 8 : nx.t.arch === 'shotgun' ? 6 : 1), pattern: nx.t.arch === 'minigun' ? 'burst' : nx.t.arch === 'shotgun' ? 'spread' : undefined, held: ['launcher', 'pistol', 'rifle', 'minigun', 'shotgun', 'bow', 'crossbow'].includes(nx.t.arch) ? nx.t.arch : undefined, anim: 'shoot' }); continue; }
    let v = verbFor(n);
    const e = n.t, va = v && (v.t.act || v.t.a), isAct = v && v.c === 'act';
    if (v) { used.add(v); for (const k of ['el', 'els', 'n', 's', 'v', 'r']) if (n[k] === undefined && v[k] !== undefined && !(k === 'els' && n.el && n.el !== v.el)) n[k] = v[k]; n.mods = { ...v.mods, ...n.mods }; if (!n.when) n.when = v.when; }
    if (n.c === 'veh' && !riding && v && v.c === 'atk' && !['strike', 'attack', 'hit'].includes(v.t.w)) { add('melee', n, { style: va, arch: e.arch === 'broomride' ? 'broom' : e.arch, objw: 1 }); continue; } // swing a car
    if (n.c === 'veh' || (n.c === 'cre' && (riding || morphVerb)) || (n.c === 'obj' && riding)) {
      if (n.c === 'cre' || n.c === 'obj' || !isAct || ['trail', 'aura', 'zone', 'beam', 'spray', 'nova', 'wave', 'shoot', 'orbit', 'summon'].includes(va) && (riding || va !== 'summon' && va !== 'shoot') || riding || va === 'shoot' && v.i > n.i) {
        if (!acts.some((a) => a.k === 'ride')) { add('ride', n, { fly: e.fly, shoots: e.shoots, morph: morphVerb && n.c === 'cre' ? 1 : 0, cat: e.cat, horns: e.horns }); if (morphVerb) used.add(morphVerb); if (v && va !== 'aura') used.delete(v); continue; }
      }
      if (va === 'strike') { add('strike', n); continue; }
      if (va === 'orbit') { add('orbit', n); continue; }
      if (va === 'summon' && FIGHTER[e.arch] && !/\b(crash\w*|ram\w*|run\w* over|runs? (?:them|people|everyone)|smash\w*|hits?|explod\w*|falls?|falling|drops?|dropping|flies|flying (?:at|into)|through|thrown?|across)\b/.test(text.toLowerCase())) { add('summon', n, { shoots: e.arch === 'car' || e.arch === 'motorbike' ? 0 : 1, fly: e.fly, shot: { tank: 'cannonball', heli: 'missile', plane: 'missile' }[e.arch] }); continue; } // a tank that fights beside you
      add('proj', n, { ram: 1, pierce: 1, s: (n.s || 1) }); continue;
    }
    if (n.c === 'cre') {
      const gun = acts.at(-1); if (gun && gun.k === 'proj' && gun.held && va === 'shoot' && RAWREL.test(v.t.before || '')) { gun.arch = e.arch; gun.creature = 1; gun.word = e.w; continue; }
      if (isAct && (va === 'throw' || va === 'shoot')) { if (v.i < n.i || va === 'throw') { add('proj', n, { creature: 1 }); } else add('summon', n, { shoots: 1, fly: e.fly }); continue; }
      if (isAct && va === 'strike') { add('strike', n); continue; }
      if (isAct && va === 'orbit') { add('orbit', n); continue; }
      if (n.mods.boom && !v) { add('proj', n, { creature: 1, n: n.n || (/s$/.test(e.typed || '') ? 3 : 1) }); continue; }
      const shoots = e.shoots || (isAct && ['beam', 'spray', 'chain'].includes(va));
      const twin = acts.find((x) => x.k === 'summon' && x.arch === e.arch); if (twin) { if (shoots) twin.shoots = 1; continue; }
      add('summon', n, { shoots: shoots ? 1 : 0, fly: e.fly, cat: e.cat, horns: e.horns }); continue;
    }
    // weapons and objects
    const crew = acts.at(-1); // "snowmen that throw snowballs": they throw, not you
    if (crew && crew.k === 'summon' && (n.c === 'obj' || ['shoot', 'throw'].includes(e.a)) && (v ? ['throw', 'shoot'].includes(va) && v.i < n.i && RAWREL.test(v.t.before || '') || n.t.before === 'with' : n.t.before === 'with')) { crew.shoots = 1; crew.shot = e.shot || (n.c === 'obj' ? e.arch : undefined); if (n.el) crew.el = n.el; continue; }
    if (crew && crew.k === 'proj' && crew.held && n.c === 'obj' && v && va === 'shoot' && RAWREL.test(v.t.before || '')) { if (n.t.arch !== 'crescent') crew.arch = e.arch; crew.word = e.w; if (n.el) crew.el = n.el; if (n.n) { crew.n = n.n; if (n.n <= 6 && crew.pattern === 'burst') crew.pattern = undefined; } if (e.boom || n.mods.boom) crew.boom = 1; if (n.mods.homing) crew.homing = 1; continue; } // "minigun that shoots coins"
    const def = e.a || 'throw', ranged = ['shoot', 'beam', 'spray', 'chain'].includes(def);
    const melee = (style, x) => add('melee', n, { style, ...x });
    const shootDefault = () => {
      if (def === 'shoot') return add('proj', n, { held: e.arch, arch: e.shot, boom: e.boom || n.mods.boom, pattern: n.mods.pattern || e.pattern, n: n.n || e.n, anim: 'shoot' });
      if (def === 'beam' || def === 'spray' || def === 'chain') return add(def, n, { held: e.arch, arch: null });
      if (def === 'cast') return add('proj', n, { held: e.arch, arch: 'orb', el: n.el || el || 'arcane', anim: 'cast' });
      return add('proj', n, { boom: e.boom || n.mods.boom, ret: e.ret || n.mods.ret, anim: 'throw', pattern: n.mods.pattern || e.pattern, n: n.n || (e.pattern ? e.n : undefined) });
    };
    const prevA = acts.at(-1);
    if (!v && n.c === 'obj' && prevA && prevA.k === 'proj' && prevA.held && ['bullet', 'arrow', 'missile'].includes(prevA.arch)) { prevA.arch = e.arch; prevA.word = e.w; if (n.el) prevA.el = n.el; if (e.boom) prevA.boom = 1; continue; }
    if (!v && n.c === 'wpn' && prevA && prevA.k === 'proj' && prevA.arch === 'boomerang') { prevA.arch = e.arch; prevA.word = e.w; if (n.el) prevA.el = n.el; continue; }
    if (!v) {
      if (n.c === 'obj') { if (moves.some((m) => m.m === 'slam') && nounHeads.length === 1) add('melee', n, { style: 'overhead', objw: 1 }); else shootDefault(); }
      else if (ranged || def === 'cast' || def === 'throw') shootDefault();
      else if (!moves.length && !spinHint && def !== 'punch' && def !== 'claw' && (n.mods.homing || n.mods.pattern === 'gate' || n.n > 1 && !n.mods.fl)) add('proj', n, { anim: 'throw' }); // "3 homing spears" are thrown
      else melee(spinHint ? 'whirl' : def);
      continue;
    }
    if (v.c === 'atk') {
      if (ranged && GENERIC_ATK.has(v.t.w)) shootDefault();
      else if (n.c === 'obj' && ['orb', 'arrow', 'bullet', 'meteor', 'missile'].includes(e.arch)) shootDefault();
      else melee(spinHint ? 'whirl' : GENERIC_ATK.has(v.t.w) ? (['throw', 'cast'].includes(def) ? 'slash' : def) : va, { objw: n.c === 'obj' ? 1 : 0 });
      continue;
    }
    switch (va) {
      case 'throw': case 'shoot':
        if (n.c === 'wpn' && def === 'cast' && va === 'throw' && !n.t.before?.startsWith('with')) add('proj', n, { anim: 'throw' });
        else if (n.c === 'wpn' && (ranged || def === 'cast')) shootDefault();
        else if (n.c === 'wpn' && va === 'shoot' && v.i > n.i && !ranged && def !== 'throw') { melee(def); add('proj', v, { arch: 'crescent', el: n.el || el || 'arcane' }); }
        else shootDefault(); break;
      case 'strike': add('strike', n, { boom: e.boom || n.mods.boom }); break;
      case 'summon': if (n.c === 'wpn' && !(n.n > 1)) { if (ranged || def === 'cast' || def === 'throw') shootDefault(); else melee(def); } else if ((n.n || 1) === 1 && n.c === 'obj' && !v.t.w.startsWith('summon')) shootDefault(); else add('strike', n, { boom: e.boom }); break;
      case 'nova': case 'wave': case 'zone': case 'tornado': if (n.c === 'obj' && !(e.boom && va === 'nova')) { add(va, n, v.t.pull ? { pull: 1 } : {}); break; }
        if (n.c === 'wpn' && !ranged && def !== 'cast' && def !== 'throw') melee(spinHint ? 'whirl' : def); else shootDefault();
        used.delete(v); break;
      case 'orbit': add('orbit', n); break;
      case 'wall': add('wall', n); break;
      case 'trap': add('trap', n, { boom: 1 }); break;
      case 'beam': case 'spray': case 'chain': add(va, n, { held: n.c === 'wpn' ? e.arch : null, arch: null }); break;
      default:
        if (n.c === 'wpn' && !ranged && def !== 'cast' && def !== 'throw') melee(spinHint ? 'whirl' : def); else shootDefault();
        if (['nova', 'zone', 'tornado', 'wave', 'trail', 'aura', 'push', 'pull', 'clone'].includes(va)) used.delete(v);
    }
  }
  // 5. verbs that stand alone
  // "fire punch, ice kick, lightning uppercut" is a combo that plays in order
  const blows = verbs.filter((v) => v.c === 'atk' && !GENERIC_ATK.has(v.t.w) && !used.has(v)), steps = blows.length > 1 && (new Set(blows.map((v) => v.el)).size > 1 || new Set(blows.map((v) => v.step)).size > 1);
  if (steps && new Set(blows.map((v) => v.step)).size === 1) blows.forEach((v, i) => { if (i) { v.step += i; v.when = 'after'; } });
  for (const v of verbs) {
    if (used.has(v)) continue; used.add(v);
    const a = v.t.act, prev = acts.at(-1);
    if (v.c === 'atk') {
      const other = acts.filter((x) => x.k === 'melee'), seq = (steps || other.length > 0 && other.every((x) => (x.step || 0) !== v.step)) && !GENERIC_ATK.has(v.t.w) && acts.length < 5;
      if (!seq && acts.some((x) => x.k === 'melee')) { const m0 = acts.find((x) => x.k === 'melee'); if (v.t.fl) m0.fl ||= v.t.fl; if (!m0.arch && GENERIC_ATK.has(m0.word) && !GENERIC_ATK.has(v.t.w)) { m0.style = v.t.a; m0.word = v.t.w; if (v.el) m0.el = v.el; if (v.els) m0.els = v.els; continue; } if (!GENERIC_ATK.has(v.t.w)) { const m = acts.find((x) => x.k === 'melee'); if (m.combo === undefined) m.combo = v.t.a; } continue; }
      if (!seq && !v.mods.fl && GENERIC_ATK.has(v.t.w) && (acts.length || moves.length || heads.length > 1)) continue;
      if (['summon', 'ride'].includes(prev && prev.k)) continue;
      const held = seq && other.find((x) => x.arch); add('melee', v, { style: spinHint ? 'whirl' : v.t.a, ...(held && !v.t.arch && !['punch', 'kick', 'claw'].includes(v.t.a) && held.step < v.step ? { arch: held.arch, word: held.word } : {}) }); continue;
    }
    const proj = acts.find((x) => x.k === 'proj' || x.k === 'strike'), rideA = acts.find((x) => x.k === 'ride'), sum = acts.find((x) => x.k === 'summon');
    if (acts.some((x) => x.k === a && ((x.step || 0) === (v.step || 0) || x.el === v.el) && (a !== 'feat' || x.form === v.t.form)) && !['nova'].includes(a)) continue;
    if (a === 'pull' && acts.some((x) => x.pull)) continue;
    if (a === 'aura' && (rideA || /touch|contact|near/.test(v.t.w))) { if (rideA) continue; if (moves.length || acts.length) continue; }
    if (['throw', 'shoot', 'strike', 'summon'].includes(a)) { const nv = verbs[verbs.indexOf(v) + 1]; if (nv && nv.clause === v.clause && nv.i > v.i && !used.has(nv) && ['trap', 'tornado', 'wave', 'beam', 'spray', 'chain', 'nova', 'zone', 'clone', 'push', 'wall'].includes(nv.t.act)) { if (nv.n === undefined && v.n) nv.n = v.n; continue; } }
    if (a === 'shield' && verbs.some((z) => z.t.act === 'throw' && Math.abs(z.i - v.i) < 2)) { verbs.filter((z) => z.t.act === 'throw').forEach((z) => used.add(z)); if (proj && proj.arch === 'orb') acts.splice(acts.indexOf(proj), 1); add('proj', v, { arch: 'shield', ret: 1, word: 'shield', anim: 'throw' }); continue; }
    if (a === 'throw' || a === 'shoot') { if (proj || acts.some((x) => ['beam', 'spray', 'chain'].includes(x.k))) continue; if (sum) { sum.shoots = 1; continue; } add('proj', v, { arch: v.mods.boom ? 'bomb' : 'orb' }); continue; }
    if (['beam', 'spray', 'chain'].includes(a) && sum) { sum.shoots = 1; continue; }
    if (a === 'nova' && proj && !v.when && !moves.some((m) => m.m === 'slam')) { proj.boom = 1; continue; }
    if (a === 'nova' && proj && v.when === 'after') { proj.boom = 1; continue; }
    if (a === 'zone' && proj) { proj.leave = 1; if (v.t.pull) proj.leavePull = 1; continue; }
    if (a === 'summon') {
      if (acts.length && !v.n) continue;
      const beast = /army|pet|monster|beast|animal|creature|companion|familiar|horde|squad|legion|ally|allies|dead|necro|bodyguard|sidekick|servant|gang|crew|troop|posse/.test(v.t.w);
      if ((el || v.el) && !beast) add('strike', v, { arch: null, n: v.n || 5 }); else add('summon', v, { arch: el === 'snow' || el === 'ice' ? 'snowman' : el ? 'golem' : 'human', color: 0x6d8f5a, n: v.n || (/army|horde|legion|squad|pack/.test(v.t.w) ? 4 : 2) });
      continue;
    }
    if (a === 'wall' && acts.some((x) => x.k === 'build')) continue;
    if (a === 'giant' && MORPH.has(v.t.w) && acts.some((x) => x.k === 'ride')) continue;
    if (a === 'dance' && (acts.length || moves.length)) continue;
    if (a === 'orbit') { add('orbit', v, { arch: 'orb' }); continue; }
    if (a === 'zone' && v.t.pull) { add('zone', v, { pull: 1, el: v.el || (el && el !== 'arcane' ? el : 'gravity') }); continue; }
    if (a === 'grapple') { add('grapple', v, { pow: boost, arch: 'hook' }); continue; }
    add(a, v);
  }
  // a named move brings its own hit, unless you say what to hit with
  for (const h of heads.filter((x) => x.t.pid && ['path', 'trip'].includes(x.t.m) && moves.some((m) => m.pid === x.t.pid))) { const M = MOVES.get(h.t.pid) || TRAVELS.get(h.t.pid), [k, x, at] = HITS[M.hit] || []; if (!k || acts.some((a) => a.when !== 'after' && !['trail', 'aura'].includes(a.k) && h.i < 1e9 && !a.own)) continue; const a = add(k, { ...h, s: undefined, r: undefined, when: null, t: { w: h.t.w, arch: M.arch, el: h.t.el } }, { ...x }); if (a) { a.own = 1; a.at = at; if (a.arch === undefined) delete a.word; if (k === 'proj' && !a.arch) a.arch = 'orb'; } }
  // 6. nothing concrete: build from the elements and effects alone
  if (!acts.length && !moves.length && !el && !st && spdG > 1 && !heads.length) moves.push({ m: 'speed', pow: 1, dir: 1 });
  if (!acts.length && !moves.length) {
    if (st === 'pull') add('pull', null);
    else if (has('tgt', (t) => t.g === 'around') || trg === 'passive' && el) add(trg === 'passive' ? 'aura' : 'nova', null);
    else if (T.some((t) => t.fl) && !el) add('melee', { t: { w: 'fists' }, mods: { fl: 12 }, n: (find('num') || {}).n, s: sizG }, { style: 'punch' }); // just "barrage"
    else if (el || st || heads.length || has('num') || has('siz') || has('mod') || has('col')) add('proj', { t: { w: 'bolt' }, mods: (heads[0] || {}).mods || pend.mods || {}, el: pend.el, els: pend.els, n: (find('num') || {}).n, s: sizG }, { arch: 'orb', ...(el ? {} : { el: 'arcane' }) });
    else add('proj', { t: { w: 'bolt' }, mods: {} }, { arch: 'orb', el: 'arcane' });
  }
  if (!acts.length && (el || col != null && moves[0].m !== 'speed') && moves.length) add('trail', null, { el: el || 'phys', els: pend.els || (heads.find((h) => h.els) || {}).els });
  if (moves.some((m) => m.m === 'slam')) for (const a of acts) if (a.k === 'spikes' && a.form === 'line') a.form = 'ring';
  if (moves.some((m) => m.m === 'slam') && !acts.some((a) => ['nova', 'spikes'].includes(a.k))) add('nova', null, { when: 'after' });
  if (acts.some((a) => a.k === 'melee' && a.combo === 'uppercut')) { /* combo keeps its own style */ }

  // 7. timing of each action
  const up = (a) => (a.k === 'build' && BUILD_LIFT.has(a.form) ? 0 : 1); acts.sort((a, b) => (a.step || 0) - (b.step || 0) || up(a) - up(b));
  acts.forEach((a, i) => { if (a.plain && acts.slice(0, i).some((b) => b.el === a.el && ['melee', 'spray'].includes(b.k))) a.el = 'phys'; delete a.plain; }); // "ice punch then hammer smash" shatters
  acts.forEach((a) => { if (acts.some((b) => (b.step || 0) > (a.step || 0) && !['trail', 'aura', 'shield', 'heal', 'power'].includes(b.k))) a.link = 1; }); // more is coming, so do not blast them out of reach
  const mv = moves[0], swings = acts.filter((a) => a.k === 'melee'); if (!mv) swings.forEach((a, i) => { if (i && !a.when && !a.step) { a.when = 'after'; a.step = i; } }); // two weapons take turns
  for (const a of acts) {
    const w = a.when; a.when = 'start';
    if (['trail', 'aura', 'orbit', 'ride', 'shield', 'power', 'giant', 'invis'].includes(a.k)) a.when = 'during';
    else if (mv && ['leap', 'dash', 'fly', 'slam', 'roll', 'slide', 'spin', 'blink', 'path', 'trip'].includes(mv.m)) {
      if (w === 'after' || mod('land') || (AREA_KINDS.has(a.k) && a.k !== 'strike' && a.k !== 'wave' && w !== 'during') || mv.m === 'slam' && a.k !== 'proj') a.when = 'end';
      else if (['proj', 'strike', 'beam', 'spray', 'chain', 'trap', 'nova'].includes(a.k) && mv.m !== 'blink' && (w === 'during' || during || mv.m === 'fly' || mv.m === 'leap' || mv.m === 'trip' && !TRIPS[mv.tid].quick && !TRIPS[mv.tid].brief)) a.when = 'during';
      if (mv.m === 'blink' && a.k !== 'trail') a.when = 'end';
    } else if (w === 'after' && acts.length > 1 && a !== acts[0]) a.when = 'end';
  }
  for (const a of acts) if (a.own) { const T = moves[0].tid ? tripTime(moves[0]) : trackTime(moves[0].pid || ''); a.when = a.at >= 1 ? 'end' : 'during'; if (a.at > 0 && a.at < 1) a.wait0 = +(a.at * T).toFixed(2); delete a.own; delete a.at; }
  if (mv && mv.m !== 'blink') for (const a of acts) if (a.form === 'peel' && a.when === 'start') a.when = 'during'; // dropped along the way
  for (const a of acts) if (a.k === 'build') { if (a.form === 'path') a.when = 'during'; else if (mv && ['leap', 'fly'].includes(mv.m) && ['platform', 'bridge', 'steps', 'pillar'].includes(a.form)) { a.when = 'start'; a.wait = 0.5; } }
  // 8. trigger
  if (trg === 'press' && acts.some((a) => a.form === 'ripany')) trg = 'charge';
  if (trg === 'press' && wantCharge && acts.some((a) => ['melee', 'proj', 'nova', 'wave', 'strike', 'spikes', 'chain', 'push', 'tornado', 'zone', 'feat'].includes(a.k) || ['beam', 'spray'].includes(a.k) && /\bcharg/i.test(text)) ) trg = 'charge';
  else if (trg === 'press' && wantCharge && moves.length) trg = 'charge';
  const steady = new Set(['ride', 'aura', 'orbit', 'trail', 'power', 'giant', 'heal', 'shield', 'invis']);
  if (acts.some((a) => a.k === 'build' && a.form === 'path')) steady.add('build'); if (acts.some((a) => a.k === 'feat' && FEATS[a.form].field) && !acts.some((a) => a.k === 'feat' && !FEATS[a.form].field)) steady.add('feat'); let every = tim('every') || 0;
  if (trg === 'every') trg = 'passive';
  if (trg === 'passive' && !every && (acts.some((a) => !steady.has(a.k)))) every = acts.some((a) => a.k === 'build') ? 7 : 3.2; if (every && trg === 'passive') { const U = acts.find((a) => a.k === 'feat' && FEATS[a.form].cd); if (U) every = Math.max(every, FEATS[U.form].cd); }
  if (trg === 'toggle' && !acts.some((a) => steady.has(a.k)) && !moves.some((m) => m.m === 'fly' || m.m === 'speed')) trg = 'press';

  // 9. numbers and balance
  const crit = mod('crit') ? 1.35 : 1, weak = mod('weak') ? 0.6 : 1, noDmg = mod('noDmg') ? 0 : 1;
  const dmgActs = acts.filter((a) => DMG[a.k] || a.k === 'feat').length, share = 1 / Math.sqrt(Math.max(1, dmgActs));
  const passive = trg === 'passive' || trg === 'toggle';
  let cost = moves.reduce((s, m) => s + (m.tid ? TRIPS[m.tid].cost : MCOST[m.m]) * (0.6 + 0.4 * m.pow), 0);
  for (const a of acts) {
    a.s = clamp(a.s || 1, 0.5, 2.6); a.v = clamp(a.v || 1, 0.5, 1.8); a.r = clamp(a.r || 1, 0.6, 1.7);
    if (a.els && (!MULTI.has(a.k) || a.els.length < 2)) delete a.els;
    const mixn = a.els ? a.els.length : 1;
    if (a.k === 'spikes') a.form ||= 'line';
    if (a.k === 'melee') { const f = a.flurry ? a.flurry : a.n > 1 ? clamp(a.n, 2, 16) : a.fl > 1 ? a.fl : a.fl || a.pattern === 'burst' ? 10 : 0; delete a.pattern; if (f && a.style !== 'whirl') { a.flurry = Math.max(f, mixn); if (!a.arch && a.style === 'slash' && GENERIC_ATK.has(a.word)) a.style = 'punch'; } }
    if (a.k === 'proj' && a.fl) { a.n ||= 14; a.pattern = a.pattern === 'gate' || !a.held && !a.ram && a.when !== 'during' && ['arrow', 'sword', 'spear', 'dagger', 'katana', 'trident', 'greatsword', 'icicle', 'missile', 'staff'].includes(a.arch) ? 'gate' : 'burst'; }
    if (a.k === 'proj' && a.els) { a.n = Math.max(a.n || (a.pattern === 'burst' ? 10 : mixn * 2), mixn); if (a.pattern !== 'gate') a.pattern = 'burst'; }
    const defN = { spikes: { ring: 11, field: 12, fan: 9, cross: 8, spiral: 11, cage: 9, under: 7 }[a.form] || 10, strike: a.arch && !['meteor'].includes(a.arch) ? 6 : a.el === 'lightning' ? 5 : 6, feat: 1, orbit: 4, summon: 2, clone: 2, proj: a.pattern === 'spread' ? 5 : a.pattern === 'burst' ? 8 : a.pattern === 'ring' ? 10 : (a.when === 'during' ? 6 : 1), trap: 1 }[a.k];
    a.n = Math.round(clamp(a.n || defN || 1, 1, a.k === 'summon' ? 5 : a.k === 'clone' ? 4 : a.k === 'orbit' ? 8 : a.k === 'combo' ? 1 : ['spikes', 'wreck', 'rite', 'shot'].includes(a.k) ? 16 : 25)); if (a.k === 'spikes') a.n = Math.max(5, a.n);
    if (a.k === 'orbit' && a.els) a.n = Math.max(1, Math.round(a.n / mixn));
    if (a.els && st) a.st0 = st; delete a.fl; if (!(a.step > 1)) delete a.step;
    if (a.k === 'summon' && a.s > 1.5) a.n = Math.min(a.n, 2);
    if (a.k === 'proj' && a.n > 1 && !a.pattern) a.pattern = a.when === 'during' ? 'burst' : a.n <= 6 ? 'spread' : 'burst';
    a.st = st && !['wall', 'shield', 'heal'].includes(a.k) ? (st === 'heal' ? null : st) : ELEMENTS[a.el].st;
    if (st2 && st2 !== st) a.st2 = st2; if (a.k === 'feat' && (FEATS[a.form].field || FEATS[a.form].trap) && ['pull', 'knock', 'launch', 'root'].includes(a.st)) a.st = undefined;
    let d = (a.k === 'feat' ? FEATS[a.form].dmg : DMG[a.k] || 0) * share * crit * weak * noDmg * (passive && every === 0 ? 0.7 : passive ? 0.65 : 1);
    if (a.k === 'wreck' || a.k === 'rite') d /= Math.max(1, a.n) ** 0.4; if (a.k === 'shot') d /= Math.max(1, a.n) ** 0.66; if (a.k === 'combo') { const D = COMBOS.get(a.pid); d = d * 1.75 / ([...D.seq].filter((c) => HAND[c][0]).length + 1.4) * (D.end ? 0.82 : 1); cost += D.seq.length * 0.12; } if (a.k === 'proj' || a.k === 'strike') d /= a.n ** (a.k === 'proj' ? 0.78 : 0.62);
    if (a.flurry) d = d * 1.35 / (a.flurry + 1.6); else if (a.els && !['proj', 'spikes', 'strike'].includes(a.k)) d /= mixn ** 0.75;
    if (a.k === 'orbit' || a.k === 'summon' || a.k === 'feat' && a.form !== 'peel' && !FEATS[a.form].trap) d /= a.n ** 0.35;
    a.dmg = +(d * (a.s > 1.3 ? 1.12 : a.s < 0.8 ? 0.85 : 1)).toFixed(1);
    cost += (a.flurry ? 0.5 + a.flurry * 0.09 : 0) + (mixn - 1) * 0.35 + (a.k === 'feat' ? FEATS[a.form].cost + (a.n - 1) * (FEATS[a.form].each || 0.8) : COST[a.k]) * (a.k === 'build' ? BCOST[a.form] || 1 : 1) * (a.s > 1.3 ? 1.18 : 1) + (a.k === 'proj' || a.k === 'strike' ? Math.min(2.4, a.n * 0.12) : 0) + (a.homing ? 0.5 : 0) + (a.boom && a.k === 'proj' ? 0.7 : 0);
    for (const k of Object.keys(a)) if (a[k] === undefined || a[k] === null || a[k] === 0 && k !== 'dmg' && k !== 'color' && k !== 'pc') delete a[k];
  }
  let busy = 0; for (const a of acts) { if (busy && !steady.has(a.k)) a.wait = +busy.toFixed(2); if (a.wait0) { a.wait = a.wait0; delete a.wait0; continue; } if (a.k === 'build' && BUILD_LIFT.has(a.form) && acts.length > 1) busy += 0.9; if (a.k === 'combo') busy += comboTime(a.pid); else if (a.flurry) busy += a.flurry * 0.1 + 0.1; else if (a.k === 'proj' && a.n >= 8 && a.when !== 'during' && ['burst', 'gate'].includes(a.pattern)) busy += 1.1; } // a barrage finishes before the next part starts
  const cdr = (find('cdr') || {}).cdr || 1;
  let cd = clamp((0.7 + cost * 0.95) * (crit > 1 ? 1.35 : 1) * cdr, 0.9, 14);
  for (const a of acts) if (a.k === 'feat' && FEATS[a.form].cd) cd = Math.max(cd, FEATS[a.form].cd * (cdr < 1 ? 0.8 : 1)); if (trg === 'charge') cd *= 0.85;
  let dur = clamp(tim('dur') || (acts.some((a) => a.k === 'ride') ? 8 : 6), 1, 12);
  if (['hurt', 'jump', 'onhit', 'kill', 'low', 'block'].includes(trg)) cd = Math.max(cd, 2.5);
  const spec = { v: 1, text: String(text).slice(0, 240), trigger: trg, every, dur, cd: +cd.toFixed(1), el: el || (acts[0] || {}).el || 'phys', col, key: (find('key') || {}).key || null, moves: moves.map((m) => ({ ...m, at: undefined, pow: +m.pow.toFixed(2) })), acts };
  spec.name = nameOf(spec, heads, T);
  for (const a of acts) { const E = ELEMENTS[a.el]; if (!E.base) continue; a.xe = a.el; a.el = E.base; a.tr = E.tr; if (a.pc === undefined) { a.pc = E.col; a.pc2 = E.col2; } } if (ELEMENTS[spec.el].base) { spec.xe = spec.el; spec.el = ELEMENTS[spec.el].base; }
  const F0 = acts.find((a) => a.k === 'feat'); spec.style = F0 && !acts.some((a) => a.k === 'melee') ? FEATS[F0.form].style : acts.some((a) => a.k === 'melee' || a.k === 'combo') ? 'melee' : acts.some((a) => ['proj', 'beam', 'spray', 'chain', 'strike', 'wave', 'spikes', 'wreck', 'rite', 'shot'].includes(a.k) || a.k === 'build' && ['cage', 'maze'].includes(a.form)) ? 'ranged' : moves.length || acts.some((a) => a.k === 'grapple' || a.k === 'ride') ? 'move' : 'support';
  return spec;
}

const cap = (s) => s.replace(/_/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
const colName = (a, h = a && a.pc) => { if (!a || h === undefined) return ''; if (a.pc2 !== undefined && h === a.pc && a.pc2 !== h) return colName(a, a.pc2) + ' and ' + colName({ pc: h }); for (const [, p, w] of COLOURS) if (p.c === h) return w.replace(/_/g, ' '); for (const k in ALSO_COLOUR) if (ALSO_COLOUR[k] === h) return k; return ''; };
const KNOUN = { wreck: 'Wreck', rite: 'Spell', shot: 'Shot', combo: 'Combo', build: 'Build', melee: 'Strike', proj: 'Shot', beam: 'Beam', spray: 'Breath', chain: 'Arc', nova: 'Nova', strike: 'Storm', spikes: 'Spikes', zone: 'Field', tornado: 'Tornado', wave: 'Wave', wall: 'Wall', trap: 'Trap', summon: 'Pack', clone: 'Clones', shield: 'Shield', heal: 'Heal', grapple: 'Grapple', pull: 'Pull', push: 'Blast', orbit: 'Orbit', trail: 'Trail', aura: 'Aura', giant: 'Giant', invis: 'Cloak', power: 'Rage', ride: 'Ride', dance: 'Dance' };
const MNOUN = { dash: 'Dash', leap: 'Leap', blink: 'Blink', fly: 'Flight', roll: 'Roll', spin: 'Spin', slam: 'Slam', speed: 'Sprint', slide: 'Slide' };
function nameOf(spec, heads) {
  const a = spec.acts[0], hue = colName(spec.acts.find((x) => x.pc !== undefined)), noun = heads.find((h) => ['wpn', 'obj', 'veh', 'cre'].includes(h.c)), own = [...new Set(spec.acts.filter((x) => x.dmg && x.el !== 'phys').map((x) => x.el))], mix = (spec.acts.find((x) => x.els) || {}).els || (own.length > 1 ? own : null), adj = mix ? mix.length === 2 ? FUSE[[...mix].sort().join('+')] || ELEMENTS[mix[0]].adj + ' ' + ELEMENTS[mix[1]].name : 'Elemental' : ELEMENTS[spec.el].adj, FL = { punch: 'Fist', kick: 'Kick', stab: 'Stab', claw: 'Claw' };
  const parts = hue ? [cap(hue)] : [], pre = a && (WRECKS.get(a.pid) || SPELLS.get(a.pid) || SHOTS.get(a.pid) || COMBOS.get(a.pid)) || spec.moves[0] && spec.moves[0].pid && (MOVES.get(spec.moves[0].pid) || TRAVELS.get(spec.moves[0].pid)); if (pre) { const own = a && a.pid || spec.moves[0].pid, el = ELEMENTS[a && a.el !== pre.el && a.el !== 'phys' && !(pre.el === undefined && a.el === 'arcane') ? a.el : 'phys'].adj; return [...parts, ...(el && !title(own).includes(el) ? [el] : []), title(own)].join(' ').slice(0, 34); }
  let base = a && a.k === 'feat' ? (a.word && FEATS[a.form].arch && a.arch && a.word !== 'car' ? cap(a.word) + ' ' : '') + FEATS[a.form].name + (a.n > 1 && a.form === 'peel' ? 's' : '') : a && a.k === 'build' ? cap(BUILD_INFO[a.form] || title(a.form)) : noun ? cap(noun.t.w).replace(a && a.k === 'proj' && a.n >= 10 && !/ss$/.test(noun.t.w) ? /s$/ : /$^/, '') : a ? a.flurry ? FL[a.style] || 'Blade' : a.k === 'spikes' && a.form === 'under' ? 'Eruption' : KNOUN[a.k] : '';
  if (mix && adj) parts.push(adj); else if (adj && !base.toLowerCase().includes(ELEMENTS[spec.el].name.toLowerCase()) && !base.toLowerCase().includes(adj.toLowerCase())) parts.push(adj);
  if (base && !(a && a.k === 'nova' && spec.moves[0]?.m === 'slam' && !noun)) parts.push(base);
  if (spec.moves[0]) parts.push(spec.moves[0].tid ? TRIPS[spec.moves[0].tid].noun : MNOUN[spec.moves[0].m]);
  else if (noun && a && ['strike', 'orbit', 'wall', 'trap', 'beam', 'nova', 'wave'].includes(a.k)) parts.push(KNOUN[a.k]);
  if (a && (a.flurry > 5 || a.k === 'proj' && a.n >= 10 && !/barrage|gate/i.test(base))) parts.push('Barrage'); else if (a && a.flurry) parts.push('Combo'); else if (spec.acts.filter((x) => x.k === 'melee').length > 1) parts.push('Combo');
  return parts.slice(0, hue ? 5 : 4).join(' ').slice(0, 34) || 'Mystery Bolt';
}

const STYLE = { slash: 'swings', overhead: 'brings down', chop: 'chops with', smash: 'smashes with', stab: 'stabs with', thrust: 'thrusts', uppercut: 'uppercuts with', punch: 'punches', kick: 'kicks', claw: 'claws with', whip: 'whips', whirl: 'spins with', grind: 'grinds with', bash: 'bashes with' };
export function describe(spec) {
  if (spec.mods && !spec.acts.length && !spec.moves.length) return 'Always on. ' + listed(spec.mods.map((k) => PERKS[k].say)) + '.';
  const L = [], E = (a) => (a.els ? a.els.length > 3 ? 'elemental' : a.els.map((e) => ELEMENTS[e].name.toLowerCase()).join(a.els.length > 2 ? '-' : ' and ') : ELEMENTS[a.xe || a.el].name.toLowerCase());
  const FORM = { line: 'in a line', ring: 'in rings around you', fan: 'in a wide fan', cross: 'in four directions', spiral: 'in a spiral', cage: 'as a cage around the target', under: 'right under the target', field: 'all over the target area', zigzag: 'in a zigzag' };
  const nm = (a) => cap(/gate|unlimited/.test(a.word) || a.arch && MOVES.has(a.word) ? a.arch : a.word || a.arch || 'bolt').toLowerCase();
  const M = { dash: 'dashes forward', leap: 'leaps high', blink: 'teleports', fly: 'takes flight', roll: 'rolls', spin: 'spins', slam: 'slams the ground', speed: 'runs much faster', slide: 'slides fast' };
  const T = { press: '', charge: spec.acts.some((a) => a.form === 'ripany') ? '' : 'Hold to charge, release to unleash. ', passive: spec.every ? `Fires by itself every ${+spec.every.toFixed(1)} s. ` : 'Always on. ', toggle: 'Press to switch on and off. ', hurt: 'Triggers when you get hit. ', jump: 'Triggers when you jump. ', onhit: 'Every hit you land sets it off. ', block: 'Block a hit to set it off. ', kill: 'Triggers on a knockout. ', low: 'Triggers at low health. ' }[spec.trigger];
  const kept = spec.moves.filter((m) => ['passive', 'toggle'].includes(spec.trigger) && (!spec.every || lasting(m))), Z = [];
  for (const m of spec.moves) (kept.includes(m) ? Z : L).push((!M[m.m] ? MOVE_SAY(m) + (m.dir < 0 ? ', in reverse' : '') : m.dir < 0 && m.m !== 'speed' ? M[m.m].replace('forward', 'backward') : M[m.m]) + (m.hang ? ' and hangs in the air' : ''));
  const SHAPE = { ladder: 'a ladder you can climb', bridge: 'a bridge ahead of you', ramp: 'a ramp to run up', stairs: 'a flight of stairs', spiral: 'a spiral staircase', steps: 'floating steps into the sky', tower: 'a tower that lifts you to the top, with a ladder', pillar: 'a pillar that lifts you high', platform: 'a platform under your feet', pyramid: 'a pyramid with you on top', fort: 'a fort around you', castle: 'a castle around you', house: 'a house around you', dome: 'a dome over you', bunker: 'a bunker around you', tunnel: 'a covered tunnel', cage: 'a cage around the target', barricade: 'a low wall to hide behind', maze: 'a maze around the target', trampoline: 'a trampoline', boost: 'a row of boost pads', slide: 'a tall slide', treehouse: 'a tree house with a ladder', path: 'a path under your feet, even over thin air' }, MATN = { plank: 'wooden', wood: 'wooden', stone: 'stone', brick: 'brick', metal: 'metal', gold: 'gold', glass: 'glass', plaster: 'marble', candy: 'gingerbread' };
  let onHit = 0;
  for (const a of spec.acts) {
    const said = a.arch && a.word && !a.pid ? nm(a) : '', n = a.n > 1 ? a.n + ' ' : /[^s]s$/.test(said) && a.k === 'proj' && a.arch !== 'orb' ? '' : 'a '; const e = (!(a.xe && a.pc === ELEMENTS[a.xe].col) && colName(a) ? colName(a) + ' ' : '') + (a.el === 'phys' || said.includes(E(a)) ? '' : E(a) + ' ');
    const big = a.s >= 2 ? 'giant ' : a.s > 1.3 ? 'big ' : a.s < 0.8 ? 'tiny ' : '';
    const t = {
      feat: () => (FEAT_SAY[a.form] || FEATS[a.form].say)(a, big + e, said ? nm(a).replace(/s$/, '') : 'car'), wreck: () => WRECK_SAY(WRECKS.get(a.pid), a, big + e), rite: () => SPELL_SAY(SPELLS.get(a.pid), a, big + e), shot: () => SHOT_SAY(SHOTS.get(a.pid), a, big + e), combo: () => COMBO_SAY(COMBOS.get(a.pid), a, big + e),
      spikes: () => `drives ${big}${e}${a.arch ? nm(a).replace(/s$/, '') + 's' : ['fire', 'water', 'lightning', 'wind', 'plasma', 'smoke', 'sound'].includes(a.el) ? 'pillars' : 'spikes'} up from the ground ${FORM[a.form]}`,
      build: () => 'builds ' + (SHAPE[a.form] || (NEW_BUILDS.has(a.form) ? 'a ' + title(a.form).toLowerCase() : 'a wall')).replace(/^a (.*)/, (_, t) => 'a ' + big + (t.startsWith(e.trim()) ? '' : e) + (a.mat && !e.includes(a.mat) && !t.includes(MATN[a.mat] ?? a.mat) ? (MATN[a.mat] ?? a.mat) + ' ' : '') + t).replace(/^floating/, e + 'floating') + BUILD_SAY(a.form),
      melee: () => a.flurry ? `lands ${a.flurry} rapid ${big}${e}${{ punch: 'punches', kick: 'kicks', stab: 'stabs', claw: 'claw swipes' }[a.style] || 'hits'}${a.arch ? ' with a ' + nm(a) : ''} and a finisher` : `${STYLE[a.style] || 'swings'} ${a.arch ? 'a ' + big + e + nm(a) : 'with ' + big + (e || 'raw ') + 'force'}`,
      proj: () => `${a.pattern === 'gate' ? 'opens a barrage of' : a.ram ? 'sends' : 'launches'} ${n}${a.homing ? 'homing ' : ''}${a.bounce ? 'bouncing ' : ''}${big}${e}${a.arch === 'orb' ? 'bolt' : a.held ? 'shot' : nm(a)}${a.n > 1 && !nm(a).endsWith('s') ? 's' : ''}${a.boom ? ' that explode' + (a.n > 1 ? '' : 's') : ''}`,
      beam: () => `fires a ${big}${e}beam`, spray: () => `breathes ${e || 'force '}in a cone`, chain: () => `arcs ${e || 'lightning '}between targets`,
      nova: () => `bursts in a ${big}${e}explosion`, strike: () => `calls down ${a.n} ${big}${e}${a.arch ? nm(a).replace(/s$/, '') : 'strike'}${a.n > 1 ? 's' : ''}`,
      zone: () => a.pull ? `opens a ${big}${e}pull field` : `covers ground in a ${big}${e}field`, tornado: () => `sends out a ${big}${e}tornado`, wave: () => `sends a ${big}${e}wave along the ground`,
      wall: () => `raises a ${big}${e}wall`, trap: () => `plants ${n}${e}trap${a.n > 1 ? 's' : ''}`, summon: () => `summons ${n}${big}${e}${a.word && LEX.get(a.word)?.c === 'cre' ? nm(a).replace(/s$/, '') : 'ally'}${a.n > 1 ? ' allies' : ''}${a.shoots ? ' that attack from range' : ''}`,
      clone: () => `makes ${a.n} decoy${a.n > 1 ? 's' : ''}`, shield: () => `raises a ${e}shield`, heal: () => 'restores health', grapple: () => 'fires a hook and pulls you in', pull: () => 'drags enemies toward you', push: () => `blasts enemies away${e ? ' with ' + e.trim() : ''}`,
      orbit: () => `circles you with ${a.n * (a.els ? a.els.length : 1)} ${e}${a.arch === 'orb' ? 'orbs' : nm(a)}`, trail: () => `leaves a ${e || ''}trail`, aura: () => `surrounds you with ${e || 'force'}`.trim(), giant: () => 'makes you a giant', invis: () => 'turns you invisible', power: () => 'boosts your damage', ride: () => a.morph ? `turns you into a ${big}${e}${nm(a)}` : `puts you on a ${big}${e}${nm(a)}`, dance: () => 'makes you dance',
    }[a.k];
    const z = t(); if (a.when === 'hit') { onHit++; L.push((onHit > 1 ? '' : 'every hit ') + z.replace('around you', 'around them')); } else L.push(z);
  }
  const s = spec.acts.find((a) => a.dmg && a.st && !(a.k === 'feat' && a.el === 'phys') && (a.k !== 'build' || !['knock', 'launch'].includes(a.st))); const tr = spec.acts.find((a) => a.tr && a.dmg); if (s) L.push(s.k === 'build' ? (ST_LABEL[s.st] || s.st) + ' whoever touches it' : ST_LABEL[s.st] || s.st);
  if (tr) L.push(TRAITS[tr.tr]);
  const j = L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0] || '';
  const own = kept.map((m, i) => steadySay(m, Z[i])).map((t) => t.charAt(0).toUpperCase() + t.slice(1) + '.').join(' ');
  const out = ((kept.length && spec.every ? own + ' ' : '') + T + j.replace(/s that explodes/, 's that explode').charAt(0).toUpperCase() + j.slice(1) + (j ? '. ' : '') + (kept.length && !spec.every ? own : '')).trim().replace(/\b(\w+) (?=\1\b)/gi, '').replace(/ {2,}/g, ' ');
  if (spec.own) return describe({ ...spec, own: null }) + ' ' + spec.own.map((m) => steadySay(m, 'does its thing')).map((t) => t.charAt(0).toUpperCase() + t.slice(1) + '.').join(' ');
  if (spec.mods) return out + ' Also, ' + listed(spec.mods.map((k) => PERKS[k].say)).replace(/^./, (c) => c.toLowerCase()) + '.';
  return out.replace(/\ba (?=(?:(?:giant|big|tiny|homing|bouncing) )*\w*s\b(?<!ss|us)(?: that|,| and|\.))/g, '').replace(/\ba (?=[aeio])/g, 'an ');
}

const listed = (L) => { const t = L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]; return t.charAt(0).toUpperCase() + t.slice(1); };
const FEAT_SAY = {
  peel: (a, e) => (a.n > 1 ? `throws ${a.n} ${e}banana peels` : `throws a ${e}banana peel`) + `. Whoever steps on ${a.n > 1 ? 'one' : 'it'} slips and falls over`,
  orbital: (a, e) => `marks the target, then ${a.n > 1 ? a.n + ' ' + e + 'beams' : 'a ' + e + 'beam'} from orbit ${a.n > 1 ? 'cut' : 'cuts'} down through everything there`,
  skycar: (a, e, w) => (a.n > 1 ? `sends ${a.n} speeding ${e}${many(w)}` : `sends a speeding ${e}${w}`) + ' diving out of the sky, skidding on and blowing up',
  ramcar: (a, e, w) => (a.n > 1 ? `sends ${a.n} speeding ${e}${many(w)}` : `sends a speeding ${e}${w}`) + ' in from outside the map, straight through the target',
  drive: () => 'jumps on the nearest enemy, so you steer them, ram others with them and kick them away at the end', hurl: () => 'grabs the nearest enemy, lifts them over your head and throws them where you look, knocking over whoever they hit',
  rip: () => 'tears a piece out of the map and throws it, breaking whatever it lands on', ripput: () => 'tears a piece out of the map and slams it down in front of you as a wall to hide behind or climb', ripany: () => 'tears a piece out of the map. Tap to set it down as a wall, hold to throw it',
};
const BUILD_SAY = (f) => { const B = NEW_BUILDS.get(f); return !B ? '' : B.lift ? ' that carries you to the top' : { tower: ' in front of you', stair: ' to climb', bridge: ' ahead of you', ring: ' around you', row: ' in front of you', arch: ' to run through', pix: ' to hide behind', pads: { bounce: ' that throw you into the air', boost: ' that speed you up', mixed: ' that bounce and boost' }[B.args[2]] || ' to jump across' }[B.gen] || ' to stand on or hide behind'; };
const TOOL_SAY = { drop: ['drops', 'from the sky'], rise: ['drives', 'up out of the ground'], swing: ['swings', 'through everything'], ram: ['rams', 'straight through'], bore: ['drills down with', ''], beam: ['burns down with', ''], quake: ['cracks the ground with', ''], blast: ['sets off', ''], crush: ['crushes things between', ''], saw: ['cuts through with', ''] }, PAT_SAY = { line: 'in a line', twin: 'in two lines', zigzag: 'in a zigzag', snake: 'in a winding line', fan: 'in a fan', wedge: 'in an arrowhead', tunnel: 'boring a tunnel', uphill: 'climbing as it goes', rows: 'row by row', sweep: 'in a wide sweep', around: 'all around you', comet: 'racing in from far away', cross: 'in a cross', ring: 'in a ring', burst: 'in growing rings', spiral: 'spiralling outward', inward: 'spiralling inward', grid: 'in a grid', star: 'in a star', square: 'in a square', triangle: 'in a triangle', scatter: 'all over the place', pound: 'again and again on one spot', climb: 'from the ground to the roof', topple: 'from the roof to the ground', sides: 'from side to side', eight: 'in a figure of eight', heart: 'in a heart', pincer: 'closing in like a claw', bars: 'in stripes', corners: 'on every corner', ex: 'in a big X', checker: 'in a checkerboard', arrow: 'in the shape of an arrow', moon: 'in a crescent', rings: 'in three rings', braid: 'in two crossing lines', skipstone: 'in longer and longer jumps', rake: 'in three long scratches', hunt: 'following the target' }, FLING_SAY = { up: 'throws the rubble up', out: 'blows the rubble outward', in: 'sucks the rubble in', spin: 'whirls the rubble around', away: 'hurls the rubble ahead', back: 'pulls the rubble back', side: 'sweeps the rubble aside', float: 'makes the rubble float', drop: 'slams the rubble down' };
const plain = (x) => ({ candycane: 'candy cane', icecream: 'ice cream', rocketride: 'rocket', quad: 'beast', heli: 'helicopter', ufo: 'flying saucer', pan: 'frying pan', greataxe: 'great axe', plushie: 'plush toy', net: 'web' }[x] || cap(x).toLowerCase());
const WRECK_THING = { rise: 'pillars', beam: 'beams of light', quake: 'tremors', blast: 'blasts', crush: 'walls of rock', bore: 'drills', saw: 'saws', drop: 'boulders', swing: 'wrecking balls', ram: 'boulders' }, many = (s) => (/s$|^(fish|slime)$/.test(s) ? s : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : /ch$|sh$|x$/.test(s) ? s + 'es' : s + 's');
const WRECK_SAY = (D, a, e) => { const [v, z] = TOOL_SAY[D.tool]; return `${v} ${a.n} ${e}${a.arch ? many(plain(a.arch)) : WRECK_THING[D.tool]} ${z ? z + ' ' : ''}${PAT_SAY[D.pat]}, ${FLING_SAY[D.fling] || 'breaks what it hits'}`; };
const PATH_SAY = { helix: 'in a spinning spiral', snake: 'in a snaking line', pinwheel: 'out in a pinwheel', halo: 'around you, then at the target', rain: 'raining down on the target', converge: 'closing in from every side', fountain: 'up and over like a fountain', curtain: 'in a wide row', sidesweep: 'sweeping in from the side', orbitin: 'circling closer and closer', loop: 'out and around in a loop', infinity: 'in a figure of eight', steps: 'in rising steps', vee: 'in a V', cross: 'in four directions', scissor: 'crossing from both sides', dive: 'up, then diving at the target', pillar: 'in a stack that falls over', bloom: 'opening like a flower', clock: 'turning like clock hands', mortar: 'in high arcs', weave: 'weaving past each other', comet: 'over your shoulder from the sky', swarm: 'in a wild swarm', spiralout: 'one by one in a spiral', gate: 'out of a floating ring', pendulum: 'swinging side to side', hop: 'hopping along the ground', geyser: 'up from under the target', star: 'tracing a star', box: 'tracing a square', whip: 'cracking around like a whip', tube: 'in a wide tube', lasso: 'as a lasso that tightens', yoyo: 'out and back like a yo-yo', crown: 'dropping like a crown', drill: 'in a tight drill', tide: 'in a rolling tide' }, END_SAY = { boom: ' that explode', pool: ', leaving a pool', spikes: ', ending in spikes', ring: ', ending in a blast', bolt: ', ending in a strike from above', hole: ', ending in a black hole', twister: ', ending in a tornado', wall: ', ending in a wall', cage: ', ending in a cage of spikes' };
const SPELL_SAY = (D, a, e) => { const w = a.arch && a.arch !== 'orb' ? plain(a.arch) : 'bolt', b = D.end === 'boom'; return `sends ${a.n > 1 ? a.n : 'a'} ${e}${a.n > 1 ? many(w) : w}${b ? (a.n > 1 ? END_SAY.boom : ' that explodes') : ''} ${PATH_SAY[D.path]}${b ? '' : END_SAY[D.end] || ''}`; };
const POSE_SAY = { flip: 'front flip', flip2: 'double front flip', flip3: 'triple front flip', back: 'backflip', back2: 'double backflip', twist: 'full twist', twist2: 'double twist', twist4: 'whirling spin', cart: 'cartwheel', cart2: 'double cartwheel', cartl: 'reverse cartwheel', cork: 'corkscrew', cork2: 'double corkscrew', barrel: 'barrel roll', back3: 'triple backflip', twist3: 'triple twist', barrel2: 'double barrel roll', layback: 'backward lean', layout: 'headfirst dive', hand: 'handspring', lean: 'hard lean' }, TRACK_SAY = { dart: 'darts forward', lunge: 'lunges', hop: 'hops forward', bound: 'bounds up and forward', vault: 'vaults over what is ahead', tower: 'shoots straight up', skim: 'skims along the ground', charge: 'charges a long way', zig: 'zigzags forward', zag: 'zigzags very fast', left: 'slips to the left', right: 'slips to the right', hook: 'curves in from the right', arc: 'swings round in an arc', ringrun: 'runs a full circle', retreat: 'slides back out of reach', backjump: 'jumps back', feint: 'fakes a step back, then darts in', skip: 'skips three times', pounce: 'pounces', dive: 'jumps and dives down', hang: 'rises, hangs in the air and drops', swoop: 'swoops down and up again', corkup: 'spirals upward', airsteps: 'climbs three steps of thin air', sling: 'pulls back, then slings forward', stutter: 'moves in four quick stops', crossover: 'crosses from side to side', square: 'moves in a square', triangle: 'moves in a triangle', drop: 'jumps and stamps down', rocket: 'blasts high into the air', glide: 'jumps and glides', backloop: 'loops back over and strikes forward', pogo: 'bounces twice, higher each time', comet: 'arcs up and crashes down ahead', drift: 'drifts around a corner', creep: 'glides backward', blinkstep: 'flashes forward twice', ricochet: 'bounces from side to side', hover: 'floats up and drifts', roundabout: 'circles once, then shoots forward', ramp: 'runs up and takes off', plunge: 'rises high and plunges', sidehop: 'hops right, then left', stall: 'jumps, stalls and strikes', slalom: 'weaves forward in wide turns', thereback: 'darts in and straight back out', flyby: 'swoops over the target and lands behind it', stomps: 'stamps forward three times', bunny: 'races ahead in quick little hops', eight: 'runs a figure of eight', juke: 'fakes a sidestep, then bursts ahead', backroll: 'tumbles backward along the ground', cannon: 'is shot in a long high arc', wallkick: 'pushes off backward, then springs up and ahead', hurdle: 'clears three hurdles in a row', spiralin: 'circles closer and closer', teacup: 'whirls ahead in small circles' };
const MOVE_SAY = (m) => { if (m.tid) return TRIPS[m.tid].say + (m.look ? `, shaped like a ${plain(m.look === 'orb' ? 'bubble' : m.look)}` : '') + (m.tune ? { fast: ', extra fast', long: ', for longer', high: ', extra high', strong: ', with extra power' }[m.tune] : ''); const M = MOVES.get(m.pid); return M ? TRACK_SAY[M.path] + (M.pose ? ' with a ' + POSE_SAY[M.pose] : '') : 'moves'; };
const SHOT_SAY = (D, a, e) => { const w = a.arch && a.arch !== 'orb' ? plain(a.arch) : 'bolt', F = FLY[D.path], m = a.n > 1, one = F.say.replace(/^(\w+)/, (v) => (m && !F.n ? v.replace(/(sh|ch)es$/, '$1').replace(/ies$/, 'y').replace(/s$/, '') : v)).replace(/then (\w+?)s\b/, (t, v) => (m && !F.n ? 'then ' + v : t)); return `fires ${m ? a.n + ' ' : 'a '}${e}${m ? many(w) : w} that ${m || !F.n ? one : F.say}${{ boom: m ? ' and explode' : ' and explodes', pool: ', leaving a pool', hole: ', leaving a black hole', spikes: ', driving up spikes', ring: ', ending in a blast', bolt: ', calling a strike from above', twister: ', leaving a tornado', cage: ', caging whoever is there', arc: ', arcing on to others' }[D.end] || ''}`; };
const HAND_SAY = { s: 'slash', o: 'chop', u: 'uppercut', t: 'thrust', b: 'stab', w: 'spin', k: 'kick', p: 'punch', c: 'claw swipe', h: 'lash', m: 'smash', f: 'step in', r: 'step back', j: 'jump', l: 'sidestep', d: 'pause' }, FINISH_SAY = { boom: 'an explosion', spikes: 'a line of spikes', ring: 'a ring of spikes', wave: 'a wave', bolt: 'a strike from above', twister: 'a tornado', pool: 'a pool', shot: 'a shot', fan: 'three shots', gust: 'a blast of force', yank: 'a pull', arc: 'an arc between enemies', mine: 'a mine at your feet', cage: 'a cage of spikes' };
const COMBO_SAY = (D, a, e) => `strikes in a row${a.arch ? ' with a ' + e + plain(a.arch) : e ? ' with ' + e.trim() : ''}: ${listed([...D.seq].map((c) => HAND_SAY[c])).toLowerCase()}${D.end ? ', ending in ' + FINISH_SAY[D.end] : ''}`;
export { PATH_SAY, PAT_SAY, TRACK_SAY };

// Prompts for bots, hints and the "surprise me" button.
export const EXAMPLES = ['dashing with a fire trail', 'driving an ice car always and freeze people touching it', 'leap and create fire ball projectiles while I fly', 'fire sword that gains charge while I hold and does a super hit when I release', 'grappling hook that pulls me with a boost', '20 lightning spawn spell', 'throw a giant exploding piano', 'sword strike swipe dash', 'summon 3 ice wolves', 'homing fireworks burst', 'ground slam with ice spikes wave', 'arrow barrage', 'fire and ice punch barrage', 'ice spikes erupt from the ground', 'fire punch then ice kick then lightning uppercut', 'laser eyes beam', 'black hole that sucks enemies in', 'spinning axe tornado', 'turn into a polar bear', 'orbit 6 flaming swords around me', 'meteor shower', 'snow breath that slows', 'teleport then explode with shadow', 'rocket boots flight dropping bombs', 'whip that pulls and shocks', 'ice wall', 'boomerang candy cane', 'giant hammer smash shockwave', 'machine gun snowballs', 'poison trail always', 'thunder spear throw', 'when hit explode with frost', 'ride a dragon that breathes fire', 'scythe slash that steals life'];
const pick = (a, r) => a[Math.floor(r() * a.length)];
const POOL = {
  el: ['fire', 'ice', 'lightning', 'snow', 'shadow', 'poison', 'crystal', 'plasma', 'lava', 'wind', 'candy', 'gravity', 'confetti', 'light', 'water'],
  mel: ['sword', 'katana', 'axe', 'giant hammer', 'scythe', 'spear', 'candy cane', 'chainsaw', 'frying pan', 'guitar', 'claws', 'trident', 'flail', 'greatsword', 'whip', 'boxing gloves', 'halberd', 'shovel'],
  obj: ['piano', 'snowball', 'gift', 'anvil', 'bomb', 'pumpkin', 'pizza', 'cactus', 'boulder', 'skull', 'firework', 'missile', 'chicken', 'shuriken', 'christmas tree', 'cake', 'toilet', 'icicle', 'star', 'barrel'],
  cre: ['wolves', 'penguins', 'snowmen', 'skeletons', 'bats', 'bees', 'ghosts', 'spiders', 'golem', 'elves', 'turret'],
  ride: ['car', 'sled', 'motorbike', 'polar bear', 'reindeer', 'snowboard', 'tank', 'horse', 'shopping cart'],
  mv: ['dash', 'leap', 'backflip', 'teleport', 'roll', 'ground pound', 'slide'],
};
/** Something from the 5,300 item pack. Elements get a weapon or thing to go with them. course: only moves and builds to climb. */
export function packPrompt(r = Math.random, course) {
  const S = pick(PACK.filter((x) => (course ? ['travel', 'travel', 'move', 'build'] : ['element', 'wreck', 'spell', 'shot', 'combo', 'move', 'build', 'travel']).includes(x.kind)), r), t = pick(S.list, r); return S.kind === 'element' ? `${t} ${pick(pick([POOL.mel, POOL.obj, ['punch barrage', 'beam', 'nova', 'tornado', 'orbit', 'wave', 'breath']], r), r)}` : t;
}
export function randomPrompt(r = Math.random, kind) {
  if (!kind && r() < 0.35) return packPrompt(r);
  if (!kind && r() < 0.5) return pick(ALL_IDEAS, r);
  const e = pick(POOL.el, r), k = kind || pick(['mel', 'mel', 'dashmel', 'obj', 'obj', 'rain', 'cre', 'mv', 'mvshoot', 'beam', 'charge', 'nova', 'ride', 'orbit', 'wave', 'barrage', 'spikes', 'mix', 'misc'], r);
  switch (k) {
    case 'mel': return `${e} ${pick(POOL.mel, r)} ${pick(['slash', 'smash', 'spin', 'strike with knockback', 'uppercut'], r)}`;
    case 'dashmel': return `${pick(['dash', 'leap', 'slide'], r)} with a ${e} ${pick(POOL.mel, r)} slash`;
    case 'obj': return `throw ${pick(['3 ', '5 ', 'a giant ', 'a homing ', 'an exploding ', 'bouncing '], r)}${e} ${pick(POOL.obj, r)}`;
    case 'rain': return `rain ${pick([6, 8, 12, 20], r)} ${e} ${pick(POOL.obj, r)}s`;
    case 'cre': return `summon 3 ${e} ${pick(POOL.cre, r)}`;
    case 'mv': return `${pick(POOL.mv, r)} with a ${e} trail`;
    case 'travel': return pick(PACK.find((x) => x.kind === 'travel').list, r);
    case 'mvshoot': return `leap and shoot ${e} ${pick(POOL.obj, r)}s while I fly`;
    case 'beam': return `${pick(['giant ', 'long ', ''], r)}${e} ${pick(['laser beam', 'breath', 'laser eyes'], r)}`;
    case 'charge': return `hold to charge a ${e} ${pick(POOL.mel, r)} super hit when I release`;
    case 'nova': return `${e} ${pick(['explosion around me', 'ground slam', 'nova', 'tornado', 'shockwave'], r)}`;
    case 'ride': return `drive a ${e} ${pick(POOL.ride, r)} always with a ${e} trail`;
    case 'orbit': return `${pick([4, 5, 6], r)} ${e} ${pick(POOL.mel.slice(0, 4), r)}s orbit around me`;
    case 'wave': return `${e} ${pick(['tidal wave', 'ice spikes wave', 'avalanche', 'fissure'], r)}`;
    case 'barrage': return `${e} ${pick(['punch', 'kick', 'arrow', 'dagger', 'sword', 'missile', 'spear', 'snowball'], r)} barrage`;
    case 'spikes': return `${pick(['ice', 'earth', 'crystal', 'lava', 'shadow', 'metal', 'candy'], r)} spikes ${pick(['erupt from the ground', 'in a ring around me', 'cage', 'in a zigzag line', 'from the ground under them', 'forest'], r)}`;
    case 'mix': return `${e} and ${pick(POOL.el.filter((x) => x !== e), r)} ${pick(['punch combo', 'beam', 'tornado', 'explosion', 'ground spikes', 'arrow barrage', 'sword flurry', 'tidal wave'], r)}`;
    default: return pick(EXAMPLES, r);
  }
}
