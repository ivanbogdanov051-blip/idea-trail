// Computer players: path over the walk grid, chase the mode's goal, fight when it helps.
import { V, clamp, wrap, fwd, damp, dampA } from './util.js';
import { G } from './groups.js';
const t1 = V();
export class Bot {
  constructor(w, p) { this.w = w; this.p = p; this.path = null; this.k = 0; this.think = Math.random() * 0.3; this.repath = 0; this.stuck = 0; this.side = Math.random() < 0.5 ? 1 : -1; this.fireT = 1.2 + Math.random() * 1.5; this.hold = null; this.last = V(); this.wob = Math.random() * 9; this.punch = 0; }
  update(dt) {
    const p = this.p, w = this.w, I = p.in; I.jump = false; I.punch = false; I.block = false; if (p.hp <= 0 || p.rag || !w.nav) { I.x = I.z = 0; I.ab.fill(false); this.path = null; return; }
    this.wob += dt; this.think -= dt; this.repath -= dt; this.fireT -= dt; this.punch -= dt;
    const goal = (w.mode && w.mode.goalFor && w.mode.goalFor(p)) || {}; const foes = w.enemies(p).filter((q) => !q.st.invis).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)); let foe = goal.who !== undefined ? w.players[goal.who] : foes[0]; if (foe && foe.hp <= 0) foe = foes[0];
    if (this.think <= 0) { this.think = 0.25 + Math.random() * 0.15; this.plan(goal, foe, foes); }
    // aim
    const tgt = goal.ball ? null : foe, D = tgt ? tgt.pos.distanceTo(p.pos) : 99; if (tgt && D < 26) { t1.copy(tgt.pos).addScaledVector(tgt.vel, Math.min(0.35, D / 40)).sub(p.pos); const err = (1 - p.skill) * 0.22; p.aimYaw = dampA(p.aimYaw, Math.atan2(t1.x, t1.z) + Math.sin(this.wob * 1.7) * err, 9, dt); p.aimPitch = damp(p.aimPitch, Math.atan2(t1.y, Math.hypot(t1.x, t1.z)) + Math.cos(this.wob * 1.3) * err * 0.4, 8, dt); } else { p.aimYaw = dampA(p.aimYaw, Math.atan2(I.x, I.z) || p.yaw, 6, dt); p.aimPitch = damp(p.aimPitch, 0, 5, dt); }
    if (goal.smash && this.toy) { const b = this.toy; if (b.p.distanceTo(p.pos) < 7) { p.aimYaw = Math.atan2(b.p.x - p.pos.x, b.p.z - p.pos.z); p.aimPitch = clamp(Math.atan2(b.p.y - p.pos.y - 1.4, Math.hypot(b.p.x - p.pos.x, b.p.z - p.pos.z)), -0.6, 0.8); } }
    this.steer(dt, goal, foe, D); this.fight(dt, goal, foe, D); this.guard(dt, goal, foes);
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
    if (goal.course) { const C = w.map.checks, c = C[Math.min(p.cp, C.length - 1)]; at = c; if (p.cp >= C.length - 1 && w.map.top) at = { x: 0, y: w.map.top, z: 0 }; r = 0.8; }
    else if (goal.smash) { let b = this.toy; if (!b || !b.alive || Math.random() < 0.04) { let s = 1e9; for (const q of w.blocks) { if (!q.pts || !q.alive || q.p.y > p.pos.y + 4) continue; const d = q.p.distanceTo(p.pos) - q.pts + ((q.id * 7 + p.id * 13) % 11) * 0.5; if (d < s) { s = d; b = q; } } this.toy = b && b.alive ? b : null; } if (this.toy) { at = { x: b.p.x, y: 0, z: b.p.z }; const d = Math.hypot(b.p.x - p.pos.x, b.p.z - p.pos.z); if (d < 3.4) { this.mode = 'direct'; this.direct = d > 1.7 ? b.p : p.pos; } } else if (foe) at = foe.pos; }
    else if (goal.at) { at = goal.at; r = goal.at.r || 1; if ((goal.hold || goal.fight) && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < Math.max(1.6, r * 0.7) && Math.abs(p.pos.y - at.y) < 1.5) { if (foe && foe.pos.distanceTo(p.pos) < (goal.fight ? 9 : 5)) { at = foe.pos; this.mode = 'melee'; } else { this.mode = 'idle'; } } }
    else if (goal.flee) { const from = goal.from !== undefined ? w.players[goal.from] : foe; if (from && from.pos.distanceTo(p.pos) < 15) { if (!this.fleeTo || this.repath <= 0 && (this.repath = 1.6)) { let b = null, bs = -1e9; const N = w.nav.nodes; for (let i = 0; i < 26; i++) { const n = N[Math.floor(Math.random() * N.length)]; if (!n.block.alive || n.y < -1 && w.map.killY > -12) continue; const s = Math.hypot(n.x - from.pos.x, n.z - from.pos.z) - Math.hypot(n.x - p.pos.x, n.z - p.pos.z) * 0.55; if (s > bs) { bs = s; b = n; } } this.fleeTo = b; } at = this.fleeTo; } else this.mode = 'idle'; }
    else if (goal.wander) { if (!this.wTo || Math.hypot(p.pos.x - this.wTo.x, p.pos.z - this.wTo.z) < 1.3 || this.repath <= 0) { this.repath = 1.5; let best = null, bs = -1e9; const n0 = w.nav.nearest(p.pos, 3); if (n0) for (let i = 0; i < 18; i++) { const N = w.nav.nodes[Math.floor(Math.random() * w.nav.nodes.length)]; if (!N.block.alive || Math.abs(N.y - n0.y) > 1.5) continue; const d = Math.hypot(N.x - p.pos.x, N.z - p.pos.z); if (d < 3 || d > 11) continue; let s = Math.random() * 4; for (const b of N.block.nb) if (b.alive) s += 1; if (s > bs) { bs = s; best = N; } } this.wTo = best || this.wTo; } at = this.wTo; }
    else if (goal.ball) { const b = w.mode.ballPos(), Z = goal.ball * w.map.goalZ, dx = b.x, dz = b.z - Z, L = Math.hypot(dx, dz) || 1; const side = this.p.id % 4 > 1 && Math.abs(b.z - Z) < 18 ? 1 : 1; at = { x: b.x + dx / L * 1.9 * side, y: 0, z: b.z + dz / L * 1.9 }; const toBall = Math.hypot(b.x - p.pos.x, b.z - p.pos.z), beh = (p.pos.x - b.x) * dx / L + (p.pos.z - b.z) * dz / L; if (beh > 0.7 && toBall < 3.4) { this.direct = { x: b.x - dx / L * 2, z: b.z - dz / L * 2 }; this.mode = 'direct'; p.aimYaw = Math.atan2(-dx, -dz); return; } at.x = clamp(at.x, -13, 13); if (beh < 0) at.x += (p.pos.x > b.x ? 1 : -1) * 2.2; }
    else if (foe) { at = foe.pos; r = 1.4; const mel = !this.p.specs.some((s) => s.style === 'ranged'); this.mode = foe.pos.distanceTo(p.pos) < (mel ? 3 : 8) && Math.abs(foe.pos.y - p.pos.y) < 1.4 ? 'melee' : 'go'; if (goal.chase && foe.pos.distanceTo(p.pos) < 3) { this.mode = 'direct'; this.direct = foe.pos; } }
    this.at = at; this.r = r; if (!at || this.mode !== 'go') { if (this.mode === 'melee') this.path = null; return; }
    const from = w.nav.nearest(p.pos, 3), to = w.nav.nearest(at, 4); if (!from || !to || !p.ground && this.path) return; if (this.path && this.path.goal === to.i && this.stuck < 1.1 && this.k < this.path.length) return;
    const P = w.nav.path(from, to); this.path = P; this.k = P && P.length > 1 ? 1 : 0; if (P) P.goal = to.i; this.stuck = 0;
  }
  steer(dt, goal, foe, D) {
    const p = this.p, w = this.w, I = p.in; let tx = null, tz = null, jump = false;
    if (this.mode === 'idle') { I.x = Math.sin(this.wob * 0.7) * 0.25; I.z = Math.cos(this.wob * 0.9) * 0.25; if (!this.safe(I.x, I.z)) I.x = I.z = 0; return; }
    if (this.mode === 'direct' && this.direct) { tx = this.direct.x; tz = this.direct.z; }
    else if (this.mode === 'melee' && foe) { const mel = !p.specs.some((s) => s.style === 'ranged' && p.cd[p.specs.indexOf(s)] < 1.5), want = mel ? 1.2 : 6, a = Math.atan2(p.pos.x - foe.pos.x, p.pos.z - foe.pos.z) + this.side * 0.6; if (Math.random() < dt * 0.5) this.side *= -1; tx = foe.pos.x + Math.sin(a) * want; tz = foe.pos.z + Math.cos(a) * want; if (Math.random() < dt * 0.35) jump = true; }
    else if (this.path && this.k < this.path.length) {
      let n = this.path[this.k], d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z); const nn = this.path[this.k + 1];
      if (d < (n.ty === 1 ? 0.75 : 0.6) && Math.abs(n.y - p.pos.y) < 1.3 && (p.ground || n.ty === 0) || nn && nn.ty === 0 && n.ty === 0 && Math.hypot(nn.x - p.pos.x, nn.z - p.pos.z) < 1 && p.ground) { this.k++; n = this.path[this.k]; this.stuck = 0; if (!n) { this.path = null; return; } }
      tx = n.x; tz = n.z; const node = w.nav.nodes[n.i]; if (!node.block.alive) { this.path = null; I.x = I.z = 0; return; } d = Math.hypot(tx - p.pos.x, tz - p.pos.z);
      if (n.ty === 1 && p.ground && !this.waitHazard(n)) { const pr = this.path[this.k - 1], run = pr ? Math.hypot(pr.x - p.pos.x, pr.z - p.pos.z) : 0; const dir = Math.hypot(p.vel.x, p.vel.z) > 3 ? (p.vel.x * (tx - p.pos.x) + p.vel.z * (tz - p.pos.z)) / (d * Math.hypot(p.vel.x, p.vel.z)) : 0; if (dir > 0.9 || d < 2 || run > 0.9) jump = true; } else if (n.ty === 1 && p.ground) { I.x = I.z = 0; return; }
      if (n.y - p.pos.y > 0.7 && d < 1.3 && p.ground) jump = true;
      if (n.ty === 0 && this.waitHazard(n)) { I.x = I.z = 0; return; }
      const moved = Math.hypot(p.pos.x - this.last.x, p.pos.z - this.last.z); this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 0.4) { if (moved < 0.5) { this.stuck += 0.4; if (this.stuck > 0.7) jump = true; if (this.stuck > 2.4) { this.path = null; this.stuck = 0; } } else this.stuck = Math.max(0, this.stuck - 0.2); this.last.copy(p.pos); this.stuckT = 0; }
      if (this.bar(dt)) jump = true;
    } else if (this.at) { tx = this.at.x; tz = this.at.z; if (Math.hypot(tx - p.pos.x, tz - p.pos.z) < this.r * 0.7) { I.x = I.z = 0; return; } if (p.ground && !this.safe(tx - p.pos.x, tz - p.pos.z)) { I.x = I.z = 0; return; } }
    if (tx === null) { I.x = I.z = 0; return; }
    let dx = tx - p.pos.x, dz = tz - p.pos.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const slow = !p.ground && this.path && L < 1.2 ? Math.min(1, L / 0.9) : 1;
    if ((this.mode === 'melee' || this.mode === 'direct') && p.ground && !this.safe(dx, dz)) { const s = this.side; [dx, dz] = [dz * s, -dx * s]; if (!this.safe(dx, dz)) { dx = -dx; dz = -dz; if (!this.safe(dx, dz)) dx = dz = 0; } }
    const f = p.ground && L > 1 && w.ray({ x: p.pos.x, y: p.pos.y + 0.6, z: p.pos.z }, { x: dx, y: 0, z: dz }, 0.9, G.qStatic); if (f && Math.abs(f.n.y) < 0.4) { jump = jump || !w.ray({ x: p.pos.x, y: p.pos.y + 2.4, z: p.pos.z }, { x: dx, y: 0, z: dz }, 1, G.qStatic); if (!jump) { dx += f.n.z * this.side; dz -= f.n.x * this.side; } }
    // sliding fast over ice: brake against sideways drift
    const v = p.floor && p.floor.block && p.floor.block.mat === 'ice' ? 0.12 : 0; if (v) { const along = p.vel.x * dx + p.vel.z * dz, sx = p.vel.x - dx * along, sz = p.vel.z - dz * along; dx -= sx * v; dz -= sz * v; }
    const q = Math.hypot(dx, dz) || 1; I.x = dx / q * slow; I.z = dz / q * slow; I.jump = jump;
  }
  safe(dx, dz) { const p = this.p, L = Math.hypot(dx, dz) || 1, s = 1.1 + Math.hypot(p.vel.x, p.vel.z) * 0.16; return !!this.w.ray({ x: p.pos.x + dx / L * s, y: p.pos.y + 0.8, z: p.pos.z + dz / L * s }, { x: 0, y: -1, z: 0 }, 3.6, G.qStatic); }
  /** Hold back while a swinging log or hammer is over the next step. */
  waitHazard(n) { if ((this.wh = (this.wh || 0)) > 3.5) { this.wh -= 0.004; return false; } for (const o of this.w.movers) { if (o.kind !== 'swing') continue; const dx = n.x - o.pos.x, dz = n.z - o.pos.z; if (Math.hypot(dx, dz) > 2.2 || n.y > o.pos.y) continue; const here = Math.hypot(this.p.pos.x - o.pos.x, this.p.pos.z - o.pos.z); if (here < 1.35) continue; const a = (this.w.time + 0.25) * o.rate * 6.283 + (o.phase || 0) * 6.283, s = Math.abs(Math.sin(a)) * (o.arc || 1), out = Math.sin(a) * Math.cos(a) > 0; if (s < 0.42 || !out && s < 0.8) { this.wh += 1 / 60; return true; } } this.wh = 0; return false; }
  bar(dt) { const p = this.p; for (const o of this.w.movers) { if (o.kind !== 'spin' || Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) > 5.6 || Math.abs(o.pos.y - p.pos.y - 0.7) > 1.2) continue; const a = this.w.time * o.rate * 6.283 + (o.phase || 0) * 6.283, me = Math.atan2(-(p.pos.z - o.pos.z), p.pos.x - o.pos.x), w = o.rate * 6.283; let d = wrap(me - a); d = ((d % Math.PI) + Math.PI) % Math.PI; if (w < 0) d = Math.PI - d; if (d / Math.abs(w) < 0.24) return true; } return false; }
  fight(dt, goal, foe, D) {
    const p = this.p, w = this.w, I = p.in; if (this.hold) { this.hold.t -= dt; if (this.hold.t <= 0) { I.ab[this.hold.i] = false; this.hold = null; } return; } for (let i = 0; i < p.specs.length; i++) I.ab[i] = false;
    if (goal.ball) { const b = w.mode.ballPos(), d = b.distanceTo(p.pos); if (d < 2.6 && this.punch <= 0 && this.mode === 'direct') { I.punch = true; this.punch = 0.5; } if (this.fireT <= 0 && d < 5 && this.mode === 'direct') return this.use(['melee', 'ranged', 'move'], 4); if (this.fireT > 0 || D > 9) return; }
    if (goal.smash && this.toy) { const d = Math.hypot(this.toy.p.x - p.pos.x, this.toy.p.z - p.pos.z); if (d < 2.2 && this.punch <= 0) { I.punch = true; this.punch = 0.45; } if (this.fireT <= 0 && d < 6 && this.use(d < 3 ? ['melee', 'ranged', 'support', 'move'] : ['ranged', 'melee'], 3)) return; if (this.fireT <= 0) this.fireT = 0.25; if (D > 2.5) return; }
    const flee = goal.flee, calm = goal.course || goal.wander || flee; if (!flee && foe && D < 1.9 && this.punch <= 0 && Math.abs(foe.pos.y - p.pos.y) < 1.3) { I.punch = true; this.punch = (calm ? 1.1 : 0.42) + (1 - p.skill) * 0.4; }
    if (this.fireT > 0) return; const sight = foe && D < 24 && !w.ray(p.eye(), t1.copy(foe.pos).setY(foe.pos.y + 0.9).sub(p.eye()).normalize(), Math.max(0.1, D - 0.6), G.qStatic);
    if (calm) { const n = this.path && this.path[this.k]; if (p.ground && n && n.ty === 0 && this.straight() > 6 && this.use(['move'], D)) return; if (sight && D < 14 && !flee) this.use(['ranged', 'support'], D); else if (flee && foe && D < 7) this.use(['ranged', 'support', 'move'], D); return; }
    if (p.hp < 45 && this.use(['support'], D)) return; if (!foe) return; if (sight && D < 3.6 && this.use(['melee', 'support', 'ranged', 'move'], D)) return; if (sight && this.use(['ranged', D < 9 ? 'move' : 'none', D < 7 ? 'support' : 'none', D < 6 ? 'melee' : 'none'], D)) return; this.fireT = 0.25;
  }
  straight() { if (!this.path) return 0; const p = this.p, a = Math.atan2(this.path[this.k].x - p.pos.x, this.path[this.k].z - p.pos.z); let d = 0, x = p.pos.x, z = p.pos.z; for (let i = this.k; i < this.path.length; i++) { const n = this.path[i]; if (n.ty || Math.abs(wrap(Math.atan2(n.x - p.pos.x, n.z - p.pos.z) - a)) > 0.3) break; d += Math.hypot(n.x - x, n.z - z); x = n.x; z = n.z; } return d; }
  use(styles, D) {
    const p = this.p, c = []; p.specs.forEach((s, i) => { if (p.cd[i] <= 0 && ['press', 'charge', 'toggle'].includes(s.trigger) && styles.includes(s.style) && !(s.trigger === 'toggle' && p.toggled && p.toggled[i])) { if (s.moves.length && s.style !== 'move') { const a = fwd(p.aimYaw); if (!this.safe(a.x * 3, a.z * 3)) return; } c.push([styles.indexOf(s.style), i, s]); } }); if (!c.length) return false; c.sort((a, b) => a[0] - b[0]); const [, i, s] = c[0];
    if (s.style === 'move' && !s.acts.some((a) => a.k === 'grapple')) p.aimYaw = Math.atan2(p.in.x, p.in.z) || p.aimYaw; p.in.ab[i] = true; this.hold = { i, t: s.trigger === 'charge' ? 0.5 + Math.random() * 0.8 : 0.05 }; this.fireT = 0.7 + Math.random() * 1.5 * (1.5 - p.skill); return true;
  }
}
