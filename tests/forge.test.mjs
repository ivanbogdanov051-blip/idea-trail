// Checks the Attack Forge: vocabulary size, that every word gives a playable ability, and that the examples from the brief parse as intended.
import { forge, LEX, WORD_COUNT, describe, tokenize, randomPrompt, ELEMENTS, EXAMPLES } from '../src/forge/forge.js';
import { FEATS as FT0 } from '../src/forge/feat-words.js'; const ULTS = new Set(Object.keys(FT0).filter((k) => FT0[k].ult));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('  FAIL', m); } };
const show = process.argv.includes('-v');
ok(WORD_COUNT >= 5000, 'at least 5000 words, have ' + WORD_COUNT);
const valid = (s, t) => {
  ok(s.acts.length + s.moves.length + (s.mods || []).length > 0, 'does something: ' + t);
  ok((s.cd >= 0.9 && s.cd <= 14 || s.acts.some((a) => a.k === 'feat' && ULTS.has(a.form)) && s.cd <= 27 || s.mods && !s.acts.length && !s.moves.length), 'sane cooldown: ' + t + ' ' + s.cd);
  for (const a of s.acts) { ok(ELEMENTS[a.el], 'known element: ' + t + ' ' + a.el); ok(Number.isFinite(a.dmg ?? 0) && a.n >= 1 && a.n <= 25, 'sane numbers: ' + t); }
  ok(!/undefined|NaN|null/.test(describe(s) + s.name), 'clean description: ' + t + ' → ' + describe(s));
};
for (const w of LEX.keys()) valid(forge(w.replace(/_/g, ' ')), w);
let lost = 0; for (const [k, e] of LEX) { const t = tokenize(k.replace(/_/g, ' ')); if (!t.some((x) => x.w === k || x.c === e.c || x.key)) { lost++; if (show) console.log('lost', k, JSON.stringify(t)); } }
ok(lost <= 12, 'words recognised when typed; lost ' + lost);
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 4000; i++) { const p = randomPrompt(rnd); valid(forge(p), p); }
const keys = [...LEX.keys()]; for (let i = 0; i < 6000; i++) { const p = Array.from({ length: 2 + Math.floor(rnd() * 6) }, () => keys[Math.floor(rnd() * keys.length)].replace(/_/g, ' ')).join(' '); valid(forge(p), p); }
const t = (text, f, why) => { const a = forge(text); const good = f(a, (k) => a.acts.find((x) => x.k === k)); ok(good, `"${text}" ${why}\n       got ${JSON.stringify(a)}`); if (show) console.log(`${good ? 'ok ' : 'BAD'} ${text}\n     ${a.name} [cd ${a.cd}] ${describe(a)}`); };
const mv = (a, m) => a.moves.some((x) => x.m === m);
t('dashing with a fire trail', (a, k) => mv(a, 'dash') && k('trail')?.el === 'fire', 'dash + fire trail');
t('driving an ice car always and freeze pepole touching it', (a, k) => k('ride')?.arch === 'car' && k('ride').el === 'ice' && a.trigger === 'passive' && k('ride').st === 'freeze', 'passive ice car');
t('doing a leap and creating fire ball projectiles while you fly', (a, k) => mv(a, 'leap') && k('proj')?.el === 'fire' && k('proj').when === 'during', 'leap + fireballs in flight');
t('taking a fire sword that gains charge while you hold its attack button and does a super hit when you release', (a, k) => a.trigger === 'charge' && k('melee')?.arch === 'sword' && k('melee').el === 'fire', 'charged fire sword');
t('grapling hook that pulls me with a boost', (a, k) => k('grapple')?.pow > 1.2, 'boosted grapple');
t('20 lightning spawn spell', (a, k) => k('strike')?.n === 20 && k('strike').el === 'lightning', '20 lightning strikes');
t('sword strike swipe dash', (a, k) => mv(a, 'dash') && k('melee')?.arch === 'sword' && k('melee').style === 'slash', 'sword swipe dash');
t('throw a giant exploding piano', (a, k) => k('proj')?.arch === 'piano' && k('proj').boom && k('proj').s > 2, 'giant piano');
t('when i get hit explode with frost', (a, k) => a.trigger === 'hurt' && k('nova')?.el === 'ice', 'reactive nova');
t('press f to shoot 3 homing missiles', (a, k) => a.key === 'KeyF' && k('proj')?.n === 3 && k('proj').homing, 'custom key');
t('ride a dragon that breathes fire', (a, k) => k('ride')?.arch === 'dragon' && k('spray'), 'dragon mount');
t('turn into a polar bear', (a, k) => k('ride')?.morph && k('ride').arch === 'quad', 'morph');
t('summon 3 ice wolves', (a, k) => k('summon')?.n === 3 && k('summon').el === 'ice', 'wolves');
t('orbit 6 flaming swords around me', (a, k) => k('orbit')?.n === 6 && k('orbit').el === 'fire' && k('orbit').arch === 'sword', 'orbiting swords');
t('giant hammer smash shockwave', (a, k) => k('melee')?.arch === 'hammer' && k('melee').s > 2 && k('nova'), 'hammer + nova');
t('ground slam with ice spikes wave', (a, k) => mv(a, 'slam') && k('spikes'), 'slam wave');
t('laser eyes beam', (a, k) => k('beam'), 'beam');
t('whip that pulls and shocks', (a, k) => k('melee')?.arch === 'whip', 'whip');
t('every 2 seconds drop a bomb', (a, k) => a.trigger === 'passive' && a.every === 2 && (k('strike') || k('proj')), 'timer');
t('firesword', (a, k) => k('melee')?.el === 'fire', 'compound word');
t('lightening katanna dahs', (a, k) => k('melee')?.arch === 'katana' && k('melee').el === 'lightning' && mv(a, 'dash'), 'typos');
t('machine gun snowballs', (a, k) => k('proj')?.n > 4, 'snowball gun');
t('purple laser', (a, k) => k('beam')?.color === 0xa24bff, 'colour');
t('teleport then explode with shadow', (a, k) => mv(a, 'blink') && k('nova')?.when === 'end' && k('nova').el === 'shadow', 'teleport, then nova');
t('fire sword that throws ice bombs', (a, k) => k('melee')?.el === 'fire' && k('proj')?.el === 'ice', 'two elements at once');
t('poison trail always', (a, k) => k('trail')?.el === 'poison' && a.trigger === 'passive', 'passive trail');
t('', (a) => a.acts.length === 1, 'empty text still gives something');
for (const e of EXAMPLES) if (show) { const a = forge(e); console.log(`    ${e}\n     ${a.name} [cd ${a.cd}] ${describe(a)}`); }
console.log(`forge: ${WORD_COUNT} words, ${fail ? fail + ' FAILED' : 'all checks passed'}`); process.exit(fail ? 1 : 0);
