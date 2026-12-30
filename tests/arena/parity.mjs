// Compares the website game with the IU Arena files, screen by screen and mode by mode, on a computer and a phone.
// The website game is the present index.html. ORIG=<commit> takes it from git instead: ORIG=8e0b774 is the last one from before the Arena version (it has no 2D games).
// OUT=dir saves the pictures in pairs. MODES="fight race" looks at some modes only.
import { createServer } from 'node:http'; import { readFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path';
import { DIR, launch, ok, done, SIZES } from './stand.mjs'; import { MODES } from '../../src/sim/modes.js';

// ───── this function is copied from IU's instructions as it is ─────
async function checkParity(original, arena) {
  async function inspect(page) {
    const controls = await page.evaluate(() => Array.from(
      document.querySelectorAll('button,select,[role="button"]')
    ).filter(e => e.checkVisibility({visibilityProperty:true,opacityProperty:true}))
      .map(e => (e.id || e.getAttribute('aria-label') || e.innerText.trim()) +
        (e.options ? '/' + e.options.length : '') + (e.disabled ? '/disabled' : '')));
    // Observe live contexts without calling getContext() or changing the game.
    const cdp = await page.context().newCDPSession(page);
    const gl = [];
    try {
      for (const type of ['WebGLRenderingContext','WebGL2RenderingContext']) {
        const {result} = await cdp.send('Runtime.evaluate',{expression:'window.'+type+'?.prototype'});
        if (!result.objectId) continue;
        const {objects} = await cdp.send('Runtime.queryObjects',{prototypeObjectId:result.objectId});
        const list = await cdp.send('Runtime.callFunctionOn',{
          objectId:objects.objectId,returnByValue:true,
          functionDeclaration:'function(){return this.filter(g => !g.isContextLost() && g.canvas?.isConnected && g.canvas.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(g => g.canvas.id || "canvas")}'
        });
        if (list.exceptionDetails) throw Error('Cannot inspect WebGL');
        gl.push(...list.result.value.map(id => type + '/' + id));
      }
    } finally { await cdp.detach(); }
    return [...gl,...controls];
  }
  const expected = await inspect(original), actual = await inspect(arena);
  if (!expected.length) throw Error('Add checks for this scene');
  const missing = expected.filter(key => {
    const i = actual.indexOf(key);
    if (i < 0) return true;
    actual.splice(i,1);
    return false;
  });
  if (missing.length) throw Error('Compare with original: ' + missing.join(', '));
}
// ───────────────────────────────────────────────────────────────────

const REF = process.env.ORIG || 'here', old = REF === 'here' ? readFileSync('index.html') : execFileSync('git', ['show', `${REF}:index.html`], { maxBuffer: 1 << 26 }), OUT = process.env.OUT; if (OUT) mkdirSync(OUT, { recursive: true });
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2' }, srv = createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname; try { const d = p.startsWith('/original/') ? old : p.startsWith('/arena/') && !p.includes('..') ? readFileSync(join(DIR, p.slice(7) || 'index.html')) : null; if (!d) throw 0; r.setHeader('content-type', MIME[(p.split('.')[1] || 'html')] || 'text/html'); r.end(d); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r)); const base = `http://127.0.0.1:${srv.address().port}`;
const b = await launch(), only = (process.env.MODES || '').split(' ').filter(Boolean), list = Object.keys(MODES).filter((m) => (REF === 'here' || !MODES[m].flat) && (!only.length || only.includes(m))), sizes = (process.env.SIZE || 'pc phone').split(' ');

/** Everything about a match that must be the same for the same mode: graphics settings, people, hud, on-screen buttons and where they are. */
const facts = () => { const g = app.game, w = g.w, r = app.stage.r, box = (e) => { const q = e.getBoundingClientRect(); return [q.x, q.y, q.width, q.height].map(Math.round).join(); }; return { mode: g.prev.at(-1) || 'ffa', title: document.title, tier: app.o.tier, shadow: r.shadowMap.enabled, tone: r.toneMapping, canvas: box(r.domElement), sharp: +(r.getPixelRatio() / app.stage.res).toFixed(2) /* without the automatic part, which follows how busy the computer is */, people: w.players.length, teams: g.prev.at(-1) === 'infect' ? 'frost spreads by touch, so it differs from match to match' : w.players.map((p) => p.team).sort().join(), /* which sky, which mystery powers and who starts as frost is drawn by lot */ abilities: ['chaos', 'mystery'].includes(g.prev.at(-1)) ? w.players[g.my].specs.length : w.players[g.my].specs.map((s) => s.name).join(), hud: [...document.querySelectorAll('#hud > *')].filter((e) => e.checkVisibility()).map((e) => e.className.split(' ')[0]).filter((c) => !/ko|say|note|pop|hint/.test(c)).sort().join(), touch: [...document.querySelectorAll('#touch button')].map((e) => (e.getAttribute('aria-label') || e.textContent) + box(e)).map((t) => (['chaos', 'mystery'].includes(g.prev.at(-1)) ? t.replace(/^\D+/, '') : t)).join(' '), models: app.stage.chars.length }; };
/** Listens to the game's own mixer from the outside, without changing it. */
async function loud(p) { const c = await p.context().newCDPSession(p), { result } = await c.send('Runtime.evaluate', { expression: 'GainNode.prototype' }), { objects } = await c.send('Runtime.queryObjects', { prototypeObjectId: result.objectId }), q = await c.send('Runtime.callFunctionOn', { objectId: objects.objectId, returnByValue: true, awaitPromise: true, functionDeclaration: 'async function(){if(!this.length||this[0].context.state!=="running")return -1;const a=this[0].context.createAnalyser(),d=new Float32Array(a.fftSize);for(const n of this)n.connect(a);let m=0;for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,50));a.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v));}for(const n of this)try{n.disconnect(a)}catch{}return m;}' }); await c.detach(); return q.result.value; }

for (const size of sizes) {
  const open = async (kind) => { const ctx = await b.newContext({ ...SIZES[size], serviceWorkers: 'block' }), p = await ctx.newPage(); ctx.setDefaultTimeout(90000); /* two 3D games at once on a busy computer */ p.kind = kind; p.errs = []; p.out = []; p.on('pageerror', (e) => p.errs.push(e.message)); await ctx.route('**/*', (r) => { if (r.request().url().startsWith(base)) return r.continue(); p.out.push(r.request().url()); return r.abort(); }); return p; };
  const O = await open('original'), A = await open('arena'), both = (f) => Promise.all([f(O), f(A)]), tap = (p, q) => (size === 'phone' ? p.locator(q).first().tap() : p.locator(q).first().click()), go = (q) => both((p) => tap(p, q)), pic = async (n) => { if (OUT) await both((p) => p.screenshot({ path: join(OUT, `${size}_${n}_${p.kind}.png`) })); };
  const scene = async (n, wait = 350) => { await O.waitForTimeout(wait); const powers = () => O.evaluate(() => (app.game && app.game.w && ['chaos', 'mystery'].includes(app.game.prev.at(-1)) ? app.game.w.players[app.game.my].specs.map((s) => s.name) : [])), had = await powers(); let e = null; try { await checkParity(O, A); } catch (q) { e = q.message; }
    // the row of ideas in the forge is drawn by lot every time: the same number of them must be there, all else must match by name
    if (e) { const [x, y] = await both((p) => p.locator('.ideas button').allInnerTexts()), lot = [...had, ...(await powers())] /* power swap may swap them while we look */, rest = [...x, ...lot].sort((p, q) => q.length - p.length) /* longest first, or "Dash" would be cut out of "Boxing Gloves Dash" */.reduce((t, c) => t.replace(c, ''), e.replace('Compare with original: ', '')).replace(/[\s,]/g, ''); if ((x.length || lot.length) && x.length === y.length && !rest) { e = null; n += x.length ? ` (${x.length} ideas drawn by lot)` : ' (powers drawn by lot)'; } } await pic(n.replace(/ \(.*/, '').replace(/\s+/g, '-').toLowerCase()); return ok(!e, `${size}: ${n}${e ? ': ' + e : ''}`); };
  const load = (q = '') => both(async (p) => { await p.goto(`${base}/${p.kind}/index.html${p.kind === 'original' ? q : ''}`); try { await p.waitForSelector('.menu'); await p.waitForFunction(() => app.demo); } catch (e) { throw Error(`${p.kind} did not load: ${await Promise.race([p.evaluate(() => [document.readyState, document.getElementById('boot')?.innerText, !!window.app, performance.now(), document.visibilityState].join(' / ')), new Promise((r) => setTimeout(r, 5000, 'the page does not answer'))])} | ${p.errs.join()}`); } });
  const at = (f, ms = 60000) => both((p) => p.waitForFunction(f, null, { timeout: ms, polling: 100 }));
  await load(); await scene('menu', 1200); await go('text=How to play'); await scene('how to play'); await go('text=Got it'); await go('.menu button:has-text("Settings")'); await scene('settings'); await go('text=Done'); await go('text=Change your look'); await scene('look', 1500); await go('text=Done');
  for (const s of ['Find a lobby', 'Free for all', 'Duel']) { await go(`.sign:has-text("${s}")`); await scene('searching ' + s, 30); await both((p) => p.evaluate(() => app.leave())); }
  await go('.sign:has-text("Play with bots")'); await scene('bots'); if (REF === 'here') { await go('text=Back'); await go('.sign:has-text("2D platformer")'); await scene('2D platformer'); await go('text=Find players online'); await scene('searching 2D', 30); await both((p) => p.evaluate(() => app.leave())); }
  for (const m of list) {
    await load(); await both((p) => p.evaluate((m) => { if (app.options) { app.options.set('quick', '0.35'); app.options.set('mode', m); } app.o.tier = 1; app.save(); app.apply(); }, m)); /* the same graphics for both: Medium */ await go('.sign:has-text("Play with bots")'); await go('text=Normal');
    if (m !== 'ffa') { await both((p) => p.waitForSelector('#idea')); await both((p) => p.fill('#idea', 'fire sword swipe dash')); if (m === list[0]) { await scene('forge', 600); await go('text=Preview'); await scene('preview', 2500); await go('text=Back to editing'); } await go('text=Lock it in'); }
    await at(() => app.game && app.game.phase === 'live' && app.game.w && app.game.w.live); await scene('mode ' + m, 1200); const [x, y] = await both((p) => p.evaluate(facts)), d = Object.keys(x).filter((k) => String(x[k]) !== String(y[k])); ok(!d.length, `${size}: ${m} has the same picture settings, players, display and buttons${d.map((k) => ` | ${k}: ${x[k]} -> ${y[k]}`).join('')}`);
    if (m === list[0]) { const [u, v] = await both(loud); ok(u > 0.001 && v > 0.001, `${size}: both make sound (${u.toFixed(3)}, ${v.toFixed(3)})`); await both((p) => p.evaluate(() => app.ui.pause())); await scene('pause'); await go('text=Keep playing'); await both((p) => p.evaluate(() => { app.game.seats[1].wins = 2; app.game.w.mode.win([1], 'Test'); })); await scene('result', 700); await both((p) => p.waitForSelector('text=Play again', { timeout: 20000 })); await scene('match over'); await go('text=Play again'); await both((p) => p.waitForSelector('#idea')); await scene('again'); }
  }
  ok(!O.errs.length && !A.errs.length, `${size}: no errors in either (${[...O.errs, ...A.errs].slice(0, 3).join(' | ')})`); ok(!A.out.length, `${size}: the Arena files ask nothing from outside (the original asked for ${[...new Set(O.out.map((u) => new URL(u).host))].join(', ') || 'nothing'})`); await both((p) => p.context().close());
}
await b.close(); srv.close(); done();
