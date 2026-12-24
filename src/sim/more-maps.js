// The maps for the newer games. Same building blocks and the same proof: every goal can be reached by running and jumping alone.
import { Builder, T, ring } from './maps.js';
import { clamp } from './util.js';

export const MORE_MAPS = {
  /** Two camps on either side of a frozen gorge, with three ways across. */
  canyon(seed) {
    const b = new Builder(seed, { name: 'Two Flags Gorge', theme: 'dawn', rebuild: 8 }), r = b.r;
    for (const s of [-1, 1]) {
      const z0 = s * 18; b.ground(0, z0, 11, 8, 3, 0, (x, z) => (Math.abs(z) < 9 ? 'ice' : Math.abs(x) < 5 ? 'stone' : 'snow'));
      const z = s * 24, tm = s > 0 ? 2 : 1, tint = s > 0 ? 0x2f6fc4 : 0xc8372d; b.box(0, 0, z, 6, 1.1, 5, 'stone', { hp: 200 }); b.ramp(0, 0, z - s * 4.1, 3, 3.2, 1.1, s > 0 ? 0 : Math.PI, 'plank');
      for (const x of [-2.6, 2.6]) { b.box(x, 1.1, z + s * 2.1, 0.5, 3, 0.5, 'candy'); } b.box(0, 4.1, z + s * 2.1, 5.8, 0.4, 0.6, 'cloth', { tint, cap: 1 }); b.lamp(-3.8, 0, z - s * 1); b.lamp(3.8, 0, z - s * 1);
      for (const x of [-1, 1]) { b.wall(x * 13, z - s * 3, x * 6.5, z - s * 3, 0, 2.4, 'ice', { t: 0.8, course: 1.2 }); b.box(x * 10, 0, s * 13, 4, 1.4, 1, 'snow', { cap: 1 }); b.box(x * 5, 0, s * 10.5, 2.4, 1.2, 1, 'wood'); b.pine(x * 15, 0, s * r.r(9, 13)); b.pine(x * 15, 0, s * r.r(17, 27)); b.barrel(x * 8.6, 0, z + s * 1); }
      b.spawn(-4.4, T, z - s * 0.4, s > 0 ? Math.PI : 0, tm); b.spawn(4.4, T, z - s * 0.4, s > 0 ? Math.PI : 0, tm); b.m.flags = b.m.flags || []; b.m.flags[tm - 1] = { x: 0, y: 1.1, z }; b.m.goals.push([0, 1.1, z]);
    }
    for (let k = 0; k < 4; k++) { b.slab(0, 0, -4.5 + k * 3, 4.4, 3, 0.7, 'stone', { hp: 90 }); for (const x of [-2, 2]) b.box(x, 0, -4.5 + k * 3, 0.35, 0.9, 2.9, 'stone', { hp: 40, cap: 1 }); }
    for (let k = 0; k < 3; k++) b.slab(-10.5 + r.r(-0.6, 0.6), -0.3 + k * 0.1, -3.5 + k * 3.5, 2.6, 2.4, 0.8, 'ice', { hp: 60 }); for (let k = 0; k < 6; k++) b.slab(10.5, 0.02, -5 + k * 2, 1.7, 1.96, 0.25, 'plank', { hp: 26 });
    b.m.lamps.push([0, 3, 0]); return b.done();
  },
  /** A village to hide in, chase through and climb over. */
  village(seed) {
    const b = new Builder(seed, { name: 'Frostfall Village', theme: 'night' }), r = b.r; b.ground(0, 0, 16, 16, 3, 0, (x, z) => (Math.hypot(x, z) < 7 ? 'stone' : Math.hypot(x, z) > 20 ? 'ice' : 'snow'), (x, z) => Math.hypot(x, z) < 23.5);
    b.prop('cyl', 0, 0, 0, [4.6, 0.8, 4.6], 'ice', { hp: 90 }); b.prop('cyl', 0, 0.8, 0, [1, 2.4, 1], 'ice', { hp: 60 }); b.prop('star', 0, 3.4, 0, [1.2, 1.2, 1.2], 'gold', { hp: 20 }); b.m.lamps.push([0, 4, 0]);
    const D = ['sn', 'we', 'se', 'nw', 'sn', 'we']; ring(6, 13, (x, z, a, i) => {
      b.house(x, z, 0, 7, 6, 3, ['plaster', 'brick', 'wood'][i % 3], D[i]); const s = x > 0 ? -1 : 1, X = x + s * 4.4; b.box(X, 0, z + 1.6, 1.5, 1.1, 1.5, 'wood', { hp: 40 }); b.box(X, 0, z, 1.5, 2.2, 1.6, 'wood', { hp: 60 }); // crates up to the roof
      b.lamp(x * 0.62, 0, z * 0.62);
    }, 0.5);
    ring(6, 7.4, (x, z, a, i) => (i % 2 ? b.stall(x, z, 0, a, [0xc8372d, 0x2f7d5b, 0xe0a526][i % 3]) : b.snowman(x, 0, z)), 0.02); ring(9, 21, (x, z) => b.pine(x, 0, z, 0.9), 0.24); for (let i = 0; i < 8; i++) { const a = r() * 6.28; b.gift(Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6, r.r(0.6, 1)); }
    ring(4, 18.2, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 1.02); ring(6, 7.4, (x, z) => b.m.strings.push([x, 4.2, z]), 0.5); b.m.goals.push([3.4, 0, 0], [Math.sin(0.5) * 13, 3.35, Math.cos(0.5) * 13 + 1.5]); return b.done();
  },
  /** Islands in the sky. Stepping stones go the long way round, a bridge goes straight. */
  isles(seed) {
    const b = new Builder(seed, { name: 'Bridge the Isles', theme: 'aurora', rebuild: 5 }), r = b.r; let x = 0, y = 0, z = 0, yaw = 0; const N = 8;
    const P = (dx, dz) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)];
    const isle = (i) => {
      const last = i === N - 1, w = last ? 9 : r.r(7, 8.4), [cx, cz] = P(0, 4); b.slab(cx, y, cz, w, 8, 1, i % 3 === 1 ? 'ice' : 'snow', { yaw, hp: 1e9, lock: 1 }); b.box(cx, y - 3.2, cz, w * 0.62, 2.2, 5, 'rock', { yaw, anchored: true, lock: 1 });
      b.m.checks.push({ x: cx, y: y + T, z: cz, yaw, r: 3.6 }); const put = (dx, dz, f) => { const [px, pz] = P(dx, dz); f(px, pz); };
      put(-w / 2 + 0.9, 6.6, (a, c) => b.lamp(a, y, c)); if (i) { put(w / 2 - 1.1, r.r(2, 6), (a, c) => b.pine(a, y, c, 0.75)); if (i % 2) put(-w / 2 + 1.2, 2, (a, c) => b.snowman(a, y, c)); else put(-w / 2 + 1.2, 3, (a, c) => b.gift(a, y, c, 0.9)); }
      if (last) { for (const s of [-2.6, 2.6]) put(s, 5, (a, c) => b.box(a, y, c, 0.4, 3.4, 0.4, 'candy', { yaw })); put(0, 5, (a, c) => { b.box(a, y + 3.4, c, 5.8, 0.5, 0.5, 'gold', { yaw, cap: 1 }); b.prop('star', a, y + 4.4, c, [1.5, 1.5, 1.5], 'gold', { anchored: true }); }); }
      [x, z] = P(0, 8);
    };
    for (let i = 0; i < N; i++) {
      isle(i); if (i === N - 1) break; const gap = 10.5 + (i % 3) * 1.4, up = r.r(-0.6, 0.9), side = r.sign(), n = Math.ceil(gap / 2.7) + 1; // the long way: a bow of small blocks
      for (let k = 1; k < n; k++) { const t = k / n, bow = Math.sin(t * Math.PI) * 4.2 * side, [px, pz] = P(bow, t * gap); b.slab(px, y + up * t + (k % 2 ? 0.25 : 0), pz, 1.9, 1.9, 0.7, r.pick(['ice', 'stone', 'plank', 'candy']), { yaw, hp: 40 }); }
      if (i > 0 && i % 2 === 0) { const [mx, mz] = P(-side * 3.4, gap / 2); b.m.movers.push({ kind: 'slide', p: [mx, y + up / 2, mz], d: [Math.sin(yaw) * (gap / 2 - 1.4), 0, Math.cos(yaw) * (gap / 2 - 1.4)], rate: 0.12, yaw, mat: 'metal', parts: [{ geo: 'box', s: [2.2, 0.4, 2.2], o: [0, 0, 0] }] }); }
      [x, z] = P(0, gap); y += up; yaw = clamp(yaw + r.r(-0.4, 0.4), -0.9, 0.9);
    }
    for (const s of [-1.8, -0.6, 0.6, 1.8]) b.spawn(s, T, 1.6, 0); return b.done();
  },
  /** Low walls and dugouts for a snowball war. */
  trenches(seed) {
    const b = new Builder(seed, { name: 'Snowball Field', theme: 'dusk', rebuild: 7 }), r = b.r; b.ground(0, 0, 14, 14, 3, 0, 'snow', (x, z) => Math.hypot(x, z) < 20.5);
    ring(5, 6.4, (x, z, a) => b.box(x, 0, z, 4.2, 1.35, 0.9, 'snow', { yaw: a, cap: 1, hp: 50 }), 0.2); ring(8, 11.8, (x, z, a, i) => (i % 2 ? b.box(x, 0, z, 3.6, 1.6, 0.9, 'ice', { yaw: a, cap: 1 }) : b.box(x, 0, z, 3.4, 1.2, 1.1, 'snow', { yaw: a + 0.5, cap: 1 })));
    for (const [x, z] of [[0, 0]]) { b.box(x, 0, z, 5, 1.1, 5, 'snow', { hp: 120 }); b.box(x, 1.1, z, 2.2, 1, 2.2, 'ice', { hp: 90 }); for (const [a, c] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) b.box(x + a, 1.1, z + c, 0.6, 1.1, 0.6, 'snow', { cap: 1 }); }
    ring(4, 15.6, (x, z, a) => { b.wall(x - Math.cos(a) * 2.6, z + Math.sin(a) * 2.6, x + Math.cos(a) * 2.6, z - Math.sin(a) * 2.6, 0, 2, 'snow', { t: 0.9, course: 1, w: 1.8, skip: (i, j) => j === 1 && i === 1 }); b.spawn(x * 1.12, T, z * 1.12, a + Math.PI); }, 0.785);
    ring(7, 9.2, (x, z) => b.snowman(x, 0, z), 0.5); ring(9, 18.8, (x, z) => (r() < 0.75 ? b.pine(x, 0, z) : b.lamp(x, 0, z)), 0.1); for (const x of [-8, 8]) b.lamp(x, 0, 0); b.m.goals.push([1.8, 1.1, 1.2], [8, 0, 3]); return b.done();
  },
  /** A wide open plateau with ruins, for the closing storm. */
  tundra(seed) {
    const b = new Builder(seed, { name: 'The Last Camp', theme: 'aurora' }), r = b.r; b.ground(0, 0, 19, 19, 3, 0, (x, z) => { const d = Math.hypot(x, z); return d < 6 ? 'stone' : (Math.sin(x * 0.4 + seed) + Math.cos(z * 0.35)) > 1 ? 'ice' : 'snow'; }, (x, z) => Math.hypot(x, z) < 28);
    b.box(0, 0, 0, 4, 1.2, 4, 'stone', { hp: 140 }); b.prop('crystal', 0, 1.2, 0, [1.8, 3.4, 1.8], 'glass', { hp: 50 }); b.m.lamps.push([0, 3, 0]);
    ring(5, 11, (x, z, a, i) => { b.wall(x - Math.cos(a) * 3, z + Math.sin(a) * 3, x + Math.cos(a) * 3, z - Math.sin(a) * 3, 0, 3, i % 2 ? 'stone' : 'brick', { t: 0.7, skip: (k, j, n) => j === 1 && r() < 0.5 || j === 0 && k === 1 && i % 2 === 0 }); b.box(x * 0.72, 0, z * 0.72, 1.6, 1.1, 1.6, 'wood'); }, r() * 1.2);
    ring(4, 18, (x, z, a, i) => { b.house(x, z, 0, 6, 6, 3, i % 2 ? 'wood' : 'plaster', 'sn'); b.barrel(x + 4.4, 0, z); }, 0.4); ring(6, 22.5, (x, z) => { b.box(x, 0, z, r.r(1.6, 2.6), r.r(1.4, 2.8), r.r(1.6, 2.4), 'rock', { yaw: r() * 3, hp: 120 }); }, 0.9); ring(12, 26, (x, z) => b.pine(x, 0, z), 0.1);
    ring(4, 23, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 1.2); ring(5, 7.6, (x, z) => b.lamp(x, 0, z), 0.4); b.m.goals.push([0, 1.2, 1.6], [8, 0, 0]); return b.done();
  },
  /** Toy blocks stacked into towers, made to be knocked over. */
  toytown(seed) {
    const b = new Builder(seed, { name: 'Toy Block Town', theme: 'dusk', rebuild: 11 }), r = b.r, K = 1.7; b.ground(0, 0, 15, 15, 3, 0, (x, z) => ((Math.round(x / 3) + Math.round(z / 3)) % 2 ? 'snow' : 'plank'), (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 21);
    const C = [0xe5383b, 0x2f9e5b, 0xf0b429, 0x3b7dd8, 0xf2f2ee, 0x9b5de5], put = (x, y, z, mat, o = {}) => b.box(x, y, z, K, K, K, mat, { hp: 26, pts: 1, tint: mat === 'plaster' ? r.pick(C) : undefined, ...o }), tower = (x, z, w, d, h) => { const m = r.pick(['plaster', 'plaster', 'plaster', 'candy']); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) put(x + (i - (w - 1) / 2) * K, j * K, z + (k - (d - 1) / 2) * K, j % 2 && m === 'candy' ? 'plaster' : m); };
    ring(8, 11.5, (x, z, a, i) => { const h = r.i(2, 4); tower(x, z, 2, 2, h); if (i % 2) b.prop('star', x, h * K, z, [1.3, 1.3, 1.3], 'gold', { hp: 16, pts: 5 }); else b.box(x, h * K, z, K, K * 0.8, K, 'roof', { hp: 20, pts: 2, cap: 1 }); }, 0.2);
    for (let j = 0; j < 4; j++) { const n = 4 - j; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (!(i > 0 && k > 0 && i < n - 1 && k < n - 1)) put((i - (n - 1) / 2) * K, j * K, (k - (n - 1) / 2) * K, j % 2 ? 'candy' : 'plaster'); } b.prop('star', 0, 4 * K, 0, [2, 2, 2], 'gold', { hp: 30, pts: 10 });
    ring(6, 6.6, (x, z) => { b.box(x, 0, z, 1.3, 1.1, 1.3, 'gold', { hp: 24, pts: 2, yaw: r() * 2 }); }, 0.5); ring(4, 17, (x, z) => { for (let k = 0; k < 3; k++) put(x + (k - 1) * K, 0, z, 'plaster'); put(x, K, z, 'candy'); }, 0); ring(4, 17.6, (x, z, a) => b.spawn(x, T, z, a + Math.PI), 0.785); ring(4, 8.6, (x, z) => b.lamp(x, 0, z), 0.4); b.m.goals.push([8.6, 0, 0], [0, 0, 8.6]); return b.done();
  },
};
