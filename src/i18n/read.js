// Turns a sentence in Russian, Spanish or Arabic into the English words the forge reads. Words it does not know are left out and reported.
import { WORDS } from './words.js';
const COL = { ru: 1, es: 2, ar: 3 }, LEFT = { ru: 3, es: 3, ar: 2 };
export const plain = { ru: (w) => w.toLowerCase().replace(/ё/g, 'е'), es: (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ar: (w) => w.normalize('NFC').replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي') };
const END = { ru: /(?:ться|ются|ется|ится|ого|его|ому|ему|ыми|ими|ами|ями|ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|юю|ых|их|ым|им|ом|ем|ам|ям|ах|ях|ов|ев|ей|ть|ю|у|ешь|ет|ит|[аеиоуыэюяьй])$/, es: /(?:es|os|as|[oaes])$/, ar: /(?:ات|ون|ين|ان|يه|[اهي])$/ };
const FRONT = new Set((() => { const E = WORDS.map((r) => r[0]); return E.slice(E.indexOf('fire'), E.indexOf('exploding') + 1); })()); // elements, materials, colours, sizes: English puts them before the thing, Spanish and Arabic after it
const AFTER = new Set((() => { const E = WORDS.map((r) => r[0]), S = (a, b) => E.slice(E.indexOf(a), E.indexOf(b) + 1); return [...S('from the sky', 'behind enemies'), ...S('always', 'that'), ...S('in a fan', 'spiral')]; })()); // these say when and where: an element after them belongs to what follows
const cut = (w, L) => { if (w.length < 4) return w; if (L === 'ru' && w.length > 6) w = w.replace(/(?:ся|сь)$/, ''); const s = w.replace(END[L], ''); return s.length < 3 ? w : s; };
/** Arabic glues "the", "and", "with" to the front of a word. */
const heads = (w, L) => (L !== 'ar' ? [w] : [w, ...['وال', 'بال', 'فال', 'كال', 'لل', 'ال', 'و', 'ب', 'ل', 'ف', 'ك'].filter((p) => w.startsWith(p) && w.length - p.length > 1).map((p) => w.slice(p.length))]);
const SKIP = { ru: 'и в во на с со из к по от до за для я мой моя мое мои мою свой свою это как а но или когда чтобы то он она оно они его ее их его себя себе еще очень хочу могу можно вверх наверх надо нужно', es: 'y e o de del la el los las un una unos unas con en a al por para mi mis su sus yo se lo le muy mas como cuando pero su es quiero puedo hacia arriba quisiera', ar: 'و في من الى على مع عن انا هو هي ثم او ان كي لكي بها به عند هذا هذه جدا اريد استطيع يمكنني اعلي' };
const B = {}; const book = (L) => (B[L] ||= (() => { const M = new Map(); let most = 1; for (const r of WORDS) for (const f of r[COL[L]]) { const p = plain[L](f).split(/[\s-]+/), k = p.map((w) => cut(w, L)); most = Math.max(most, p.length); const e = { en: r[0], k, full: p.join(' '), n: p.length }; const a = k[0].slice(0, 2); (M.get(a) || M.set(a, []).get(a)).push(e); } return { M, most, skip: new Set(plain[L](SKIP[L]).split(' ')) }; })());
const fits = (w0, s, L) => { const w = L === 'ru' && w0.length > 6 ? w0.replace(/(?:ся|сь)$/, '') : w0; return w.startsWith(s) && w.length - s.length <= (s.length < 3 ? 1 : LEFT[L]); };
export const scriptOf = (t, lang) => (/[\u0400-\u04ff]/.test(t) ? 'ru' : /[\u0600-\u06ff]/.test(t) ? 'ar' : lang === 'es' || /[ñáéíóúü¿¡]/i.test(t) ? 'es' : 'en');
/** known(word) says whether the forge knows an English word, so English inside a Spanish sentence keeps working. Returns { en, parts: [{ w, en }] }; en is '' for a word nobody knows. */
export function read(text, lang, known = () => false) {
  const L = scriptOf(text, lang); if (L === 'en') return { en: text, lang: L, parts: null };
  const { M, skip } = book(L), T = text.match(/[\p{L}\p{M}\p{N}]+|[,.;]/gu) || [], W = T.map((w) => plain[L](w)), parts = [], out = [];
  for (let i = 0; i < W.length;) {
    const w = W[i]; if (/^[,.;]$/.test(w)) { out.push(','); i++; continue; } const num = w.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); if (/^\d+$/.test(num)) { out.push(num); parts.push({ w: T[i], en: num }); i++; continue; }
    let best = null; for (const h of heads(w, L)) for (const e of M.get(h.slice(0, 2)) || M.get(h) || []) {
      if (i + e.n > W.length || !fits(h, e.k[0], L) || !e.k.every((s, j) => !j || heads(W[i + j], L).some((q) => fits(q, s, L)))) continue;
      const said = [h, ...W.slice(i + 1, i + e.n)].join(' '), score = e.n * 1000 + (said === e.full ? 500 : 0) + e.k.join('').length * 10 - Math.abs(said.length - e.full.length) + (h === w ? 5 : 0); if (!best || score > best.score) best = { ...e, score };
    }
    if (skip.has(w) && !(best && best.n > 1)) { if (/^(?:и|y|e|و)$/.test(w)) out.push('and'); i++; continue; }
    if (best) { const last = out.at(-1); if (L !== 'ru' && FRONT.has(best.en) && last && !/^(?:and|,|\d+)$/.test(last) && !FRONT.has(last) && !AFTER.has(last)) out.splice(-1, 0, best.en); else if (last !== best.en || /^\w+$/.test(last)) out.push(best.en); parts.push({ w: T.slice(i, i + best.n).join(' '), en: best.en }); i += best.n; continue; }
    if (/^[a-z]+$/.test(w) && known(w)) { out.push(w); parts.push({ w: T[i], en: w }); } else parts.push({ w: T[i], en: '' }); i++;
  }
  return { en: out.join(' ').replace(/ ,/g, ',').replace(/^[, ]+|[, ]+$/g, ''), lang: L, parts };
}
