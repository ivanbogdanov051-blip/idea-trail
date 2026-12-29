// One match: physics, breakable blocks, moving parts, players, ability effects and game rules.
// Runs identically with or without graphics; `fx` is the only link to rendering and sound.
import { V, Q, clamp, rng, along } from './util.js';
import { stepZones, mapRopes } from './fields.js';
import { G } from './groups.js';
import { Player } from './player.js';
import { fireBuiltin, runAct, endEffect } from './abilities.js';
import { Bot } from './bots.js';
import { Nav } from './nav.js';
import { gapTo } from './builds.js';
import { warp, stepLifts } from './travel.js';
import { stepPowers, gotPower } from './powers.js';
import { heat, setFire, slammed, stepFires } from './alive.js';
import { snap, hold, flatten, hooks } from './flat.js';

export const MATS = { snow: { hp: 26, d: 0.5 }, ice: { hp: 40, d: 0.9 }, wood: { hp: 42, d: 0.6 }, plank: { hp: 38, d: 0.6 }, brick: { hp: 70, d: 1.6 }, stone: { hp: 85, d: 2 }, metal: { hp: 130, d: 2.4 }, roof: { hp: 48, d: 0.8 }, plaster: { hp: 55, d: 1.1 }, candy: { hp: 45, d: 0.8 }, gold: { hp: 90, d: 3 }, glass: { hp: 14, d: 1 }, cloth: { hp: 20, d: 0.3 }, green: { hp: 30, d: 0.4 }, rock: { hp: 1e9, d: 3 } };
// Hitting someone who already carries one element with another sets off a reaction.
const FIRE = ['fire', 'lava', 'plasma'], COLD = ['ice', 'snow'], RX = [
  { id: 'Shatter', has: 'freeze', by: ['phys', 'earth', 'metal', 'crystal', 'sound'], mul: 1.6, add: 6, clear: 'freeze', up: 3 },
  { id: 'Melt', has: 'freeze', by: FIRE, mul: 1.7, add: 4, clear: 'freeze' },
  { id: 'Steam burst', has: 'burn', by: ['water', ...COLD], mul: 1.4, add: 5, clear: 'burn', up: 5, st: 'blind' },
  { id: 'Electrocuted', has: 'slip', by: ['lightning', 'plasma'], mul: 1.5, add: 5, clear: 'slip', st: 'stun' },
  { id: 'Flash freeze', has: 'slip', by: COLD, mul: 1.2, add: 2, clear: 'slip', st: 'freeze' },
  { id: 'Overload', has: 'burn', by: ['lightning'], mul: 1.4, add: 5, clear: 'burn', up: 7 },
  { id: 'Firestorm', has: 'burn', by: ['wind'], mul: 1.5, add: 5, clear: 'burn', up: 6 },
  { id: 'Toxic blast', has: 'poison', by: FIRE, mul: 1.6, add: 6, clear: 'poison', up: 6 },
  { id: 'Wildfire', has: 'root', by: FIRE, mul: 1.5, add: 5, clear: 'root', st: 'burn' },
  { id: 'Conduct', has: 'slow', by: ['lightning'], mul: 1.3, add: 3, clear: 'slow', st: 'stun' },
  { id: 'Meltdown', has: 'weaken', by: FIRE, mul: 1.3, add: 4, clear: 'weaken' },
  { id: 'Eclipse', has: 'blind', by: ['shadow'], mul: 1.4, add: 4, clear: 'blind', st: 'drain' },
];
export const react = (st, el) => RX.find((r) => st[r.has] && r.by.includes(el)) || null;
export const nullFx = new Proxy({}, { get: () => () => null });
const HOT = { burn: [3, 3.2], poison: [2.6, 4.5], bleed: [3, 3] };
export const ST_TIME = { burn: 3.2, freeze: 1.5, stun: 0.9, slow: 3, poison: 4.5, bleed: 3, root: 1.5, blind: 2.4, confuse: 2.6, weaken: 4, shrink: 5, slip: 4 };
const HARD = new Set(['freeze', 'stun', 'root']);
const v1 = V(), v2 = V(), q1 = Q();

export class World {
  constructor(R, { map, mode, players, seed = 1, fx, host = true, send, debris = 0, nav = true }) {
    Object.assign(this, { R, map, fx: fx || nullFx, host, send: send || (() => {}), maxDebris: debris, seed });
    this.rand = rng(seed ^ 0x5f3759df); this.t = 0; this.time = 0; this.live = false; this.eid = 0;
    this.phys = new R.World({ x: 0, y: -24, z: 0 }); this.phys.timestep = 1 / 60; this.flat = !!map.flat; if (this.flat) { this.hooks = hooks(this); this.queue = new R.EventQueue(true); } /* the physics only asks the hooks when it also gets a queue */
    this.owner = new Map(); this.blocks = []; this.movers = []; this.debris = []; this.effects = []; this.walls = []; this.grid = new Map(); this.dead = new Set(); this.later = []; this.fires = new Map();
    this.players = []; this.minions = []; this.sig = []; this.pups = [];
    for (const d of map.blocks) this.addBlock(d);
    this.linkBlocks(); if (map.ropes) this.ropes = mapRopes(map);
    for (const m of map.movers) this.addMover(m);
    this.phys.step();
    if (nav) { const N = new Nav(this, map.bounds, map.big); if (map.big) { this.navJob = N; N.partial = 1; } else this.nav = N; }
    players.forEach((s, i) => { const p = new Player(this, s, i); this.players.push(p); if (p.bot && p.controlled) p.brain = new Bot(this, p); });
    this.mode = mode; if (mode) mode.start(this);
  }
  // ───── blocks ─────
  addBlock(d) {
    const R = this.R, b = { id: this.blocks.length, geo: d.geo || 'box', p: V(...d.p), s: V(...d.s), q: d.q ? Q().set(...d.q) : Q(), mat: d.mat, hp: d.hp ?? MATS[d.mat].hp, anchored: !!d.anchored, alive: true, role: d.role || null, cap: d.cap || 0, tint: d.tint, dir: d.dir, pow: d.pow, noNav: d.noNav, lock: d.lock, nb: [], timer: 0, tag: d.tag, pts: d.pts };
    b.max = b.hp;
    const s = b.s, c = b.geo === 'box' || b.geo === 'gift' ? R.ColliderDesc.cuboid(s.x / 2, s.y / 2, s.z / 2) : b.geo === 'ball' ? R.ColliderDesc.ball(s.x / 2) : b.geo === 'pine' ? R.ColliderDesc.cone(s.y / 2, s.x * 0.36) : R.ColliderDesc.cylinder(s.y / 2, s.x / 2);
    c.setTranslation(b.p.x, b.p.y, b.p.z).setRotation(b.q).setFriction(0.6).setCollisionGroups(G.static);
    b.col = this.phys.createCollider(c); this.owner.set(b.col.handle, { block: b });
    // world-space bounds for quick lookups
    v1.set(s.x / 2, s.y / 2, s.z / 2); const e = V();
    for (let i = 0; i < 8; i++) { v2.set(i & 1 ? v1.x : -v1.x, i & 2 ? v1.y : -v1.y, i & 4 ? v1.z : -v1.z).applyQuaternion(b.q); e.set(Math.max(e.x, Math.abs(v2.x)), Math.max(e.y, Math.abs(v2.y)), Math.max(e.z, Math.abs(v2.z))); }
    b.e = e; this.blocks.push(b);
    for (let x = Math.floor((b.p.x - e.x) / 4); x <= Math.floor((b.p.x + e.x) / 4); x++) for (let z = Math.floor((b.p.z - e.z) / 4); z <= Math.floor((b.p.z + e.z) / 4); z++) { const k = x + ',' + z; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b); }
    return b;
  }
  near(c, r) {
    const out = new Set();
    for (let x = Math.floor((c.x - r) / 4); x <= Math.floor((c.x + r) / 4); x++) for (let z = Math.floor((c.z - r) / 4); z <= Math.floor((c.z + r) / 4); z++) for (const b of this.grid.get(x + ',' + z) || []) if (Math.abs(b.p.x - c.x) <= b.e.x + r && Math.abs(b.p.y - c.y) <= b.e.y + r && Math.abs(b.p.z - c.z) <= b.e.z + r) out.add(b);
    return out;
  }
  linkBlocks() {
    for (const b of this.blocks) for (const o of this.near(b.p, Math.max(b.e.x, b.e.y, b.e.z) + 0.08)) if (o !== b && Math.abs(b.p.x - o.p.x) <= b.e.x + o.e.x + 0.08 && Math.abs(b.p.y - o.p.y) <= b.e.y + o.e.y + 0.08 && Math.abs(b.p.z - o.p.z) <= b.e.z + o.e.z + 0.08) b.nb.push(o);
    // anything built floating on purpose holds itself up
    const seen = new Set();
    for (const b of this.blocks) { if (seen.has(b)) continue; const comp = [b]; seen.add(b); let a = false; for (let i = 0; i < comp.length; i++) { a ||= comp[i].anchored; for (const n of comp[i].nb) if (!seen.has(n)) { seen.add(n); comp.push(n); } } if (!a) { const low = Math.min(...comp.map((c) => c.p.y - c.e.y)); for (const c of comp) if (c.p.y - c.e.y < low + 0.4) c.anchored = true; } }
  }
  /** Damage every block near a point. Only the attacker's machine calls this, then tells the others what broke. */
  smash(c, r, power) {
    if (!(power > 0)) return; const ids = [];
    for (const b of this.near(c, r)) {
      if (!b.alive || b.lock || b.max > 1e8) continue;
      const dx = Math.max(0, Math.abs(b.p.x - c.x) - b.e.x), dy = Math.max(0, Math.abs(b.p.y - c.y) - b.e.y), dz = Math.max(0, Math.abs(b.p.z - c.z) - b.e.z), d = Math.hypot(dx, dy, dz);
      if (d > r) continue;
      b.hp -= power * (1 - 0.6 * d / r);
      if (b.hp <= 0) ids.push(b.id); else this.fx.crack(b, b.hp / b.max);
    }
    if (this.curEl) heat(this, c, r, this.curEl);
    const by = this.cur, W = []; for (const w of this.walls) if (w.hp > 0 && w.by !== by && gapTo(w, c) < r) W.push([w.id, w.i]); if (W.length) this.emit({ t: 'wh', w: W, d: Math.round(power) }); // your own hits never break what you built
    if (ids.length) this.emit({ t: 'brk', p: by ? by.id : -1, b: ids, c: [c.x, c.y, c.z], f: Math.min(14, 3 + power * 0.06) });
  }
  breakBlocks(ids, c, f, fall) {
    const hit = [], hold = this.mode && this.mode.noRebuild && this.mode.noRebuild();
    const kill = (b, whole) => { if (!b || !b.alive || b.max > 1e8) return; b.alive = false; b.col.setEnabled(false); b.hp = b.max; b.forming = 0; b.timer = hold ? 1e9 : (this.map.rebuild || 9) + this.rand() * 2 + (b.anchored ? 0 : 1.2); this.dead.add(b); hit.push(b); this.shatter(b, c, whole ? 1 : f, whole || fall); };
    for (const i of ids) kill(this.blocks[i]);
    if (!hit.length) return;
    // whatever has lost its support comes down too
    const seen = new Set(), n0 = hit.length;
    for (let h = 0; h < n0; h++) for (const s of hit[h].nb) {
      if (!s.alive || seen.has(s)) continue;
      const comp = [s]; let ok = false; seen.add(s);
      for (let i = 0; i < comp.length; i++) { if (comp[i].anchored) ok = true; for (const n of comp[i].nb) if (n.alive && !seen.has(n)) { seen.add(n); comp.push(n); } }
      if (!ok) for (const b of comp) if (!b.lock) kill(b, true);
    }
    this.fx.broke(hit, c, f); return hit;
  }
  shatter(b, c, f, whole) {
    if (!this.maxDebris) return;
    const R = this.R, s = b.s, long = Math.max(s.x, s.y, s.z), n = whole && long < 4 ? [1, 1, 1] : [s.x, s.y, s.z].map((x) => clamp(Math.round(x / (long > 3 ? 1.3 : 0.9)), 1, 3));
    const cell = [s.x / n[0], s.y / n[1], s.z / n[2]], round = b.geo !== 'box' && b.geo !== 'gift' ? 0.68 : 0.94;
    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
      while (this.debris.length >= this.maxDebris) this.dropDebris(this.debris.find((d) => !d.home) || this.debris[0]);
      const o = V((i + 0.5) * cell[0] - s.x / 2, (j + 0.5) * cell[1] - s.y / 2, (k + 0.5) * cell[2] - s.z / 2).applyQuaternion(b.q), h = o.add(b.p);
      const sz = cell.map((x) => Math.max(0.08, x * round * (0.8 + Math.random() * 0.2)));
      const bd = this.phys.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(h.x, h.y, h.z).setRotation(b.q).setAngularDamping(0.4).setLinearDamping(0.05));
      this.phys.createCollider(R.ColliderDesc.cuboid(sz[0] * 0.44, sz[1] * 0.44, sz[2] * 0.44).setDensity(MATS[b.mat].d * 0.4).setFriction(0.7).setRestitution(0.1).setCollisionGroups(G.debris), bd);
      v1.copy(h).sub(c); const d = v1.length() || 1; v1.multiplyScalar((f / (0.6 + d * 0.35)) / d);
      bd.setLinvel({ x: v1.x + (Math.random() - 0.5) * 2, y: v1.y + (whole ? 0 : 1 + Math.random() * 3), z: v1.z + (Math.random() - 0.5) * 2 }, true);
      bd.setAngvel({ x: (Math.random() - 0.5) * f, y: (Math.random() - 0.5) * f, z: (Math.random() - 0.5) * f }, true);
      this.debris.push({ bd, b, home: h.clone(), sz, t: 0, k: 1 });
    }
  }
  dropDebris(d) { const i = this.debris.indexOf(d); if (i < 0) return; this.phys.removeRigidBody(d.bd); this.debris[i] = this.debris[this.debris.length - 1]; this.debris.pop(); }
  stepBlocks(dt) {
    for (const b of this.dead) {
      if (b.forming > 0) {
        b.forming += dt / 0.8;
        if (b.forming >= 1) { b.forming = 0; b.alive = true; b.col.setEnabled(true); this.dead.delete(b); this.fx.formed(b); for (const d of this.debris.filter((x) => x.b === b)) this.dropDebris(d); }
        continue;
      }
      if ((b.timer -= dt) > 0) continue;
      const held = b.anchored || b.nb.some((n) => n.alive); let clear = held;
      if (clear) for (const p of this.players) if (p.hp > 0 && Math.abs(p.pos.x - b.p.x) < b.e.x + 0.45 && Math.abs(p.pos.z - b.p.z) < b.e.z + 0.45 && p.pos.y + 1.7 > b.p.y - b.e.y && p.pos.y < b.p.y + b.e.y - 0.1) clear = false;
      if (!clear) { b.timer = 0.25; continue; }
      b.forming = 0.001; this.fx.forming(b);
      for (const d of this.debris) if (d.b === b) { d.bd.setBodyType(this.R.RigidBodyType.KinematicPositionBased, true); const t = d.bd.translation(), q = d.bd.rotation(); d.from = V(t.x, t.y, t.z); d.fq = Q().set(q.x, q.y, q.z, q.w); d.home0 = 1; }
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.t += dt;
      if (d.home0) { const k = clamp(d.b.forming || 1, 0, 1), e = k * k * (3 - 2 * k); v1.copy(d.from).lerp(d.home, e); v1.y += Math.sin(k * Math.PI) * 1.2; d.bd.setNextKinematicTranslation(v1); d.bd.setNextKinematicRotation(q1.copy(d.fq).slerp(d.b.q, e)); } else if (d.bd.translation().y < this.map.killY - 3) { this.dropDebris(d); }
    }
  }
  // ───── moving parts ─────
  addMover(m) {
    const R = this.R, bd = this.phys.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()), o = { ...m, id: this.movers.length, bd, pos: V(), rot: Q(), pp: V(), pr: Q() };
    o.cols = (m.parts || [{ geo: m.geo || 'box', s: m.s, o: [0, 0, 0] }]).map((p) => { const c = (p.geo === 'cyl' ? R.ColliderDesc.cylinder(p.s[1] / 2, p.s[0] / 2) : p.geo === 'ball' ? R.ColliderDesc.ball(p.s[0] / 2) : R.ColliderDesc.cuboid(p.s[0] / 2, p.s[1] / 2, p.s[2] / 2)).setTranslation(...p.o).setFriction(0.6).setCollisionGroups(G.static); if (p.q) c.setRotation(Q().set(...p.q)); const cl = this.phys.createCollider(c, bd); this.owner.set(cl.handle, { mover: o }); return cl; });
    this.movers.push(o); this.poseMover(o, 0); o.pp.copy(o.pos); o.pr.copy(o.rot); bd.setTranslation(o.pos, true); bd.setRotation(o.rot, true); return o;
  }
  poseMover(o, t) {
    const a = (t * (o.rate || 1) + (o.phase || 0)) * Math.PI * 2; o.rot.identity(); o.pos.set(...o.p);
    if (o.kind === 'slide') { const k = Math.sin(a); o.pos.x += o.d[0] * k; o.pos.y += o.d[1] * k; o.pos.z += o.d[2] * k; } else if (o.kind === 'wheel') o.rot.setFromAxisAngle(v2.set(0, 0, 1), a); else if (o.kind === 'spin') o.rot.setFromAxisAngle(v2.set(0, 1, 0), a); else if (o.kind === 'swing') o.rot.setFromAxisAngle(v2.set(...(o.axis || [0, 0, 1])), Math.sin(a) * (o.arc || 1));
    if (o.kind === 'roll') { const P = this.map.path, L = P[P.length - 1][3], f = (((t * o.rate + o.phase) % 1) + 1) % 1, d = L + 4 - f * (L + 8), q = along(P, clamp(d, 0, L)), h = Math.sin(d * 0.9 + o.phase * 40) ** 2 * 0.35; o.pos.set(q.x + Math.cos(q.yaw) * o.off, q.y + o.rad + h, q.z - Math.sin(q.yaw) * o.off); o.rot.setFromAxisAngle(v2.set(Math.cos(q.yaw), 0, -Math.sin(q.yaw)), d / o.rad); }
    if (o.yaw) o.rot.premultiply(q1.setFromAxisAngle(v2.set(0, 1, 0), o.yaw));
  }
  stepMovers(dt) { for (const o of this.movers) { o.pp.copy(o.pos); o.pr.copy(o.rot); this.poseMover(o, this.time); o.bd.setNextKinematicTranslation(o.pos); o.bd.setNextKinematicRotation(o.rot); } }
  moverVel(o, pt, dt, out) { out.copy(pt).sub(o.pp).applyQuaternion(q1.copy(o.pr).invert()).applyQuaternion(o.rot).add(o.pos).sub(pt).divideScalar(dt); return out; }
  // ───── queries ─────
  ray(o, d, len, groups = G.qSolid, ex) { const h = this.phys.castRayAndGetNormal(new this.R.Ray(o, d), len, true, undefined, groups, undefined, ex); return h && { d: h.timeOfImpact, n: h.normal, o: this.owner.get(h.collider.handle) || {} }; }
  enemies(p) { return this.players.filter((q) => q !== p && q.hp > 0 && !q.out && !(q.team && q.team === p.team)); }
  foe(p, q) { return q !== p && q.hp > 0 && !q.out && !(q.team && q.team === p.team); }
  /** Best target near an aim direction. */
  target(p, o, d, range = 40, cone = 0.9) {
    let best = null, bs = -1; for (const q of this.enemies(p)) { if (q.st.invis) continue; v1.copy(q.pos); v1.y += 0.9; v1.sub(o); const L = v1.length(); if (L > range || L < 0.01) continue; const c = v1.dot(d) / L; if (c < cone) continue; const s = c * 2 - L / range; if (s > bs) { bs = s; best = q; } } return best;
  }
  /** Players and minions whose body lies within r of a point. */
  bodies(p, c, r) {
    const out = []; for (const q of this.players) if (this.foe(p, q)) { const k = q.scale, y0 = q.pos.y + 0.3 * k, y1 = q.pos.y + 1.5 * k, y = clamp(c.y, y0, y1); if (Math.hypot(q.pos.x - c.x, y - c.y, q.pos.z - c.z) < r + 0.4 * k) out.push(q); }
    for (const m of this.minions) if (m.hp > 0 && m.p !== p && !(m.p.team && m.p.team === p.team) && Math.hypot(m.pos.x - c.x, m.pos.y + 0.5 - c.y, m.pos.z - c.z) < r + 0.5 * m.size) out.push(m);
    return out;
  }
  // ───── damage ─────
  hurt(p, q, h) { // called on the attacker's machine
    if (q.minion) { this.emit({ t: 'mh', e: q.eff.id, i: q.i, d: h.dmg }); return; }
    const k = h.kb || 0, d = h.dir || v1.set(0, 0, 0);
    const ev = { t: 'hq', f: p ? p.id : -1, to: q.id, d: h.dmg, k: [+(d.x * k).toFixed(2), +((d.y * k) + (h.up ?? k * 0.45)).toFixed(2), +(d.z * k).toFixed(2)], s: h.st || 0, s2: h.st2 || 0, el: h.el || 'phys', c: h.crit ? 1 : 0, ...(h.pc !== undefined ? { pc: h.pc } : {}) };
    if (this.host) this.judge(ev); else this.send(ev);
  }
  judge(ev) {
    const q = this.players[ev.to], p = this.players[ev.f]; if (!q || q.hp <= 0 || q.out || !this.live && !this.sandbox) return;
    if (p && p.team && p.team === q.team && p !== q || q.safe > 0) return;
    let d = ev.d, k = ev.k, s = [ev.s, ev.s2].filter(Boolean); if (!Number.isFinite(d)) return;
    if (p) { if (p.st.power) d *= 1.35; if (p.st.shrink) d *= 0.6; if (p.scale > 1.2) d *= 1.2; }
    if (q.st.weaken) d *= 1.3;
    let bl = 0; if (q.blk && q.guard > 0) { // a raised guard stops what comes from the front
      const dx = p ? p.pos.x - q.pos.x : -k[0], dz = p ? p.pos.z - q.pos.z : -k[2], L = Math.hypot(dx, dz) || 1, f = (dx * Math.sin(q.aimYaw) + dz * Math.cos(q.aimYaw)) / L;
      const M = q.mods; if (f > 0 || L < 0.7 || M.wide) {
        if (M.parry && q.guard > 1) { if (!q.blk.did && p && p !== q && p.hp > 0 && L < 4.8 && !(p.safe > 0)) this.stagger(q, p, dx / L, dz / L); q.blk.did = 1; q.guard = Math.max(0, q.guard - (3 + d * 0.5) * (M.iron ? 0.25 : 1)); const back = d; bl = 2; d = 0; k = [0, 0, 0]; s = []; if (p && p !== q) this.reflect(q, p, back, ev.el); }
        else if (q.blk.fresh && q.blk.t < 0.24) { bl = 2; d = 0; k = [0, 0, 0]; s = []; if (!q.blk.did) { q.blk.did = 1; q.guard = Math.min(100, q.guard + 15); if (p && p !== q && p.hp > 0 && L < 4.8 && !(p.safe > 0)) this.stagger(q, p, dx / L, dz / L); } }
        else { q.guard -= (8 + d * 1.15) * (M.iron ? 0.25 : 1); if (q.guard > 0) { bl = 1; d *= 0.18; k = k.map((x) => x * 0.3); s = s.filter((x) => !HARD.has(x) && x !== 'knock' && x !== 'launch' && x !== 'pull'); } else { bl = 3; q.guard = 0; d *= 0.6; s = ['stun']; q.immune = 0; } }
      }
    }
    const rx = !bl && p && p !== q && d >= 1 && this.time > (q.rxT || 0) && react(q.st, ev.el); if (rx) { q.rxT = this.time + 0.9; d = d * rx.mul + rx.add; if (rx.up) k = [k[0] * 1.15, k[1] + rx.up, k[2] * 1.15]; if (rx.st) s.push(rx.st); }
    if (q.st.shield) { d *= 0.25; k = k.map((x) => x * 0.35); s = []; }
    if (q.scale > 1.2) k = k.map((x) => x * 0.6);
    if (this.mode && this.mode.dmgScale !== undefined) d *= this.mode.dmgScale;
    const g = 1 + (1 - q.hp / q.max) * 0.45; k = k.map((x) => x * g);
    s = s.filter((x) => { if (!HARD.has(x)) return true; if (this.time < (q.immune || 0)) return false; q.immune = this.time + ST_TIME[x] + 3; return true; });
    if (s.includes('knock')) k = k.map((x) => x * 1.25); if (s.includes('launch')) k[1] += 5; if (s.includes('pull')) k = [-k[0] * 0.8, Math.abs(k[1]), -k[2] * 0.8];
    { const m = Math.hypot(...k), f = 0.84 * Math.min(1, 17 / (m * 0.84 || 1)); k = k.map((x) => x * f * (this.mode && this.mode.kbScale || 1)); }
    q.hp = Math.max(0, q.hp - d); if (p && p !== q) { q.lastBy = p.id; q.lastAt = this.time; if (s.includes('drain') && p.hp > 0) p.hp = Math.min(p.max, p.hp + d * 0.45); }
    if (this.mode && this.mode.onHit) this.mode.onHit(q, p, d, bl);
    this.emit({ t: 'h', f: ev.f, to: q.id, hp: +q.hp.toFixed(1), d: +d.toFixed(1), k: k.map((x) => +x.toFixed(2)), s: s.filter((x) => ST_TIME[x]), el: ev.el, c: ev.c, ...(ev.pc !== undefined ? { pc: ev.pc } : {}), fh: p ? +p.hp.toFixed(1) : 0, ...(bl ? { bl, gd: Math.round(q.guard) } : {}), ...(rx ? { rx: rx.id, cl: rx.clear } : {}) });
    if (q.hp <= 0) this.ko(q, p);
  }
  /** A mirror guard: whoever hit it takes the damage themselves. */
  reflect(q, p, d, el) {
    if (p.hp <= 0 || p.out || p.safe > 0 || !(d > 0)) return; d = Math.min(45, d * 0.9) * (p.st.shield ? 0.25 : 1) * (this.mode && this.mode.dmgScale !== undefined ? this.mode.dmgScale : 1); p.hp = Math.max(0, p.hp - d); p.lastBy = q.id; p.lastAt = this.time;
    this.emit({ t: 'h', f: q.id, to: p.id, hp: +p.hp.toFixed(1), d: +d.toFixed(1), k: [0, 0, 0], s: [], el: el || 'phys', c: d > 12 ? 1 : 0, rf: 1, fh: +q.hp.toFixed(1) }); if (p.hp <= 0) this.ko(p, q);
  }
  /** Whoever swings into a perfect block is thrown off balance. */
  stagger(q, p, x, z) { const s = this.time > (p.immune || 0) ? ['stun'] : []; if (s.length) p.immune = this.time + ST_TIME.stun + 2.5; this.emit({ t: 'h', f: q.id, to: p.id, hp: +p.hp.toFixed(1), d: 0, k: [+(x * 7).toFixed(2), 2.5, +(z * 7).toFixed(2)], s, el: 'phys', c: 0, pa: 1, fh: +q.hp.toFixed(1) }); }
  ko(q, by, why = '') { // host only
    if (q.koed || q.out) return; q.koed = true; q.hp = 0;
    const p = by && by !== q ? by : this.time - (q.lastAt ?? -99) < 6 ? this.players[q.lastBy] : null;
    this.emit({ t: 'ko', p: q.id, by: p ? p.id : -1, w: why });
    if (this.mode && (this.live || this.sandbox)) this.mode.onKO(q, p, why);
  }
  respawn(q, pos, yaw = 0) { this.emit({ t: 'rs', p: q.id, o: [pos.x, pos.y, pos.z], y: yaw }); }
  // ───── network-visible events ─────
  emit(ev) { this.recv(ev); this.send(ev); }
  recv(ev) {
    const p = this.players[ev.p];
    switch (ev.t) {
      case 'brk': { const L = this.breakBlocks(ev.b, V(...ev.c), ev.f); if (L && this.mode && this.mode.onBreak && this.host) this.mode.onBreak(p, L); break; }
      case 'fire': setFire(this, ev); break; case 'slam': if (p) slammed(this, p, ev); break;
      case 'wh': for (const [id, i] of ev.w) { const q = this.walls.find((x) => x.id === id && x.i === i); if (q) { q.hp -= ev.d; if (q.hp > 0) this.fx.pieceHit(q); } } break;
      case 'hq': if (this.host) this.judge(ev); break;
      case 'h': { const q = this.players[ev.to], f = this.players[ev.f]; if (!q) break; q.hp = ev.hp; if (f && ev.fh) f.hp = ev.fh; q.hit(ev, f); if (f && f.controlled && f !== q && ev.d > 0 && !ev.pa && !ev.rf) f.trigger('onhit', q); break; }
      case 'ko': { if (!p) break; p.hp = 0; p.koed = true; p.koT = this.time; p.drop({ x: 0, y: 3, z: 0 }); this.fx.ko(p, this.players[ev.by], ev.w); const k = this.players[ev.by]; if (k) { k.kos++; if (k.controlled) k.trigger('kill'); } break; }
      case 'rs': if (p) { const o = V(...ev.o); this.mend(o, 3); p.spawnAt(o, ev.y); } break;
      case 'act': if (p) runAct(this, p, ev); break;
      case 'mv': if (p) { p.mvAnim(ev.m, ev.d, ev.s); } break;
      case 'warp': { const q = this.players[ev.q], o = ev.o; if (p && q && q !== p && q.controlled && q.hp > 0 && !q.out && Array.isArray(o) && Number.isFinite(o[0] + o[1] + o[2])) { q.stopMove(); if (q.rag) q.stand(); warp(q, V(...o), ev.el); } break; }
      case 'chg': if (p) { p.charging = ev.s >= 0 ? { slot: ev.s, t: 0 } : null; } break;
      case 'punch': if (p) fireBuiltin(this, p, ev); break;
      case 'end': endEffect(this, ev); break;
      case 'mh': { const e = this.effects.find((x) => x.id === ev.e); if (e && e.units && e.units[ev.i]) { const u = e.units[ev.i]; u.hp -= ev.d; this.fx.hitSpark(u.pos, 'phys'); } break; }
      case 'st': if (p) p.addStatus(ev.s, ev.d); break;
      case 'ctl': { const q = this.players[ev.q]; if (p && q && q.drv && q.drv.p === p) q.ctl = { x: clamp(+ev.x || 0, -1, 1), z: clamp(+ev.z || 0, -1, 1), j: ev.j ? 1 : 0 }; break; }
      case 'pu': { const u = { id: ev.id, k: ev.k, x: ev.o[0], y: ev.o[1], z: ev.o[2], t: 0 }; if (!this.pups.some((q) => q.id === u.id)) { this.pups.push(u); this.fx.pup(u); } break; }
      case 'pg': { const u = this.pups.find((q) => q.id === ev.id); if (u) this.fx.pupGone(u); gotPower(this, ev); break; }
      case 'px': { const i = this.pups.findIndex((q) => q.id === ev.id); if (i >= 0) this.fx.pupGone(this.pups.splice(i, 1)[0]); break; }
      case 'jp': if (p && !p.controlled) this.fx.jump(p); break;
      case 'md': if (this.mode && !this.host) this.mode.apply(ev.d); break;
      case 'ev': if (this.mode && this.mode.event) this.mode.event(ev); break;
      case 'bk': if (this.host && this.mode && this.mode.kickBall) this.mode.kickBall(V(...ev.k), V(...ev.o)); break;
    }
  }
  /** Regrow the floor under a spawn point at once so nobody respawns over a hole. */
  mend(o, r) { for (const b of this.near(o, r)) if (!b.alive && b.timer < 1e8 && b.p.y - b.e.y < o.y) { b.forming = 0; b.alive = true; b.hp = b.max; b.col.setEnabled(true); this.dead.delete(b); this.fx.formed(b); for (const d of this.debris.filter((x) => x.b === b)) this.dropDebris(d); } }
  wait(s, f) { this.later.push([this.time + s, f]); }
  add(e) { if (this.flat) flatten(e, 1); this.effects.push(e); this.fx.attach(e); return e; }
  step(dt = 1 / 60) {
    this.time += dt; if (this.live) this.t += dt; if (this.navJob && this.navJob.work(this.navMs || 5)) { this.nav = this.navJob; this.navJob = null; }
    for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i][0] <= this.time) this.later.splice(i, 1)[0][1]();
    this.stepMovers(dt); stepFires(this, dt); if (this.map.lifts) stepLifts(this, dt); if (this.map.zones) stepZones(this, dt);
    for (const p of this.players) { if (p.brain && (this.live || this.sandbox)) p.brain.update(dt); this.cur = p; if (this.flat) { snap(p); p.step(dt); hold(p); } else p.step(dt); }
    this.minions.length = 0; for (const e of this.effects) if (e.units) for (const u of e.units) if (u.hp > 0) this.minions.push(u);
    for (let i = this.effects.length - 1; i >= 0; i--) { const e = this.effects[i]; e.t += dt; this.cur = e.p; this.curEl = e.a && e.a.el; if (!e.dead) { e.update(dt); if (this.flat) flatten(e); } this.curEl = null; if (e.dead || e.t > e.life) { e.dead = true; if (e.finish) e.finish(); this.fx.detach(e); this.effects.splice(i, 1); } }
    this.cur = null; this.stepBlocks(dt);
    if (this.host) this.hostStep(dt);
    if (this.mode) this.mode.tick(dt); stepPowers(this, dt);
    this.phys.step(this.queue, this.hooks);
    for (const p of this.players) { p.post(dt); if (this.flat && !p.rag) hold(p); }
  }
  hostStep(dt) {
    for (const q of this.players) {
      if (q.hp <= 0 || q.out) continue;
      for (const k in HOT) if (q.st[k]) { q.dot = (q.dot || 0) + HOT[k][0] * dt; }
      if (q.dot >= 1.5 && (this.live || this.sandbox)) { const d = q.dot * (this.mode && this.mode.dmgScale !== undefined ? this.mode.dmgScale : 1), cold = q.cold; q.dot = 0; q.hp = Math.max(0, q.hp - d); this.emit({ t: 'h', f: -1, to: q.id, hp: +q.hp.toFixed(1), d: +d.toFixed(1), k: [0, 0, 0], s: [], el: q.st.burn ? 'fire' : q.st.poison ? 'poison' : q.cold ? 'ice' : 'blood', c: 0, dot: 1 }); if (cold) q.cold = 0; if (q.hp <= 0) this.ko(q, null); }
      if (q.pos.y < this.map.killY || this.map.deep && this.mode && this.mode.course && this.fallen(q)) { this.fx.splash && this.fx.splash(q.pos); this.ko(q, null, 'fell'); }
    }
  }
  /** On long downhill tracks a fall ends as soon as you are far below the road. */
  fallen(q) { const C = this.map.checks, i = Math.max(0, (q.cp || 0) - 1); return q.pos.y < Math.min(C[i].y, C[Math.min(C.length - 1, i + 2)].y) - this.map.deep; }
  free() { for (const e of this.effects) this.fx.detach(e); this.effects = []; this.phys.free(); if (this.queue) this.queue.free(); }
}
