// Starts the packed page the way the guide's own check does: sandboxed frame, no network, computer and phone.
import { inline, launch, ok, done, SIZES } from './stand.mjs';

// ───── this function is copied from the guide as it is ─────
async function checkLaunch(browser, html, touch) {
  const viewport = touch ? {width:390,height:844} : {width:1280,height:720}
  const ctx = await browser.newContext({viewport, hasTouch:touch, isMobile:touch, offline:true, serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), issues = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => issues.push(e.name))
    page.on('dialog', d => { issues.push('dialog'); d.dismiss().catch(()=>{}) })
    await ctx.route('**/*', route => { issues.push('external'); return route.abort() })
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>')
    const [f] = await Promise.all([
      page.waitForEvent('framenavigated', {predicate: frame => frame.url()==='about:srcdoc'}),
      page.locator('iframe').evaluate((f, code) => { f.srcdoc = code }, html)
    ])
    await f.waitForLoadState()
    const state = () => f.evaluate(async () => {
      const value = await globalThis.IUArenaTest.state()
      if (!['string','number','boolean'].includes(typeof value)) throw Error('state')
      return String(value).slice(0,512)
    })
    const before = await state()
    const start = f.locator('[data-iu-start]').first()
    const r = await start.count() ? await start.boundingBox() : null
    const x = r ? r.x+r.width/2 : viewport.width/2
    const y = r ? r.y+r.height/2 : viewport.height/2
    if (touch) await page.touchscreen.tap(x,y)
    else { await page.mouse.click(x,y); await page.keyboard.press('ArrowRight') }
    await page.waitForTimeout(700)
    if (before === await state()) issues.push('input')
    if (await f.evaluate(() => document.documentElement.scrollWidth > innerWidth+5)) issues.push('width')
    if (issues.length) throw Error(viewport.width+' '+issues.join(', '))
  } finally { await ctx.close() }
}
// ────────────────────────────────────────────────────────────

const b = await launch(), html = inline();
for (const touch of [false, true]) for (let i = 1; i < 4; i++) { let e = null; try { await checkLaunch(b, html, touch); } catch (q) { e = q.message.split('\n')[0]; } ok(!e, `the guide's launch check, ${touch ? 'phone' : 'computer'}, try ${i}${e ? ': ' + e : ''}`); }

// The same page without IUArena at all (Arena's preview): one whole life of the game, from the menu through a match, pause, end and again.
for (const size of ['pc', 'phone']) {
  const ctx = await b.newContext({ ...SIZES[size], offline: true, serviceWorkers: 'block' }), p = await ctx.newPage(), errs = [], out = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await ctx.route('**/*', (r) => { out.push(r.request().url()); return r.abort(); });
  await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>');
  const [f] = await Promise.all([p.waitForEvent('framenavigated', { predicate: (q) => q.url() === 'about:srcdoc' }), p.locator('iframe').evaluate((e, t) => { e.srcdoc = t; }, html)]);
  await f.waitForLoadState(); const go = (q) => (size === 'phone' ? f.locator(q).first().tap() : f.locator(q).first().click()), st = () => f.evaluate(() => IUArenaTest.state()), play = () => f.evaluate(() => document.documentElement.dataset.iuPlaying), n = (t) => `${size}: ${t}`;
  await f.waitForFunction(() => app.up, null, { timeout: 60000 }); ok(await play() === 'false' && await st() === 'menu', n('in the menu, not playing'));
  await go('[data-iu-start]'); await go('[data-iu-start]'); await f.waitForSelector('#idea', { timeout: 60000 }); await p.waitForTimeout(150); ok(await play() === 'true', n('playing from the moment the ability is being made'));
  await f.fill('#idea', 'fire sword swipe dash'); await go('text=Lock it in'); ok(await f.waitForFunction(() => app.game && app.game.phase === 'live', null, { timeout: 60000 }).catch(() => null), n('the round starts')); ok(await st() === 'live' && await play() === 'true', n('the round counts as playing'));
  // one real round at normal speed: the player walks and hits, the bots do the rest
  const at = () => f.evaluate(() => { const q = app.game.w.players[app.game.my]; return [q.pos.x, q.pos.z]; }), A = await at(), ran = async (s) => { const t = await f.evaluate(() => app.game.w.t); await f.waitForFunction((x) => !app.game.w || app.game.w.t > x, t + s, { timeout: 60000 }).catch(() => {}); }; /* game time, so a busy computer does not matter */ if (size === 'pc') { await p.mouse.click(640, 360); await p.waitForTimeout(300); await p.keyboard.down('KeyW'); await ran(1.4); await p.keyboard.up('KeyW'); await p.keyboard.press('KeyE'); }
  else { const c = await ctx.newCDPSession(p), T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', 95, 640); for (let i = 1; i < 9; i++) await T('touchMove', 95, 640 - i * 7); await ran(1.4); await T('touchEnd'); }
  const B = await at(); ok(Math.hypot(A[0] - B[0], A[1] - B[1]) > 0.8, n(`the player moves (${Math.hypot(A[0] - B[0], A[1] - B[1]).toFixed(1)} m)`));
  if (await st() === 'live') { await (size === 'pc' ? p.keyboard.press('Escape') : go('[aria-label="Pause"],[title="Pause"],#hud .pause')); if (size === 'pc' && await st() !== 'paused') await p.keyboard.press('Escape'); await f.waitForFunction(() => document.documentElement.dataset.iuPlaying === 'false', null, { timeout: 30000 }).catch(() => {}); ok(await play() === 'false' && await st() === 'paused', n('pause stops the play time')); await go('.dialog .btn.go, .dialog .btn'); await f.waitForFunction(() => document.documentElement.dataset.iuPlaying === 'true', null, { timeout: 30000 }).catch(() => {}); ok(await play() === 'true', n('and it goes on after the pause')); }
  const mode = await f.evaluate(() => app.game.prev.at(-1)), t0 = Date.now(); ok(await f.waitForFunction(() => ['over', 'final'].includes(app.game.phase), null, { timeout: 420000, polling: 100 }).catch(() => null), n(`the round "${mode}" ends by itself after ${((Date.now() - t0) / 1000).toFixed(0)} s`)); await p.waitForTimeout(150); ok(await play() === 'false' && /the round/.test(await f.innerText('#ui')), n('the result is shown, not playing'));
  // shortcut, said openly: the next rounds are skipped by giving one bot two wins, then the ordinary rules end the match
  await f.waitForSelector('#idea', { timeout: 30000 }); ok(await play() === 'true', n('the next round begins')); await f.fill('#idea', 'ice spear throw'); await go('text=Lock it in'); await f.waitForFunction(() => app.game.phase === 'live', null, { timeout: 60000 }); await f.evaluate(() => { app.game.seats[1].wins = 2; app.game.w.mode.win([1], 'Test'); }); await f.waitForSelector('text=Play again', { timeout: 30000 }); await p.waitForTimeout(150); ok(await play() === 'false', n('the match is over, not playing'));
  await go('text=Play again'); await f.waitForSelector('#idea', { timeout: 30000 }); await p.waitForTimeout(150); ok(await play() === 'true' && await f.evaluate(() => app.game.seats.every((s) => !s.wins)), n('play again starts a fresh match')); ok(errs.length === 0 && out.length === 0, n(`no errors and no requests to the outside ${errs.concat(out).slice(0, 3).join(' | ')}`)); await ctx.close();
}
await b.close(); done();
