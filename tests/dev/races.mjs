// Screenshots of modes with the camera behind the first bot: node races.mjs outDir seed seconds mode mode ...
import { open } from './shot.mjs';
const [out, seed, sec, ...M] = process.argv.slice(2); process.env.OUT = out; const { b, p } = await open({ w: 800, h: 450 });
for (const m of M) { const r = await p.evaluate(([m, seed, sec]) => { T.mode(m, seed, 4, 1); const me = T.w.players[0]; for (let i = 0; i < sec * 5 && !T.w.over; i++) { T.step(12); const v = Math.hypot(me.vel.x, me.vel.z); if (v > 2) { const want = Math.atan2(me.vel.x, me.vel.z) - T.st.look.yaw; T.st.look.yaw += Math.atan2(Math.sin(want), Math.cos(want)) * 0.35; } T.st.look.pitch = -0.28; } for (let i = 0; i < 6; i++) T.draw(); return { t: T.w.t.toFixed(0), cp: me.cp, calls: T.st.r.info.render.calls, errs: T.errs.splice(0) }; }, [m, +seed, +sec]); await p.screenshot({ path: `${out}/${m}-${sec}.png` }); console.log(m, JSON.stringify(r)); }
await b.close();
