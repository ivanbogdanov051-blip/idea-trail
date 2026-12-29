// Tools for testing the IU Arena package.
//
// !!! LOCAL IMITATION !!!  `Stand` below is NOT IU Arena. It is a small stand-in written from the public guide
// (rooms, messages, storage, "saved", "offline", "roomError"), so that the real game files can be tried without an IU login.
// Passing these tests does not prove that the real Arena behaves the same. The game files themselves are never changed for a test.
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const DIR = process.env.ARENA || 'arena';
const TYPE = { woff2: 'font/woff2', woff: 'font/woff', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' };

/** The page with every file put inside it, the way Arena builds it from the links in the HTML and CSS. */
export function inline(dir = DIR) {
  const css = (p) => readFileSync(join(dir, p), 'utf8').replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, (m, u) => (u.startsWith('data:') ? m : `url("data:${TYPE[u.split('.').pop()]};base64,${readFileSync(join(dir, dirname(p), u)).toString('base64')}")`));
  return readFileSync(join(dir, 'index.html'), 'utf8').replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, p) => `<style>${css(p)}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (m, p) => `<script>${readFileSync(join(dir, p), 'utf8')}</script>`);
}

// Playwright's own Chromium with the graphics card if there is one. SOFT=1 draws on the processor instead.
export const launch = (o = {}) => chromium.launch({ args: process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], ...o });

export const SIZES = { small: { viewport: { width: 640, height: 360 } }, pc: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } };

/** Runs in the frame before the game. Written from the guide: this is the imitation, not IU's code. */
function fakeArena(cfg) {
  const on = {}, fire = (n, d) => { for (const f of on[n] || []) try { f(d); } catch (e) { setTimeout(() => { throw e; }); } }, box = new Map(Object.entries(cfg.data)), call = (op, a) => globalThis.__stand(JSON.stringify({ me: cfg.me, op, a }));
  globalThis.__sync = (k, v) => box.set(k, v); globalThis.__fire = (L) => { for (const [n, d] of L) fire(n, d); };
  globalThis.IUArena = {
    gameId: 'local-imitation', playerId: cfg.account, playerName: cfg.nick, language: cfg.language, on: (n, f) => { (on[n] ||= []).push(f); },
    storage: { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => { box.set(k, String(v)); if (box.size > 128 || [...box.values()].join('').length > 512 * 1024) throw Error('storage limit'); call('set', { k, v: String(v) }); }, removeItem: (k) => { box.delete(k); call('del', { k }); } },
    join: (o) => call('join', o || {}), leave: () => call('leave'), send: (d) => { const s = JSON.stringify(d); if (s.length + 100 > 8192) throw Error('too long for everyone: ' + s.length); call('send', { d: s }); }, sendTo: (id, d) => { const s = JSON.stringify(d); if (s.length + 100 > 65536) throw Error('too long for one: ' + s.length); call('to', { id, d: s }); },
    roomCode: () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase(),
  };
}

export class Stand {
  constructor(o = {}) { this.acc = new Map(); this.cl = new Map(); this.rooms = []; this.n = 0; this.dup = o.dup || 0; this.drop = o.drop || 0; this.late = o.late ?? 25; this.live = o.live ?? true; /* does an open tab see what another tab of the same account stored? The guide does not say. */ this.stat = { all: 0, one: 0, chars: 0, most: 0, longest: 0 }; }
  /** Opens the game as an account, in a sandboxed frame like Arena's. */
  async open(browser, account, { size = 'pc', html = inline(), code, wait = true, nick, language } = {}) {
    const ctx = await browser.newContext({ ...SIZES[size], serviceWorkers: 'block' }), page = await ctx.newPage(), me = 'p' + ++this.n, errors = [], outside = [], data = Object.fromEntries((this.acc.get(account) || { m: new Map() }).m);
    page.on('pageerror', (e) => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).map((l) => l.trim().slice(0, 90)).join(' < '))); page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text())); await ctx.route('**/*', (r) => { outside.push(r.request().url().slice(0, 80)); return r.abort(); });
    const c = { me, account, nick, ctx, page, errors, outside, room: null, q: [], off: false, held: [], rate: [], code }; this.cl.set(me, c);
    await ctx.exposeBinding('__stand', (src, t) => { const { op, a } = JSON.parse(t); this.on(c, op, a); });
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" allow="fullscreen; autoplay" style="border:0;width:100vw;height:100vh;display:block"></iframe>');
    const [f] = await Promise.all([page.waitForEvent('framenavigated', { predicate: (q) => q.url() === 'about:srcdoc' }), page.locator('iframe').evaluate((e, t) => { e.srcdoc = t; }, html.replace('<head>', () => `<head><script>(${fakeArena})(${JSON.stringify({ me, account, data, nick, language })})</script>`))]);
    c.f = f; await f.waitForLoadState(); if (wait) await f.waitForFunction(() => app.up, null, { timeout: 60000 }); return c;
  }
  async close(c) { this.leave(c); this.cl.delete(c.me); await c.ctx.close(); }

  fire(c, name, d) { if (!c || !this.cl.has(c.me)) return; c.q.push([name, d]); if (c.busy) return; c.busy = 1; setTimeout(() => { const L = c.q.splice(0); c.busy = 0; c.f.evaluate((x) => globalThis.__fire(x), L).catch(() => {}); }, this.late); }
  tell(r) { for (const c of r.list) if (!c.off) this.fire(c, 'room', { self: c.me, players: r.list.map((q) => ({ id: q.me, playerName: q.nick })), host: r.list[0].me, mode: r.mode, limit: r.limit }); }
  on(c, op, a) {
    if (op === 'set') { const s = this.acc.get(c.account) || { m: new Map(), rev: 0 }; this.acc.set(c.account, s); s.m.set(a.k, a.v); s.rev++; if (this.live) for (const q of this.cl.values()) if (q !== c && q.account === c.account) q.f.evaluate(([k, v]) => globalThis.__sync(k, v), [a.k, a.v]).catch(() => {}); return this.fire(c, 'saved', { rev: s.rev }); } if (op === 'del') { const s = this.acc.get(c.account); if (s) s.m.delete(a.k); return; }
    if (op === 'leave') return this.leave(c);
    if (op === 'join') {
      this.leave(c); const code = a.code || c.code || '', mode = String(a.mode || 'default'), limit = a.limit || 8; if (!/^[a-z0-9_-]{1,32}$/.test(mode) || limit < 2 || limit > 16) return this.fire(c, 'roomError', { code: 4000 });
      let r = this.rooms.find((q) => q.mode === mode && q.code === code && (code || q.list.length < q.limit)); if (r && r.list.length >= r.limit) return this.fire(c, 'roomError', { code: 4003 }); if (!r) this.rooms.push((r = { mode, code, limit, list: [] })); r.list.push(c); c.room = r; return this.tell(r);
    }
    if (process.env.DEBUG && /^."k":"(bye|re|no|at|yes|hi)"/.test(a.d)) console.log('    ', new Date().toISOString().slice(17, 23), c.me, op, a.id || '', a.d.slice(0, 90)); if (!c.room || c.off) return; const t = Date.now(); c.rate = c.rate.filter((q) => t - q < 1000); c.rate.push(t); this.stat.most = Math.max(this.stat.most, c.rate.length); this.stat.chars += a.d.length; this.stat.longest = Math.max(this.stat.longest, a.d.length); this.stat[op === 'send' ? 'all' : 'one']++;
    for (const q of c.room.list) if (q !== c && !q.off && (op === 'send' || q.me === a.id)) { if (Math.random() < this.drop) continue; const m = { from: c.me, data: JSON.parse(a.d) }; this.fire(q, 'message', m); if (Math.random() < this.dup) this.fire(q, 'message', JSON.parse(JSON.stringify(m))); }
  }
  leave(c) { const r = c.room; c.room = null; if (!r) return; r.list = r.list.filter((q) => q !== c); if (r.list.length) this.tell(r); else this.rooms = this.rooms.filter((q) => q !== r); }
  /** Connection of one player breaks and comes back. */
  cut(c) { c.off = true; this.fire(c, 'offline', {}); }
  back(c) { c.off = false; if (c.room) this.tell(c.room); }
}

let bad = 0; export const ok = (c, n) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n); return !!c; }; export const done = () => { console.log(bad ? `${bad} FAILED` : 'all passed'); process.exitCode = bad ? 1 : 0; return bad; };
export const until = async (f, ms = 30000, step = 100) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) return null; await new Promise((r) => setTimeout(r, step)); } };
