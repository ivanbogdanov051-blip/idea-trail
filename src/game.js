// Runs a whole match: forging, rounds, scoring. The host decides; clients follow. Offline play is a host with no clients.
import { World } from './sim/world.js';
import { MODES, pickModes, makeMode, buildMap } from './sim/modes.js';
import { verify } from './sim/maps.js';
import { Bot } from './sim/bots.js';
import { forge, randomPrompt } from './forge/forge.js';
import { isStarter, starter } from './forge/starters.js';
import { V, rng, clamp } from './sim/util.js';
import { clash, fresh } from './colors.js';
import { randomStyle } from './style.js';
const BOTS = ['Kesha', 'Lumi', 'Otso', 'Pavo', 'Sanna', 'Tuuli', 'Rauno', 'Vieno'], NEED = 3, SLOTS = 6; export const FORGE_T = 120;
import { OPEN, OPEN_CAP } from './open.js';
const clean = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 160);
export class Game {
  /** ui: roster, forge, ready, load, count, live, result, final, left, say */
  constructor(R, stage, ui, { me, net = null, skill = 0.6, quick = 1 }) { Object.assign(this, { R, stage, ui, me, net, skill, quick }); this.host = !net || net.role === 'host'; this.seats = []; this.my = 0; this.prev = []; this.round = 0; this.phase = 'lobby'; this.w = null; this.acc = 0; this.tk = 0; this.input = { x: 0, z: 0, jump: false, punch: false, block: false, ab: [] }; }
  seat(name, look, x = {}) { return { name, look, sty: x.conn ? x.conn.meta.sty : x.bot ? randomStyle() : this.me.sty || '', bot: 0, wins: 0, specs: [], starter: this.me.starter && !x.conn && !x.bot ? this.me.starter : 'dash', ready: false, conn: null, ...x }; }
  // ───── lobby ─────
  open(cap) { this.cap = cap; this.seats = [this.seat(this.me.name, this.me.look)]; this.roster(); }
  join(c) { if (this.wild) return this.joinOpen(c); let i = this.seats.findIndex((s) => s.empty); const s = this.seat(this.unique(c.meta.name), c.meta.look, { conn: c }); const used = this.seats.map((q) => q.look); if (clash(s.look, used)) s.look = fresh(used); this.seats.push(s); this.roster(); if (this.seats.length >= this.cap) this.fullT = setTimeout(() => this.phase === 'lobby' && this.seats.length >= this.cap && this.begin(), 1800); }
  unique(n) { let k = clean(n).trim() || 'Player', i = 2; const b = k; while (this.seats.some((s) => s.name === k)) k = b.slice(0, 11) + ' ' + i++; return k; }
  fill() { const used = new Set(this.seats.map((s) => s.name)); while (this.seats.length < this.cap) { const n = BOTS.filter((b) => !used.has(b))[Math.floor(Math.random() * (BOTS.length - used.size))] || 'Bot ' + this.seats.length; used.add(n); this.seats.push(this.seat(n, fresh(this.seats.map((q) => q.look)), { bot: 1, ready: true })); } }
  view() { return this.seats.map((s) => ({ name: s.name, look: s.look, sty: s.sty, bot: s.bot, wins: s.wins, ready: s.ready })); }
  roster() { const v = this.view(); this.seats.forEach((s, i) => s.conn && this.net.tx(s.conn, { t: 'roster', v, i, cap: this.cap, ph: this.phase })); this.ui.roster(v, this.my, this.cap); }
  askFill() { if (this.host) { if (this.phase === 'lobby') { this.fill(); this.begin(); } } else this.net.send({ t: 'fill' }); }
  begin() { if (this.phase !== 'lobby' && this.phase !== 'final') return; clearTimeout(this.fullT); if (this.net) this.net.lock(); for (const s of this.seats) { s.wins = 0; s.specs = []; s.again = 0; } this.prev = []; this.round = 0; this.nextRound(); }
  // ───── rounds (host) ─────
  nextRound() { this.round++; const id = this.forceMode || pickModes(this.seats.length, this.prev, Math.random, this.flat); this.prev.push(id); this.phase = 'forge'; this.seats.forEach((s) => (s.ready = !!s.bot)); const r = Math.random; this.seats.forEach((s) => { if (s.bot) s.starter = this.botStart(id, r); if (s.bot) this.setSpec(s, this.botIdea(id, r), s.specs.length < SLOTS ? s.specs.length : this.round % SLOTS); }); const m = { t: 'forge', id, round: this.round, sec: this.sec || FORGE_T }; this.tell(m); this.onForge(m); this.deadline = setTimeout(() => this.launch(), FORGE_T * 1000 + 1200); }
  botStart(id, r) { const L = MODES[id].course ? ['dash', 'leap', 'leap'] : ['dash', 'leap', 'charge', 'charge', 'blink']; return L[Math.floor(r() * L.length)]; }
  botIdea(id, r) { const c = MODES[id].course; return randomPrompt(r, c ? ['travel', 'mvshoot', 'dashmel', 'travel', 'mv', 'ride'][Math.floor(r() * 6)] : ['ball', 'sumo', 'wreck'].includes(id) ? ['nova', 'mel', 'wave', 'obj', 'nova'][Math.floor(r() * 5)] : undefined); }
  setSpec(s, text, slot) { text = clean(text); slot = clamp(slot | 0, 0, Math.min(SLOTS - 1, s.specs.length)); s.specs[slot] = text; s.fresh = text; }
  tell(m) { for (const s of this.seats) if (s.conn) this.net.tx(s.conn, m); }
  /** The starting ability can be changed in every build phase. */
  pick(id) { if (!isStarter(id)) return; this.me.starter = id; if (this.host) { if (this.seats[this.my]) this.seats[this.my].starter = id; } else this.net.send({ t: 'start', id }); }
  submit(text, slot) { this.lastSlot = slot; if (this.host) { this.setSpec(this.seats[this.my], text, slot); this.seats[this.my].ready = true; this.checkReady(); } else this.net.send({ t: 'spec', text: clean(text), slot }); }
  checkReady() { if (this.phase !== 'forge') return; this.roster(); if (this.seats.every((s) => s.ready)) { clearTimeout(this.deadline); this.deadline = setTimeout(() => this.launch(), 700); } }
  launch() {
    if (this.phase !== 'forge') return; clearTimeout(this.deadline); this.phase = 'load'; for (const s of this.seats) if (!s.ready) { this.setSpec(s, randomPrompt(), Math.min(s.specs.length, SLOTS - 1)); s.ready = true; }
    const id = this.prev.at(-1); let seed = 1 + Math.floor(Math.random() * 1e6); // only hand out maps proven beatable
    for (let k = 0; k < 10; k++) { const w = new World(this.R, { map: buildMap(id, seed), mode: makeMode(id), players: this.seats.map((s) => ({ name: s.name, controlled: 1 })), seed }); const bad = verify(w); w.free(); if (!bad.length) break; seed = (seed * 7 + 13) % 1e6 + 1; }
    this.loaded = new Set(); const m = { t: 'go', id, seed, specs: this.seats.map((s) => s.specs), starts: this.seats.map((s) => s.starter), fresh: this.seats.map((s) => s.fresh || ''), v: this.view() }; this.tell(m); this.start(m); this.isLoaded(this.my); this.loadT = setTimeout(() => this.countdown(), 9000);
  }
  isLoaded(i) { if (!this.loaded) return; this.loaded.add(i); if (this.phase === 'load' && this.seats.every((s, k) => s.bot || this.loaded.has(k))) this.countdown(); }
  countdown() { if (this.phase !== 'load') return; clearTimeout(this.loadT); this.phase = 'count'; this.tell({ t: 'count' }); this.onCount(); }
  onCount() { this.phase = 'count'; this.ui.count(); this.cdT = setTimeout(() => { this.phase = 'live'; if (this.w) this.w.live = true; this.ui.live(); }, 3600 * this.quick); }
  finish(o) { this.phase = 'over'; for (const i of o.ids) if (this.seats[i]) this.seats[i].wins++; const champs = this.seats.map((s, i) => (s.wins >= NEED ? i : -1)).filter((i) => i >= 0), m = { t: 'over', ids: o.ids, why: o.why, wins: this.seats.map((s) => s.wins), champs }; this.tell(m); this.onOver(m); this.nextT = setTimeout(() => { if (champs.length) { this.phase = 'final'; this.tell({ t: 'final', champs }); this.onFinal(champs); } else this.nextRound(); }, 7000 * this.quick); }
  again() { if (this.host) this.vote(this.my); else this.net.send({ t: 'again' }); }
  vote(i) { this.seats[i].again = 1; const n = this.seats.filter((s) => !s.bot), y = n.filter((s) => s.again).length; if (y >= n.length) this.begin(); else { this.tell({ t: 'votes', y, n: n.length }); this.ui.votes(y, n.length); } }
  // ───── both sides ─────
  onForge(m) { this.phase = 'forge'; if (!this.host && this.me.starter) this.net.send({ t: 'start', id: this.me.starter }); this.round = m.round; this.dropWorld(); this.ui.forge(m); }
  dropWorld() { clearTimeout(this.cdT); if (this.w) { this.stage.unload(); this.w.free(); this.w = null; } }
  start(m) {
    this.dropWorld(); this.phase = 'load'; const cl = !this.host; this.ui.load(m); this.w = new World(this.R, { map: buildMap(m.id, m.seed), mode: makeMode(m.id), seed: m.seed, host: this.host, nav: this.host, fx: this.stage.fxp, debris: [60, 110, 170][this.stage.tier], send: (ev) => this.out(ev), players: m.v.map((s, i) => ({ name: s.name, look: s.look, sty: s.sty, bot: !!s.bot, me: i === this.my, controlled: i === this.my || this.host && !!s.bot, skill: this.skill, specs: [starter(m.starts && m.starts[i]), ...(m.specs[i] || []).slice(0, SLOTS).map((t) => forge(clean(t)))] })) });
    this.over = false; this.wt = 0; if (m.snap) this.applySnap(m.snap); this.stage.load(this.w); if (m.snap) for (const u of m.snap.u) this.w.recv({ t: 'pu', ...u }); if (cl) this.net.send({ t: 'loaded' });
  }
  onOver(m) { this.phase = 'over'; if (this.w) this.w.live = false; m.wins.forEach((n, i) => { if (this.seats[i]) this.seats[i].wins = n; }); this.ui.result(m); }
  onFinal(c) { this.phase = 'final'; this.ui.final(c); }
  // ───── network ─────
  out(ev) { if (!this.net) return; if (this.host) this.tell({ t: 'e', e: ev }); else if (ev.t !== 'md') this.net.send({ t: 'e', e: ev }); }
  msg(d, c) {
    if (this.host) {
      const i = this.seats.findIndex((s) => s.conn === c); if (i < 0) return; const w = this.w; if (this.wild && this.openMsg(d, i)) { this.got = (this.got || 0) + 1; return; }
      switch (d.t) {
        case 'e': { const e = d.e; if (!w || !e || typeof e !== 'object') return; if (!this.allowed(e, i)) return; this.got = (this.got || 0) + 1; w.recv(e); if (e.t !== 'hq' && e.t !== 'bk') for (const s of this.seats) if (s.conn && s.conn !== c) this.net.tx(s.conn, d); break; }
        case 's': if (w && Array.isArray(d.p) && d.p[0] === i && w.players[i] && !w.players[i].controlled) { w.players[i].unpack(d.p, w.time); this.units(d.u, i); } break;
        case 'spec': if (this.phase === 'forge') { this.setSpec(this.seats[i], d.text, d.slot); this.seats[i].ready = true; this.checkReady(); } break;
        case 'start': if (this.phase === 'forge' && isStarter(d.id)) this.seats[i].starter = d.id; break;
        case 'loaded': this.isLoaded(i); break; case 'fill': this.askFill(); break; case 'again': if (this.phase === 'final') this.vote(i); break;
      } return;
    }
    switch (d.t) {
      case 'roster': this.my = d.i; this.cap = d.cap; this.seats = d.v.map((s) => ({ ...s })); this.ui.roster(d.v, d.i, d.cap); break; case 'forge': this.onForge(d); break; case 'seat': this.onSeat(d); break; case 'go': if (d.open) { this.startOpen(d); this.onReady(); break; } this.seats = d.v.map((s) => ({ ...s })); this.start(d); break; case 'count': this.onCount(); break; case 'over': this.onOver(d); break; case 'final': this.onFinal(d.champs); break; case 'votes': this.ui.votes(d.y, d.n); break;
      case 'e': if (this.w && d.e) { const s = this.seats[d.e.p ?? d.e.f]; if (s && !s.bot) this.got = (this.got || 0) + 1; this.w.recv(d.e); } break; case 'S': if (this.w) { for (const p of d.p) if (p[0] !== this.my && this.w.players[p[0]]) this.w.players[p[0]].unpack(p, d.w); if (d.b && this.w.mode) this.w.mode.net = d.b; this.units(d.u, -1); } break; case 'left': this.ui.left(d.n); break;
    }
  }
  /** A client may only speak for its own player. */
  allowed(e, i) { switch (e.t) { case 'act': case 'mv': case 'warp': case 'chg': case 'punch': case 'jp': case 'st': case 'ctl': return e.p === i; case 'hq': return e.f === i && Number.isFinite(e.d) && e.d >= 0 && e.d <= 90; case 'brk': return (e.p === i || e.p === -1) && Array.isArray(e.b) && e.b.length < 400; case 'fire': return Array.isArray(e.b) && e.b.length < 60; case 'slam': return e.p === i && Number.isFinite(e.v) && Array.isArray(e.o) && e.o.every(Number.isFinite); case 'end': return typeof e.id === 'string'; case 'mh': return true; case 'bk': return true; case 'wh': return Array.isArray(e.w) && e.w.length < 200 && Number.isFinite(e.d); default: return false; } }
  units(u, from) { if (!u || !this.w) return; for (const [id, i, x, y, z] of u) { const e = this.w.effects.find((q) => q.id === id); if (!e || !e.units || !e.units[i] || e.own) continue; const p = e.units[i].pos, k = p.distanceToSquared({ x, y, z }) > 16 ? 1 : 0.35; p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k; } }
  packUnits() { if ((this.uk = (this.uk || 0) + 1) % 4) return undefined; const r = (x) => Math.round(x * 10) / 10, L = []; for (const e of this.w.effects) if (e.own && e.units) for (const u of e.units) if (u.hp > 0 && L.length < 24) L.push([e.id, u.i, r(u.pos.x), r(u.pos.y), r(u.pos.z)]); return L.length ? L : undefined; }
  sync() { const w = this.w, n = this.net; if (!n || !w) return; if (this.host) { const d = { t: 'S', w: w.time, p: w.players.map((p) => (p.controlled ? p.pack() : p.buf.length ? [p.id, ...this.last(p)] : p.pack())), u: this.packUnits() }; const b = w.mode && w.mode.body; if (b) { const t = b.translation(), q = b.rotation(), r = (x) => Math.round(x * 1000) / 1000; d.b = [r(t.x), r(t.y), r(t.z), r(q.x), r(q.y), r(q.z), r(q.w)]; } for (const s of this.seats) if (s.conn) n.tx(s.conn, d, true); } else { const p = w.players[this.my]; if (p) n.send({ t: 's', p: p.pack(), u: this.packUnits() }, null, true); } }
  last(p) { const b = p.buf[p.buf.length - 1]; return [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.yaw, b.ay, b.ap, b.f]; }
  leave(c) { if (this.wild) return this.leaveOpen(c); const i = this.seats.findIndex((s) => s.conn === c); if (i < 0) return; const s = this.seats[i]; s.conn = null; this.tell({ t: 'left', n: s.name }); this.ui.left(s.name); if (this.phase === 'lobby') { clearTimeout(this.fullT); this.seats.splice(i, 1); return this.roster(); } s.bot = 1; s.ready = true; if (!s.specs.length || this.phase === 'forge' && s.specs.length < this.round) this.setSpec(s, randomPrompt(), s.specs.length); if (this.w && this.w.players[i]) this.takeOver(this.w.players[i]); if (this.phase === 'load') this.isLoaded(i); if (this.phase === 'forge') this.checkReady(); if (this.phase === 'final' && this.seats.filter((q) => !q.bot).every((q) => q.again)) this.begin(); }
  takeOver(p) { const w = this.w; p.bot = true; p.controlled = true; p.buf.length = 0; const t = p.pos; p.body.setBodyType(this.R.RigidBodyType.Dynamic, true); p.body.lockRotations(true, true); p.body.setTranslation({ x: t.x, y: t.y + 1.05, z: t.z }, true); p.started = false; p.skill = this.skill; p.brain = new Bot(w, p); for (const e of w.effects) if (e.p === p) e.own = true; }
  // ───── clock ─────
  tick(dt) {
    const w = this.w; if (!w) return 1; this.acc += Math.min(dt, 0.12); let n = 0; const H = 1 / 60; while (this.acc >= H && n < 6) { this.acc -= H; n++; const p = w.players[this.my]; if (p && this.phase === 'live' && !this.auto) { const I = this.input; Object.assign(p.in, I); p.in.ab = I.ab.slice(); if (I.done) I.done(); p.aimYaw = this.stage.look.yaw; p.aimPitch = w.flat ? this.stage.look.pitch : clamp(this.stage.look.pitch + (p.fpv ? 0 : 0.1), -1.25, 1.2); p.assist = this.touch ? 0.88 : 0.95; } else if (p && !p.brain) Object.assign(p.in, { x: 0, z: 0, jump: false, punch: false, block: false, dn: false, ab: [] }); for (const q of w.players) (q.pp = q.pp || q.pos.clone()).copy(q.pos); w.step(H); if (++this.tk % (this.wild && this.host && this.net && this.net.conns.length > 3 ? 4 : 3) === 0) this.sync(); if (this.wild) this.openTick(H); if (this.host && this.phase === 'live' && w.mode.over && !this.over) { this.over = true; const o = w.mode.over; setTimeout(() => this.phase === 'live' && this.finish(o), 900 * this.quick); } if (!this.w) return 1; } if (n >= 6) this.acc = 0; return this.acc / H;
  }
  quit() { this.closed = 1; clearTimeout(this.deadline); clearTimeout(this.loadT); clearTimeout(this.nextT); clearTimeout(this.fullT); this.dropWorld(); if (this.net) this.net.close(); this.phase = 'gone'; }
}
Object.assign(Game.prototype, OPEN);
