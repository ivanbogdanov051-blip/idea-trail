// Taps every on-screen button of a match with real touches, on a phone held both ways, also while a thumb is on the stick.
// OUT=dir node tests/dev/taps.mjs
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const S = process.env.OUT;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let fail = 0;
const ok = (c, n) => { if (!c) fail++; console.log((c ? 'ok   ' : 'FAIL ') + n); };

for (const [w, hh, way] of [[844, 390, 'sideways'], [390, 844, 'upright']]) {
  const cx = await b.newContext({ viewport: { width: w, height: hh }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await cx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const wait = (n) => p.waitForTimeout(n), see = (f) => p.evaluate(f);
  const pic = async (n) => { if (S) await p.screenshot({ path: `${S}/tap_${way}_${n}.png` }); };
  await p.goto(pathToFileURL(resolve('index.html')).href + '?mode=ffa');
  await p.waitForSelector('.menu');
  await pic('menu');
  ok(await see(() => app.o.sty.split('.').every((x) => !x || x === '0')), `${way}: the first look is the plain one`);
  await p.tap('.sign:has-text("Play with bots")');
  await p.tap('text=Normal');
  await p.waitForSelector('#idea2', { timeout: 60000 });
  const c = await cx.newCDPSession(p);
  const T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
  const at = (s) => p.evaluate((q) => { const e = document.querySelector(q); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, s);
  const X = 110, Y = hh * 0.7;
  const press = async (s, stick) => {
    const q = await at(s);
    if (!q) return ok(0, `${way}: ${s} is not on the screen`);
    if (stick) {
      const k = [1, X, Y - 60];
      await T('touchStart', [[1, X, Y]]); await wait(40);
      await T('touchMove', [k]); await wait(60);
      await T('touchStart', [k, [2, ...q]]); await wait(70);
      await T('touchEnd', [k]); await wait(120);
      await T('touchEnd', []);
    } else { await T('touchStart', [[1, ...q]]); await wait(70); await T('touchEnd', []); }
    await wait(350);
  };
  await p.tap('text=Close');
  await wait(400);
  await see(() => { setInterval(() => { const q = app.game && app.game.w && app.game.w.players[0]; if (q) q.safe = 9; }, 50); });

  for (const st of [0, 1]) {
    const how = way + (st ? ', thumb on the stick' : '');
    const f0 = await see(() => !!app.o.fp);
    await press('.pz.ey', st);
    ok((await see(() => !!app.o.fp)) !== f0, `${how}: view button`);

    await press('.pz:not(.ey)', st);
    const paused = await see(() => !!app.ui.pz);
    ok(paused, `${how}: menu button`);
    if (paused) {
      await p.tap('text=Settings'); await wait(250);
      ok(await see(() => document.querySelectorAll('#ui input[type=range]').length > 0), `${how}: settings open`);
      if (!st) await pic('settings');
      await p.locator('#ui .center').last().locator('.btn').last().tap(); await wait(250);
      await p.tap('text=Keep playing'); await wait(250);
      ok(!(await see(() => app.ui.pz || app.input.off)), `${how}: back in the game`);
    }

    await see(() => { app.game.w.mode.s.cr[0] = 1; });
    await wait(400);
    if (!st) await pic('play');
    await press('.newab', st);
    const open = await see(() => !!app.ui.cf);
    ok(open, `${how}: New ability button`);
    if (open) {
      const n = await see(() => app.game.w.players[0].specs.length);
      await p.tap('#idea2');
      await p.fill('#idea2', ['fire sword', 'ice ball'][st]); await wait(500);
      if (!st) await pic('make');
      await p.tap('text=Make it'); await wait(600);
      ok((await see(() => app.game.w.players[0].specs.length)) === n + 1 && !(await see(() => !!app.ui.cf)), `${how}: the ability is made`);
      ok((await see(() => document.querySelectorAll('#touch .tb.ab').length)) === n + 1, `${how}: and it has a button`);
    }
    ok((await see(() => Math.hypot(app.input.sv.x, app.input.sv.y))) === 0, `${how}: the stick is let go`);
  }
  for (const n of ['Jump', 'Block']) {
    const q = await at(`#touch [aria-label=${n}]`);
    await T('touchStart', [[1, ...q]]); await wait(60);
    ok(await p.evaluate((k) => app.input.tk[k.toLowerCase()], n), `${way}: ${n} button`);
    await T('touchEnd', []);
  }
  ok(!errs.length, `${way}: no errors ${errs}`);
  await cx.close();
}
await b.close();
console.log(fail ? fail + ' FAILED' : 'every button works');
process.exit(fail ? 1 : 0);
