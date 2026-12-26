// All IU Arena checks, one after another. ARENA=dir tests another folder, for example a clean copy of the commit. FAST=1 compares three modes only.
import { spawnSync } from 'node:child_process';
let bad = 0; for (const [n, f, env] of [['files and links', 'files'], ['launch and a whole match', 'launch'], ['mouse capture', 'mouse'], ['progress (local imitation of IU)', 'progress'], ['rooms (local imitation of IU)', 'rooms'], ['same as the original', 'parity', process.env.FAST ? { MODES: 'fight ffa race' } : {}]]) { console.log(`\n══ ${n}`); const r = spawnSync(process.execPath, [`tests/arena/${f}.mjs`], { stdio: 'inherit', env: { ...process.env, ...env } }); if (r.status) bad++; }
console.log(bad ? `\n${bad} of 6 groups FAILED` : '\nall 6 groups passed'); process.exit(bad ? 1 : 0);
