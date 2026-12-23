// Bundles everything into one self-contained index.html (opens by double-click or from any static host).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
export async function bundle(entry, out, { css = 'src/ui/style.css', html = 'src/ui/shell.html', dev } = {}) {
  const r = await build({ entryPoints: [entry], bundle: true, minify: !dev, format: 'iife', write: false, target: 'es2022', legalComments: 'none', logLevel: 'warning' });
  let c = ''; try { const q = await build({ entryPoints: [css], bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl', '.woff': 'empty' }, logLevel: 'warning' }); c = q.outputFiles[0].text; } catch (e) { if (!dev) throw e; }
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'); let h = dev === 'bare' ? '<!doctype html><meta charset=utf8><style>/*CSS*/</style><body style="margin:0;background:#000;overflow:hidden"><canvas id=c style="width:100vw;height:100vh;display:block"></canvas><div id=layer style="position:fixed;inset:0"></div><script>/*JS*/</script>' : readFileSync(html, 'utf8');
  h = h.replace('/*CSS*/', () => c).replace('/*JS*/', () => js); writeFileSync(out, h); return h.length;
}
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/build.mjs')) { const n = await bundle('src/main.js', 'index.html'); console.log(`index.html ${(n / 1048576).toFixed(2)} MB`); }
