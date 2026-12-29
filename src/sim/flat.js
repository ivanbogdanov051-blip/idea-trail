// The 2D platformer. The same world, abilities and rules, but everything happens on one sheet (z = 0) seen from the side:
// x is left and right, y is up and down. This file keeps players and effects on that sheet, adds the platformer moves,
// and holds the side-view maps and games.
import { V, clamp } from './util.js';
import { G } from './groups.js';
import { Builder, T } from './maps.js';
import { flierOf } from './flight.js';

export const FACE = Math.PI / 2;
export const sideOf = (yaw) => (Math.sin(yaw) < 0 ? -1 : 1);

// ───── staying on the sheet ─────
/** Before a player's step: no steering into the picture, and aiming only left or right (up and down is the pitch). */
export function snap(p) { p.in.z = 0; p.aimYaw = sideOf(p.aimYaw) * FACE; }
/** After it: whatever a move or a blow did, bring them back. Limp bodies are pulled back softly. */
export function hold(p) {
  if (!p.controlled) return;
  if (p.rag) { for (const b of p.rag.bodies) if (b) { const l = b.linvel(), t = b.translation(); b.setLinvel({ x: l.x, y: l.y, z: l.z * 0.88 - t.z * 1.4 }, true); } return; }
  p.pos.z = 0; p.vel.z = 0; const t = p.body.translation(); if (Math.abs(t.z) > 1e-4) p.body.setTranslation({ x: t.x, y: t.y, z: 0 }, true);
}
const VEC = ['pos', 'c', 'o', 'd', 'to', 'from', 'at', 'm', 'v', 'top', 'bot'];
/** The same for shots, waves, zones and summoned helpers. A fan that would open sideways opens up and down instead. */
export function flatten(e, born) {
  const v = e.vel; if (v && v.isVector3 && v.z) { if (born) { const L = v.length(); v.y -= v.z; v.z = 0; v.setLength(L); } else v.z = 0; }
  if (born && e.kind === 'proj' && e.pos && e.pos.z) e.pos.y -= e.pos.z * 0.45;
  for (const k of VEC) { const q = e[k]; if (q && q.isVector3) q.z = 0; }
  if (e.units) for (const u of e.units) { if (u.pos) u.pos.z = 0; if (u.vel) u.vel.z = 0; }
  if (born && e.kind === 'strike' && e.items) for (const i of e.items) i.z = 0;
}

// ───── planks you can jump up through and drop down through ─────
export const treads = (p, k) => !(p.dropT > 0) && p.pos.y > k.p.y + k.s.y / 2 - 0.25;
export const plank = (o) => !!(o && o.block && o.block.role === 'plat');
export const hooks = (w) => ({
  filterContactPair(a, b) { const A = w.owner.get(a), B = w.owner.get(b), p = A && A.player || B && B.player, k = plank(A) ? A.block : plank(B) ? B.block : null; return !p || !k || treads(p, k) ? 1 : null; },
  filterIntersectionPair: () => true,
});

/** Second jump, wall slide, wall jump, short hops and dropping through planks. */
export function tricks(p, I, ix, dt) {
  const w = p.w; if (p.dropT > 0) p.dropT -= dt;
  if (p.ground) { p.dj = 0; if (I.dn && plank(p.floor) && !p.mv) { p.dropT = 0.26; p.ground = false; p.jg = 0.2; p.coy = 0; p.vel.y = -3; p.started = false; } return; }
  if (p.mv || p.climb || p.lad || p.rope || p.tapGo || p.perk || p.kbT > 0 || flierOf(p) || p.st.freeze || p.st.stun || p.st.root) { p.hop = 0; return; }
  const s = Math.abs(ix) > 0.4 ? Math.sign(ix) : 0, h = s && w.ray({ x: p.pos.x, y: p.pos.y + 0.9, z: 0 }, { x: s, y: 0, z: 0 }, 0.52, G.qStatic), wall = h && Math.abs(h.n.x) > 0.7 && !plank(h.o);
  p.slideW = 0; if (wall && p.vel.y < -3.4 && !I.dn) { p.vel.y = -3.4; p.started = false; p.slideW = s; }
  if (p.jb > 0 && p.coy <= 0) {
    if (wall) { p.vel.set(-s * 8.6, 10.2, 0); p.kbT = 0.15; } else if (!p.dj) { p.dj = 1; p.vel.y = 9.8; if (s && p.vel.x * s < 4) p.vel.x = s * 6; } else return;
    p.jb = 0; p.jg = 0.12; p.hop = 1; p.started = false; w.fx.jump(p); w.send({ t: 'jp', p: p.id }); p.play('leap', 0.45); return;
  }
  if (p.vel.y < 4) p.hop = 0; else if (p.hop && !p.brain && !I.jump) { p.vel.y -= 46 * dt; p.started = false; } // let go early for a small hop
}

// ───── computer players ─────
/** After the ordinary thinking: aim along the sheet, save a bad jump with the second one, drop through planks. */
export function botSide(b, foe, D) {
  const p = b.p, I = p.in, n = b.path && b.path[b.k]; I.z = 0; I.dn = false;
  if (foe && D < 26) { const x = foe.pos.x - p.pos.x; if (Math.abs(x) > 0.25) p.aimYaw = Math.sign(x) * FACE; } else if (Math.abs(I.x) > 0.2) p.aimYaw = Math.sign(I.x) * FACE;
  if (n && n.ty === 3 && p.ground) { I.dn = true; I.jump = false; }
  if (!p.ground && !p.mv && !p.dj && p.vel.y < -2 && (n ? n.y > p.pos.y - 0.4 : !p.w.ray({ x: p.pos.x, y: p.pos.y + 0.4, z: 0 }, { x: 0, y: -1, z: 0 }, 6, G.qStatic))) I.jump = true;
}

// ───── maps ─────
// Everything stands on whole metres, so the walk grid that proves a map can be finished sees every edge.
const DEEP = 3.6;
class Side {
  constructor(seed, o) { this.b = new Builder(seed, { flat: 1, rebuild: 6, ...o }); this.r = this.b.r; this.m = this.b.m; }
  /** Solid ground to stand on from x0 to x1, with rock under it. */
  floor(x0, x1, y, mat = 'snow', o = {}) {
    const { deep = 4, ...q } = o, a = x0 - 0.4, w = x1 - x0 + 0.8, n = Math.max(1, Math.round(w / 2.6)); for (let i = 0; i < n; i++) this.b.slab(a + (i + 0.5) * w / n, y, 0, w / n, DEEP, 0.9, mat, { hp: 62, ...q });
    if (deep) this.b.box(a + w / 2, y - 0.9 - deep, 0, w - 0.2, deep, DEEP - 0.3, 'rock', { anchored: true, lock: 1 });
  }
  /** Planks: jump up through them, press down to drop. */
  plat(x0, x1, y, mat = 'plank', o = {}) { const a = x0 - 0.4, w = x1 - x0 + 0.8, n = Math.max(1, Math.round(w / 2.4)); for (let i = 0; i < n; i++) this.b.slab(a + (i + 0.5) * w / n, y, 0, w / n, DEEP - 0.7, 0.32, mat, { role: 'plat', hp: 40, ...o }); }
  box(x, y, w, h, mat, o) { return this.b.box(x, y, 0, w, h, DEEP - 0.8, mat, o); }
  /** A snowman small enough to jump over. */
  man(x, y) { this.b.prop('snowman', x, y, 0, [0.85, 1.35, 0.85], 'snow', { hp: 14 }); }
  /** Ground behind the players' sheet with things standing on it. */
  back(x0, x1, y, k = 1) {
    const b = this.b, r = this.r; b.slab((x0 + x1) / 2, y - 0.05, -5, x1 - x0 + 0.8, 6.4, 1.2, 'snow', { hp: 1e9, lock: 1 }); let x = x0 + 1.5;
    while (x < x1 - 1) { const q = r(); if (q < 0.17 * k && x < x1 - 6) { b.house(x + 2.6, -5.4, y - 0.05, 5, 4, 3, r.pick(['brick', 'plaster', 'wood']), 's'); this.m.lamps.push([x + 2.6, y + 2.2, -3]); x += 6.4; } else if (q < 0.7) { b.pine(x, y - 0.05, -r.r(3.4, 7), r.r(0.7, 1.15)); x += r.r(1.7, 3); } else if (q < 0.84) { b.lamp(x, y - 0.05, -2.7); x += 2; } else { b.snowman(x, y - 0.05, -2.9); x += 2; } }
  }
  /** Round snowy hills far behind, with trees on top. */
  hills(x0, x1, y) { const b = this.b, r = this.r; for (let x = x0 - 24; x < x1 + 24; x += r.r(12, 17)) { const s = r.r(17, 27), z = -r.r(27, 40), top = y - r.r(3, 8); b.prop('ball', x, top - s, z, [s, s, s], 'snow', { anchored: true, lock: 1, hp: 1e9 }); for (let i = 0; i < 2; i++) { const q = r.r(-0.2, 0.2) * s; b.pine(x + q, top - (s / 2 - Math.sqrt(s * s / 4 - q * q)) - 0.3, z, r.r(1.1, 1.7)); } } }
  done() { const m = this.b.done(); m.bounds.minZ = m.bounds.maxZ = 0; return m; }
}
/** Where planks hang in the open maps: [first metre, last metre, height]. Every step up is one plain jump. */
const HANG = [
  [[-10, -6, 1.7], [6, 10, 1.7], [-3, 3, 3.4], [-9, -5, 5.1], [5, 9, 5.1], [-2, 2, 6.8]],
  [[-2, 2, 1.7], [-13, -11, 1.7], [11, 13, 1.7], [-10, -4, 3.4], [4, 10, 3.4], [-2, 2, 5.1]],
  [[-11, -7, 1.7], [-6, -2, 3.4], [0, 4, 5.1], [6, 10, 3.4], [11, 13, 1.7], [-5, -3, 6.8]],
];
function hang(s, o = {}) { const L = s.r.pick(HANG), f = s.r.sign(), mats = s.r.pick([['plank', 'plank'], ['plank', 'candy'], ['ice', 'plank']]); for (const [a, c, y] of L) { const [x0, x1] = f > 0 ? [a, c] : [-c, -a]; s.plat(x0, x1, y, mats[Math.round(y / 1.7) % 2], o); s.m.goals.push([Math.round((x0 + x1) / 2), y, 0]); s.spots.push([x0, y], [Math.round((x0 + x1) / 2), y], [x1, y]); } return L; }
const crates = (s, W) => { for (let i = 0; i < 4; i++) { const x = s.r.i(-W + 5, W - 5), q = s.r(); if (Math.abs(x) < 2) continue; if (q < 0.4) s.box(x, 0, 1.5, 1.4, 'wood', { hp: 34 }); else if (q < 0.7) s.b.gift(x, 0, 0, s.r.r(0.8, 1.2)); else s.man(x, 0); } };
const row4 = (s, xs, y = 0) => { for (const x of xs) s.b.spawn(x, y + T, 0, x < 0 ? FACE : -FACE); };

export const FLAT_MAPS = {
  /** A run to the right over gaps, planks, swinging logs and crushers. */
  ledges(seed) {
    const s = new Side(seed, { name: 'Frostbite Ledges', theme: ['dusk', 'candy', 'aurora'][seed % 3], deep: 11, rebuild: 5 }), { b, r, m } = s; let x = 0, y = 0; const mats = ['snow', 'ice', 'stone', 'candy'];
    const rest = (first) => { s.floor(first ? -5 : x, x + 5, y, 'snow', { hp: 1e9, lock: 1 }); s.back(first ? -5 : x, x + 5, y, 0.7); m.checks.push({ x: x + 2, y: y + T, z: 0, yaw: FACE, r: 2.6 }); if (!first) { for (const d of [0, 4]) b.box(x + d, y, -1.55, 0.35, 3.4, 0.35, 'candy', { anchored: true }); b.box(x + 2, y + 3.4, -1.55, 5, 0.45, 0.45, 'candy', { cap: 1, anchored: true }); } x += 5; };
    const log = (cx, cy, phase, mat = 'wood') => m.movers.push({ kind: 'swing', p: [cx, cy + 7.2, 0], rate: 0.27, phase, arc: 1, hazard: 1, reach: 8, mat, parts: [{ geo: 'box', s: [0.18, 5, 0.18], o: [0, -2.5, 0] }, { geo: 'box', s: [1.5, 1.3, 2.4], o: [0, -5.5, 0], mat: 'metal' }] });
    const segs = {
      hops() { for (let i = r.i(4, 6); i; i--) { const far = r() < 0.5; x += far ? 4 : 3; y += far ? r.r(-0.6, 0.35) : r.r(-0.3, 1.1); s.floor(x, x + 2, y, r.pick(mats), { deep: 0 }); x += 2; } x += 3; },
      stairs() { x += 1; for (let i = 0; i < 5; i++) { y += r.r(1.1, 1.4); s.floor(x, x + 1, y, i % 2 ? 'ice' : 'stone', { deep: 2 }); x += 2; } },
      planks() { x += 1; s.floor(x, x + 8, y, 'snow'); s.back(x, x + 8, y, 0.3); s.plat(x + 1, x + 4, y + 1.6); s.plat(x + 5, x + 8, y + 3.2); s.b.gift(x + 7, y, 0); x += 10; y += 4.7; },
      logs() { x += 1; s.floor(x, x + 11, y, 'plank', { deep: 0 }); log(x + 3, y, 0); log(x + 8, y, 0.35); x += 12; },
      wheel() { x += 1; s.floor(x, x + 12, y, 'ice'); m.movers.push({ kind: 'wheel', p: [x + 6, y + 4.3, 0], rate: r.sign() * 0.13, hazard: 1, reach: 6, mat: 'candy', parts: [{ geo: 'box', s: [0.45, 7.2, 1.2], o: [0, 0, 0] }, { geo: 'cyl', s: [1.2, 1.6, 1.2], o: [0, 0, 0], mat: 'metal', q: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] }] }); x += 13; },
      ferry() { for (let i = 0; i < 3; i++) { s.floor(x + 3 + i * 4, x + 4 + i * 4, y - 0.5, 'stone', { deep: 0 }); } m.movers.push({ kind: 'slide', p: [x + 7.5, y + 1.3, 0], d: [4.4, 0.3, 0], rate: 0.13, mat: 'metal', parts: [{ geo: 'box', s: [3, 0.45, 2.6], o: [0, 0, 0] }] }); x += 15; },
      bouncy() { x += 1; s.floor(x, x + 7, y, 'snow'); b.slab(x + 2, y + 0.12, 0, 2, 2.6, 0.2, 'candy', { role: 'bounce', pow: 16.5, hp: 50 }); s.plat(x + 3, x + 5, y + 1.6); s.plat(x + 6, x + 8, y + 3.2, 'candy'); x += 10; y += 4.7; },
      crates() { x += 1; s.floor(x, x + 10, y, 'snow'); s.back(x, x + 10, y, 0.5); s.box(x + 3, y, 1.7, 1.5, 'wood', { hp: 30 }); s.box(x + 6, y, 1.8, 1.5, 'wood', { hp: 30 }); s.box(x + 6, y + 1.5, 1.7, 1.3, 'wood', { hp: 26, cap: 1 }); s.man(x + 8, y); b.gift(x + 4.6, y, 0, 0.9); x += 11; },
      pillars() { for (let i = 0; i < 5; i++) { x += 3; y += r.r(-1, 1.15); s.floor(x, x + 1, y, i % 2 ? 'candy' : 'ice', { deep: 7, hp: 90 }); x += 1; } x += 3; },
      boost() { x += 1; s.floor(x, x + 11, y, 'ice'); for (const d of [2, 7]) b.slab(x + d, y + 0.08, 0, 2.6, 2.6, 0.14, 'candy', { role: 'boost', dir: [1, 0, 0], pow: 18, hp: 60 }); s.man(x + 5, y); x += 15; },
      crushers() { x += 1; s.floor(x, x + 10, y, 'stone'); for (const [d, f] of [[3, 0], [7, 0.45]]) m.movers.push({ kind: 'slide', p: [x + d, y + 3.7, 0], d: [0, 2.3, 0], rate: 0.27, phase: f, hazard: 1, reach: 6, mat: 'metal', parts: [{ geo: 'box', s: [1.7, 1.5, 2.6], o: [0, 0, 0] }] }); x += 11; },
    };
    rest(true); row4(s, [-3, -2, -1, 0]); m.spawns.forEach((q) => (q.yaw = FACE)); const names = Object.keys(segs), order = []; for (let i = 0; i < 9; i++) { let k; do k = r.pick(names); while (order.slice(-5).includes(k)); order.push(k); } for (const k of order) { segs[k](); rest(); x += 0; } m.segments = order;
    b.prop('star', x - 2, y + 4.4, 0, [1.6, 1.6, 1.6], 'gold', { anchored: true }); s.floor(x + 1, x + 6, y, 'snow', { hp: 1e9, lock: 1 }); s.back(x + 1, x + 6, y, 1); const low = Math.min(...m.checks.map((c) => c.y)); m.killY = low - 16; m.water = low - 14; s.hills(0, x, (low + y) / 2); return s.done();
  },
  /** A floating island with planks over it. Fall off and you lose a life. */
  isles2(seed) {
    const s = new Side(seed, { name: 'Lantern Isles', theme: ['aurora', 'night', 'neon'][seed % 3] }), { b, r, m } = s; s.spots = []; s.floor(-13, 13, 0, r.pick(['snow', 'stone']), { deep: 3 }); s.back(-13, 13, 0, 0.8); hang(s); crates(s, 13);
    for (const q of [-1, 1]) { const h = r.pick([0, 0.8, 1.2]); s.floor(Math.min(q * 16, q * 19), Math.max(q * 16, q * 19), h, 'ice', { deep: 2 }); m.goals.push([q * 17, h, 0]); m.lamps.push([q * 17.5, h + 3, -1.4]); m.movers.push({ kind: 'slide', p: [q * 22.6, 2.4, 0], d: [0, 2.6, 0], rate: 0.11, phase: q * 0.25, mat: 'metal', parts: [{ geo: 'box', s: [2.8, 0.45, 2.6], o: [0, 0, 0] }] }); }
    row4(s, [-11, -4, 4, 11]); s.hills(-24, 24, -4); m.strings.push([-13, 9, -2.4], [0, 8, -2.4], [13, 9, -2.4]); return s.done();
  },
  /** One wide street of planks and roofs, no holes in the ground. */
  street(seed) {
    const s = new Side(seed, { name: 'Lamplight Street', theme: ['night', 'dusk', 'candy'][seed % 3] }), { b, r, m } = s; s.spots = []; s.floor(-18, 18, 0, 'stone'); s.back(-18, 18, 0, 1.6); hang(s); crates(s, 17);
    for (const q of [-1, 1]) { s.plat(Math.min(q * 14, q * 17), Math.max(q * 14, q * 17), 1.7); s.plat(Math.min(q * 12, q * 15), Math.max(q * 12, q * 15), 3.4, 'candy'); s.spots.push([q * 15, 1.7], [q * 13, 3.4]); m.goals.push([q * 15, 1.7, 0], [q * 13, 3.4, 0]); b.box(q * 19.6, 0, 0, 1.6, 7, DEEP, 'brick', { hp: 1e9, lock: 1 }); }
    for (let x = -17; x < 18; x += 2) s.spots.push([x, 0]); m.items = s.spots; m.crown = [0, 0, 0]; row4(s, [-16, -9, 9, 16]); s.hills(-24, 24, -2); m.strings.push([-18, 9.5, -2.2], [-6, 8.6, -2.2], [6, 8.6, -2.2], [18, 9.5, -2.2]); return s.done();
  },
  /** A stepped mountain. The flat top is what everyone wants. */
  peak(seed) {
    const s = new Side(seed, { name: 'Stepstone Peak', theme: ['aurora', 'night', 'ember'][seed % 3] }), { b, m } = s; s.spots = []; s.floor(-18, 18, 0, 'snow'); s.back(-18, 18, 0, 0.6);
    [[11, 1.5, 'ice'], [7, 3, 'brick'], [4, 4.5, 'stone']].forEach(([w, top, mat]) => { const n = Math.round((w * 2 + 0.8) / 2.6), t = (w * 2 + 0.8) / n; for (let i = 0; i < n; i++) s.box(-w - 0.4 + (i + 0.5) * t, top - 1.5, t, 1.5, mat, { hp: 74 }); });
    for (const q of [-1, 1]) { s.plat(Math.min(q * 13, q * 16), Math.max(q * 13, q * 16), 1.7); s.plat(Math.min(q * 8, q * 11), Math.max(q * 8, q * 11), 3.5); s.plat(Math.min(q * 4, q * 7), Math.max(q * 4, q * 7), 6.1, 'candy'); m.goals.push([q * 14, 1.7, 0], [q * 10, 3.5, 0], [q * 5, 6.1, 0]); b.box(q * 19.6, 0, 0, 1.6, 7, DEEP, 'ice', { hp: 1e9, lock: 1 }); }
    b.prop('clock', 0, 6.6, -2.6, [2.8, 2.8, 0.8], 'gold', { hp: 1e9, lock: 1, anchored: true }); b.box(0, 4.5, -2.6, 1.2, 2.2, 0.8, 'stone', { lock: 1, hp: 1e9, anchored: true }); m.zone = { x: 0, y: 4.5, z: 0, r: 4.3 }; m.goals.push([0, 4.5, 0]); row4(s, [-17, -14, 14, 17]); s.hills(-24, 24, -2); return s.done();
  },
  /** Up and up while the water rises. */
  shaft2(seed) {
    const s = new Side(seed, { name: 'Frost Tower', theme: ['dusk', 'aurora', 'dawn'][seed % 3], rebuild: 7 }), { b, r, m } = s, N = 24, top = 39, up = top / N; s.floor(-10, 10, 0, 'snow'); s.back(-10, 10, 0, 0.3); let c = 0, d = r.sign();
    for (let i = 1; i < N; i++) { const y = i * up, w = i % 5 === 0 ? 3 : r.i(1, 2), n = c + d * r.i(3, 5); if (n < -7 || n > 7) { d = -d; c += d * r.i(3, 5); } else { c = n; if (r() < 0.3) d = -d; } c = clamp(c, -7, 7); s.plat(c - w, c + w, y, i % 5 === 0 ? 'snow' : r.pick(['plank', 'ice', 'candy']), i % 5 === 0 ? { hp: 120 } : {}); if (i % 5 === 0) { m.checks.push({ x: c, y: y + T, z: 0, yaw: FACE, r: 3 }); m.lamps.push([c, y + 2.6, -1.2]); } if (i % 6 === 3) m.movers.push({ kind: 'slide', p: [d * 11.4, y + 2, 0], d: [0, 3, 0], rate: 0.12, phase: r(), mat: 'metal', parts: [{ geo: 'box', s: [2.6, 0.45, 2.6], o: [0, 0, 0] }] }); }
    s.plat(-4, 4, top, 'gold', { hp: 1e9, lock: 1 }); m.checks.push({ x: 0, y: top + T, z: 0, yaw: FACE, r: 4 }); m.top = top; b.prop('star', 0, top + 1.8, -1, [2, 2, 2], 'gold', { anchored: true });
    for (let j = 0; j < 14; j++) for (const q of [-1, 0, 1]) b.prop('cyl', q * 8.6, j * 3, -5.4 - (q ? 0 : 2), [q ? 2.6 : 11, 3, q ? 2.6 : 7], j % 3 ? 'ice' : 'stone', { hp: 1e9, lock: 1, anchored: true }); row4(s, [-6, -2, 2, 6]); s.hills(-14, 14, -3); return s.done();
  },
};

/** The games. `like` says whose rules, look and score they use. */
export const FLAT_MODES = {
  dash2: { name: 'Side dash', like: 'parkour', grade: 'green', map: 'ledges', time: 130, course: true, goal: 'Run right. First to the star wins.', tip: 'Dashes, leaps and grapples skip whole gaps. Jump again in the air to save a fall.' },
  brawl2: { name: 'Sky brawl', like: 'fight', grade: 'black', map: 'isles2', time: 120, lives: 1, goal: 'Last one standing on the islands. Everyone has 3 lives.', tip: 'Big knockback sends people off the edge. Drop through the planks to get away.' },
  gifts2: { name: 'Gift hop', like: 'gifts', grade: 'green', map: 'street', time: 90, goal: 'First to 15 gifts. Getting knocked out drops half.', tip: 'Gifts lie on every floor. Moves that go up save the most time.' },
  hill2: { name: 'Hold the peak', like: 'koth', grade: 'blue', map: 'peak', time: 110, goal: 'Hold the top alone for 25 seconds.', tip: 'Waves, walls and big hits keep the steps clear.' },
  crown2: { name: 'Crown chase', like: 'crown', grade: 'blue', map: 'street', time: 110, goal: 'Wear the crown for 25 seconds in total.', tip: 'The wearer runs slower. Climb, drop and jump off walls to shake them.' },
  rocket2: { name: 'Rocket tag', like: 'bomb', grade: 'black', map: 'street', time: 120, goal: 'Touch someone to pass the lit rocket before it blows.', tip: 'Dashes pass it on. Planks and walls keep it off you.' },
  tower2: { name: 'Frost tower', like: 'tide', grade: 'black', map: 'shaft2', time: 130, course: true, lives: 1, goal: 'The sea is rising. First to the top, or last one dry. Three lives.', tip: 'You can jump up through every plank. Breaking the ones below you slows the others.' },
}; for (const k in FLAT_MODES) Object.assign(FLAT_MODES[k], { flat: true, team: false });
/** Only what is different from the 3D game of the same kind. */
export const flatRules = {
  gifts2: {
    drop(at) { const w = this.w, q = at || w.map.items[Math.floor(Math.random() * w.map.items.length)], x = clamp(q[0], -17.5, 17.5), h = w.ray({ x, y: q[1] + 1.4, z: 0 }, { x: 0, y: -1, z: 0 }, 14, G.qStatic); this.s.g.push([this.gid++, +x.toFixed(1), +((h ? q[1] + 1.4 - h.d : 0) + 0.5).toFixed(1), 0, this.gid % 5]); },
    onKO(q) { const n = Math.floor(q.score / 2); q.score -= n; for (let i = 0; i < Math.min(6, n); i++) this.drop([q.pos.x + (i - 2.5) * 0.9, Math.max(0, q.pos.y)]); this.back(q); },
  },
};
