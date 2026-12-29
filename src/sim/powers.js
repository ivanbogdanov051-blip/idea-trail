// Power-ups that appear on the map. The host decides where and when; whoever touches one gets it. Everyone draws them.
import { V, fwd, clamp } from './util.js';
import { G } from './groups.js';
import { givePerk } from './travel.js';
import { forge, randomPrompt } from '../forge/forge.js';
const N1 = { k: 'nova', r: 1, s: 1, when: 'end', kb: 12 };
/** arch and el: how it looks. say: what the player reads. st: status and seconds. do: what the finder's own machine sets off. race: also useful on a course. */
export const POWERS = {
  heart: { name: 'Heart', say: '50 health back', arch: 'heart', el: 'blood', col: 0xff4d6d, w: 5 },
  dash: { name: 'Swift boots', say: 'Run much faster for 9 seconds', arch: 'shoe', el: 'wind', col: 0x5fe3ff, st: { speed: 9 }, w: 4, race: 1 },
  might: { name: 'Might', say: 'Hit a third harder for 12 seconds', arch: 'gauntlet', el: 'fire', col: 0xff7a2a, st: { power: 12 }, w: 4 },
  ward: { name: 'Shield', say: 'Shrug off most damage for 7 seconds', arch: 'shield', el: 'light', col: 0x7fb4ff, st: { shield: 7 }, w: 4, race: 1 },
  giant: { name: 'Giant', say: 'Huge and heavy for 9 seconds', arch: 'mushroom', el: 'nature', col: 0x6fdc5a, st: { giant: 9 }, w: 2 },
  feather: { name: 'Moon boots', say: 'Fall slowly and jump far for 11 seconds', arch: 'feather', el: 'light', col: 0xe8f2ff, st: { float: 11 }, w: 3, race: 1 },
  ghost: { name: 'Ghost', say: 'Nobody sees you for 9 seconds', arch: 'skull', el: 'shadow', col: 0xa58bff, st: { invis: 9 }, w: 2 },
  rush: { name: 'Rush', say: 'Abilities come back three times as fast for 10 seconds', arch: 'clock', el: 'time', col: 0xffd84d, st: { rush: 10 }, w: 4, race: 1 },
  refill: { name: 'Refill', say: 'Every ability is ready again', arch: 'book', el: 'arcane', col: 0xc77dff, w: 3, race: 1, do(w, p) { p.cd = p.cd.map(() => 0); p.guard = 100; } },
  wings: { name: 'Wings', say: 'Fly for 11 seconds. Tap jump to flap', arch: 'feather', el: 'wind', col: 0xffffff, fly: 'glide', sec: 11, w: 3, race: 1 },
  jet: { name: 'Jetpack', say: 'Hold jump to fly for 11 seconds', arch: 'missile', el: 'fire', col: 0xff9040, fly: 'jetpack', sec: 11, w: 2, race: 1 },
  blast: { name: 'Blast', say: 'A shockwave around you', arch: 'bomb', el: 'fire', col: 0xff5a2a, w: 3, mk: { ...N1, el: 'fire', dmg: 24, s: 1.9 }, el2: 'fire' },
  frost: { name: 'Frost', say: 'Freezes everyone near you', arch: 'icicle', el: 'ice', col: 0x8fe4ff, w: 3, mk: { ...N1, el: 'ice', dmg: 12, s: 1.9, st: 'freeze', kb: 3 } },
  storm: { name: 'Thunder', say: 'Lightning strikes all around you', arch: 'staff', el: 'lightning', col: 0xffe45a, w: 3, mk: { k: 'strike', el: 'lightning', dmg: 15, s: 1.1, n: 9 } },
  hole: { name: 'Vortex', say: 'Drags everyone in, then bursts', arch: 'magnet', el: 'gravity', col: 0x9a6bff, w: 2, mk: { k: 'feat', form: 'vortex', el: 'gravity', dmg: 8, s: 1.2 } },
  star: { name: 'Star power', say: 'Fast, strong and shielded for 6 seconds', arch: 'star', el: 'light', col: 0xffc83a, st: { speed: 6, power: 6, shield: 6 }, w: 1, race: 1 },
  box: { name: 'Mystery box', say: '', arch: 'gift', el: 'arcane', col: 0xff70c0, w: 3, race: 1 },
};
export const POWER_IDS = Object.keys(POWERS);
const LIFE = 45, near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Where the next one goes: open floor, away from the others. On a course it lies along the part people are running. */
function place(w) {
  const N = w.nav && w.nav.nodes; if (!N || !N.length) return null; const C = w.mode.course && w.map.checks.length ? w.map.checks : null; let from = 0;
  if (C) from = Math.min(...w.players.filter((p) => !p.out).map((p) => p.cp));
  for (let k = 0; k < (w.map.big ? 90 : 40); k++) {
    let n; if (C) { const i = clamp(from + Math.floor(Math.random() * 4), 0, C.length - 2), t = Math.random(), a = C[i], b = C[i + 1]; n = w.nav.nearest({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }, 5); } else n = N[Math.floor(Math.random() * N.length)]; if (w.map.big && n && !w.players.some((p) => p.hp > 0 && near2(p.pos, n) < 48)) continue;
    if (!n || !n.block.alive || n.y < w.map.killY + 1.2 || w.map.waterY !== undefined && n.y < w.map.waterY + 1 || n.block.role === 'bounce') continue; if (!C && n.e.length < (w.flat ? 2 : 5)) continue;
    const gap = w.flat ? (a) => Math.hypot(a.x - n.x, a.y - n.y) : (a) => near2(a, n); // seen from the side, higher up is also far away
    if (w.pups.some((u) => gap(u) < 6) || w.players.some((p) => p.hp > 0 && gap(p.pos) < 3)) continue; return n;
  } return null;
}
/** The host's side, once per step. */
export function stepPowers(w, dt) {
  const M = w.mode; for (const u of w.pups) u.t += dt; if (!w.host || !w.live || w.sandbox || !M || M.powers === false || M.noAbilities || M.over) return;
  if ((w.pupT = (w.pupT ?? 4) - dt) <= 0) {
    const big = M.powers || 1, max = Math.round((M.course ? 4 : 3) * big); w.pupT = (M.course ? 3.2 : 6.5) / big + Math.random() * 2;
    if (w.pups.length < max) { const n = place(w); if (n) { const L = POWER_IDS.filter((k) => !M.course || POWERS[k].race); let r = Math.random() * L.reduce((s, k) => s + POWERS[k].w, 0), id = L[0]; for (const k of L) if ((r -= POWERS[k].w) <= 0) { id = k; break; } w.emit({ t: 'pu', id: (w.pupN = (w.pupN || 0) + 1), k: id, o: [n.x, +n.y.toFixed(2), n.z] }); } }
  }
  for (const u of w.pups.slice()) {
    if (u.t > LIFE || !w.near({ x: u.x, y: u.y - 0.2, z: u.z }, 0.15).size) { w.emit({ t: 'px', id: u.id }); continue; } if (u.t < 0.5) continue;
    for (const p of w.players) if (p.hp > 0 && !p.out && !p.rag && near2(p.pos, u) < 1.25 && p.pos.y > u.y - 1.6 && p.pos.y < u.y + 2.2) { take(w, p, u); break; }
  }
}
function take(w, p, u) {
  const P = POWERS[u.k], ev = { t: 'pg', id: u.id, p: p.id, k: u.k }; if (u.k === 'box') ev.x = randomPrompt(Math.random, w.mode.course ? 'travel' : undefined);
  w.emit(ev); if (u.k === 'heart') { const d = Math.min(50, p.max - p.hp); p.hp += d; w.emit({ t: 'h', f: -1, to: p.id, hp: +p.hp.toFixed(1), d: -Math.max(1, Math.round(d)), k: [0, 0, 0], s: [], el: 'light', c: 0, dot: 1 }); }
}
/** Every machine: the pick-up itself. Only the finder's machine casts what is inside. */
export function gotPower(w, ev) {
  const i = w.pups.findIndex((u) => u.id === ev.id), u = w.pups[i], P = POWERS[ev.k], p = w.players[ev.p]; if (i >= 0) w.pups.splice(i, 1); if (!P || !p) return; if (P.st) for (const s in P.st) p.addStatus(s, P.st[s]);
  const add = ev.x && lend(w, p, String(ev.x)); w.fx.power(p, u || { ...p.pos, k: ev.k }, P, add ? add.name : ''); if (!p.controlled) return; if (P.do) P.do(w, p);
  const act = (mk) => w.emit({ t: 'act', mk, p: p.id, id: p.id + '.' + (w.eid++), m: [p.pos.x, p.pos.y, p.pos.z], d: [Math.sin(p.aimYaw), 0, Math.cos(p.aimYaw)], v: -1, sd: 1 + Math.floor(Math.random() * 1e5) });
  if (P.mk) act(P.mk); if (P.fly) { givePerk(p, P.fly, w.time + P.sec); act({ k: 'gear', tid: P.fly, el: P.el, dur: P.sec, perk: 1 }); p.fuel = 4.5; }
}
const LEND = 25;
/** A mystery box lends one more ability for a while. Everyone needs to know it, so its effects can be drawn. */
function lend(w, p, text) {
  if (p.loan) giveBack(w, p); const s = { ...forge(text), loan: 1 }; if (s.trigger === 'passive' || s.trigger === 'toggle') s.trigger = 'press'; p.specs = [...p.specs, s]; const i = p.specs.length - 1; p.cd[i] = 0; p.passT[i] = 1; p.loan = { s, t: LEND }; if (w.fx.armed) w.fx.armed(p); return s;
}
export function giveBack(w, p) { const L = p.loan; if (!L) return; p.loan = null; const i = p.specs.indexOf(L.s); if (i < 0) return; if (p.charging && p.charging.slot === i) p.charging = null; p.inst = p.inst.filter((x) => x.slot !== i); p.specs = p.specs.filter((s) => s !== L.s); p.cd.splice(i, 1); p.passT.splice(i, 1); p.prevAb.length = Math.min(p.prevAb.length, i); if (w.fx.armed) w.fx.armed(p); }
export function stepLoan(p, dt) { if (p.loan && (p.loan.t -= dt) <= 0) giveBack(p.w, p); }
/** The closest one worth a detour, for the bots. */
export function wanted(w, p, r) { let b = null, d = r; for (const u of w.pups) { const q = Math.hypot(u.x - p.pos.x, u.z - p.pos.z); if (q < d && Math.abs(u.y - p.pos.y) < 2.2 && !(u.k === 'heart' && p.hp > 70)) { d = q; b = u; } } return b; }
