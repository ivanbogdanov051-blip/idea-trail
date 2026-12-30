// The game inside IU Arena: progress goes to IU storage, names are the players' IU nicknames, and IU can watch and test the game.
// Without IU (a preview of these files) a name is picked from a ready-made list.
import { setLang, lang } from './i18n/index.js';
import { filming } from './chance.js';
import { startDemo } from './demo.js';
const KEY = 'progress.v1', iu = () => globalThis.IUArena, memory = new Map();
const read = () => { try { const t = iu() ? iu().storage.getItem(KEY) : memory.get(KEY), o = JSON.parse(t || 'null'); return o && o.v === 1 && typeof o === 'object' ? o : null; } catch { return null; } };
const phone = () => matchMedia('(pointer:coarse)').matches;
let known = {}, saved = 0; const waiting = [];

/** Graphics are remembered for phones and computers apart, so one never spoils the other. */
export const load = () => { const o = read(); if (!o) return null; const { v, n, tierPhone, tierPc, ...p } = o; p.tier = (phone() ? tierPhone : tierPc) ?? -1; known = { ...p }; return p; };
/** Only what changed in this tab is written on top of what is stored now, so an old tab cannot undo newer choices. */
export const save = (o) => {
  const now = read() || {}, out = { ...now }; for (const k in o) if (JSON.stringify(o[k]) !== JSON.stringify(known[k])) { if (k === 'tier') out[phone() ? 'tierPhone' : 'tierPc'] = o[k]; else out[k] = o[k]; }
  known = { ...o }; if (iu()) delete out.name; /* the nickname belongs to the IU profile, not to the progress */ out.v = 1; out.n = (now.n | 0) + 1; const t = JSON.stringify(out); if (iu()) { try { iu().storage.setItem(KEY, t); } catch {} } else memory.set(KEY, t);
};

/** The chosen language, kept apart from the progress. Empty means automatic: the language of IU Arena. */
export const loadLang = () => { try { return (iu() ? iu().storage.getItem('language.v1') : memory.get('language.v1')) || ''; } catch { return ''; } };
export const saveLang = (c) => { const s = iu() ? iu().storage : { setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) }; try { c === 'auto' ? s.removeItem('language.v1') : s.setItem('language.v1', c); } catch {} };

/** Inside Arena the game never looks at the address of the page, so there are no settings to begin with. */
export const options = () => new URLSearchParams();

// ───── running while hidden: a plain timer, helped along by every message that comes in from the other players ─────
let beat = null; export const background = (f) => { beat = f; setInterval(f, 33); };
export const pulse = () => { if (document.hidden && beat) beat(); };

// ───── names: strangers see them, so they are never typed here. Inside Arena they are the nicknames IU gives for the people in the room ─────
const FIRST = ['Frosty', 'Snowy', 'Brave', 'Swift', 'Lucky', 'Happy', 'Jolly', 'Sunny', 'Misty', 'Merry', 'Clever', 'Bright'], LAST = ['Fox', 'Owl', 'Bear', 'Wolf', 'Lynx', 'Hare', 'Seal', 'Elk', 'Cat'];
const NAMES = new Set(FIRST.flatMap((a) => LAST.map((b) => `${a} ${b}`))), BOTS = new Set(['Player', 'Kesha', 'Lumi', 'Otso', 'Pavo', 'Sanna', 'Tuuli', 'Rauno', 'Vieno', 'Ilta', 'Halla', 'Dummy']);
const nick = (n) => String(n ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 20), nicks = new Set(); // only what IU itself said about the people met here
/** The nickname of the person playing, always as IU has it now. Null outside Arena. */
export const ownName = () => (iu() ? nick(iu().playerName) || 'Player' : null);
/** Who is in the room, by their place in it. */
export const roomNames = (players) => { const M = new Map(); for (const p of players || []) { const n = nick(p.playerName); if (n) { M.set(p.id, n); nicks.add(n); } } return M; };
export const nextName = (old) => { const L = [...NAMES]; let n = old; while (n === old) n = L[Math.floor(Math.random() * L.length)]; return n; };
/** A name from another machine: a nickname from this room or one of ours, maybe with a number, or simply Player. */
export const safeName = (s) => { const t = String(s ?? '').slice(0, 20), b = t.replace(/ \d{1,2}$/, ''); return nicks.has(t) || / \d{1,2}$/.test(t) && [...nicks].some((n) => n.slice(0, 11) === b) || NAMES.has(b) || BOTS.has(b) || /^Bot \d{1,2}$/.test(t) ? t : 'Player'; };

// ───── the demo IU Arena films for videos. Nobody else ever sees it ─────
export const recording = (audio) => { if (filming) startDemo(audio); return filming; };

// ───── what IU Arena watches ─────
let last = null; export const playing = (on) => { if (on !== last) { last = on; document.documentElement.dataset.iuPlaying = on ? 'true' : 'false'; } };
export function hooks(app) {
  playing(false); if (iu()) iu().on('saved', () => { saved++; for (const f of waiting.splice(0)) f(true); });
  const screen = () => { const g = app.game, q = (s) => document.querySelector(s); if (!app.ui) return 'loading'; if (app.ui.pz) return 'paused'; if (app.ui.cf) return 'new ability'; if (g && g.phase !== 'lobby' && g.phase !== 'gone') return g.phase; if (q('.dress')) return 'look'; if (q('.menu')) return 'menu'; return q('#ui h2') ? 'dialog' : 'loading'; };
  const until = (f, ms) => new Promise((res, rej) => { const t0 = performance.now(), k = setInterval(() => { if (f()) { clearInterval(k); res(true); } else if (performance.now() - t0 > ms) { clearInterval(k); rej(Error('timeout')); } }, 60); });
  globalThis.IUArenaTest = {
    state: () => screen(),
    /** The lasting choices of a player: colours, outfit, starting ability and what they set in the settings. */
    progress: () => { const o = app.o; return [o.look, o.sty, o.starter, o.vol, o.mus, o.sens, +!!o.shake, +!!o.inv, +!!o.fp].join('|').slice(0, 300); },
    save: () => { const ok = iu() ? new Promise((r) => { waiting.push(r); setTimeout(() => r(false), 5000); }) : true; app.keepAll(); return ok; },
    /** The real free for all: the first one in opens the world, the rest walk into it. */
    join: async () => { if (!(app.game && app.game.wild && app.game.net)) { if (app.game || app.net) app.leave(); app.online('ffa'); } await until(() => app.game && app.game.wild && app.game.net && app.game.phase === 'live', 45000); return true; },
    /** Shows the menu, or once a game has begun the pause, in one of the four languages. What is saved stays as it was. */
    setLanguage: async (c) => { if (app.game && app.game.phase !== 'lobby') { if (!app.ui.pz) app.ui.pause(); } else if (!document.querySelector('.menu')) app.leave(); setLang(c); for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r)); return lang(); },
    /** Picks another starting ability, which every other player in the world gets to see. */
    send: () => { const g = app.game; if (!g || !g.net || !g.wild) return false; g.startWith(g.seats[g.my].starter === 'leap' ? 'dash' : 'leap'); return true; },
    received: () => (app.game && app.game.got) || 0,
  };
}
