// What makes the world answer back: wood that catches fire, people who are thrown into walls, and the weather.
import { V, clamp } from './util.js';
import { G } from './groups.js';
const WOOD = new Set(['wood', 'plank', 'green', 'gift', 'cloth']), HEAT = new Set(['fire', 'lava', 'plasma']), WET = new Set(['water', 'ice', 'snow']);
const r2 = (x) => Math.round(x * 100) / 100, t1 = V(), LIFE = 4.6;
export const canBurn = (b) => !!b && b.alive && !b.lock && b.max < 1e8 && WOOD.has(b.mat);
const gap = (b, p, y) => Math.hypot(Math.max(0, Math.abs(p.x - b.p.x) - b.e.x), Math.max(0, Math.abs(p.y + y - b.p.y) - b.e.y - 0.9), Math.max(0, Math.abs(p.z - b.p.z) - b.e.z));

/** Something of element el struck near c: hot things light wood, wet things put it out. Runs where the attack was made. */
export function heat(w, c, r, el) {
  if (HEAT.has(el)) { const L = [...w.near(c, r)].filter((b) => canBurn(b) && !w.fires.has(b)).sort((a, b) => a.p.distanceToSquared(c) - b.p.distanceToSquared(c)).slice(0, 2); if (L.length && w.fires.size < 16) w.emit({ t: 'fire', b: L.map((b) => b.id), g: 0 }); }
  else if (WET.has(el) && w.fires.size) { const L = [...w.fires.keys()].filter((b) => b.p.distanceTo(c) < r + 2.2); if (L.length) w.emit({ t: 'fire', b: L.map((b) => b.id), x: 1 }); }
}
/** Everybody keeps the same list of burning blocks. */
export function setFire(w, ev) { for (const i of ev.b) { const b = w.blocks[i]; if (!b) continue; if (ev.x) { if (w.fires.delete(b)) w.fx.burnt(b, 1); } else if (canBurn(b) && w.fires.size < 24) { w.fires.set(b, { t: 0, g: ev.g | 0, n: 1.1 + (i % 5) * 0.25 }); w.fx.lit(b); } } }
/** The host lets fires spread to the next plank, burn through and singe whoever stands in them. */
export function stepFires(w, dt) {
  if (!w.fires.size) return; const gone = [], next = [], hold = w.mode && w.mode.noRebuild && w.mode.noRebuild();
  for (const [b, f] of w.fires) {
    if (!b.alive) { w.fires.delete(b); w.fx.burnt(b); continue; } f.t += dt; if (!w.host) { if (f.t > LIFE + 3) { w.fires.delete(b); w.fx.burnt(b, 1); } continue; }
    if (f.t > LIFE) { gone.push(b.id); continue; }
    if (f.t > f.n) { f.n += 1.2; if (f.g < (hold ? 0 : 3) && w.fires.size + next.length < 18) { const L = b.nb.filter((n) => canBurn(n) && !w.fires.has(n)); if (L.length && w.rand() < 0.62) next.push([L[Math.floor(w.rand() * L.length)].id, f.g + 1]); } }
    if ((f.s = (f.s || 0) - dt) <= 0) { f.s = 0.5; for (const p of w.players) if (p.hp > 0 && !p.out && !(p.safe > 0) && !p.st.burn && gap(b, p.pos, 0.9) < 0.35) w.hurt(null, p, { dmg: 1.5, st: 'burn', el: 'fire', kb: 0, up: 0 }); }
  }
  for (const [i, g] of next) w.emit({ t: 'fire', b: [i], g }); if (gone.length) { const b = w.blocks[gone[0]]; w.emit({ t: 'brk', p: -1, b: gone, c: [r2(b.p.x), r2(b.p.y), r2(b.p.z)], f: 2 }); }
}

/** A body that flies into a wall: called on the machine that owns the player, every tick while they are limp. */
export function crash(p) {
  const r = p.rag, v = p.vel; if (r.t < 0.06) return; const was = r.was || (r.was = v.clone()), h = Math.hypot(was.x, was.z), on = h > 0.1 ? (v.x * was.x + v.z * was.z) / h : 0; // was: the speed of the whole body, smoothed
  if (h < 5.2 || on > h * 0.62 || r.hitWall > r.t - 0.5) { was.lerp(v, on < h * 0.75 ? 0.1 : 0.3); return; }
  t1.set(was.x / h, 0, was.z / h); was.lerp(v, 0.3); const c = p.pos.clone().setY(p.pos.y + 0.5), hit = p.w.ray(c, t1, 1.5, G.qStatic) || p.w.ray(c.setY(c.y + 0.6), t1, 1.5, G.qStatic); if (!hit || Math.abs(hit.n.y) > 0.6) return; r.hitWall = r.t;
  c.addScaledVector(t1, hit.d); p.w.emit({ t: 'slam', p: p.id, v: r2(h), o: [r2(c.x), r2(c.y), r2(c.z)], d: [r2(t1.x), r2(t1.z)] }); const by = p.w.cur; p.w.cur = null; p.w.smash(c, 0.9, h * 7); p.w.cur = by;
}
export function slammed(w, p, ev) { const v = clamp(+ev.v || 0, 0, 40); w.fx.slam(p, ev.o, v, ev.d); if (w.host && p.hp > 0) w.hurt(null, p, { dmg: clamp((v - 4) * 1.05, 2, 11), kb: 0, up: 0, el: 'phys' }); } // whoever threw them still gets the knockout, see lastBy

/** The wind: a steady breeze with gusts, and every so often a snow squall. The same for everybody, worked out from the clock. */
export function weather(t, seed = 1, out = {}) {
  const s = (seed % 97) * 0.37, P = 52, q = (t + s * 7) % P, up = clamp((q - 34) / 4, 0, 1), dn = clamp((P - q) / 4, 0, 1); out.squall = up * up * (3 - 2 * up) * dn * dn * (3 - 2 * dn);
  const g = Math.max(0, Math.sin(t * 0.43 + s) * Math.sin(t * 0.19 + s * 2.1)), a = s + Math.sin(t * 0.03 + s) * 0.9; out.k = 0.25 + g * 0.55 + out.squall * 1.1; out.x = Math.cos(a) * out.k; out.z = Math.sin(a) * out.k; return out;
}
