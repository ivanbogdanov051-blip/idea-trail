// Mouse capture inside Arena's sandboxed frame: turn far to both sides, leave with Esc, come back with a click.
import { Stand, launch, ok, done } from './stand.mjs';
const b = await launch(), s = new Stand(), c = await s.open(b, 'm'), { page: p, f } = c, yaw = () => f.evaluate(() => app.stage.look.yaw), locked = () => f.evaluate(() => !!document.pointerLockElement);
await f.click('[data-iu-start]'); await f.click('[data-iu-start]'); await f.fill('#idea', 'fire sword'); await f.click('text=Lock it in'); await f.waitForFunction(() => app.game && app.game.phase === 'live', null, { timeout: 60000 });
await p.mouse.move(640, 360); if (!(await locked())) await p.mouse.click(640, 360); await p.waitForTimeout(400); ok(await locked(), 'a click captures the mouse');
const sweep = async (d) => { const y = await yaw(); let x = 640; for (let i = 0; i < 40; i++) { x += d * 60; await p.mouse.move(x, 360); } await p.waitForTimeout(150); return await yaw() - y; }; // 2400 px: nearly twice the width of the window
const r = await sweep(1); await p.mouse.move(640, 360); const l = await sweep(-1); ok(Math.abs(r) > 3 && Math.abs(l) > 3 && r * l < 0, `the view keeps turning past the edge of the screen, right ${r.toFixed(1)} and left ${l.toFixed(1)} radians`);
await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(!(await locked()) && await f.evaluate(() => IUArenaTest.state()) === 'paused', 'Esc frees the mouse and pauses'); await p.waitForTimeout(1500);
await f.click('text=Keep playing'); await p.waitForTimeout(500); if (!(await locked())) { await p.mouse.click(640, 360); await p.waitForTimeout(500); } ok(await locked() && await f.evaluate(() => IUArenaTest.state()) !== 'paused', 'a click goes on with the mouse captured');
ok(!c.errors.length && !c.outside.length, `no errors ${c.errors.slice(0, 2).join(' | ')}`); await b.close(); done();
