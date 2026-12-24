// Eight more games. Same shape as the rules in modes.js: the host decides, `s` is what everyone else is told.
import { V, clamp } from './util.js';
import { G } from './groups.js';
import { forge, randomPrompt } from '../forge/forge.js';
import { ALL_IDEAS } from '../forge/ideas.js';

export const MORE = {
  flag: { name: 'Capture the flag', grade: 'blue', map: 'canyon', time: 170, team: true, min: 3, goal: 'Take their flag back to your camp. First to 3.', tip: 'The carrier is slower. Bridges, walls and speed all help. Touch your own flag to send it home.' },
  infect: { name: 'Frost tag', grade: 'black', map: 'village', time: 80, team: false, min: 3, goal: 'One player is frost, and every touch makes another. Stay warm for 80 seconds.', tip: 'Climb, block paths and keep moving. If everyone freezes, the taggers win.' },
  chaos: { name: 'Power swap', grade: 'black', map: 'market', time: 125, team: false, goal: 'Everyone gets the same two surprise powers, and they change every 20 seconds. First to 6 knockouts.', tip: 'Your own powers stay too. Read the new ones and use them at once.' },
  giant: { name: 'Giant hunt', grade: 'blue', map: 'toytown', time: 130, team: false, goal: 'Knock out the giant to become the giant. Be the giant for 35 seconds in total.', tip: 'The giant is tough and hits harder. Hunt together, then turn on each other.' },
  bridge: { name: 'Bridge rush', grade: 'green', map: 'isles', time: 140, team: false, course: true, bonus: 'wooden bridge', goal: 'First to the last island. Everyone gets a bridge spell.', tip: 'Stepping stones go the long way round. A bridge goes straight, until someone breaks it.' },
  snowball: { name: 'Snowball war', grade: 'green', map: 'trenches', time: 110, team: false, kit: 1, goal: 'Everyone gets snowballs and the power they just made. First to 40 points.', tip: 'A hit is 1 point and a knockout is 3. A perfect block is 1 point too, so watch them throw.' },
  storm: { name: 'Blizzard', grade: 'black', map: 'tundra', time: 125, team: false, lives: 1, goal: 'The storm closes in. Two lives, last one standing.', tip: 'Outside the circle the cold hurts. Push rivals out, or build cover inside.' },
  wreck: { name: 'Demolition', grade: 'green', map: 'toytown', time: 90, team: false, goal: 'Smash the toy town. Most points when time runs out.', tip: 'Blocks are 1 point, gold is worth more, and a knockout is 5. Big blasts and hammers do best.' },
};
/** A short surprise that is fun at once: no rides or slow builds. */
const surprise = (r = Math.random) => { for (let i = 0; i < 12; i++) { const t = r() < 0.7 ? ALL_IDEAS[Math.floor(r() * ALL_IDEAS.length)] : randomPrompt(r), s = forge(t); if (['press', 'charge'].includes(s.trigger) && s.cd <= 7 && (s.style === 'melee' || s.style === 'ranged') && !s.acts.some((a) => a.k === 'ride')) return t; } return 'fire sword with a flame wave'; };
const quick = (t, cd) => Object.assign(forge(t), { cd });
const floorAt = (w, x, z, from = 14) => { const h = w.ray({ x, y: from, z }, { x: 0, y: -1, z: 0 }, from + 4, G.qStatic); return h ? from - h.d : null; };

export const moreRules = (Mode, elim) => {
  const say = Mode.prototype.event;
  return {
    flag: {
      init() { this.s.a = this.s.b = 0; this.s.fl = this.w.map.flags.map((f) => [-1, f.x, f.y, f.z, 0]); this.backT = [0, 0]; },
      home(i) { const f = this.w.map.flags[i]; this.s.fl[i] = [-1, f.x, f.y, f.z, 0]; },
      speedOf(p) { return this.s.fl && this.s.fl.some((f) => f[0] === p.id) ? 0.86 : 1; },
      rules(dt) {
        const w = this.w, F = this.s.fl; F.forEach((f, i) => {
          const own = i + 1; if (f[0] >= 0) {
            const p = w.players[f[0]]; if (p.hp <= 0 || p.rag) { const y = floorAt(w, p.pos.x, p.pos.z, p.pos.y + 2), lost = y === null || p.pos.y < -1.5; if (lost) this.home(i); else this.s.fl[i] = [-1, +p.pos.x.toFixed(1), +y.toFixed(1), +p.pos.z.toFixed(1), 1]; this.backT[i] = 14; this.say(lost ? 'The flag is back home' : p.name + ' dropped the flag'); return; }
            const b = w.map.flags[p.team - 1]; if (Math.hypot(p.pos.x - b.x, p.pos.z - b.z) < 2.3 && Math.abs(p.pos.y - b.y) < 2.5) { this.home(i); p.score++; if (p.team === 1) this.s.a++; else this.s.b++; w.emit({ t: 'ev', k: 'cap', p: p.id }); if (this.s.a >= 3) this.teamWin(1, 'Red took 3 flags'); else if (this.s.b >= 3) this.teamWin(2, 'Blue took 3 flags'); } return;
          }
          if (f[4] && (this.backT[i] -= dt) <= 0) { this.home(i); return; }
          for (const p of w.players) { if (p.hp <= 0 || p.rag || Math.hypot(p.pos.x - f[1], p.pos.z - f[3]) > 1.5 || Math.abs(p.pos.y - f[2]) > 2) continue; if (p.team === own) { if (f[4]) { this.home(i); this.say(p.name + ' returned the flag', 1); break; } } else { f[0] = p.id; f[4] = 1; this.say(p.name + (own === 1 ? ' has the red flag' : ' has the blue flag'), 1); break; } }
        });
      },
      event(ev) { say.call(this, ev); if (ev.k === 'cap') { const p = this.w.players[ev.p]; this.w.fx.goal(p.team, p.pos.clone()); } },
      onKO(q) { this.back(q, 3); }, timeUp() { if (this.s.a === this.s.b && !this.extra) { this.extra = 1; this.limit += 30; this.say('Next flag wins', 1); return; } const c = this.s.a - this.s.b; this.teamWin(c > 0 ? 1 : c < 0 ? 2 : this.best((p) => p.kos).team, c ? 'More flags' : 'More knockouts'); },
      row: (p) => p.score + (p.score === 1 ? ' flag' : ' flags'), hint(p) { const F = this.s.fl; if (!F) return ''; if (F[2 - p.team] && F[2 - p.team][0] === p.id) return 'Bring it home!'; return F[p.team - 1][0] >= 0 ? 'They have your flag' : F[2 - p.team][0] >= 0 ? 'Protect the carrier' : ''; },
      goalFor(p) { const F = this.s.fl, mine = F[p.team - 1], theirs = F[2 - p.team], B = this.w.map.flags[p.team - 1], at = (f) => ({ x: f[1], y: f[2], z: f[3], r: 0.5 }); if (theirs[0] === p.id) return { at: { ...B, r: 0.8 } }; if (mine[0] >= 0) return p.id % 4 < 2 || theirs[0] >= 0 ? { who: mine[0], fight: 1 } : { at: at(theirs) }; if (mine[4]) return { at: at(mine) }; if (theirs[0] >= 0) return { fight: 1 }; return p.id % 4 < 2 || this.w.t % 50 > 32 ? { at: at(theirs) } : { at: { x: B.x, y: 0, z: B.z * 0.55, r: 4 }, fight: 1 }; },
    },
    infect: {
      dmgScale: 0.55, init() { this.w.players.forEach((p) => { p.team = 1; p.score = 0; }); this.s.v = this.w.players.map(() => 1); this.s.f = -1; },
      speedOf(p) { return p.team === 2 ? 1.1 : 1; }, freeze(p, by) { this.s.v[p.id] = 2; this.w.emit({ t: 'ev', k: 'inf', p: p.id, by: by ? by.id : -1 }); if (by) by.score++; },
      rules() {
        const w = this.w; if (this.s.f < 0) { if (w.t < 3) return; const p = w.players[Math.floor(Math.random() * w.players.length)]; this.s.f = p.id; this.freeze(p); this.say(p.name + ' is frost. Run!', 1); return; }
        for (const p of w.players) { if (p.team !== 2 || p.hp <= 0 || p.rag || p.st.freeze || p.st.stun) continue; for (const q of w.players) if (q.team === 1 && q.hp > 0 && !(q.safe > 0.4) && !(q.blk && q.guard > 25 && q.blk.t < 1.2) && Math.hypot(q.pos.x - p.pos.x, q.pos.y - p.pos.y, q.pos.z - p.pos.z) < 1.35) { this.freeze(q, p); break; } }
        if (!w.players.some((p) => p.team === 1 && !p.left)) this.win(w.players.filter((p) => p.id === this.s.f || p.score > 0).map((p) => p.id), 'Everyone froze');
      },
      onKO(q, p) { if (q.team === 1) this.freeze(q, p && p.team === 2 ? p : null); this.back(q, 1.6); }, timeUp() { const A = this.w.players.filter((p) => p.team === 1); this.win((A.length ? A : [this.best((q) => q.score)]).map((p) => p.id), 'Still warm'); },
      event(ev) { say.call(this, ev); if (ev.k === 'inf') { const p = this.w.players[ev.p]; p.team = 2; this.w.fx.frosted(p); } }, always() { if (!this.w.host && this.s.v) this.s.v.forEach((t, i) => { const p = this.w.players[i]; if (p && p.team !== t) { p.team = t; this.w.fx.frosted(p); } }); },
      row: (p) => (p.team === 2 ? 'frost' : 'warm'), hint(p) { return this.s.f < 0 ? 'Someone is about to turn to frost' : p.team === 2 ? 'Touch the warm ones!' : 'Stay warm. Run!'; },
      goalFor(p) { if (p.team === 2) return { chase: 1 }; let f = null, d = 1e9; for (const q of this.w.players) if (q.team === 2 && q.hp > 0) { const L = q.pos.distanceTo(p.pos); if (L < d) { d = L; f = q; } } return f ? { flee: 1, from: f.id } : { wander: 1 }; },
    },
    chaos: {
      init() { this.own = this.w.players.map((p) => p.kit(4)); this.next = 0; }, rules() { if (this.w.t >= this.next) { this.next = this.w.t + 20; const a = surprise(); let b = a; for (let i = 0; i < 8 && b === a; i++) b = surprise(); this.w.emit({ t: 'ev', k: 'swap', d: [a, b] }); } this.s.n = Math.ceil(this.next - this.w.t); },
      event(ev) { say.call(this, ev); if (ev.k === 'swap') { const S = ev.d.slice(0, 2).map((t) => String(t).slice(0, 160)); this.w.players.forEach((p, i) => p.setSpecs([...this.own[i].filter((s) => s.starter), ...S.map((t) => forge(t)), ...this.own[i].filter((s) => !s.starter)])); this.w.fx.swapped(S.map((t) => forge(t).name)); } },
      onKO(q, p) { if (p) { p.score++; if (p.score >= 6) return this.win([p.id], 'Six knockouts'); } this.back(q, 2); }, row: (p) => p.score + ' / 6', hint() { return this.s.n > 0 && this.s.n <= 5 ? 'New powers in ' + this.s.n : ''; },
    },
    giant: {
      init() { this.s.gi = -1; this.wait = 2.5; }, speedOf(p) { return this.s.gi === p.id ? 0.92 : 1; },
      grow(p) { this.w.emit({ t: 'ev', k: 'big', p: p.id }); this.s.gi = p.id; },
      event(ev) { say.call(this, ev); if (ev.k === 'big') { this.s.gi = ev.p; const p = this.w.players[ev.p]; for (const q of this.w.players) if (q.max !== 100) { q.max = 100; q.hp = Math.min(q.hp, 100); } p.max = 280; if (p.hp > 0) p.hp = 280; this.w.fx.grown(p); } },
      always() { for (const p of this.w.players) if (this.s.gi === p.id) { p.big = 1.7; p.isBig = 1; } else if (p.isBig) { p.isBig = 0; p.big = p.st.giant ? 1.7 : 0; } },
      rules(dt) { const w = this.w; if (this.s.gi < 0) { if ((this.wait -= dt) <= 0) { const A = w.players.filter((p) => p.hp > 0); if (A.length) { const p = A.sort((a, b) => a.score - b.score || Math.random() - 0.5)[0]; this.grow(p); this.say(p.name + ' is the giant', 1); } } return; } const g = w.players[this.s.gi]; if (g.hp > 0) { g.score += dt; if (g.score >= 35) this.win([g.id], 'Giant for 35 seconds'); } },
      onKO(q, p) { this.back(q, 2); if (q.id !== this.s.gi) { if (p && p.id === this.s.gi) p.score += 2; return; } if (p && p.hp > 0 && p !== q) { this.grow(p); this.say(p.name + ' took down the giant!', 1); } else { this.s.gi = -1; this.wait = 1.5; } },
      row: (p) => Math.floor(p.score) + ' / 35 s', hint(p) { return this.s.gi === p.id ? 'You are the giant' : ''; }, goalFor(p) { return this.s.gi >= 0 && this.s.gi !== p.id && (p.id + Math.floor(this.w.t / 9)) % 4 ? { fight: 1, who: this.s.gi } : { fight: 1 }; },
    },
    snowball: {
      init() { for (const p of this.w.players) p.setSpecs([...p.kit(0), quick('throw a snowball', 0.45), quick('hold to throw a giant snowball', 2.6), quick('build a snow barricade', 6), ...p.kit(1).slice(p.kit(0).length)]); }, dmgScale: 0.9,
      pay(p, n) { p.score += n; if (p.score >= 40) this.win([p.id], 'Forty points'); }, onHit(q, p, d, bl) { if (bl === 2) return this.pay(q, 1); if (p && p !== q && d > 2) this.pay(p, 1); }, onKO(q, p) { if (p) this.pay(p, 3); this.back(q, 1.8); }, row: (p) => p.score + ' / 40',
    },
    storm: {
      init() { this.w.players.forEach((p) => (p.lives = 2)); const r = this.w.rand; this.C = [[0, 0, 27]]; let x = 0, z = 0; for (const R of [19, 12.5, 7, 3.2, 0.5]) { const a = r() * 6.28, d = (this.C.at(-1)[2] - R) * 0.45 * r(); x += Math.sin(a) * d; z += Math.cos(a) * d; this.C.push([x, z, R]); } },
      circle(t) { const T = [8, 28, 48, 68, 88, 108], M = 12; for (let i = 0; i < 5; i++) { const e = T[i + 1]; if (t < e) { const k = clamp((t - (e - M)) / M, 0, 1), a = this.C[i], b = this.C[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, k > 0 ? 1 : 0, b]; } } return [...this.C[5], 0, this.C[5]]; },
      out(p) { const c = this.circle(this.w.t); return Math.hypot(p.pos.x - c[0], p.pos.z - c[1]) > c[2]; },
      rules(dt) { const w = this.w; for (const p of w.players) if (p.hp > 0 && !p.out && !(p.safe > 0) && this.out(p)) { p.dot = (p.dot || 0) + (4.5 + w.t * 0.055) * dt; p.cold = 1; } const m = this.circle(w.t)[3]; if (m && !this.mv) this.say('The storm is closing in', 1); this.mv = m; },
      spot() { const c = this.circle(this.w.t), a = Math.random() * 6.28; for (let i = 0; i < 8; i++) { const x = c[0] + Math.sin(a + i) * c[2] * 0.6, z = c[1] + Math.cos(a + i) * c[2] * 0.6, y = floorAt(this.w, x, z); if (y !== null && y > -1) return { x, y, z, yaw: a + i + Math.PI }; } return this.w.map.spawns[0]; }, onKO(q) { elim(this, q); },
      timeUp() { const p = this.best((q) => (q.out ? -1 : q.lives * 1000 + q.hp)); this.win([p.id], 'Outlasted the storm'); }, row: (p) => (p.out ? 'out' : p.lives > 1 ? '2 lives' : 'last life'), hint(p) { return !p.out && p.hp > 0 && this.out(p) ? 'Get back in the circle!' : ''; },
      goalFor(p) { const c = this.circle(this.w.t + 4); return Math.hypot(p.pos.x - c[0], p.pos.z - c[1]) > c[2] * 0.75 ? { at: { x: c[0], y: 0, z: c[1], r: Math.max(1, c[2] * 0.5) } } : { fight: 1 }; },
    },
    wreck: {
      init() {}, dmgScale: 0.7, onBreak(p, L) { if (!p || this.over) return; let n = 0; for (const b of L) n += b.pts || 0; if (n) { p.score += n; this.w.emit({ t: 'ev', k: 'pts', p: p.id, n, o: [+L[0].p.x.toFixed(1), +L[0].p.y.toFixed(1), +L[0].p.z.toFixed(1)] }); } }, onKO(q, p) { if (p) p.score += 5; this.back(q, 1.8); },
      event(ev) { say.call(this, ev); if (ev.k === 'pts') this.w.fx.points(this.w.players[ev.p], ev.n, V(...ev.o)); }, timeUp() { const p = this.best((q) => q.score); this.win([p.id], 'Most smashed'); }, row: (p) => p.score + ' points', goalFor() { return { smash: 1 }; },
    },
  };
};
