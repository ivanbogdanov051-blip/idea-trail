// Builds the game twice from the same source:
//   index.html         everything in one file, for the website and for opening with a double-click
//   arena/index.html   the IU Arena package: index.html + style.css + game.js + fonts, using IU rooms and IU storage
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Browsers that can run this game all read woff2, so the older woff copies are left out.
const fonts = { name: 'woff2-only', setup(b) { b.onLoad({ filter: /@fontsource.*\.css$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8').replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ''), loader: 'css' })); } };

// Inside IU Arena these things differ: saving, the network link, and a few lines of the two libraries that the game never needs (see below).
const SWAP = { 'src/platform.js': 'src/platform-iu.js', 'src/net/net.js': 'src/net/net-iu.js' };
const cut = (t, from, to) => { const n = t.split(from).length - 1; if (n !== 1) throw new Error(`The physics library changed: expected this once, found ${n}: ${from.slice(0, 60)}`); return t.replace(from, () => to); };
const arena = { name: 'iu-arena', setup(b) {
  b.onResolve({ filter: /(platform|net)\.js$/ }, (a) => { const p = resolve(a.resolveDir, a.path); for (const [k, v] of Object.entries(SWAP)) if (p === resolve(k)) return { path: resolve(v) }; });
  b.onLoad({ filter: /rapier3d-compat[\\/]dist[\\/]rapier\.mjs$/ }, (a) => {
    // the engine is built in as bytes; loading it from an address, and everything that serves only that, is taken out
    let t = readFileSync(a.path, 'utf8'); t = cut(t, '("string"==typeof A||"function"==typeof Request&&A instanceof Request||"function"==typeof URL&&A instanceof URL)&&(A=fetch(A));', '');
    t = cut(t, ',void 0===A&&(A=new URL("rapier_wasm3d_bg.wasm","<deleted>"));', ';');
    const s = t.indexOf('if("function"==typeof Response&&A instanceof Response){if(!A.ok)throw new Error(`failed to fetch Wasm'), mark = 'return await WebAssembly.instantiate(g,I)}', e = t.indexOf(mark, s);
    if (s < 0 || e < 0 || e - s > 1500) throw new Error('The physics library changed: its loader looks different'); return { contents: t.slice(0, s) + t.slice(e + mark.length), loader: 'js' };
  });
  // Two lines of the 3D library that do nothing for the game, but read like a move to another page and like a web address:
  // a shader with a single output always writes to place 0, and in an HTML page createElement makes the very same element.
  b.onLoad({ filter: /three[\\/]build[\\/]three\.module\.js$/ }, (a) => ({ contents: cut(readFileSync(a.path, 'utf8'), "'layout(location = 0) out highp vec4 pc_fragColor;'", "'out highp vec4 pc_fragColor;'"), loader: 'js' }));
  b.onLoad({ filter: /three[\\/]build[\\/]three\.core\.js$/ }, (a) => ({ contents: cut(readFileSync(a.path, 'utf8'), "document.createElementNS( 'http://www.w3.org/1999/xhtml', name )", 'document.createElement( name )'), loader: 'js' }));
} };

const script = async (entry, dev, plugins = []) => (await build({ entryPoints: [entry], bundle: true, minify: !dev, format: 'iife', write: false, target: 'es2022', legalComments: 'none', logLevel: 'warning', plugins })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

export async function bundle(entry, out, { css = 'src/ui/style.css', html = 'src/ui/shell.html', dev } = {}) {
  const js = await script(entry, dev); let c = ''; try { const q = await build({ entryPoints: [css], bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' }, logLevel: 'warning', plugins: [fonts] }); c = q.outputFiles[0].text; } catch (e) { if (!dev) throw e; }
  let h = dev === 'bare' ? '<!doctype html><meta charset=utf8><style>/*CSS*/</style><body style="margin:0;background:#000;overflow:hidden"><canvas id=c style="width:100vw;height:100vh;display:block"></canvas><div id=layer style="position:fixed;inset:0"></div><script>/*JS*/</script>' : readFileSync(html, 'utf8');
  h = h.replace('/*CSS*/', () => c).replace('/*JS*/', () => js); writeFileSync(out, h); return h.length;
}

export async function bundleArena(dir = 'arena') {
  mkdirSync(dir + '/fonts', { recursive: true }); const js = await script('src/main.js', false, [arena]);
  const q = await build({ entryPoints: ['src/ui/style.css'], bundle: true, minify: true, write: false, outdir: dir, loader: { '.woff2': 'file' }, assetNames: 'fonts/[name]', logLevel: 'warning', plugins: [fonts] });
  let n = 0; for (const f of q.outputFiles) { writeFileSync(f.path, f.contents); n += f.contents.length; }
  const h = readFileSync('src/ui/shell.html', 'utf8').replace('<style>/*CSS*/</style>', '<link rel="stylesheet" href="style.css">').replace('<script>/*JS*/</script>', '<script src="game.js"></script>');
  writeFileSync(dir + '/game.js', js); writeFileSync(dir + '/index.html', h); return n + js.length + h.length;
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/build.mjs')) {
  const mb = (n) => (n / 1048576).toFixed(2) + ' MB'; console.log(`index.html ${mb(await bundle('src/main.js', 'index.html'))}`); console.log(`arena/index.html ${mb(await bundleArena())} with its files`);
}
