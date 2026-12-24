// Procedural winter maps. Everything solid is a block, so everything (except bedrock) can be smashed and grows back.
import * as THREE from 'three';
import { rng, V, clamp } from './util.js';
export const qy = (yaw, pitch = 0, roll = 0) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')); return [q.x, q.y, q.z, q.w]; };
export class Builder {
  constructor(seed, o) { this.r = rng(seed); this.m = { seed, blocks: [], movers: [], spawns: [], goals: [], checks: [], lamps: [], strings: [], signs: [], killY: -9, water: -8, theme: 'night', rebuild: 9, ...o }; }
  /** Box by centre x/z and bottom y. */
  box(x, y, z, sx, sy, sz, mat, o = {}) { const { yaw = 0, pitch = 0, roll = 0, ...x2 } = o; this.m.blocks.push({ p: [x, y + sy / 2, z], s: [sx, sy, sz], mat, q: yaw || pitch || roll ? qy(yaw, pitch, roll) : undefined, ...x2 }); return this.m.blocks.at(-1); }
  /** Floor slab by its top height. */
  slab(x, top, z, sx, sz, th, mat, o) { return this.box(x, top - th, z, sx, th, sz, mat, { anchored: true, ...o }); }
  prop(geo, x, y, z, s, mat, o = {}) { return this.box(x, y, z, s[0], s[1], s[2], mat, { geo, ...o }); }
  ground(cx, cz, nx, nz, t, top, mat, mask = () => true, bed = true) {
    for (let i = 0; i < nx; i++) { let run = null; for (let j = 0; j <= nz; j++) { const x = cx + (i - (nx - 1) / 2) * t, z = cz + (j - (nz - 1) / 2) * t, on = j < nz && mask(x, z); if (on) { const mt = typeof mat === 'function' ? mat(x, z) : mat; this.slab(x, top, z, t, t, 0.8, mt); if (run === null) run = z - t / 2; } if (!on && run !== null) { const e = z - t / 2; if (bed) this.box(x, top - 3.4, (run + e) / 2, t, 2.6, e - run, 'rock', { anchored: true, lock: 1 }); run = null; } } }
  }
  pine(x, y, z, k = 1) { const h = this.r.r(3, 4.6) * k; this.prop('pine', x, y, z, [h * 0.62, h, h * 0.62], 'green', { hp: 24, yaw: this.r() * 6 }); }
  lamp(x, y, z) { this.prop('lamp', x, y, z, [0.34, 3.4, 0.34], 'metal', { hp: 36 }); this.m.lamps.push([x, y + 3.15, z]); }
  gift(x, y, z, s = 0.9) { this.prop('gift', x, y, z, [s, s, s], 'candy', { hp: 12, yaw: this.r() * 3, tint: this.r.pick([0xd8433b, 0x2f7d5b, 0xe9b44c, 0x3b6fb6, 0xf3efe6]) }); }
  snowman(x, y, z) { this.prop('snowman', x, y, z, [1, 1.9, 1], 'snow', { hp: 16, yaw: this.r() * 6 }); }
  barrel(x, y, z) { this.prop('barrel', x, y, z, [0.8, 1.1, 0.8], 'wood', { hp: 16 }); }
  ramp(x, y, z, w, len, rise, yaw, mat) { const L = Math.hypot(len, rise), p = -Math.atan2(rise, len), th = 0.4; const c = Math.cos(p); return this.box(x, y + rise / 2 - th / 2 - (th / 2) * c, z, w, th, L + 0.25, mat, { yaw, pitch: p, anchored: true }); }
  /** Straight wall split into breakable courses. */
  wall(x0, z0, x1, z1, y, h, mat, { t = 0.5, w = 2, course = 1.5, skip = () => false, cap = 1 } = {}) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / w)), rows = Math.max(1, Math.round(h / course)), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { if (skip(i, j, n)) continue; const k = (i + 0.5) / n; this.box(x0 + (x1 - x0) * k, y + j * h / rows, z0 + (z1 - z0) * k, L / n, h / rows, t, mat, { yaw, cap: cap && j === rows - 1 ? 1 : 0 }); } }
  house(x, z, y, w, d, h, mat, door) {
    const X = w / 2, Z = d / 2, sk = (side) => (i, j, n) => j === 0 && i === Math.floor(n / 2) && door.includes(side);
    this.wall(x - X, z + Z, x + X, z + Z, y, h, mat, { skip: sk('s'), cap: 0 }); this.wall(x - X, z - Z, x + X, z - Z, y, h, mat, { skip: sk('n'), cap: 0 }); this.wall(x - X, z - Z + 0.25, x - X, z + Z - 0.25, y, h, mat, { skip: sk('w'), cap: 0 }); this.wall(x + X, z - Z + 0.25, x + X, z + Z - 0.25, y, h, mat, { skip: sk('e'), cap: 0 });
    const n = Math.ceil(w / 3); for (let i = 0; i < n; i++) for (const s of [-1, 1]) this.box(x + (i - (n - 1) / 2) * (w / n), y + h, z + s * d / 4 * 1.08, w / n, 0.35, d / 2 * 1.16, 'roof', { cap: 1 });
    this.box(x + X * 0.55, y + h + 0.35, z, 0.9, 1.3, 0.9, 'brick', { cap: 1 });
  }
  stall(x, z, y, yaw, tint) { const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b) => [x + a * c + b * s, z - a * s + b * c]; for (const a of [-1.4, 1.4]) for (const b of [-0.9, 0.9]) { const [px, pz] = P(a, b); this.box(px, y, pz, 0.18, 2.4, 0.18, 'wood', { yaw }); } let [px, pz] = P(0, 0.85); this.box(px, y, pz, 2.6, 0.95, 0.5, 'plank', { yaw }); [px, pz] = P(0, 0); this.box(px, y + 2.4, pz, 3.4, 0.2, 2.5, 'cloth', { yaw, tint, cap: 1 }); }
  spawn(x, y, z, yaw = 0, team = 0) { this.m.spawns.push({ x, y, z, yaw, team }); }
  done() { const m = this.m, b = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, minZ: 1e9, maxZ: -1e9 }; for (const k of m.blocks) { const h = Math.hypot(k.s[0], k.s[2]) / 2, e = k.q ? h : 0; const ex = e || k.s[0] / 2, ez = e || k.s[2] / 2; b.minX = Math.min(b.minX, k.p[0] - ex); b.maxX = Math.max(b.maxX, k.p[0] + ex); b.minZ = Math.min(b.minZ, k.p[2] - ez); b.maxZ = Math.max(b.maxZ, k.p[2] + ez); b.minY = Math.min(b.minY, k.p[1] - k.s[1] / 2); b.maxY = Math.max(b.maxY, k.p[1] + k.s[1] / 2); } m.bounds = b; return m; }
}
export const T = 0.02, ring = (n, r, f, o = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + o; f(Math.sin(a) * r, Math.cos(a) * r, a, i); } };

export const MAPS = {
  market(seed) {
    const b = new Builder(seed, { name: 'Midnight Market', theme: 'night' }), r = b.r;
    b.ground(0, 0, 16, 16, 3, 0, (x, z) => (Math.abs(x) < 6 && Math.abs(z) < 6 ? 'stone' : 'snow'), (x, z) => Math.hypot(x, z) < 25);
    // the big tree
    b.prop('cyl', 0, 0, 0, [1.1, 2.2, 1.1], 'wood', { hp: 90 }); [[6.4, 2.6], [5, 2.4], [3.6, 2.3], [2.2, 2.2]].reduce((y, [d, h]) => { b.prop('tier', 0, y, 0, [d, h, d], 'green', { hp: 60, tag: 'lights' }); return y + h * 0.72; }, 1.7); b.prop('star', 0, 8.45, 0, [1.4, 1.4, 1.4], 'gold', { hp: 20 }); b.m.lamps.push([0, 6, 0]);
    const corner = [[-13, -13, 'se'], [13, -13, 'sw'], [-13, 13, 'ne'], [13, 13, 'nw']]; corner.forEach(([x, z, d], i) => b.house(x, z, 0, 8, 7, 3, i % 2 ? 'brick' : 'plaster', d));
    ring(6, 9.6, (x, z, a, i) => b.stall(x, z, 0, a + Math.PI, [0xc8372d, 0x2f7d5b, 0xe0a526][i % 3]), 0.52);
    ring(8, 6.6, (x, z) => b.lamp(x, 0, z), 0.1); ring(8, 21, (x, z) => (r() < 0.7 ? b.pine(x, 0, z) : b.snowman(x, 0, z)), 0.39);
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r.r(3.8, 5.6); b.gift(Math.sin(a) * d, 0, Math.cos(a) * d, r.r(0.6, 1.1)); } for (const [x, z] of [[-9, 3], [9, -3], [3, 18], [-3, -18]]) { b.barrel(x, 0, z); b.barrel(x + 0.9, 0, z + 0.3); }
    ring(4, 17.5, (x, z, a) => b.spawn(x, T, z, a + Math.PI)); ring(6, 7.8, (x, z) => b.m.strings.push([x, 4, z]), 0); b.m.goals.push([5, 0, 5]); return b.done();
  },
  forts(seed) {
    const b = new Builder(seed, { name: 'Twin Forts', theme: 'dusk' }), r = b.r;
    b.ground(0, 0, 11, 20, 3, 0, (x, z) => (Math.abs(z) < 5 ? 'ice' : 'snow'));
    for (const s of [-1, 1]) {
      const z = s * 21, W = 11; const f = z - s * 7; b.wall(-W, f, W, f, 0, 3, 'ice', { t: 0.9, skip: (i, j, n) => Math.abs(i - (n - 1) / 2) < 1 });
      for (const x of [-W, W]) b.wall(x, f + s * 0.5, x, z + s * 6, 0, 3, 'ice', { t: 0.9 });
      for (const x of [-W, W]) { b.box(x, 0, f, 3.4, 4, 3.4, 'stone', { hp: 150 }); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x + a * 1.3, 4, f + c * 1.3, 0.8, 0.9, 0.8, 'stone', { cap: 1 }); }
      b.ramp(-W + 5.2, 0, f + s * 2.6, 2.4, 6, 2.7, -Math.PI / 2, 'plank'); b.ramp(W - 5.2, 0, f + s * 2.6, 2.4, 6, 2.7, Math.PI / 2, 'plank'); b.box(0, 0, z + s * 2, 7, 1.2, 5, 'stone', { cap: 0 }); b.ramp(0, 0, z - s * 1.95, 3, 3, 1.2, s > 0 ? 0 : Math.PI, 'plank');
      b.prop('flag', 0, 1.2, z + s * 3.4, [0.3, 5, 0.3], 'wood', { hp: 40, tint: s > 0 ? 0x2f6fc4 : 0xc8372d }); b.lamp(-4.6, 0, z); b.lamp(4.6, 0, z);
      b.spawn(-2, 1.22, z + s * 2, s > 0 ? Math.PI : 0, s > 0 ? 2 : 1); b.spawn(2, 1.22, z + s * 2, s > 0 ? Math.PI : 0, s > 0 ? 2 : 1);
      for (let i = 0; i < 6; i++) b.box(r.r(-14, 14), 0, s * r.r(6.5, 11), r.r(1.8, 3.4), r.r(0.9, 1.5), 0.9, 'snow', { yaw: r.r(-0.5, 0.5) }); for (let i = 0; i < 3; i++) { b.pine(s * 14.2, 0, r.r(5, 26) * s); b.pine(-s * 14.2, 0, r.r(5, 26) * s); }
    }
    b.box(0, 0, 0, 5, 1.1, 5, 'stone'); b.box(0, 1.1, 0, 2.6, 1.1, 2.6, 'stone', { cap: 1 }); b.barrel(-9, 0, 0); b.barrel(9, 0, 0); b.m.goals.push([0, 1.1, 2], [0, 1.2, 23], [0, 1.2, -23], [-11, 4, 14]); return b.done();
  },
  clocktower(seed) {
    const b = new Builder(seed, { name: 'Clock Peak', theme: 'aurora' }), r = b.r; b.ground(0, 0, 14, 14, 3, 0, 'snow', (x, z) => Math.hypot(x, z) < 22);
    const LV = [[24, 1.5], [17, 3], [10.5, 4.5]]; LV.forEach(([w, top], l) => { const n = Math.round(w / 3), t = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i - (n - 1) / 2) * t, z = (j - (n - 1) / 2) * t; const nx = LV[l + 1]; if (nx && Math.max(Math.abs(x), Math.abs(z)) + t / 2 < nx[0] / 2 - 0.05) { if ((i + j) % 2) continue; } b.box(x, top - 1.5, z, t, 1.5, t, l === 2 ? 'stone' : l ? 'brick' : 'ice', { hp: 70, cap: 0 }); } });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); LV.forEach(([w, top], l) => { const o = (l % 2 ? -1 : 1) * (w / 2 - 2.4), d = w / 2 + 1.35; b.ramp(s * d + c * o, top - 1.5, c * d - s * o, 2.6, 2.7, 1.5, a + Math.PI, 'plank'); }); }
    for (const [x, z] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) { for (let j = 0; j < 3; j++) b.box(x, 4.5 + j * 1.5, z, 1.1, 1.5, 1.1, 'stone', { hp: 80 }); b.m.lamps.push([x * 0.8, 7.6, z * 0.8]); }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) b.box(i * 3.2, 9, j * 3.2, 3.2, 0.5, 3.2, 'roof', { cap: 1 }); b.prop('clock', 0, 9.5, 0, [2.8, 2.8, 0.8], 'gold', { hp: 60 }); ring(9, 19.5, (x, z) => (r() < 0.75 ? b.pine(x, 0, z) : b.lamp(x, 0, z)), 0.2);
    ring(4, 17.6, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 0.4); b.m.zone = { x: 0, y: 4.5, z: 0, r: 4.6 }; b.m.goals.push([0, 4.5, 0]); b.m.tag = 1; return b.done();
  },
  climb(seed) {
    const b = new Builder(seed, { name: 'Northern Lights Climb', theme: 'aurora', rebuild: 5 }), r = b.r; let x = 0, y = 0, z = 0, yaw = 0; const mats = ['snow', 'ice', 'stone', 'plank', 'candy'];
    const P = (dx, dz) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)];
    const plat = (dx, dz, dy, sx, sz, mat, o) => { const [px, pz] = P(dx, dz); return b.slab(px, y + dy, pz, sx, sz, 0.8, mat, { yaw, hp: 46, ...o }); }; const go = (d, u) => { [x, z] = P(0, d); y += u; };
    const rest = (first) => { plat(0, 2.5, 0, 6, 5, 'snow', { hp: 1e9, lock: 1 }); const [cx, cz] = P(0, 2.5); b.m.checks.push({ x: cx, y: y + T, z: cz, yaw, r: 3.4 }); if (!first) { for (const s of [-2.7, 2.7]) { const [px, pz] = P(s, 2.5); b.box(px, y, pz, 0.35, 3, 0.35, 'candy', { yaw }); } const [px, pz] = P(0, 2.5); b.box(px, y + 3, pz, 5.8, 0.4, 0.4, 'candy', { yaw, cap: 1 }); } const [lx, lz] = P(-2.4, 4.4); b.lamp(lx, y, lz); go(5, 0); };
    const segs = {
      hops() { const n = r.i(4, 5); let d = 0, s = 0, u = 0; for (let i = 0; i < n; i++) { d += r.r(3.7, 4.1); s = clamp(s + r.r(-1.1, 1.1), -3, 3); u += r.r(0.1, 0.5); plat(s, d, u, 2.6, 2.6, r.pick(mats)); } go(d + 3.4, u); },
      beam() { for (const k of [0, 1]) plat(k ? 1.1 : -1.1, 5 + k * 9.4, 0.2 + k * 0.4, 1.7, 8, 'plank'); const [mx, mz] = P(1.1, 14.4); b.m.movers.push({ kind: 'swing', p: [mx, y + 7.2, mz], rate: 0.3, arc: 0.95, yaw, hazard: 1, reach: 9, mat: 'wood', parts: [{ geo: 'box', s: [0.18, 5, 0.18], o: [0, -2.5, 0] }, { geo: 'cyl', s: [1.3, 2, 1.3], o: [0, -5.4, 0], mat: 'metal', q: qy(0, 0, Math.PI / 2) }] }); go(20.4, 0.7); },
      spinner() { const [cx, cz] = P(0, 6.6); b.prop('cyl', cx, y - 0.4, cz, [10, 0.8, 10], 'ice', { anchored: true, hp: 120 }); b.prop('cyl', cx, y + 0.4, cz, [1.2, 1.1, 1.2], 'metal', { hp: 1e9, lock: 1 }); b.m.movers.push({ kind: 'spin', p: [cx, y + 0.92, cz], rate: r.sign() * 0.15, hazard: 1, reach: 6.5, mat: 'candy', parts: [{ geo: 'box', s: [9.4, 0.34, 0.34], o: [0, 0, 0] }] }); go(13.6, 0.4); },
      stairs() { let u = 0; const n = 5; for (let i = 0; i < n; i++) { u += r.r(1, 1.3); plat(i % 2 ? 1.7 : -1.7, 2.6 + i * 2.5, u, 2.8, 2.4, i % 2 ? 'ice' : 'stone'); } go(2.6 + n * 2.5 + 0.7, u); },
      ferry() { for (let i = 0; i < 4; i++) plat(-3.2, 3.4 + i * 4.2, 0.3 * i, 1.8, 2.4, 'stone'); const [mx, mz] = P(1.4, 9.4); b.m.movers.push({ kind: 'slide', p: [mx, y + 0.3, mz], d: [Math.sin(yaw) * 6, 0.4, Math.cos(yaw) * 6], rate: 0.14, yaw, mat: 'metal', parts: [{ geo: 'box', s: [3, 0.5, 3], o: [0, 0, 0] }] }); go(19.2, 0.9); },
      hammers() { for (let i = 0; i < 7; i++) plat(0, 1.4 + i * 2, 0, 3.4, 1.9, 'plank', { hp: 30 }); for (const k of [0, 1, 2]) { const [mx, mz] = P(0, 3 + k * 4.4); b.m.movers.push({ kind: 'swing', p: [mx, y + 6.6, mz], rate: 0.27, phase: k * 0.31, arc: 1.05, yaw, hazard: 1, reach: 8, mat: 'metal', parts: [{ geo: 'box', s: [0.16, 5, 0.16], o: [0, -2.4, 0] }, { geo: 'box', s: [1.5, 1, 1], o: [0, -5.2, 0], mat: 'ice' }] }); } go(15, 0); },
      ledges() { let u = 0; for (let i = 0; i < 4; i++) { plat(i % 2 ? 2 : -0.6, 2 + i * 1.9, (u += 1.45), 3.4, 2, i % 2 ? 'brick' : 'snow'); } const [px, pz] = P(3.6, 6); b.box(px, y - 0.4, pz, 0.8, 7.5, 9, 'ice', { yaw, anchored: true, hp: 160 }); go(2 + 3 * 1.9 + 1.7, u); },
      bouncy() { plat(0, 2.4, 0.1, 2.6, 2.6, 'candy', { role: 'bounce', pow: 17 }); plat(0, 6.4, 3.2, 3.6, 3, 'snow'); let u = 0.1; for (let i = 0; i < 3; i++) plat(-3, 2 + i * 2.2, (u += 1), 2, 2, 'stone'); go(10.4, 3.4); },
    };
    rest(true); const names = Object.keys(segs), order = []; for (let i = 0; i < 6; i++) { let k; do k = r.pick(names); while (order.slice(-3).includes(k)); order.push(k); } for (const k of order) { segs[k](); rest(); yaw = clamp(yaw + r.r(-0.55, 0.55), -1, 1); }
    b.m.segments = order; const [fx, fz] = P(0, -2.5); b.prop('star', fx, y + 4.1, fz, [1.6, 1.6, 1.6], 'gold', { anchored: true }); for (const s of [-1.8, -0.6, 0.6, 1.8]) { b.spawn(s, T, 1.6, 0); } return b.done();
  },
  glacier(seed) {
    const b = new Builder(seed, { name: 'Glacier Run', theme: 'dawn', killY: -60, rebuild: 6 }), r = b.r; let x = 0, y = 0, z = 0, yaw = 0; const L = 6, W = 10, N = 46; let turn = 0;
    b.slab(0, 0, -4, W, 8, 1, 'snow', { hp: 1e9, lock: 1 }); for (let i = 0; i < 4; i++) b.spawn(-3 + i * 2, T, -4.5, 0); let gap = 0;
    for (let i = 0; i < N; i++) {
      if (i % 5 === 0) turn = r.r(-0.17, 0.17); yaw = clamp(yaw + turn, -1.15, 1.15); const last = i >= N - 3, drop = last ? 0 : i < 2 ? 0.7 : r.r(0.75, 1.35), pitch = Math.atan2(drop, L), len = Math.hypot(L, drop), s = Math.sin(yaw), c = Math.cos(yaw), mx = x + s * L / 2, mz = z + c * L / 2, my = y - drop / 2, side = (d) => [mx + d * c, mz - d * s];
      const isGap = i > 6 && i % 11 === 7 && !last; if (!isGap) {
        b.m.blocks.push({ p: [mx, my - 0.5 * Math.cos(pitch), mz], s: [W, 1, len + 1.1], mat: last ? 'snow' : 'ice', q: qy(yaw, pitch), anchored: true, hp: 110 });
        for (const d of [-1, 1]) { const [px, pz] = side(d * (W / 2 + 0.45)); b.m.blocks.push({ p: [px, my + 0.25, pz], s: [1.3, 2.5, len + 1.3], mat: 'snow', q: qy(yaw, pitch), anchored: true, hp: 60 }); }
        const at = (d, h) => { const [px, pz] = side(d); return [px, my + h, pz]; };
        if (i > 3 && !last) { const k = r(); if (k < 0.22) { const [px, py, pz] = at(r.r(-3, 3), 0.03); b.m.blocks.push({ p: [px, py + 0.03, pz], s: [2.6, 0.1, 4], mat: 'candy', q: qy(yaw, pitch), role: 'boost', dir: [s, 0, c], pow: 21, hp: 60, anchored: true }); } else if (k < 0.42) { const [px, py, pz] = at(r.r(-3.4, 3.4), -0.2); b.snowman(px, py, pz); const q = at(r.r(-3.4, 3.4), -0.2); b.pine(q[0], q[1], q[2], 0.7); } else if (k < 0.56) { const o = r.sign() * 2.2, [px, py, pz] = at(o, -0.3); b.box(px, py, pz, 4.4, 1.4, 0.8, 'wood', { yaw }); } else if (k < 0.66) { const [px, py, pz] = at(0, 0.75); b.m.movers.push({ kind: 'spin', p: [px, py, pz], rate: 0.16 * r.sign(), hazard: 1, reach: 5, mat: 'candy', parts: [{ geo: 'box', s: [6, 0.35, 0.35], o: [0, 0, 0] }, { geo: 'cyl', s: [0.8, 1.6, 0.8], o: [0, 0, 0] }] }); } }
        if (i % 6 === 2) { const [px, py, pz] = at(-W / 2 + 0.2, 1.3); b.lamp(px, py, pz); }
      }
      x += s * (isGap ? L * 0.62 : L); z += c * (isGap ? L * 0.62 : L); y -= isGap ? 1.3 : drop;
      if ((i % 6 === 5 && !isGap && (i + 1) % 11 !== 7) || i === N - 1) b.m.checks.push({ x: x - s * 1.2, y: y + 0.25, z: z - c * 1.2, yaw, r: 6.5 });
    }
    const s = Math.sin(yaw), c = Math.cos(yaw); for (const d of [-1, 1]) b.box(x + d * c * 5, y, z - d * s * 5 - c * 1, 0.8, 5, 0.8, 'candy', { yaw }); b.box(x, y + 5, z - c, 11, 1, 0.8, 'gold', { yaw, cap: 1 }); b.m.blocks.push({ p: [x + s * 6, y - 0.5, z + c * 6], s: [W + 6, 1, 13], mat: 'snow', q: qy(yaw), anchored: true, hp: 1e9, lock: 1 }); b.m.start = { x: 0, y: T, z: -4, yaw: 0, r: 5 }; b.m.checks.unshift(b.m.start); b.m.killY = y - 14; b.m.water = y - 12; return b.done();
  },
  floe(seed) {
    const b = new Builder(seed, { name: 'Thin Ice', theme: 'aurora', rebuild: 6 }), r = b.r, S = 2.6; b.m.rings = [];
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = i * S, z = j * S, d = Math.hypot(x, z); if (d > 17.6) continue; const k = b.slab(x, d < 5 ? 0.0 : 0, z, S, S, 1.1, d < 5 ? 'snow' : 'ice', { hp: 62, tag: Math.floor(d / 3.2) }); k.ringD = d; }
    b.box(0, 0, 0, 3, 0.9, 3, 'snow', { cap: 1 }); ring(5, 9, (x, z) => (r() < 0.5 ? b.snowman(x, 0, z) : b.box(x, 0, z, 1.6, 1.3, 1.6, 'snow')), 0.3); ring(4, 11, (x, z, a) => b.spawn(x, T, z, a + Math.PI)); b.m.goals.push([3, 0, 3]); return b.done();
  },
  hex(seed) {
    const b = new Builder(seed, { name: 'Melting Floors', theme: 'night', killY: -17, water: -16, rebuild: 14 }); const R = 1.55, mats = ['snow', 'ice', 'candy'];
    for (let l = 0; l < 3; l++) for (let q = -6; q <= 6; q++) for (let s = -6; s <= 6; s++) { if (Math.abs(q + s) > 6) continue; const x = R * 1.732 * (q + s / 2), z = R * 1.5 * s; b.prop('hex', x, -l * 5.6 - 0.5, z, [R * 1.93, 0.5, R * 1.93], mats[l], { anchored: true, hp: 30, role: 'melt', yaw: 0 }); }
    ring(4, 9, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 0.35); b.m.goals.push([0, 0, 0]); return b.done();
  },
  workshop(seed) {
    const b = new Builder(seed, { name: "Santa's Workshop", theme: 'dusk' }), r = b.r; b.ground(0, 0, 15, 15, 3, 0, (x, z) => (Math.abs(x) < 13 && Math.abs(z) < 13 ? 'plank' : 'snow'));
    for (const s of [-1, 1]) { b.wall(-13, s * 13, 13, s * 13, 0, 3, 'plaster', { skip: (i, j, n) => j === 0 && (i === 3 || i === n - 4) || i === 6 || i === 7 }); b.wall(s * 13, -12.5, s * 13, 12.5, 0, 3, 'brick', { skip: (i, j, n) => i === 5 || i === 6 || j === 0 && i === 2 }); }
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) b.box(-6 + k * 4 - 0, 0, s * 7, 3.2, 1.1, 1.5, 'metal'); for (let k = 0; k < 4; k++) b.m.blocks.push({ p: [-6 + k * 4, 1.17, s * 7], s: [4, 0.14, 1.7], mat: 'cloth', tint: 0x3a3f47, role: 'boost', dir: [s, 0, 0], pow: 11, hp: 40, anchored: true }); }
    for (const [x, z] of [[-9.6, 0], [9.6, 0]]) { b.box(x, 0, z, 4, 2.4, 6, 'wood', { hp: 90 }); b.ramp(x, 0, z + 5.4, 2.4, 4.8, 2.4, Math.PI, 'plank'); } b.box(0, 0, 0, 4, 1.6, 4, 'gold', { hp: 120 }); b.prop('cyl', 0, 1.6, 0, [2, 2.6, 2], 'metal', { hp: 90 }); b.m.lamps.push([0, 5, 0]);
    for (let i = 0; i < 14; i++) b.gift(r.r(-11, 11), 0, r.sign() * r.r(9.4, 11.4), r.r(0.7, 1.2)); ring(8, 16.2, (x, z) => b.pine(x, 0, z, 0.9), 0.4); ring(4, 12.6, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 0.78); for (const [x, z] of [[-4, -4], [4, 4], [-4, 4], [4, -4]]) b.lamp(x, 0, z);
    b.m.items = []; for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = r.r(3.5, 12); b.m.items.push([Math.sin(a) * d, Math.cos(a) * d]); } b.m.goals.push([4, 0, 0], [-9.6, 2.4, 0], [9.6, 2.4, 0]); return b.done();
  },
  palace(seed) {
    const b = new Builder(seed, { name: 'Frozen Palace', theme: 'aurora' }), r = b.r; b.ground(0, 0, 16, 16, 3, 0, (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 20 ? 'snow' : ((Math.round(x / 3) + Math.round(z / 3)) % 2 ? 'ice' : 'stone'));
    for (const [x0, z0, x1, z1] of [[-19, -19, 19, -19], [-19, 19, 19, 19], [-19, -18.6, -19, 18.6], [19, -18.6, 19, 18.6]]) b.wall(x0, z0, x1, z1, 0, 4.5, 'ice', { w: 3.2, t: 0.8, skip: (i, j, n) => j < 2 && Math.abs(i - (n - 1) / 2) < 1 });
    for (const x of [-8, 8]) for (const z of [-12, -4, 4, 12]) for (let j = 0; j < 4; j++) b.prop('cyl', x, j * 1.5, z, [1.3, 1.5, 1.3], j === 3 ? 'gold' : 'ice', { hp: 50 });
    for (const x of [-15.4, 15.4]) { for (let k = 0; k < 9; k++) b.box(x, 2.6, -14 + k * 3.5, 5.4, 0.45, 3.5, 'stone', { hp: 60 }); for (let k = 0; k < 5; k++) b.box(x - Math.sign(x) * 2.2, 0, -14 + k * 7, 0.7, 2.6, 0.7, 'stone'); for (const s of [-1, 1]) b.ramp(x - Math.sign(x) * 5.05, 0, s * 9, 2.6, 5, 3.05, Math.sign(x) * Math.PI / 2, 'ice'); }
    b.box(0, 0, 0, 10, 0.8, 10, 'stone', { hp: 160 }); b.box(0, 0.8, 0, 6, 0.8, 6, 'gold', { hp: 160 }); for (const [x, z] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) b.lamp(x, 0.8, z); b.prop('crystal', 0, 1.6, -13, [2.4, 4.2, 2.4], 'glass', { hp: 40 }); b.prop('crystal', 0, 0, 13, [2.4, 4.2, 2.4], 'glass', { hp: 40 });
    ring(4, 14, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 0.0); b.m.crown = [0, 1.6, 0]; b.m.goals.push([0, 1.6, 0], [-15.4, 3.05, 0], [15.4, 3.05, 0]); return b.done();
  },
  rooftops(seed) {
    const b = new Builder(seed, { name: 'Rooftop Midnight', theme: 'night' }), r = b.r; const H = []; const S = 9.5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i - 1.5) * (S + 3), z = (j - 1.5) * (S + 3), h = [0, 1.2, 0.5, 1.6, 0.8][(i * 2 + j * 3) % 5]; H.push([x, z, h]); for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) b.slab(x + (a - 1) * S / 3, h, z + (c - 1) * S / 3, S / 3, S / 3, 0.8, 'roof', { hp: 52 }); b.box(x, h - 7.4, z, S - 0.8, 6.6, S - 0.8, 'brick', { anchored: true, hp: 1e9, lock: 1, tag: 'windows' }); const k = r(); const o = () => r.r(-2.6, 2.6); if (k < 0.35) { b.box(x + o(), h, z + o(), 1.4, 1.8, 1.4, 'brick', { cap: 1 }); b.box(x + o(), h, z - 3.6, 2.4, 1, 1, 'metal'); } else if (k < 0.6) { b.prop('barrel', x + 2, h, z + 2, [2.4, 2.6, 2.4], 'wood', { hp: 40 }); } else if (k < 0.8) { b.lamp(x - 3, h, z - 3); b.gift(x + o(), h, z + o()); } else { b.box(x, h, z, 3.4, 1.5, 3.4, 'plaster', { cap: 1 }); } }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = H[i * 4 + j]; if (i < 3 && r() < 0.6) { const p = H[(i + 1) * 4 + j]; b.box((p[0] + q[0]) / 2, Math.max(p[2], q[2]) - 0.12, q[1], 4.4, 0.24, 1.5, 'plank', { roll: 0 }); } if (j < 3 && r() < 0.6) { const p = H[i * 4 + j + 1]; b.box(q[0], Math.max(p[2], q[2]) - 0.12, (p[1] + q[1]) / 2, 1.5, 0.24, 4.4, 'plank'); } }
    for (const k of [0, 3, 12, 15]) b.spawn(H[k][0], H[k][2] + (0.02), H[k][1] + 3.2 * (H[k][1] > 0 ? -1 : 1), Math.atan2(-H[k][0], -H[k][1])); for (const h of H) b.m.goals.push([h[0] + 3.4, h[2], h[1] + 3.4]); b.m.killY = -9; b.m.water = -8; return b.done();
  },
  stadium(seed) {
    const b = new Builder(seed, { name: 'Snowball Stadium', theme: 'dusk' }), r = b.r; b.ground(0, 0, 10, 15, 3, 0, (x, z) => (Math.hypot(x, z) < 6 || Math.abs(Math.abs(z) - 18) < 3 ? 'snow' : 'ice'));
    for (const s of [-1, 1]) { b.wall(s * 14.4, -22, s * 14.4, 22, 0, 2.4, 'candy', { w: 3.2, course: 2.4, t: 0.9 }); b.wall(-14.4, s * 21.9, -4.4, s * 21.9, 0, 2.4, 'candy', { w: 3.2, course: 2.4, t: 0.9 }); b.wall(4.4, s * 21.9, 14.4, s * 21.9, 0, 2.4, 'candy', { w: 3.2, course: 2.4, t: 0.9 }); for (const x of [-4.2, 4.2]) b.box(x, 0, s * 21.6, 0.5, 3.8, 0.5, 'metal', { hp: 1e9, lock: 1 }); b.box(0, 3.8, s * 21.6, 8.9, 0.5, 0.5, 'metal', { hp: 1e9, lock: 1 }); b.slab(0, 0, s * 24, 9, 4.6, 1, 'plank', { hp: 1e9, lock: 1 }); b.box(0, 0, s * 26, 9, 4, 0.4, 'cloth', { hp: 1e9, lock: 1, tint: s > 0 ? 0x2f6fc4 : 0xc8372d }); for (const x of [-4.6, 4.6]) b.box(x, 0, s * 24, 0.4, 4, 4, 'cloth', { hp: 1e9, lock: 1, tint: s > 0 ? 0x2f6fc4 : 0xc8372d }); for (const x of [-11, 11]) b.ramp(x, 0, s * 17, 3, 4, 1.4, s > 0 ? 0 : Math.PI, 'plank'); for (const x of [-14.4, 14.4]) b.lamp(x, 2.4, s * 10); b.spawn(-4, T, s * 13, s > 0 ? Math.PI : 0, s > 0 ? 2 : 1); b.spawn(4, T, s * 13, s > 0 ? Math.PI : 0, s > 0 ? 2 : 1); }
    b.m.ball = [0, 3, 0]; b.m.goalZ = 22.6; b.m.goals.push([0, 0, 0], [0, 0, 18], [0, 0, -18]); return b.done();
  },
  spire(seed) {
    const b = new Builder(seed, { name: 'Rising Tide', theme: 'dawn', killY: -9, water: -8, rebuild: 7 }), r = b.r; b.ground(0, 0, 10, 10, 3, 0, 'snow', (x, z) => Math.hypot(x, z) < 15.6);
    for (let j = 0; j < 13; j++) b.prop('cyl', 0, j * 3, 0, [5, 3, 5], j % 3 ? 'ice' : 'stone', { hp: 1e9, lock: 1 }); let y = 0, a = 0; const dir = r.sign(); let i = 0, prev = 0;
    while (y < 36) { const gap = i % 7 === 5, up = r.pick([0.9, 1.15, 1.35]), R = 6.6 + (i % 5 === 3 ? 1 : 0), wide = i % 6 === 0; a += dir * (gap ? 0.62 : wide ? 0.6 : 0.5); y += up; b.slab(Math.sin(a) * R, y, Math.cos(a) * R, wide ? 4 : 3, wide ? 3.6 : 2.7, 0.7, r.pick(['snow', 'ice', 'plank', 'stone']), { yaw: a, hp: 50 }); if (wide && i) { b.m.checks.push({ x: Math.sin(a) * R, y: y + T, z: Math.cos(a) * R, yaw: a, r: 3 }); if (r() < 0.6) b.gift(Math.sin(a) * (R + 1.2), y, Math.cos(a) * (R + 1.2), 0.7); } if (i % 9 === 7) b.m.movers.push({ kind: 'slide', p: [Math.sin(a + dir * 1.6) * 10.4, y + 2, Math.cos(a + dir * 1.6) * 10.4], d: [0, 2.8, 0], rate: 0.13, mat: 'metal', parts: [{ geo: 'box', s: [2.6, 0.5, 2.6], o: [0, 0, 0] }] }); if (i % 8 === 4) b.m.lamps.push([Math.sin(a) * R, y + 2.4, Math.cos(a) * R]); prev = up; i++; }
    const top = 39; b.prop('cyl', 0, top - 0.8, 0, [10.5, 0.8, 10.5], 'gold', { anchored: true, hp: 1e9, lock: 1 }); let k = 0; while (y < top - 1.4) { a += dir * 0.5; y += 1.2; b.slab(Math.sin(a) * 7.4, y, Math.cos(a) * 7.4, 3, 2.7, 0.7, 'snow', { yaw: a, hp: 50 }); if (++k > 6) break; } b.prop('star', 0, top + 1.6, 0, [2, 2, 2], 'gold', { anchored: true }); b.m.top = top; b.m.checks.push({ x: 0, y: top + T, z: 3, yaw: 0, r: 5 });
    ring(4, 11, (x, z, q) => b.spawn(x, T, z, q + Math.PI), 0.5); ring(7, 13.4, (x, z) => b.pine(x, 0, z, 0.8)); return b.done();
  },
  range(seed) { // the forge's own test yard
    const b = new Builder(seed, { name: 'The Forge', theme: 'night', rebuild: 4 }), r = b.r; b.ground(0, 0, 11, 11, 3, 0, (x, z) => (Math.hypot(x, z) < 5 ? 'stone' : 'snow'), (x, z) => Math.hypot(x, z) < 17);
    b.wall(-6, -7.5, 6, -7.5, 0, 3, 'brick', {}); b.wall(-8.5, -5, -8.5, 3, 0, 3, 'ice', {}); b.lamp(-4.4, 0, 3.4); b.lamp(5, 0, -4.8); for (let i = 0; i < 5; i++) b.gift(r.r(5, 9), 0, r.r(-5, 3)); b.box(7, 0, -1, 2.4, 1.2, 2.4, 'wood', { cap: 1 }); b.barrel(8, 0, 3); b.barrel(8.8, 0, 2.4); ring(9, 14.4, (x, z) => b.pine(x, 0, z), 0.2); b.snowman(-6, 0, -5.4);
    b.spawn(0, T, 3.4, Math.PI); b.spawn(0, T, -2.6, 0); b.spawn(3, T, -4, 0); return b.done();
  },
};
/** Proves with the walk grid that goals can be reached by running and jumping alone. */
export function verify(w) {
  const m = w.map, nav = w.nav, bad = [], near = (p) => nav.nearest({ x: p.x ?? p[0], y: p.y ?? p[1], z: p.z ?? p[2] }, 4);
  const sp = m.spawns.map(near); sp.forEach((n, i) => { if (!n) bad.push('spawn ' + i + ' has no floor'); });
  if (bad.length) return bad;
  if (m.checks.length) { let from = sp[0]; m.checks.forEach((c, i) => { const n = near(c); if (!n) { bad.push('checkpoint ' + i + ' has no floor'); return; } if (!nav.reach(from).has(n.i)) bad.push(`checkpoint ${i} unreachable${m.segments ? ' after ' + m.segments[i - 1] : ''}`); from = n; }); }
  for (const s of sp) { const R = nav.reach(s); m.goals.forEach((g, i) => { const n = near(g); if (!n || !R.has(n.i)) bad.push('goal ' + i + ' unreachable'); }); if (!m.checks.length) for (const t of sp) if (!R.has(t.i)) bad.push('spawns cut off from each other'); }
  return bad;
}
