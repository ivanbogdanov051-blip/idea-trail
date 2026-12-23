import * as THREE from 'three';
import { BONES, B } from './skeleton.js';
import { G } from './groups.js';
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), m = new THREE.Matrix4(), mi = new THREE.Matrix4();
export class Ragdoll {
  constructor(w, p, impulse) {
    this.w = w; this.p = p; this.t = 0; this.bodies = []; this.joints = [];
    const R = w.R, sk = p.skel, k = p.scale || 1;
    sk.root.position.copy(p.pos); if (!p.view) sk.root.rotation.set(0, p.yaw, 0); sk.root.updateMatrixWorld(true);
    BONES.forEach(([, parent, off, col, mass], i) => {
      if (!col) return;
      sk.bones[i].matrixWorld.decompose(v, qa, s);
      const bd = w.phys.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(v.x, v.y, v.z).setRotation(qa).setLinearDamping(0.22).setAngularDamping(1.6).setCcdEnabled(i < 3));
      const d = col[1].map((x) => x * k), c = col[2].map((x) => x * k);
      const cd = (col[0] === 'box' ? R.ColliderDesc.cuboid(...d) : col[0] === 'ball' ? R.ColliderDesc.ball(d[0]) : R.ColliderDesc.capsule(d[0], d[1])).setTranslation(...c).setMass(mass).setFriction(0.85).setRestitution(0.08).setCollisionGroups(G.ragdoll);
      const cl = w.phys.createCollider(cd, bd); w.owner.set(cl.handle, { ragdoll: p });
      const j = 0.75 + Math.random() * 0.5, up = i === B.head || i === B.chest ? 1.18 : 1;
      bd.setLinvel({ x: p.vel.x + impulse.x * j * up, y: p.vel.y + impulse.y * j, z: p.vel.z + impulse.z * j * up }, true);
      bd.setAngvel({ x: (Math.random() - 0.5) * 7 + impulse.z * 0.35, y: (Math.random() - 0.5) * 7, z: (Math.random() - 0.5) * 7 - impulse.x * 0.35 }, true);
      this.bodies[i] = bd; this.handles = this.handles || []; this.handles.push(cl.handle);
      if (parent >= 0) {
        const a = { x: off[0] * k, y: off[1] * k, z: off[2] * k }, o = { x: 0, y: 0, z: 0 };
        const hinge = /fore|shin/.test(BONES[i][0]);
        const jd = hinge ? R.JointData.revolute(a, o, { x: 1, y: 0, z: 0 }) : R.JointData.spherical(a, o);
        if (hinge) { jd.limitsEnabled = true; jd.limits = BONES[i][0].startsWith('fore') ? [-2.3, 0.05] : [-0.05, 2.3]; }
        const jt = w.phys.createImpulseJoint(jd, this.bodies[parent], bd, true); jt.setContactsEnabled(false); this.joints.push(jt);
      }
    });
  }
  pelvis() { return this.bodies[0].translation(); }
  step(dt) {
    this.t += dt;
    // muscles: keep the spine, neck, hips and shoulders within human range and add a little tone
    BONES.forEach(([name, parent, , col, mass, lim], i) => {
      if (!col || parent < 0 || !lim) return;
      const A = this.bodies[parent], C = this.bodies[i], a = A.rotation(), c = C.rotation();
      qa.set(a.x, a.y, a.z, a.w).invert(); qb.set(c.x, c.y, c.z, c.w).premultiply(qa); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w);
      const ang = 2 * Math.acos(Math.min(1, qb.w)), sn = Math.sqrt(1 - qb.w * qb.w); if (sn < 0.02) return;
      const over = Math.max(0, ang - lim), k = Math.min(1.6, over * 1.6 + 0.035 * ang) * mass * 0.03;
      v.set(qb.x / sn, qb.y / sn, qb.z / sn).applyQuaternion(qa.invert()).multiplyScalar(-k);
      C.applyTorqueImpulse(v, true); A.applyTorqueImpulse(v.negate(), true);
    });
    for (const b of this.bodies) if (b) { const l = b.linvel(), q = l.x * l.x + l.y * l.y + l.z * l.z; if (q > 1600) { const f = 40 / Math.sqrt(q); b.setLinvel({ x: l.x * f, y: l.y * f, z: l.z * f }, true); } }
  }
  push(imp) { for (const b of this.bodies) if (b) { const l = b.linvel(); b.setLinvel({ x: l.x + imp.x, y: l.y + imp.y, z: l.z + imp.z }, true); } }
  /** Pull a remote player's ragdoll toward where its owner says it is. */
  steer(pos, dt) { const c = this.pelvis(), k = Math.min(1, dt * 6), dx = pos.x - c.x, dy = pos.y + 0.3 - c.y, dz = pos.z - c.z; if (dx * dx + dy * dy + dz * dz > 25) { for (const b of this.bodies) if (b) { const t = b.translation(); b.setTranslation({ x: t.x + dx, y: t.y + dy, z: t.z + dz }, true); } return; } for (const b of this.bodies) if (b) { const l = b.linvel(); b.setLinvel({ x: l.x + dx * k * 8, y: l.y + dy * k * 6, z: l.z + dz * k * 8 }, true); } }
  /** Copy body transforms to the bones so the skin follows the physics. */
  pose() {
    const sk = this.p.skel, k = this.p.scale || 1;
    BONES.forEach(([, parent, , col], i) => {
      const bone = sk.bones[i]; if (!col) { return; }
      const t = this.bodies[i].translation(), q = this.bodies[i].rotation();
      const par = parent < 0 ? sk.root : sk.bones[parent];
      m.compose(v.set(t.x, t.y, t.z), qa.set(q.x, q.y, q.z, q.w), s.set(k, k, k)); mi.copy(par.matrixWorld).invert(); m.premultiply(mi); m.decompose(v, qb, s);
      if (parent < 0) bone.position.copy(v); bone.quaternion.copy(qb); bone.updateMatrix(); bone.matrixWorld.multiplyMatrices(par.matrixWorld, bone.matrix);
    });
  }
  speed() { const l = this.bodies[0].linvel(); return Math.hypot(l.x, l.y, l.z); }
  free() { for (const h of this.handles) this.w.owner.delete(h); for (const b of this.bodies) if (b) this.w.phys.removeRigidBody(b); this.bodies = []; }
}
