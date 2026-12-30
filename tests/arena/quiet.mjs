// Plays the packed page in all its parts and writes down everything the browser itself reports: requests, moves to another page, things a strict policy would block.
// The policy is our own guess at a strict one: nothing may be loaded except what is already inside the page.
import { Stand, inline, launch, ok, done } from './stand.mjs';
const POLICY = "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'";
const b = await launch(), page = inline(), html = page.replace('<head>', () => `<head><meta http-equiv="Content-Security-Policy" content="${POLICY}"><script>globalThis.__blocked=[];globalThis.__born=Math.random();addEventListener('securitypolicyviolation',(e)=>__blocked.push(e.violatedDirective+' '+e.blockedURI))</script>`);
for (const size of ['pc', 'phone']) {
  const S = new Stand(), c = await S.open(b, 'quiet-' + size, { size, html, nick: 'Quiet', language: 'en', code: 'AAAABBBBCCCC' }), { f, page: p } = c, cdp = await c.ctx.newCDPSession(p), asked = [], moved = [];
  await cdp.send('Network.enable'); cdp.on('Network.requestWillBeSent', (e) => { if (!/^(data|blob):/.test(e.request.url)) asked.push(e.request.url.slice(0, 80)); }); cdp.on('Network.webSocketCreated', (e) => asked.push(e.url)); p.on('framenavigated', (q) => moved.push(q.url().slice(0, 80))); p.on('popup', () => moved.push('a new window')); p.on('download', () => moved.push('a download'));
  const born = await f.evaluate(() => __born), go = (q) => (size === 'phone' ? f.locator(q).first().tap() : f.locator(q).first().click()), hit = (q) => go(q).catch(() => ok(false, `${size}: ${q} can be pressed`));
  await hit('text=How to play'); await hit('text=Got it'); await hit('.menu button:has-text("Settings")'); await hit('text=Done'); await hit('text=Change your look'); await hit('text=Done');
  await hit('[data-iu-start]'); await hit('text=Normal'); await f.waitForSelector('#idea', { timeout: 60000 }); await f.fill('#idea', 'fire sword swipe dash'); await hit('text=Lock it in'); await f.waitForFunction(() => app.game && app.game.phase === 'live', null, { timeout: 60000 });
  for (const l of ['en', 'es', 'ru', 'ar', 'en']) await f.evaluate((x) => IUArenaTest.setLanguage(x), l); await f.evaluate(() => app.ui.unpause());
  await f.evaluate(() => { app.game.seats[1].wins = 2; app.game.w.mode.win([1], 'Test'); }); await hit('text=Play again'); await f.waitForSelector('#idea', { timeout: 60000 }); ok(await f.evaluate(() => app.game.seats.every((s) => !s.wins)), `${size}: play again starts afresh inside the game`);
  await f.evaluate(() => app.leave()); await f.evaluate(() => IUArenaTest.save()); await f.evaluate(() => IUArenaTest.join()); await f.evaluate(() => IUArenaTest.send()); await p.waitForTimeout(1500); await f.evaluate(() => app.leave()); await p.waitForTimeout(500);
  const bad = await f.evaluate(() => __blocked);
  ok(!asked.length && !c.outside.length, `${size}: no request ${[...asked, ...c.outside].slice(0, 4).join(' | ')}`); ok(!moved.length && born === await f.evaluate(() => __born), `${size}: never reloads or moves to another page ${moved.join(' | ')}`); ok(!bad.length, `${size}: a strict policy blocks nothing ${[...new Set(bad)].slice(0, 4).join(' | ')}`); ok(!c.errors.length, `${size}: no errors ${c.errors.slice(0, 3).join(' | ')}`); await S.close(c);
}
await b.close(); done();
