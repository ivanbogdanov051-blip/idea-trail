// Reads the files of the IU Arena package and checks them against the technical rules of the guide. Needs no browser.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DIR, inline, ok, done } from './stand.mjs';

const all = (d, p = '') => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? all(join(d, n), p + n + '/') : [p + n]));
const files = all(DIR), size = files.reduce((s, f) => s + statSync(join(DIR, f)).size, 0), page = inline(), html = readFileSync(join(DIR, 'index.html'), 'utf8'), css = readFileSync(join(DIR, 'style.css'), 'utf8'), js = readFileSync(join(DIR, 'game.js'), 'utf8');

ok(files.length <= 96, `${files.length} files, at most 96`);
ok(size <= 16 * 1048576 && page.length <= 16 * 1048576, `${(size / 1048576).toFixed(2)} MB as files, ${(page.length / 1048576).toFixed(2)} MB in one page, at most 16`);
ok(files.every((f) => /^[A-Za-z0-9._/-]+$/.test(f)), 'file names are Latin, without spaces');
ok(Buffer.from(html, 'utf8').equals(readFileSync(join(DIR, 'index.html'))) && /<meta charset="utf-8">/i.test(html), 'the page is UTF-8');
const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).concat([...css.matchAll(/url\(\s*["']?([^"')]+)/g)].map((m) => m[1]));
for (const r of refs) ok(!/^[a-z]+:|^\//i.test(r) && files.includes(r.replace(/^\.\//, '')) && existsSync(join(DIR, r)), `link to ${r} is relative and the file is there with exactly this spelling`);
ok(files.every((f) => f === 'index.html' || refs.some((r) => r.replace(/^\.\//, '') === f)), 'no file is left without a link');
ok(/<script src="game\.js"><\/script>\s*<\/body>/.test(html) && !/type="module"|\basync\b|\bdefer\b/.test(html), 'one plain script at the end of the page');
for (const [n, r] of Object.entries({ postMessage: /postMessage/, WebSocket: /WebSocket/, fetch: /\bfetch\b/, XMLHttpRequest: /XMLHttpRequest/, sendBeacon: /sendBeacon/, EventSource: /\bEventSource\b/, RTCPeerConnection: /RTC[A-Z]\w+/, PeerJS: /peerjs/i, 'background workers': /\bnew (Shared)?Worker\b|serviceWorker/, 'import': /\bimport\s*\(|^import\s/m, 'eval and code generation': /\beval\s*\(|\bnew Function\b|\bFunction\s*\(\s*["'`]/, iframe: /iframe/i, 'browser storage': /localStorage|sessionStorage|indexedDB|document\.cookie/, 'moving to other pages, reloading or reading the address': /(?<![.\w])location\b(?!\s*:)|\b(window|document|self|top|parent|globalThis)\.location\b|\breload\b|window\.open|\bhistory\.(go|back|push|replace)/, 'links': /<a\s|createElement\(["'`]a["'`]\)|\.href\b/, 'addresses of files to load': /\bnew URL\(/, 'forms': /<form/i, 'url() in the script': /url\((?!["']?data:)/, 'mail and messenger links': /mailto:|\btel:|t\.me\/|discord|whatsapp|vk\.com/i })) ok(!r.test(js + html), `no ${n}`);
const web = [...new Set((js + html + css).match(/(?:https?:|wss?:)?\/\/[a-z0-9-]+\.[a-z0-9.-]+[^\s"'`)]*/gi) || [])]; ok(!web.length, `no web addresses ${web.join(', ')}`);
ok(/IUArena/.test(js) && /progress\.v1/.test(js) && /IUArenaTest/.test(js) && /data-iu-start/.test(js), 'IU storage, rooms, start button and test hooks are in the script');
ok(!/key["']?\s*[:=]\s*["'][A-Za-z0-9_-]{24,}["']|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20,}/.test(js), 'nothing that looks like a secret key');
done();
