// Matchmaking without codes. Lobbies live at well-known PeerJS ids: the first player to arrive claims slot 0
// and hosts; everyone after that finds them there. Once a match starts the slot is released for the next group.
import { Peer } from 'peerjs';
import { color } from '../colors.js';
import { cleanStyle } from '../style.js';
const PRE = 'midnightforge-v1-', SLOTS = 10; export const CAP = { quad: 4, duo: 2, ffa: 10, flat: 4 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const opts = {}; export const setPeerOptions = (o) => Object.assign(opts, o);
export class Net {
  /** ev: status(text), host(), joined(), msg(data, conn), join(conn), leave(conn), lost() */
  constructor(kind, me, ev) { this.kind = kind; this.me = me; this.ev = ev; this.role = null; this.conns = []; this.closed = false; this.open = true; this.id = (n) => PRE + (opts.room || '') + kind + '-' + n; }
  anon() { if (this.pp) return this.pp; return (this.pp = new Promise((res, rej) => { const p = new Peer(undefined, opts); let done = 0; p.on('open', () => { done = 1; res(p); }); p.on('error', (e) => { if (!done && ['network', 'server-error', 'socket-error', 'socket-closed', 'browser-incompatible', 'ssl-unavailable'].includes(e.type)) { this.pp = null; rej(Object.assign(new Error(e.type), { net: 1 })); } if (this.perr) this.perr(e); }); p.on('disconnected', () => { if (done && this.role !== 'client') this.again(p); }); setTimeout(() => { if (!done) { this.pp = null; p.destroy(); rej(Object.assign(new Error('timeout'), { net: 1 })); } }, 14000); })); }
  /** The public service is shared and limits busy callers, so wait longer after each drop and give up in the end. */
  again(p) { const ffa = this.kind === 'ffa'; if (p.$ok && performance.now() - p.$ok > 90000) p.$n = 0; const n = (p.$n = (p.$n || 0) + 1); if (n > (ffa ? 40 : 5)) return; /* an open world stays findable for as long as it runs */ setTimeout(() => { if (!this.closed && this.open && !p.destroyed && p.disconnected) try { p.reconnect(); } catch {} }, Math.min(60000, 2000 * 2 ** (n - 1)) * (0.8 + Math.random() * 0.4)); }
  async start() {
    let dead = 0; for (let round = 0; round < 2 && !this.closed; round++) {
      for (let n = 0; n < SLOTS && !this.closed; n++) {
        this.ev.status(n ? `Checking lobby ${n + 1}` : 'Looking for players'); const r = await this.tryJoin(n); if (this.closed) return; if (r === 'joined') return; if (r !== 'empty') continue;
        const c = await this.claim(n); if (this.closed) return; if (c === 'ok') return; if (c === 'dead' && ++dead > 1) throw Object.assign(new Error('service'), { net: 1 }); await wait((c === 'dead' ? 2500 : 300) + Math.random() * 600); if (++this.tries < 4) n--; else this.tries = 0;
      } await wait(1500);
    } if (!this.closed) throw new Error('No free lobby');
  }
  tries = 0;
  async tryJoin(n) {
    const p = await this.anon(); if (this.closed) return 'closed'; return new Promise((res) => { let done = 0; const c = p.connect(this.id(n), { reliable: true, serialization: 'json', metadata: { name: this.me.name, look: this.me.look, sty: this.me.sty, ...(this.kind === 'ffa' ? { starter: this.me.starter, specs: this.me.specs || [] } : {}) } }), fin = (r) => { if (done) return; done = 1; clearTimeout(t); this.perr = null; if (r !== 'joined') try { c.close(); } catch {} res(r); }, t = setTimeout(() => fin('dead'), 9000);
      this.perr = (e) => { if (e.type === 'peer-unavailable') fin('empty'); else if (e.type !== 'webrtc') fin('dead'); };
      if (!c) return fin('dead'); c.on('data', (d) => { if (!done) { if (d && d.t === 'yes') { if (this.role === 'host') this.drop(); this.role = 'client'; this.conns = [c]; this.wire(c); fin('joined'); this.ev.joined(d); } else fin('full'); return; } this.recv(c, d); }); c.on('close', () => { fin('dead'); this.gone(c); }); c.on('error', () => fin('dead')); });
  }
  claim(n) {
    this.ev.status('Opening a lobby'); return new Promise((res) => { const p = new Peer(this.id(n), opts); let done = 0; const fin = (r) => { if (!done) { done = 1; clearTimeout(t); if (r !== 'ok') p.destroy(); res(r); } }, t = setTimeout(() => fin('dead'), 12000);
      p.on('open', () => { if (done) return; p.$ok = performance.now(); this.hp = p; this.role = 'host'; this.slot = n; fin('ok'); this.ev.host(); this.probe = setInterval(() => this.lower(), 12000); });
      p.on('error', (e) => { if (e.type === 'unavailable-id') fin('taken'); else if (!done) fin('dead'); }); p.on('disconnected', () => { if (this.role === 'host') this.again(p); });
      p.on('connection', (c) => { c.on('open', () => { if (this.closed || !this.open || this.conns.length >= CAP[this.kind] - 1) { try { c.send({ t: 'no' }); } catch {} setTimeout(() => c.close(), 700); return; } this.conns.push(c); c.meta = { name: String(c.metadata && c.metadata.name || 'Player').slice(0, 14), look: color(c.metadata && c.metadata.look), sty: cleanStyle(c.metadata && c.metadata.sty), starter: String(c.metadata && c.metadata.starter || ''), specs: (Array.isArray(c.metadata && c.metadata.specs) ? c.metadata.specs : []).slice(0, 6).map((t) => String(t).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 160)) }; c.send({ t: 'yes' }); this.wire(c); this.ev.join(c); }); c.on('data', (d) => this.conns.includes(c) && this.recv(c, d)); c.on('close', () => this.gone(c)); c.on('error', () => this.gone(c)); }); });
  }
  /** Alone in a higher slot? Move down so lonely hosts meet each other. */
  async lower() { if (this.kind === 'ffa' || this.busy || this.role !== 'host' || !this.open || this.conns.length || !this.slot) return; this.busy = 1; const old = this.hp; try { for (let i = 0; i < this.slot; i++) { const r = await this.tryJoin(i); if (r === 'joined') { old.destroy(); break; } if (this.conns.length || !this.open) break; } } catch {} this.busy = 0; }
  drop() { clearInterval(this.probe); this.hp = null; }
  wire(c) { c.seen = performance.now(); if (!this.hb) this.hb = setInterval(() => { const t = performance.now(); for (const k of [...this.conns]) { this.tx(k, { t: 'hb' }); if (t - k.seen > (document.hidden ? 25000 : 11000)) { try { k.close(); } catch {} this.gone(k); } } }, 2000); }
  recv(c, d) { c.seen = performance.now(); if (!d || typeof d !== 'object' || d.t === 'hb') return; this.ev.msg(d, c); }
  gone(c) { const i = this.conns.indexOf(c); if (i < 0) return; this.conns.splice(i, 1); if (this.closed) return; if (this.role === 'client') { this.close(); this.ev.lost(); } else this.ev.leave(c); }
  tx(c, d, lossy) { if (!c.open) return; const ch = c.dataChannel; if (lossy && ch && ch.bufferedAmount > 24000) return; try { c.send(d); } catch {} }
  send(d, except, lossy) { for (const c of this.conns) if (c !== except) this.tx(c, d, lossy); }
  /** Match is starting: stop taking players and free the public slot. */
  lock() { this.open = false; clearInterval(this.probe); if (this.hp && !this.hp.disconnected) this.hp.disconnect(); }
  close() { if (this.closed) return; this.closed = true; clearInterval(this.hb); clearInterval(this.probe); for (const c of this.conns) try { c.close(); } catch {} if (this.hp) this.hp.destroy(); if (this.pp) this.pp.then((p) => p.destroy(), () => {}); }
}
