// How the pack's own acts look: "wreck" (tools that smash the map) and "rite" (spells that fly in patterns).
import * as THREE from 'three';
import { Strip, Decal, elc } from './fx.js';
import { model, GROUNDED } from './models.js';
import { clamp, smooth } from '../sim/util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), v1 = V(), v2 = V(), UP = V(0, 1, 0), DN = V(0, -1, 0), FW = V(0, 0, 1), q1 = new THREE.Quaternion(), R = Math.random;
const POINTY = new Set(['arrow', 'missile', 'firework', 'bullet', 'spear', 'trident', 'pencil', 'sausage', 'staff', 'wand', 'feather', 'fish', 'hook', 'sword', 'katana', 'dagger', 'saber', 'greatsword', 'scythe', 'bone', 'candycane', 'spike', 'broom', 'log', 'umbrella', 'bottle']), DISC = new Set(['shuriken', 'boomerang', 'gear', 'tire', 'pizza', 'donut', 'coin', 'card', 'saw', 'fan', 'clock', 'crescent', 'net']), HANDLED = new Set(['hammer', 'axe', 'greataxe', 'mace', 'flail', 'club', 'pickaxe', 'shovel', 'wrench', 'pan', 'fork', 'guitar', 'gauntlet', 'claws', 'shield', 'sign']);
const LUMP = { ice: 'crystal', snow: 'snowball', earth: 'rock', crystal: 'crystal', metal: 'cannonball', lava: 'rock', fire: 'meteor', phys: 'rock', candy: 'candy', nature: 'log' };
const make = (a, name) => model(name === 'saw' ? 'gear' : name, { el: a.el, pc: a.pc, pc2: a.pc2, color: a.color });
const LONG = new Set(['spear', 'staff', 'trident', 'greatsword', 'scythe', 'log', 'sword', 'katana']);
/** Turns a model so that it flies the right way round. */
function aim(m, ar, d, rot) {
  if (GROUNDED.has(ar)) { m.quaternion.setFromUnitVectors(FW, v2.copy(d).setY(d.y * 0.6).normalize()); m.position.y -= 0.45 * m.scale.x; } else if (POINTY.has(ar)) { m.quaternion.setFromUnitVectors(UP, d); m.quaternion.multiply(q1.setFromAxisAngle(UP, rot * 0.5)); if (LONG.has(ar)) m.position.addScaledVector(d, -0.5 * m.scale.x); } else if (ar === 'icicle') m.quaternion.setFromUnitVectors(DN, d); else if (DISC.has(ar)) { m.quaternion.setFromAxisAngle(UP, Math.atan2(d.x, d.z)); m.quaternion.multiply(q1.setFromAxisAngle(FW, rot * 1.4)); } else { v2.set(d.z, 0.3, -d.x).normalize(); m.quaternion.setFromAxisAngle(v2, rot); }
}
const big = (e) => e.r / 1.7; // 1 is a normal sized hit
export const PACK_KINDS = {
  wreck: {
    make(e, s) { e.v = { free: [] }; for (const it of e.items) it.st = 0; },
    step(e, s, dt) {
      const a = e.a, D = e.D, K = s.kit, el = a.el, T = D.tool, f = e.f;
      for (const it of e.items) {
        if (it.y === null || it.st === 3) continue; const k = (e.t - (it.t - e.lead)) / e.lead, after = e.t - it.t, P = v1.set(it.x, it.y, it.z), z = big(e);
        if (!it.st) {
          it.st = 1; const thing = a.arch && a.arch !== 'orb'; it.ar = thing ? a.arch : T === 'saw' ? 'saw' : T === 'bore' ? 'spike' : LUMP[el] || null; const wants = thing || ['drop', 'swing', 'ram', 'bore', 'crush', 'saw'].includes(T); it.m = [];
          if (wants && it.ar) for (let i = 0; i < (T === 'crush' ? 2 : 1); i++) { const m = make(a, it.ar); m.scale.setScalar(0.01); s.scene.add(m); it.m.push(m); } it.sz = (GROUNDED.has(it.ar) ? 1.15 : HANDLED.has(it.ar) || LONG.has(it.ar) ? 1.5 : 1.7) * z;
          if (['drop', 'beam', 'bore', 'crush'].includes(T) && !it.h) { const d = new Decal(K, 2, el, P, e.r * 0.8); K.add(e.lead + 0.1, (q) => (d.u.k.value = q), () => d.free()); }
          if (T === 'beam' || !it.m.length && ['drop', 'swing', 'ram', 'crush'].includes(T)) it.tr = new Strip(K, T === 'beam' ? 0 : 3, el === 'phys' ? 'wind' : el, 12); else if (it.m.length && e.items.length < 10 && ['drop', 'ram', 'swing'].includes(T)) it.tr = new Strip(K, 3, el === 'phys' ? 'wind' : el, 8);
        }
        const gone = after > (T === 'beam' ? 0.32 : 0.5); if (gone) { it.m.forEach((m) => m.removeFromParent()); it.tr && it.tr.free(); it.tr = null; it.st = 3; continue; }
        const q = clamp(k, 0, 1), out = after > 0 ? 1 - smooth(clamp((after - 0.18) / 0.32, 0, 1)) : 1, g = GROUNDED.has(it.ar), C = v2.set(it.x, it.y + (g ? 0.05 : 0.55 * z), it.z), m = it.m[0], sc = Math.max(0.01, it.sz * out * Math.min(1, q * 5 + 0.2)); let L = null;
        if (T === 'drop') { C.y += (1 - q * q) * 15; if (m) { m.position.copy(C); if (POINTY.has(it.ar)) m.quaternion.setFromAxisAngle(FW, Math.PI + Math.sin(it.rot) * 0.2); else if (it.ar === 'icicle') m.rotation.set(0, it.rot, 0); else m.rotation.set(g || after > 0 ? 0 : (1 - q) * 5, it.rot + (g ? 0 : (1 - q) * 4), g ? 0 : (1 - q) * 3); if (after > 0) m.rotation.z += Math.sin(it.rot) * 0.3; } L = [C.clone().setY(C.y + 5 * out), C]; } else if (T === 'rise') { const u = after > 0 ? smooth(Math.min(1, after / 0.1)) * out : 0; C.y += (u - 1) * 2.4 * z + u * 0.6; if (m) { m.position.copy(C); m.rotation.set(0, it.rot, Math.sin(it.rot) * 0.2); } } else if (T === 'swing') { const u = -1.9 * (1 - q * q) + Math.min(1.3, after > 0 ? after * 4 : 0), l = 3.4 * z; C.x += f.x * Math.sin(u) * l; C.z += f.z * Math.sin(u) * l; C.y += (1 - Math.cos(u)) * l; if (m) { m.position.copy(C); m.quaternion.setFromAxisAngle(V(f.z, 0, -f.x), HANDLED.has(it.ar) || POINTY.has(it.ar) || LONG.has(it.ar) ? u + 1.7 : u); m.quaternion.multiply(q1.setFromAxisAngle(UP, Math.atan2(f.x, f.z))); if (HANDLED.has(it.ar) || LONG.has(it.ar)) m.position.addScaledVector(f, -0.9 * z); } L = [C.clone().addScaledVector(f, -2 * out), C]; } else if (T === 'ram') { const u = (q - 1) * 7 + Math.min(1, Math.max(0, after) * 5); C.addScaledVector(f, u); if (m) { m.position.copy(C); m.scale.setScalar(sc); aim(m, it.ar, f, e.t * 9 + it.rot); } L = [C.clone().addScaledVector(f, -3 * out), C]; } else if (T === 'bore') { C.y += (1 - q) * 5 - Math.min(0.9, Math.max(0, after) * 2.4) * z; if (m) { m.position.copy(C); m.rotation.set(it.ar === 'icicle' ? 0 : Math.PI, 0, 0); m.quaternion.multiply(q1.setFromAxisAngle(UP, e.t * 26)); } if (after > 0 && R() < dt * 50) K.pt.burst(el === 'phys' ? 'earth' : el, P, 3, 7, 1, UP, 0.6, 0.3); } else if (T === 'crush') { const w = (1 - q * q) * 4.2 + 0.55 * z; it.m.forEach((x, i) => { const j = i ? -1 : 1; x.position.set(C.x + f.z * w * j, C.y, C.z - f.x * w * j); x.rotation.set(0, Math.atan2(f.x, f.z) + j * 1.57, 0); x.scale.setScalar(sc); }); } else if (T === 'saw') { const w = (q - 0.5) * 5 * (it.i % 2 ? 1 : -1) + (after > 0 ? after * 8 * (it.i % 2 ? 1 : -1) : 0); C.x += f.z * w; C.z -= f.x * w; if (m) { m.position.copy(C); m.rotation.set(0, Math.atan2(f.z, -f.x) + 1.57, 0); m.quaternion.multiply(q1.setFromAxisAngle(FW, e.t * 30)); } if (R() < dt * 60) K.pt.burst(el === 'phys' ? 'metal' : el, C, 2, 6, 0.8, UP, 0.6, 0.2); } else if (m) { const u = after > 0 ? Math.min(1, after / 0.08) : 0.02; m.position.copy(C).setY(C.y + (after > 0 ? Math.sin(Math.min(1, after / 0.5) * 3.14) * 1.8 : 0)); m.rotation.set(after * 5, it.rot, 0); m.scale.setScalar(sc * u); }
        if (m && T !== 'crush' && T !== 'ram' && (T !== 'blast' && T !== 'quake' && T !== 'beam')) m.scale.setScalar(sc);
        if (it.tr) { if (T === 'beam') { it.tr.span(V(it.x, it.y + 24, it.z), V(it.x, it.y, it.z), e.r * 1.5 * (after < 0 ? 0.12 : 1 - smooth(clamp(after / 0.32, 0, 1))), after < 0 ? 0.5 : 1.3); } else if (L) it.tr.line(L, (t) => (0.15 + t * 0.85) * e.r * 0.8, 0.75 * out); }
        if (q < 1 && el !== 'phys' && R() < dt * 26) K.pt.burst(el, C, 1.5, 1.4, 1, null, 1, 0.3);
      }
    },
    end(e) { for (const it of e.items) { it.m && it.m.forEach((m) => m.removeFromParent()); it.tr && it.tr.free(); it.tr = null; } },
  },
  rite: {
    make(e, s) { const a = e.a; e.v = { ar: a.arch && a.arch !== 'orb' ? a.arch : LUMP[a.el] && !['fire', 'lava', 'phys', 'nature', 'candy'].includes(a.el) ? LUMP[a.el] : 'orb', em: 0 }; s.sfx('cast', e.p.pos, 0.8, 1, a.el, 'throw'); s.kit.pt.burst(a.el, v1.copy(e.p.pos).setY(e.p.pos.y + 1.1), 10, 4, 1, null, 1, 0.3); e.v.L = s.kit.flash(e.p.pos, elc(a.el)[0], a.el === 'phys' ? 6 : 20, 9, 11); },
    step(e, s, dt) {
      const v = e.v, a = e.a, K = s.kit, many = e.items.length > 8, el = a.el; let lit = 0; v.em += dt * 90; const em = Math.floor(v.em); v.em -= em; const live = e.items.filter((q) => q.p && !q.dead);
      for (const q of e.items) {
        if (q.dead || !q.p) { if (q.m) { q.m.removeFromParent(); q.m = null; if (q.tr) { const t = q.tr; q.tr = null; K.add(0.18, (k) => t.u && (t.u.a.value = 1 - k), () => t.free()); } } continue; }
        if (!q.m) { q.m = make(a, v.ar); s.scene.add(q.m); q.pts = [q.p.clone(), q.p.clone()]; if (!many || q.i % 2 === 0) q.tr = new Strip(K, 3, el, 12); s.sfx('cast', q.p, 0.25, 1.2 + q.i * 0.03, el, 'throw'); }
        const m = q.m, z = (v.ar === 'orb' ? 0.85 : GROUNDED.has(v.ar) ? 0.85 : 0.95) * e.S ** 0.7 * Math.min(1, q.age * 9 + 0.1) * (many ? 0.9 : 1.1); m.scale.setScalar(z); m.position.copy(q.p); aim(m, v.ar, q.v.lengthSq() > 0.5 ? q.v : e.f || FW, q.rot);
        if (q.tr) { q.tk = (q.tk || 0) - dt; if (q.tk <= 0) { q.tk = 0.024; q.pts.push(q.p.clone()); if (q.pts.length > 10) q.pts.shift(); } q.pts[q.pts.length - 1].copy(q.p); q.tr.line(q.pts, (t) => 0.42 * e.S ** 0.7 * (0.1 + t), 0.9); }
        if (!lit) { lit = 1; v.L.l.position.copy(q.p); v.L.t = 0; }
      }
      for (let i = 0; i < em && live.length; i++) K.pt.burst(el, live[(R() * live.length) | 0].p, 1.2, 0.9, 0.75, null, 1, 0.14, 0.8);
    },
    end(e) { for (const q of e.items) { q.m && q.m.removeFromParent(); q.tr && q.tr.free(); q.m = q.tr = null; } if (e.v.L) e.v.L.d = 0.2; },
  },
};
const FLAT = { fire: 1, lava: 1, lightning: 1, plasma: 1, light: 1, gravity: 1, arcane: 1 };
/** One blow of a wrecking tool lands. */
export function wreckHit(s, P, a, D, r, e) {
  const K = s.kit, el = a.el, n = e.items.length, now = s.t, g = P.clone().setY(P.y - 0.45); if (el !== 'phys') K.pt.burst(el, P, n > 9 ? 9 : 16, 6, 1.2, UP, 0.8, 0.3); K.pt.dust(g, n > 9 ? 6 : 10, 4.5 + r, 1.5); K.bang(P, n > 9 ? 0.2 : 0.34);
  if (D.tool === 'blast') { K.shell(P, el === 'phys' ? 'fire' : el, r * 1.15, 0.35); K.pt.burst('fire', P, 6, 6, 1.1); K.flash(P, elc(el === 'phys' ? 'fire' : el)[0], 40, 0.3); } else if (D.tool === 'beam') { K.flash(P, elc(el)[0], 45, 0.35); if (el === 'lightning') K.bolt(V(P.x, P.y + 22, P.z), P.clone(), el, 1.1, 0.3, 1.6); } else if (FLAT[el]) K.flash(P, elc(el)[0], 24, 0.25);
  if (D.tool === 'rise' && !(a.arch && a.arch !== 'orb')) { if (K.solid(el)) for (let i = 0; i < 6; i++) K.spike(V(g.x + (R() - 0.5) * r, g.y, g.z + (R() - 0.5) * r), el, 2.1 * r / 1.7, 0.45, 0.8, R() * 0.05); else { const x = new Strip(K, 1, el === 'phys' ? 'wind' : el, 10), b = g.clone(), t = V(); K.add(0.5, (k) => x.span(b, t.copy(b).setY(b.y + 4.4 * smooth(Math.min(1, k * 4))), r * 1.1 * (1 - k * k), 1.1 * (1 - k)), () => x.free()); K.pt.burst(el, g, 14, 11, 1.4, UP, 0.35, 0.3); } }
  if (D.tool === 'quake') for (let i = 0; i < 4; i++) K.spike(V(g.x + (R() - 0.5) * r * 1.6, g.y, g.z + (R() - 0.5) * r * 1.6), K.solid(el) ? el : 'earth', 0.9, 0.9, 0.7, R() * 0.06);
  if (!e.rg || now - e.rg > 0.09) { e.rg = now; K.ring(g, el, r * 1.35, 0.4); K.scorch(g, el, r * 0.75, 3); s.sfx(D.tool === 'blast' ? 'boom' : D.tool === 'beam' ? 'zap' : 'impact', P, 0.8, 0.95 / Math.sqrt(r / 1.7), el); s.sfx('heavy', P, 0.35, 0.8); }
}
