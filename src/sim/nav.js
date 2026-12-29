// Walkability grid built from the real map geometry using only the base running jump.
// Bots path over it, and the map builder uses it to prove that every goal can be reached without abilities.
import { clamp } from './util.js';
export const JUMP_V = 10.4, GRAV = 24, RUN = 8;
const STEP = 0.55, SAFE = 0.7;
export function jumpReach(dh) { // horizontal metres coverable when landing dh higher
  const d = JUMP_V * JUMP_V - 2 * GRAV * dh; if (d < 0) return 0;
  return RUN * ((JUMP_V + Math.sqrt(d)) / GRAV) * SAFE;
}
export class Nav {
  /** later: build a little at a time with work(ms), for maps too big to do in one go. */
  constructor(world, bounds, later) { this.w = world; this.solid = (c) => { const o = world.owner.get(c.handle); return !!(o && o.block && o.block.role !== 'plat'); }; /* 2D planks never block the way up */ this.nodes = []; this.cells = new Map(); this.b = bounds; this.job = this.build(bounds); this.ready = false; if (!later) this.work(1e9); }
  work(ms) { if (this.ready) return true; const end = performance.now() + ms; do { const s = this.job.next(); if (s.done) { this.ready = true; this.job = null; break; } this.part = s.value; } while (performance.now() < end); return this.ready; }
  * build(bounds) {
    const world = this.w;
    const R = world.R, ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), up = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    const top = bounds.maxY + 3, len = top - bounds.minY + 1;
    for (let x = Math.ceil(bounds.minX); x <= bounds.maxX; x++) { yield (x - bounds.minX) / (bounds.maxX - bounds.minX) * 0.3; for (let z = Math.ceil(bounds.minZ); z <= bounds.maxZ; z++) {
      const hits = []; ray.origin = { x: x + 0.02, y: top, z: z + 0.02 };
      world.phys.intersectionsWithRay(ray, len, true, (h) => { const o = world.owner.get(h.collider.handle); if (o && o.block && h.normal.y > 0.62) hits.push([top - h.timeOfImpact, o.block]); return true; });
      if (!hits.length) continue;
      hits.sort((a, b) => b[0] - a[0]);
      const list = []; let lastY = 1e9;
      for (const [y, block] of hits) {
        if (lastY - y < 0.3) continue;
        up.origin = { x: x + 0.02, y: y + 0.12, z: z + 0.02 };
        const h = world.phys.castRay(up, 1.65, true, undefined, undefined, undefined, undefined, this.solid);
        lastY = y; if (h || block.noNav) continue;
        const n = { i: this.nodes.length, x, y, z, block, e: [] }; this.nodes.push(n); list.push(n.i);
      }
      if (list.length) this.cells.set(x + ',' + z, list);
    } }
    yield* this.link();
  }
  at(x, z) { return this.cells.get(x + ',' + z); }
  clear(a, b, h) { // is the air between two points free of blocks?
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6;
    const r = new this.w.R.Ray({ x: a.x, y: a.y + h, z: a.z }, { x: dx / d, y: dy / d, z: dz / d });
    return !this.w.phys.castRay(r, d, true, undefined, undefined, undefined, undefined, this.solid);
  }
  * link() {
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const ring = []; for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z); if (d >= 1 && d <= 6.2) ring.push([x, z, d]); }
    ring.sort((a, b) => a[2] - b[2]);
    for (const n of this.nodes) {
      if (n.i % 40 === 0) yield 0.3 + n.i / this.nodes.length * 0.7;
      let open = 0;
      for (const [dx, dz] of D4) {
        const l = this.at(n.x + dx, n.z + dz); let ok = false;
        if (l) for (const j of l) {
          const m = this.nodes[j], dh = m.y - n.y, diag = dx && dz;
          if (Math.abs(dh) <= STEP) { if (diag) { const p = this.at(n.x + dx, n.z), q = this.at(n.x, n.z + dz); const near = (L) => L && L.some((k) => Math.abs(this.nodes[k].y - n.y) <= STEP); if (!near(p) || !near(q)) continue; } if (!this.clear(n, m, 0.75)) continue; n.e.push([j, Math.hypot(dx, dz) + Math.abs(dh), 0]); ok = true; }
        }
        if (!ok && !(dx && dz) && !(dz && this.w.flat)) open++;
      }
      if (this.w.flat && n.block.role === 'plat') { let k = -1; for (const j of this.at(n.x, n.z)) { const y = this.nodes[j].y; if (y < n.y - 0.6 && y > n.y - 7 && (k < 0 || y > this.nodes[k].y)) k = j; } if (k >= 0) n.e.push([k, 1.4 + (n.y - this.nodes[k].y) * 0.15, 3]); } // drop through the planks
      if (!open && !this.w.flat) continue; if (open) n.edge = 1;
      let made = 0;
      for (const [dx, dz, d] of ring) {
        if (made > 14) break;
        const l = this.at(n.x + dx, n.z + dz); if (!l) continue;
        for (const j of l) {
          const m = this.nodes[j], dh = m.y - n.y;
          if (n.e.some((q) => q[0] === j)) continue;
          if (dh > 1.75 || dh < -7 || !open && dh <= STEP) continue;
          if (d < 2.3 && Math.abs(dh) <= STEP && d < 1.5) continue;
          if (d > jumpReach(dh)) continue;
          if (dh < -0.6 && d < 3) { if (!this.clear({ x: n.x, y: n.y, z: n.z }, { x: m.x, y: n.y, z: m.z }, 0.8)) continue; n.e.push([j, d + 0.6 - dh * 0.15, 2]); made++; continue; }
          const midx = (n.x + m.x) / 2, midz = (n.z + m.z) / 2, my = Math.max(n.y, m.y) + 1.5;
          const A = { x: n.x, y: n.y + 0.5, z: n.z }, M = { x: midx, y: my, z: midz }, B = { x: m.x, y: m.y + 0.5, z: m.z };
          if (!this.clear(A, M, 0.2) || !this.clear(M, B, 0.2)) continue;
          n.e.push([j, d * 1.25 + 1.2 + Math.max(0, dh), 1]); made++;
        }
      }
    }
  }
  nearest(p, maxR = 6, dead = false) {
    let best = null, bd = 1e9; const cx = Math.round(p.x), cz = Math.round(p.z);
    for (let r = 0; r <= maxR; r++) {
      for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
        if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r) continue;
        const l = this.at(x, z); if (!l) continue;
        for (const j of l) { const n = this.nodes[j]; if (!dead && !n.block.alive) continue; const dy = p.y - n.y; const d = Math.hypot(n.x - p.x, n.z - p.z) + (dy < -0.6 ? -dy * 4 : dy * 0.7); if (d < bd) { bd = d; best = n; } }
      }
      if (best && r >= 1 && bd < r + 1) break;
    }
    return best;
  }
  path(from, to, { ignoreBroken = false, max = 14000, avoid } = {}) {
    const N = this.nodes; if (!from || !to) return null; if (from === to) return [from];
    const g = new Map([[from.i, 0]]), prev = new Map(), heap = [[0, from.i]], done = new Set();
    const push = (it) => { heap.push(it); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[i][0] <= heap[a][0]) break; [heap[i], heap[a]] = [heap[a], heap[i]]; i = a; } } return t; };
    const H = (n) => Math.hypot(n.x - to.x, n.y - to.y, n.z - to.z);
    let steps = 0, best = from, bh = H(from);
    while (heap.length && steps++ < max) {
      const [, i] = pop(); if (done.has(i)) continue; done.add(i);
      const n = N[i]; if (n === to) { best = to; break; }
      const h = H(n); if (h < bh) { bh = h; best = n; }
      for (const [j, c, ty] of n.e) {
        if (done.has(j)) continue; const m = N[j]; if (!ignoreBroken && !m.block.alive) continue;
        const ng = g.get(i) + c + (n.edge && m.edge ? 0.35 : 0) + (avoid ? avoid(m) : 0);
        if (ng < (g.get(j) ?? 1e9)) { g.set(j, ng); prev.set(j, [i, ty]); push([ng + H(m), j]); }
      }
    }
    if (best !== to && !this.partial) return null;
    const out = []; let c = best.i; while (c !== from.i) { const [p, ty] = prev.get(c); out.push({ ...pick(N[c]), ty }); c = p; } out.push({ ...pick(from), ty: 0 }); return out.reverse();
  }
  reach(from) { const seen = new Set([from.i]), q = [from.i]; while (q.length) { const n = this.nodes[q.pop()]; for (const [j] of n.e) if (!seen.has(j)) { seen.add(j); q.push(j); } } return seen; }
}
const pick = (n) => ({ i: n.i, x: n.x, y: n.y, z: n.z });
