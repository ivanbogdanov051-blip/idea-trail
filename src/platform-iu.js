// The game inside IU Arena: progress goes to IU storage, names come from a ready-made list, and IU can watch and test the game.
const KEY = 'progress.v1', iu = () => globalThis.IUArena, memory = new Map();
const read = () => { try { const t = iu() ? iu().storage.getItem(KEY) : memory.get(KEY), o = JSON.parse(t || 'null'); return o && o.v === 1 && typeof o === 'object' ? o : null; } catch { return null; } };
const phone = () => matchMedia('(pointer:coarse)').matches;
let known = {}, saved = 0; const waiting = [];

/** Graphics are remembered for phones and computers apart, so one never spoils the other. */
export const load = () => { const o = read(); if (!o) return null; const { v, n, tierPhone, tierPc, ...p } = o; p.tier = (phone() ? tierPhone : tierPc) ?? -1; known = { ...p }; return p; };
/** Only what changed in this tab is written on top of what is stored now, so an old tab cannot undo newer choices. */
export const save = (o) => {
  const now = read() || {}, out = { ...now }; for (const k in o) if (JSON.stringify(o[k]) !== JSON.stringify(known[k])) { if (k === 'tier') out[phone() ? 'tierPhone' : 'tierPc'] = o[k]; else out[k] = o[k]; }
  known = { ...o }; out.v = 1; out.n = (now.n | 0) + 1; const t = JSON.stringify(out); if (iu()) { try { iu().storage.setItem(KEY, t); } catch {} } else memory.set(KEY, t);
};

// ───── running while hidden: a plain timer, helped along by every message that comes in from the other players ─────
let beat = null; export const background = (f) => { beat = f; setInterval(f, 33); };
export const pulse = () => { if (document.hidden && beat) beat(); };

// ───── names: strangers see them, so they are picked and never typed ─────
const FIRST = ['Frosty', 'Snowy', 'Brave', 'Swift', 'Lucky', 'Happy', 'Jolly', 'Sunny', 'Misty', 'Merry', 'Clever', 'Bright'], LAST = ['Fox', 'Owl', 'Bear', 'Wolf', 'Lynx', 'Hare', 'Seal', 'Elk', 'Cat'];
const NAMES = new Set(FIRST.flatMap((a) => LAST.map((b) => `${a} ${b}`))), BOTS = new Set(['Player', 'Kesha', 'Lumi', 'Otso', 'Pavo', 'Sanna', 'Tuuli', 'Rauno', 'Vieno', 'Ilta', 'Halla', 'Dummy']);
export const nextName = (old) => { const L = [...NAMES]; let n = old; while (n === old) n = L[Math.floor(Math.random() * L.length)]; return n; };
/** A name from another machine: one of ours, maybe with a number, or simply Player. */
export const safeName = (s) => { const t = String(s ?? '').slice(0, 20), b = t.replace(/ \d{1,2}$/, ''); return NAMES.has(b) || BOTS.has(b) || /^Bot \d{1,2}$/.test(t) ? t : 'Player'; };

// ───── what IU Arena watches ─────
let last = null; export const playing = (on) => { if (on !== last) { last = on; document.documentElement.dataset.iuPlaying = on ? 'true' : 'false'; } };
export function hooks(app) {
  playing(false); if (iu()) iu().on('saved', () => { saved++; for (const f of waiting.splice(0)) f(true); });
  const screen = () => { const g = app.game, q = (s) => document.querySelector(s); if (!app.ui) return 'loading'; if (app.ui.pz) return 'paused'; if (app.ui.cf) return 'new ability'; if (g && g.phase !== 'lobby' && g.phase !== 'gone') return g.phase; if (q('.dress')) return 'look'; if (q('.menu')) return 'menu'; const t = q('#ui h2'); return t ? t.textContent : 'loading'; };
  const until = (f, ms) => new Promise((res, rej) => { const t0 = performance.now(), k = setInterval(() => { if (f()) { clearInterval(k); res(true); } else if (performance.now() - t0 > ms) { clearInterval(k); rej(Error('timeout')); } }, 60); });
  globalThis.IUArenaTest = {
    state: () => screen(),
    /** The lasting choices of a player: name, colours, outfit, starting ability and what they set in the settings. */
    progress: () => { const o = app.o; return [o.name, o.look, o.sty, o.starter, o.vol, o.mus, o.sens, +!!o.shake, +!!o.inv, +!!o.fp].join('|').slice(0, 300); },
    save: () => { const ok = iu() ? new Promise((r) => { waiting.push(r); setTimeout(() => r(false), 5000); }) : true; app.keepAll(); return ok; },
    /** The real free for all: the first one in opens the world, the rest walk into it. */
    join: async () => { if (!(app.game && app.game.wild && app.game.net)) { if (app.game || app.net) app.leave(); app.online('ffa'); } await until(() => app.game && app.game.wild && app.game.net && app.game.phase === 'live', 45000); return true; },
    /** Picks another starting ability, which every other player in the world gets to see. */
    send: () => { const g = app.game; if (!g || !g.net || !g.wild) return false; g.startWith(g.seats[g.my].starter === 'leap' ? 'dash' : 'leap'); return true; },
    received: () => (app.game && app.game.got) || 0,
  };
}
