// Free for all: one world that never ends. The host keeps ten seats; bots fill whatever nobody plays.
// People join and leave whenever they like, and every knockout pays for one more ability they write themselves.
// Whoever falls loses every ability they made and is left with their starting one.
import { forge, randomPrompt } from './forge/forge.js';
import { isStarter, starter } from './forge/starters.js';
import { randomStyle } from './style.js';
import { clash, fresh, color } from './colors.js';
import { giveBack } from './sim/powers.js';
import { V } from './sim/util.js';
export const OPEN_CAP = 10, OPEN_SLOTS = 6; const SEEDS = [911, 1822, 2733, 3644, 4555, 5466, 6377, 7288];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const OPEN = {
  /** Host, or alone with bots: start the world right away. keep: abilities brought over from a world that closed. */
  openWorld(keep = []) {
    this.wild = 1; this.cap = OPEN_CAP; this.seats = [this.seat(this.me.name, this.me.look)]; this.fill(); this.seats[0].specs = keep.slice(0, OPEN_SLOTS);
    this.seats.forEach((s) => { if (s.bot) { s.starter = this.botStart('fight', Math.random); s.specs = Array.from({ length: 1 + Math.floor(Math.random() * 2) }, () => randomPrompt()); } }); this.startOpen({ t: 'go', id: 'ffa', open: 1, seed: pick(SEEDS), ...this.seatList(), i: 0 }); this.w.mode.fresh(this.w.players[0], keep.length ? 0 : 1); this.onReady();
  },
  seatList() { return { specs: this.seats.map((s) => s.specs), starts: this.seats.map((s) => s.starter), fresh: [], v: this.view() }; },
  startOpen(m) { this.wild = 1; this.my = m.i; if (!this.host) this.seats = m.v.map((s, i) => ({ ...s, specs: m.specs[i], starter: m.starts[i] })); this.start(m); this.phase = 'live'; this.w.live = true; this.fallen = new Set(); if (this.host) this.w.mode.fell = (q) => this.fallen.add(q.id); this.ui.live(); },
  onReady() { this.ui.opened && this.ui.opened(this.w.players[this.my]); },
  /** What someone who just arrived needs to know: broken blocks, power-ups, health, scores and where everyone is. */
  snapshot() { const w = this.w; return { wt: w.time, t: w.t, s: w.mode.state(), b: [...w.dead].filter((b) => !b.forming).map((b) => [b.id, +Math.min(60, b.timer).toFixed(1)]), u: w.pups.map((u) => ({ id: u.id, k: u.k, o: [u.x, u.y, u.z] })), h: w.players.map((p) => Math.round(p.hp)), p: w.players.map((p) => p.pack()) }; },
  applySnap(n) { const w = this.w; w.time = n.wt; w.t = n.t; for (const [i, t] of n.b) { const b = w.blocks[i]; if (!b || !b.alive) continue; b.alive = false; b.col.setEnabled(false); b.timer = t; w.dead.add(b); } n.p.forEach((q, i) => { const p = w.players[i]; if (p && i !== this.my) { p.pos.set(q[1], q[2], q[3]); p.hp = n.h[i]; p.unpack(q, n.wt); } }); w.mode.apply(n.s); },
  joinOpen(c) {
    const w = this.w, L = this.seats.map((s, i) => i).filter((i) => this.seats[i].bot && w.players[i]).sort((a, b) => w.players[a].score - w.players[b].score), i = L[0]; if (i === undefined) return; const M = c.meta, s = this.seat(this.unique(M.name), M.look, { conn: c }); const used = this.seats.filter((_, k) => k !== i).map((q) => q.look); if (clash(s.look, used)) s.look = fresh(used); s.specs = (M.specs || []).slice(0, OPEN_SLOTS); s.starter = isStarter(M.starter) ? M.starter : 'dash'; const was = this.seats[i].name; s.conn = null; this.seats[i] = s; const p = w.players[i];
    p.brain = null; p.bot = false; p.controlled = false; if (p.rag) p.stand(); p.buf.length = 0; p.rt = undefined; p.body.setBodyType(this.R.RigidBodyType.KinematicPositionBased, true); p.forging = 0; w.mode.fresh(p, s.specs.length ? 0 : 1); this.putSeat(i, `${s.name} joined`); s.conn = c;
    this.net.tx(c, { t: 'go', id: 'ffa', open: 1, seed: w.seed, ...this.seatList(), i, snap: this.snapshot() }); const at = w.mode.spot(p); w.respawn(p, V(at.x, at.y + 0.05, at.z), at.yaw); return was;
  },
  leaveOpen(c) {
    const i = this.seats.findIndex((s) => s.conn === c); if (i < 0) return; const o = this.seats[i], used = this.seats.map((s) => s.name), p = this.w && this.w.players[i]; if (!p) return; const n = ['Kesha', 'Lumi', 'Otso', 'Pavo', 'Sanna', 'Tuuli', 'Rauno', 'Vieno', 'Ilta', 'Halla'].find((x) => !used.includes(x)) || 'Bot ' + i;
    this.seats[i] = this.seat(n, o.look, { bot: 1, ready: true }); this.seats[i].specs = o.specs.length ? o.specs : [randomPrompt()]; this.seats[i].starter = o.starter; if (p.rag) p.stand(); this.takeOver(p); p.forging = 0; p.skill = 0.3 + Math.random() * 0.5; this.w.mode.fresh(p, 0); if (p.hp <= 0 && !p.respawnAt) p.respawnAt = this.w.time + 1; this.putSeat(i, `${o.name} left`);
  },
  /** Tell everyone who sits where, or what somebody can do now. */
  putSeat(i, say, made, lost) { const s = this.seats[i], m = { t: 'seat', i, s: { name: s.name, look: s.look, sty: s.sty, bot: s.bot, starter: s.starter, specs: s.specs }, say, made, lost }; this.tell(m); this.onSeat(m); },
  onSeat(m) {
    if (!this.host && m.i !== this.my && m.s && !m.s.bot) this.got = (this.got || 0) + 1;
    const w = this.w, p = w && w.players[m.i], q = m.s; if (!q) return; if (!this.host) Object.assign(this.seats[m.i] ||= {}, q); if (!p) return; giveBack(w, p); p.name = q.name; p.look = color(q.look); p.sty = q.sty; if (!p.controlled || p.brain) p.bot = !!q.bot; p.setSpecs([starter(q.starter), ...q.specs.slice(0, OPEN_SLOTS).map((t) => forge(String(t).slice(0, 160)))]); this.stage.reseat && this.stage.reseat(p); if (w.fx.armed) w.fx.armed(p); if (m.say) this.ui.note && this.ui.note(m.say); if (m.made) this.ui.note && this.ui.note(`${q.name} made ${forge(m.made).name}`); if (m.lost && m.i === this.my) this.ui.note && this.ui.note('You fell and lost the abilities you made');
  },
  /** One credit buys one ability. The host counts the credits. */
  makeAb(text, slot) { if (this.host) this.made(this.my, text, slot); else this.net.send({ t: 'made', text, slot }); },
  made(i, text, slot) { const md = this.w && this.w.mode, s = this.seats[i]; text = String(text || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 160); if (!md || !md.s.cr || !text || !(md.s.cr[i] > 0)) return; slot = Math.max(0, Math.min(slot | 0, OPEN_SLOTS - 1, s.specs.length)); md.s.cr[i]--; s.specs = s.specs.slice(); s.specs[slot] = text; this.putSeat(i, '', text); },
  /** Host: whoever fell loses what they made. Unspent credits stay. */
  lose(i) { const s = this.seats[i]; if (!s || !s.specs.length) return; s.specs = []; this.putSeat(i, '', '', 1); },
  startWith(id) { if (!isStarter(id)) return; this.me.starter = id; if (this.host) { if (this.seats[this.my].starter !== id) { this.seats[this.my].starter = id; this.putSeat(this.my); } } else this.net.send({ t: 'start', id }); },
  /** While the ability screen is open a player who was not in a fight cannot be hurt. */
  forging(on) { if (this.host) this.setForging(this.my, on); else this.net.send({ t: 'fg', on: on ? 1 : 0 }); },
  setForging(i, on) { const w = this.w, p = w && w.players[i]; if (!p) return; if (!on) { p.forging = 0; return; } if (p.hp <= 0 || w.time - (p.lastAt ?? -9) > 3) p.forging = w.time + 75; },
  openMsg(d, i) { switch (d.t) { case 'made': this.made(i, d.text, d.slot); return 1; case 'fg': this.setForging(i, d.on); return 1; case 'start': if (isStarter(d.id) && this.seats[i].starter !== d.id) { this.seats[i].starter = d.id; this.putSeat(i); } return 1; } return 0; },
  /** Bots spend their credits a few seconds after they earn them. */
  openTick(dt) { const md = this.w.mode; if (this.host && this.fallen.size) { const L = [...this.fallen]; this.fallen.clear(); for (const i of L) this.lose(i); } if (!this.host || (this.bt = (this.bt || 0) - dt) > 0) return; this.bt = 1.1; this.seats.forEach((s, i) => { if (s.bot && md.s.cr[i] > 0 && Math.random() < 0.4) this.made(i, randomPrompt(), s.specs.length < OPEN_SLOTS ? s.specs.length : Math.floor(Math.random() * OPEN_SLOTS)); }); },
};
