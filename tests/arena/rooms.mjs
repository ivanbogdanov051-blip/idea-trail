// Two to four players through IU rooms, on the LOCAL IMITATION of IU Arena (see stand.mjs). Real game files, real browsers, imitated service.
// DUP and DROP make the imitation repeat or lose a share of the messages.
import { Stand, launch, ok, done, until } from './stand.mjs';

const b = await launch(), s = new Stand({ dup: +(process.env.DUP ?? 0.25), drop: +(process.env.DROP ?? 0.03) }), errs = [];
for (const q of 'abcd') s.acc.set(q, { m: new Map([['progress.v1', '{"v":1,"tierPc":0,"tierPhone":0}']]), rev: 1 }); // low graphics: up to four games share one graphics card here
const open = (q, o = {}) => s.open(b, q, { size: 'small', ...o });
const see = (c, f, a) => c.f.evaluate(f, a), wait = (c, f, a, ms = 45000) => c.f.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false), close = async (c) => { errs.push(...c.errors, ...c.outside); await s.close(c); };
const info = (c) => see(c, () => app.game && app.game.w && ({ my: app.game.my, seed: app.game.w.seed, seats: app.game.seats.map((q) => q.name + (q.bot ? '*' : '')).join(' | ') + ' / ' + app.game.w.players.map((q) => q.specs.map((x) => x.name).join(', ')).join(' | ') })), humans = (n) => app.game && app.game.w && app.game.phase === 'live' && app.game.seats.filter((q) => !q.bot).length === n;

// ───── duel: a computer and a phone ─────
let A = await open('a'), B = await open('b', { size: 'phone' });
await A.f.click('.sign:has-text("Duel")'); ok(await wait(A, () => app.net && app.net.role === 'host'), 'the first one in a duel waits for a rival'); await B.f.locator('.sign:has-text("Duel")').tap();
ok(await wait(A, () => app.game.phase === 'forge') && await wait(B, () => app.game && app.game.phase === 'forge'), 'the second one comes in and the match begins');
const C = await open('c'); await C.f.click('.sign:has-text("Duel")'); ok(await wait(C, () => app.net && app.net.role === 'host') && await see(A, () => app.net.conns.length) === 1, 'the room is full: a third one gets another lobby and disturbs nobody'); await close(C);
await A.f.fill('#idea', 'fire sword swipe'); await A.f.click('text=Lock it in'); await B.f.fill('#idea', 'ice spear throw'); await B.f.locator('text=Lock it in').tap();
ok(await wait(A, () => app.game.phase === 'live') && await wait(B, () => app.game.phase === 'live'), 'both are in the round'); const a = await info(A), c = await info(B); ok(a.seed === c.seed && a.seats === c.seats, `same map, seats and abilities: ${a.seats}`);
ok(await wait(A, () => app.game.w.players[1].buf.length > 0, null, 5000) && await wait(B, () => app.game.w.players[0].buf.length > 0, null, 5000), `movements travel both ways (${await see(A, () => app.game.prev.at(-1))})`);
await see(A, () => app.game.w.mode.win([1], 'Test')); ok(await wait(B, () => app.game.phase === 'over' && app.game.seats[1].wins === 1), 'the result reaches the other one once, although messages repeat');
await A.f.waitForSelector('#idea', { timeout: 30000 }); ok(await wait(B, () => app.game.phase === 'forge' && app.game.seats[1].wins === 1), 'and the next round begins for both');
await close(A); ok(await wait(B, () => !app.game && !!document.querySelector('.menu, .dialog, .board')), 'the host leaves the duel: the other one is told and back in the menu'); await close(B);

// ───── lobby for four, two people and bots ─────
A = await open('a'); B = await open('b'); await A.f.click('.sign:has-text("Find a lobby")'); await wait(A, () => app.net && app.net.role === 'host'); await B.f.click('.sign:has-text("Find a lobby")'); ok(await wait(A, () => app.game && app.game.seats.length === 2), 'two people in a lobby for four');
await A.f.locator('button:has-text("bots")').first().click(); await B.f.locator('button:has-text("bots")').first().click({ timeout: 1500 }).catch(() => {}); ok(await wait(B, () => app.game && app.game.phase === 'forge') && await see(A, () => app.game.seats.length) === 4, 'they start with bots in the empty seats');
for (const q of [B, A]) { await q.f.fill('#idea', 'wind leap'); await q.f.click('text=Lock it in'); } ok(await wait(B, () => app.game.phase === 'live') && await wait(A, () => app.game.phase === 'live'), 'and play'); await close(B); ok(await wait(A, () => app.game.phase === 'live' && app.game.seats[1].bot), 'one leaves: a bot takes the seat and the round goes on'); await close(A);

// ───── free for all, through the hooks IU's own check uses ─────
A = await open('a'); B = await open('b', { size: 'phone' }); ok(await see(A, () => IUArenaTest.join()) && await see(B, () => IUArenaTest.join()), 'join() brings both into the free for all'); ok(await wait(A, humans, 2), 'the first one sees the second');
const keep = (q) => see(q, () => { setInterval(() => { const g = app.game; if (g && g.w && g.host) g.w.players.forEach((p, i) => { if (g.seats[i] && !g.seats[i].bot) p.safe = 9; }); }, 50); }); await keep(A); await keep(B);
for (const [x, y, n] of [[A, B, 'first to second'], [B, A, 'second to first']]) { const r0 = await see(y, () => IUArenaTest.received()); await see(x, () => IUArenaTest.send()); const me = await see(x, () => app.game.my), st = await see(x, () => app.me ? 0 : app.game.me.starter); ok(await until(() => see(y, () => IUArenaTest.received()).then((v) => v > r0), 6000) && await wait(y, ([i, q]) => app.game.seats[i].starter === q, [me, st], 6000), `send() reaches the other one, ${n}: starting ability ${st}`); }
const bi = await see(B, () => app.game.my); await see(A, (i) => { app.game.w.mode.s.cr[i] = 2; }, bi); await wait(B, () => app.game.w.mode.s.cr[app.game.my] === 2, null, 8000); await see(B, () => app.game.makeAb('ice spear', app.game.seats[app.game.my].specs.length));
ok(await wait(A, (i) => app.game.seats[i].specs.includes('ice spear'), bi, 8000), 'a new ability shows up at the other one'); await A.page.waitForTimeout(1500); ok(await see(A, (i) => app.game.w.mode.s.cr[i] === 1 && app.game.seats[i].specs.filter((q) => q === 'ice spear').length === 1, bi), 'and is paid for once, although messages repeat');
await see(B, () => { app.game.w.players[app.game.my].vel.y = 0; }); const p0 = await see(B, () => { const p = app.game.w.players[app.game.my].pos; return [p.x, p.z]; }), p1 = await see(A, (i) => { const p = app.game.w.players[i].pos; return [p.x, p.z]; }, bi); ok(Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) < 3, `both see the player in the same place (${Math.hypot(p0[0] - p1[0], p0[1] - p1[1]).toFixed(2)} m apart)`);

s.cut(B); ok(await wait(B, () => /Connection lost/.test(document.body.innerText), null, 4000), 'a broken connection is shown'); await B.page.waitForTimeout(4000); await see(A, () => IUArenaTest.send()); const st = await see(A, () => app.game.me.starter); s.back(B); ok(await wait(B, (q) => app.game && app.game.seats[0].starter === q, st, 12000) && await see(B, () => app.game.my) === bi, 'after 4 seconds away the same seat goes on and what was missed arrives');
await Promise.all([A, B].map((q, i) => see(q, (ms) => { const t = performance.now(); while (performance.now() - t < ms); }, i ? 3000 : 14000))); await A.page.waitForTimeout(3000); ok(await wait(B, humans, 2, 5000) && await wait(A, humans, 2, 5000) && await see(B, () => app.game.my) === bi, 'a page that stands still for 14 seconds loses nobody');
const D = await open('d'); await see(D, () => IUArenaTest.join()); ok(await wait(B, humans, 3) && await wait(A, humans, 3), 'a third one walks in in the middle'); await A.page.waitForTimeout(4000); const sp = (await see(B, () => app.game.seats[app.game.my].specs)).join();
await close(A); const again = await Promise.all([B, D].map((q) => wait(q, humans, 2, 60000))); ok(again[0] && again[1], 'the host leaves: the other two find each other in a new world'); ok((await see(B, () => app.game.seats[app.game.my].specs)).join() === sp, `with their abilities (${sp})`);
A = await open('a'); await see(A, () => IUArenaTest.join()); ok(await wait(D, humans, 3), 'the one who left can come back'); await see(A, () => app.leave()); ok(await wait(D, humans, 2) && await see(A, () => IUArenaTest.state()) === 'menu', 'and leave again to the menu'); await close(A);
s.cut(D); ok(await wait(B, humans, 1, 40000), 'someone who stays away is replaced by a bot'); s.back(D); ok(await wait(B, humans, 2, 60000) && await wait(D, humans, 2, 10000), `and comes back into the same world afterwards (${await see(B, () => app.net.mode)}, ${await see(D, () => app.net && app.net.mode)})`); await close(B); await close(D);

// ───── two codes do not mix (the code belongs to the imitation, the game itself has public rooms only) ─────
A = await open('a', { code: 'A1B2C3D4E5F6' }); B = await open('b', { code: '0123456789AB' }); await see(A, () => IUArenaTest.join()); await see(B, () => IUArenaTest.join()); await A.page.waitForTimeout(1500); ok(await see(A, humans, 1) && await see(B, humans, 1), 'two rooms with different codes stay apart'); await close(A); await close(B);
console.log('     traffic', JSON.stringify(s.stat)); ok(s.stat.most <= 32 && s.stat.longest < 60000, `messages stay small and few: at most ${s.stat.most} a second from one player`);
ok(errs.length === 0, `no errors, no requests to the outside ${[...new Set(errs)].slice(0, 4).join(' | ')}`); await b.close(); done();
