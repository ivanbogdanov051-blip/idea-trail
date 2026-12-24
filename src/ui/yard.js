// The forge test yard: loops the ability you are writing against a dummy. Also hosts the winner's dance.
import { World } from '../sim/world.js';
import { MAPS } from '../sim/maps.js';
import { forgeMode } from '../sim/modes.js';
import { castStart } from '../sim/abilities.js';
import { V, clamp, wrap } from '../sim/util.js';
const HOME = V(0, 0.05, 5.4), DUM = V(0.4, 0.05, -0.6);
export class Yard {
  constructor(R, stage, people, { dance } = {}) {
    this.stage = stage; this.acc = 0; this.t = 0; this.dance = dance; const pl = people.map((p, i) => ({ name: p.name, look: p.look, controlled: 1, me: i === 0, specs: [] }));
    this.w = new World(R, { map: MAPS.range(1), mode: forgeMode(), players: pl, seed: 1, fx: stage.fxp, debris: 60, nav: false }); stage.load(this.w, { quiet: !!dance }); this.w.sandbox = true; this.p = this.w.players[0]; this.d = this.w.players[1]; this.ang = 0.55;
    if (dance) this.w.players.forEach((p, i) => { const k = dance.includes(i), n = this.w.players.length; p.spawnAt(V((i - (n - 1) / 2) * 1.7, 0.05, k ? 3.4 : 2), 0); p.dz = k; }); else { this.place(); this.d.max = 400; }
    stage.free = (c, dt, s) => this.cam(c, dt, s);
  }
  place() { const s = this.spec, near = s && (['onhit', 'block'].includes(s.trigger) || !s.moves.length && s.acts[0] && s.acts[0].k === 'melee'); this.p.spawnAt(near ? V(DUM.x, HOME.y, DUM.z + (['block', 'onhit'].includes(s.trigger) ? 1.3 : 1.9)) : HOME, Math.PI); this.d.spawnAt(DUM, 0); this.p.safe = this.d.safe = 0; this.d.hp = this.d.max; }
  set(spec) { const p = this.p, w = this.w; for (const e of w.effects) if (e.p === p) e.dead = true; w.later.length = 0; p.stopMove(); p.inst.length = 0; p.mount = null; p.beam = null; p.charging = null; p.toggled = {}; p.big = 0; p.superJump = 0; p.st = {}; p.specs = spec ? [spec] : []; p.cd = [0]; p.passT = [0.1]; p.prevAb = []; p.setBlock && p.setBlock(false); p.guard = 100; if (p.view && p.view.held) { p.view.setHeld(null); p.view.hk = ''; } p.ink = null; this.spec = spec; this.t = 0; this.fired = 0; this.end = 0; this.place(); }
  step(h) {
    const p = this.p, s = this.spec, I = p.in; this.t += h; if (this.dance) { for (const q of this.w.players) if (q.dz && (q.anim.n !== 'dance' || q.anim.t > q.anim.d - 0.05)) { q.play('dance', 3); if (this.stage.kit) for (let i = 0; i < 3; i++) this.stage.kit.pt.burst("party", { x: q.pos.x + Math.random() * 4 - 2, y: 4 + Math.random() * 2, z: q.pos.z + Math.random() * 2 }, 14, 3, 1.1, null, 1, 0.6, 1.6); } return; }
    const D = this.d.in; I.x = I.z = 0; I.jump = I.punch = I.block = D.punch = false; I.ab = [false]; if (!s) return; const t = this.t, dx = this.d.pos.x - p.pos.x, dz = this.d.pos.z - p.pos.z; const steady = !s.every && ['passive', 'toggle'].includes(s.trigger) || s.acts.some((a) => a.k === 'ride' || a.k === 'trail' && !s.moves.length);
    if (steady && t > 0.7) { const a = Math.atan2(p.pos.x, p.pos.z - 1.4), r = Math.hypot(p.pos.x, p.pos.z - 1.4), g = a + 1.35 + clamp((r - 4) * 0.25, -0.7, 0.7) + 0; I.x = Math.sin(g + (r > 4 ? 0.3 : 0)); I.z = Math.cos(g + (r > 4 ? 0.3 : 0)); p.aimYaw = Math.atan2(I.x, I.z); } else { p.aimYaw = Math.atan2(dx, dz); p.aimPitch = 0; }
    if (t > 0.5 && !this.fired && p.ground) { if (s.trigger === 'onhit') { I.punch = true; if (Math.hypot(dx, dz) > 1.5) { I.x = Math.sign(dx) * Math.min(1, Math.abs(dx)); I.z = Math.sign(dz) * Math.min(1, Math.abs(dz)); } if (t > 2.2) this.fired = 1; } /* punch, so the hit sets it off */ else if (s.trigger === 'block') { I.block = true; this.d.aimYaw = this.d.yaw = Math.atan2(-dx, -dz); D.punch = t > 0.9 && t < 2.2; if (t > 2.4) this.fired = 1; } else if (['hurt', 'jump', 'kill', 'low'].includes(s.trigger)) { castStart(this.w, p, 0, true); this.fired = 1; } else if (s.trigger === 'charge') { I.ab[0] = true; if (t > 1.9) { I.ab[0] = false; this.fired = 1; } } else if (s.trigger !== 'passive') { I.ab[0] = true; if (t > 0.6) this.fired = 1; } else this.fired = 1; }
    const lad = this.fired && s.acts.some((a) => a.form === 'ladder'); if (lad && t > 1.3 && t < 3.4) { I.z = -1; I.x = 0; p.aimYaw = Math.PI; } /* climb it */
    if (t > (steady ? 11 : 5.4)) this.set(s);
  }
  tick(dt) { this.acc += Math.min(dt, 0.1); let n = 0; while (this.acc > 1 / 60 && n++ < 5) { this.acc -= 1 / 60; for (const q of this.w.players) (q.pp = q.pp || q.pos.clone()).copy(q.pos); this.step(1 / 60); this.w.step(1 / 60); } if (n >= 5) this.acc = 0; return this.acc * 60; }
  cam(c, dt, s) { const tall = s.W < s.H; if (this.dance) { const a = Math.sin(s.t * 0.22) * 0.35; c.position.set(Math.sin(a) * 7.6, 2.3, 3 + Math.cos(a) * (tall ? 10.5 : 7.8)); c.lookAt(0, 1.05, 2.6); c.fov = 50; c.updateProjectionMatrix(); return; } const p = this.p.pos, a = 0.72 + Math.sin(s.t * 0.12) * 0.22; const cx = clamp(p.x * 0.5, -3, 3), cz = clamp((p.z + this.d.pos.z) / 2 * 0.7 + 0.8, -1, 4), up = clamp(p.y - 0.8, 0, 9), R = (tall ? 11 : 8.6) + up * 0.75; /* follow high leaps */ s.kit && (s.kit.shake *= 0.8); this.fx = (this.fx ?? cx) + (cx - (this.fx ?? cx)) * (1 - Math.exp(-3 * dt)); this.fz = (this.fz ?? cz) + (cz - (this.fz ?? cz)) * (1 - Math.exp(-3 * dt)); const k = s.kit.shake * 0.1; c.position.set(this.fx + Math.sin(a) * R + Math.sin(s.t * 40) * k, 4.3 + up * 0.6, this.fz + Math.cos(a) * R); c.lookAt(this.fx, 1 + up * 0.62, this.fz); if (Math.abs(c.fov - 56) > 0.1) { c.fov = 56; c.updateProjectionMatrix(); } }
  free() { if (!this.w) return; this.stage.free = null; this.stage.unload(); this.w.free(); this.w = null; }
}
