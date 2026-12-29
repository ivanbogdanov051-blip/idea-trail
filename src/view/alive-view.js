// How the living world looks: flames on wood, prints in the snow, breath in the cold air, bodies hitting walls, wind and squalls.
import * as THREE from 'three';
import { V, clamp } from '../sim/util.js';
import { G } from '../sim/groups.js';
import { B } from '../sim/skeleton.js';
import { weather } from '../sim/alive.js';
const R = Math.random, v1 = V(), v2 = V(), UP = V(0, 1, 0), DOWN = { x: 0, y: -1, z: 0 }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** One shoe print, drawn soft so it looks pressed into the snow. */
function printTex() { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'); x.filter = 'blur(1.5px)'; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 19, 9, 14, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(16, 49, 7.5, 9, 0, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let TEX = null;
export const ALIVE_HOOKS = {
  $lit(b) { if (this.kit) { this.kit.pt.burst('fire', b.p, 14, 3, 1.1, UP, 0.5, Math.max(b.e.x, b.e.z) * 0.8); this.sfx('cast', b.p, 0.4, 0.8, 'fire'); } },
  $burnt(b, saved) { this.blocks.char(b, 0); if (saved && this.kit) for (let i = 0; i < 7; i++) this.kit.pt.vapour(b.p.x + (R() - 0.5) * b.e.x * 2, b.p.y + b.e.y, b.p.z + (R() - 0.5) * b.e.z * 2, R() - 0.5, 1.5 + R(), R() - 0.5); },
  $slam(p, o, v, d) { const K = this.kit, q = v1.set(...o).clone(), k = clamp(v / 18, 0.3, 1.3); K.pt.dust(q, 14 * k + 6, 5 * k, 1.1, 1.6); K.pt.burst('phys', q, 9, 5 * k, 0.9, v2.set(-(d && d[0]) || 0, 0.35, -(d && d[1]) || 0), 0.8); K.bang(q, 0.45 * k); this.sfx('land', q, Math.min(1, 0.5 + k * 0.5), 0.6); this.sfx('crack', q, 0.7 * k); },
  /** Set up once for every map. */
  aliveOpen() {
    this.wx = { off: V(), k: 0 }; this.fogD = this.scene.fog ? this.scene.fog.density : 0; const n = this.tier > 1 ? 220 : this.tier ? 140 : 70, g = new THREE.PlaneGeometry(0.2, 0.4).rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: 0x35517c, map: null, alphaMap: (TEX ||= printTex()), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.renderOrder = 2; for (let i = 0; i < n; i++) im.setMatrixAt(i, NONE); this.scene.add(im); this.prints = { im, n, i: 0, L: new Array(n) };
  },
  aliveClose() { if (this.prints) { this.prints.im.removeFromParent(); this.prints.im.geometry.dispose(); this.prints.im.material.dispose(); this.prints.im.dispose(); this.prints = null; } },
  /** A foot came down: leave a print if there is snow under it. */
  footprint(p, foot) {
    const P = this.prints; if (!P || p.st.invis && !p.me) return; const h = this.w.ray({ x: foot.x, y: p.pos.y + 0.6, z: foot.z }, DOWN, 1.1, G.qStatic); if (!h || h.n.y < 0.7) return; const b = h.o && h.o.block; if (!b || b.mat !== 'snow' && !(b.cap && b.geo === 'box') || b.mat === 'ice') return;
    const y = p.pos.y + 0.6 - h.d + 0.012 + (b.cap && b.mat !== 'snow' ? 0.13 : 0), i = P.i; P.i = (i + 1) % P.n; Q.setFromUnitVectors(UP, v2.set(h.n.x, h.n.y, h.n.z)).multiply(Q2.setFromAxisAngle(UP, p.yaw)); P.im.setMatrixAt(i, M.compose(v2.set(foot.x, y, foot.z), Q, S.setScalar(p.scale))); P.im.instanceMatrix.needsUpdate = true; P.L[i] = b;
    const o = (i + 1) % P.n; if (P.L[o]) { P.im.setMatrixAt(o, NONE); P.L[o] = null; }
  },
  aliveStep(dt) {
    const w = this.w, K = this.kit, cam = this.cam.position, X = weather(w.time, w.map.seed || 1, this.wx); X.off.x += X.x * 5.2 * dt; X.off.z += X.z * 5.2 * dt;
    // the side camera stands far back, so its fog is thinner
    const U = this.sky.snow.material.uniforms; U.off.value.copy(X.off); this.sky.squall(X.squall); if (this.scene.fog) this.scene.fog.density = w.flat ? this.fogD * (1 + X.squall * 1.2) * Math.min(1, 18 / this.dist) : this.fogD * (1 + X.squall * (w.map.big ? 0.6 : 2.4)); this.audio.wind && this.audio.wind(0.25 + X.k * 0.75);
    if (X.squall > 0.25 && R() < dt * 40 * X.squall) K.pt.burst('snow', v1.set(cam.x + (R() - 0.5) * 26 - X.x * 9, cam.y + (R() - 0.6) * 7, cam.z + (R() - 0.5) * 26 - X.z * 9), 1.4, 15, 0.45, v2.set(X.x, 0.02, X.z).normalize(), 0.08, 0.6);
    const f = Math.floor(X.k * 2.2) > Math.floor((this.wk || 0) * 2.2); this.wk = X.k; if (f) for (const d of w.debris) { if (d.home0) continue; const l = d.bd.linvel(), t = d.bd.translation(); if (Math.abs(l.y) < 0.6 && d.sz[0] * d.sz[1] * d.sz[2] < 0.12 && Math.hypot(t.x - cam.x, t.z - cam.z) < 40) d.bd.setLinvel({ x: l.x + X.x * 3 * R(), y: l.y + 1.1 * R(), z: l.z + X.z * 3 * R() }, true); } // a gust picks up the small pieces
    if (w.fires.size) { const n = Math.min(1, 9 / w.fires.size); let near = null, nd = 30; for (const [b, q] of w.fires) { const d = b.p.distanceTo(cam); if (d < nd) { nd = d; near = b; } if (d > 55) continue; this.blocks.char(b, Math.min(1, q.t / 4)); const a = Math.min(1, q.t * 1.5), side = R() < 0.5, x = side ? Math.sign(R() - 0.5) * b.e.x : (R() - 0.5) * 2 * b.e.x, z = side ? (R() - 0.5) * 2 * b.e.z : Math.sign(R() - 0.5) * b.e.z;
      if (R() < dt * 42 * n * a) K.pt.burst('fire', v1.set(b.p.x + x, b.p.y + (R() * 2 - 0.9) * b.e.y, b.p.z + z), 1.5, 1.9, 1.15, UP, 0.25, 0.12); if (R() < dt * 10 * n) K.pt.soot(b.p.x + x * 0.6, b.p.y + b.e.y + 0.3, b.p.z + z * 0.6, X.x * 1.6, 1.5 + R(), X.z * 1.6); }
      if (near && (this.fl = (this.fl || 0) - dt) <= 0) { this.fl = 0.22; K.flash(v1.copy(near.p).setY(near.p.y + near.e.y + 0.4), 0xff8a30, 16 + R() * 8, 0.42, 9); } }
    if ((this.pr = (this.pr || 0) + dt) > 0.4 && this.prints) { this.pr = 0; const P = this.prints; let ch = 0; for (let i = 0; i < P.n; i++) if (P.L[i] && !P.L[i].alive) { P.L[i] = null; P.im.setMatrixAt(i, NONE); ch = 1; } if (ch) P.im.instanceMatrix.needsUpdate = true; }
    if (!w.map.warm) for (const c of this.chars) { const p = c.p; if (p.hp <= 0 || p.out || p.st.invis || c.away || p.fpv || p.mount && p.mount.morph) continue; const v = Math.hypot(p.vel.x, p.vel.z); c.br = (c.br ?? R() * 2) - dt * (v > 5 ? 2 : p.hp < p.max * 0.35 ? 1.7 : 1); if (c.br > 0) continue; if (c.br < -0.22) { c.br = 2.1 + R() * 0.5; continue; } if (R() > dt * 20 || p.pos.distanceToSquared(cam) > 260) continue; const h = p.skel.bones[B.head]; h.getWorldPosition(v1); const s = Math.sin(p.yaw), k = Math.cos(p.yaw), q = p.scale; K.pt.vapour(v1.x + s * 0.2 * q, v1.y + 0.08 * q, v1.z + k * 0.2 * q, p.vel.x * 0.5 + s * 0.8 + X.x, 0.25, p.vel.z * 0.5 + k * 0.8 + X.z); }
  },
};
