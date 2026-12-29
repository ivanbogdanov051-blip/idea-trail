// Computer players: path over the walk grid, chase the mode's goal, fight when it helps.
import { V, clamp, wrap, fwd, damp, dampA } from './util.js';
import { G } from './groups.js';
import { flierOf } from './flight.js';
import { wanted } from './powers.js';
import { botSide } from './flat.js';
const t1 = V();
/** How far each kind of travel takes a bot: nearest, furthest, steepest climb. */
const REACH = { glide: [11, 46, -0.02], rail: [10, 46, 0.35], jetpack: [10, 42, 0.5], board: [12, 60, 0.05], swing: [12, 28, 0.15], zip: [9, 40, 0.9], portal: [7, 26, 0.9], pearl: [8, 22, 0.35], cannon: [14, 25.5, 0], cyclone: [10, 45, 0.1], grapple: [7, 30, 0.9] };
export class Bot {
  constructor(w, p) { this.w = w; this.p = p; this.path = null; this.k = 0; this.think = Math.random() * 0.3; this.repath = 0; this.stuck = 0; this.side = Math.random() < 0.5 ? 1 : -1; this.fireT = 1.2 + Math.random() * 1.5; this.hold = null; this.last = V(); this.wob = Math.random() * 9; this.punch = 0; }
  update(dt) {
    const p = this.p, w = this.w, I = p.in; I.jump = false; I.punch = false; I.block = false; if (p.hp <= 0 || p.rag || !w.nav) { I.x = I.z = 0; I.ab.fill(false); this.path = null; return; }
    if (p.held || p.drv || p.mv && p.mv.grab) { I.x = I.z = 0; I.ab.fill(false); this.hold = null; this.path = null; return; } if (this.pHold > 0) { this.pHold -= dt; I.punch = true; }
    this.wob += dt; this.think -= dt; this.repath -= dt; this.fireT -= dt; this.punch -= dt;
    const goal = (w.mode && w.mode.goalFor && w.mode.goalFor(p)) || {}; const foes = w.enemies(p).filter((q) => !q.st.invis).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)); let foe = goal.who !== undefined ? w.players[goal.who] : foes[0]; if (foe && foe.hp <= 0) foe = foes[0];
    if (this.think <= 0) { this.think = 0.25 + Math.random() * 0.15; this.plan(goal, foe, foes); }
    // aim
    const tgt = goal.ball ? null : foe, D = tgt ? tgt.pos.distanceTo(p.pos) : 99; if (tgt && D < 26) { t1.copy(tgt.pos).addScaledVector(tgt.vel, Math.min(0.35, D / 40)).sub(p.pos); const err = (1 - p.skill) * 0.22; p.aimYaw = dampA(p.aimYaw, Math.atan2(t1.x, t1.z) + Math.sin(this.wob * 1.7) * err, 9, dt); p.aimPitch = damp(p.aimPitch, Math.atan2(t1.y, Math.hypot(t1.x, t1.z)) + Math.cos(this.wob * 1.3) * err * 0.4, 8, dt); } else { p.aimYaw = dampA(p.aimYaw, Math.atan2(I.x, I.z) || p.yaw, 6, dt); p.aimPitch = damp(p.aimPitch, 0, 5, dt); }
    if (goal.smash && this.toy) { const b = this.toy; if (b.p.distanceTo(p.pos) < 7) { p.aimYaw = Math.atan2(b.p.x - p.pos.x, b.p.z - p.pos.z); p.aimPitch = clamp(Math.atan2(b.p.y - p.pos.y - 1.4, Math.hypot(b.p.x - p.pos.x, b.p.z - p.pos.z)), -0.6, 0.8); } }
    this.steer(dt, goal, foe, D); this.wing(goal); if (w.flat) botSide(this, foe, D); this.fight(dt, goal, foe, D); this.guard(dt, goal, foes);
  }
  /** Sees a swing or a shot coming and, if quick enough, raises the guard towards it. */
  guard(dt, goal, foes) {
    const p = this.p, w = this.w, I = p.in; if (this.blkT > 0) { this.blkT -= dt; const q = this.blkAt; if (!q || p.guard < 14 || this.hold) { this.blkT = 0; return; } p.aimYaw = Math.atan2(q.x - p.pos.x, q.z - p.pos.z); if ((this.blkD -= dt) <= 0) { I.block = true; I.punch = false; I.jump = false; I.ab.fill(false); } return; }
    if (p.guard < 40 || goal.flee || this.hold || p.mv || !p.ground) return; let at = null, key = null;
    for (const q of foes) { const d = q.pos.distanceTo(p.pos); if (d > 3.4) break; if (q.anim.face && q.anim.t < 0.16 && q.anim !== this.seen) { at = q.pos; key = q.anim; break; } }
    if (!at) for (const e of w.effects) { if (e.kind !== 'proj' || !e.vel || !e.p || !w.foe(p, e.p) || e === this.seen || e.dodge && e.dodge[p.id]) continue; t1.copy(p.pos).setY(p.pos.y + 1).sub(e.pos); const L = t1.length(), v = e.vel.length() || 1; if (L > 8 || L / v > 0.45 || t1.dot(e.vel) / (L * v) < 0.93) continue; (e.dodge ||= {})[p.id] = 1; at = e.p.pos; key = e; break; }
    if (!at) return; this.seen = key; if (Math.random() > 0.08 + p.skill * 0.42) return; this.blkAt = at; this.blkD = Math.random() * 0.22 * (1.25 - p.skill); this.blkT = this.blkD + 0.35 + Math.random() * 0.4;
  }
  plan(goal, foe, foes) {
    const w = this.w, p = this.p; let at = null, r = 1; this.mode = 'go';
    if (goal.course && p.mv && p.mv.type === 'trip' && this.air) return;
    if (goal.course) { const C = w.map.checks, c = C[Math.min(p.cp, C.length - 1)]; at = c; if (p.cp >= C.length - 1 && w.map.top) at = { x: 0, y: w.map.top, z: 0 }; r = 0.8; }
    else if (goal.smash) { let b = this.toy; if (!b || !b.alive || Math.random() < 0.04) { let s = 1e9; for (const q of w.blocks) { if (!q.pts || !q.alive || q.p.y > p.pos.y + 4) continue; const d = q.p.distanceTo(p.pos) - q.pts + ((q.id * 7 + p.id * 13) % 11) * 0.5; if (d < s) { s = d; b = q; } } this.toy = b && b.alive ? b : null; } if (this.toy) { at = { x: b.p.x, y: 0, z: b.p.z }; const d = Math.hypot(b.p.x - p.pos.x, b.p.z - p.pos.z); if (d < 3.4) { this.mode = 'direct'; this.direct = d > 1.7 ? b.p : p.pos; } } else if (foe) at = foe.pos; }
    else if (goal.at) { at = goal.at; r = goal.at.r || 1; if ((goal.hold || goal.fight) && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < Math.max(1.6, r * 0.7) && Math.abs(p.pos.y - at.y) < 1.5) { if (foe && foe.pos.distanceTo(p.pos) < (goal.fight ? 9 : 5)) { at = foe.pos; this.mode = 'melee'; } else { this.mode = 'idle'; } } }
    else if (goal.flee) { const from = goal.from !== undefined ? w.players[goal.from] : foe; if (from && from.pos.distanceTo(p.pos) < 15) { if (!this.fleeTo || this.repath <= 0 && (this.repath = 1.6)) { let b = null, bs = -1e9; const N = w.nav.nodes; for (let i = 0; i < 26; i++) { const n = N[Math.floor(Math.random() * N.length)]; if (!n.block.alive || n.y < -1 && w.map.killY > -12) continue; const s = Math.hypot(n.x - from.pos.x, n.z - from.pos.z) - Math.hypot(n.x - p.pos.x, n.z - p.pos.z) * 0.55; if (s > bs) { bs = s; b = n; } } this.fleeTo = b; } at = this.fleeTo; } else this.mode = 'idle'; }
    else if (goal.wander) { if (!this.wTo || Math.hypot(p.pos.x - this.wTo.x, p.pos.z - this.wTo.z) < 1.3 || this.repath <= 0) { this.repath = 1.5; let best = null, bs = -1e9; const n0 = w.nav.nearest(p.pos, 3); if (n0) for (let i = 0; i < 18; i++) { const N = w.nav.nodes[Math.floor(Math.random() * w.nav.nodes.length)]; if (!N.block.alive || Math.abs(N.y - n0.y) > 1.5) continue; const d = Math.hypot(N.x - p.pos.x, N.z - p.pos.z); if (d < 3 || d > 11) continue; let s = Math.random() * 4; for (const b of N.block.nb) if (b.alive) s += 1; if (s > bs) { bs = s; best = N; } } this.wTo = best || this.wTo; } at = this.wTo; }
    else if (goal.ball) { const b = w.mode.ballPos(), Z = goal.ball * w.map.goalZ, dx = b.x, dz = b.z - Z, L = Math.hypot(dx, dz) || 1; const side = this.p.id % 4 > 1 && Math.abs(b.z - Z) < 18 ? 1 : 1; at = { x: b.x + dx / L * 1.9 * side, y: 0, z: b.z + dz / L * 1.9 }; const toBall = Math.hypot(b.x - p.pos.x, b.z - p.pos.z), beh = (p.pos.x - b.x) * dx / L + (p.pos.z - b.z) * dz / L; if (beh > 0.7 && toBall < 3.4) { this.direct = { x: b.x - dx / L * 2, z: b.z - dz / L * 2 }; this.mode = 'direct'; p.aimYaw = Math.atan2(-dx, -dz); return; } at.x = clamp(at.x, -13, 13); if (beh < 0) at.x += (p.pos.x > b.x ? 1 : -1) * 2.2; }
    else if (foe) { at = foe.pos; r = 1.4; const mel = !this.p.specs.some((s) => s.style === 'ranged'); this.mode = foe.pos.distanceTo(p.pos) < (mel ? 3 : 8) && Math.abs(foe.pos.y - p.pos.y) < 1.4 ? 'melee' : 'go'; if (goal.chase && foe.pos.distanceTo(p.pos) < 3) { this.mode = 'direct'; this.direct = foe.pos; } }
    if (!goal.flee && !goal.ball && !(goal.hold && this.mode === 'idle') && this.mode !== 'direct') { const u = wanted(w, p, goal.course ? 4.5 : 10); if (u && !(this.mode === 'melee' && p.hp > 60 && foe && foe.pos.distanceTo(p.pos) < 3)) { at = u; r = 0.3; this.mode = 'go'; } }
    this.at = at; this.r = r; if (!at || this.mode !== 'go') { if (this.mode === 'melee') this.path = null; return; }
    const from = w.nav.nearest(p.pos, 3), to = w.nav.nearest(at, 4); if (!from || !to || !p.ground && this.path) return; if (this.path && this.path.goal === to.i && this.stuck < 1.1 && this.k < this.path.length) return;
    const P = w.nav.path(from, to, w.map.big ? { max: 2200 } : undefined); this.path = P; this.k = P && P.length > 1 ? 1 : 0; if (P) P.goal = to.i; this.stuck = 0;
  }
  steer(dt, goal, foe, D) {
    const p = this.p, w = this.w, I = p.in; let tx = null, tz = null, jump = false;
    if (this.air) { if (p.mv && p.mv.type === 'trip' || (this.air.t -= dt) > 0) return this.sail(); this.air = null; this.path = null; this.think = 0; }
    if (this.mode === 'idle') { I.x = Math.sin(this.wob * 0.7) * 0.25; I.z = Math.cos(this.wob * 0.9) * 0.25; if (!this.safe(I.x, I.z)) I.x = I.z = 0; return; }
    if (this.mode === 'direct' && this.direct) { tx = this.direct.x; tz = this.direct.z; }
    else if (this.mode === 'melee' && foe) { const mel = !p.specs.some((s) => s.style === 'ranged' && p.cd[p.specs.indexOf(s)] < 1.5), want = mel ? 1.2 : 6, a = Math.atan2(p.pos.x - foe.pos.x, p.pos.z - foe.pos.z) + this.side * 0.6; if (Math.random() < dt * 0.5) this.side *= -1; tx = foe.pos.x + Math.sin(a) * want; tz = foe.pos.z + Math.cos(a) * want; if (Math.random() < dt * 0.35) jump = true; }
    else if (this.path && this.k < this.path.length) {
      if (p.ground) { for (let j = Math.min(this.path.length - 1, this.k + 12); j > this.k; j--) { const q = this.path[j]; if (Math.abs(q.y - p.pos.y) < 1.5 && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 1.4) { this.k = j; this.stuck = 0; break; } } } // carried past some steps: go on from here, never turn back
      let n = this.path[this.k], d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z); const nn = this.path[this.k + 1];
      if (d < (n.ty === 1 ? 0.75 : 0.6) && Math.abs(n.y - p.pos.y) < 1.3 && (p.ground || n.ty === 0) || nn && nn.ty === 0 && n.ty === 0 && Math.hypot(nn.x - p.pos.x, nn.z - p.pos.z) < 1 && p.ground) { this.k++; n = this.path[this.k]; this.stuck = 0; if (!n) { this.path = null; return; } }
      tx = n.x; tz = n.z; const node = w.nav.nodes[n.i]; if (p.ground && n.ty === 0) { const v = Math.hypot(p.vel.x, p.vel.z); if (v > 6.5) { let j = this.k; const m = Math.min(this.path.length - 1, this.k + Math.min(5, Math.floor(v / 2.6))); while (j < m && this.path[j + 1].ty === 0 && w.nav.nodes[this.path[j + 1].i].block.alive) j++; tx = this.path[j].x; tz = this.path[j].z; } } // at speed, look further ahead
      if (!node.block.alive) { this.path = null; I.x = I.z = 0; return; } d = Math.hypot(tx - p.pos.x, tz - p.pos.z);
      if (n.ty === 1 && p.ground && !this.waitHazard(n)) { const pr = this.path[this.k - 1], run = pr ? Math.hypot(pr.x - p.pos.x, pr.z - p.pos.z) : 0; const dir = Math.hypot(p.vel.x, p.vel.z) > 3 ? (p.vel.x * (tx - p.pos.x) + p.vel.z * (tz - p.pos.z)) / (d * Math.hypot(p.vel.x, p.vel.z)) : 0; if (dir > 0.9 || d < 2 || run > 0.9) jump = true; } else if (n.ty === 1 && p.ground) { I.x = I.z = 0; return; }
      if (n.y - p.pos.y > 0.7 && d < 1.3 && p.ground) jump = true;
      if (n.ty === 0 && this.waitHazard(n)) { I.x = I.z = 0; return; }
      const moved = Math.hypot(p.pos.x - this.last.x, p.pos.z - this.last.z); this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 0.4) { if (moved < 0.5) { this.stuck += 0.4; if (this.stuck > 0.7) jump = true; if (this.stuck > 2.4) { this.path = null; this.stuck = 0; } } else this.stuck = Math.max(0, this.stuck - 0.2); this.last.copy(p.pos); this.stuckT = 0; }
      if (this.bar(dt)) jump = true;
    } else if (this.at) { tx = this.at.x; tz = this.at.z; if (Math.hypot(tx - p.pos.x, tz - p.pos.z) < this.r * 0.7) { I.x = I.z = 0; return; } if (p.ground && !this.safe(tx - p.pos.x, tz - p.pos.z)) { I.x = I.z = 0; return; } }
    if (tx === null) { I.x = I.z = 0; return; }
    let dx = tx - p.pos.x, dz = tz - p.pos.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const slow = !p.ground && this.path && L < 1.2 ? Math.min(1, L / 0.9) : 1;
    if (w.flat) { dx = Math.abs(tx - p.pos.x) > 0.06 ? Math.sign(tx - p.pos.x) : 0; dz = 0; if ((this.mode === 'melee' || this.mode === 'direct') && p.ground && dx && !this.safe(dx, 0)) dx = 0; }
    else if ((this.mode === 'melee' || this.mode === 'direct') && p.ground && !this.safe(dx, dz)) { const s = this.side; [dx, dz] = [dz * s, -dx * s]; if (!this.safe(dx, dz)) { dx = -dx; dz = -dz; if (!this.safe(dx, dz)) dx = dz = 0; } }
    const f = p.ground && L > 1 && w.ray({ x: p.pos.x, y: p.pos.y + 0.6, z: p.pos.z }, { x: dx, y: 0, z: dz }, 0.9, G.qStatic); if (f && Math.abs(f.n.y) < 0.4) { jump = jump || !w.ray({ x: p.pos.x, y: p.pos.y + 2.4, z: p.pos.z }, { x: dx, y: 0, z: dz }, 1, G.qStatic); if (!jump && !w.flat) { dx += f.n.z * this.side; dz -= f.n.x * this.side; } }
    // sliding fast over ice: brake against sideways drift
    const v = p.floor && p.floor.block && p.floor.block.mat === 'ice' ? 0.12 : 0; if (v) { const along = p.vel.x * dx + p.vel.z * dz, sx = p.vel.x - dx * along, sz = p.vel.z - dz * along; dx -= sx * v; dz -= sz * v; }
    const q = Math.hypot(dx, dz) || 1; I.x = dx / q * slow; I.z = dz / q * slow; I.jump = jump;
  }
  /** With wings, a jetpack or plain flight: catch yourself when there is nothing below, and take the straight way to the next checkpoint. */
  wing(goal) {
    const p = this.p, w = this.w, I = p.in, id = flierOf(p); if (!id || id === 'board' || id === 'cyclone' || p.mv) return; const up = id !== 'glide' || this.wob * 2.6 % 1 < 0.4;
    if (goal.course) { const C = w.map.checks, c = C[Math.min(p.cp, C.length - 1)], dx = c.x - p.pos.x, dz = c.z - p.pos.z, d = Math.hypot(dx, dz) || 1, o = { x: p.pos.x, y: p.pos.y + 1, z: p.pos.z }, dy = c.y + 1.6 - o.y, L = Math.hypot(d, dy), h = w.ray(o, { x: dx / L, y: dy / L, z: dz / L }, Math.max(0.1, L - 1), G.qStatic); if (!h || h.d > 3 || p.flyM) { const k = d < 1.5 ? d / 1.5 : 1; I.x = dx / d * k; I.z = dz / d * k; p.aimYaw = Math.atan2(dx, dz); p.aimPitch = 0; const wall = h && h.d < 5; I.block = d < 2.5 && p.pos.y > c.y + 2.5 && !!p.flyM; I.jump = !I.block && (p.ground || p.pos.y < c.y + (d > 3 ? 1.2 : 0.2) || !!wall) && (p.ground || up); return; } }
    if (!p.ground && p.vel.y < -1.5 && !w.ray({ x: p.pos.x, y: p.pos.y + 0.5, z: p.pos.z }, { x: 0, y: -1, z: 0 }, 5, G.qStatic)) I.jump = up;
  }
  safe(dx, dz) { const p = this.p, L = Math.hypot(dx, dz) || 1, s = 1.1 + Math.hypot(p.vel.x, p.vel.z) * 0.16; return !!this.w.ray({ x: p.pos.x + dx / L * s, y: p.pos.y + 0.8, z: p.pos.z + dz / L * s }, { x: 0, y: -1, z: 0 }, 3.6, G.qStatic); }
  /** Hold back while a swinging log or hammer is over the next step. */
  waitHazard(n) { if ((this.wh = (this.wh || 0)) > 3.5) { this.wh -= 0.004; return false; } for (const o of this.w.movers) { if (o.kind !== 'swing') continue; const dx = n.x - o.pos.x, dz = n.z - o.pos.z; if (Math.hypot(dx, dz) > 2.2 || n.y > o.pos.y) continue; const here = Math.hypot(this.p.pos.x - o.pos.x, this.p.pos.z - o.pos.z); if (here < 1.35) continue; const a = (this.w.time + 0.25) * o.rate * 6.283 + (o.phase || 0) * 6.283, s = Math.abs(Math.sin(a)) * (o.arc || 1), out = Math.sin(a) * Math.cos(a) > 0; if (s < 0.42 || !out && s < 0.8) { this.wh += 1 / 60; return true; } } this.wh = 0; return false; }
  bar(dt) { const p = this.p; for (const o of this.w.movers) { if (o.kind !== 'spin' || Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) > 5.6 || Math.abs(o.pos.y - p.pos.y - 0.7) > 1.2) continue; const a = this.w.time * o.rate * 6.283 + (o.phase || 0) * 6.283, me = Math.atan2(-(p.pos.z - o.pos.z), p.pos.x - o.pos.x), w = o.rate * 6.283; let d = wrap(me - a); d = ((d % Math.PI) + Math.PI) % Math.PI; if (w < 0) d = Math.PI - d; if (d / Math.abs(w) < 0.24) return true; } return false; }
  fight(dt, goal, foe, D) {
    const p = this.p, w = this.w, I = p.in; if (this.hold) { this.hold.t -= dt; if (this.hold.t <= 0) { I.ab[this.hold.i] = false; this.hold = null; } return; } for (let i = 0; i < p.specs.length; i++) I.ab[i] = false;
    if (goal.ball) { const b = w.mode.ballPos(), d = b.distanceTo(p.pos); if (d < 2.6 && this.punch <= 0 && this.mode === 'direct') { I.punch = true; this.punch = 0.5; } if (this.fireT <= 0 && d < 5 && this.mode === 'direct') return this.use(['melee', 'ranged', 'move'], 4); if (this.fireT > 0 || D > 9) return; }
    if (goal.smash && this.toy) { const d = Math.hypot(this.toy.p.x - p.pos.x, this.toy.p.z - p.pos.z); if (d < 2.2 && this.punch <= 0) { I.punch = true; this.punch = 0.45; } if (this.fireT <= 0 && d < 6 && this.use(d < 3 ? ['melee', 'ranged', 'support', 'move'] : ['ranged', 'melee'], 3)) return; if (this.fireT <= 0) this.fireT = 0.25; if (D > 2.5) return; }
    const flee = goal.flee, calm = goal.course || goal.run || goal.wander || flee; if (!flee && foe && D < 1.9 && this.punch <= 0 && Math.abs(foe.pos.y - p.pos.y) < 1.3) { I.punch = true; this.punch = (calm ? 1.1 : 0.42) + (1 - p.skill) * 0.4; if (p.mods.charge && Math.random() < 0.6) { this.pHold = 0.3 + Math.random() * 0.7; this.punch += this.pHold; } }
    if (this.fireT > 0 || this.pHold > 0) return; const sight = foe && D < 24 && !w.ray(p.eye(), t1.copy(foe.pos).setY(foe.pos.y + 0.9).sub(p.eye()).normalize(), Math.max(0.1, D - 0.6), G.qStatic);
    if ((goal.course || goal.run) && p.ground && !p.mv && this.launch(goal)) return; if (goal.clear && this.clearWay(foe, D)) return;
    if (calm) { const n = this.path && this.path[this.k]; if (p.ground && n && n.ty === 0 && this.straight() > 6 && this.use(['move'], D)) return; if (sight && D < 14 && !flee) this.use(['ranged', 'support'], D); else if (flee && foe && D < 7) this.use(['ranged', 'support', 'move'], D); return; }
    if (p.hp < 45 && this.use(['support'], D)) return; if (!foe) return; if (sight && D < 3.6 && this.use(['melee', 'support', 'ranged', 'move'], D)) return; if (sight && this.use(['ranged', D < 9 ? 'move' : 'none', D < 7 ? 'support' : 'none', D < 6 ? 'melee' : 'none'], D)) return; this.fireT = 0.25;
  }
  /** Looks for a checkpoint further on that one of its travel abilities can reach directly, aims and goes. */
  launch(goal) {
    const p = this.p, w = this.w, C = w.map.checks, L = goal.run ? [w.mode.goalFor(p).at] : [2, 1, 0].map((k) => C[p.cp + k]).filter(Boolean);
    for (let i = 0; i < p.specs.length; i++) {
      const s = p.specs[i], m = s.moves[0], id = m && m.m === 'trip' ? m.tid : s.acts.some((a) => a.k === 'grapple') ? 'grapple' : null, R = REACH[id]; if (!R || p.cd[i] > 0 || s.trigger !== 'press') continue;
      for (const c of L) {
        if (!c) continue; const dx = c.x - p.pos.x, dz = c.z - p.pos.z, d = Math.hypot(dx, dz), dy = c.y - p.pos.y; if (d < R[0] || d > R[1] || dy > d * R[2] + 1.5) continue; const o = p.eye(), to = V(c.x, c.y + (['zip', 'portal', 'grapple'].includes(id) ? 0.3 : 1.5), c.z).sub(o), len = to.length(); to.divideScalar(len); if (w.ray(o, to, len - (id === 'grapple' ? 5 : 1.5), G.qStatic)) continue;
        p.aimYaw = p.yaw = Math.atan2(dx, dz); p.aimPitch = Math.asin(clamp(to.y, -0.95, 0.95)); if (id === 'pearl') p.aimPitch = clamp(dy / d + d * 0.0155 - 0.19, -0.5, 0.9); if (id === 'cannon') p.aimPitch = (Math.PI - Math.asin(clamp(d / 26, 0, 1))) / 2 - 0.36; p.in.x = dx / d; p.in.z = dz / d; p.in.ab[i] = true; this.hold = { i, t: 0.05 }; this.fireT = 0.6 + Math.random() * (1.4 - p.skill); this.air = m ? { c, id, t: 0.35 } : null; return true;
      }
    } return false;
  }
  /** Steering while a travel ability carries it. */
  sail() {
    const p = this.p, I = p.in, c = this.air.c, id = this.air.id, dx = c.x - p.pos.x, dz = c.z - p.pos.z, d = Math.hypot(dx, dz) || 1, dy = c.y - p.pos.y, slow = d < 1 ? d : 1; I.x = dx / d * slow; I.z = dz / d * slow; p.aimYaw = Math.atan2(dx, dz);
    if (id === 'jetpack') I.jump = dy > -1.6 && d > 2; else if (id === 'glide') { p.aimPitch = clamp(Math.atan2(dy + 1, d) * 0.9, -0.7, 0.3); I.jump = d < 2.4 && !(p.mv && p.mv.pj); } else if (id === 'rail') { p.aimPitch = clamp((dy + 1.2) / Math.max(4, d), -0.7, 0.7); I.jump = d < 2 && dy < 0 && !(p.mv && p.mv.pj); }
  }
  /** Something breakable is in the way: hit it. */
  clearWay(foe, D) { const p = this.p, w = this.w, C = w.map.checks, c = C[Math.min(p.cp, C.length - 1)], dx = c.x - p.pos.x, dz = c.z - p.pos.z, d = Math.hypot(dx, dz) || 1, h = w.ray({ x: p.pos.x, y: p.pos.y + 1, z: p.pos.z }, { x: dx / d, y: 0, z: dz / d }, 6, G.qStatic); if (!h || !h.o.block || h.o.block.lock || h.d > d) return false; const near = h.d < 3; if (!near && !p.specs.some((s, i) => s.style === 'ranged' && p.cd[i] <= 0)) return false; const yaw = p.aimYaw; p.aimYaw = Math.atan2(dx, dz); p.aimPitch = 0; if (this.use(near ? ['melee', 'ranged'] : ['ranged'], D)) return true; p.aimYaw = yaw; return false; }
  straight() { if (!this.path) return 0; const p = this.p, a = Math.atan2(this.path[this.k].x - p.pos.x, this.path[this.k].z - p.pos.z); let d = 0, x = p.pos.x, z = p.pos.z; for (let i = this.k; i < this.path.length; i++) { const n = this.path[i]; if (n.ty || Math.abs(wrap(Math.atan2(n.x - p.pos.x, n.z - p.pos.z) - a)) > 0.3) break; d += Math.hypot(n.x - x, n.z - z); x = n.x; z = n.z; } return d; }
  use(styles, D) {
    const p = this.p, c = []; p.specs.forEach((s, i) => { if (p.cd[i] <= 0 && ['press', 'charge', 'toggle'].includes(s.trigger) && styles.includes(s.style) && !(D > 8.5 && s.acts.some((a) => a.form === 'drive' || a.form === 'hurl')) && !(s.starter === 'blink' && D > 15) && !(s.starter === 'bridge') && !(s.trigger === 'toggle' && p.toggled && p.toggled[i])) { if (s.moves.length && s.style !== 'move') { const a = fwd(p.aimYaw); if (!this.safe(a.x * 3, a.z * 3)) return; } c.push([styles.indexOf(s.style), i, s]); } }); if (!c.length) return false; c.sort((a, b) => a[0] - b[0]); const [, i, s] = c[0];
    if (s.style === 'move' && !s.acts.some((a) => a.k === 'grapple')) p.aimYaw = Math.atan2(p.in.x, p.in.z) || p.aimYaw; p.in.ab[i] = true; this.hold = { i, t: s.trigger === 'charge' || p.mods.charge && s.style === 'melee' && !s.moves.length ? 0.5 + Math.random() * 0.8 : 0.05 }; this.fireT = 0.7 + Math.random() * 1.5 * (1.5 - p.skill); return true;
  }
}
