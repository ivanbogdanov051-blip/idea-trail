// The ability everyone picks before forging anything. There are five, and you keep yours all match unless you change it.
import { forge } from './forge.js';
export const STARTERS = [
  { id: 'bridge', name: 'Bridge', say: 'Builds a wooden bridge ahead of you.', text: 'wooden bridge', cd: 2.6 },
  { id: 'dash', name: 'Dash', say: 'Dashes the way you are moving.', text: 'dash', cd: 1.5 },
  { id: 'leap', name: 'Leap', say: 'Leaps high and far.', text: 'leap', cd: 1.9 },
  { id: 'charge', name: 'Charge hit', say: 'Hold to charge a very strong hit, let go to land it.', text: 'charged heavy punch', cd: 1.3, tune: (s) => { const a = s.acts[0]; Object.assign(a, { style: 'punch', s: 1.35, dmg: 17, st: 'knock', word: 'punch', hv: 1 }); delete a.arch; s.moves = []; s.acts = [a]; } },
  { id: 'blink', name: 'Blink', say: 'Teleports behind the nearest enemy.', text: 'blink behind enemies', cd: 3.4 },
];
const BY = new Map(STARTERS.map((s) => [s.id, s]));
export const isStarter = (id) => BY.has(id);
export function starter(id) { const S = BY.get(id) || BY.get('dash'), s = forge(S.text); if (S.tune) S.tune(s); s.name = S.name; s.cd = S.cd; s.starter = S.id; s.say = S.say; return s; }
