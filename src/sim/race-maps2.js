// More race tracks: cliffs with ropes, bent gravity, a hill with rolling snowballs, a windy ridge, a lake loop, a sprint lane and one that turns round.
import { Builder, T } from './maps.js';
import { frame, gate, pad, spinner, hammer, run, islands, circuit } from './race-maps.js';
const TAU = Math.PI * 2;
export const RACE_MAPS2 = {
  /** Cliffs. A rope hangs over every edge; the steps on the side are the slow way up. */
  shaft(seed) {
    const b = new Builder(seed, { name: 'Rope Cliffs', theme: 'dusk', rebuild: 5 }), r = b.r; b.m.ropes = [];
    return islands(b, { N: 7, gap: (i) => 8.2 + (i % 2) * 1.2, up: () => r.r(4.2, 5.6), bow: 4.8, size: [8.4, 9.6], between(i, { Q, y, G, U, yaw }) {
      for (let k = 0; k < 3; k++) { const [x, z] = Q(0, 8 + 1.9 + k * (G - 3) / 2); b.slab(x, y + (k % 2) * 0.12, z, 2.6, 2.2, 0.8, k % 2 ? 'ice' : 'plank', { yaw, hp: 70 }); }
      for (const s of [-1.5, 1.5]) { const [x, z] = Q(s, 8 + G - 0.42); b.m.ropes.push({ x, y: y + U + 0.1, z, len: U - 0.35, lip: y + U, nx: -Math.sin(yaw), nz: -Math.cos(yaw) }); }
      const [a, c] = Q(0, 8 + G + 0.7); for (const s of [-2.6, 2.6]) { const [px, pz] = Q(s, 8 + G + 0.6); b.box(px, y + U, pz, 0.35, 2.4, 0.35, 'wood', { yaw }); } b.box(a, y + U + 2.4, c, 5.8, 0.35, 0.35, 'wood', { yaw, cap: 1 });
    }, dress(i, { put, y, w, last }) { const [a, c] = put(-w / 2 + 0.8, 6.6); b.lamp(a, y, c); if (i && !last) { const [d, e] = put(w / 2 - 1.1, r.r(3.4, 6)); if (i % 2) b.pine(d, y, e, 0.7); else b.barrel(d, y, e); } } });
  },
  /** Patches where things weigh less, more, or fall up. */
  warped(seed) {
    const b = new Builder(seed, { name: 'Warped Road', theme: 'neon', rebuild: 6 }), r = b.r; b.m.zones = []; const K = ['lowgrav', 'heavy', 'speedfield', 'flipgrav', 'repulse', 'lowgrav', 'slowfield', 'speedfield', 'vortex', 'heavy']; let k = r.i(0, 9);
    return run(b, { N: 48, W: 12, drop: [0.2, 0.7], turn: 0.2, mat: (i) => (i % 5 === 2 ? 'ice' : 'stone'), wall: (i) => (i % 2 ? 'candy' : 'ice'), side: [0.8, 1.7], gaps: (i) => (i > 5 && i % 9 === 7 ? [3.4, 0.5] : 0), check: 5, on(i, q) {
      if (i % 9 === 6) { b.m.zones.push({ form: 'lowgrav', x: q.x, y: q.y - 0.2, z: q.z, r: 5.5 }); return; } if (i % 9 === 8) return; const [x, z] = q.F((i % 6 < 3 ? 1 : -1) * 3);
      if (i % 3 === 0) { const f = K[k++ % K.length]; b.m.zones.push({ form: f, x, y: q.y - 0.1, z, r: f === 'vortex' || f === 'repulse' ? 3.4 : 3.1 }); } else if (r() < 0.3) { const [u, v] = q.F(r.r(-4, 4)); if (r() < 0.5) b.box(u, q.y - 0.2, v, 2.4, 1.2, 0.8, 'glass', { yaw: q.yaw }); else pad(b, u, q.y, v, q.yaw, q.pitch, 18); }
    } });
  },
  /** Uphill, against everything that comes rolling down. */
  hill(seed) {
    const b = new Builder(seed, { name: 'Snowball Hill', theme: 'dawn', rebuild: 6 }), r = b.r; const m = run(b, { N: 36, W: 13, drop: [-1.15, -0.75], turn: 0.12, mat: (i) => (i % 4 === 2 ? 'stone' : 'snow'), wall: () => 'snow', side: [1.4, 3], check: 4, on(i, q) {
      if (i % 4 === 1) for (const s of [-1, 1]) { const [x, z] = q.F(s * 4.1 + r.r(-0.6, 0.6)); b.box(x, q.y - 0.5, z, 2.6, 2.1, 0.9, i % 8 === 1 ? 'stone' : 'wood', { yaw: q.yaw, hp: 60 }); } else if (r() < 0.35) { const [x, z] = q.F(r.sign() * r.r(4.4, 5.4)); b.pine(x, q.y - 0.6, z, 0.75); } } });
    m.killY = -14; m.water = -13; for (let i = 0; i < 8; i++) { const R = r.r(1, 1.45); m.movers.push({ kind: 'roll', rate: 0.042, phase: i / 8 + r.r(-0.03, 0.03), off: [-3.9, 0.2, 3.9][i % 3] + r.r(-0.5, 0.5), rad: R, p: [0, 0, 0], hazard: 1, reach: 6, mat: 'snow', parts: [{ geo: 'ball', s: [R * 2, R * 2, R * 2], o: [0, 0, 0] }] }); } return m;
  },
  /** No walls to hold on to and a wind that comes in gusts. */
  ridge(seed) {
    const b = new Builder(seed, { name: 'Windy Ridge', theme: 'blizzard', rebuild: 5 }), r = b.r;
    return run(b, { N: 45, W: 10, drop: [0.3, 0.9], turn: 0.24, mat: (i) => (i % 3 ? 'snow' : 'stone'), wall: (i) => 'ice', side: [0.35, 0.5], check: 4, gaps: (i) => (i > 8 && i % 12 === 10 ? [3.6, 0.9] : 0), on(i, q) {
      if (i % 12 === 9 || i % 12 === 11) return; if (i % 3 === 0) for (const s of [-1, 1]) { const [x, z] = q.F(s * 3.6); b.box(x, q.y - 0.3, z, 0.9, 2.6, 3.4, 'ice', { yaw: q.yaw, hp: 60 }); } else if (r() < 0.25) { const [x, z] = q.F(r.r(-2.5, 2.5)); b.box(x, q.y - 0.2, z, 2.6, 1.1, 0.7, 'snow', { yaw: q.yaw }); } } });
  },
  /** A loop over a frozen lake with humps and long curves. */
  lakeside(seed) {
    const b = new Builder(seed, { name: 'Frozen Lake Loop', theme: 'aurora', rebuild: 6 }), r = b.r, f = r.r(0, TAU), h = r.r(1.2, 2);
    circuit(b, { n: 40, W: 11.5, goal: 520, pt: (t) => { const a = t * TAU, R = 31 + 6 * Math.sin(a * 3 + f); return [Math.sin(a) * R * 1.12, 1.6 + h * Math.sin(a * 4 + f), Math.cos(a) * R]; }, mat: (i) => (i % 3 === 1 ? 'snow' : 'ice'), on(i, q) {
      if (i % 8 === 4) { const [x, z] = q.F(r.r(-3, 3)); pad(b, x, q.y, z, q.yaw, q.pitch, 18); } else if (i % 11 === 6) spinner(b, q.x, q.y + 0.8, q.z, 5.4, r.sign() * 0.13); else if (r() < 0.24) { const [x, z] = q.F(r.sign() * r.r(2, 4.4)); if (r() < 0.5) b.snowman(x, q.y - 0.1, z); else b.pine(x, q.y - 0.2, z, 0.7); } } });
    b.m.killY = -9; b.m.water = -8; b.prop('cyl', 0, -1.8, 0, [22, 1.6, 22], 'ice', { anchored: true, lock: 1, hp: 1e9, noNav: 1 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + f, d = r.r(4, 9); b.pine(Math.sin(a) * d, -0.2, Math.cos(a) * d, 1.2); } return b.done();
  },
  /** One short lane, run again and again. */
  lane(seed) {
    const b = new Builder(seed, { name: 'Sprint Lane', theme: 'ember', rebuild: 4 }), r = b.r, k = r.i(0, 2);
    return run(b, { N: 13, W: 15, drop: [0, 0.35], turn: 0.05, mat: (i) => (i % 2 ? 'ice' : 'snow'), wall: (i) => (i % 2 ? 'candy' : 'gold'), side: [0.8, 1.6], check: 4, on(i, q) {
      if (i > 10) return; const [x, z] = q.F(r.r(-5, 5)); if ((i + k) % 3 === 0) { for (const s of [-1, 0, 1]) { const [u, v] = q.F(s * 5 + r.r(-0.6, 0.6)); b.box(u, q.y - 0.1, v, 3, 1.05, 0.6, ['wood', 'candy', 'ice'][s + 1], { yaw: q.yaw }); } } else if ((i + k) % 3 === 1) pad(b, x, q.y, z, q.yaw, q.pitch, 19, 3.2); else if (k === 2) hammer(b, q.x, q.y, q.z, q.yaw, i * 0.21); } });
  },
  /** Out to the post, round it and all the way home against the traffic. */
  turnpike(seed) {
    const b = new Builder(seed, { name: 'Turnpike', theme: 'candy', rebuild: 5 }), r = b.r; const m = run(b, { N: 26, W: 12.5, drop: [-0.35, 0.35], turn: 0.18, mat: (i) => (i % 4 === 1 ? 'ice' : 'snow'), wall: (i) => (i % 2 ? 'candy' : 'snow'), side: [0.8, 1.9], check: 4, on(i, q) {
      const c = r(); if (i % 5 === 2) spinner(b, q.x, q.y + 0.75, q.z, 5.6, r.sign() * 0.15); else if (c < 0.35) { const [x, z] = q.F(r.sign() * r.r(1.8, 4.4)); b.box(x, q.y - 0.3, z, 3.2, 1.3, 0.8, r.pick(['wood', 'ice', 'plank']), { yaw: q.yaw }); } else if (c < 0.55) { const [x, z] = q.F(r.sign() * r.r(2, 5)); b.snowman(x, q.y - 0.2, z); } } });
    m.killY = -16; m.water = -15; const C = m.checks, e = C.at(-1); b.prop('flag', e.x + Math.sin(e.yaw) * 6, e.y - 0.2, e.z + Math.cos(e.yaw) * 6, [0.3, 6, 0.3], 'wood', { hp: 60, tint: 0xffc83a }); m.checks = [...C, ...C.slice(0, -1).reverse().map((c) => ({ ...c, yaw: c.yaw + Math.PI }))]; m.turn = C.length - 1; gate(b, 0, 0, -0.4, 0, 12.5); return b.done();
  },
};
