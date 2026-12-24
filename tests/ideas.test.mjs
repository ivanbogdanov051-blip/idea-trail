// Checks the idea library: more than 2,000 lines, every word understood, and no two ideas that play the same.
import { forge, tokenize, describe, EXAMPLES } from '../src/forge/forge.js'; import { IDEAS, ALL_IDEAS } from '../src/forge/ideas.js';
let fail = 0; const bad = (m) => { fail++; console.log('  FAIL', m); }, v = process.argv.includes('-v');
if (ALL_IDEAS.length < 2230) bad('only ' + ALL_IDEAS.length + ' ideas');
const strip = (s) => JSON.stringify([s.trigger, s.every, s.moves, s.acts.map(({ dmg, word, ...a }) => a), s.mods]), seen = new Map(EXAMPLES.map((e) => [strip(forge(e)), 'example: ' + e]));
for (const { name, list } of IDEAS) { if (list.length !== 50) console.log(`  ${name}: ${list.length}`); if (v) console.log('# ' + name); for (const t of list) {
  const s = forge(t), k = strip(s), u = tokenize(t).filter((x) => x.c === 'unk').map((x) => x.typed);
  if (t.length > 150) bad('too long: ' + t); if (u.length) bad(`unknown word ${u} in: ${t}`); if (seen.has(k)) bad(`same as "${seen.get(k)}": ${t}`); seen.set(k, t);
  if (v) console.log(`${t} => ${describe(s)}`);
} }
console.log(`ideas: ${ALL_IDEAS.length} ideas, ${fail ? fail + ' FAILED' : 'all different and understood'}`); process.exit(fail ? 1 : 0);
