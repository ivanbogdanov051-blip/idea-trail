import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Q = () => new THREE.Quaternion();
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
export const dampA = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) { let s = (seed >>> 0) || 1; const f = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(f.r(a, b + 1)); f.pick = (a) => a[Math.floor(f() * a.length)]; f.sign = () => (f() < 0.5 ? -1 : 1); return f; }
export const r2 = (x) => Math.round(x * 100) / 100;
export const fwd = (yaw, pitch = 0) => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
/** The point and heading some metres down a track made of [x, y, z, metres so far]. */
export function along(path, d) { let i = 1; while (i < path.length - 1 && path[i][3] < d) i++; const a = path[i - 1], c = path[i], t = (d - a[3]) / ((c[3] - a[3]) || 1); return { x: a[0] + (c[0] - a[0]) * t, y: a[1] + (c[1] - a[1]) * t, z: a[2] + (c[2] - a[2]) * t, yaw: Math.atan2(c[0] - a[0], c[2] - a[2]) }; }
