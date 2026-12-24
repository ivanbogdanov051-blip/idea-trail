// Close looks at what single modes draw: the avalanche, the beacon and the wind columns. node special.mjs outDir
import { open } from './shot.mjs';
const [out] = process.argv.slice(2); process.env.OUT = out; const { b, p } = await open({ w: 800, h: 450 });
const L = [['avalanche', 600, `(c)=>{const a=T.st.mv.av.c;c.position.set(a.x+4,a.y+7,a.z+17);c.lookAt(a.x,a.y,a.z)}`], ['avalanche', 1100, `(c)=>{const a=T.st.mv.av.c;c.position.set(a.x-12,a.y+6,a.z+10);c.lookAt(a.x,a.y,a.z)}`], ['beacon', 240, `(c)=>{const a=T.w.mode.s.b||[0,0,0];c.position.set(a[0]+7,a[1]+4,a[2]+9);c.lookAt(a[0],a[1]+2,a[2])}`], ['wings', 200, `(c)=>{const a=T.w.map.lifts[0];c.position.set(a.x+14,a.y+12,a.z-16);c.lookAt(a.x,a.y+6,a.z)}`]];
for (const [i, [m, n, cam]] of L.entries()) { const r = await p.evaluate(([m, n, cam]) => { T.mode(m, 7717, 4, 1); T.step(n); T.st.free = eval(cam); for (let i = 0; i < 4; i++) T.step(6); T.draw(); T.st.free = null; return T.errs.splice(0); }, [m, n, cam]); await p.screenshot({ path: `${out}/s${i}.png` }); console.log(m, r.join()); }
await b.close();
