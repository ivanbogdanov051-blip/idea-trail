// Turns the part lists of vehicles and creatures into moving models. Every part follows one joint, and all parts of one
// finish are merged into a single skinned mesh, so a whole animal costs three or four draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VEHICLES } from './rig-vehicles.js';
import { CREATURES } from './rig-creatures.js';
import { painted, MATS, STATIC } from './models.js';
import { clamp, damp } from '../sim/util.js';
const DEFS = { ...VEHICLES, ...CREATURES }, cache = new Map();
/** Kinds that look different depending on the word used, so each word gets its own model. */
export const RIGGED = new Set(Object.keys(DEFS));
const skin = MATS.map((m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; return c; });
const keyOf = (a, x) => [a.arch, a.el, a.color, a.cat, a.horns, a.pc, a.pc2, a.word, x.ride, x.clone].join();
function build(a, x) {
  const k = keyOf(a, x); let d = cache.get(k); if (d) return d; const el = a.el || 'phys', o = { word: a.word, cat: a.cat, horns: a.horns, el, color: a.color, pc: a.pc, ...x }, def = DEFS[a.arch][0](o), names = ['root', ...Object.keys(def.J)], id = new Map(names.map((n, i) => [n, i]));
  const sets = painted(a.arch, def.P.map((q) => [q[1], q[2], q[3], q[4], q[5], q[6], 0, q[7], id.get(q[0]) ?? 0]), { el, color: a.pc === undefined && !x.clone ? def.tint ?? a.color ?? def.col : a.color ?? def.col, pc: a.pc, pc2: a.pc2 });
  const geo = sets.map((L) => { if (!L.length) return null; for (const g of L) { const n = g.attributes.position.count, I = new Uint8Array(n * 4), W = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = g.userData.j; W[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); } const g = mergeGeometries(L); g.computeBoundingSphere(); return g; });
  const R = Math.max(...geo.filter(Boolean).map((g) => g.boundingSphere.center.length() + g.boundingSphere.radius)); d = { def, names, geo, ball: new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), R * 1.35), seat: def.seat, seatZ: def.seatZ || 0, big: def.big || 1 };
  if (cache.size > 60) { const [k0, d0] = cache.entries().next().value; cache.delete(k0); d0.geo.forEach((g) => g && g.dispose()); } cache.set(k, d); return d;
}
/** How big the plain copy of a kind is next to the moving one. */
export const sizeOf = (arch) => (DEFS[arch] ? DEFS[arch][1] : 1);
/** A moving model, or null when this kind has none. */
export function rig(a, x = {}) { return RIGGED.has(a.arch) ? new Rig(build(a, x)) : null; }
class Rig {
  constructor(d) {
    this.d = d; this.isRig = 1; this.g = new THREE.Group(); const B = (this.B = {}), root = new THREE.Bone(); B.root = root; const at = { root: [0, 0, 0] };
    const J = d.def.J, put = (n) => { if (B[n]) return; const [p, x, y, z] = J[n]; put(p); const b = new THREE.Bone(), q = at[p]; at[n] = [x, y, z]; b.position.set(x - q[0], y - q[1], z - q[2]); b.y0 = b.position.y; b.z0 = b.position.z; B[p].add(b); B[n] = b; }; Object.keys(J).forEach(put);
    this.g.add(root); root.updateMatrixWorld(true); this.sk = new THREE.Skeleton(d.names.map((n) => B[n])); d.geo.forEach((x, i) => { if (!x) return; const m = new THREE.SkinnedMesh(x, skin[i]); m.boundingSphere = d.ball; m.castShadow = i !== 2; m.receiveShadow = i !== 2; m.bind(this.sk, new THREE.Matrix4()); this.g.add(m); });
    this.s = { t: Math.random() * 9, roll: 0, gait: 0, sp: 0, go: 0, steer: 0, lean: 0, pitch: 0, bump: 0, acc: 0, at: 1, look: 0, air: 0, fly: 0 }; this.yaw = null; this.def = d.def;
  }
  /** v: speed over ground, yaw, vy, air, fly, at (0..1 through an attack, 1 when not attacking), look (turret angle), size. */
  update(dt, v) {
    const s = this.s, k = 1 / (v.size || 1); s.t += dt; const sp = v.v || 0; s.acc = damp(s.acc, clamp((sp - s.sp) / Math.max(dt, 0.004), -40, 40) * 0.05, 8, dt); s.sp = sp; s.roll += sp * k * dt * (v.back ? -1 : 1); s.gait += sp * k * dt * 1.15; s.go = damp(s.go, clamp(sp / 7, 0, 1), 9, dt); if (this.yaw === null) this.yaw = v.yaw;
    const dy = ((v.yaw - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, w = dy / Math.max(dt, 0.004); this.yaw = v.yaw; s.steer = damp(s.steer, clamp(w * 0.28, -1, 1), 10, dt); s.lean = damp(s.lean, clamp(-w * 0.05 * s.go, -0.24, 0.24), 7, dt); s.pitch = damp(s.pitch, clamp(-(v.vy || 0) * 0.045, -0.6, 0.6) * (v.air || v.fly ? 1 : 0.25) - s.acc * 0.03, 8, dt); s.bump = s.go * (Math.sin(s.t * 13) * 0.5 + Math.sin(s.t * 21.7) * 0.5); s.at = v.at ?? 1; s.air = v.air ? 1 : 0; s.fly = v.fly ? 1 : 0; s.look = damp(s.look, clamp(v.look || 0, -2.6, 2.6), 7, dt); this.def.anim(this.B, s);
  }
  free() { this.g.removeFromParent(); this.sk.dispose(); }
}
/** Lets the graphics card prepare the skinned versions of the materials before the match starts. */
export function warm(scene) { const L = [rig({ arch: 'car', el: 'fire', word: 'police_car' }, {}), rig({ arch: 'human', el: 'fire', word: 'knight', color: 0x3b4252 })]; for (const r of L) { r.g.position.set(0, -60, 0); scene.add(r.g); } return () => L.forEach((r) => r.free()); }
// the plain copies used for things that rain down, orbit or stick out of walls look the same as the moving ones
for (const [n, [make, k]] of Object.entries(DEFS)) STATIC[n] = (o) => { const d = make({ el: 'phys', ...o }); return { col: d.col, tint: d.tint, parts: d.P.map((q) => [q[1], q[2], q[3], q[4], q[5], q[6], k, q[7], 0]) }; };
