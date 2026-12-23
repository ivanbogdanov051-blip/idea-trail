// Player colours are plain 0xRRGGBB numbers, so anyone can be any colour.
export const PALETTE = [0xe5383b, 0xff8c1a, 0xffd23f, 0x3fbf5f, 0x22b8cf, 0x2f6fed, 0x8b4fe0, 0xff5fa2, 0xf4f4f0, 0x2b2f38];
const ch = (c) => [c >> 16 & 255, c >> 8 & 255, c & 255], gap = (a, b) => { const x = ch(a), y = ch(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** Any input to a safe colour. Numbers 0 to 5 are outfits saved by the first version. */
export const color = (v, d = 0x2f6fed) => { const n = Math.floor(Number(v)); return !Number.isFinite(n) || n < 0 || n > 0xffffff ? d : n < 6 ? [0xe5383b, 0x2f6fed, 0xffd23f, 0x3fbf5f, 0x8b4fe0, 0xf4f4f0][n] : n; };
/** A palette colour that stands out from the ones already taken. */
export const fresh = (used, r = Math.random) => { const L = PALETTE.map((c) => [c, Math.min(999, ...used.map((u) => gap(c, u)))]).filter((x) => x[1] > 90); return L.length ? L[Math.floor(r() * L.length)][0] : PALETTE[Math.floor(r() * PALETTE.length)]; };
export const clash = (c, used) => used.some((u) => gap(c, u) < 60);
export const css = (n) => '#' + n.toString(16).padStart(6, '0');
