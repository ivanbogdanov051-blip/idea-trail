// Eleven more races. Same shape as the rules in modes.js; tracks are in race-maps.js.
import { V, clamp } from './util.js';
import { forge } from '../forge/forge.js';
import { TRAVELS } from '../forge/pack/index.js';

export const RACES = {
  prix: { name: 'Grand prix', grade: 'blue', map: 'circuit', time: 130, team: false, course: true, bonus: 'always drive a race car', goal: 'Everyone gets a race car. First to finish the laps wins.', tip: 'Traps, walls and oil hurt a car that cannot stop. Boost pads are free.' },
  sled: { name: 'Sled run', grade: 'green', map: 'slope', time: 90, team: false, course: true, bonus: 'always ride a sled', goal: 'Everyone gets a sled. First to the bottom of the pass.', tip: 'Hit the pink pads before the jumps. Air control and knockback decide the rest.' },
  lastone: { name: 'Last one out', grade: 'black', map: 'carousel', time: 110, team: false, course: true, goal: 'Whoever is last when the clock runs down is out. Stay ahead until you are alone.', tip: 'Speed at the right moment beats speed all the time. Pull the leader back.' },
  avalanche: { name: 'Outrun the avalanche', grade: 'black', map: 'gully', time: 90, team: false, course: true, lives: 1, goal: 'The snow is coming down behind you. Get to the gate, or be the last one it catches.', tip: 'Clear the logs in front, never fight for long. Leaps and boosts buy seconds.' },
  wings: { name: 'Wing race', grade: 'blue', map: 'skyway', time: 130, team: false, course: true, bonus: 'wings', goal: 'Everyone gets wings. First to the last island.', tip: 'Look down to dive for speed. The wind columns lift you back up.' },
  hooks: { name: 'Hook race', grade: 'blue', map: 'gorge', time: 150, team: false, course: true, bonus: 'grappling hook', goal: 'Everyone gets a grappling hook. First to the top of the gorge.', tip: 'Hook the wooden beams or the next ledge. The stones on the side are the slow way.' },
  breakout: { name: 'Breakthrough', grade: 'green', map: 'walls', time: 130, team: false, course: true, bonus: 'giant hammer smash', goal: 'Ten walls block the road. Smash through or hop round, first one out wins.', tip: 'Explosions, cars and hammers open the short way. Holes close again after a while.' },
  relay: { name: 'Team race', grade: 'blue', map: ['glacier', 'slope', 'walls'], time: 130, team: true, min: 3, course: true, goal: 'Two teams. The first team with everyone over the line wins.', tip: 'Your slowest runner counts. Clear the road for them, or hold the others back.' },
  beacon: { name: 'Beacon dash', grade: 'green', map: ['village', 'rooftops', 'canyon', 'toytown'], time: 100, team: false, goal: 'Touch the beacon and it jumps somewhere else. First to 7.', tip: 'Anything that crosses the map fast: portals, zip lines, cannons, leaps.' },
  rapids: { name: 'Broken river', grade: 'black', map: 'rapids', time: 120, team: false, course: true, goal: 'The ice cracks behind every step. First down the river.', tip: 'Do not stop. The floes you break slow down whoever follows.' },
  mystery: { name: 'Mystery travel', grade: 'green', map: ['skyway', 'gorge', 'climb', 'isles'], time: 150, team: false, course: true, goal: 'Every checkpoint gives you a new way to travel. First to the end.', tip: 'Read the new name, then use it straight away. The next one is only a checkpoint off.' },
};
const TRIPLIST = [...TRAVELS].filter(([, t]) => !['rewind', 'mark', 'swap'].includes(t.tid)).map(([id]) => id.replace(/_/g, ' '));
const near = (path, p) => { let b = 0, bd = 1e9; for (let i = 1; i < path.length; i++) { const a = path[i - 1], c = path[i], dx = c[0] - a[0], dz = c[2] - a[2], L = dx * dx + dz * dz || 1, t = clamp(((p.x - a[0]) * dx + (p.z - a[2]) * dz) / L, 0, 1), d = Math.hypot(a[0] + dx * t - p.x, a[2] + dz * t - p.z) + Math.abs(a[1] + (c[1] - a[1]) * t - p.y) * 0.3; if (d < bd) { bd = d; b = a[3] + (c[3] - a[3]) * t; } } return b; };
/** The point and heading some metres down a track. */
export function along(path, d) { let i = 1; while (i < path.length - 1 && path[i][3] < d) i++; const a = path[i - 1], c = path[i], t = (d - a[3]) / ((c[3] - a[3]) || 1); return { x: a[0] + (c[0] - a[0]) * t, y: a[1] + (c[1] - a[1]) * t, z: a[2] + (c[2] - a[2]) * t, yaw: Math.atan2(c[0] - a[0], c[2] - a[2]) }; }

export function raceRules(Mode, elim, base) {
  const ev0 = Mode.prototype.event, line = (why) => function () { for (const p of this.w.players) if (p.cp >= this.w.map.checks.length) return this.win([p.id], why); };
  const lapEvent = function (ev) { if (ev.k !== 'cp') return ev0.call(this, ev); const m = this.w.map, c = m.checks[ev.i] || {}, last = ev.i >= m.checks.length - 1; this.w.fx.check(this.w.players[ev.p], ev.i, m.checks.length, last ? 'Finish!' : c.end ? (c.lap + 1 >= m.laps ? 'Last lap!' : `Lap ${c.lap + 1} of ${m.laps}`) : ''); };
  return {
    prix: { ...base, dmgScale: 0.4, kbScale: 0.7, rules: line('Took the flag'), event: lapEvent, row(p) { const m = this.w.map, c = m.checks[Math.min(p.cp, m.checks.length - 1)]; return p.cp >= m.checks.length ? 'done' : `lap ${c.lap || 1} / ${m.laps}`; } },
    sled: { ...base, dmgScale: 0.4, rules: line('First down the pass') },
    lastone: {
      ...base, dmgScale: 0.4, init() { const n = this.w.players.length; this.next = n < 3 ? 42 : n < 4 ? 30 : 22; this.s.n = this.next; this.s.x = -1; }, event: lapEvent,
      rules() {
        const w = this.w, A = this.alive(); if (A.length <= 1) return this.win(A.length ? [A[0].id] : [w.players[0].id], 'Never last when it counted'); const back = A.slice().sort((a, b) => a.prog - b.prog)[0]; this.s.x = back.id; this.s.n = Math.max(0, Math.ceil(this.next - w.t));
        if (this.s.n <= 3 && this.s.n > 0 && this.told !== this.s.n) { this.told = this.s.n; if (this.s.n === 3) this.say(back.name + ' is last!', 1); }
        if (w.t >= this.next) { this.next = w.t + 15; if (back.hp > 0) w.ko(back, null, 'last'); if (!back.out) { back.out = true; back.respawnAt = 0; } this.say(back.name + ' is out', 1); }
      },
      onKO(q, p, why) { if (why === 'last') q.out = true; else this.back(q, 1); }, timeUp() { const A = this.alive().sort((a, b) => b.prog - a.prog); this.win([A[0].id], 'Furthest ahead'); },
      row(p) { if (p.out) return 'out'; const A = this.w.players.filter((q) => !q.out).sort((a, b) => b.prog - a.prog); return ['1st', '2nd', '3rd', '4th'][A.indexOf(p)] || ''; }, hint(p) { return p.out ? '' : this.s.x === p.id ? `You are last! ${this.s.n}` : `Last one out in ${this.s.n}`; },
    },
    avalanche: {
      ...base, dmgScale: 0.35, dist(t) { const u = Math.max(0, t - 5); return -16 + u * 4.5 + u * u * 0.035; }, at(p) { return near(this.w.map.path, p.pos); }, init() { this.w.players.forEach((p) => (p.lives = 1)); },
      rules() { const w = this.w, d = this.dist(w.t); if (!this.warned && w.t > 4) { this.warned = 1; this.say('Avalanche! Run!', 1); } for (const p of w.players) { if (p.out || p.hp <= 0) continue; if (p.cp >= w.map.checks.length) return this.win([p.id], 'Beat the avalanche'); if (this.at(p) < d) w.ko(p, null, 'snow'); } const A = this.alive(); if (!A.length) this.win([this.best((q) => q.prog).id], 'The last one it caught'); },
      spot(q) { const C = this.w.map.checks, d = this.dist(this.w.t + 1) + 16; let i = Math.max(0, q.cp - 1); while (i < C.length - 2 && near(this.w.map.path, C[i]) < d) i++; q.cp = Math.max(q.cp, i + 1); return C[i]; },
      onKO(q, p, why) { if (why === 'snow') q.out = true; else this.back(q, 0.8); }, row(p) { return p.out ? 'buried' : p.cp >= this.w.map.checks.length ? 'safe' : Math.max(0, Math.round(this.at(p) - this.dist(this.w.t))) + ' m ahead'; }, hint(p) { const g = p.out || p.hp <= 0 ? 99 : this.at(p) - this.dist(this.w.t); return g < 11 ? 'It is right behind you!' : ''; },
    },
    wings: { ...base, rules: line('Landed first') }, hooks: { ...base, rules: line('First to the top') }, breakout: { ...base, rules: line('Broke out first'), goalFor: () => ({ course: 1, clear: 1 }) },
    relay: {
      ...base, rules() { const n = this.w.map.checks.length, s = this.s; for (const [t, k] of [[1, 'a'], [2, 'b']]) { const T = this.w.players.filter((p) => p.team === t); s[k] = T.filter((p) => p.cp >= n).length; if (T.length && s[k] === T.length) return this.teamWin(t, (t === 1 ? 'Red' : 'Blue') + ' are all home'); } },
      init() { this.s.a = this.s.b = 0; }, timeUp() { const f = (t) => { const T = this.w.players.filter((p) => p.team === t); return T.reduce((s, p) => s + p.prog, 0) / (T.length || 1); }; this.teamWin(f(1) >= f(2) ? 1 : 2, 'Further along'); },
      goalFor(p) { return p.cp >= this.w.map.checks.length ? { fight: 1 } : { course: 1 }; }, hint(p) { return p.cp >= this.w.map.checks.length ? 'You are home. Help the others!' : ''; },
    },
    beacon: {
      dmgScale: 0.5, init() { this.s.b = null; this.s.n = 0; this.wait = 1; },
      place() { const w = this.w, N = w.nav, S = this.ok || (this.ok = [...N.reach(N.nearest(w.map.spawns[0], 4))].map((i) => N.nodes[i]).filter((n) => n.y > -1 && !n.edge)), P = this.s.b || [0, 0, 0]; let b = null, bs = -1e9; for (let i = 0; i < 40; i++) { const n = S[Math.floor(Math.random() * S.length)]; if (!n || !n.block.alive) continue; const d = w.players.map((p) => Math.hypot(p.pos.x - n.x, p.pos.z - n.z)), s = Math.min(18, Math.hypot(n.x - P[0], n.z - P[2])) + Math.min(9, ...d) * 1.4 - (Math.max(...d) - Math.min(...d)) * 0.35; if (s > bs) { bs = s; b = n; } } if (b) { this.s.b = [b.x, +b.y.toFixed(2), b.z]; this.s.n++; } },
      rules(dt) { if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.place(); return; } const b = this.s.b; if (!b) { this.wait = 0.5; return; } for (const p of this.w.players) if (p.hp > 0 && !p.rag && Math.hypot(p.pos.x - b[0], p.pos.z - b[2]) < 1.5 && Math.abs(p.pos.y + 0.6 - b[1]) < 2) { p.score++; this.w.emit({ t: 'ev', k: 'bcn', p: p.id, o: b }); if (p.score >= 7) return this.win([p.id], 'Seven beacons'); this.place(); return; } if ((this.old = this.seen === this.s.n ? (this.old || 0) + dt : 0) > 16) this.place(); this.seen = this.s.n; },
      event(ev) { ev0.call(this, ev); if (ev.k === 'bcn') this.w.fx.beacon(this.w.players[ev.p], V(...ev.o)); }, onKO(q) { this.back(q, 1.6); }, row: (p) => p.score + ' / 7', goalFor() { const b = this.s.b; return b ? { at: { x: b[0], y: b[1], z: b[2], r: 0.4 }, run: 1 } : { fight: 1 }; },
    },
    rapids: {
      ...base, init() { this.touch = new Map(); }, rules() { const w = this.w, ids = []; for (const p of w.players) { if (p.cp >= w.map.checks.length) return this.win([p.id], 'First down the river'); if (p.hp <= 0 || !p.ground && !p.rag) continue; for (const b of w.near({ x: p.pos.x, y: p.pos.y - 0.2, z: p.pos.z }, 0.12)) if (b.alive && b.role === 'floe' && !this.touch.has(b)) { this.touch.set(b, w.time + 1.15); w.emit({ t: 'ev', k: 'crk', b: b.id }); } } for (const [b, t] of this.touch) if (w.time > t) { if (b.alive) ids.push(b.id); this.touch.delete(b); } if (ids.length) w.emit({ t: 'brk', b: ids, c: [0, 2, 0], f: 1.5 }); },
      event(ev) { ev0.call(this, ev); if (ev.k === 'crk' && this.w.blocks[ev.b]) this.w.fx.crack(this.w.blocks[ev.b], 0.15, 1); },
    },
    mystery: {
      ...base, rules: line('Travelled furthest'), init() { this.own = this.w.players.map((p) => p.specs.slice(-5)); this.q = []; if (this.w.host) this.w.players.forEach((p) => this.deal(p)); }, deal(p) { this.w.emit({ t: 'ev', k: 'trip', p: p.id, d: TRIPLIST[Math.floor(Math.random() * TRIPLIST.length)] }); },
      event(ev) { ev0.call(this, ev); if (ev.k === 'cp' && this.w.host && ev.i > 0 && ev.i < this.w.map.checks.length - 1) this.deal(this.w.players[ev.p]); if (ev.k === 'trip' && typeof ev.d === 'string' && this.w.players[ev.p]) this.q[ev.p] = ev.d.slice(0, 80); },
      always() { this.w.players.forEach((p, i) => { const t = this.q[i]; if (!t || p.mv || p.charging || p.controlled && p.hp <= 0) return; this.q[i] = null; const cd = p.cd.slice(), n = this.own[i].length, s = forge(t); p.setSpecs([...this.own[i], s]); for (let k = 0; k < n; k++) p.cd[k] = cd[k] || 0; this.w.fx.gave(p, s.name); }); },
    },
  };
}
