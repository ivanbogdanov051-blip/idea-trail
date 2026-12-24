import RAPIER from '@dimforge/rapier3d-compat';
import { Stage } from './view/stage.js';
import { Audio } from './view/audio.js';
import { UI } from './ui/ui.js';
import { Input } from './ui/input.js';
import { Yard } from './ui/yard.js';
import { Game } from './game.js';
import { Net, CAP, setPeerOptions } from './net/net.js';
import { World } from './sim/world.js';
import { buildMap, makeMode } from './sim/modes.js';
import { forge, randomPrompt } from './forge/forge.js';
import { starter } from './forge/starters.js';
import { color, fresh, PALETTE } from './colors.js';
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), KEY = 'midnight-forge';
const o = { name: 'Player', look: fresh([]), starter: 'dash', tier: -1, vol: 0.8, mus: 0.45, sens: 1, shake: true, inv: false }; try { Object.assign(o, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {} o.look = color(o.look);
const audio = new Audio();
class App {
  o = o; audio = audio; yard = null; demo = null; game = null;
  async boot() {
    if (Q.get('peer')) { const [host, port, path] = Q.get('peer').split(':'); setPeerOptions({ host, port: +port, path: path || '/', secure: false }); } if (Q.get('room')) setPeerOptions({ room: Q.get('room') }); await RAPIER.init(); let st; try { st = this.stage = new Stage($('view'), $('plates'), audio); } catch (e) { $('boot').innerHTML = '<b>Midnight Forge</b><span>This browser could not start 3D graphics. Turn on hardware acceleration, or try Chrome, Edge, Firefox or Safari.</span>'; return; }
    const g = st.r.getContext(), ex = g.getExtension('WEBGL_debug_renderer_info'), gpu = ex ? g.getParameter(ex.UNMASKED_RENDERER_WEBGL) : ''; const phone = matchMedia('(pointer:coarse)').matches; this.auto = /SwiftShader|Basic Render|llvmpipe/i.test(gpu) ? 0 : phone ? (navigator.hardwareConcurrency > 6 ? 1 : 0) : /RTX|RX [5-9]\d{3}|Apple M|GTX 1[06]|Arc/i.test(gpu) ? 2 : /Intel|Vega|Radeon\S* (Graphics|\d{3}M)|Mali|Adreno/i.test(gpu) ? 0 : 1;
    this.input = new Input($('view'), $('touch'), st, o); this.ui = new UI($('ui'), $('hud'), this); this.input.pause = () => { if (this.game && this.game.w && ['live', 'count'].includes(this.game.phase)) this.ui.pause(); }; this.input.changed = () => this.game && this.game.w && this.ui.arm(this.game.w.players[this.game.my].specs); st.onKO = (p, by, w) => this.game && this.ui.ko(p, by, w); st.onSay = (m, c) => this.game && this.ui.say(m, c); st.onSwap = (n) => { const g = this.game; if (!g || !g.w) return; const s = g.w.players[g.my].specs; this.input.start(s); this.ui.arm(s); this.ui.say(n.join(' and '), 1, 'New powers for everyone'); }; st.onGave = (n) => { const g = this.game; if (!g || !g.w) return; const s = g.w.players[g.my].specs; this.input.start(s); this.ui.arm(s); this.ui.say(n, 1, 'New way to travel'); }; st.onHurt = (d) => this.ui.hurt(d); this.apply();
    document.addEventListener('pointerdown', () => audio.start(), { capture: true }); document.addEventListener('keydown', () => audio.start(), { capture: true }); addEventListener('pagehide', () => this.game && this.game.net && this.game.net.close()); this.menu(); $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 450); this.last = performance.now(); const loop = () => { requestAnimationFrame(loop); if (!document.hidden) this.frame(); }; loop();
    // a hidden tab gets no animation frames, but a host must keep the match running for everyone
    try { const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); wk.onmessage = () => { if (document.hidden && this.game && this.game.net) { const n = performance.now(), dt = (n - this.last) / 1000; this.last = n; this.input.k.clear(); this.game.input = this.input.read(); this.game.tick(dt); } }; } catch {}
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} }
  apply() { audio.setVol(o.vol, o.mus); const t = o.tier < 0 ? this.auto : o.tier; this.stage.shakeK = o.shake ? 1 : 0; this.stage.lock = o.tier >= 0; if (this.stage.tier !== t && !(this.game && this.game.w)) this.stage.setTier(t); } // new shaders take seconds to compile, so a match keeps its quality until the next map
  frame() {
    const n = performance.now(), dt = Math.min(0.2, (n - this.last) / 1000); this.last = n; this.frameView(); const st = this.stage, g = this.game; let a = 1; if (document.querySelector('.forge') && !this.ui.pv) return; /* nothing to draw behind the full screen menu */ if (this.yard) a = this.yard.tick(dt); else if (g && g.w) { g.input = this.input.read(); g.touch = this.input.touch; a = g.tick(dt); } else if (this.demo) { this.dacc = Math.min(0.08, (this.dacc || 0) + dt); while (this.dacc > 1 / 60) { this.dacc -= 1 / 60; for (const q of this.demo.players) (q.pp = q.pp || q.pos.clone()).copy(q.pos); this.demo.step(1 / 60); } a = this.dacc * 60; if (this.demo.t > 80) return this.menuScene(); }
    if (st.w && !Q.has('nodraw')) { st.frame(dt, a); this.ui.tick(dt); st.adapt(dt); if (st.wantLower) { st.wantLower = false; if (o.tier < 0 && this.auto > 0) { this.auto--; this.apply(); } } }
  }
  shift() { const st = this.stage, m = document.querySelector('.menu'), b = document.querySelector('.res'); if (b) st.shift = st.W > st.H ? [-(st.W - b.getBoundingClientRect().left) / 2, 0] : [0, -(st.H - b.getBoundingClientRect().top) / 2]; else if (m && innerWidth > 900) st.shift = [st.W * 0.16, 0]; else st.shift = null; }
  // ───── scenes ─────
  menu() { this.dropYard(); this.input.stop(); audio.mood = 'menu'; this.ui.menu(); this.menuScene(); this.shift(); }
  menuScene() { const st = this.stage; st.free = null; st.unload(); if (this.demo) this.demo.free(); const seed = 1 + Math.floor(Math.random() * 999), id = 'fight'; this.demo = new World(RAPIER, { map: buildMap(id, seed), mode: makeMode(id), seed, fx: st.fxp, debris: 70, nav: !Q.has('nodraw'), players: ['Kesha', 'Lumi', 'Otso', 'Pavo'].map((n, i) => ({ name: n, look: i ? PALETTE[(i * 3 + seed) % PALETTE.length] : o.look, bot: 1, controlled: 1, skill: 0.8, specs: [starter(['dash', 'leap', 'charge', 'blink'][i]), forge(randomPrompt()), forge(randomPrompt())] })) }); this.demo.live = true; st.load(this.demo, { quiet: 1, mute: 1 }); st.free = (c) => { const a = st.t * 0.07; c.position.set(Math.sin(a) * 19, 7.5 + Math.sin(st.t * 0.11) * 1.6, Math.cos(a) * 19); c.lookAt(0, 2.6, 0); if (Math.abs(c.fov - 52) > 0.1) { c.fov = 52; c.updateProjectionMatrix(); } }; }
  recolor() { const p = this.demo && this.demo.players[0]; if (p) { p.look = o.look; if (p.view) p.view.paint(); } }
  /** The 3D view normally fills the window. While forging it sits inside the preview box of the full screen menu. */
  frameView() { const box = this.ui.pv && this.ui.pv.isConnected ? this.ui.pv.getBoundingClientRect() : null, k = box ? [box.left, box.top, box.width, box.height].map(Math.round).join() : ''; if (k === this.fk) return; this.fk = k; for (const id of ['view', 'plates']) { const s = $(id).style; if (box) { const [l, t, w, h] = k.split(','); Object.assign(s, { inset: 'auto', left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px', zIndex: 3, pointerEvents: 'none' }); } else for (const q of ['inset', 'left', 'top', 'width', 'height', 'zIndex', 'pointerEvents']) s[q] = ''; } this.stage.size(); }
  dropDemo() { if (this.demo) { this.stage.free = null; this.stage.unload(); this.demo.free(); this.demo = null; } }
  dropYard() { if (this.yard) { this.yard.free(); this.yard = null; } }
  preview(s) { if (this.yard) this.yard.set(s); }
  screen() { if (!this.input.touch) return; try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch {} }
  make(net, skill) {
    const ui = this.ui, app = this; this.mine = null; return (this.game = new Game(RAPIER, this.stage, { roster: (v, i, c) => ui.roster(v, i, c), forge: (m) => { app.input.stop(); app.dropDemo(); app.dropYard(); app.apply(); audio.mood = 'forge'; ui.forge(m); app.yard = new Yard(RAPIER, app.stage, [{ name: o.name, look: app.game.seats[app.game.my].look }, { name: 'Dummy', look: 0xb9c2cc }]); app.shift(); }, load: (m) => { app.dropDemo(); app.dropYard(); app.apply(); app.stage.shift = null; audio.mood = 'fight'; ui.load(m); setTimeout(() => { const g = app.game; if (!g || !g.w) return; const s = g.w.players[g.my].specs; app.input.start(s); ui.arm(s); }, 0); }, count: () => ui.count(), live: () => ui.live(), result: (m) => { app.input.stop(); audio.mood = 'menu'; ui.result(m); app.shift(); }, final: (c) => { app.game.dropWorld(); app.yard = new Yard(RAPIER, app.stage, app.game.seats, { dance: c }); ui.final(c); app.shift(); }, votes: (y, n) => ui.votes(y, n), left: (n) => ui.left(n) }, { me: { name: o.name, look: o.look, starter: o.starter }, net, skill, quick: +(Q.get('quick') || 1) }), (this.game.sec = +Q.get('sec') || 0), this.game);
  }
  offline(skill) { this.screen(); const g = this.make(null, skill); g.forceMode = Q.get('mode') || undefined; g.open(4); g.fill(); g.begin(); }
  online(kind) {
    this.screen(); const ui = this.ui; ui.searching(kind); let g; const net = (this.net = new Net(kind, { name: o.name, look: o.look }, { status: (t) => ui.status(t), host: () => { g = this.make(net, 0.6); g.forceMode = Q.get('mode') || undefined; g.open(CAP[kind]); }, joined: () => { g = this.make(net, 0.6); }, msg: (d, c) => g && g.msg(d, c), join: (c) => g.join(c), leave: (c) => g.leave(c), lost: () => { const ph = g ? g.phase : 'lobby'; this.leave(); if (ph === 'lobby') { ui.toast('The lobby closed. Looking for another.'); setTimeout(() => !this.game && this.online(kind), 600); } else ui.toast('The host left, so the match ended.', 5000); } }));
    net.start().catch((e) => { if (net.closed) return; net.close(); ui.status(e.net ? 'Could not reach the matchmaking service. It may be busy, so try again in a few minutes, or play with bots.' : 'Every lobby is busy. Try again in a moment, or play with bots.'); this.net = null; });
  }
  fillBots() { if (this.game) this.game.askFill(); else { const k = this.ui.kind; if (this.net) this.net.close(); this.net = null; const g = this.make(null, 0.6); g.open(CAP[k]); g.fill(); g.begin(); } }
  leave() { if (this.game) this.game.quit(); else if (this.net) this.net.close(); this.net = null; this.game = null; this.mine = null; this.menu(); }
}
const app = new App(); window.app = app; addEventListener('resize', () => setTimeout(() => app.shift && app.stage && app.shift(), 60)); app.boot();
