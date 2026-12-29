// The four languages. The game itself is written in English; whatever is put on the screen is looked up here and shown in the chosen language,
// so a change of language shows at once and never touches the match. In a match only codes, ids and English texts travel, and everyone sees their own language.
import { SCREENS } from './screens.js';
import { GAMES, POWER_TEXT, START_TEXT, LOOKS } from './games.js';
import { HELP } from './help.js';
import { FACTS, ARCH } from './facts.js';
import { WORDS } from './words.js';
import { LOCAL_IDEAS } from './ideas.js';
import { read } from './read.js';
import { MODES } from '../sim/modes.js';
import { POWERS } from '../sim/powers.js';
import { STARTERS } from '../forge/starters.js';
import { describe, forge, tokenize } from '../forge/forge.js';
export const LANGS = { ru: 'Русский', en: 'English', ar: 'العربية', es: 'Español' };
const COL = { en: 1, ru: 2, es: 3, ar: 4 }, T = { ru: 0, es: 1, ar: 2 }, digits = (t) => t.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); // one kind of digits everywhere, as the clock and the scores use them
let now = 'en', chosen = 'auto'; const heard = new Set();
export const lang = () => now, choice = () => chosen, local = () => now !== 'en', onLang = (f) => heard.add(f);

// ───── texts ─────
const books = {}, HOLE = /\{(=?)(\w)\}/g, esc = (s) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
function book(l) {
  if (books[l]) return books[l]; const exact = new Map(), rules = [];
  for (const r of SCREENS) { const to = digits(r[COL[l]]); if (!r[1].includes('{')) { exact.set(r[1].trim(), to.trim()); continue; } const keys = [], rx = r[1].split(/(\{=?\w\})/).map((p) => { const m = /^\{(=?)(\w)\}$/.exec(p); if (!m) return esc(p); keys.push([m[2], !m[1]]); return r[0].startsWith('name.') ? '(\\d+)' : '(.+?)'; }).join('').trim(); rules.push({ rx: new RegExp(`^${rx}$`), keys, to: to.trim(), n: r[1].replace(HOLE, '').length }); }
  for (const id in MODES) { const g = GAMES[id][T[l]]; [MODES[id].name, MODES[id].goal, MODES[id].tip].forEach((t, i) => exact.set(t, digits(g[i]))); }
  for (const id in POWERS) { const g = POWER_TEXT[id][T[l]]; if (!exact.has(POWERS[id].name)) exact.set(POWERS[id].name, g[0]); if (POWERS[id].say) exact.set(POWERS[id].say, digits(g[1])); }
  rules.sort((a, b) => b.n - a.n); return (books[l] = { exact, rules, seen: new Map() });
}
/** A text of the game in the chosen language. Anything that is not one, such as a name, comes back as it is. */
export function tr(text, l = now) {
  if (l === 'en' || !/[A-Za-z]/.test(text)) return text; const t = text.trim(), B = book(l); let to = B.exact.get(t) ?? B.seen.get(t);
  if (to === undefined) { for (const r of B.rules) { const m = r.rx.exec(t); if (!m) continue; const v = {}; r.keys.forEach(([k, deep], i) => { const whole = deep && tr(m[i + 1], l); v[k] = deep ? whole !== m[i + 1] ? whole : m[i + 1].split(', ').map((x) => tr(x, l)).join(', ') : apart(name(m[i + 1], l)); }); to = r.to.replace(HOLE, (_, e, k) => v[k]); break; } to ??= t; if (B.seen.size > 3000) B.seen.clear(); B.seen.set(t, to); }
  return to === t ? text : text.replace(t, () => to);
}
/** Player, Player 2, Bot 3 and Dummy are the only names that belong to the game. */
const apart = (n) => (/^[\d ./%:]*$/.test(n) ? n : `\u2068${n}\u2069`); // a name keeps its own direction and never mixes with the words around it
const name = (n, l) => (/^(?:Player|Bot)(?: \d+)?$|^Dummy$|^You$/.test(n) ? tr(n, l) : n);

// ───── what is on the screen ─────
const said = new WeakMap(), alive = new WeakMap(), aliveAttr = new WeakMap(), ATTR = ['title', 'aria-label', 'placeholder'], fixed = (e) => !e || e.closest('[translate=no],script,style,textarea');
function text(n) { const f = alive.get(n); if (f) { const v = f(); if (n.data !== v) n.data = v; return; } const r = said.get(n); let src = n.data; if (r) { if (r.to === src && r.l === now) return; if (r.to === src) src = r.src; } else if (now === 'en') return; if (fixed(n.parentElement)) return; const to = tr(src); said.set(n, { src, to, l: now }); if (n.data !== to) n.data = to; }
function attrs(e) { const F = aliveAttr.get(e); if (F) for (const a in F) { const v = F[a](); if (e.getAttribute(a) !== v) e.setAttribute(a, v); } for (const a of ATTR) { if (F && F[a]) continue; let src = e.getAttribute(a); if (!src) continue; let M = said.get(e); const r = M && M[a]; if (r) { if (r.to === src && r.l === now) continue; if (r.to === src) src = r.src; } else if (now === 'en') continue; if (a !== 'aria-label' && a !== 'placeholder' && fixed(e)) continue; const to = tr(src); if (!M) said.set(e, (M = {})); M[a] = { src, to, l: now }; if (e.getAttribute(a) !== to) e.setAttribute(a, to); } }
function walk(root) { if (root.nodeType === 3) return text(root); if (root.nodeType !== 1) return; attrs(root); const w = document.createTreeWalker(root, 5); for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? text(n) : attrs(n); }
/** A piece of text that knows how to say itself again in another language. */
export const live = (f) => { const n = document.createTextNode(f()); alive.set(n, f); return n; };
export const liveAttr = (e, a, f) => { const M = aliveAttr.get(e) || {}; M[a] = f; aliveAttr.set(e, M); e.setAttribute(a, f()); };
/** A name of a person or something they typed: never translated, and it keeps its own direction of writing. */
export const raw = (t) => { const e = document.createElement('bdi'); e.setAttribute('translate', 'no'); e.textContent = name(t, now); if (/^(?:Player|Bot)(?: \d+)?$|^Dummy$/.test(t)) e.replaceChildren(live(() => name(t, now))); return e; };

const auto = () => { const iu = globalThis.IUArena; if (iu && LANGS[iu.language]) return iu.language; for (const q of (globalThis.navigator && (navigator.languages || [navigator.language])) || []) { const c = String(q).slice(0, 2).toLowerCase(); if (LANGS[c]) return c; } return 'en'; };
/** auto, ru, en, ar or es. Shows at once; nothing is loaded again. */
export function setLang(c) { /* the choice itself is saved by whoever asked for the change */ chosen = LANGS[c] ? c : 'auto'; const l = LANGS[c] ? c : auto(), d = document.documentElement; now = l; d.lang = l; d.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = tr('Midnight Forge'); walk(document.body); for (const f of heard) f(l); }
export function startLang(c) { setLang(c); new MutationObserver((L) => { for (const m of L) { if (m.type === 'childList') for (const n of m.addedNodes) { if (n.isConnected) walk(n); } else if (m.type === 'characterData') text(m.target); else attrs(m.target); } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); }
export const texts = (k) => { const r = SCREENS.find((q) => q[0] === k); return digits(r[COL[now]]); };
export const help = () => (now === 'en' ? null : HELP[now].map((r) => r.map(digits)));
/** Outfits: the label (no index) or one choice. */
export const lookText = (k, i, en) => { if (now === 'en') return en; const [a, b] = LOOKS[k][T[now]].split(': '); return i === undefined ? a : b.split(', ')[i]; };

// ───── abilities ─────
const fact = (k) => FACTS[k] && FACTS[k][T[now]], word = (() => { let M = null; return (w) => { M ||= new Map(WORDS.map((r) => [r[0], r])); const r = M.get(w) || M.get(String(w).replace(/_/g, ' ')) || M.get(String(w).replace(/s$/, '')); return r && r[T[now] + 1][0]; }; })(), up = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const thing = (a) => (a.k === 'feat' ? fact('f.' + a.form) : a.k === 'build' ? built(a.form) : null) || !a.pid && a.arch && !(a.arch === 'orb' && a.k === 'proj') && (word(a.word) || word(ARCH[a.arch] || a.arch)) || null;
/** Names of the builds in the library end in what they are: smiley wall, log bridge. What stands before it is said too, if there is a word for it. */
const KINDS = [[/wall|curtain|rampart|fence|hurdles|hedge/, 'wall'], [/bridge|walk|pier|gangway|aqueduct|runway|causeway/, 'bridge'], [/stairs|steps|stair|escalator/, 'stairs'], [/slide|chute|luge/, 'slide'], [/tree|willow|palm|pine|spruce|bonsai|acacia/, 'tree'], [/sign/, 'sign'], [/statue|colossus|chess/, 'statue'], [/tunnel/, 'tunnel'], [/arch|gate|hoop/, 'arch'], [/dome|igloo|cupola|hut|grotto/, 'dome'], [/pyramid|ziggurat|temple/, 'pyramid'], [/tower|spire|keep|turret|perch|mast|column|chimney|obelisk/, 'tower'], [/fort|bastion|castle|stockade/, 'fort'], [/ring|circle|corral|arena|colosseum|yard/, 'ring'], [/bounce|trampoline/, 'trampoline'], [/pads|posts|islands|grid|floes|lilies/, 'pads'], [/turbo|boost|speed/, 'boost'], [/platform|stand|scaffold|shelves|podium/, 'platform'], [/tent|house|yurt|pavilion|shelter|room/, 'house']];
const built = (f) => { if (fact('b.' + f)) return fact('b.' + f); const k = (KINDS.find(([x]) => x.test(f.split('_').slice(-1)[0])) || KINDS.find(([x]) => x.test(f)) || [0, 'thing'])[1], w = f.split('_').filter((x) => x !== k && x !== 'big').map((x) => word(x)).filter(Boolean); return fact('b.' + k) + (w.length ? ': ' + w.at(-1) : ''); };
const way = (m) => (m.m === 'trip' ? (fact('j.' + m.tid) || fact('m.trip')) + (m.look && word(m.look) ? ` (${word(m.look)})` : '') : m.pid ? fact('m.trick') : fact('m.' + m.m) || fact('m.trip'));
const act = (a) => (a.k === 'melee' && fact('y.' + a.style)) || fact('k.' + a.k);
const el = (a) => (a.els ? a.els : a.el && a.el !== 'phys' ? [a.el] : []).map((e) => fact('e.' + e)).filter(Boolean).join(' + ');
/** A short name: the thing, its element and the first move. */
export function abilityName(s) {
  if (now === 'en' || !s) return s ? s.name : ''; if (s.starter) return START_TEXT[s.starter][T[now]][0]; if (s.mods && !s.acts.length && !s.moves.length) return fact('p.' + s.mods[0]);
  const a = s.acts[0], P = []; if (a) { const t = up(thing(a) || act(a) || fact('x.random')), e = el(a); P.push(e && !t.toLowerCase().includes(e) ? `${t} · ${e}` : t); } if (s.moves[0]) P[s.moves[0].m === 'trip' ? 'unshift' : 'push'](up(way(s.moves[0]))); return P.slice(0, 2).join(' + ') || fact('x.random');
}
/** What it does, as short facts. */
export function abilitySay(s) {
  if (now === 'en') return s.starter ? s.say : describe(s); if (s.starter) return START_TEXT[s.starter][T[now]][1]; const L = []; if (s.trigger === 'passive' && !s.every) L.push(fact('x.always'));
  for (const m of s.moves) L.push(way(m)); for (const a of s.acts) { const t = thing(a), kind = act(a), X = [el(a), a.s >= 2 ? fact('x.giant') : a.s > 1.3 ? fact('x.big') : a.s < 0.8 ? fact('x.tiny') : '', a.homing && fact('x.homing'), a.bounce && fact('x.bounce'), a.boom && fact('x.boom'), a.when === 'hit' && fact('x.onhit')].filter(Boolean), n = a.n > 1 && a.k !== 'build' ? ` ×${a.n}` : ''; L.push((a.k === 'feat' && t ? t : t ? `${kind}: ${t}` : kind || fact('x.random')) + n + (X.length ? ` (${X.join(', ')})` : '')); }
  const st = new Set(s.acts.filter((a) => a.dmg && a.st).map((a) => fact('s.' + a.st))), tr0 = new Set(s.acts.filter((a) => a.tr && a.dmg).map((a) => fact('t.' + a.tr))); for (const x of [...st, ...tr0]) if (x) L.push(up(x)); for (const m of s.mods || []) L.push(fact('p.' + m)); if (s.own) for (const m of s.own) L.push(way(m)); return [...new Set(L.filter(Boolean))].join('. ') + '.';
}
/** The plain word for a thing in the chosen language. */
export const ball = () => (now === 'en' ? 'ball' : word('ball'));
/** The library in the chosen language: every entry goes by what it does, and entries that would read the same are shown once. */
const shelves = {};
export const shelf = (kind, list) => (!kind ? ideas() : (shelves[now + kind] ||= (() => { const seen = new Set(), L = []; for (const en of list) { const e = kind === 'element', s = forge(e ? en + ' ball' : en), a = s.acts[0], t = e ? `${up(el(a) || fact('x.random'))}: ${fact('s.' + a.st) || fact('t.' + a.tr)}` : abilityName(s), d = e ? up(fact('t.' + a.tr) || '') : abilitySay(s), id = t + '|' + d; if (!t || seen.has(id)) continue; seen.add(id); L.push({ t, d, en }); } return L; })()));

// ───── what players type ─────
const known = (w) => { const t = tokenize(w); return t.length > 0 && t[0].c !== 'unk'; };
const phrases = new Map(); /** A text picked from the library stands for exactly the ability it was picked for. */
export const keep = (t, en) => { phrases.delete(t); phrases.set(t, en); };
const typed = (t) => tokenize(t).filter((k) => k.c !== 'neg'), english = (t) => { const T = typed(t); return T.length > 0 && T.every((k) => k.c !== 'unk' && (!k.typed || !k.w || k.typed === k.w || known(k.typed))); };
/** What was typed, in the words of the forge, and what became of every word. l: the language it was typed in. */
export function understand(t, l = now) {
  for (const [p, en] of [...phrases].reverse()) { const i = t.indexOf(p); if (i < 0) continue; const a = t.slice(0, i).trim(), b = t.slice(i + p.length).trim(), A = a && understand(a, l), B = b && understand(b, l); return { en: [A && A.en, en, B && B.en].filter(Boolean).join(' '), parts: [...((A && A.parts) || []), { w: p, c: (tokenize(en).find((k) => k.c !== 'unk') || {}).c || 'act', label: en }, ...((B && B.parts) || [])] }; }
  if (l === 'es' && !/[ñáéíóúü¿¡]/i.test(t) && english(t)) return { en: t, parts: null }; const q = read(t, l, known); return { en: q.parts ? q.en || 'magic' : t, parts: q.parts && q.parts.map((p) => ({ w: p.w, c: p.en ? (tokenize(p.en)[0] || {}).c || 'mod' : 'unk', label: p.en })) }; }
/** Ready-made ideas in the chosen language, or null in English. */
export const ideas = () => (now === 'en' ? null : LOCAL_IDEAS.map((r) => ({ t: r[T[now] + 1], en: r[0] })));
