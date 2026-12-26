// The big moves: banana peels, the beam from orbit, cars that come out of nowhere, riding or throwing an enemy, and tearing up the map.
// As everywhere, all machines run the same effect from the same event, and the caster's machine decides what it hits.
import { V, clamp, damp, fwd } from './util.js';
import { G } from './groups.js';
import { fieldForms } from './fields.js';
import { ultForms } from './ults.js';
const t1 = V(), t2 = V(), t3 = V(), arr = (v) => [v.x, v.y, v.z].map((x) => Math.round(x * 100) / 100), DOWN = { x: 0, y: -1, z: 0 };
const MATS = ['snow', 'ice', 'wood', 'plank', 'brick', 'stone', 'metal', 'roof', 'plaster', 'candy', 'gold', 'glass', 'green', 'rock'], SOLID = { roof: 'brick', green: 'wood', rock: 'stone', cloth: 'plank' };
const floorAt = (w, x, y, z, len = 30) => { const h = w.ray({ x, y, z }, DOWN, len, G.qStatic); return h ? y - h.d : null; };
export const GRAB = 9; // how far away an enemy can be grabbed or mounted

const free = (w, p, q) => q && w.foe(p, q) && !q.rag && !(q.safe > 0) && !q.held && !q.drv && !(q.mv && q.mv.grab) && !(q.grabT > w.time);
/** Who gets grabbed: the one you aim at, or the nearest. */
function victim(w, p, aimed) { if (free(w, p, aimed) && aimed.pos.distanceTo(p.pos) < GRAB * 1.35) return aimed; return w.enemies(p).filter((q) => free(w, p, q) && q.pos.distanceTo(p.pos) < GRAB && Math.abs(q.pos.y - p.pos.y) < 4.5).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos))[0] || null; }
/** Which piece of the map comes loose: what you aim at, or else the floor in front of you. Never the floor you stand on. */
function piece(w, p, A) {
  const o = p.eye(), look = w.ray(o, A.d, 7, G.qStatic), f = fwd(p.aimYaw), down = w.ray({ x: p.pos.x + f.x * 1.9, y: p.pos.y + 1.4, z: p.pos.z + f.z * 1.9 }, DOWN, 5, G.qStatic), mine = p.floor && p.floor.block; let mat = null;
  for (const h of [look, down]) { const b = h && h.o.block; if (!b || !b.mat) continue; mat ||= b.mat; if (b.alive && !b.lock && b.max < 1e8 && b !== mine && b.id !== undefined) return [b.id, b.mat]; } return [-1, mat || 'stone'];
}
/** Runs on the caster's machine before the move is announced. null means it cannot happen now. */
export function prepare(w, p, a, A) {
  if (a.form === 'drive' || a.form === 'hurl') { if (p.mv && p.mv.grab || p.held) return null; const q = victim(w, p, A.tg); return q ? { g: q.id } : null; }
  if (a.form.startsWith('rip')) { const [b, m] = piece(w, p, A); return { b, mt: m }; } return {};
}
/** Sit on, or be carried by, someone else: the body follows a point and ignores bumps. */
const follow = (at, k = 16) => ({ type: 'feat', t: 0, dur: 1e9, grab: 1, lift: 1, step(p, m, dt) { at(t2); t2.sub(p.pos); const L = t2.length(); if (L > 7) { p.pos.add(t2); p.body.setTranslation({ x: p.pos.x, y: p.pos.y + 1.05, z: p.pos.z }, true); p.vel.set(0, 0, 0); } else p.vel.copy(t2.multiplyScalar(k)).clampLength(0, 45); p.ground = false; p.jg = 0.1; p.started = false; m.lift = 1; return 0; } });
const ghost = (p, on) => { if (!p.rag && !p.out) p.col.setEnabled(!on); };

export function featMakers({ base, area, strikeAt, gust, make }) {
  const FORMS = {
    peel(w, p, a, x) {
      p.play('throw', 0.35, { face: 1 }); const n = x.n ?? 1, old = w.effects.filter((e) => e.kind === 'peel' && e.p === p && !e.dead); while (old.length + n > 10) old.shift().dead = true;
      for (let i = 0; i < n; i++) {
        const d = x.d.clone().setY(0).normalize(), g = n > 1 ? (i - (n - 1) / 2) * Math.min(0.5, 2.4 / n) : 0, c = Math.cos(g), s = Math.sin(g), v = V(d.x * c + d.z * s, 0, d.z * c - d.x * s), far = 6.5 + (i % 2) * 1.6 + clamp(x.d.y, -0.6, 0.6) * 6, way = a.when === 'during', pos = way ? p.pos.clone().setY(p.pos.y + 0.6) : x.at ? x.at.clone().setY(x.at.y + 0.5) : p.eye().addScaledVector(v, 0.5), vel = way ? V(p.vel.x * 0.15, 1.5, p.vel.z * 0.15) : x.at ? V(v.x * 2 * i, 3, v.z * 2 * i) : v.clone().multiplyScalar(far).setY(4.2); let chk = 0;
        base(w, p, a, x, 'peel', 22, { id: x.id + ':' + i, pos, vel, S: a.s, down: false, spin: x.rnd() * 6, update(dt) {
          if (!this.down) { vel.y -= 17 * dt; const h = vel.y < 0 && w.ray(pos, DOWN, -vel.y * dt + 0.12, G.qStatic), q = w.ray(pos, t1.copy(vel).setY(0).normalize(), Math.hypot(vel.x, vel.z) * dt + 0.15, G.qStatic); if (q && Math.abs(q.n.y) < 0.5) { vel.x *= -0.25; vel.z *= -0.25; } pos.addScaledVector(vel, dt); if (h) { pos.y = pos.y - vel.y * dt - h.d; this.down = true; this.nrm = V(h.n.x, h.n.y, h.n.z); this.at = this.t; } else if (pos.y < w.map.killY) this.dead = true; }
          else if ((chk -= dt) <= 0) { chk = 0.3; const h = w.ray({ x: pos.x, y: pos.y + 0.4, z: pos.z }, DOWN, 0.8, G.qStatic); if (!h) { this.down = false; vel.set(0, 0, 0); } else pos.y += 0.4 - h.d; }
          if (!this.own || this.t < 0.35) return; const r = 0.62 * Math.sqrt(a.s);
          for (const q of w.enemies(p)) if (!q.rag && !(q.safe > 0) && !q.held && Math.abs(q.pos.y - pos.y) < 0.55 && Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z) < r + 0.3 && !(q.mount && q.mount.fly && !q.ground)) { t1.copy(q.vel).setY(0); if (t1.length() < 1) t1.copy(fwd(q.yaw)); t1.normalize(); strikeAt(w, p, q, a, 0, t1.clone(), x.mul, { kb: 11.5, up: 7.5, st: a.el === 'phys' ? 'slip' : a.st }); w.emit({ t: 'end', id: this.id, o: arr(pos) }); return; }
          for (const u of w.minions) if (u.p !== p && !(u.p.team && u.p.team === p.team) && u.hp > 0 && Math.hypot(u.pos.x - pos.x, u.pos.y - pos.y, u.pos.z - pos.z) < r + 0.3) { w.hurt(p, u, { dmg: 25 }); w.emit({ t: 'end', id: this.id, o: arr(pos) }); return; }
        }, impact(o) { this.dead = true; w.fx.slip && w.fx.slip(o, this); } });
      }
    },
    orbital(w, p, a, x) {
      if (!x.at) p.play('raise', 0.7, { el: a.el }); const c = x.m.clone(), T = x.g && x.g.hp > 0 ? x.g : null; if (T) c.copy(T.pos); const top = floorAt(w, c.x, c.y + 26, c.z, 60); c.y = top ?? c.y; const lead = 0.95, on = 2.1 + 0.9 * (x.c || 0), S = a.s * (x.big || 1), R = 1.55 * S ** 0.6; let tk = 0, end = false;
      base(w, p, a, x, 'orbital', lead + on + 0.5, { c, R, lead, on, update(dt) {
        if (T && T.hp > 0 && this.t < lead + on) { t1.copy(T.pos).sub(c).setY(0); const L = t1.length(), v = (this.t < lead ? 5 : 3.9) * dt; if (L > 0.05 && L < 24) c.addScaledVector(t1, Math.min(1, v / L)); }
        const g = floorAt(w, c.x, c.y + 14, c.z, 40); if (g !== null) c.y = damp(c.y, g, 16, dt); this.hot = this.t > lead && this.t < lead + on;
        if (this.hot) gust(w, c, R * 2.6, 1.6, 1); if (!this.own) return;
        if (this.hot && (tk -= dt) <= 0) { tk = 0.14; const early = this.t < lead + 0.5; for (const q of [...w.enemies(p), ...w.minions.filter((m) => m.p !== p && !(m.p.team && m.p.team === p.team))]) { const dx = q.pos.x - c.x, dz = q.pos.z - c.z, L = Math.hypot(dx, dz); if (L > R + 0.35 || q.pos.y < c.y - 2.5) continue; strikeAt(w, p, q, a, 0, V(dx / (L || 1), 0, dz / (L || 1)), 0.07 * x.mul, { kb: 1.8, up: 0.7, st: early && ['freeze', 'stun', 'root', 'knock', 'launch'].includes(a.st) ? null : a.st }); } w.smash(t3.copy(c).setY(c.y + 0.3), R * 1.05, 34 * S * x.mul); w.smash(t3.copy(c).setY(c.y + 2.4), R * 0.9, 30 * S); }
        if (!end && this.t >= lead + on) { end = true; area(w, p, t3.copy(c).setY(c.y + 0.5).clone(), R * 2.1, a, 0.42 * x.mul, 110, { kb: 13, up: 8 }); }
      } });
    },
    /** A vehicle on a fast fixed path. "sky" dives, lands and skids, "ram" crosses the whole map. */
    skycar(w, p, a, x) {
      if (!x.at) p.play('raise', 0.6, { el: a.el }); const c = x.m.clone(), T = x.g && x.g.hp > 0 ? x.g : null; if (T) c.copy(T.pos).addScaledVector(T.vel, 0.35); if ((x.j || 0) > 0) { c.x += (x.rnd() - 0.5) * 6; c.z += (x.rnd() - 0.5) * 6; } c.y = floorAt(w, c.x, c.y + 9, c.z, 30) ?? c.y;
      const d = x.d.clone().setY(0).normalize(), S = a.s * (x.big || 1) * Math.min(1.35, a.scale || 1), hit = 1.05, pos = c.clone().addScaledVector(d, -30).setY(c.y + 42), from = pos.clone(), hits = new Set(); let v = 17 * a.v ** 0.5, vy = 0, landed = false, sm = 0, done = false; const E = base(w, p, a, x, 'skycar', 6, { c, d, S, pos, hit, from, yaw: Math.atan2(d.x, d.z), speed: 50, ph: 0, roll: 0, update(dt) {
        if (this.gone) return; if (!landed) { const k = clamp((this.t - 0.3) / (hit - 0.3), 0, 1); pos.lerpVectors(from, c, k); this.speed = 60; if (k < 1) return; landed = true; this.ph = 1; this.at = this.t; w.fx.crash && w.fx.crash(this, 1); gust(w, c, 5 * S, 12, 8); if (this.own) area(w, p, t3.copy(c).setY(c.y + 0.6).clone(), 3 * S ** 0.6, a, x.mul, 130, { kb: 13, up: 9 }); return; }
        v = Math.max(0, v - 13 * dt); this.speed = v; pos.addScaledVector(d, v * dt); const g = floorAt(w, pos.x, pos.y + 1.4, pos.z, 6); if (g === null || pos.y - g > 0.4) { vy -= 24 * dt; pos.y += vy * dt; if (g !== null && pos.y < g) { pos.y = g; vy = 0; } } else { pos.y = damp(pos.y, g, 20, dt); vy = 0; }
        if (this.own) { t3.copy(pos).addScaledVector(d, 0.9 * S); t3.y += 0.7; for (const q of w.bodies(p, t3, 1.25 * S ** 0.7)) { if (hits.has(q)) continue; hits.add(q); strikeAt(w, p, q, a, 0, d.clone(), 0.55 * x.mul, { kb: 13, up: 7 }); } if ((sm -= dt) <= 0) { sm = 0.07; w.smash(t3, 1.15 * S ** 0.7, 70); } }
        if (pos.y < w.map.killY) this.dead = true; else if (this.own && !done && (v < 1.5 || this.t > hit + 1.5)) { done = true; w.emit({ t: 'end', id: this.id, o: arr(pos) }); }
      }, impact(o) { this.gone = 1; this.dead = true; o.y += 0.6; w.fx.impact(o, a, S, 3.2 * S ** 0.6); w.fx.crash && w.fx.crash(this, 2); gust(w, o, 6, 13, 8); if (this.own) area(w, p, o, 3.4 * S ** 0.6, { ...a, k: 'nova' }, 0.6 * x.mul, 110, { kb: 12, up: 8 }); } }); return E;
    },
    ramcar(w, p, a, x) {
      if (!x.at) p.play('raise', 0.6, { el: a.el }); const c = x.m.clone(), T = x.g && x.g.hp > 0 ? x.g : null; if (T) c.copy(T.pos).addScaledVector(T.vel, 0.6); c.y = floorAt(w, c.x, c.y + 3, c.z, 30) ?? c.y; const side = x.rnd() < 0.5 ? 1 : -1, g0 = side * (1.15 + x.rnd() * 0.4), f = x.d.clone().setY(0).normalize(), d = V(f.x * Math.cos(g0) + f.z * Math.sin(g0), 0, f.z * Math.cos(g0) - f.x * Math.sin(g0));
      if ((x.j || 0) > 0) c.addScaledVector(f, ((x.j % 2 ? 1 : -1) * Math.ceil(x.j / 2)) * 2.6); const S = a.s * (x.big || 1) * Math.min(1.35, a.scale || 1), sp = 46 * a.v ** 0.5, D0 = 52, hit = 0.35 + D0 / sp, pos = c.clone().addScaledVector(d, -D0).setY(c.y + 11), hits = new Set(); let sm = 0, fy = c.y;
      return base(w, p, a, x, 'ramcar', hit + 1.35, { c, d, S, pos, hit, yaw: Math.atan2(d.x, d.z), speed: sp, u: -D0, update(dt) {
        const u = (this.u = (this.t - hit) * sp), over = Math.max(0, Math.abs(u) - 11); pos.set(c.x + d.x * u, 0, c.z + d.z * u); const g = Math.abs(u) < 26 ? floorAt(w, pos.x, fy + 1.6, pos.z, 5) : null; fy = damp(fy, g ?? c.y, 14, dt); this.air = over > 0.5 || g === null; pos.y = fy + over * 0.27; if (this.t < 0.35) pos.y += 0;
        if (!this.own || Math.abs(u) > 30) return; t3.copy(pos); t3.y += 0.75;
        for (const z of [0, 1.3]) { t1.copy(t3).addScaledVector(d, z); for (const q of w.bodies(p, t1, 1.35 * S ** 0.7)) { if (hits.has(q)) continue; hits.add(q); strikeAt(w, p, q, a, 0, d.clone(), x.mul, { kb: 17, up: 8 }); } }
        if ((sm -= dt) <= 0) { sm = 0.03; if (over < 6) w.smash(t3, 1.3 * S ** 0.7, 130); }
      } });
    },
    /** Climb on someone's shoulders and steer them. They can shake you off by mashing jump. */
    drive(w, p, a, x) {
      const q = x.g; if (!q || q === p || !w.foe(p, q) || q.pos.distanceTo(p.pos) > 24 || q.held || q.drv) return; const hits = new Map(); let tk = 0, m = null, shake = 0, was = false; const safe = q.pos.clone(), last = safe.clone(); let bump = 0, st = 0;
      const E = base(w, p, a, x, 'drive', 5, { q, update(dt) {
        if (q.hp <= 0 || q.out || p.hp <= 0 || p.out || q.rag && this.t > 0.3 || p.rag) { if (this.own || this.t > 0.6) this.dead = true; return; } if (q.ground && (st -= dt) <= 0) { st = 0.16; safe.copy(last); last.copy(q.pos); } // a spot from a moment ago, well away from the edge
        if (q.controlled) { const j = q.in.jump; if (j && !was && !q.bot) shake++; was = j; if (q.bot && Math.random() < dt * (1 + q.skill)) shake++; if (shake >= 9) { shake = -99; w.emit({ t: 'end', id: this.id }); } }
        if (!p.controlled) return; if (p.mv !== m) { if (this.t > 0.05) return w.emit({ t: 'end', id: this.id }); }
        if (p.brain) toEdge(w, p, q); if ((tk -= dt) <= 0) { tk = 0.06; w.emit({ t: 'ctl', p: p.id, q: q.id, x: +p.in.x.toFixed(2), z: +p.in.z.toFixed(2), j: p.in.jump ? 1 : 0 }); }
        const v = Math.hypot(q.vel.x, q.vel.z), f = t1.copy(q.vel).setY(0).normalize().clone(); t3.copy(q.pos).addScaledVector(f, 0.6); t3.y += 0.9;
        if (v > 2.5) for (const o of w.bodies(p, t3, 0.85)) { if (o === q || w.time < (hits.get(o) || 0)) continue; hits.set(o, w.time + 0.9); strikeAt(w, p, o, a, 0, f.clone(), 0.8 * x.mul, { kb: 10, up: 6 }); if (w.time > bump) { bump = w.time + 0.8; strikeAt(w, p, q, a, 0, V(), 0.3 * x.mul, { kb: 0, up: 0, st: null }); } }
        if (this.lv > 6 && v < this.lv * 0.45) { t3.copy(q.pos).addScaledVector(t1.set(p.in.x, 0, p.in.z).normalize(), 0.9); t3.y += 0.9; w.smash(t3, 1.15, 75); if (w.time > bump) { bump = w.time + 0.7; strikeAt(w, p, q, a, 0, V(), 0.45 * x.mul, { kb: 0, up: 0, st: null }); w.fx.thud(t3, 9); } } this.lv = v; // run head first into a wall
        if (v > 4 && (this.sm = (this.sm || 0) - dt) <= 0) { this.sm = 0.12; w.smash(t3, 0.8, 26); } if (!q.ground && q.pos.y < safe.y - 2.2 && this.t > 0.4) w.emit({ t: 'end', id: this.id });
      }, finish() {
        q.drv = null; q.ctl = null; q.grabT = w.time + 7; p.riding = null; ghost(p, false); if (!p.controlled || p.hp <= 0 || p.rag) return; if (p.mv === m) p.mv = null; const back = t1.copy(safe).sub(p.pos).setY(0), L = back.length(), f = fwd(p.aimYaw); p.ground = false; p.jg = 0.2; p.started = false; if (L > 1.5) { const h = safe.y - p.pos.y, vy = clamp(12 + Math.max(0, h) * 2, 12, 24), T = (vy + Math.sqrt(Math.max(4, vy * vy - 48 * h))) / 24, vx = back.x / T, vz = back.z / T; p.vel.set(vx, vy, vz); p.mv = { type: 'feat', t: 0, dur: T + 0.35, grab: 1, step(P, M) { if (P.ground && M.t > 0.25) { P.vel.x *= 0.8; P.vel.z *= 0.8; M.t = Math.max(M.t, T); } else { P.vel.x = vx; P.vel.z = vz; } return 1; } }; } else // jump back to solid ground, whatever the stick says
          p.vel.set(-f.x * 4, 11, -f.z * 4); p.play('leap', 0.6);
        if (q.hp > 0 && !q.rag) strikeAt(w, p, q, a, 0, f.clone(), 0.9 * x.mul, { kb: 14, up: 5 }); } });
      q.drv = E; q.stopMove(); p.stopMove(); p.riding = q; ghost(p, true); w.fx.grabbed && w.fx.grabbed(p, q, 'drive'); if (p.controlled) { p.mv = m = follow((o) => o.copy(q.pos).setY(q.pos.y + 1.33 * q.scale)); m.slot = x.slot; m.stop = () => w.emit({ t: 'end', id: E.id }); }
    },
    /** Lift someone overhead, then throw them where you look. */
    hurl: (w, p, a, x) => {
      const q = x.g; if (!q || q === p || !w.foe(p, q) || q.pos.distanceTo(p.pos) > 24 || q.held || q.drv) return; const hold = 0.95, others = new Set(); let m = null, thrown = 0, sent = false, sm = 0; p.play('grapple', 0.35, { face: 1 });
      const spot = (o) => { const f = fwd(p.controlled ? p.aimYaw : p.yaw); o.copy(p.pos).addScaledVector(f, 0.1); o.y += 1.95 * p.scale; return o; }, drop = () => { if (q.held !== E) return; q.held = null; q.grabT = w.time + 5; if (q.mv === m) q.mv = null; ghost(q, false); q.started = false; };
      const E = base(w, p, a, x, 'hurl', 3.2, { q, hold, update(dt) {
        if (!thrown) { if (q.hp <= 0 || p.hp <= 0 || p.rag || q.rag && this.t > 0.2 || this.t > hold + 1) { drop(); this.dead = true; return; } if (this.t > 0.3 && this.t < hold && p.anim.n !== 'raise') p.play('raise', 0.8); if (this.own && !sent && this.t >= hold) { sent = true; const d = fwd(p.aimYaw, clamp(p.aimPitch + 0.12, -0.35, 0.9)); w.emit({ t: 'end', id: this.id, o: arr(d) }); } return; }
        if (!this.own) return; const k = this.t - thrown; if (k > 1.5 || q.hp <= 0) { this.dead = true; return; } const v = q.vel.length(); if (k < 0.04 || v < 4) return; t3.copy(q.pos).setY(q.pos.y - (q.rag ? 0.35 : -0.5)); for (const o of w.bodies(p, t3, 1.15)) if (o !== q && !others.has(o)) { others.add(o); strikeAt(w, p, o, a, 0, t1.copy(q.vel).setY(0).normalize().clone(), 0.75 * x.mul, { kb: 11, up: 6 }); } if ((sm -= dt) <= 0) { sm = 0.06; w.smash(t3, 1.1, 44); }
      }, impact(o) { if (thrown) return; thrown = this.t || 0.01; drop(); p.play('overhead', 0.4, { face: 1, w: 0.02 }); w.fx.tossed && w.fx.tossed(p, q, o); if (this.own && q.hp > 0) { const f = V(o.x, 0, o.z).normalize(); strikeAt(w, p, q, a, 0, f, x.mul, { kb: 19 * (0.75 + 0.25 * (x.big || 1)), up: 0.6 + Math.max(0, o.y) * 16 }); } }, finish() { drop(); } });
      q.held = E; q.stopMove(); q.setBlock(false); ghost(q, true); w.fx.grabbed && w.fx.grabbed(p, q, 'hurl'); if (q.controlled) { q.mv = m = follow(spot, 13); }
    },
    rip(w, p, a, x) {
      const mat = MATS.includes(x.mt) ? x.mt : 'stone', put = a.form === 'ripput' || a.form === 'ripany' && x.c < 0.3, S = a.s * (x.big || 1), f = x.d.clone().setY(0).normalize(), start = p.pos.clone().addScaledVector(f, 1.9), g = floorAt(w, start.x, start.y + 1.6, start.z, 6); start.y = (g ?? p.pos.y) - 0.5; const pos = start.clone(), vel = V(), up = 0.55, grav = 21; let ph = 0, sent = false, to = null;
      if (!p.mv) p.play('raise', 0.7, { face: 1 }); if (p.controlled && Number.isInteger(x.b) && x.b >= 0 && w.blocks[x.b]) w.emit({ t: 'brk', p: p.id, b: [x.b], c: arr(start), f: 4 });
      base(w, p, a, x, 'chunk', 6, { pos, S, mat, put, from: start.clone(), rot: 0, update(dt) {
        if (!ph) { const k = clamp(this.t / up, 0, 1), e = 1 - (1 - k) ** 3; t1.copy(p.pos).addScaledVector(fwd(p.controlled ? p.aimYaw : p.yaw), 0.35); t1.y += 2.75 * p.scale + 0.35 * S; pos.lerpVectors(start, t1, e); this.rot = e * 0.5; if (p.hp <= 0 || p.rag || this.t > 2) { ph = 2; to = pos.clone(); return; }
          if (this.own && !sent && k >= 1) { sent = true; const A = x.aim ? x.aim() : { m: x.m }; let T = A.m.clone(); if (put) { t2.copy(T).sub(p.pos).setY(0); const L = clamp(t2.length(), 2.6, 9); t2.normalize(); T = p.pos.clone().addScaledVector(t2, L); T.y = floorAt(w, T.x, p.pos.y + 2.6, T.z, 12) ?? p.pos.y; } w.emit({ t: 'end', id: this.id, o: arr(T) }); } return; }
        if (ph === 2) { ph = 3; w.fx.chunkHit && w.fx.chunkHit(pos, mat, S, a); this.dead = true; return; }
        vel.y -= grav * dt; this.rot += dt * (put ? 2 : 6); const L = vel.length() * dt; t1.copy(vel).normalize(); const h = w.ray(pos, t1, L + 0.5 * S, G.qSolid); let end = null; if (this.own && !put) for (const q of w.bodies(p, pos, 0.95 * S ** 0.7)) { end = q; break; }
        if (h || end || put && this.t > this.eta) { if (h) pos.addScaledVector(t1, Math.max(0, h.d - 0.3)); if (this.own && !this.fin) { this.fin = 1; w.emit({ t: 'end', id: this.id, o: arr(put ? to : pos) }); } else if (!this.own) vel.set(0, 0, 0); return; } pos.addScaledVector(vel, dt); if (pos.y < w.map.killY - 2) this.dead = true;
      }, impact(o) {
        if (ph === 0) { ph = 1; to = o; const D = Math.hypot(o.x - pos.x, o.z - pos.z), T = put ? 0.42 : clamp(D / (27 * a.v ** 0.5), 0.22, 1.5); vel.set((o.x - pos.x) / T, (o.y + (put ? 1 : 0.4) - pos.y) / T + grav * T / 2, (o.z - pos.z) / T); this.eta = this.t + T; p.play(put ? 'overhead' : 'throw', 0.4, { face: 1, w: 0.02 }); w.fx.throwChunk && w.fx.throwChunk(pos, mat); return; }
        if (ph !== 1) return; ph = 3; this.dead = true; if (put) { make('build', w, p, { ...a, k: 'build', form: 'chunk', mat: SOLID[mat] || mat, dmg: 0, st: null }, { ...x, id: this.id + 'b', d: f, at: o.clone().setY(o.y + 0.3), g: undefined, dur: 14 }); w.fx.chunkHit && w.fx.chunkHit(o.clone().setY(o.y + 0.3), mat, S * 0.7, a, 1); if (this.own) area(w, p, o.clone().setY(o.y + 0.6), 2.1 * S ** 0.6, a, 0.7 * (a.form === 'ripany' ? 0.5 : 1), 0, { kb: 10, up: 7 }); return; }
        w.fx.chunkHit && w.fx.chunkHit(o, mat, S, a); gust(w, o, 5, 11, 7); if (this.own) area(w, p, o, 2.5 * S ** 0.7, a, x.mul, 125, { kb: 13, up: 7.5 });
      } });
    },
  };
  FORMS.ripput = FORMS.ripany = FORMS.rip; const E = fieldForms({ base, area, strikeAt, gust, make }); Object.assign(FORMS, E.F, ultForms({ base, area, strikeAt, gust, make }));
  return { hoist: E.hoist, feat(w, p, a, x) { return FORMS[a.form] && FORMS[a.form](w, p, a, x); } };
}
/** Computer players steer whoever they ride towards the nearest edge. */
function toEdge(w, p, q) { if (!((p.edgeT = (p.edgeT || 0) - 1 / 60) > 0)) { p.edgeT = 0.35; let best = null, bd = 99; for (let i = 0; i < 12; i++) { const g = i / 12 * 6.283, dx = Math.sin(g), dz = Math.cos(g); for (let r = 2; r < 15; r += 1.6) if (floorAt(w, q.pos.x + dx * r, q.pos.y + 1, q.pos.z + dz * r, 7) === null) { if (r < bd) { bd = r; best = [dx, dz]; } break; } } p.edge = best || [Math.sin(q.yaw), Math.cos(q.yaw)]; } p.in.x = p.edge[0]; p.in.z = p.edge[1]; p.in.jump = false; }
