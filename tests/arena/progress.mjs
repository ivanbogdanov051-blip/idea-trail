// Progress in IU storage, on the LOCAL IMITATION of IU Arena (see stand.mjs): new window, two accounts, a second device, an update, an old tab, broken data.
import { Stand, launch, ok, done, until } from './stand.mjs';

const b = await launch(), s = new Stand(), prog = (c) => c.f.evaluate(() => IUArenaTest.progress()), stored = (a) => JSON.parse(s.acc.get(a).m.get('progress.v1')), errs = [];
const go = async (c, q) => c.f.locator(q).first().click();
const close = async (c) => { errs.push(...c.errors, ...c.outside); await s.close(c); };

let A = await s.open(b, 'anna', { nick: 'Аня Снег' }); const fresh = await prog(A); ok(await A.f.innerText('.nm') === 'Аня Снег' && await A.f.locator('button.nm').count() === 0, 'the menu shows the IU nickname, and it cannot be changed there'); ok(!(await A.f.locator('input:not([type=color]):not([type=range]):not([type=checkbox])').count()), 'the menu has no field to type a name in');
await A.f.locator('.jk button').nth(4).click(); await go(A, 'button:has-text("Change your look")'); await A.f.waitForSelector('.dress', { timeout: 20000 }).catch(() => {}); await A.f.evaluate(() => { app.o.sty = app.o.sty.replace(/^\d*/, '3'); app.o.vol = 0.35; app.save(); app.leave(); });
ok(await A.f.evaluate(() => IUArenaTest.save()) === true, 'IU confirms the save'); const a1 = await prog(A); ok(a1 !== fresh, `progress has changed: ${a1}`); await close(A);

A = await s.open(b, 'anna', { wait: false, nick: 'Anna Star' }); await A.f.waitForLoadState(); ok(await prog(A) === a1, 'a clean window has it back before the first press'); ok(await A.f.innerText('.nm') === 'Anna Star' && !('name' in stored('anna')), 'a new nickname shows at once, with the same progress'); await A.f.waitForFunction(() => app.up);
const B = await s.open(b, 'boris'); ok(await B.f.innerText('.nm') === 'Player', 'without a nickname the name is a plain Player'); ok(/\|dash\|0\.8\|/.test(await prog(B)) && await prog(B) !== a1 && await B.f.evaluate(() => app.o.sty.split('.').every((x) => !x || x === '0')), 'another account does not see it'); await B.f.locator('.jk button').nth(2).click(); await B.f.evaluate(() => IUArenaTest.save()); ok(await prog(A) === a1 && stored('anna').look !== stored('boris').look, 'and does not change it'); await close(B);

const tier = await A.f.evaluate(() => { app.o.tier = 2; app.save(); return app.o.tier; }), P = await s.open(b, 'anna', { size: 'phone' }); ok(await prog(P) === a1, 'the same account on a phone has the same progress'); ok(await P.f.evaluate(() => app.o.tier) === -1 && tier === 2, 'the graphics chosen on the computer are not forced on the phone');
await P.f.evaluate(() => { app.o.tier = 0; app.o.starter = 'blink'; app.save(); }); await until(() => stored('anna').starter === 'blink', 3000); ok(stored('anna').tierPc === 2 && stored('anna').tierPhone === 0, 'and the phone does not overwrite the graphics of the computer'); await close(P);

// A is now the old tab: it still remembers the old starting ability and only changes the volume
await A.f.evaluate(() => { app.o.mus = 0.2; app.save(); }); await until(() => stored('anna').mus === 0.2, 3000); ok(stored('anna').mus === 0.2, 'an old tab saves its own change');
ok(stored('anna').starter === 'blink', 'and does not write back the ability it remembers from before'); await close(A);
console.log('     (this holds if an open tab sees what another tab stored; the guide does not say whether it does. If not, the last tab to save wins for look and settings)');

const C = await s.open(b, 'anna'); await C.f.evaluate(() => IUArenaTest.save()); const n1 = stored('anna').n; await C.f.evaluate(() => IUArenaTest.save()); ok(stored('anna').n === n1 + 1 && !('wins' in stored('anna')) && !('coins' in stored('anna')), 'saving twice adds nothing: there are no coins, records or prizes to get twice'); await close(C);

for (const [t, n] of [['{', 'broken text'], ['{"v":7,"look":5}', 'an unknown version'], ['[1,2]', 'a list'], ['{"v":1,"name":"<b>rude</b>","look":"x","sty":{"a":1},"starter":"cheat","vol":99,"mus":-4,"sens":"1e9","tierPc":88}', 'wrong types and ranges']]) {
  s.acc.set('vera', { m: new Map([['progress.v1', t]]), rev: 1 }); const V = await s.open(b, 'vera'), o = await V.f.evaluate(() => ({ ...app.o })); ok(/^[A-Z][a-z]+( [A-Z][a-z]+)?$/.test(o.name) && Number.isInteger(o.look) && typeof o.sty === 'string' && ['bridge', 'dash', 'leap', 'charge', 'blink'].includes(o.starter) && o.vol >= 0 && o.vol <= 1 && o.mus >= 0 && o.mus <= 1 && o.sens > 0 && o.sens <= 5 && o.tier <= 2, `${n} in the storage does no harm`); await close(V);
}
ok(errs.length === 0, `no errors, no requests to the outside ${errs.slice(0, 3).join(' | ')}`); await b.close(); done();
