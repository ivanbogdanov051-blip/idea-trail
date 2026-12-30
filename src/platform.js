// What differs between places the game can run. This is the ordinary website: saves in the browser, any name you type.
// The IU Arena build swaps this file for platform-iu.js and net/net.js for net/net-iu.js. Everything else is the same code.
const KEY = 'midnight-forge';
export const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
export const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
/** The chosen language, kept apart from everything else. Empty means automatic. */
export const loadLang = () => { try { return localStorage.getItem(KEY + '-lang') || ''; } catch { return ''; } };
export const saveLang = (c) => { try { c === 'auto' ? localStorage.removeItem(KEY + '-lang') : localStorage.setItem(KEY + '-lang', c); } catch {} };
/** A hidden tab gets no animation frames, but a host must keep the match running for everyone. */
export const background = (f) => { try { const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); wk.onmessage = f; } catch {} };
/** A function that hands out ready-made names, where typed names are not allowed. */
export const ownName = () => null, nextName = null, safeName = (n) => String(n ?? '').slice(0, 14) || 'Player';
/** Test settings from the address, such as ?mode=fight or ?room=name. */
export const options = () => new URLSearchParams(location.search);
export const playing = () => {}, recording = () => false;
export const hooks = () => {};
