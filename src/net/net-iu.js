// Online play inside IU Arena. Same job and same game messages as net.js, carried by IU rooms.
// A lobby is a room of its own mode ("quad-0", "duo-1", "ffa-0"...). The room's host runs the match; a lobby that has already
// started says no, and the newcomer tries the next one, exactly like on the website.
// Messages are bundled about 20 times a second. Every bundle is numbered: repeats are dropped and lost ones are asked for again.
import { color } from '../colors.js';
import { cleanStyle } from '../style.js';
import { safeName, roomNames, pulse } from '../platform-iu.js';
export const CAP = { quad: 4, duo: 2, ffa: 10, flat: 4 };
export const setPeerOptions = () => {};
const SLOTS = 10, GAP = 50, ALL = 7000, ONE = 50000, KEEP = 60000, HOLD = 20000, now = () => performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)), key = () => Math.random().toString(36).slice(2, 9);
let cur = null, wired = false, away = false;
function wire() {
  const iu = globalThis.IUArena; if (!iu) return null; if (wired) return iu; wired = true;
  iu.on('room', (r) => { away = false; if (cur) cur.onRoom(r); }); iu.on('message', (m) => { if (cur && m && m.data && typeof m.data === 'object') cur.onMessage(m.from, m.data); }); iu.on('offline', () => { away = true; if (cur) cur.onOffline(); }); iu.on('roomError', (e) => cur && cur.onError(e)); return iu;
}
export class Net {
  /** ev: status(text), host(), joined(), msg(data, conn), join(conn), leave(conn), lost(), offline(on) */
  constructor(kind, me, ev) { this.kind = kind; this.me = me; this.ev = ev; this.role = null; this.conns = []; this.closed = false; this.open = true; this.out = []; this.sent = 0; this.bn = 0; this.id = key(); this.room = null; this.in = false; this.off = 0; }

  // ───── finding a lobby ─────
  async start() {
    this.iu = wire(); if (!this.iu) throw Object.assign(new Error('no arena'), { net: 1 }); cur = this;
    for (let round = 0, dead = 0; round < 2 && !this.closed; round++) { for (let n = 0; n < SLOTS && !this.closed; n++) {
      this.ev.status(n ? `Checking lobby ${n + 1}` : 'Looking for players'); const r = await this.enter(n); if (this.closed || r === 'joined') return;
      if (r === 'host') { this.slot = n; this.lead(); this.ev.host(); return; } if (r !== 'dead') continue;
      // the open world is always looked for in the same place, or people would sit in different ones; only if somebody there never answers is another one opened
      const open = this.kind === 'ffa'; if (++dead > 2 && !(open && this.room)) throw Object.assign(new Error('service'), { net: 1 }); if (open && dead < 3) n--; else if (open) dead = 0;
    } await wait(1500); }
    if (!this.closed) throw new Error('No free lobby');
  }
  /** Go into the room of lobby n. Returns host, joined, no (busy) or dead. */
  async enter(n) {
    if (this.in) { this.iu.leave(); this.in = false; await wait(120); } if (this.closed) return 'dead'; this.room = null; this.err = 0; this.mode = `${this.kind}-${n}`; this.in = true; this.iu.join({ mode: this.mode, limit: CAP[this.kind] });
    const s = key(), end = now() + (away ? 60000 : 12000); if (away) this.ev.status('No connection. Waiting for it to come back'); let to = null, tell = 0; while (!this.room && !this.err && now() < end && !this.closed) await wait(40); if (!this.room || this.closed) return 'dead';
    let res = null; this.hand = { s, f: (from, a) => { if (res) return; if (a.k === 'no') res = 'no'; if (a.k === 'at') { to = String(a.id); tell = 0; } if (a.k === 'yes') { const c = this.conn(from, s); c.hid = a.h; c.lb = a.b; this.role = 'client'; this.conns = [c]; this.beat(); res = 'joined'; this.ev.joined(a); } } };
    const stop = now() + 9000; while (now() < stop && !this.closed && !this.err) { if (res) break;
      if (this.room.host === this.room.self) { res = 'host'; break; }
      if (now() > tell) { tell = now() + 1200; const q = to || this.room.host; to = null; this.iu.sendTo(q, { k: 'hi', s, meta: { name: this.me.name, look: this.me.look, sty: this.me.sty, ...(this.kind === 'ffa' ? { starter: this.me.starter, specs: this.me.specs || [] } : {}) } }); } await wait(40);
    } this.hand = null; return res || 'dead';
  }
  lead() { this.role = 'host'; this.beat(); clearInterval(this.probe); this.probe = setInterval(() => this.lower(), 12000); }
  /** Alone in a higher lobby? Look again from the first one, so lonely hosts meet each other. */
  async lower() {
    if (this.kind === 'ffa' || this.busy || this.role !== 'host' || !this.open || this.conns.length || !this.slot || this.off) return; this.busy = 1; const old = this.slot; this.role = null;
    for (const n of [...Array(old).keys(), old]) { const r = await this.enter(n); if (this.closed) return; if (r === 'joined') { clearInterval(this.probe); break; } if (r === 'host') { this.role = 'host'; this.slot = n; break; } } this.busy = 0; if (!this.role) this.ev.lost();
  }
  onRoom(r) {
    if (!r || r.mode !== this.mode) return; this.nicks = roomNames(r.players); const back = this.off, self = this.room && this.room.self; this.room = { self: r.self, host: r.host, players: (r.players || []).map((p) => p.id) };
    for (const c of this.conns) { if (this.room.players.includes(c.id)) c.miss = 0; else c.miss ||= now(); } if (!back) return; this.off = 0; for (const c of this.conns) c.seen = now(); if (this.ev.offline) this.ev.offline(false); if (self && self !== r.self) return this.role === 'client' ? this.gone(this.conns[0]) : 0; for (const c of [...this.conns]) this.ask(c); this.hbs(); this.flush();
  }
  onOffline() { if (this.off) return; this.off = now(); if (this.role && this.ev.offline) this.ev.offline(true); }
  onError(e) { this.err = 1; if (this.role === 'client' && this.conns[0]) this.gone(this.conns[0]); }

  // ───── connections ─────
  conn(id, s) { return { id, s, open: true, seen: now(), qn: 0, lq: 0, lb: 0, log: [], part: '', meta: null }; }
  accept(from, d) {
    const old = this.conns.find((c) => c.id === from); if (old && old.s === d.s) return this.iu.sendTo(from, { k: 'yes', s: d.s, h: this.id, b: old.b0 }); if (old) this.gone(old);
    if (this.closed || !this.open || this.conns.length >= CAP[this.kind] - 1) return this.iu.sendTo(from, { k: 'no', s: d.s }); const m = d.meta || {};
    this.flush(); const c = this.conn(from, String(d.s)); c.b0 = this.bn; c.meta = { name: this.nicks && this.nicks.get(from) || safeName(m.name), look: color(m.look), sty: cleanStyle(m.sty), starter: String(m.starter || ''), specs: (Array.isArray(m.specs) ? m.specs : []).slice(0, 6).map((t) => String(t).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 160)) };
    this.conns.push(c); this.iu.sendTo(from, { k: 'yes', s: d.s, h: this.id, b: c.b0 }); this.ev.join(c);
  }
  onMessage(from, d) {
    if (this.closed) return; if (d.k === 'hi') { if (this.role === 'host') this.accept(from, d); else if (this.role === 'client' && this.conns[0] && !this.conns[0].miss) this.iu.sendTo(from, { k: 'at', s: d.s, id: this.conns[0].id }); return; }
    if (!this.role) { if (['yes', 'no', 'at'].includes(d.k) && this.hand && d.s === this.hand.s) this.hand.f(from, d); return; } const c = this.conns.find((q) => q.id === from); const tell = () => { if (this.role === 'host' && (d.k === 'hb' || d.k === 're')) this.iu.sendTo(from, { k: 'bye', s: d.s }); }; if (!c) return tell(); // someone who was away so long that a bot has their seat: tell them to come in again
    if (d.h ? d.h !== c.hid : d.s !== c.s) return tell(); c.seen = now();
    switch (d.k) {
      case 'f': case 'p': this.take(c, d); if (d.r === 2) c.need = 0; break;
      case 'rs': for (const f of Array.isArray(d.L) ? d.L : []) { if (!c.open) return; this.take(c, { ...f, r: 1 }); } if (d.r === 2) c.need = 0; break;
      case 'hb': if (d.q > c.lq || this.role === 'client' && d.b > c.lb) this.ask(c); break;
      case 're': this.again(c, d); break;
      case 'bye': this.gone(c); break;
    } pulse(); if (document.hidden && this.out.length && now() - this.sent >= GAP) this.flush();
  }
  /** One numbered bundle. Seen before: drop it. Something missing before it: ask, the answer holds everything in order. */
  take(c, f) {
    const all = f.b !== undefined && f.q === undefined, n = all ? f.b : f.q; if (n !== undefined) {
      const l = all ? c.lb : c.lq; if (n <= l) return; if (c.need && !f.r) return this.ask(c); if (n !== l + 1) return this.ask(c); if (all) c.lb = n; else c.lq = n;
      if (f.k === 'p') { c.part += String(f.j); if (f.i !== f.c - 1) return; const t = c.part; c.part = ''; let d; try { d = JSON.parse(t); } catch { return this.gone(c); } this.recv(c, d); return; }
      for (const e of f.m || []) { if (!c.open) return; if (all) { if (!e[0] || e[0].includes(this.room.self) === !!e[2]) this.recv(c, e[1]); } else this.recv(c, e); }
    } if (c.open) for (const d of f.l || []) this.recv(c, d);
  }
  ask(c) { if (c.need && now() - c.need < 900) return; c.need = now(); this.iu.sendTo(c.id, { k: 're', s: c.s, b: c.lb, q: c.lq }); }
  again(c, d) {
    const L = c.log.filter((e) => (e.f.q === undefined ? e.f.b > d.b : e.f.q > d.q)), b = L.find((e) => e.f.q === undefined), q = L.find((e) => e.f.q !== undefined); if (this.role === 'host' && this.bn > d.b && !b || c.qn > d.q && !q) return this.kick(c); if (!L.length) return this.iu.sendTo(c.id, { k: 'f', s: c.s, l: [], r: 2 });
    if (b && b.f.b !== d.b + 1 || q && q.f.q !== d.q + 1) return this.kick(c); let g = [], n = 0; const put = (r) => { this.iu.sendTo(c.id, { k: 'rs', s: c.s, r, L: g }); g = []; n = 0; };
    for (const e of L) { const z = JSON.stringify(e.f).length; if (g.length && n + z > ONE + 9000) put(1); g.push(e.f); n += z; } put(2); // everything missed, in order, in as few messages as possible
  }
  kick(c) { this.iu.sendTo(c.id, { k: 'bye', s: c.s }); this.gone(c); }
  recv(c, d) {
    if (!d || typeof d !== 'object') return; if (this.role === 'client') { if (Array.isArray(d.v)) for (const s of d.v) if (s) s.name = safeName(s.name); if (d.t === 'seat' && d.s) { d.s.name = safeName(d.s.name); const w = / (joined|left)$/.exec(d.say || ''); d.say = w ? safeName(d.say.slice(0, w.index)) + w[0] : ''; } if (d.t === 'left') d.n = safeName(d.n); }
    this.ev.msg(d, c);
  }
  beat() { if (this.hb) return; let was = now(); this.hb = setInterval(() => { const t = now(), late = t - was - 2000; was = t; if (late > 1500) for (const k of this.conns) k.seen += late; /* this page itself stood still: its mail is still waiting to be read */ if (this.off) { if (t - this.off > HOLD) { this.off = t; for (const k of [...this.conns]) this.gone(k); } return; } this.hbs(); for (const k of [...this.conns]) { while (k.log.length && t - k.log[0].t > KEEP) k.log.shift(); if (k.miss && t - k.miss > 5000 || t - k.seen > (document.hidden ? 25000 : 20000) /* the room itself tells who is gone; this is for someone who is there but does not answer */) this.gone(k); } }, 2000); }
  hbs() { for (const c of this.conns) this.iu.sendTo(c.id, { k: 'hb', s: c.s, b: this.bn, q: c.qn }); }
  gone(c) { const i = this.conns.indexOf(c); if (i < 0) return; this.conns.splice(i, 1); c.open = false; if (this.closed) return; if (this.role === 'client') { this.close(); this.ev.lost(); } else this.ev.leave(c); }

  // ───── sending ─────
  // To everyone at once whenever it fits: [0, message], [who should skip it, message] or [who it is for, message, 1].
  tx(c, d, lossy) {
    if (!c.open || this.closed) return; const e = this.out.at(-1); if (e && e.r === d) { e.to.add(c); return; } const t = JSON.stringify(d); if (lossy) { const i = this.out.findIndex((q) => q.l && q.d.t === d.t); if (i >= 0) { const [o] = this.out.splice(i, 1); this.out.push({ r: d, d: { ...o.d, ...JSON.parse(t) }, n: t.length, l: 1, to: new Set([c]) }); return; } }
    this.out.push({ r: d, d: JSON.parse(t), n: t.length, l: lossy ? 1 : 0, to: new Set([c]) }); if (!this.ft && !this.off) this.ft = setTimeout(() => { this.ft = 0; this.flush(); }, Math.max(0, GAP - (now() - this.sent)));
  }
  send(d, except, lossy) { for (const c of this.conns) if (c !== except) this.tx(c, d, lossy); }
  flush() {
    clearTimeout(this.ft); this.ft = 0; if (this.closed || this.off || !this.out.length) return; this.sent = now(); const L = this.out.splice(0), many = this.conns.length > 1; let g = null; const loose = L.filter((e) => e.l), put = () => { if (g) this.ship(g.c, g.m); g = null; };
    const add = (c, m, n, size) => { if (g && (g.c !== c || g.n + n > size)) put(); g ||= { c, m: [], n: 0 }; g.m.push(m); g.n += n + 12; };
    for (const e of L) { if (e.l) continue; const to = [...e.to].filter((c) => c.open); if (!to.length) continue; if (many && e.n < ALL - 1200) { const x = this.conns.filter((c) => !e.to.has(c)), only = x.length > to.length, ids = (only ? to : x).map((c) => c.id); add(null, only ? [ids, e.d, 1] : [ids.length ? ids : 0, e.d], e.n + ids.join().length + ids.length * 3, ALL - 700); } else { for (const c of to) { if (e.n > ONE) { put(); this.parts(c, JSON.stringify(e.d)); } else add(c, e.d, e.n, ONE); } } }
    if (loose.length) { const m = loose.map((e) => e.d), n = loose.reduce((s, e) => s + e.n, 0); if (many && n < ALL - 700) { if (g && g.c === null && g.n + n < ALL - 700) { this.ship(null, g.m, m); g = null; } else { put(); this.ship(null, null, m); } } else { const c = g && g.c, k = g; g = null; if (k) this.ship(c, k.m, c && m); for (const q of this.conns) if (q !== c || !k) this.ship(q, null, m); } } put();
  }
  /** c: one player, or null for the whole room. m is numbered and kept for a while in case it gets lost; l is only the latest state. */
  ship(c, m, l) { const f = { k: 'f' }; if (c) f.s = c.s; else f.h = this.id; if (m) { f.m = m; if (c) f.q = ++c.qn; else f.b = ++this.bn; this.note(c ? [c] : this.conns, { ...f }); } if (l) f.l = l; if (c) this.iu.sendTo(c.id, f); else this.iu.send(f); }
  parts(c, t) { const n = Math.ceil(t.length / ONE); for (let i = 0; i < n; i++) { const f = { k: 'p', s: c.s, q: ++c.qn, i, c: n, j: t.slice(i * ONE, (i + 1) * ONE) }; this.note([c], f); this.iu.sendTo(c.id, f); } }
  note(L, f) { const t = now(); for (const c of L) { c.log.push({ t, f }); if (c.log.length > 2500) c.log.shift(); } }
  /** Match is starting: stop taking players. Newcomers are sent on to the next lobby. */
  lock() { this.open = false; clearInterval(this.probe); }
  close() { if (this.closed) return; this.flush(); this.closed = true; clearInterval(this.hb); clearInterval(this.probe); clearTimeout(this.ft); if (this.iu) { for (const c of this.conns) try { this.iu.sendTo(c.id, { k: 'bye', s: c.s }); } catch {} if (this.in) try { this.iu.leave(); } catch {} } if (cur === this) cur = null; }
}
