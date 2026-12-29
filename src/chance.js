// Loaded before everything else. A normal game leaves chance alone. While IU Arena films the demo every scene has to come out the same each time, so the dice are loaded.
let s = 1; const roll = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const filming = globalThis.IUArenaRecording === true; if (filming) Math.random = roll;
export const seed = (n) => { s = n | 0; };
