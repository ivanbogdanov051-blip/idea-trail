// Areas that bend the rules inside them, traps that wait on the ground, and ropes anyone can climb.
// Every machine runs the same effect; each one moves only the players it controls, and the caster's machine decides who gets hurt.
import { V, clamp, damp, fwd } from './util.js';
import { G } from './groups.js';
const t1 = V(), t2 = V(), t3 = V(), DOWN = { x: 0, y: -1, z: 0 }, arr = (v) => [v.x, v.y, v.z].map((x) => Math.round(x * 100) / 100);
const floorAt = (w, x, y, z, len = 30) => { const h = w.ray({ x, y, z }, DOWN, len, G.qStatic); return h ? y - h.d : null; };

/** What an area does to a body inside it. foe: only rivals. pal: only you and your team. */
export const FIELDS = {
  vortex: { r: 6.4, life: 6, foe: 1, el: 'wind' }, repulse: { r: 6, life: 6, foe: 1, el: 'arcane' }, heavy: { r: 5.4, life: 7, foe: 1, el: 'gravity', sp: 0.45, j: 0.35, g: 2.6 },
  lowgrav: { r: 7.5, life: 12, el: 'arcane', g: 0.26, j: 1.12 }, zerog: { r: 5.6, life: 6, foe: 1, el: 'gravity', g: 0 }, flipgrav: { r: 5, life: 4.2, foe: 1, el: 'gravity', g: -0.9 },
  slowfield: { r: 5.8, life: 8, foe: 1, el: 'time', sp: 0.34, j: 0.7, slow: 1 }, speedfield: { r: 6.5, life: 10, pal: 1, el: 'lightning', sp: 1.6, j: 1.18 }, healfield: { r: 4.6, life: 8, pal: 1, el: 'nature' }, dome: { r: 4.8, life: 8, pal: 1, el: 'light' },
};
/** Traps: r is how close sets them off, hold is how long they stay after that. */
export const SNARES = {
  bear: { r: 0.85, hold: 2.3 }, pit: { r: 1.25, hold: 1.8 }, wire: { r: 0.45, hold: 0.4, wide: 2.2 }, net: { r: 1.2, hold: 2.1, hoist: 2.6 }, snare: { r: 0.8, hold: 1.9, hoist: 3.6 }, spring: { r: 1, hold: 0.7 },
  mine: { r: 1.15, hold: 0.2 }, cage: { r: 1.1, hold: 0.4 }, glue: { r: 1.5, hold: 9 }, shock: { r: 1.5, hold: 2.4 }, saw: { r: 0, hold: 0, busy: 1 }, trapdoor: { r: 1.1, hold: 0.8 }, log: { r: 1.4, hold: 1.3 },
};
/** Called by areas for everybody this machine moves: speed, jump and gravity while inside. */
export function bend(p, o) { const f = p.fld || (p.fld = { sp: 1, j: 1, g: null, t: 0 }); if (f.at !== p.w.time) { f.at = p.w.time; f.sp = 1; f.j = 1; f.g = null; } f.t = p.w.time + 0.05; if (o.sp) f.sp *= o.sp; if (o.j) f.j *= o.j; if (o.g !== undefined) f.g = f.g === null ? o.g : Math.abs(o.g - 1) > Math.abs(f.g - 1) ? o.g : f.g; }
/** A push that lasts one tick. It is added after the body's own speed was read back, so walls still stop it. */
export function shove(p, x, y, z, loose) { const f = p.push || (p.push = V()); f.x += x; f.y += y; f.z += z; if (loose) p.kbT = Math.max(p.kbT || 0, 0.05); }

/** Ropes and fields that belong to a map. */
export function mapRopes(m) { return m.ropes.map((r) => ({ kind: 'rope', map: 1, a: { k: 'feat', form: 'rope', el: 'phys', s: 1 }, p: null, top: V(r.x, r.y, r.z), from: V(r.x, r.y, r.z), n: V(r.nx, 0, r.nz), len: r.len, lip: r.lip, t: 1, life: 1e9, dead: false })); }
export function stepZones(w, dt) {
  for (const z of w.map.zones) { const D = FIELDS[z.form], pull = z.form === 'vortex' ? 1 : z.form === 'repulse' ? -1 : 0, H = D.g !== undefined && z.form !== 'heavy' ? z.r * 1.5 : 4;
    for (const m of w.players) { if (!m.controlled || m.hp <= 0 || m.out || m.rag) continue; const dx = z.x - m.pos.x, dz = z.z - m.pos.z, L = Math.hypot(dx, dz), up = m.pos.y - z.y; if (L > z.r * (pull ? 1.2 : 1) || up < -1.6 || up > H) continue; if (D.sp || D.j || D.g !== undefined) bend(m, z.form === 'heavy' ? { ...D, sp: 0.6, j: 0.6 } : D); const k = (pull > 0 ? 24 : 58) * dt / (L || 1); if (pull) shove(m, dx * k * pull, pull < 0 && m.ground && L < z.r * 0.6 ? 3 : 0, dz * k * pull, pull < 0); else if (z.form === 'flipgrav' && m.ground) shove(m, 0, 5, 0, 1); } }
}
export function fieldForms({ base, area, strikeAt, gust, make }) {
  const F = {};
  for (const id of Object.keys(FIELDS)) F[id] = (w, p, a, x) => {
    const D = FIELDS[id], S = (0.6 + 0.4 * a.s) * (x.big || 1), R = D.r * S * (a.r || 1) ** 0.5, mine = a.self || D.pal && !a.far || x.steady || a.when === 'end' && !x.at, c = mine ? p.pos.clone() : x.m.clone(); if (!x.at) p.play(mine ? 'raise' : 'cast', 0.55, { face: 1, el: a.el });
    if (!mine) { const L = t1.copy(c).sub(p.pos).setY(0).length(); if (L > 20) { c.x = p.pos.x + t1.x / L * 20; c.z = p.pos.z + t1.z / L * 20; } const g = floorAt(w, c.x, c.y + 1.2, c.z, 16); if (g !== null) c.y = g + 0.04; }
    const life = x.steady ? 1e9 : x.at ? 2.6 : D.life * (x.dur && x.dur > 0 && x.dur < 100 ? clamp(x.dur / 5, 0.8, 1.6) : 1), pull = id === 'vortex' ? 1 : id === 'repulse' ? -1 : 0, H = ['lowgrav', 'zerog', 'flipgrav', 'dome'].includes(id) ? R * 1.5 : 4.2; let tk = 0.25, sm = 0.4, tick = 0;
    return base(w, p, a, x, 'field', life, { id: x.id, form: id, c, R, H, D, pull, follow: !!x.steady || !!a.self, inside: new Set(), update(dt) {
      if (p.hp <= 0 && x.steady) { this.dead = true; return; } if (this.follow) c.copy(p.pos); const q0 = clamp(this.t * 3, 0, 1); tick += dt;
      for (const m of w.players) {
        if (m.hp <= 0 || m.out) { this.inside.delete(m); continue; } const pal = m === p || m.team && m.team === p.team, dx = c.x - m.pos.x, dz = c.z - m.pos.z, L = Math.hypot(dx, dz), up = m.pos.y - c.y, inn = L < R * (pull ? 1.25 : 1) && up > -1.6 && up < H; if (D.foe && pal || D.pal && !pal || !inn || m.safe > 0 && D.foe) { this.inside.delete(m); continue; } this.inside.add(m); if (!m.controlled || m.rag || m.st.shield && !pal) continue;
        const near = 1 - clamp(L / (R * 1.25), 0, 1), nx = dx / (L || 1), nz = dz / (L || 1); if (D.sp || D.j || D.g !== undefined) bend(m, D);
        if (pull > 0) { const k = (30 + 34 * near) * dt * q0; if (L > 0.7) shove(m, nx * k - nz * k * 0.75, 0, nz * k + nx * k * 0.75, L < R * 0.95); if (L < R * 0.55) shove(m, 0, m.ground ? 4.5 : m.pos.y - c.y < 2.2 ? 36 * dt : 12 * dt, 0, 1); }
        else if (pull < 0) { if (up < 3) { const k = (this.follow ? 60 : 85) * dt * q0 * (0.5 + near); shove(m, -nx * k, near > 0.3 && m.ground ? 4 : 0, -nz * k, 1); } }
        else if (id === 'zerog') { const v = clamp(1.5 + Math.sin(this.t * 1.3 + m.id) - (up - 2.4) * 0.8 - m.vel.y, -3, 3); shove(m, 0, m.ground ? 3.4 : v * 3 * dt, 0, 1); }
        else if (id === 'flipgrav' && m.ground) shove(m, 0, 5, 0, 1); else if (id === 'heavy' && !m.ground) shove(m, 0, -26 * dt, 0);
      }
      if (this.t < life - 0.2) for (const d of w.debris) { if (d.home0) continue; const t = d.bd.translation(), dx = c.x - t.x, dy = c.y + 1.6 - t.y, dz = c.z - t.z, L = Math.hypot(dx, dz) || 1; if (L > R * 1.4 || Math.abs(dy) > H + 2) continue; const l = d.bd.linvel(); if (pull > 0) { const k = 40 * dt / L; d.bd.setLinvel({ x: l.x + dx * k - dz * k * 0.9, y: l.y + (dy * 4 + 24) * dt, z: l.z + dz * k + dx * k * 0.9 }, true); } else if (pull < 0) { const k = 46 * dt / L; d.bd.setLinvel({ x: l.x - dx * k, y: l.y + 6 * dt, z: l.z - dz * k }, true); } else if (D.g !== undefined && L < R) d.bd.setLinvel({ x: l.x * (1 - dt), y: l.y + (id === 'heavy' ? -40 : 24 * (1 - D.g) + (id === 'lowgrav' ? 0 : (2.4 + (d.sz[0] * 37 % 1) * 2 - (t.y - c.y)) * 0.8)) * dt, z: l.z * (1 - dt) }, true); }
      for (const e of w.effects) { // shots bend too
        if (e.kind !== 'proj' || !e.vel || e.gone || !w.foe(p, e.p) && !(id === 'lowgrav')) continue; const L = t1.copy(e.pos).sub(c).length(); if (L > R + 0.6) continue;
        if (pull) { const v = e.vel.length(); e.vel.addScaledVector(t1.divideScalar(L || 1), -pull * 60 * dt).setLength(v); } else if (D.slow) { const v = e.v0 || (e.v0 = e.vel.length()); if (e.vel.length() > v * 0.24) e.vel.multiplyScalar(Math.exp(-6 * dt)); } else if (id === 'dome' && e.own && L > R - 1.3 && t1.dot(e.vel) < 0 && e.hitAt) { e.hitAt(e.pos); this.ping = this.t; }
      }
      if (id === 'heavy' || pull) { if (this.own && (sm -= dt) <= 0) { sm = 0.5; w.smash(t3.copy(c).setY(c.y + 0.9), R * 0.7, pull > 0 ? 15 : pull < 0 ? 13 : 18); } }
      if (id === 'healfield' && w.host && tick > 0.5) { tick = 0; for (const m of this.inside) if (m.hp > 0 && m.hp < m.max) { m.hp = Math.min(m.max, m.hp + 4 * a.s); w.emit({ t: 'h', f: -1, to: m.id, hp: +m.hp.toFixed(1), d: -4, k: [0, 0, 0], s: [], el: 'nature', c: 0, dot: 1 }); } }
      if (!this.own || D.pal || !a.dmg || (tk -= dt) > 0) return; tk = 0.5; for (const q of w.bodies(p, t3.copy(c).setY(c.y + 1), R * (pull > 0 ? 0.6 : 0.95))) { t1.copy(q.pos).sub(c).setY(0).normalize(); strikeAt(w, p, q, a, 0, t1.clone(), (id === 'vortex' ? 0.5 : 0.42) * x.mul, { kb: 0.2, up: 0, st: ['knock', 'launch', 'pull'].includes(a.st) ? null : a.st }); }
    }, finish() { if (id === 'vortex' && !x.steady && p.hp > 0) { w.fx.fieldPop && w.fx.fieldPop(this); if (this.own) area(w, p, c.clone().setY(c.y + 0.8), R * 0.6, a, 1.4 * x.mul, 40, { kb: 12, up: 8 }); } } });
  };
  // ───── traps ─────
  const hang = (q, c, y, till, w) => ({ type: 'feat', t: 0, dur: 1e9, grab: 1, lift: 1, step(P, m, dt) { t2.set(c.x + Math.sin(m.t * 3.4) * 0.35 * Math.exp(-m.t * 0.6), c.y + y, c.z + Math.cos(m.t * 2.9) * 0.25 * Math.exp(-m.t * 0.6)).sub(P.pos); P.vel.copy(t2.multiplyScalar(m.t < 0.4 ? 9 : 12)).clampLength(0, 16); P.ground = false; P.jg = 0.1; P.started = false; if (m.t > till) P.stopMove(); return 0; } });
  for (const id of Object.keys(SNARES)) F[id === 'cage' ? 'cagetrap' : id === 'log' ? 'logtrap' : id === 'net' ? 'nettrap' : id] = (w, p, a, x) => {
    const T = SNARES[id], n = x.n ?? 1, old = w.effects.filter((e) => e.kind === 'snare' && e.p === p && !e.dead && !e.hot); while (old.length + n > 9) old.shift().dead = true; if (!x.at) p.play('slamcast', 0.4, { face: 1 });
    const f = x.d.clone().setY(0).normalize(), sd = V(f.z, 0, -f.x), way = a.when === 'during' || a.when === 'end' && !x.at;
    for (let i = 0; i < n; i++) {
      const c = way ? p.pos.clone() : x.m.clone(); if (!way && !x.at) { const L = t1.copy(c).sub(p.pos).setY(0).length(); if (L > 11) { c.x = p.pos.x + t1.x / L * 11; c.z = p.pos.z + t1.z / L * 11; c.y = Math.max(c.y, p.pos.y); } if (L < 1.6) c.addScaledVector(f, 1.8); } if (n > 1) { c.addScaledVector(sd, (i - (n - 1) / 2) * 2.3); c.addScaledVector(f, i % 2 * 1.1); }
      const g = floorAt(w, c.x, c.y + 1.6, c.z, 14); if (g === null) continue; c.y = g + 0.03; const S = a.s ** 0.5 * (x.big || 1), R = T.r * S; let at = -1, tk = 0, hit = new Map(), who = null, chk = 0.4;
      base(w, p, a, x, 'snare', T.busy ? 9 : 45, { id: x.id + ':' + i, form: id, c, d: f.clone(), sd, S, R, T, wide: (T.wide || 0) * S, hot: 0, who: null, update(dt) {
        if ((chk -= dt) <= 0) { chk = 0.4; const h = floorAt(w, c.x, c.y + 0.5, c.z, 1.1); if (h === null && !this.hot) { this.dead = true; return; } }
        if (T.busy) { this.u = Math.sin(this.t * 2.6) * 3.2 * S; if (this.own) { t3.copy(c).addScaledVector(f, this.u).setY(c.y + 0.5); for (const q of w.bodies(p, t3, 0.75 * S)) { if (w.time < (hit.get(q) || 0) || q.safe > 0) continue; hit.set(q, w.time + 0.6); strikeAt(w, p, q, a, 0, f.clone().multiplyScalar(Math.cos(this.t * 2.6) > 0 ? 1 : -1), 0.6 * x.mul, { kb: 6, up: 5 }); } if ((tk -= dt) <= 0) { tk = 0.12; w.smash(t3.setY(c.y + 1), 0.7 * S, 24); } } return; }
        if (this.hot) {
          const k = this.t - this.hot; if (k > T.hold) { this.dead = true; return; }
          if (id === 'glue') for (const m of w.players) if (m.controlled && w.foe(p, m) && !m.rag && !(m.safe > 0) && Math.abs(m.pos.y - c.y) < 1 && Math.hypot(m.pos.x - c.x, m.pos.z - c.z) < 2.7 * S) bend(m, { sp: 0.22, j: 0.25 });
          if (id === 'log' && this.own && k < 0.8) { this.u = -7 + k / 0.55 * 9; t3.copy(c).addScaledVector(sd, this.u).setY(c.y + 1); for (const q of w.bodies(p, t3, 1.25 * S)) { if (hit.has(q)) continue; hit.set(q, 1); strikeAt(w, p, q, a, 0, sd.clone(), x.mul, { kb: 17, up: 6 }); } w.smash(t3, 1.1, 60); }
          if (id === 'shock' && this.own && (tk -= dt) <= 0) { tk = 0.45; for (const q of w.bodies(p, t3.copy(c).setY(c.y + 0.8), 2.4 * S)) strikeAt(w, p, q, a, 0, V(), 0.36 * x.mul, { kb: 0, up: 0.6 }); }
          if (id === 'pit' && this.own && (tk -= dt) <= 0) { const n1 = !this.n1; this.n1 = 1; tk = 0.55; for (const q of w.bodies(p, t3.copy(c).setY(c.y + 0.6), 1.9 * S)) strikeAt(w, p, q, a, 0, V(), (n1 ? 0.8 : 0.4) * x.mul, { kb: 0, up: n1 ? 0 : 5, st: n1 ? 'root' : a.st }); }
          return; }
        if (!this.own || this.t < 0.6) return; let q = null;
        for (const m of w.enemies(p)) { if (m.rag || m.safe > 0 || m.held || m.pos.y - c.y > 1 || m.pos.y - c.y < -0.7 || m.flyM && !m.ground) continue; const dx = m.pos.x - c.x, dz = m.pos.z - c.z, u = dx * sd.x + dz * sd.z, v = dx * f.x + dz * f.z; if (this.wide ? Math.abs(u) < this.wide + 0.2 && Math.abs(v) < R + 0.15 : Math.hypot(dx, dz) < R + 0.25) { q = m; break; } }
        if (!q) for (const u of w.minions) if (u.p !== p && !(u.p.team && u.p.team === p.team) && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < R + 0.3 && Math.abs(u.pos.y - c.y) < 1) { q = u; break; }
        if (q) { who = q; w.emit({ t: 'end', id: this.id, o: [...arr(c).slice(0, 2), +c.z.toFixed(2)] }); if (!q.minion && T.hoist) w.emit({ t: 'act', p: p.id, id: this.id + 'h', mk: { k: 'hoist', y: T.hoist, h: T.hold, sn: id }, m: arr(c), d: [f.x, f.y, f.z], v: q.id, sd: 1 }); }
      }, impact() {
        if (this.hot) return; this.hot = this.t || 0.01; this.life = Math.max(this.life, this.t + T.hold + 1); w.fx.snap && w.fx.snap(this); const o = c.clone().setY(c.y + 0.6); if (!this.own) { if (id === 'cage') cage(this); return; }
        const q = who, hitOne = (mul, y) => q && strikeAt(w, p, q, a, 0, V(), mul * x.mul, { kb: 0, up: 0, ...y });
        if (id === 'bear') hitOne(1, { st: a.st && a.st !== 'root' ? a.st : 'root', st2: 'bleed' }); else if (id === 'net' || id === 'snare') hitOne(0.55, { st: ['burn', 'poison', 'freeze', 'slow', 'weaken', 'bleed'].includes(a.st) ? a.st : null });
        else if (id === 'wire') { area(w, p, o, 3 * S, a, x.mul, 95, { kb: 13, up: 7 }); } else if (id === 'mine') area(w, p, o, 3.3 * S, a, 1.15 * x.mul, 130, { kb: 13, up: 11 });
        else if (id === 'spring') { if (q) strikeAt(w, p, q, a, 0, f.clone(), 0.5 * x.mul, { kb: 9, up: 19 }); } else if (id === 'trapdoor') { w.smash(t3.copy(c).setY(c.y - 0.6), 1.7 * S, 900); hitOne(0.5, { st: 'root', up: -2 }); } else if (id === 'glue') hitOne(0.3, { st: 'slow' }); else if (id === 'cage') { cage(this); hitOne(0.4); }
      } });
    }
    function cage(e) { make('build', w, p, { ...a, k: 'build', form: 'cage', mat: a.el === 'ice' ? 'ice' : a.el === 'nature' ? 'wood' : 'metal', dmg: 0, st: null }, { ...x, id: e.id + 'b', at: e.c.clone(), m: e.c.clone(), d: e.d.clone(), g: undefined, dur: 4 }); }
  };
  // ───── ropes ─────
  F.rope = (w, p, a, x) => {
    if (!x.at) p.play('throw', 0.4, { face: 1 }); const f = x.d.clone().setY(0).normalize(), o = x.o.clone(), h = w.ray(o, x.d, 30 * (a.r || 1), G.qStatic); let top = null, n = f.clone().negate(), hold = null, air = false;
    if (h) { const P = o.clone().addScaledVector(x.d, h.d); if (P.y > p.pos.y + 2 && Math.abs(h.n.y) < 0.7) { n.set(h.n.x, 0, h.n.z).normalize(); hold = h.o.block || h.o.mover || null; const g = floorAt(w, P.x - n.x * 0.35, P.y + 7, P.z - n.z * 0.35, 7.5); top = P.clone().addScaledVector(n, 0.42); if (g !== null && g > P.y - 0.2) { top.y = g + 0.1; top.lip = g; } } // caught the edge above
      else if (h.n.y < -0.5) { top = P.clone(); top.y -= 0.05; hold = h.o.block || null; } // a ceiling
    }
    if (!top) { // nothing overhead: is there a drop in front?
      for (let r = 0.6; r < 7; r += 0.3) { const g = floorAt(w, p.pos.x + f.x * r, p.pos.y + 1, p.pos.z + f.z * r, 60); if (g === null || g < p.pos.y - 2.6) { if (x.d.y > 0.12 && g === null) break; top = V(p.pos.x + f.x * (r + 0.25), p.pos.y + 0.15, p.pos.z + f.z * (r + 0.25)); top.lip = p.pos.y; n.copy(f); hold = p.floor && p.floor.block; break; } }
    }
    if (!top) { air = true; top = p.pos.clone().addScaledVector(f, 4.5); top.y += 10; const up = w.ray({ x: top.x, y: p.pos.y + 1.6, z: top.z }, { x: 0, y: 1, z: 0 }, 9, G.qStatic); if (up) top.y = p.pos.y + 1.2 + up.d; }
    const low = floorAt(w, top.x, top.y - 0.4, top.z, 40), len = clamp(top.y - (low ?? top.y - 22) - 0.15, 2, 40); const mine = w.effects.filter((e) => e.kind === 'rope' && e.p === p && !e.dead); while (mine.length >= 3) mine.shift().dead = true; let tk = 0;
    base(w, p, a, x, 'rope', 60, { top, n, len, air, from: o.clone(), lip: top.lip, S: 1, update(dt) {
      if (hold && hold.alive === false) { this.dead = true; return; } if (!this.own || !a.dmg || a.el === 'phys' || (tk -= dt) > 0) return; tk = 0.6; for (const q of w.enemies(p)) if (q.lad && Math.hypot(q.pos.x - top.x, q.pos.z - top.z) < 1.3 && q.pos.y < top.y && q.pos.y > top.y - len - 1) strikeAt(w, p, q, a, 0, V(), 0.5 * x.mul, { kb: 0, up: 0 });
    }, finish() { const i = w.ropes ? w.ropes.indexOf(this) : -1; if (i >= 0) w.ropes.splice(i, 1); } });
    const E = w.effects[w.effects.length - 1]; (w.ropes ||= []).push(E); return E;
  };
  /** Caught by the foot or in a net: lifted up and left dangling. */
  const hoist = (w, p, a, x) => { const q = x.g; if (!q || !w.foe(p, q)) return; const c = x.m.clone(); base(w, p, a, x, 'hoist', a.h, { q, c, y: a.y, sn: a.sn, update() { if (q.hp <= 0 || q.rag) this.dead = true; }, finish() { if (q.held === this) q.held = null; } }); if (q.controlled && !q.rag) { q.stopMove(); q.mv = hang(q, c, a.y, a.h - 0.05, w); q.ground = false; } };
  return { F, hoist };
}

/** Hanging on a rope. Push where you look to climb, pull back to slide, sideways to swing, jump to let go. */
export function climbRope(p, ix, iz, il, dt, grav) {
  const w = p.w, L = w.ropes; let R = p.rope; if (p.ropeT > 0) p.ropeT -= dt; if (!R && (!L || !L.length)) return grav;
  if (R && (R.e.dead || !(w.ropes || []).includes(R.e) || p.mv || p.climb || p.st.stun || p.st.freeze)) { p.rope = R = null; }
  if (!R) {
    if (p.mv || p.climb || p.ropeT > 0 || p.held || p.mount) return grav;
    for (const e of L) { const dx = e.top.x - p.pos.x, dz = e.top.z - p.pos.z, d = Math.hypot(dx, dz), y = e.top.y - p.pos.y; if (d > 0.85 || y < 0.3 || y > e.len + 1.2) continue; if (p.ground && (il < 0.25 || (ix * dx + iz * dz) / (d || 1) < 0.35 && !(y < 1 && il > 0.3))) continue; R = p.rope = { e, y: clamp(p.pos.y, e.top.y - e.len + 0.3, e.top.y - 1.1), x: -dx, z: -dz, vx: p.vel.x * 0.5, vz: p.vel.z * 0.5 }; w.fx.ropeGrab && w.fx.ropeGrab(p, e); break; }
    if (!R) return grav;
  }
  const e = R.e, f = t1.set(Math.sin(p.aimYaw), 0, Math.cos(p.aimYaw)), go = ix * f.x + iz * f.z, sx = ix - f.x * go, sz = iz - f.z * go, deep = Math.max(0.8, e.top.y - R.y), bot = e.top.y - e.len;
  if (p.jb > 0) { p.jb = 0; p.rope = null; p.ropeT = 0.45; p.vel.set(R.vx + ix * 6.5, 8.6, R.vz + iz * 6.5); p.ground = false; p.jg = 0.15; p.started = false; w.fx.jump(p); p.play('leap', 0.4); return grav; }
  const v = p.in.block ? -12 : go > 0.3 ? 5.4 * go : go < -0.3 ? 10.5 * go : 0; R.v = damp(R.v || 0, v, 9, dt); R.y += R.v * dt; // up hand over hand, down in a slide
  const k = 24 / deep; R.vx += (-R.x * k + sx * 9) * dt; R.vz += (-R.z * k + sz * 9) * dt; R.vx *= Math.exp(-0.7 * dt); R.vz *= Math.exp(-0.7 * dt); R.x += R.vx * dt; R.z += R.vz * dt; const m = Math.hypot(R.x, R.z), mx = Math.min(4.5, deep * 0.6); if (m > mx) { R.x *= mx / m; R.z *= mx / m; R.vx *= 0.6; R.vz *= 0.6; }
  if (R.y > e.top.y - 1.05 && go > 0.2 && e.lip !== undefined) { const s = e.n; p.rope = null; p.ropeT = 0.5; p.climb = { t: 0, y: e.lip, x: -s.x, z: -s.z }; p.play('climb', 0.42); return 0; } // over the edge at the top
  R.y = Math.min(R.y, e.top.y - 1); if (R.y < bot + 0.1) { if (go < -0.2 || p.in.block) { p.rope = null; p.ropeT = 0.5; return grav; } R.y = bot + 0.1; }
  t2.set(e.top.x + R.x, R.y, e.top.z + R.z).sub(p.pos); if (t2.length() > 3) { p.rope = null; p.ropeT = 0.4; return grav; } p.vel.set(clamp(t2.x * 14, -9, 9), clamp(t2.y * 16, -14, 14), clamp(t2.z * 14, -9, 9)); p.ground = false; p.jg = 0.08; p.started = false; p.yaw = p.aimYaw; p.lad = { rope: 1 }; return 0;
}
