// The rules of the free for all. It has no end; every knockout earns a credit for a new ability, and falling costs you all the ones you made.
import { V } from './util.js';
import { placeAt } from './giant.js';
export const OPEN_MODE = { ffa: { name: 'Free for all', grade: 'black', map: 'wilds', time: 1e9, team: false, open: 1, powers: 5, goal: 'No end, no teams. Every knockout earns you a new ability. Fall, and you lose them all.', tip: 'Take out whoever is on a streak for a double reward.' } };
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const openRules = () => ({ ffa: {
  init() { const n = this.w.players.length; this.s.cr = Array(n).fill(0); this.s.k = Array(n).fill(0); this.s.b = -1; this.rg = 0; },
  /** Someone new in this seat. */
  fresh(p, credits) { p.score = 0; p.kos = 0; p.lastBy = undefined; this.s.cr[p.id] = credits; this.s.k[p.id] = 0; this.crownIt(); },
  crownIt() { let b = -1; this.s.k.forEach((k, i) => { if (k >= 3 && (b < 0 || k > this.s.k[b])) b = i; }); if (b !== this.s.b) { this.s.b = b; if (b >= 0) this.say(`${this.w.players[b].name} is on a streak. Double reward!`, 1); } },
  onKO(q, p) { const w = this.w; if (p) { const paid = this.s.b === q.id ? 2 : 1; p.score += paid; this.s.cr[p.id] = Math.min(9, this.s.cr[p.id] + paid); this.s.k[p.id]++; if (p.hp > 0) this.heal(p, 35); w.emit({ t: 'ev', k: 'earn', p: p.id, n: paid }); } this.s.k[q.id] = 0; if (this.fell) this.fell(q); this.crownIt(); this.back(q, 4); },
  heal(p, n, q) { const w = this.w, d = Math.min(n, p.max - p.hp); if (d < 1) return; p.hp += d; w.emit({ t: 'h', f: -1, to: p.id, hp: +p.hp.toFixed(1), d: -Math.round(d), k: [0, 0, 0], s: [], el: 'light', c: 0, dot: 1, ...(q ? { q: 1 } : {}) }); },
  /** Come back near the action, but never right next to someone. */
  spot(q) { let b = null, bs = -1e9; for (const s of this.w.map.spawns) { let d = 999; for (const e of this.w.players) if (e !== q && e.hp > 0) d = Math.min(d, D(e.pos, s)); const v = (d < 18 ? d * 3 - 90 : -Math.abs(d - 32)) + Math.random() * 16; if (v > bs) { bs = v; b = s; } } return b; },
  rules(dt) { const w = this.w; for (const p of w.players) if (p.forging) { if (w.time > p.forging) p.forging = 0; else if (p.hp > 0) { p.safe = Math.max(p.safe, 0.5); if (!(p.fgT > w.time)) { p.fgT = w.time + 1; w.emit({ t: 'st', p: p.id, s: 'shield', d: 1.3 }); } } } if ((this.rg -= dt) > 0) return; this.rg = 1; for (const p of w.players) if (p.hp > 0 && p.hp < p.max && w.time - (p.lastAt ?? -99) > 6 && !p.st.burn && !p.st.poison) this.heal(p, 5, 1); },
  event(ev) { if (ev.k === 'say') this.w.fx.say(ev.m, ev.c); if (ev.k === 'earn') { const p = this.w.players[ev.p]; if (p && p.me) this.w.fx.earn && this.w.fx.earn(ev.n); } },
  row(p) { const k = this.s.k[p.id] || 0; return (k >= 3 ? `${k} in a row  ` : '') + p.score; },
  hint(p) { const q = placeAt(p.pos.x, p.pos.z); return q ? q.name : 'The Wilds'; },
  /** Bots look for a fight nearby; otherwise they walk to another place. */
  goalFor(p) {
    const w = this.w; let foe = null, d = 34; for (const q of w.players) if (q !== p && q.hp > 0 && !q.forging && !q.st.invis) { const k = D(q.pos, p.pos) + (this.s.b === q.id ? -8 : 0) + ((q.id * 5 + p.id * 3) % 7); if (k < d) { d = k; foe = q; } } if (foe) return { fight: 1, who: foe.id };
    if (!p.goTo || D(p.pos, p.goTo) < 9 || w.time > p.goT) { const L = w.map.spawns; let b = null, bs = 1e9; for (let i = 0; i < 6; i++) { const s = L[Math.floor(Math.random() * L.length)], k = D(s, p.pos); if (k > 24 && k < bs) { bs = k; b = s; } } p.goTo = b || L[0]; p.goT = w.time + 28; }
    const k = Math.min(1, 24 / (D(p.pos, p.goTo) || 1)), x = p.pos.x + (p.goTo.x - p.pos.x) * k, z = p.pos.z + (p.goTo.z - p.pos.z) * k; return { at: { x, y: w.map.at(x, z), z, r: 1 }, run: 1 };
  },
} });
