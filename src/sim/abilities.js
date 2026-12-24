// Runs ability specs. The caster's own machine drives the timeline and decides hits and destruction;
// everyone else replays the same events, so visuals match without waiting on the network.
import { V, clamp, damp, dampA, rng, fwd, smooth } from './util.js';
import { G } from './groups.js';
import { ELEMENTS } from '../forge/elements.js';
import { raise, dropPiece, gapTo, pathTile, BUILDS } from './builds.js';
import { shotMakers } from './shots.js';
import { packMakers, startPath, trait, trackTime, unfold } from './pack-acts.js';
import { TRIPS, startTrip, steadyMove, lasting, tripTime, travelMakers } from './travel.js';
import { featMakers, prepare } from './feats.js';

export const MOVE = { dash: [0.24, 27], leap: [4, 0], blink: [0, 9], fly: [5, 0], roll: [0.5, 14], spin: [0.8, 0], slam: [3, 0], speed: [0, 0], slide: [0.85, 18], dance: [2.4, 0], grapple: [1.5, 27], path: [0.6, 0], trip: [3, 0] };
const KB = { melee: 8, proj: 6, beam: 1, spray: 1.4, chain: 5, nova: 11.5, strike: 8, zone: 0.6, tornado: 6, wave: 10.5, trap: 12, orbit: 6.5, ride: 12, aura: 1, trail: 0.5, push: 14, pull: -11, spikes: 9, build: 8, wreck: 8, rite: 5 };
const HEAVY = new Set(['smash', 'overhead', 'uppercut', 'kick', 'bash', 'chop']);
const FLURRY = 0.1, FLURRY_STYLE = { punch: ['punch', 'punchL'], kick: ['kick', 'punchL', 'kick', 'punch'], slash: ['slash', 'overhead', 'slash', 'uppercut'], stab: ['stab', 'thrust'], thrust: ['thrust', 'stab'], claw: ['claw', 'slash'], hit: ['punch', 'punchL', 'kick'] };
export const REACH = { dagger: 1.7, claws: 1.8, gauntlet: 1.8, greatsword: 3.1, greataxe: 3, spear: 3.4, trident: 3.3, whip: 4.6, flail: 3, scythe: 3, katana: 2.6, sword: 2.5, saber: 2.6, staff: 2.6 };
const GRAV = { orb: 2, arrow: 6, bullet: 0, missile: 0, crescent: 0, meteor: 6, firework: 0, boomerang: 0, shuriken: 3, icicle: 5, star: 4, crystal: 5, card: 2, feather: 1 };
const SPEED = { orb: 27, arrow: 44, bullet: 62, missile: 24, crescent: 24, firework: 25, boomerang: 22, shuriken: 38, icicle: 32, star: 30, crystal: 30, card: 36 };
const t1 = V(), t2 = V(), t3 = V(), UP = V(0, 1, 0);
const arr = (v) => [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100];
import { shove } from './fields.js';
import { FEATS } from '../forge/feat-words.js';
const nid = (w, p) => p.id + '.' + (w.eid++);
const groundAt = (w, x, y, z, len = 14) => { const h = w.ray({ x, y, z }, { x: 0, y: -1, z: 0 }, len, G.qStatic); return h ? y - h.d : null; };

function aimOf(w, p) {
  const o = p.eye(), d = fwd(p.aimYaw, p.aimPitch), tg = w.target(p, o, d, 42, p.assist ?? 0.955);
  const h = w.ray(o, d, 42, G.qSolid); const m = o.clone().addScaledVector(d, h ? h.d : 30);
  if (tg) { const T = tg.pos.clone(); T.y += 0.95 * tg.scale; m.copy(T); d.copy(T).sub(o).normalize(); }
  return { o, d, m, tg };
}

// ───────────── casting ─────────────
const longHit = (p, s) => p.mods.charge && s.trigger === 'press' && !s.moves.length && s.acts.some((a) => a.k === 'melee'); // "every hit can be charged"
export function castStart(w, p, i, auto, at) {
  const s = p.specs[i]; if (!s || p.held || p.drv || p.hp <= 0 || p.rag || p.st.freeze || p.st.stun || !(w.live || w.sandbox)) return false;
  if (w.mode && w.mode.noAbilities) return false;
  if (!auto && ['passive', 'hurt', 'jump', 'onhit', 'kill', 'low', 'block'].includes(s.trigger)) return false;
  if (!auto && p.mv && p.mv.type === 'trip' && p.mv.slot === i && s.moves.length) { if (p.mv.t > 0.35 && !p.mv.T.brief) p.stopMove(); return false; } // press again to get off
  if (!auto && p.mv && p.mv.type === 'feat') { if (p.mv.slot === i && p.mv.t > 0.3) p.stopMove(); return false; }
  if (s.trigger === 'toggle' && !auto) { p.toggled = p.toggled || {}; p.toggled[i] = !p.toggled[i]; if (!p.toggled[i]) for (const q of p.inst.filter((x) => x.slot === i)) stopInstance(w, p, q); return true; }
  if (p.cd[i] > 0 || p.mv && !auto && p.mv.type !== 'fly' && p.mv.type !== 'trip' && s.moves.length) return false;
  if (p.mv && auto && s.moves.length) return false;
  if ((s.trigger === 'charge' || longHit(p, s)) && !auto) { if (p.charging) return false; w.emit({ t: 'chg', p: p.id, s: i }); return true; }
  go(w, p, i, 0, at); return true;
}
export function castEnd(w, p, i) { if (p.charging && p.charging.slot === i) { const c = clamp(p.charging.t / 1.2, 0.08, 1); w.emit({ t: 'chg', p: p.id, s: -1 }); p.charging = null; if (!p.rag && p.hp > 0) go(w, p, i, c); } }
function stopInstance(w, p, q) { p.inst = p.inst.filter((x) => x !== q); for (const e of q.fx || []) w.emit({ t: 'end', id: e }); }
function go(w, p, i, c, at) {
  const s = p.specs[i], steady = !s.every && (s.trigger === 'passive' || s.trigger === 'toggle'), kept = s.every && s.moves.some(lasting); p.cd[i] = steady ? 0.6 : s.cd;
  const q = { slot: i, s, c, k: 0, steady, fx: [], at };
  w.fx.cast(p, s, c); if (p.onCast) p.onCast(i);
  if (steady) p.inst.push(q);
  acts(w, p, q, 'start'); if (s.moves.length && !kept) { startMove(w, p, q, 0); } acts(w, p, q, 'during'); if (!s.moves.length || kept) { w.wait(0.32, () => p.hp > 0 && acts(w, p, q, 'end')); }
}
/** "Always fly and shoot fireballs": the shots repeat, the flying never stops. */
export function keepMoves(w, p, i) { const s = p.specs[i], q = { slot: i, s: s.own ? { ...s, moves: s.own } : s, c: 0, k: 0, steady: true, fx: [], only: 1 }; p.inst.push(q); startMove(w, p, q, 0); }
function acts(w, p, q, when) {
  q.s.acts.forEach((a, k) => {
    if (a.when !== when) return;
    const lag = Math.max(0, (a.step || 0) - 1) * 0.42 + (a.wait || 0); if (lag && !q['s' + k]) { q['s' + k] = 1; w.wait(lag, () => { if (p.hp > 0 && !p.st.freeze) one(w, p, q, k, when); }); return; } // "then ... then ..." plays in order
    one(w, p, q, k, when);
  });
}
/** A hit landed: start whatever this ability does "on hit", right where it landed. */
function landed(w, p, q, a, pt) {
  const s = p.specs[a.sl]; if (!s || !s.onhit || a.when === 'hit') return; const T = (p.procT = p.procT || {});
  s.acts.forEach((h, k) => { if (h.when !== 'hit') return; const key = a.sl + ':' + k; if (w.time < (T[key] || 0)) return; T[key] = w.time + (h.gap || 0.4); one(w, p, { slot: a.sl, s, c: 0, fx: [], at: q, pt }, k, 'hit'); });
}
function one(w, p, q, k, when) {
    const a = q.s.acts[k], many = a.els ? a.els.length : 1;
    if (a.k === 'melee' && a.flurry) { for (let j = 0; j < a.flurry; j++) w.wait(j * FLURRY, () => { if (p.hp > 0 && !p.rag && !p.st.freeze && !p.st.stun) send(w, p, q, k, { n: 1, j }); }); return; }
    if (many > 1 && !['proj', 'spikes'].includes(a.k)) { const gap = { feat: 0.35, melee: 0.3, wave: 0.28, nova: 0.3, spray: 0.8, beam: 0, zone: 0, orbit: 0, aura: 0, trail: 0, strike: 0.2 }[a.k] ?? 0.32, n = a.k === 'strike' ? Math.ceil(a.n / many) : 1; for (let j = 0; j < many; j++) if (!gap) send(w, p, q, k, { n: a.n, j }); else w.wait(j * gap, () => { if (p.hp > 0 && !p.rag && !p.st.freeze) send(w, p, q, k, { n, j }); }); return; } // one after another, or together
    if (a.k === 'feat' && a.n > 1 && a.form !== 'peel' && !FEATS[a.form].spread) { for (let j = 0; j < a.n; j++) w.wait(j * 0.38, () => { if (p.hp > 0 && !p.rag) send(w, p, q, k, { n: 1, j }); }); return; }
    if (a.k === 'proj' && (a.pattern === 'burst' || a.pattern === 'gate') || when === 'during' && (['proj', 'strike', 'trap', 'nova'].includes(a.k) || a.form === 'peel')) {
      const n = a.k === 'strike' || a.k === 'proj' || a.k === 'trap' || a.k === 'feat' ? a.n : 3, mv = q.s.moves[0], D = when === 'during' && mv ? Math.max(0.35, mv.m === 'leap' ? (mv.hang ? 1.5 : 0.75) : (mv.m === 'trip' ? tripTime(mv) : mv.pid ? trackTime(mv.pid) : MOVE[mv.m][0] || 0.4) * 0.9) : a.pattern === 'gate' ? Math.min(1.7, 0.35 + n * 0.06) : Math.min(1.5, n * 0.075), t0 = when === 'during' ? 0.12 : 0;
      for (let j = 0; j < n; j++) w.wait(t0 + D * j / n, () => { if (p.hp > 0 && !p.st.freeze) send(w, p, q, k, { n: 1, j }); }); return;
    }
    send(w, p, q, k);
}
function send(w, p, q, k, x) {
  const A = aimOf(w, p), a = q.s.acts[k], id = nid(w, p), B = q.at ? q.at.pos : q.pt; if (B) { A.m.copy(B); A.tg = q.at && !q.at.minion ? q.at : null; t1.copy(B).sub(p.pos).setY(0); if (t1.lengthSq() > 0.1) A.d.copy(t1.normalize()); x = { ...x, v: A.tg ? A.tg.id : -1 }; }
  if (a.k === 'feat') { const r = prepare(w, p, a, A); if (!r) { if (!q.at && q.s.acts.length === 1) { p.cd[q.slot] = 0.7; if (w.fx.note) w.fx.note(p, 'No enemy close enough to grab'); } return; } x = { ...x, ...r }; }
  if (!B && (a.k === 'proj' || a.k === 'melee' || a.k === 'beam' || a.k === 'feat')) p.yaw = dampA(p.yaw, p.aimYaw, 30, 0.05);
  const attached = ['orbit', 'aura', 'trail', 'ride', 'power', 'giant', 'invis', 'shield', 'heal'].includes(a.k) || q.steady && a.k === 'feat' && FEATS[a.form].field; if (attached) q.fx.push(id);
  w.emit({ t: 'act', p: p.id, id, s: q.slot, a: k, o: arr(A.o), d: arr(A.d), m: arr(A.m), g: A.tg ? A.tg.id : -1, c: +q.c.toFixed(2), sd: (w.rand() * 1e9) | 0, l: q.steady ? 1 : 0, ...x });
}
/** A safe spot at the nearest rival's back, turning the caster to face them. */
function behind(w, p) {
  const T = w.enemies(p).filter((q) => q.pos.distanceTo(p.pos) < 18).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos))[0]; if (!T) return null;
  const b = fwd(T.yaw).multiplyScalar(-1.7), c = { x: T.pos.x, y: T.pos.y + 0.9, z: T.pos.z }, to = T.pos.clone().add(b), g = groundAt(w, to.x, to.y + 1.2, to.z, 2.4); if (g === null || w.ray(c, b.clone().normalize(), 2, G.qStatic)) return null;
  to.y = g + 0.03; p.yaw = p.aimYaw = T.yaw; p.aimPitch = 0; if (p.me && w.fx.turn) w.fx.turn(T.yaw); return to;
}
function startMove(w, p, q, k) {
  const m = q.s.moves[k]; if (!m) return; q.k = k; const [dur, sp] = MOVE[m.m], ch = 1 + (q.c || 0) * 0.45, pow = m.pow * ch, steady = q.steady;
  const d = fwd(p.aimYaw, p.ground ? Math.max(0, p.aimPitch * 0.7) : p.aimPitch); const il = Math.hypot(p.in.x, p.in.z); if (il > 0.3 && !['melee', 'ranged'].includes(q.s.style)) d.set(p.in.x / il, p.aimPitch > 0.5 ? 0.4 : 0, p.in.z / il); d.multiplyScalar(m.dir);
  if (steady) { // an always-on movement is something you have, not something that keeps going off
    q.s.moves.forEach((x, j) => steadyMove(w, p, x, q, () => startMove(w, p, { ...q, k: 0, c: 0, steady: false, fx: [], keep: null, s: { ...q.s, moves: [x], acts: [] } }, 0))); return; }
  if (m.m === 'speed') { w.emit({ t: 'st', p: p.id, s: 'speed', d: 3 + 1.5 * pow }); w.emit({ t: 'mv', p: p.id, m: 'speed', d: 0.4 }); return moveEnd(w, p, q); }
  if (m.m === 'blink') {
    const o = p.pos.clone(), L = sp * pow; let to = m.behind ? behind(w, p) : null;
    if (!to) { d.normalize(); let far = L; const h = w.ray({ x: o.x, y: o.y + 0.9, z: o.z }, d, L + 0.5, G.qStatic); if (h) far = Math.max(0, h.d - 0.6); to = o.clone().addScaledVector(d, far); const g = groundAt(w, to.x, to.y + 1.2, to.z, 2.4); if (g !== null) to.y = Math.max(to.y, g + 0.03); }
    p.pos.copy(to); p.vel.multiplyScalar(0.3); p.body.setTranslation({ x: to.x, y: to.y + 1.05, z: to.z }, true); p.started = false; w.emit({ t: 'mv', p: p.id, m: 'blink', d: 0.3, s: [arr(o), arr(to), q.s.el] }); w.wait(0.05, () => moveEnd(w, p, q)); return;
  }
  p.stopMove(); p.climb = null;
  if (m.m === 'trip') { const r = startTrip(w, p, m, q, d, pow, q.s.el); if (!r) return moveEnd(w, p, q); p.mv = r; w.emit({ t: 'mv', p: p.id, m: 'trip:' + m.tid, d: +r.dur.toFixed(2), s: q.s.el }); return; }
  if (m.m === 'path') { p.mv = startPath(w, p, m, q, d, pow); if (!p.mv) return moveEnd(w, p, q); p.started = false; w.emit({ t: 'mv', p: p.id, m: 'path:' + m.pid, d: +p.mv.dur.toFixed(2), s: q.s.el }); return; }
  p.mv = { type: m.m, t: 0, dur: m.m === 'dash' ? dur * pow ** 0.6 : m.m === 'fly' ? dur * pow : dur, sp: sp * (m.m === 'dash' ? pow ** 0.5 : 1), d: d.normalize(), dir: m.dir, pow, hang: m.hang, inst: q };
  // Casting happens after this tick's speed went to physics. started = false stops the next tick from reading the old speed back.
  if (['leap', 'fly', 'slam'].includes(m.m)) p.started = false;
  if (m.m === 'leap') { p.vel.y = 15.8 * pow ** 0.6; const f = 9 * pow ** 0.5, h = Math.hypot(d.x, d.z) || 1; p.vel.x = d.x / h * f; p.vel.z = d.z / h * f; p.ground = false; p.jg = 0.2; p.coy = 0; }
  if (m.m === 'fly') { p.vel.y = Math.max(p.vel.y, 6); p.ground = false; p.jg = 0.25; }
  if (m.m === 'slam') { p.vel.set(p.vel.x * 0.4 + d.x * 4, p.ground ? 12 : 7, p.vel.z * 0.4 + d.z * 4); p.ground = false; p.jg = 0.25; }
  w.emit({ t: 'mv', p: p.id, m: m.m, d: m.m === 'leap' ? 0.9 : p.mv.dur > 3 ? 0.9 : +p.mv.dur.toFixed(2), s: q.s.el });
}
function moveEnd(w, p, q) { if (q.k + 1 < q.s.moves.length) { q.k++; const k = q.k; w.wait(0.02, () => p.hp > 0 && !p.rag && startMove(w, p, q, k)); return; } if (p.hp > 0) acts(w, p, q, 'end'); w.emit({ t: 'end', id: '~' + p.id }); }
export function endInstance(w, p, q, moved) { if (moved) moveEnd(w, p, q); }

/** Finish an effect everywhere. "~3" means "player 3's movement is over", which closes dash trails. */
export function endEffect(w, ev) {
  if (ev.id[0] === '~') { const id = +ev.id.slice(1); for (const e of w.effects) if (e.p.id === id && e.tied) e.closing = true; return; }
  const e = w.effects.find((x) => x.id === ev.id); if (!e || e.dead) return; if (ev.o && e.impact) e.impact(V(...ev.o)); else if (e.kind === 'trail') e.closing = true; else e.dead = true;
}

// ───────────── hit helpers (owner only) ─────────────
function strikeAt(w, p, q, a, m, dir, mul = 1, x = {}) { landed(w, p, q, a); hurt(w, p, q, a, { pc: a.pc, dmg: a.dmg * mul, dir, kb: (KB[a.k] || 5) * Math.sqrt(mul) * (a.s > 1.4 ? 1.25 : 1), st: a.st, st2: a.st2, el: a.el, crit: mul > 1.6, ...x, ...(a.soft ? { kb: (x.kb ?? KB[a.k] ?? 5) * a.soft, up: Math.min(1.2, (x.up ?? 3) * a.soft) } : {}) }); }
/** Hurt someone, with whatever the element adds to it. */
function hurt(w, p, q, a, o) { if (a.tr && a.dmg) trait(w, p, q, a, o, (T, mk) => w.emit({ t: 'act', mk, p: p.id, id: nid(w, p), m: arr(T.pos), d: arr(o.dir && o.dir.lengthSq() > 0.01 ? o.dir : fwd(p.yaw)), v: T.minion ? -1 : T.id, sd: (w.rand() * 1e9) | 0 })); w.hurt(p, q, o); }
export function area(w, p, c, r, a, mul = 1, power = 60, x = {}) {
  for (const q of w.bodies(p, c, r)) { const y = q.minion ? 0.4 : 0.9; t1.set(q.pos.x - c.x, 0, q.pos.z - c.z); const d = Math.hypot(t1.x, q.pos.y + y - c.y, t1.z); t1.normalize(); strikeAt(w, p, q, a, 0, t1.clone(), mul * (1 - 0.35 * clamp(d / r, 0, 1)), x); }
  w.smash(c, r * 0.85, power); ballKick(w, c, r, (KB[a.k] || 6) * mul);
}
function ballKick(w, c, r, f, dir) { const b = w.mode && w.mode.ballPos && w.mode.ballPos(); if (!b) return; t2.copy(b).sub(c); const d = t2.length(); if (d > r + 1.1) return; if (dir) t2.copy(dir); t2.normalize(); w.emit({ t: 'bk', k: [t2.x * f * 1.5, Math.abs(f) * 0.35, t2.z * f * 1.5], o: arr(c) }); }
export function gustDebris(w, c, r, f, up = 4) { for (const d of w.debris) { if (d.home0) continue; const t = d.bd.translation(); const x = t.x - c.x, y = t.y - c.y, z = t.z - c.z, L = Math.hypot(x, y, z); if (L > r || L < 0.01) continue; const k = f * (1 - L / r) / L, l = d.bd.linvel(); d.bd.setLinvel({ x: l.x + x * k, y: l.y + Math.abs(up) * (1 - L / r), z: l.z + z * k }, true); } }

const power = (k, a, m) => ({ melee: 46, proj: a.arch === 'bullet' ? 16 : a.arch === 'orb' ? 34 : 44, beam: 14, spray: 5, nova: 92, strike: 58, spikes: 54, wave: 50, build: 24, trap: 95, tornado: 14, ride: 60, orbit: 22, chain: 18, push: 26 }[k] || 0) * m * (a.s || 1) * (a.dmg ? 1 : 0.3);

// ───────────── effects ─────────────
export function fireBuiltin(w, p, ev) {
  const c = ev.c, M = p.mods, h = M.charge ? clamp(+ev.h || 0, 0, 1) : 0, hv = M.heavy ? 1 : 0, a = { k: 'melee', style: c === 2 ? 'kick' : c ? 'punchL' : 'punch', el: 'phys', dmg: c === 2 ? 10 : 6.5, s: 1, r: c === 2 ? 1 : 0.85, n: 1, st: null, kb: c === 2 ? 10.5 : 3.5, bare: 1 };
  if (hv) { a.kb = Math.max(a.kb, 10.8); a.dmg += 1.5; } if (h) { a.style = h > 0.75 ? 'overhead' : a.style; a.dmg *= 1 + 2.4 * h; a.kb = Math.max(a.kb, 4 + 9 * h); a.s = 1 + 0.35 * h; a.big = h; }
  if (p.st.power) a.el = 'fire'; makers.melee(w, p, a, { id: '!' + p.id, own: p.controlled, d: fwd(ev.y), o: p.eye(), m: p.eye(), c: h, mul: 1 });
}
export function runAct(w, p, ev) {
  w.cur = p;   if (ev.shot) { const u = ev.sp; return makers.proj(w, p, { k: 'proj', arch: u.arch || 'orb', el: u.el, dmg: u.dmg, s: u.s || 0.7, v: 0.9, n: 1, st: u.st, r: 1 }, { id: ev.id, own: p.controlled, o: V(...ev.o), d: V(...ev.d), m: V(...ev.o), c: 0, mul: 1, rnd: rng(1) }); }
  if (ev.mk) { const u = ev.mk; if (!makers[u.k]) return; p.quiet = true; makers[u.k](w, p, { r: 1, v: 1, s: 1, n: 1, when: 'start', ...u }, { id: ev.id, own: p.controlled, o: p.eye(), d: V(...ev.d), m: V(...ev.m), at: V(...ev.m), g: w.players[ev.v], c: 0, mul: 1, big: 1, rnd: rng(ev.sd), n: u.n || 1, j: 0, dur: 2.2 }); p.quiet = false; return; }
  const s = p.specs[ev.s]; let a = s && s.acts[ev.a]; if (!a || !makers[a.k]) return;
  if (a.els) { const el = a.els[(ev.j || 0) % a.els.length]; a = unfold(a, el); if (a.st0) a.st = a.st0; }
  if (s.onhit) a = { ...a, sl: ev.s };
  const j0 = ev.j || 0, more = a.els && !a.flurry && !['proj', 'spikes'].includes(a.k) && j0 < a.els.length - 1 || a.k === 'proj' && ['burst', 'gate'].includes(a.pattern) && a.n >= 8 && j0 < a.n - 1; if (a.link || more) a = { ...a, soft: 0.25, st: ['knock', 'launch', 'pull'].includes(a.st) ? null : a.st }; // early hits hold them in place for the last one
  if (a.flurry) { const L = FLURRY_STYLE[a.style] || FLURRY_STYLE.slash, j = ev.j || 0, end = j === a.flurry - 1; a = { ...a, style: end ? (a.arch ? 'overhead' : 'uppercut') : L[j % L.length], fast: 1, end, kb: end && !a.link ? 13 : 0.9, dmg: a.dmg * (end ? 2.6 : 1), st: end || a.st !== 'knock' && a.st !== 'launch' ? a.st : null }; }
  const x = { id: ev.id, own: p.controlled, o: V(...ev.o), d: V(...ev.d), m: V(...ev.m), g: w.players[ev.g], slot: ev.s, b: ev.b, mt: ev.mt, aim: () => aimOf(w, p), c: ev.c, mul: s.trigger === 'charge' ? 0.55 + 1.75 * ev.c : 1 + 1.2 * (ev.c || 0), big: s.trigger === 'charge' ? 0.85 + 0.6 * ev.c : 1, rnd: rng(ev.sd), spec: s, steady: ev.l, n: ev.n ?? a.n, j: ev.j || 0, dur: ev.l ? 1e9 : s.dur, move: s.moves[0] };
  if (ev.v !== undefined) { x.at = V(...ev.m); x.dur = Math.min(x.dur, 3); if (!x.g) x.g = undefined; p.quiet = !['melee', 'proj', 'push', 'pull', 'beam', 'spray', 'grapple', 'dance'].includes(a.k); } // set off by a hit or a block: it happens over there, and does not interrupt the swing
  w.curEl = a.el; makers[a.k](w, p, a, x); w.curEl = null; p.quiet = false;
}
const base = (w, p, a, x, kind, life, o) => w.add({ id: x.id, kind, p, a, own: x.own, x, t: 0, life, dead: false, mul: x.mul, S: (a.s || 1) * (x.big || 1), update() {}, ...o });

const makers = {
  melee(w, p, a, x) {
    const wind = a.fast && !a.end ? 0.03 : a.bare ? 0.07 : x.c ? 0.04 : HEAVY.has(a.style) ? 0.17 : 0.09, whirl = a.style === 'whirl' || a.style === 'grind' && 0, dur = a.fast && !a.end ? 0.17 : whirl ? 0.62 : a.bare ? 0.3 : 0.42;
    const M = p.mods, R = (M.reach ? a.bare ? 1.8 : 1.4 : 1) * (REACH[a.arch] || (a.bare ? 1.5 : 2.4)) * (0.75 + 0.25 * a.s) * (a.r || 1) * (x.big || 1);
    p.play(a.style || 'slash', dur, { face: 1, w: wind, c: x.c });
    const hits = new Set(); let broke = false;
    if (x.own && !p.mv) { const f = a.fast && !a.end ? 2.2 : a.bare ? 3 : 6 + 4 * (x.c || 0); p.vel.x = p.vel.x * 0.5 + x.d.x * f; p.vel.z = p.vel.z * 0.5 + x.d.z * f; }
    return base(w, p, a, x, 'melee', dur + 0.12, { R, wind, dur, update() {
      if (!this.own || this.t < wind || this.t > dur) return; if (p.rag || p.hp <= 0) { this.dead = true; return; }
      const c = p.eye(); c.y -= 0.35; const f = x.f || fwd(p.controlled ? p.aimYaw : x.d.x);
      for (const q of w.bodies(p, c, R)) { if (hits.has(q)) continue; t1.set(q.pos.x - c.x, 0, q.pos.z - c.z); const L = t1.length(); t1.normalize(); if (!whirl && L > 0.7 && t1.dot(f) < (a.style === 'thrust' || a.style === 'stab' ? 0.72 : 0.25)) continue; hits.add(q); const kb = (a.kb ?? (HEAVY.has(a.style) ? 11 : 8)) * (0.7 + 0.3 * x.mul) * (a.s > 1.4 ? 1.25 : 1); if (a.style === 'whip') t1.negate(); landed(w, p, q, a); let ex = 1; if (M.third && !(a.fast && !a.end)) { p.hitN = (p.hitN || 0) + 1; if (p.hitN % 3 === 0) ex = 2.2; } if (M.double) { const D = t1.clone(), dm = a.dmg * x.mul * 0.45; w.wait(0.16, () => { if (q.hp > 0 && p.hp > 0) hurt(w, p, q, a, { dmg: dm, dir: D, kb: 1.5, up: 0.8, el: a.el }); }); } hurt(w, p, q, a, { pc: a.pc, dmg: a.dmg * x.mul * ex, dir: t1.clone(), kb: kb * (a.soft || 1) * (M.heavy && !a.bare && !(a.fast && !a.end) ? 1.35 : 1), up: a.fast && !a.end || a.soft ? 0.6 : a.style === 'uppercut' ? 9.5 : kb * 0.42, st: a.st, st2: a.st2, el: a.el, crit: x.c > 0.85 || ex > 1 }); }
      if (!broke && this.t > wind + 0.05) { broke = true; const o = c.clone().addScaledVector(f, whirl ? 0 : Math.min(R * 0.7, 2)); o.y += Math.sin(p.aimPitch) * 1.2 - (HEAVY.has(a.style) && !a.bare ? 0.35 : 0); w.smash(o, whirl ? R : 0.95 * (a.bare ? 0.7 : 1) * a.s * (x.big || 1), a.bare ? 13 + 60 * (x.c || 0) : power('melee', a, x.mul)); ballKick(w, c, R + 0.4, (a.bare ? 7 + (a.dmg > 8 ? 5 : 0) : 13) * x.mul, f.clone().setY(0.25)); }
    } });
  },
  proj(w, p, a, x) {
    const n = x.n ?? 1, ar = a.arch || 'orb', held = a.held || !a.arch;
    if (!x.rnd) x.rnd = rng(1); if (x.j === 0 || x.j === undefined || x.j % 3 === 0) p.play(a.held && a.anim !== 'cast' ? 'shoot' : a.anim === 'throw' ? 'throw' : 'cast', 0.4, { face: 1, el: a.el });
    for (let i = 0; i < n; i++) {
      const d = x.d.clone(); if (a.creature || a.ram) d.y = Math.max(d.y, 0);
      if (a.pattern === 'ring' || x.at && n > 1) { const g0 = i / n * 6.283 + Math.atan2(x.d.x, x.d.z); d.set(Math.sin(g0), 0.08, Math.cos(g0)); } else if (n > 1) { const f = (i - (n - 1) / 2) * Math.min(0.16, 0.7 / n); d.applyAxisAngle(UP, f); } else if (a.pattern === 'burst') d.add(t1.set(x.rnd() - 0.5, x.rnd() - 0.5, x.rnd() - 0.5).multiplyScalar(0.07)).normalize();
      if (a.when === 'during' && a.k === 'proj' && !p.ground && a.pattern === 'burst') d.y -= 0.02;
      let from = x.at && n > 1 ? x.at.clone().setY(x.at.y + 1).addScaledVector(d, 0.9) : x.o; if (a.pattern === 'gate') { const g = (x.j * 0.618 % 1 - 0.5) * 2.5, r = 1.5 + x.rnd() * 1.1; from = x.o.clone().addScaledVector(t1.set(x.d.z, 0, -x.d.x).normalize(), Math.sin(g) * r).add(t2.set(-x.d.x * 0.5, 0.35 + Math.cos(g) * r * 0.75, -x.d.z * 0.5)); if (w.ray(x.o, t1.copy(from).sub(x.o).normalize(), from.distanceTo(x.o), G.qStatic)) from = x.o; d.copy(x.m).sub(from).add(t1.set(x.rnd() - 0.5, x.rnd() - 0.5, x.rnd() - 0.5).multiplyScalar(0.8)).normalize(); }
      const sp = (SPEED[ar] || (a.ram ? 19 : 23)) * a.v * (1 + (x.c || 0) * 0.35), g = a.homing || a.ram || a.flat ? 0 : (GRAV[ar] ?? 13) * (a.grav ? 1.6 : 1); if (g > 4) d.y += g * 0.0062 * (x.m.distanceTo(x.o) / sp) * sp * 0.5 * 0.35;
      const S = a.s * (x.big || 1) * (a.scale ? Math.min(1.6, a.scale) : 1), r = clamp((ar === 'bullet' ? 0.16 : ar === 'arrow' ? 0.2 : 0.34) * S, 0.14, 1.5), pos = from.clone().addScaledVector(d, 0.6 + r); if (a.ram) { const gy = groundAt(w, pos.x, pos.y, pos.z, 4); if (gy !== null) pos.y = gy + 0.5 * S; }
      const gv = a.lob ? 15 : g, vel = d.multiplyScalar(sp), hits = new Set(); if (a.lob) { t1.copy(x.kid ? pos : x.m).sub(pos); if (!x.kid) { let L = Math.hypot(t1.x, t1.z); if (L > 26) { t1.x *= 26 / L; t1.z *= 26 / L; L = 26; } const T = clamp(0.62 + L / 24, 0.6, 1.6); vel.set(t1.x / T, t1.y / T + gv * T / 2, t1.z / T); } } if (x.fly) x.fly = { f: x.fly.f, S: { ...x.fly.S, d: vel.clone().normalize(), sp, S, r } }; const X = x; let bounces = a.bounce ? a.hops || 4 : 0, back = false, wait = 0;
      base(w, p, a, x, 'proj', a.ret ? 3 : a.ram ? 1.9 : 4, { id: x.id + ':' + i, pos, vel, r, S, rot: x.rnd() * 6, tgt: x.g, update(dt) {
        if (this.gone) { if ((this.gone -= dt) <= 0) { if (this.stuckAt && this.own) this.hitAt(pos); else if (this.stuckAt && this.gone > -0.6) return; else this.impact(pos.clone()); } return; }
        vel.y -= gv * dt; if (X.fly) { X.fly.f(this, vel, dt, X.fly.S); if (this.dead) return; } if (a.homing) { const T = this.tgt && this.tgt.hp > 0 ? this.tgt : (this.tgt = w.enemies(p).sort((q, s) => q.pos.distanceToSquared(pos) - s.pos.distanceToSquared(pos))[0]); if (T && this.t > 0.12) { t1.copy(T.pos); t1.y += 0.9; t1.sub(pos).normalize(); vel.addScaledVector(t1, sp * 5 * dt).setLength(sp); } }
        if (a.ret && this.t > 0.55) { back = true; t1.copy(p.pos); t1.y += 1; t1.sub(pos); if (t1.length() < 1.1) { this.dead = true; return; } vel.lerp(t1.setLength(sp * 1.25), 1 - Math.exp(-9 * dt)); }
        const L = vel.length() * dt; t2.copy(vel).normalize();
        if (a.ram) { const gy = groundAt(w, pos.x + vel.x * dt, pos.y + 1, pos.z + vel.z * dt, 4); if (gy !== null) pos.y = damp(pos.y, gy + 0.5 * S, 12, dt); else pos.y -= 9 * dt; }
        const h = back && a.ret ? null : w.ray(pos, t2, L + r * 0.6, G.qSolid);
        const near = this.own ? w.bodies(p, pos, r) : []; if (this.own && L > 0.55) for (let s = 0.45; s < L; s += 0.45) for (const q of w.bodies(p, t1.copy(pos).addScaledVector(t2, s), r)) if (!near.includes(q)) near.push(q); // fast ones do not skip over people
        for (const q of near) { if (hits.has(q)) continue; hits.add(q); t1.copy(vel).setY(0).normalize(); if (!a.boom || a.pierce || a.ret) strikeAt(w, p, q, a, 0, t1.clone(), x.mul, { kb: (GRAV[ar] === undefined ? 9.5 : ar === 'bullet' ? 2 : 6) * (a.s > 1.4 ? 1.3 : 1) * (a.ram ? 1.4 : 1) * (0.7 + 0.3 * x.mul) }); if (!a.pierce && !a.ret) { return this.hitAt(pos); } }
        if (h && h.o.ragdoll === undefined) {
          if (a.ram && h.o.block) { if (this.own) w.smash(pos, r + 0.7, 90); vel.multiplyScalar(0.86); }
          else if (bounces-- > 0 && Math.abs(vel.y) + L > 0.02) { const nn = t1.set(h.n.x, h.n.y, h.n.z); pos.addScaledVector(t2, Math.max(0, h.d - r)); vel.addScaledVector(nn, -(a.keep ? 1.97 : 1.85) * vel.dot(nn)); if (a.keep && nn.y > 0.6 && g) vel.y = Math.max(vel.y, 4.2); w.fx.thud(pos, 6); if (this.own) w.smash(pos, r + 0.2, power('proj', a, x.mul) * 0.5); return; }
          else { pos.addScaledVector(t2, Math.max(0, h.d - r * 0.4)); if (a.stick && !X.kid) { this.gone = a.stick; vel.set(0, 0.001, 0); this.stuckAt = 1; w.fx.thud(pos, 5); return; } if (this.own) this.hitAt(pos); else this.gone = 0.35; return; }
        }
        pos.addScaledVector(vel, dt); this.rot += dt * 9; if (pos.y < w.map.killY - 2) this.dead = true;
      }, hitAt(c) { w.emit({ t: 'end', id: this.id, o: arr(c) }); }, impact(c) {
        this.dead = true; const R = a.boom ? 2.7 * (0.65 + 0.35 * S) : r + 0.35; w.fx.impact(c, a, S, a.boom ? R : 0); gustDebris(w, c, R + 1, a.boom ? 9 : 3);
        if (this.own && !hits.size) landed(w, p, null, a, c); if (this.own) { if (a.boom) area(w, p, c, R, { ...a, k: 'nova' }, x.mul, power('nova', a, x.mul) * 0.8); else { w.smash(c, 0.55 + r * 0.6, power('proj', a, x.mul)); ballKick(w, c, r + 0.7, 9, vel); } }
        if (a.leave) makers.zone(w, p, { ...a, k: 'zone', dmg: a.dmg * 0.35, pull: a.leavePull, s: 0.8 }, { ...x, id: this.id + 'z', m: c, dur: 3 });
        if (x.end && !x.kid && !(w.fxEnd > w.time)) { w.fxEnd = w.time + 0.05; const K = { spikes: ['spikes', { form: 'ring', n: 6, s: 0.7 }], ring: ['nova', { s: 0.75 }], bolt: ['strike', { n: 1, s: 1 }], twister: ['tornado', { s: 0.7 }], cage: ['spikes', { form: 'cage', n: 7 }], arc: ['chain', { n: 3 }] }[x.end]; if (K) { const q = p.quiet; p.quiet = true; makers[K[0]](w, p, { ...a, arch: undefined, k: K[0], split: 0, when: 'start', dmg: a.dmg * 0.7, ...K[1] }, { ...x, id: this.id + 'e', at: c.clone(), m: c.clone(), o: c.clone(), n: K[1].n, dur: 2.4, g: undefined, end: null, fly: null }); p.quiet = q; } }
        if (a.split && !x.kid) for (let k = 0; k < 5; k++) { const e = k / 5 * 6.283; makers.proj(w, p, { ...a, split: 0, boom: 0, homing: 0, s: a.s * 0.55, dmg: a.dmg * 0.4, n: 1, pattern: null }, { ...x, kid: 1, n: 1, id: this.id + 's' + k, o: c.clone().setY(c.y + 0.5), d: V(Math.sin(e), 0.7, Math.cos(e)).normalize() }); }
      } });
    }
  },
  beam(w, p, a, x) {
    const len = 30 * a.r, life = 1.25 + 0.5 * (x.c || 0); p.play('beam', life, { face: 1 }); let tk = 0; const o = V(), e = V(), d = V();
    const E = base(w, p, a, x, 'beam', life, { o, e, d, R: 0.2 * (a.s || 1) * (x.big || 1), update(dt) {
      if (p.hp <= 0 || p.rag) { this.dead = true; return; } p.beam = this; p.eye(o); if (p.controlled) { const A = aimOf(w, p); this.dir = (this.dir || A.d.clone()).lerp(A.d, 1 - Math.exp(-12 * dt)).normalize(); d.copy(this.dir); } else d.copy(fwd(p.aimYaw, p.aimPitch));
      o.y -= a.held ? 0.3 : 0.02; const h = w.ray(o, d, len, G.qSolid); const L = h ? h.d : len; e.copy(o).addScaledVector(d, L); this.hit = !!h;
      if (!this.own || (tk -= dt) > 0) return; tk = 0.1;
      const done = new Set(); for (const q of [...w.enemies(p), ...w.minions]) { if (q.minion && (q.p === p || q.hp <= 0)) continue; t1.copy(q.pos).setY(q.pos.y + (q.minion ? 0.4 : 0.9)).sub(o); const s = clamp(t1.dot(d), 0, L); if (t1.addScaledVector(d, -s).length() < 0.45 * (q.scale || 1) + this.R && !done.has(q)) { done.add(q); strikeAt(w, p, q, a, 0, d.clone().setY(0), 0.1 * x.mul, { up: 0.6, kb: 1.6, st: this.t > 0.4 || !['freeze', 'stun', 'root', 'launch', 'knock'].includes(a.st) ? a.st : null }); } }
      if (h) { w.smash(e, 0.5 + this.R, power('beam', a, x.mul)); ballKick(w, e, 0.4, 4, d); }
    }, finish() { if (p.beam === this) p.beam = null; } }); return E;
  },
  spray(w, p, a, x) {
    const life = 1.35, len = 6.8 * a.r * Math.sqrt(a.s); p.play('beam', life, { face: 1, mouth: 1 }); let tk = 0; const o = V(), d = V();
    base(w, p, a, x, 'spray', life, { o, d, len, update(dt) { if (p.hp <= 0 || p.rag) { this.dead = true; return; } p.beam = this; p.eye(o); d.copy(fwd(p.aimYaw, p.aimPitch)); if (!this.own || (tk -= dt) > 0) return; tk = 0.15; for (const q of w.bodies(p, t3.copy(o).addScaledVector(d, len / 2), len / 2 + 0.4)) { t1.copy(q.pos).setY(q.pos.y + 0.8).sub(o).normalize(); if (t1.dot(d) > 0.7) strikeAt(w, p, q, a, 0, t1.setY(0).clone(), 0.12 * x.mul, { kb: 1.4, up: 0.3, st: this.t > 0.45 || !['freeze', 'stun', 'root', 'launch', 'knock'].includes(a.st) ? a.st : null }); } w.smash(t3.copy(o).addScaledVector(d, 2.6), 1.4, power('spray', a, x.mul)); gustDebris(w, t3, 3, 1.5, 0.6); }, finish() { if (p.beam === this) p.beam = null; } });
  },
  chain(w, p, a, x) {
    p.play('cast', 0.4, { face: 1, el: a.el }); const o0 = x.at ? x.at.clone().setY(x.at.y + 1) : x.o, pts = [o0.clone()], seen = new Set(x.at && x.g ? [x.g] : []); let c = o0.clone(), n = Math.max(3, a.n);
    for (let i = 0; i <= n; i++) { const q = [...w.enemies(p), ...w.minions.filter((m) => m.p !== p)].filter((m) => !seen.has(m) && m.pos.distanceTo(c) < (i || x.at ? 9 : 17) && (i || x.at || t1.copy(m.pos).sub(p.pos).setY(0).normalize().dot(t2.copy(x.d).setY(0).normalize()) > 0.4)).sort((m, k) => m.pos.distanceToSquared(c) - k.pos.distanceToSquared(c))[0]; if (!q) break; seen.add(q); const P = q.pos.clone(); P.y += 0.95; if (x.own) strikeAt(w, p, q, a, 0, t1.copy(P).sub(c).setY(0).normalize().clone(), x.mul * (1 - i * 0.12)); pts.push(P); c = P; }
    if (pts.length < 2 && x.at) pts.unshift(o0.clone().setY(o0.y + 7)); if (pts.length < 2) { const h = w.ray(x.o, x.d, 13, G.qSolid); pts.push(x.o.clone().addScaledVector(x.d, h ? h.d : 13)); if (x.own && h) w.smash(pts[1], 0.9, power('chain', a, 2)); }
    base(w, p, a, x, 'chain', 0.45, { pts });
  },
  nova(w, p, a, x) {
    const c = x.at ? x.at.clone().setY(x.at.y + 0.6) : a.when === 'end' || a.when === 'during' ? p.pos.clone().setY(p.pos.y + 0.5) : p.pos.clone().setY(p.pos.y + 0.7), R = 4.1 * (0.6 + 0.4 * a.s) * (a.r ** 0.5) * (x.big || 1); if (!p.mv) p.play('slamcast', 0.5, { face: 1 });
    base(w, p, a, x, 'nova', 0.7, { c, R }); w.fx.nova(c, a, R, x.mul); gustDebris(w, c, R + 2, 13, 7); if (x.own) area(w, p, c, R, a, x.mul, power('nova', a, x.mul));
  },
  strike(w, p, a, x) {
    if (x.j === 0) p.play('raise', 0.6, { el: a.el }); const n = x.n ?? a.n, items = [], S = a.s * (x.big || 1) * (a.scale ? Math.min(1.5, a.scale) : 1), c = x.m.clone();
    const tg = x.g; for (let i = 0; i < n; i++) { const k = i + (x.j || 0), rr = k === 0 ? 0 : 1 + x.rnd() * Math.min(6.5, 2.2 + a.n * 0.28), an = x.rnd() * 6.283, px = c.x + Math.sin(an) * rr, pz = c.z + Math.cos(an) * rr; items.push({ x: px, z: pz, y: null, t: (x.at ? 0.14 : 0.42) + i * (a.n > 12 ? 0.075 : 0.13), done: false, rot: x.rnd() * 6, lead: k % 3 === 0 }); }
    base(w, p, a, x, 'strike', items[n - 1].t + 0.6, { items, S, update() { for (const it of items) { if (it.y === null && this.t > it.t - 0.42) { if (it.lead && tg && tg.hp > 0) { it.x = tg.pos.x + tg.vel.x * 0.28; it.z = tg.pos.z + tg.vel.z * 0.28; } it.y = groundAt(w, it.x, c.y + 9, it.z, 30) ?? c.y; w.fx.warn(it, a, S); } if (!it.done && this.t >= it.t) { it.done = true; const P = V(it.x, it.y, it.z); w.fx.strike(P, a, S); gustDebris(w, P, 3 * S, 8); if (this.own) area(w, p, P.setY(P.y + 0.4), 1.75 * (0.6 + 0.4 * S), a, x.mul, power('strike', a, x.mul)); } } } });
  },
  /** Spikes (or pillars of fire, water, lightning) burst out of the floor one after another in a pattern. */
  spikes(w, p, a, x) {
    if (!p.mv) p.play('slamcast', 0.5, { face: 1, el: a.el }); const S = (a.s || 1) * (x.big || 1), f = x.d.clone().setY(0).normalize(), o = x.at ? x.at.clone().addScaledVector(f, -1) : p.pos.clone(), items = [], n = a.n, seen = new Map(), form = a.form || 'line'; let sm = 0;
    const tg = x.g && x.g.hp > 0 ? x.g.pos.clone() : x.m.clone(), at = (c, dx, dz, t, h = 1) => items.push({ x: c.x + dx, z: c.z + dz, ry: c.y, t: 0.16 + t, h: h * (0.85 + x.rnd() * 0.3), done: 0 }), ray = (g, m, t0 = 0) => { const sn = Math.sin(g), cs = Math.cos(g), dx = f.x * cs + f.z * sn, dz = f.z * cs - f.x * sn; for (let i = 0; i < m; i++) at(o, dx * (1.5 + i * 1.25), dz * (1.5 + i * 1.25), t0 + i * 0.055, 0.75 + 0.5 * i / m); };
    if (form === 'ring') { const R = [2.1, 3.9, 5.7]; for (let k = 0; k < R.length; k++) { const m = Math.round(n * (0.5 + k * 0.32)); for (let i = 0; i < m; i++) { const g = (i + k * 0.5) / m * 6.283; at(o, Math.sin(g) * R[k], Math.cos(g) * R[k], k * 0.17, 0.8 + k * 0.15); } } }
    else if (form === 'fan') for (const g of [-0.5, -0.17, 0.17, 0.5]) ray(g, Math.ceil(n * 0.7), Math.abs(g) * 0.12);
    else if (form === 'cross') for (let k = 0; k < 4; k++) ray(k * Math.PI / 2, Math.ceil(n * 0.75));
    else if (form === 'spiral') for (let i = 0; i < n * 2.4; i++) { const g = i * 0.52, r = 1.3 + i * 0.2; at(o, Math.sin(g) * r, Math.cos(g) * r, i * 0.035, 0.7 + i / n * 0.25); }
    else if (form === 'cage') { for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283; at(tg, Math.sin(g) * 1.75, Math.cos(g) * 1.75, 0.16 + i * 0.02, 1.35); } at(tg, 0, 0, 0.55, 0.8); }
    else if (form === 'under') { at(tg, 0, 0, 0.28, 1.7); for (let i = 0; i < 6; i++) { const g = i / 6 * 6.283; at(tg, Math.sin(g) * 1.05, Math.cos(g) * 1.05, 0.34, 1); } }
    else if (form === 'field') for (let i = 0; i < n * 1.8; i++) { const g = x.rnd() * 6.283, r = i ? Math.sqrt((i + x.rnd()) / (n * 1.8 + 1)) * 4.6 : 0; at(tg, Math.sin(g) * r, Math.cos(g) * r, 0.2 + x.rnd() * 1.1, 0.7 + x.rnd() * 0.7); }
    else if (form === 'zigzag') { const sx = f.z, sz = -f.x; for (let i = 0; i < n * 1.3; i++) { const r = 1.5 + i * 0.95, z = Math.abs((i % 6) - 3) - 1.5; at(o, f.x * r + sx * z * 1.1, f.z * r + sz * z * 1.1, i * 0.05, 1); } }
    else ray(0, n);
    items.forEach((it, i) => (it.el = a.els ? a.els[i % a.els.length] : a.el)); items.sort((q, r) => q.t - r.t); const end = items[items.length - 1].t;
    base(w, p, a, x, 'spikes', end + 1.1, { items, S, update(dt) {
      sm -= dt; for (const it of items) { if (it.done || this.t < it.t) continue; it.done = 1; const g = groundAt(w, it.x, it.ry + 1.4, it.z, 5); if (g === null) continue; it.y = g; const b = unfold(a, it.el); if (!a.els || a.st0) b.st = a.st; if (!a.els) b.tr = a.tr, b.pc = a.pc, b.pc2 = a.pc2; w.fx.spikeUp(V(it.x, g, it.z), b, 1.75 * it.h * S ** 0.7, this); if (!this.own) continue;
        const c = V(it.x, g + 0.7, it.z); for (const q of w.bodies(p, c, 0.85 * S ** 0.6)) { const u = seen.get(q) || 0; if (u >= 3 || q.sp && this.t - q.sp < 0.1 && u) continue; seen.set(q, u + 1); q.sp = this.t; t1.set(q.pos.x - o.x, 0, q.pos.z - o.z).normalize(); if (form === 'cage' || form === 'under') t1.set(0, 0, 0); strikeAt(w, p, q, b, 0, t1.clone(), x.mul * (u ? 0.4 : 1), { kb: form === 'cage' ? 1 : u ? 3 : 6, up: form === 'cage' ? 3 : u ? 4 : 9.5 }); }
        if (sm <= 0) { sm = 0.05; w.smash(c, 0.95 * S ** 0.6, power('spikes', a, x.mul)); ballKick(w, c, 1, 9, f); } }
    } });
  },
  zone(w, p, a, x) {
    const c = x.m.clone(), g = groundAt(w, c.x, c.y + 1.2, c.z, 14); if (g !== null) c.y = g + 0.04; if (a.when !== 'end' || x.at) p.play('cast', 0.45, { face: 1, el: a.el }); else c.copy(p.pos); const R = 3.5 * (0.6 + 0.4 * a.s) * (x.big || 1); let tk = 0.3;
    base(w, p, a, x, 'zone', Math.min(x.dur, 9), { c, R, update(dt) {
      if (a.pull) for (const d of w.debris) { if (d.home0) continue; const t = d.bd.translation(), dx = c.x - t.x, dz = c.z - t.z, dy = c.y + 1.4 - t.y, L = Math.hypot(dx, dy, dz); if (L < R * 2 && L > 0.5) { const l = d.bd.linvel(), k = 34 * dt / L; d.bd.setLinvel({ x: l.x + dx * k - dz * k * 0.6, y: l.y + dy * k + 16 * dt, z: l.z + dz * k + dx * k * 0.6 }, true); } }
      if (a.pull) { for (const m of w.players) if (m.controlled && w.foe(p, m) && !m.rag && !(m.safe > 0)) { t1.copy(c).sub(m.pos); const L = t1.length(); if (L < R * 1.7 && L > 0.4) { t1.setY(0).normalize(); const k = 52 * dt * (1 - L / (R * 1.9)); shove(m, t1.x * k, 0, t1.z * k, 1); } } }
      if (!this.own || (tk -= dt) > 0) return; tk = 0.45; for (const q of w.bodies(p, t3.copy(c).setY(c.y + 0.6), R - 0.3)) { t1.copy(q.pos).sub(c).setY(0).normalize(); strikeAt(w, p, q, a, 0, t1.clone(), 0.45 * x.mul, { kb: 0.4, up: 0, st: a.st === 'knock' || a.st === 'launch' || a.st === 'pull' ? null : a.st }); }
    } });
  },
  tornado(w, p, a, x) {
    p.play('raise', 0.5, { face: 1, el: a.el }); const c = x.at ? x.at.clone() : p.pos.clone().addScaledVector(x.d, 1.6), v = x.d.clone().setY(0).normalize().multiplyScalar(7.5 * a.v), R = 1.9 * (0.6 + 0.4 * a.s) * (x.big || 1); let tk = 0;
    base(w, p, a, x, 'tornado', 4.2, { c, R, H: 6.5 * a.s ** 0.6, update(dt) { c.addScaledVector(v, dt); const g = groundAt(w, c.x, c.y + 2, c.z, 9); c.y = damp(c.y, g ?? c.y - 1, 9, dt); const T = x.g; if (T && T.hp > 0) { t1.copy(T.pos).sub(c).setY(0).normalize(); v.addScaledVector(t1, 7 * dt).setLength(7.5 * a.v); }
      for (const d of w.debris) { if (d.home0) continue; const t = d.bd.translation(), dx = c.x - t.x, dz = c.z - t.z, L = Math.hypot(dx, dz); if (L < R * 2.4 && t.y < c.y + this.H) { d.bd.setLinvel({ x: -dz / (L + 0.2) * 11 + dx * 3 + v.x, y: 6, z: dx / (L + 0.2) * 11 + dz * 3 + v.z }, true); } }
      if (!this.own || (tk -= dt) > 0) return; tk = 0.5; for (const q of w.bodies(p, t3.copy(c).setY(c.y + 1.5), R)) { t1.set(-(q.pos.z - c.z), 0, q.pos.x - c.x).normalize(); strikeAt(w, p, q, a, 0, t1.clone(), 0.4 * x.mul, { kb: 6.5, up: 9 }); } w.smash(t3.copy(c).setY(c.y + 1.4), R, power('tornado', a, x.mul)); ballKick(w, c, R, 8); } });
  },
  wave(w, p, a, x) {
    p.play('slamcast', 0.5, { face: 1 }); const d = x.d.clone().setY(0).normalize(), c = x.at ? x.at.clone().addScaledVector(d, -1.2) : p.pos.clone().addScaledVector(d, 1), W = 3.4 * (0.6 + 0.4 * a.s) * (x.big || 1), hits = new Set(); let sm = 0;
    base(w, p, a, x, 'wave', 1.25 * a.r, { c, d, W, yaw: Math.atan2(d.x, d.z), update(dt) { c.addScaledVector(d, 15 * a.v * dt); const g = groundAt(w, c.x, c.y + 1.8, c.z, 5); if (g !== null) c.y = damp(c.y, g, 18, dt); else c.y -= 6 * dt; w.fx.waveStep(this); if (!this.own) return; for (const q of w.bodies(p, t3.copy(c).setY(c.y + 0.6), W / 2 + 0.2)) if (!hits.has(q)) { hits.add(q); strikeAt(w, p, q, a, 0, d.clone(), x.mul, { up: 7 }); } if ((sm -= dt) <= 0) { sm = 0.12; w.smash(t3.copy(c).setY(c.y + 1), W * 0.42, power('wave', a, x.mul)); ballKick(w, c, W / 2, 12, d); } } });
  },
  wall(w, p, a, x) {
    p.play('raise', 0.5, { face: 1, el: a.el }); const d = x.d.clone().setY(0).normalize(), s = V(-d.z, 0, d.x), c = x.at ? x.at.clone().addScaledVector(d, 1.4) : p.pos.clone().addScaledVector(d, 3), n = 5, H = 2.7 * a.s ** 0.6, pcs = [];
    for (let i = 0; i < n; i++) { const o = (i - 2) * 1.25 * a.s ** 0.5, P = c.clone().addScaledVector(s, o).addScaledVector(d, -Math.abs(o) * 0.12); P.y = (groundAt(w, P.x, P.y + 1.8, P.z, 6) ?? P.y); const cl = w.phys.createCollider(w.R.ColliderDesc.cuboid(0.64 * a.s ** 0.5, H / 2, 0.36).setTranslation(P.x, P.y - H, P.z).setRotation({ x: 0, y: Math.sin(Math.atan2(d.x, d.z) / 2), z: 0, w: Math.cos(Math.atan2(d.x, d.z) / 2) }).setCollisionGroups(G.static)); w.owner.set(cl.handle, { wall: 1 }); const q = { id: x.id, i, by: p, p: P, hp: 70, cl, H, up: 0, delay: i * 0.05 + Math.abs(i - 2) * 0.03, alive: true }; pcs.push(q); w.walls.push(q); }
    base(w, p, a, x, 'wall', Math.min(9, Math.max(6, x.dur === 1e9 ? 6 : x.dur)), { pcs, yaw: Math.atan2(d.x, d.z), W: 1.28 * a.s ** 0.5, update(dt) { for (const q of pcs) { if (!q.alive) continue; if (q.hp <= 0) { this.drop(q); continue; } q.up = clamp((this.t - q.delay) / 0.22, 0, 1); q.cl.setTranslation({ x: q.p.x, y: q.p.y - H + H * 1.5 * smooth(q.up), z: q.p.z }); } if (this.own && a.st === 'burn' && (this.tk = (this.tk || 0) - dt) <= 0) { this.tk = 0.4; for (const q of pcs) if (q.alive) for (const b of w.bodies(p, q.p.clone().setY(q.p.y + 0.7), 0.7)) strikeAt(w, p, b, { ...a, dmg: 4 }, 0, d.clone(), 1, { kb: 2 }); } }, drop(q) { if (!q.alive) return; q.alive = false; w.owner.delete(q.cl.handle); w.phys.removeCollider(q.cl, true); w.walls.splice(w.walls.indexOf(q), 1); w.fx.wallBreak(q, a); }, finish() { pcs.forEach((q) => this.drop(q)); } });
  },
  /** Ladders, bridges, towers, houses: solid pieces that can be stood on, climbed and broken. */
  build(w, p, a, x) {
    const old = w.effects.filter((e) => e.kind === 'build' && e.p === p && !e.dead); while (old.length > 2) old.shift().dead = true; if (!p.mv) p.play('raise', 0.5, { face: 1, el: a.el });
    const fall = (E, q) => { if (!dropPiece(w, q)) return; w.fx.pieceBreak(q, a); for (const o of E.pcs) if (o.alive && o.on && o.on.every((k) => E.pcs[k] && !E.pcs[k].alive)) fall(E, o); }, touch = a.dmg && !['knock', 'launch', 'pull', undefined].includes(a.st), life = Math.min(a.life || 14, 30);
    if (a.form === 'path') { let last = null, n = 0; return base(w, p, a, x, 'build', x.steady ? 1e9 : a.life || 7, { pcs: [], P: p.pos.clone(), yaw: 0, path: 1, update(dt) { if (p.hp <= 0) this.dead = true; for (const q of this.pcs.slice()) if ((q.t += dt) > 3 || q.hp <= 0) { fall(this, q); this.pcs.splice(this.pcs.indexOf(q), 1); } if (p.rag || p.climb || this.dead || Math.hypot(p.vel.x, p.vel.z) < 1 || last && last.distanceTo(p.pos) < 0.95) return; if (p.vel.y > 2.5 && !p.ground) return; (last = last || V()).copy(p.pos); const q = pathTile(w, p, a, this.id, n++); this.pcs.push(q); w.fx.tile(this, q); }, finish() { for (const q of this.pcs) fall(this, q); } }); }
    const R = raise(w, p, a, x, (X, y, z, L) => groundAt(w, X, y, z, L)), seen = new Set(); let tk = 0;
    base(w, p, a, x, 'build', x.at || a.form === 'cage' ? Math.min(a.life || 5, BUILDS[a.form]?.life || 5, 6) : life, { ...R, update(dt) {
      this.step(this.t); for (const q of this.pcs) if (q.alive && q.hp <= 0) fall(this, q); if (!this.pcs.some((q) => q.alive && !q.ghost)) this.dead = true;
      if (!this.own) return; if (this.t < 0.9 && a.dmg) for (const q of this.pcs) if (q.alive && !q.ghost && q.lift && q.up > 0 && q.up < 1) for (const b of w.bodies(p, t3.set(q.c.x, q.c.y - q.lift * (1 - q.up) + q.e.y, q.c.z), Math.max(q.e.x, q.e.z) * 0.8)) if (!seen.has(b)) { seen.add(b); strikeAt(w, p, b, a, 0, t1.copy(b.pos).sub(this.P).setY(0).normalize().clone(), 1, { kb: a.form === 'cage' ? 0 : 4, up: a.form === 'cage' ? 0 : 9 }); }
      if (touch && (tk -= dt) <= 0) { tk = 0.45; for (const b of w.bodies(p, this.P, 9)) { t3.copy(b.pos).setY(b.pos.y + 0.8); if (this.pcs.some((q) => q.alive && !q.ghost && gapTo(q, t3) < 0.75)) strikeAt(w, p, b, a, 0, t1.copy(b.pos).sub(this.P).setY(0).normalize().clone(), 0.45, { kb: 1.5, up: 0.4 }); } }
    }, finish() { for (const q of this.pcs) if (dropPiece(w, q)) w.fx.pieceBreak(q, a); } });
  },
  trap(w, p, a, x) {
    const n = x.n ?? 1; p.play('throw', 0.4, { face: 1 }); for (let i = 0; i < n; i++) { const an = i / n * 6.283 + p.yaw, r = n > 1 ? 1.8 : x.at ? 0.2 : 1.4, c = (x.at || p.pos).clone(); c.x += Math.sin(an) * r; c.z += Math.cos(an) * r; const g = groundAt(w, c.x, c.y + 1.4, c.z, 14); if (g === null) continue; c.y = g; base(w, p, a, x, 'trap', 16, { id: x.id + ':' + i, c, S: a.s, update() { if (this.own && this.t > 0.7 && w.bodies(p, c, 1.35 * a.s ** 0.5).length) w.emit({ t: 'end', id: this.id, o: arr(c) }); }, impact(o) { this.dead = true; const R = 3 * (0.6 + 0.4 * a.s); o.y += 0.4; w.fx.nova(o, a, R, 1); gustDebris(w, o, R + 1, 11); if (this.own) area(w, p, o, R, a, x.mul, power('trap', a, 1)); } }); }
  },
  summon(w, p, a, x) { units(w, p, a, x, 'summon', a.n, 28 * (0.6 + 0.4 * a.s) * (a.scale > 1.2 ? 1.4 : 1), 11); },
  clone(w, p, a, x) { units(w, p, { ...a, arch: 'human', clone: 1, dmg: 5 }, x, 'clone', a.n, 14, 7); },
  shield(w, p, a, x) { base(w, p, a, x, 'shield', x.steady ? 1e9 : Math.min(5, x.dur), { update() { if (p.hp <= 0) this.dead = true; else if (!x.steady || this.t % 7 < 2.2) p.st.shield = 0.12; } }); },
  heal(w, p, a, x) { let tk = 0; p.play('raise', 0.5, { el: 'light' }); base(w, p, a, x, 'heal', x.steady ? 1e9 : x.at ? 0.7 : 2.4, { update(dt) { if (p.hp <= 0) { this.dead = true; return; } if (w.host && (tk -= dt) <= 0) { tk = x.steady ? 1 : 0.4; const d = x.steady ? 1.6 : 5.5; if (p.hp < p.max) { p.hp = Math.min(p.max, p.hp + d); w.emit({ t: 'h', f: -1, to: p.id, hp: +p.hp.toFixed(1), d: -d, k: [0, 0, 0], s: [], el: 'nature', c: 0, dot: 1 }); } } } }); },
  power(w, p, a, x) { buff(w, p, a, x, 'power'); }, invis(w, p, a, x) { buff(w, p, a, x, 'invis'); }, giant(w, p, a, x) { buff(w, p, a, x, 'giant'); },
  dance(w, p, a, x) { p.play('dance', 2.4); if (x.own && !p.mv) p.mv = { type: 'dance', t: 0, dur: 2, d: V(), pow: 1 }; base(w, p, a, x, 'aura', 2.2, { R: 4.5, update() { if (this.own && !this.did && this.t > 0.5) { this.did = 1; for (const q of w.bodies(p, p.pos, 5)) strikeAt(w, p, q, { ...a, dmg: 6, st: 'confuse' }, 0, V(0, 1, 0), 1, { kb: 3 }); } } }); },
  grapple(w, p, a, x) {
    p.play('grapple', 0.6, { face: 1 }); const L = 32 * a.r, h = w.ray(x.o, x.d, L, G.qSolid), T = x.g, dT = T ? T.pos.distanceTo(p.pos) : 1e9, ok = h || T && dT < L; const to = T && (!h || dT < h.d + 1) ? T.pos.clone().setY(T.pos.y + 0.9) : x.o.clone().addScaledVector(x.d, h ? h.d : L);
    const reel = 0.09 + to.distanceTo(x.o) / 160; if (x.own && ok) w.wait(reel, () => { if (p.hp <= 0 || p.rag) return; p.stopMove(); p.ground = false; p.jg = 0.3; p.mv = { type: 'grapple', t: 0, dur: 1.5, sp: MOVE.grapple[1] * Math.min(1.35, a.pow || 1), to, pow: a.pow || 1, d: x.d.clone(), dir: 1 }; if (T && dT < L && to.distanceTo(T.pos) < 2) strikeAt(w, p, T, a, 0, x.d.clone().setY(0).negate(), 1, { kb: 5 }); });
    base(w, p, a, x, 'grapple', ok ? 1.5 : 0.4, { to, reel, ok, update() { if (p.hp <= 0 || this.t > reel + 0.12 && (p.controlled ? !p.mv || p.mv.type !== 'grapple' : p.pos.distanceTo(to) < 2.4)) this.dead = true; } });
  },
  pull(w, p, a, x) { cone(w, p, a, x, 14 * a.r, 0.72, -1); }, push(w, p, a, x) { cone(w, p, a, x, 7.5 * a.r * a.s ** 0.5, 0.5, 1); },
  orbit(w, p, a, x) { const hit = new Map(), R = 2 + 0.35 * a.s; base(w, p, a, x, 'orbit', x.dur, { R, ang: a.els ? x.j / a.els.length * 6.283 / a.n : 0, pts: Array.from({ length: a.n }, () => V()), update(dt) { if (p.hp <= 0) { this.dead = true; return; } this.ang += dt * 3.6 * a.v; this.pts.forEach((q, i) => { const g = this.ang + i / a.n * 6.283; q.set(p.pos.x + Math.sin(g) * R, p.pos.y + 1 + Math.sin(g * 2) * 0.15, p.pos.z + Math.cos(g) * R); }); if (!this.own) return; for (const q of w.bodies(p, t3.copy(p.pos).setY(p.pos.y + 0.9), R + 0.5)) { const d = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z); if (d < R - 1.1 || w.time < (hit.get(q) || 0)) continue; hit.set(q, w.time + 0.75); t1.copy(q.pos).sub(p.pos).setY(0).normalize(); strikeAt(w, p, q, a, 0, t1.clone(), x.mul); } } }); },
  aura(w, p, a, x) { const R = 2.5 * (0.6 + 0.4 * a.s); let tk = 0; base(w, p, a, x, 'aura', x.dur, { R, update(dt) { if (p.hp <= 0) { this.dead = true; return; } if (!this.own || (tk -= dt) > 0) return; tk = 0.5; for (const q of w.bodies(p, t3.copy(p.pos).setY(p.pos.y + 0.9), R - 0.3)) { t1.copy(q.pos).sub(p.pos).setY(0).normalize(); strikeAt(w, p, q, a, 0, t1.clone(), 0.5 * x.mul, { kb: 2.4, up: 0.3 }); } } }); },
  trail(w, p, a, x) {
    const drops = [], last = p.pos.clone(), tied = !x.steady && !!x.move && !['speed', 'blink'].includes(x.move.m), hit = new Map(); let born = 0;
    base(w, p, a, x, 'trail', 1e9, { drops, tied, R: 0.95 * a.s ** 0.5, update(dt) {
      if (p.hp <= 0 || !x.steady && this.t > (tied ? 5 : 3)) this.closing = true;
      if (!this.closing) { const L = Math.hypot(p.pos.x - last.x, p.pos.z - last.z); if (L > 0.75) { const k = Math.min(8, Math.floor(L / 0.75)); for (let i = 1; i <= k; i++) { const P = V(last.x + (p.pos.x - last.x) * i / k, last.y + (p.pos.y - last.y) * i / k, last.z + (p.pos.z - last.z) * i / k); const g = groundAt(w, P.x, P.y + 0.6, P.z, 3.4); drops.push({ p: g === null ? P : P.setY(g + 0.03), t: 0, air: g === null, n: born++ }); } last.copy(p.pos); while (drops.length > 46) drops.shift(); } }
      for (const d of drops) d.t += dt; while (drops.length && drops[0].t > 2.6) drops.shift(); if (this.closing && !drops.length) this.dead = true;
      if (!this.own || !drops.length) return; for (const q of [...w.enemies(p), ...w.minions]) { if (q.minion && q.p === p || w.time < (hit.get(q) || 0)) continue; for (const d of drops) if (Math.abs(q.pos.y - d.p.y) < 1.3 && Math.hypot(q.pos.x - d.p.x, q.pos.z - d.p.z) < this.R + 0.25) { hit.set(q, w.time + 0.45); strikeAt(w, p, q, a, 0, V(0, 0, 0), x.mul, { kb: 0, up: a.st === 'launch' || a.st === 'knock' ? 4 : 0 }); break; } } } });
  },
  ride(w, p, a, x) {
    const hit = new Map(), sp = { quad: 1.35, horse: 1.5, car: 1.6, truck: 1.35, train: 1.5, tank: 1.15, motorbike: 1.75, bike: 1.35, sled: 1.55, skateboard: 1.5, dragon: 1.4, plane: 1.6, elephant: 1.15 }[a.arch] || 1.35, S = a.s * (a.scale || 1);
    p.mount = { arch: a.arch, speed: sp * (x.steady ? 0.88 : 1) * a.v ** 0.5, fly: a.fly, eff: null, morph: a.morph }; const M = p.mount; w.fx.mount && w.fx.mount(p, a);
    base(w, p, a, x, 'ride', x.dur, { M, S, tk: 1.5, update(dt) { if (p.hp <= 0) { this.dead = true; return; } if (!this.own) return; const v = Math.hypot(p.vel.x, p.vel.z); const f = fwd(p.yaw); t3.copy(p.pos).addScaledVector(f, 0.7 * S).setY(p.pos.y + 0.8); for (const q of w.bodies(p, t3, 0.95 * Math.min(1.8, S))) { if (w.time < (hit.get(q) || 0) || v < 1.5 && a.st !== 'freeze' && a.st !== 'burn') continue; hit.set(q, w.time + 1); t1.copy(f).multiplyScalar(0.8).add(t2.copy(q.pos).sub(p.pos).setY(0).normalize()).normalize(); strikeAt(w, p, q, a, 0, t1.clone(), x.mul * clamp(v / 9, 0.5, 1.3), { kb: 3 + v * 0.75 }); } if (v > 9 && w.map && (this.sm = (this.sm || 0) - dt) <= 0) { this.sm = 0.15; const h = w.ray({ x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z }, f, 1.7, G.qStatic); if (h && Math.abs(h.n.y) < 0.4) w.smash(t3, 1, power('ride', a, v / 12)); } ballKick(w, t3, 0.6 * S, v * 0.8, f.setY(0.2));
      if (a.shoots && (this.tk -= dt) <= 0) { const T = w.target(p, p.eye(), fwd(p.aimYaw, p.aimPitch), 30, 0.3); if (T) { this.tk = 1.6; shot(w, p, x, p.eye(), T, a, 'cannonball', 8, 1); } } }, finish() { if (p.mount === M) p.mount = null; w.fx.dismount && w.fx.dismount(p, a); } });
  },
};
Object.assign(makers, shotMakers({ hurt: (...z) => hurt(...z), make: (k, ...z) => makers[k](...z) }), packMakers({ base, area, groundAt, strikeAt, ballKick, gust: gustDebris, make: (k, ...z) => makers[k](...z) }), travelMakers({ base, area, strikeAt }), featMakers({ base, area, strikeAt, gust: gustDebris, make: (k, ...z) => makers[k](...z) }));
function buff(w, p, a, x, k) { p.play('raise', 0.5, { el: a.el }); base(w, p, a, x, k, x.steady ? 1e9 : Math.min(x.dur, k === 'invis' ? 5 : 7), { update() { if (p.hp <= 0) { this.dead = true; return; } p.st[k] = 0.15; if (k === 'giant') p.big = x.steady ? 1.35 : 1.5 + 0.15 * a.s; if (k === 'invis' && x.steady) p.st.invis = this.t % 8 < 4 ? 0.15 : 0; } }); }
function cone(w, p, a, x, L, c, s) { p.play(s > 0 ? 'slamcast' : 'grapple', 0.45, { face: 1 }); const o = x.o.clone(); base(w, p, a, x, s > 0 ? 'push' : 'pull', 0.5, { o, d: x.d.clone(), L }); const m = o.clone().addScaledVector(x.d, L / 2); if (s > 0) gustDebris(w, m, L * 0.7, 14); if (!x.own) return; for (const q of w.bodies(p, m, L / 2 + 0.5)) { t1.copy(q.pos).sub(p.pos).setY(0); const D = t1.length(); t1.normalize(); if (t1.dot(t2.copy(x.d).setY(0).normalize()) < c) continue; strikeAt(w, p, q, a, 0, t1.clone().multiplyScalar(s), x.mul, { kb: s > 0 ? 14 : clamp(D * 1.35, 5, 15), up: 5, st: a.st === 'pull' || a.st === 'knock' ? null : a.st }); } if (s > 0) w.smash(o.clone().addScaledVector(x.d, 2.4), 1.5, power('push', a, 1)); ballKick(w, m, L / 2, 15, x.d.clone().multiplyScalar(s)); }
function shot(w, p, x, o, T, a, arch, dmg, s) { t1.copy(T.pos).setY(T.pos.y + 0.8).sub(o).normalize(); w.emit({ t: 'act', shot: 1, p: p.id, id: nid(w, p), o: arr(o.clone().addScaledVector(t1, 0.4)), d: arr(t1), sp: { arch, el: a.el, dmg, st: ['freeze', 'stun', 'root'].includes(a.st) ? 'slow' : a.st, s } }); }
function units(w, p, a, x, kind, n, hp, life) {
  p.play('raise', 0.6, { el: a.el }); const list = [], sz = clamp((a.scale || 1) * a.s, 0.5, 2.4), still = a.arch === 'turret';
  const E = base(w, p, a, x, kind, x.steady ? 14 : life, { units: list, update(dt) {
    let any = false; for (const u of list) { if (u.hp <= 0) { if (!u.gone) { u.gone = 1; w.fx.unitDie(u, a); if (kind === 'clone' && this.own) area(w, p, u.pos.clone().setY(u.pos.y + 0.7), 2.2, { ...a, k: 'nova', dmg: 7 }, 1, 25); } continue; } any = true; u.cd -= dt; u.at += dt;
      const T = [...w.enemies(p), ...w.minions.filter((m) => m.p !== p && !(m.p.team && m.p.team === p.team))].filter((q) => !(q.st && q.st.invis)).sort((q, s) => q.pos.distanceToSquared(u.pos) - s.pos.distanceToSquared(u.pos))[0];
      const G0 = T || p; t1.copy(G0.pos).sub(u.pos); const D = Math.hypot(t1.x, t1.z), want = a.shoots ? 9 : 1 + sz * 0.35; if (D > 0.1) u.yaw = dampA(u.yaw, Math.atan2(t1.x, t1.z), 9, dt); const sp = still || D < want * (T ? 1 : 2.4) ? 0 : 6.2;
      u.vel.x = damp(u.vel.x, D > 0.1 ? t1.x / D * sp : 0, 7, dt); u.vel.z = damp(u.vel.z, D > 0.1 ? t1.z / D * sp : 0, 7, dt); for (const o of list) if (o !== u && o.hp > 0) { const ox = u.pos.x - o.pos.x, oz = u.pos.z - o.pos.z, L = Math.hypot(ox, oz); if (L < 1.1 * sz && L > 0.01) { u.vel.x += ox / L * 14 * dt; u.vel.z += oz / L * 14 * dt; } }
      const f = sp && w.ray({ x: u.pos.x, y: u.pos.y + 0.5, z: u.pos.z }, t2.set(u.vel.x, 0, u.vel.z).normalize(), 0.7, G.qStatic); if (f && !a.fly) { u.vel.x = u.vel.z = 0; if (u.gr) { u.vel.y = 9; u.gr = 0; } } if (!f || a.fly) { u.pos.x += u.vel.x * dt; u.pos.z += u.vel.z * dt; } else { u.pos.x -= t2.x * 0.02; u.pos.z -= t2.z * 0.02; }
      const g = groundAt(w, u.pos.x, u.pos.y + 1, u.pos.z, 12); if (a.fly) u.pos.y = damp(u.pos.y, Math.max(G0.pos.y + (D < 2.4 ? 0.7 : 1.9), (g ?? -99) + 0.6), 4, dt); else { u.vel.y -= 24 * dt; u.pos.y += u.vel.y * dt; if (g !== null && u.pos.y <= g) { u.pos.y = g; u.vel.y = 0; u.gr = 1; } }
      if (u.pos.y < w.map.killY) u.hp = 0; if (T && u.cd <= 0 && D < want + 0.6 && Math.abs(t1.y) < (a.shoots ? 9 : 2)) { u.cd = a.shoots ? 1.5 : 0.95; u.at = 0; if (this.own) { if (a.shoots) shot(w, p, x, u.pos.clone().setY(u.pos.y + 0.9 * sz), T, a, a.shot || 'orb', a.dmg, 0.7); else strikeAt(w, p, T, a, 0, t1.setY(0).normalize().clone(), 1, { kb: 4 + sz }); } } } if (!any || p.hp <= 0) this.dead = true;
  }, finish() { for (const u of list) if (u.hp > 0) { u.hp = 0; w.fx.unitDie(u, a); } } });
  for (let i = 0; i < n; i++) { const g = (i / n) * 6.283 + p.yaw + 0.6, P = (x.at || p.pos).clone(); P.x += Math.sin(g) * 1.7; P.z += Math.cos(g) * 1.7; if (groundAt(w, P.x, P.y + 1.5, P.z, 5) === null) P.copy(p.pos); P.y += 0.4; const u = { minion: true, i, p, eff: E, pos: P, vel: V(kind === 'clone' ? Math.sin(g) * 6 : 0, 3, 0), yaw: p.yaw, hp, size: sz, cd: 0.7 + i * 0.2, at: 9, st: {} }; list.push(u); w.fx.unitBorn(u, a); }
}
