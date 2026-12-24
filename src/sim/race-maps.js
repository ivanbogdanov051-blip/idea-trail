// Race tracks. Like every other map they can be finished with running and jumping alone; tests/maps.test.mjs proves it for many seeds.
import { Builder, T, qy } from './maps.js';
import { clamp } from './util.js';

const TAU = Math.PI * 2;
/** Put things on a track by "across, up, along" from a point with a heading. */
export const frame = (x, y, z, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); return (dx, dz = 0) => [x + dx * c + dz * s, z - dx * s + dz * c]; };
export function gate(b, x, y, z, yaw, W, mat = 'gold') { const P = frame(x, y, z, yaw); for (const s of [-1, 1]) { const [px, pz] = P(s * W / 2); b.box(px, y - 0.4, pz, 0.7, 5.4, 0.7, 'candy', { yaw }); b.m.lamps.push([px, y + 4.6, pz]); } b.box(x, y + 5, z, W + 0.8, 0.9, 0.7, mat, { yaw, cap: 1 }); }
export const pad = (b, x, y, z, yaw, pitch, pow = 21, w = 2.8) => b.m.blocks.push({ p: [x, y + 0.05, z], s: [w, 0.12, 4], mat: 'candy', q: qy(yaw, pitch), role: 'boost', dir: [Math.sin(yaw), 0, Math.cos(yaw)], pow, hp: 60, anchored: true });
export const spinner = (b, x, y, z, len, rate) => b.m.movers.push({ kind: 'spin', p: [x, y, z], rate, hazard: 1, reach: len / 2 + 2, mat: 'candy', parts: [{ geo: 'box', s: [len, 0.35, 0.35], o: [0, 0, 0] }, { geo: 'cyl', s: [0.8, 1.6, 0.8], o: [0, 0, 0] }] });
export const hammer = (b, x, y, z, yaw, phase) => b.m.movers.push({ kind: 'swing', p: [x, y + 6.6, z], rate: 0.25, phase, arc: 1.05, yaw, hazard: 1, reach: 8, mat: 'metal', parts: [{ geo: 'box', s: [0.16, 5, 0.16], o: [0, -2.4, 0] }, { geo: 'box', s: [1.6, 1.1, 1.1], o: [0, -5.2, 0], mat: 'ice' }] });

/** Road in two lanes, so a hole never takes the whole width. */
const road = (b, F, W, y, len, th, mat, yaw, pitch) => { for (const s of [-1, 1]) { const [x, z] = F(s * W / 4); b.m.blocks.push({ p: [x, y, z], s: [W / 2, th, len], mat, q: qy(yaw, pitch), anchored: true, hp: 240 }); } };
/** A closed circuit. pt(t) gives [x, y, z] for t from 0 to 1. */
export function circuit(b, { n, pt, W, per = 8, goal = 560, bank = 1.2, mat, on }) {
  const r = b.r, P = (i) => pt((((i % n) + n) % n) / n), H = (i) => { const a = P(i), c = P(i + 1); return { a, c, dx: c[0] - a[0], dy: c[1] - a[1], dz: c[2] - a[2], L: Math.hypot(c[0] - a[0], c[2] - a[2]), yaw: Math.atan2(c[0] - a[0], c[2] - a[2]) }; }, bend = (a, c) => Math.abs(Math.atan2(Math.sin(c - a), Math.cos(c - a)));
  let len = 0; for (let i = 0; i < n; i++) {
    const h = H(i), pitch = Math.atan2(-h.dy, h.L), wide = Math.tan((bend(H(i - 1).yaw, h.yaw) + bend(h.yaw, H(i + 1).yaw)) / 4) * W, L = Math.hypot(h.L, h.dy), mx = (h.a[0] + h.c[0]) / 2, my = (h.a[1] + h.c[1]) / 2, mz = (h.a[2] + h.c[2]) / 2, F = frame(mx, my, mz, h.yaw); len += L;
    road(b, F, W, my - 0.5 + (i % 2) * 0.012, L + wide * 2 + 0.3, 1, mat(i), h.yaw, pitch);
    for (const s of [-1, 1]) if (r() < 0.86 || i < 2) { const [x, z] = F(s * (W / 2 + 0.3)); b.m.blocks.push({ p: [x, my + bank / 2 - 0.3, z], s: [0.7, bank + 0.6, L + 0.2], mat: (i + (s > 0 ? 1 : 0)) % 2 ? 'candy' : 'snow', q: qy(h.yaw, pitch), anchored: true, hp: 45 }); }
    if (i % 5 === 2) { const [x, z] = F(-(W / 2 + 0.3)); b.lamp(x, my + bank - 0.05, z); }
    if (i > 1 && i < n - 1) on(i, { x: mx, y: my, z: mz, yaw: h.yaw, pitch, F, L });
  }
  const laps = clamp(Math.round(goal / len), 2, 5), S = H(0), back = H(-1), B = frame(S.a[0], S.a[1], S.a[2], S.yaw), ck = (i) => { const h = H(i); return { x: h.a[0], y: h.a[1] + T, z: h.a[2], yaw: h.yaw, r: W * 0.62 }; };
  gate(b, S.a[0], S.a[1], S.a[2], S.yaw, W + 1); for (let i = 0; i < 4; i++) { const Q = frame(back.a[0], 0, back.a[2], back.yaw), [x, z] = Q((i % 2 ? 1 : -1) * W * 0.2, back.L * (i < 2 ? 0.72 : 0.3)); b.spawn(x, back.a[1] + back.dy * (i < 2 ? 0.72 : 0.3) + 0.12, z, back.yaw); }
  b.m.start = { ...ck(-1), r: W }; b.m.checks.push(b.m.start); for (let l = 1; l <= laps; l++) for (let k = 1; k <= per; k++) b.m.checks.push({ ...ck(Math.round(k * n / per)), lap: l, end: k === per ? 1 : 0 }); b.m.laps = laps; b.m.per = per; b.m.len = len; return B;
}
/** An open track, one slab after another. on(i, at) dresses a slab; gaps(i) says where the floor is missing. */
export function run(b, { N, W, L = 6, drop, turn, mat, wall, gaps = () => 0, on, check = 6, side = [1.3, 2.5] }) {
  const r = b.r; let x = 0, y = 0, z = 0, yaw = 0, tn = 0, dist = 0; const path = (b.m.path = [[0, 0, -4, 0]]); b.slab(0, 0, -4, W, 8, 1, 'snow', { hp: 1e9, lock: 1 }); for (let i = 0; i < 4; i++) b.spawn(-W * 0.3 + i * W * 0.2, T, -4.5, 0);
  for (let i = 0; i < N; i++) {
    if (i % 5 === 0) tn = r.r(-turn, turn); if (![1, 0, -1, -2, -3, -4].some((k) => gaps(i + k))) yaw = clamp(yaw + tn, -1.1, 1.1); const last = i >= N - 3, gap = !last && gaps(i), d = gap ? gap[1] : last ? 0 : gaps(i + 1) ? 0.1 : i < 2 ? drop[0] : r.r(drop[0], drop[1]), l = gap ? gap[0] : L, s = Math.sin(yaw), c = Math.cos(yaw), pitch = Math.atan2(d, l), len = Math.hypot(l, d), mx = x + s * l / 2, mz = z + c * l / 2, my = y - d / 2, F = frame(mx, my, mz, yaw);
    if (!gap) {
      road(b, F, W, my - 0.5 * Math.cos(pitch) + (i % 2) * 0.012, len + (gaps(i + 1) ? 0.2 : 1.1), 1, last ? 'snow' : mat(i), yaw, pitch);
      for (const k of [-1, 1]) { const [px, pz] = F(k * (W / 2 + side[0] / 2 - 0.2)); b.m.blocks.push({ p: [px, my + side[1] / 2 - 1, pz], s: [side[0], side[1], len + 1.3], mat: wall(i), q: qy(yaw, pitch), anchored: true, hp: 70 }); }
      if (i % 6 === 2) { const [px, pz] = F(-W / 2 + 0.2); b.lamp(px, my + side[1] - 1.1, pz); } if (i > 2 && !last) on(i, { x: mx, y: my, z: mz, yaw, pitch, F, L: len, d });
    }
    x += s * l; z += c * l; y -= d; dist += len; path.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +dist.toFixed(2)]);
    if (i % check === check - 1 && !gap && !gaps(i + 1) || i === N - 1) b.m.checks.push({ x: x - s * 1.2, y: y + 0.25, z: z - c * 1.2, yaw, r: W * 0.65 });
  }
  const s = Math.sin(yaw), c = Math.cos(yaw); gate(b, x - s, y, z - c, yaw, W); b.m.blocks.push({ p: [x + s * 6, y - 0.5, z + c * 6], s: [W + 6, 1, 13], mat: 'snow', q: qy(yaw), anchored: true, hp: 1e9, lock: 1 }); b.m.start = { x: 0, y: T, z: -4, yaw: 0, r: 5 }; b.m.checks.unshift(b.m.start); b.m.killY = y - 14; b.m.water = y - 13; b.m.deep = 13; b.m.len = dist; return b.done();
}
/** Islands with a long way round for runners; o.between dresses the air between two of them. */
export function islands(b, { N, gap, up, bow, between, dress, size = [7.4, 8.6] }) {
  const r = b.r; let x = 0, y = 0, z = 0, yaw = 0, low = 0;
  for (let i = 0; i < N; i++) {
    const last = i === N - 1, w = last ? 10 : r.r(...size), P = frame(x, y, z, yaw), [cx, cz] = P(0, 4); b.slab(cx, y, cz, w, 8, 1, i % 3 === 1 ? 'ice' : 'snow', { yaw, hp: 1e9, lock: 1 }); b.box(cx, y - 3.4, cz, w * 0.66, 2.4, 5.4, 'rock', { yaw, anchored: true, lock: 1 }); b.box(cx, y - 5.4, cz, w * 0.36, 2, 3, 'rock', { yaw, anchored: true, lock: 1 });
    b.m.checks.push({ x: cx, y: y + T, z: cz, yaw, r: 3.8 }); if (!i) for (const s of [-1.8, -0.6, 0.6, 1.8]) b.spawn(s, T, 1.6, 0); if (last) { const [gx, gz] = P(0, 5); gate(b, gx, y, gz, yaw, 7); b.prop('star', gx, y + 6, gz, [1.5, 1.5, 1.5], 'gold', { anchored: true }); }
    const put = (dx, dz) => P(dx, dz); dress(i, { put, y, w, yaw, last }); low = Math.min(low, y); if (last) break;
    const G = gap(i), U = up(i), sd = r.sign(), B = bow, n = Math.max(Math.ceil(Math.hypot(G, B * 1.3) / 2.75) + 1, Math.ceil(Math.abs(U) / 0.95) + 1), Q = frame(x, y, z, yaw);
    for (let k = 1; k < n; k++) { const t = k / n, [px, pz] = Q(Math.sin(t * Math.PI) * B * sd, 8 + t * G); b.slab(px, y + U * t + (k % 2 && U < 2 ? 0.2 : 0), pz, 2, 2, 0.7, r.pick(['ice', 'stone', 'plank', 'candy']), { yaw, hp: 40 }); }
    between(i, { Q, y, G, U, sd, yaw }); [x, z] = Q(0, 8 + G); y += U; yaw = clamp(yaw + r.r(-0.35, 0.35), -0.9, 0.9);
  }
  b.m.killY = Math.min(low, 0) - 13; b.m.water = b.m.killY + 1; b.m.deep = 12; return b.done();
}

export const RACE_MAPS = {
  /** Three shapes: a bean, a long oval and a figure of eight with a bridge. */
  circuit(seed) {
    const b = new Builder(seed, { name: 'Midnight Circuit', theme: 'neon', rebuild: 7 }), r = b.r, k = r.i(0, 2), f = r.r(0, TAU), g = r.r(0, TAU), wave = (t) => 1.5 + 1.4 * Math.sin(t * TAU * 2 + g);
    const pt = [(t) => { const R = 29 + 5 * Math.sin(t * TAU * 2 + f) + 3 * Math.sin(t * TAU * 3 + g); return [Math.sin(t * TAU) * R * 1.25, wave(t), Math.cos(t * TAU) * R]; }, (t) => { const a = t * TAU; return [Math.sin(a) * 46 * (1 - 0.12 * Math.cos(a * 2)), wave(t), Math.cos(a) * (21 + 5 * Math.sin(a * 2 + f))]; }, (t) => { const a = t * TAU + 0.6; return [Math.sin(a) * 41, 2.9 * (1 - Math.cos(a)), Math.sin(a * 2) * 24]; }][k];
    circuit(b, { n: k === 2 ? 44 : 36, pt, W: 10.5, mat: (i) => (i % 9 === 4 ? 'ice' : 'stone'), on(i, q) {
      const c = r(); if (i % 6 === 3) { const [x, z] = q.F(r.r(-3, 3)); pad(b, x, q.y, z, q.yaw, q.pitch, 19); } else if (c < 0.2) { const [x, z] = q.F(r.sign() * r.r(1.5, 4)); b.barrel(x, q.y - 0.1, z); b.barrel(x + 0.9, q.y - 0.1, z + 0.2); } else if (c < 0.32) { const [x, z] = q.F(r.sign() * r.r(2.5, 4.2)); b.snowman(x, q.y - 0.1, z); } else if (c < 0.42) { const [x, z] = q.F(r.sign() * 3); b.box(x, q.y - 0.2, z, 3, 1.1, 0.7, 'snow', { yaw: q.yaw }); } } });
    b.m.killY = -9; b.m.water = -8; if (k !== 2) { b.prop('cyl', 0, -1.6, 0, [16, 1.6, 16], 'snow', { anchored: true, lock: 1, hp: 1e9, noNav: 1 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = r.r(3, 6.4); b.pine(Math.sin(a) * d, 0, Math.cos(a) * d, 1.4); } b.prop('star', 0, 5, 0, [2, 2, 2], 'gold', { anchored: true }); } return b.done();
  },
  /** A small ring where the last one is thrown out again and again. */
  carousel(seed) {
    const b = new Builder(seed, { name: 'Frost Carousel', theme: 'ember', rebuild: 6 }), r = b.r, f = r.r(0, TAU), sq = r.r(0.85, 1.2);
    circuit(b, { n: 26, per: 6, W: 9, goal: 1200, bank: 0.7, pt: (t) => [Math.sin(t * TAU) * 21 * sq, 1.4 + 1.1 * Math.sin(t * TAU * 2 + f), Math.cos(t * TAU) * 21 / sq], mat: (i) => (i % 4 < 2 ? 'ice' : 'snow'), on(i, q) { if (i % 9 === 4) spinner(b, q.x, q.y + 0.75, q.z, 6.4, r.sign() * 0.15); else if (i % 9 === 8) hammer(b, q.x, q.y, q.z, q.yaw, i * 0.13); else if (i % 9 === 1 && i > 2) { const [x, z] = q.F(r.r(-2, 2)); pad(b, x, q.y, z, q.yaw, q.pitch, 17); } else if (r() < 0.25) { const [x, z] = q.F(r.sign() * r.r(1.5, 3)); b.box(x, q.y - 0.2, z, 2.4, 1.2, 0.8, 'wood', { yaw: q.yaw }); } } });
    const lap = b.m.checks.slice(1, 7); b.m.checks.length = 1; for (let l = 1; l <= 14; l++) lap.forEach((c) => b.m.checks.push({ ...c, lap: l })); b.m.laps = 14; b.prop('cyl', 0, -2.4, 0, [13, 1.4, 13], 'rock', { anchored: true, lock: 1, hp: 1e9, noNav: 1 }); b.prop('pine', 0, -1, 0, [6, 10, 6], 'green', { hp: 200 }); b.prop('star', 0, 9, 0, [1.6, 1.6, 1.6], 'gold', { anchored: true }); return b.done();
  },
  /** Steep, banked and full of jumps. */
  slope(seed) {
    const b = new Builder(seed, { name: 'Avalanche Pass', theme: 'dawn', rebuild: 6 }), r = b.r, jump = new Set([9, 15, 21, 27, 33].filter((i) => i !== [15, 27][seed % 2]).map((i) => i - r.i(0, 1)));
    return run(b, { N: 42, W: 11, drop: [1.5, 2.25], turn: 0.15, mat: (i) => (i % 3 ? 'snow' : 'ice'), wall: () => 'snow', side: [1.6, 3.6], gaps: (i) => (jump.has(i) ? [3.8, 2.2] : 0), check: 6, on(i, q) {
      if (jump.has(i + 1)) { pad(b, q.x, q.y + 0.02, q.z, q.yaw, q.pitch, 17, 6); return; } const k = i % 5; if (k === 1) for (const s of [-1, 1]) { const [x, z] = q.F(r.sign() * 0.6 + s * 1.9 + (i % 2 ? 2 : -2)); b.box(x, q.y - 0.4, z, 0.25, 2.6, 0.25, 'candy', { yaw: q.yaw, hp: 8 }); } else if (k === 3) { const n = r.i(1, 3); for (let j = 0; j < n; j++) { const [x, z] = q.F(r.r(-4, 4), r.r(-2, 2)); b.pine(x, q.y - 0.6, z, 0.8); } } else if (r() < 0.3) { const [x, z] = q.F(r.r(-3.4, 3.4)); b.snowman(x, q.y - 0.5, z); } } });
  },
  /** A rocky chute with things to hop over. The snow is right behind you. */
  gully(seed) {
    const b = new Builder(seed, { name: 'Thunder Gully', theme: 'blizzard', rebuild: 8 }), r = b.r;
    return run(b, { N: 40, W: 9, drop: [0.45, 1], turn: 0.2, mat: (i) => (i % 4 === 1 ? 'ice' : 'snow'), wall: (i) => (i % 2 ? 'stone' : 'rock'), side: [1.4, 5], check: 5, gaps: (i) => (i > 8 && i % 13 === 10 ? [3.7, 1.2] : 0), on(i, q) {
      if (i % 13 === 9 || i % 13 === 11) return; const k = r(); if (k < 0.22) { const s = r.sign(), [x, z] = q.F(s * 1.9); b.box(x, q.y - 0.3, z, 5, 1.3, 0.8, 'wood', { yaw: q.yaw }); } else if (k < 0.4) { const [x, z] = q.F(0); b.box(x, q.y - 0.3, z, 9, 1.05, 0.7, 'ice', { yaw: q.yaw, hp: 24 }); } else if (k < 0.52) spinner(b, q.x, q.y + 0.75, q.z, 5.6, r.sign() * 0.16); else if (k < 0.64) { const [x, z] = q.F(r.r(-2.5, 2.5)); pad(b, x, q.y, z, q.yaw, q.pitch, 18); } else if (k < 0.8) { const [x, z] = q.F(r.sign() * r.r(1.4, 3)); b.box(x, q.y - 0.4, z, 1.8, 2, 1.8, 'ice', { yaw: q.yaw + 0.4 }); } } });
  },
  /** Far islands going down: wings and wind fly straight, runners take the stones. */
  skyway(seed) {
    const b = new Builder(seed, { name: 'Skyway', theme: 'candy', rebuild: 5 }), r = b.r; b.m.lifts = [];
    return islands(b, { N: 8, gap: (i) => 16 + (i % 3) * 1.6, up: () => -r.r(1.2, 2.6), bow: 5.5, between(i, { Q, y, G, U, sd }) { if (i % 2 === 0) { const [x, z] = Q(-sd * 1.5, 8 + G * 0.45); b.m.lifts.push({ x, y: y + U - 8, z, r: 2.4, h: 13 }); b.prop('cyl', x, y + U - 9, z, [4, 0.8, 4], 'stone', { anchored: true, lock: 1, hp: 1e9, noNav: 1 }); } }, dress(i, { put, y, w, yaw, last }) { const [a, c] = put(-w / 2 + 0.8, 7); b.lamp(a, y, c); if (last || !i) return; const [d, e] = put(w / 2 - 1, r.r(1.5, 6)); if (i % 2) b.pine(d, y, e, 0.8); else b.snowman(d, y, e); const [g, h] = put(-w / 2 + 1, 2); b.gift(g, y, h); for (const s of [-1, 1]) { const [m, n] = put(s * w * 0.42, 7.6); b.prop('flag', m, y, n, [0.2, 3, 0.2], 'wood', { hp: 20, tint: s > 0 ? 0xff7ab0 : 0x7ad0ff }); } } });
  },
  /** Ledges going up, beams to hook on and walls to run along. */
  gorge(seed) {
    const b = new Builder(seed, { name: 'Hook Gorge', theme: 'aurora', rebuild: 5 }), r = b.r;
    return islands(b, { N: 7, gap: (i) => 10.5 + (i % 2) * 1.5, up: () => r.r(2.6, 3.8), bow: 4.6, between(i, { Q, y, G, U, sd, yaw }) { const [x, z] = Q(-sd * 4.6, 8 + G / 2); b.box(x, y - 1, z, 0.9, U + 6.5, G - 0.5, i % 2 ? 'ice' : 'stone', { yaw, anchored: true, hp: 160 }); const [a, c] = Q(0, 8 + G * 0.62); b.box(a, y + U + 5.6, c, 8.6, 0.6, 0.6, 'wood', { yaw, anchored: true, hp: 90 }); if (i % 3 === 2) hammer(b, a, y + U + 0.4, c, yaw + Math.PI / 2, i * 0.2); }, dress(i, { put, y, w, last }) { const [a, c] = put(-w / 2 + 0.8, 6.8); b.lamp(a, y, c); if (i && !last) { const [d, e] = put(w / 2 - 1, r.r(3, 6)); if (i % 2) b.pine(d, y, e, 0.7); else b.barrel(d, y, e); } } });
  },
  /** Ten walls in the way. Smash through, or hop round the outside. */
  walls(seed) {
    const b = new Builder(seed, { name: 'Breakthrough', theme: 'dusk', rebuild: 6 }), r = b.r, W = 9; let x = 0, y = 0, z = 0, yaw = 0; const mats = ['snow', 'ice', 'wood', 'brick', 'plank', 'plaster']; b.slab(0, 0, -4, W, 8, 1, 'snow', { hp: 1e9, lock: 1 }); for (let i = 0; i < 4; i++) b.spawn(-3 + i * 2, T, -4.5, 0); b.m.start = { x: 0, y: T, z: -4, yaw: 0, r: 5 }; b.m.checks.push(b.m.start);
    for (let i = 0; i < 10; i++) {
      const L = 15, P = frame(x, y, z, yaw), [cx, cz] = P(0, L / 2), sd = r.sign(), m = mats[(i + r.i(0, 1)) % mats.length], thick = i > 5 ? 2 : 1; b.slab(cx, y, cz, W, L + 1.4, 1, i % 3 === 1 ? 'ice' : 'stone', { yaw, hp: 1e9, lock: 1 });
      for (let t = 0; t < thick; t++) { const A = P(-W / 2, L / 2 + t * 1.4), B = P(W / 2, L / 2 + t * 1.4); b.wall(A[0], A[1], B[0], B[1], y, 4.8, t ? 'ice' : m, { t: 0.6, w: 1.5, course: 1.2 }); }
      for (const [dx, dz, s] of [[W / 2 + 1.5, L / 2 - 3.6, 2.4], [W / 2 + 3.8, L / 2 - 1.3, 2], [W / 2 + 3.8, L / 2 + 1.7, 2], [W / 2 + 1.5, L / 2 + 4.2, 2.4]]) { const [px, pz] = P(dx * sd, dz); b.slab(px, y - 0.1, pz, s, s, 0.7, 'plank', { yaw, hp: 60 }); }
      const [lx, lz] = P(-sd * (W / 2 - 0.4), 2); b.lamp(lx, y, lz); if (i % 2) { const [gx, gz] = P(r.r(-3, 3), 3); b.barrel(gx, y, gz); } if (i % 4 === 2) { const [gx, gz] = P(0, L - 2.4); pad(b, gx, y, gz, yaw, 0, 17); }
      [x, z] = P(0, L); b.m.checks.push({ x: P(0, L - 1.6)[0], y: y + T, z: P(0, L - 1.6)[1], yaw, r: W * 0.62 }); yaw = clamp(yaw + r.r(-0.16, 0.16), -0.8, 0.8); y -= 0.25;
    }
    const s = Math.sin(yaw), c = Math.cos(yaw); gate(b, x - s, y + 0.25, z - c, yaw, W); b.slab(x + s * 5, y + 0.2, z + c * 5, W + 6, 11, 1, 'snow', { yaw, hp: 1e9, lock: 1 }); b.m.killY = y - 10; b.m.water = y - 9; return b.done();
  },
  /** Floes that crack under your feet, with logs rolling across. */
  rapids(seed) {
    const b = new Builder(seed, { name: 'Broken River', theme: 'dawn', rebuild: 4 }), r = b.r; let y = 0, z = 0, lane = 0, yaw = 0; const isle = (first) => { b.slab(0, y, z + 3, 12, 6.4, 1, 'snow', { hp: 1e9, lock: 1 }); b.m.checks.push({ x: 0, y: y + T, z: z + 3, yaw, r: 5.5 }); b.lamp(-5.4, y, z + 5); if (!first) { b.pine(5.2, y, z + 1.4, 0.8); b.lamp(5.4, y, z + 5); } z += 6; };
    isle(1); for (const s of [-2.4, -0.8, 0.8, 2.4]) b.spawn(s, T, 1.6, 0);
    for (let k = 0; k < 5; k++) {
      const rows = 6 + (k > 2 ? 1 : 0); z += 0.9; for (let i = 0; i < rows; i++) { const next = clamp(lane + r.i(-1, 1), -1, 1), cz = z + 1.4 + i * 3.35; y -= 0.06; for (let l = -1; l <= 1; l++) if (l === next || l === lane && i || r() < 0.4) b.prop('hex', l * 3.5 + r.r(-0.2, 0.2), y - 0.6 + r.r(-0.06, 0.06), cz + r.r(-0.15, 0.15), [3.1, 0.6, 3.1], 'ice', { anchored: true, hp: 34, role: 'floe' }); lane = next; if (i % 3 === 1 && k) b.m.movers.push({ kind: 'slide', p: [0, y + 0.55, cz + 1.7], d: [6.5, 0, 0], rate: 0.11 + k * 0.012, phase: r(), hazard: 1, reach: 6, mat: 'wood', parts: [{ geo: 'cyl', s: [0.8, 3, 0.8], o: [0, 0, 0], q: qy(0, 0, Math.PI / 2) }] }); }
      z += rows * 3.35 + 0.6; isle();
    }
    gate(b, 0, y, z - 2, 0, 8); for (const s of [-1, 1]) for (let i = 0; i < z / 9; i++) { const X = s * r.r(14, 17), Z = i * 9 + r.r(0, 4); b.box(X, -9 - z * 0.01, Z, r.r(3, 6), r.r(9, 13), r.r(4, 8), 'rock', { anchored: true, lock: 1, noNav: 1, yaw: r.r(-0.4, 0.4) }); }
    b.m.killY = y - 5; b.m.water = y - 1.6; return b.done();
  },
};
