// How power-ups look: a model turning in a glass ball over a glowing ring, with a light above it that shows from far away.
import * as THREE from 'three';
import { Strip, Decal, Shell } from './fx.js';
import { model } from './models.js';
import { POWERS } from '../sim/powers.js';
import { damp } from '../sim/util.js';
const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
export const POWER_HOOKS = {
  $pup(u) {
    const P = POWERS[u.k], g = new THREE.Group(), m = model(P.arch, { el: P.el, color: P.col }), bx = new THREE.Box3().setFromObject(m), s = bx.getSize(a), k = 0.85 / Math.max(s.x, s.y, s.z, 0.1); m.scale.setScalar(k); m.position.copy(bx.getCenter(b)).multiplyScalar(-k); g.add(m); this.scene.add(g); const c = new THREE.Vector3(u.x, u.y, u.z);
    u.v = { g, c, sh: new Shell(this.kit, P.el, c, 0.75, 0, P.col), d: new Decal(this.kit, 5, P.el, c.clone().setY(u.y + 0.04), 1.1, 0, P.col), s: new Strip(this.kit, 0, P.el, 6, P.col), k: 0 }; this.kit.pt.burst(P.el, c, 14, 4, 1.1, UP, 0.6, 0.4); this.sfx('spawn', c, 0.35, 1.5);
  },
  $pupGone(u) { const v = u.v; if (!v) return; u.v = null; v.g.removeFromParent(); v.sh.free(); v.d.free(); v.s.free(); },
  $power(p, u, P, extra) {
    const q = new THREE.Vector3(u.x, u.y + 1, u.z); this.kit.shell(q, P.el, 1.8, 0.35); this.kit.ring(p.pos, P.el, 2.6, 0.45); this.kit.pt.burst(P.el, q, 26, 7, 1.3, UP, 0.7, 0.4); this.kit.pt.burst('party', q, 12, 6, 1); this.kit.flash(q, P.col, 40, 0.3); this.sfx('power', q, p.me ? 1 : 0.5, 1.4); this.sfx('pick', q, p.me ? 0.8 : 0.3, 0.8);
    if (p.me) { this.kick = Math.max(this.kick || 0, 0.5); if (this.onPower) this.onPower(P, extra); }
  },
  $armed(p) { if (p.me && this.onArmed) this.onArmed(); },
  powersStep(dt) {
    for (const u of this.w.pups) { if (!u.v) this.$pup(u); const v = u.v, P = POWERS[u.k], end = u.t > 40 ? 0.55 + 0.45 * Math.sin(this.t * 14) : 1; v.k = damp(v.k, 1, 6, dt); const y = u.y + 0.95 + Math.sin(this.t * 2.6 + u.id) * 0.12; v.g.position.set(u.x, y, u.z); v.g.rotation.y = this.t * 1.8 + u.id; v.g.scale.setScalar(v.k * end); if (this.w.map.big) { const on = this.cam.position.distanceTo(v.c) < 65; v.g.visible = v.sh.mesh.visible = v.s.mesh.visible = v.d.mesh.visible = on; if (!on) continue; } v.sh.mesh.position.set(u.x, y, u.z); v.sh.mesh.scale.setScalar(0.78 * v.k); v.sh.u.a.value = 0.26 * end; v.d.u.a.value = 0.75 * end; const far = this.cam.position.distanceTo(v.c); v.s.span(a.set(u.x, u.y, u.z), b.set(u.x, u.y + 7, u.z), 0.5, Math.min(0.42, Math.max(0, far - 4) * 0.03) * end); if (Math.random() < dt * 4 && far < 30) this.kit.pt.burst(P.el, a.set(u.x, y, u.z), 1, 1.6, 0.8, UP, 0.6, 0.5); }
  },
};
