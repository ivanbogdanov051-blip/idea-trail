import { color } from '../colors.js';
import { V, Q, clamp, damp, dampA, wrap, fwd, rng } from './util.js';
import { G } from './groups.js';
import { Skeleton } from './skeleton.js';
import { Ragdoll } from './ragdoll.js';
import { castStart, castEnd, endInstance, keepMoves, MOVE } from './abilities.js';
import { flight, flierOf, pitchLift } from './flight.js';
import { ST_TIME } from './world.js';
import { JUMP_V, RUN } from './nav.js';
import { climbRope } from './fields.js';
import { stepLoan } from './powers.js';
import { crash } from './alive.js';
import { MOVES, POSES, TRACKS, stepPath } from './pack-acts.js';
import { plank, treads, tricks } from './flat.js';
import { TRIPS, stepTrip, endTrip, perkSpeed, perkStep, perkJump, keepPerks, lasting, remember } from './travel.js';

const NONE = {};
const a = V(), b = V(), c = V(), DOWN = { x: 0, y: -1, z: 0 }, ID = { x: 0, y: 0, z: 0, w: 1 };
export class Player {
  constructor(w, s, i) {
    Object.assign(this, { w, id: i, name: s.name, look: color(s.look ?? i), sty: s.sty || '', team: s.team || 0, bot: !!s.bot, controlled: !!s.controlled, me: !!s.me, specs: s.specs || [], skill: s.skill ?? 0.6 });
    this.pos = V(); this.vel = V(); this.yaw = 0; this.aimYaw = 0; this.aimPitch = 0; this.max = 100; this.hp = 100; this.scale = 1; this.kos = 0; this.score = 0; this.out = false;
    this.in = { x: 0, z: 0, jump: false, punch: false, block: false, ab: [] }; this.guard = 100; this.blk = null; this.gRest = 0; this.offT = -9; this.prevAb = []; this.st = {}; this.cd = this.specs.map(() => 0); this.passT = this.specs.map((_, k) => 1 + k * 0.4); this.on = this.specs.map(() => false);
    this.anim = { n: 'idle', t: 0, d: 1 }; this.flinch = V(); this.rand = rng(i * 7919 + w.seed); this.inst = []; this.buf = [];
    this.skel = new Skeleton(); this.ground = false; this.coy = 0; this.jb = 0; this.combo = 0; this.pcd = 0; this.air = 0; this.safe = 0;
    const R = w.R, bd = (this.controlled ? R.RigidBodyDesc.dynamic().lockRotations() : R.RigidBodyDesc.kinematicPositionBased()).setCanSleep(false).setCcdEnabled(true);
    this.body = w.phys.createRigidBody(bd);
    this.col = w.phys.createCollider(R.ColliderDesc.capsule(0.35, 0.33).setMass(75).setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(0).setCollisionGroups(G.player), this.body);
    w.owner.set(this.col.handle, { player: this }); this.ball = new R.Ball(0.24); if (w.flat) { this.col.setActiveHooks(R.ActiveHooks.FILTER_CONTACT_PAIRS); this.sole = (c) => { const o = w.owner.get(c.handle ?? c); return !plank(o) || treads(this, o.block); }; }
  }
  /** Everything that changes how this player's hits and blocks work, from all abilities together. */
  get mods() { if (this.w.mode && this.w.mode.noAbilities) return NONE; if (this.modK !== this.specs) { this.modK = this.specs; this.modV = {}; for (const s of this.specs) if (s && s.mods) for (const k of s.mods) this.modV[k] = 1; } return this.modV; }
  /** The starting ability and the last n others, for modes that deal abilities out. */
  kit(n) { const S = this.specs.filter((s) => s.starter), L = this.specs.filter((s) => !s.starter); return [...S, ...(n ? L.slice(-n) : [])]; }
  get alive() { return this.hp > 0 && !this.out; }
  eye(out = V()) { return out.copy(this.pos).setY(this.pos.y + (this.fpv ? 1.86 : 1.5) * this.scale); }
  spawnAt(pos, yaw) { this.dropT = this.jg = 0;
    if (this.rag) { this.rag.free(); this.rag = null; }
    this.pos.copy(pos); this.vel.set(0, 0, 0); this.yaw = this.aimYaw = yaw; this.aimPitch = 0; this.hp = this.max; this.koed = false; this.out = false; this.st = {}; this.safe = 1.6; this.mv = null; this.flyM = null; this.fuel = 4.5; this.flyT = 0; this.tapGo = null; this.charging = null; this.inst.length = 0; this.dot = 0; this.perk = null; this.hist = []; this.mark = null; this.gearM = null; this.run = 0; this.scale = 1; this.guard = 100; this.blk = null; this.lad = null; this.buf.length = 0; this.getup = 0; this.held = this.drv = this.ctl = this.riding = null; this.pch = 0; this.rope = null; this.fld = null;
    this.body.setEnabled(true); this.col.setEnabled(true); this.body.setTranslation({ x: pos.x, y: pos.y + 1.05, z: pos.z }, true); if (this.controlled) this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.w.fx.spawn(this); this.started = false;
  }
  /** Swap the whole set of abilities in the middle of a round. */
  setSpecs(L) { for (const i of this.inst) endInstance(this.w, this, i); this.inst.length = 0; for (const e of this.w.effects) if (e.p === this && e.life > 1e8) e.dead = true; this.stopMove(); this.perk = null; this.charging = null; this.beam = null; this.toggled = {}; this.specs = L; this.cd = L.map(() => 0); this.passT = L.map((_, k) => 1 + k * 0.4); this.prevAb.length = 0; this.in.ab.length = 0; }
  /** Raise or drop the guard. Raising it just before a hit is a perfect block. */
  setBlock(on) { if (on && !this.blk) this.blk = { t: 0, fresh: this.w.time - this.offT > 0.55 }; else if (!on && this.blk) { this.blk = null; this.offT = this.w.time; } }
  play(n, d = 0.5, x) { if (this.quiet) return; this.anim = { n, t: 0, d, ...x }; }
  addStatus(s, d) { if (s === 'power' || s === 'invis' || s === 'shield' || s === 'speed' || s === 'giant' || s === 'float' || s === 'rush') { this.st[s] = Math.max(this.st[s] || 0, d); if (s === 'giant') this.big = 1.7; } else if (ST_TIME[s]) this.st[s] = Math.max(this.st[s] || 0, d ?? ST_TIME[s]); }
  hit(ev, from) {
    this.w.fx.hit(this, ev, from);
    if (ev.dot) return; if (ev.gd !== undefined) { this.guard = ev.gd; this.gRest = 0.9; }
    if (ev.bl === 1 || ev.bl === 2) { this.w.fx.block(this, ev.bl, from); if (this.controlled) { if (ev.bl === 1) { this.vel.x += ev.k[0]; this.vel.z += ev.k[2]; this.kbT = 0.12; this.started = false; } this.trigger('block', from); } return; }
    if (ev.bl === 3) { this.setBlock(false); this.w.fx.block(this, 3, from); }
    this.flinch.set(ev.k[0], 0, ev.k[2]).multiplyScalar(0.12); this.hurtT = 0;
    if (ev.rx) { delete this.st[ev.cl]; if (ev.cl === 'freeze') this.w.fx.thaw(this); this.w.fx.react(this, ev, from); }
    for (const s of ev.s) this.addStatus(s);
    const m = Math.hypot(ev.k[0], ev.k[1], ev.k[2]);
    if (this.controlled) {
      if (this.rag) this.rag.push({ x: ev.k[0] * 0.7, y: ev.k[1] * 0.7, z: ev.k[2] * 0.7 });
      else if (m > 9.5 && !this.st.freeze && this.hp > 0) this.knock({ x: ev.k[0], y: ev.k[1], z: ev.k[2] });
      else if (m > 0.1) { this.vel.x += ev.k[0]; this.vel.z += ev.k[2]; this.vel.y = Math.max(this.vel.y, ev.k[1]); this.kbT = 0.22; this.started = false; if (ev.k[1] > 3) this.ground = false, this.jg = 0.15; }
      this.trigger('hurt'); if (this.hp > 0 && this.hp < 35) this.trigger('low');
    }
  }
  /** Go limp: hand the body over to physics. */
  knock(imp, min = 1) {
    if (this.rag || this.out) return; this.stopMove(); this.setBlock(false); this.lad = null; this.rope = null; this.charging = null;
    this.rag = new Ragdoll(this.w, this, imp); this.ragMin = min; this.col.setEnabled(false); if (this.controlled) this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.w.fx.limp(this);
  }
  drop(imp) { if (!this.rag) { const o = this.out; this.out = false; this.knock(imp, 99); this.out = o; } else this.ragMin = 99; for (const i of this.inst) endInstance(this.w, this, i); this.inst.length = 0; this.st = {}; }
  stand() {
    const r = this.rag; if (!r) return; const p = r.pelvis(), h = this.w.ray({ x: p.x, y: p.y + 0.4, z: p.z }, DOWN, 3, G.qStatic);
    this.pos.set(p.x, h ? p.y + 0.4 - h.d + 0.02 : p.y - 0.6, p.z); const l = r.bodies[0].linvel(); this.vel.set(l.x, Math.max(-6, l.y), l.z);
    r.pose(); this.fromPose = this.skel.bones.map((x) => x.quaternion.clone()); this.fromHip = this.skel.bones[0].position.clone(); this.getup = 0.55;
    r.free(); this.rag = null; this.col.setEnabled(true); this.body.setTranslation({ x: this.pos.x, y: this.pos.y + 1.05, z: this.pos.z }, true); this.ground = false; this.safe = Math.max(this.safe, 0.35);
  }
  stopMove() { if (this.mv) { const m = this.mv; this.mv = null; if (m.type === 'trip') endTrip(this, m); if (m.stop) m.stop(); if (m.inst) endInstance(this.w, this, m.inst, true); } }
  trigger(ev, at) { if (!this.controlled || this.hp <= 0) return; this.specs.forEach((s, i) => { if (s.trigger === ev && this.cd[i] <= 0) castStart(this.w, this, i, true, at); }); }
  mvAnim(m, d, s) { if (m.startsWith('trip:')) { const T = TRIPS[m.slice(5)]; if (!T) return; this.tw = null; this.w.fx.move(this, 'trip', d, s); this.play('leap', 0.4); return; } if (m.startsWith('path:')) { const M = MOVES.get(m.slice(5)); if (!M) return; const q = POSES[M.pose], T = TRACKS[M.path]; this.tw = q ? { ax: q[0], n: q[1], t: 0, d: Math.max(0.3, d) } : null; this.w.fx.move(this, T[0][3] > 5 ? 'leap' : 'dash', d, s); this.play(T[0][3] > 5 ? 'leap' : M.pose === 'layout' ? 'fly' : 'dash', Math.max(0.35, d)); return; } this.tw = null; this.w.fx.move(this, m, d, s); this.play({ dash: 'dash', leap: 'leap', roll: 'roll', slam: 'slam', spin: 'spin', slide: 'slide', blink: 'cast', fly: 'fly', dance: 'dance', grapple: 'grapple', slamhit: 'land' }[m] || 'idle', d || 0.4); }

  step(dt) {
    for (const k in this.st) if ((this.st[k] -= dt) <= 0) { delete this.st[k]; if (k === 'giant') this.big = 0; if (k === 'freeze') this.w.fx.thaw(this); }
    if (this.safe > 0) this.safe -= dt; if (this.getup > 0) this.getup -= dt; this.anim.t += dt; if (this.tw && (this.tw.t += dt) > this.tw.d) this.tw = null;
    if (this.charging) this.charging.t += dt; if (this.blk) { this.blk.t += dt; this.guard = Math.max(0, this.guard - 8 * dt); this.gRest = 0.7; } else if (this.gRest > 0) this.gRest -= dt; else this.guard = Math.min(100, this.guard + 30 * dt);
    const ts = (this.st.shrink ? 0.55 : 1) * (this.big || 1); this.scale = damp(this.scale, ts, 6, dt);
    if (this.loan) stepLoan(this, dt);
    if (!this.controlled) return this.remote(dt);
    for (let i = 0; i < this.cd.length; i++) if (this.cd[i] > 0) this.cd[i] -= dt * (this.st.rush ? 3 : 1); if (this.pcd > 0) this.pcd -= dt;
    if (this.rag) {
      this.rag.step(dt); const p = this.rag.pelvis(); this.pos.set(p.x, p.y - 0.35, p.z); this.vel.copy(this.rag.bodies[0].linvel()); crash(this);
      this.body.setTranslation({ x: p.x, y: p.y + 0.5, z: p.z }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      if (this.hp > 0 && this.rag.t > this.ragMin && (this.rag.speed() < 1.6 || this.rag.t > 2.6) && !this.st.stun) this.stand(); return;
    }
    if (!this.alive) return;
    this.control(dt);
  }
  control(dt) {
    let I = this.in; if (this.drv) { const C = this.ctl || NONE; I = { x: C.x || 0, z: C.z || 0, jump: !!C.j, punch: false, block: false, ab: [] }; } else if (this.held) I = { x: 0, z: 0, jump: false, punch: false, block: false, ab: [] }; // someone else is steering
    const w = this.w, t = this.body.translation(); this.pos.set(t.x, t.y - 1.05, t.z);
    const lv = this.body.linvel(); if (this.started) { // keep what collisions took away, ignore what the solver added
      this.vel.x = Math.abs(lv.x) < Math.abs(this.vel.x) || lv.x * this.vel.x < 0 ? lv.x : this.vel.x; this.vel.z = Math.abs(lv.z) < Math.abs(this.vel.z) || lv.z * this.vel.z < 0 ? lv.z : this.vel.z; if (!this.ground) this.vel.y = lv.y; }
    this.started = true; if (this.push && this.push.lengthSq() > 0) { const f = this.push; this.vel.add(f); if (f.y > 2) { this.ground = false; this.jg = 0.12; } f.set(0, 0, 0); }
    const F = this.fld && this.fld.t > w.time - 0.04 ? this.fld : null;
    const frozen = this.st.freeze || this.st.stun || !w.live && !w.sandbox, rooted = frozen || this.st.root;
    let ix = frozen ? 0 : I.x, iz = frozen || w.flat ? 0 : I.z; if (this.st.confuse) { ix = -ix; iz = -iz; } if (rooted) ix = iz = 0;
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    if (this.guard <= 0) this.tired = true; else if (this.guard > 30) this.tired = false; this.setBlock(!!I.block && !frozen && !this.tired && !this.mv && !this.beam && !this.charging && !this.climb && !this.lad && !I.punch && !I.ab.some(Boolean) && !(this.anim.face && this.anim.t < this.anim.d * 0.6));
    // feel for the ground
    if (this.jg > 0) this.jg -= dt; if (this.kbT > 0) this.kbT -= dt;
    const was = this.ground, plat = c.set(0, 0, 0); let gy = -1e9, nrm = null, on = null;
    const hit = this.jg > 0 ? null : w.phys.castShape({ x: this.pos.x, y: this.pos.y + 1, z: this.pos.z }, ID, DOWN, this.ball, 0, 1.6, true, undefined, G.qStatic, undefined, undefined, this.sole);
    if (hit) { gy = this.pos.y + 1 - hit.time_of_impact - 0.24; on = w.owner.get(hit.collider.handle); const r = w.ray({ x: this.pos.x, y: this.pos.y + 0.7, z: this.pos.z }, DOWN, 1.5, G.qStatic); nrm = r && r.o === on ? r.n : null; }
    const snap = was ? 0.38 : 0.06, wasV = this.vel.y; this.ground = !!hit && gy > this.pos.y - snap && (!nrm || nrm.y > 0.55) && (was || this.vel.y < 1.5);
    this.nrm = nrm; this.on = this.on || []; this.floor = this.ground ? on : null;
    const blk = this.ground && on && on.block, slip = (blk && (blk.mat === 'ice' || blk.mat === 'snow' && this.mount && this.mount.arch === 'sled') ? 1 : 0) || (this.st.slip ? 1 : 0);
    if (this.ground && on && on.mover) { w.moverVel(on.mover, a.set(this.pos.x, gy, this.pos.z), dt, plat); this.plat = this.plat || V(); this.plat.copy(plat); } else if (this.plat && !this.ground) { if (was) { this.vel.x += this.plat.x; this.vel.z += this.plat.z; } this.plat = null; }
    if (this.ground) { if (!was) { this.land(wasV); } this.coy = 0.11; this.air = 0; } else { this.coy -= dt; this.air += dt; }
    // speed
    const ride = this.mount; let sp = RUN * (this.st.slow ? 0.55 : 1) * (this.st.speed ? 1.55 : 1) * (this.st.shrink ? 0.85 : 1) * (this.scale > 1.3 ? 1.12 : 1) * (ride ? ride.speed : 1) * (this.drv ? 1.25 : 1) * (this.charging ? 0.75 : 1) * (this.blk ? 0.48 : 1);
    keepPerks(this); if (this.perk || this.flyM) sp *= perkSpeed(this, ix, iz, il, dt); remember(this, dt);
    if (F) sp *= F.sp; if (this.w.mode && this.w.mode.speedOf) sp *= this.w.mode.speedOf(this);
    const h = Math.hypot(this.vel.x, this.vel.z); let acc = this.ground ? (slip ? 17 : ride ? 34 : 75) : ride ? 20 : 30; if (this.kbT > 0) acc *= 0.12;
    const tx = ix * sp, tz = iz * sp;
    if (h > sp && il > 0.1 && (slip || !this.ground) && ix * this.vel.x + iz * this.vel.z > 0) { // keep extra momentum, only steer
      const nh = Math.max(sp, h - (this.ground ? 1.2 : 2) * dt), k = 1 - Math.exp(-(slip ? 2.6 : 2) * dt); this.vel.x += (ix * h - this.vel.x) * k; this.vel.z += (iz * h - this.vel.z) * k; const q = Math.hypot(this.vel.x, this.vel.z) || 1; this.vel.x *= nh / q; this.vel.z *= nh / q;
    } else { const dx = tx - this.vel.x, dz = tz - this.vel.z, d = Math.hypot(dx, dz), m = (il < 0.1 && slip ? 5 : il < 0.1 && !this.ground ? 9 : acc) * dt; if (d <= m) { this.vel.x = tx; this.vel.z = tz; } else { this.vel.x += dx / d * m; this.vel.z += dz / d * m; } }
    if (this.ground && slip && nrm && nrm.y < 0.995) { this.vel.x += nrm.x * 20 * dt; this.vel.z += nrm.z * 20 * dt; const q = Math.hypot(this.vel.x, this.vel.z); if (q > 19) { this.vel.x *= 19 / q; this.vel.z *= 19 / q; } }
    let grav = this.st.float ? 0.35 : 1;
    // jumping, bouncing, boosting
    if (I.jump && !this.pj) this.jb = 0.13; this.pj = I.jump; if (this.jb > 0) this.jb -= dt;
    if (blk && blk.role === 'bounce' && this.ground) { this.vel.y = blk.pow || 17; this.ground = false; this.jg = 0.2; w.fx.bounce(this, blk); this.play('leap', 0.7); }
    else if (blk && blk.role === 'boost') { this.vel.x = damp(this.vel.x, blk.dir[0] * blk.pow, 9, dt); this.vel.z = damp(this.vel.z, blk.dir[2] * blk.pow, 9, dt); if (w.fx.boost) w.fx.boost(this); }
    if (this.jb > 0 && this.coy > 0 && !rooted && !this.mv) { this.vel.y = JUMP_V * (ride ? 1.02 : 1) * (this.perk ? perkJump(this) : 1) * (F ? F.j : 1) + Math.max(0, plat.y); this.vel.x += plat.x; this.vel.z += plat.z; this.ground = false; this.coy = 0; this.jb = 0; this.jg = 0.16; w.fx.jump(this); w.send({ t: 'jp', p: this.id }); this.hop = 1; this.trigger('jump'); }
    if (w.flat) tricks(this, I, ix, dt);
    // grab ledges
    if (!this.ground && !this.mv && il > 0.3 && this.vel.y < 4.5 && !this.climb) { const L = Math.hypot(ix, iz), dx = ix / L, dz = iz / L, f = w.ray({ x: this.pos.x, y: this.pos.y + 0.75, z: this.pos.z }, { x: dx, y: 0, z: dz }, 0.75, G.qStatic) || w.ray({ x: this.pos.x, y: this.pos.y + 0.15, z: this.pos.z }, { x: dx, y: 0, z: dz }, 0.75, G.qStatic);
      if (f && Math.abs(f.n.y) < 0.4 && !(w.flat && plank(f.o))) { const px = this.pos.x + dx * (f.d + 0.32), pz = this.pos.z + dz * (f.d + 0.32), g = w.ray({ x: px, y: this.pos.y + 1.95, z: pz }, DOWN, 1.75, G.qStatic); if (g && g.d > 0.02 && g.n.y > 0.7 && !w.ray({ x: this.pos.x, y: this.pos.y + 1.1, z: this.pos.z }, { x: 0, y: 1, z: 0 }, Math.max(0.1, 2.35 - g.d), G.qStatic)) { this.climb = { t: 0, y: this.pos.y + 1.95 - g.d, x: dx, z: dz }; this.play('climb', 0.42); } } }
    if (this.climb) { const k = this.climb; k.t += dt; if (this.pos.y < k.y + 0.02 && k.t < 0.6) { this.vel.set(k.x * 0.6, 6.4, k.z * 0.6); grav = 0; } else { this.vel.set(k.x * 4.2, 1.2, k.z * 4.2); if (k.t > 0.5 || this.pos.y >= k.y) { if ((k.o = (k.o || 0) + dt) > 0.12) this.climb = null; } } this.ground = false; }
    grav = this.ladder(ix, iz, il, dt, grav);
    if (this.w.ropes || this.rope) grav = climbRope(this, ix, iz, il, dt, grav);
    if (!this.rope && (this.perk || this.tapGo)) grav = perkStep(this, ix, iz, il, dt, grav);
    if (flierOf(this) && !(F && F.g > 1.5)) grav = flight(this, I, ix, iz, il, dt, grav, rooted); else this.flyM = null;
    if (this.mv) { this.climb = null; grav = this.stepMove(dt, grav); }
    if (F && F.g !== null && !this.rope && !this.climb && !(this.mv && this.mv.grab)) grav = this.mv || this.flyM ? grav : grav * F.g;
    if (this.st.freeze) { this.vel.x *= 0.9; this.vel.z *= 0.9; }
    // write to physics
    let vy = this.vel.y; if (this.ground && !(this.mv && this.mv.lift)) { vy = clamp((gy - this.pos.y) * 16, -9, 7) + plat.y; this.vel.y = 0; grav = 0; }
    this.body.setGravityScale(grav, true); if (vy < -38) vy = -38;
    this.body.setLinvel({ x: this.vel.x + (this.ground ? plat.x : 0), y: vy, z: this.vel.z + (this.ground ? plat.z : 0) }, true); this.vx = this.ground ? plat.x : 0;
    if (this.ground && plat.lengthSq() > 0) this.started = false;
    // facing and ability input
    const act = this.anim.t < this.anim.d && this.anim.face; if (act || this.charging || this.beam || this.blk || this.fpv) this.yaw = dampA(this.yaw, this.aimYaw, 22, dt); else if (il > 0.15) this.yaw = dampA(this.yaw, Math.atan2(ix, iz), ride ? 7 : 13, dt);
    const M = this.mods; if (!M.charge || frozen || this.held || this.drv) { this.pch = 0; if (this.charging && this.charging.slot === 99) w.emit({ t: 'chg', p: this.id, s: -1 }); }
    if (!frozen) {
      let hit = I.punch && this.pcd <= 0 && !this.mv && !this.beam, h = 0; if (M.charge && !this.held) { // hold to charge it, tap for a normal one
        const own = this.charging && this.charging.slot === 99; if (this.mv || this.beam || this.charging && !own) { this.pch = 0; hit = false; if (own) w.emit({ t: 'chg', p: this.id, s: -1 }); }
        else if (I.punch && (this.pch > 0 || this.pcd <= 0)) { this.pch += dt; hit = false; if (this.pch > 0.2 && !own) w.emit({ t: 'chg', p: this.id, s: 99 }); } else if (this.pch > 0) { hit = true; h = this.pch < 0.2 ? 0 : clamp((this.pch - 0.1) / 1, 0.1, 1); this.pch = 0; if (own) w.emit({ t: 'chg', p: this.id, s: -1 }); }
      }
      if (hit) { this.pcd = (this.combo === 2 ? 0.62 : 0.36) * (M.rapid ? 0.62 : 1) * (M.heavy ? 1.3 : 1); w.emit({ t: 'punch', p: this.id, c: this.combo, y: this.aimYaw, ...(h ? { h: +h.toFixed(2) } : {}) }); this.combo = w.time - (this.lastP || 0) < 1.1 + h ? (this.combo + 1) % 3 : 1; this.lastP = w.time; }
      for (let i = 0; i < this.specs.length; i++) { const d = !!I.ab[i], q = !!this.prevAb[i]; if (d && !q) castStart(w, this, i); else if (!d && q) castEnd(w, this, i); this.prevAb[i] = d; }
      this.passives(dt);
    } else this.prevAb.length = 0;
    this.pushMovers(dt);
  }
  /** Push into a ladder to climb it, let go of the stick to hang on, push away or jump to let go. */
  ladder(ix, iz, il, dt, grav) {
    const w = this.w, was = this.lad; this.lad = null; if (this.mv || this.climb || this.ladT > 0 && (this.ladT -= dt) > 0) return grav; if (!w.walls.length) return grav;
    for (const q of w.walls) {
      if (q.role !== 'ladder' || q.up < 0.5) continue; const dx = this.pos.x - q.c.x, dz = this.pos.z - q.c.z, dn = dx * q.nx + dz * q.nz, ds = dx * q.nz - dz * q.nx, top = q.c.y + q.e.y, bot = q.c.y - q.e.y; if (Math.abs(dn) > 0.8 || Math.abs(ds) > 0.8 || this.pos.y < bot - 0.9 || this.pos.y > top + 0.05) continue;
      const s = dn > 0 ? 1 : -1, in_ = -(ix * q.nx + iz * q.nz) * s; if (il > 0.2 && in_ < -0.3 || !was && (il < 0.2 || in_ < 0.35)) continue; if (was && this.jb > 0) { this.jb = 0; this.vel.set(q.nx * s * 6, 7.5, q.nz * s * 6); this.ladT = 0.35; w.fx.jump(this); this.ground = false; this.jg = 0.15; this.started = false; return grav; }
      if (this.pos.y > top - 0.35 && in_ > 0) { this.climb = { t: 0, y: top, x: -q.nx * s, z: -q.nz * s }; this.play('climb', 0.42); this.ladT = 0.3; return grav; }
      this.lad = q; this.ground = false; this.jg = 0.08; this.vel.set(-q.nx * s * 1.2 - ds * q.nz * 3, il < 0.2 ? 0 : 5.6, -q.nz * s * 1.2 + ds * q.nx * 3); this.started = false; return 0;
    }
    return grav;
  }
  passives(dt) {
    this.specs.forEach((s, i) => {
      if (s.own && !this.inst.some((x) => x.slot === i && x.only) && this.w.time > 0.5) keepMoves(this.w, this, i);
      if (s.mods && !s.acts.length && !s.moves.length) return; if (s.trigger !== 'passive' && !(s.trigger === 'toggle' && this.toggled && this.toggled[i])) return;
      if (s.every && s.moves.some(lasting) && !this.inst.some((x) => x.slot === i)) keepMoves(this.w, this, i);
      if (s.every) { if ((this.passT[i] -= dt) <= 0) { this.passT[i] = s.every; castStart(this.w, this, i, true); } } else if (!this.inst.some((x) => x.slot === i && !x.only)) { if ((this.passT[i] -= dt) <= 0) { this.passT[i] = 0.5; castStart(this.w, this, i, true); } }
    });
  }
  pushMovers(dt) { // spinning bars and swinging logs knock people over
    if (this.safe > 0) return; const w = this.w; b.set(this.pos.x, this.pos.y + 0.95, this.pos.z);
    for (const o of w.movers) { if (!o.hazard || Math.hypot(o.pos.x - b.x, o.pos.z - b.z) > (o.reach || 8) || Math.abs(o.pos.y - b.y) > (o.reach || 8)) continue; for (const cl of o.cols) { const q = cl.projectPoint(b, true); if (!q) continue; const p = q.point, dy = clamp(p.y - b.y, -0.75, 0.75), d = Math.hypot(p.x - b.x, p.y - b.y - dy, p.z - b.z); if (d > 0.52) continue; w.moverVel(o, p, dt, a); if (a.length() < 2.2 || a.length() > 45) continue; a.clampLength(0, 13); this.safe = 0.5; w.fx.thud(this.pos, a.length()); this.knock({ x: a.x * 0.95, y: 4.2, z: a.z * 0.95 }, 0.7); return; } }
  }
  land(v) { if (this.w.fx.land) this.w.fx.land(this, v); const m = this.mv; if (m && (m.type === 'leap' || m.type === 'slam') && m.t > 0.12) { this.stopMove(); } else if (v < -26 && !this.mv && this.w.live) this.knock({ x: 0, y: 2, z: 0 }, 0.5); else if (v < -8 && this.anim.n !== 'punch') this.play('land', 0.28); }
  stepMove(dt, grav) {
    const m = this.mv, I = this.in; m.t += dt; const e = m.t >= m.dur;
    switch (m.type) {
      case 'dash': case 'roll': case 'slide': { const k = m.type === 'slide' ? 1 - 0.55 * m.t / m.dur : m.type === 'roll' ? 1 : 1 - 0.35 * (m.t / m.dur) ** 2; this.vel.x = m.d.x * m.sp * k; this.vel.z = m.d.z * m.sp * k; if (m.type === 'dash') { this.vel.y = this.ground ? 0 : m.d.y * m.sp * k; m.lift = !this.ground || m.d.y > 0.3; grav = 0; } this.yaw = dampA(this.yaw, Math.atan2(m.d.x * m.dir, m.d.z * m.dir), 30, dt); if (m.t > 0.06 && Math.hypot(this.body.linvel().x, this.body.linvel().z) < 1.2) m.t = m.dur; break; }
      case 'leap': grav = m.hang ? (this.vel.y < 3 ? 0.22 : 0.8) : 1; m.lift = m.t < 0.15; break;
      case 'fly': { const up = I.jump ? 7.5 : I.block ? -8 : pitchLift(this, I.x, I.z, Math.hypot(I.x, I.z), 11) + (m.t < 0.5 ? 9 : 0); this.vel.y = damp(this.vel.y, up, 6, dt); const s = 12 * m.pow ** 0.5; this.vel.x = damp(this.vel.x, I.x * s, 4, dt); this.vel.z = damp(this.vel.z, I.z * s, 4, dt); m.lift = 1; grav = 0; break; }
      case 'spin': this.vel.x *= 1; break;
      case 'slam': if (m.t > 0.3) { this.vel.y = -34; this.vel.x *= 0.9; this.vel.z *= 0.9; } else m.lift = 1; break;
      case 'grapple': { a.copy(m.to).sub(this.pos); a.y -= 0.8; const d = a.length(); if (d < 1.7 || m.t > 0.15 && this.body.linvel() && Math.hypot(this.body.linvel().x, this.body.linvel().y, this.body.linvel().z) < 1.5) { this.vel.y = Math.max(this.vel.y * 0.3, 8 * m.pow); m.t = m.dur; } else { this.vel.copy(a.multiplyScalar(m.sp / d)); m.lift = 1; grav = 0; } break; }
      case 'feat': grav = m.step(this, m, dt); break;
      case 'path': grav = stepPath(this, m, dt, grav); break;
      case 'trip': grav = stepTrip(this, m, dt, grav); break;
      case 'dance': this.vel.x *= 0.9; this.vel.z *= 0.9; break;
    }
    if (m.t >= m.dur && m.type !== 'slam' && (m.type !== 'leap' || m.t > 4)) { if (m.type === 'dash' || m.type === 'path') { this.vel.x *= 0.45; this.vel.z *= 0.45; this.vel.y *= 0.4; } this.stopMove(); } else if (m.type === 'slam' && m.t > 2.4) this.stopMove();
    return grav;
  }
  /** Players owned by someone else follow the states they send. */
  remote(dt) {
    const B = this.buf;
    if (this.rag) this.rag.step(dt);
    if (B.length) {
      this.rt = (this.rt ?? B[0].t) + dt; const lag = B[B.length - 1].t - this.rt; if (Math.abs(lag - 0.09) > 0.6) this.rt = B[B.length - 1].t - 0.09; else this.rt += (lag - 0.09) * dt * 2.5;
      while (B.length > 2 && B[1].t <= this.rt) B.shift(); const p = B[0], q = B[1] || p, k = q === p ? 0 : clamp((this.rt - p.t) / (q.t - p.t), 0, 1.4);
      a.set(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k); this.vel.set(q.vx, q.vy, q.vz); this.yaw = dampA(this.yaw, q.yaw, 18, dt); this.aimYaw = q.ay; this.aimPitch = q.ap;
      const was = this.ground; this.ground = !!(q.f & 1); if (this.ground && !was && this.w.fx.land) this.w.fx.land(this, -9);
      const rg = !!(q.f & 2); if (rg && !this.rag && this.hp > 0) this.knock({ x: q.vx * 0.3, y: 1, z: q.vz * 0.3 }); else if (!rg && this.rag && this.hp > 0) this.stand();
      this.tpos = a.clone(); if (this.rag) { this.rag.steer(this.tpos, dt); const c0 = this.rag.pelvis(); this.pos.set(c0.x, c0.y - 0.35, c0.z); } else this.pos.copy(a);
    } else if (this.rag) { const c0 = this.rag.pelvis(); this.pos.set(c0.x, c0.y - 0.35, c0.z); }
    this.body.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y + 1.05, z: this.pos.z });
  }
  pack() { const r = (x) => Math.round(x * 100) / 100, v = this.vel; return [this.id, r(this.pos.x), r(this.pos.y), r(this.pos.z), r(v.x), r(v.y), r(v.z), r(this.yaw), r(this.aimYaw), r(this.aimPitch), (this.ground ? 1 : 0) | (this.rag ? 2 : 0) | (this.climb ? 4 : 0) | (this.lad ? 8 : 0) | (this.blk ? 16 : 0) | (this.flyM ? 32 : 0)]; }
  unpack(s, t) { this.setBlock(!!(s[10] & 16)); this.lad = s[10] & 8 ? this.lad || {} : null; this.flyM = s[10] & 32 ? { tid: this.wear || 'fly', perk: 1, pose: { board: 'stand', cyclone: 'spin', balloon: 'hang', jetpack: 'hang0', glide: 'soar' }[this.wear] ?? (this.mount ? '' : Math.hypot(s[4], s[6]) > 5 ? 'soar' : 'hang0') } : null; this.buf.push({ t, x: s[1], y: s[2], z: s[3], vx: s[4], vy: s[5], vz: s[6], yaw: s[7], ay: s[8], ap: s[9], f: s[10] }); if (this.buf.length > 20) this.buf.shift(); }
  post() { if (this.controlled && !this.rag && this.alive) { const t = this.body.translation(); this.pos.set(t.x, t.y - 1.05, t.z); } if (this.out && this.col.isEnabled()) this.col.setEnabled(false); }
}
