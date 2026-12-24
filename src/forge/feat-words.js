// Big moves with rules of their own (src/sim/feats.js), and perks that change what every hit or every block does.

import { FIELD_FEATS, FIELD_WORDS, FIELD_RX } from './field-words.js';
/** name, what it costs, what it does. style tells the computer players when to use it. */
export const FEATS = {
  peel: { name: 'Banana Peel', dmg: 7, cost: 1.3, each: 0.45, style: 'support', max: 8 },
  orbital: { name: 'Orbital Beam', dmg: 38, cost: 5.6, style: 'ranged', el: 'plasma', max: 4 },
  skycar: { name: 'Sky Crash', dmg: 30, cost: 4.3, each: 0.6, style: 'ranged', arch: 'car', max: 5 },
  ramcar: { name: 'Drive-By', dmg: 27, cost: 4, each: 0.6, style: 'ranged', arch: 'car', max: 5 },
  drive: { name: 'Enemy Ride', dmg: 16, cost: 6.5, style: 'melee', max: 1 },
  hurl: { name: 'Enemy Throw', dmg: 20, cost: 3.6, style: 'melee', max: 1 },
  rip: { name: 'Map Throw', dmg: 27, cost: 2.9, style: 'ranged', max: 1 },
  ripput: { name: 'Map Wall', dmg: 10, cost: 2.7, style: 'support', max: 1 },
  ripany: { name: 'Map Piece', dmg: 27, cost: 3, style: 'ranged', max: 1 },
  ...FIELD_FEATS,
};
const f = (form, words, x = {}) => ['act', { act: 'feat', form, ...x }, words];
export const FEAT_WORDS = [
  f('peel', 'banana_peel banana_skin peel_of_a_banana slippery_peel slippery_banana banana_trap banana_slip_trap'),
  f('orbital', 'orbital_beam orbital_laser orbital_strike orbital_cannon orbital_ray sky_beam sky_laser space_laser space_beam satellite_beam satellite_laser satellite_strike beam_from_orbit sun_beam_strike heaven_beam pillar_of_light_strike', { el: 'plasma' }),
  f('drive', 'enemy_ride'), f('hurl', 'enemy_throw human_throw body_throw judo_throw giant_swing suplex'), f('rip', 'map_throw'), f('ripput', 'map_wall'), f('ripany', 'map_piece'), ...FIELD_WORDS,
];
const FOE = "(?:(?:the|a|an|my|nearest|closest|any|random|another|other|one|of|up|on|onto|over)\\s+)*(?:enem(?:y|ies)|them|people|person|him|her|someone|somebody|everyone|players?|opponents?|rivals?|foes?|target|victim)(?:'?s (?:mind|body|back|shoulders))?", PIECE = '(?:(?:off|out|up|away|a|an|the|big|huge|giant|whole|large|small|some)\\s+)*(?:pieces?|peaces?|peices?|chunks?|slabs?|parts?|blocks?|bits?|lumps?|section)\\s+(?:(?:out|off|up|away)\\s+)?(?:(?:of|from|the|my|this)\\s+)*(?:map|ground|floor|earth|island|world|arena|walls?|terrain|land|level|building|street|road)', THROW = '(?:throw|toss|hurl|fling|yeet|chuck|launch|slam|lob|swing)(?:s|es|ing|er|n)?', TAKE = '(?:break|brek|rip|tear|pull|cut|carve|grab|take|dig|lift|pick|snap|smash|pluck|yank|steal)(?:s|k|p|t)?(?:ing|ping|king|ting|es)?';
const ELW = '(?:fire|fiery|burning|flaming|ice|icy|frozen|snowy|lightning|electric|lava|poison|toxic|shadow|dark|light|magic|water|wind|acid|crystal|metal|gold|golden)';
const RX = [
  ...FIELD_RX,
  // "breaking a piece of the map and placing or throwing it"
  [new RegExp(`\\b(?:i\\s+)?${TAKE}\\s+${PIECE}\\b(.*)$`), (m, rest) => { const put = /\b(plac\w+|put\w*|set\w*|stand\w*|plant\w*|build\w*|wall|cover|shield|bridge|drop\w*|hide)\b/.test(rest), hurl = new RegExp(`\\b${THROW}\\b`).test(rest); return (put && hurl ? ' map piece' : put ? ' map wall' : ' map throw') + keep(rest) + keep(m, 1); }],
  [new RegExp(`\\b(?:i\\s+)?${THROW}\\s+(?:an? |the )?(${ELW})\\s+${PIECE}\\b`), (m, x) => ` ${x} map throw` + keep(m, 1)],
  [new RegExp(`\\b(?:i\\s+)?${THROW}\\s+${PIECE}\\b`), (m) => ' map throw' + keep(m, 1)],
  // "drive the enemy", "i throw them", "grab someone and throw them"
  [new RegExp(`\\b(?:i\\s+|let me\\s+|and\\s+)?(?:grab|pick up|lift|catch|seize|snatch|take|hold|pick)(?:s|bing|ing|es)?\\s+${FOE}\\s*(?:up\\s*)?(?:,|and|then|to|\\s)*${THROW}(?:\\s+(?:them|him|her|it))?(?:\\s+(?:away|far|around|off|into the air|off the map))?\\b`), ' enemy throw'],
  [new RegExp(`(?<!\\b(?:that|which|who|it|they|to|will)\\s+)\\b(?:i\\s+|let me\\s+)?${THROW}\\s+(?:the |an? |my |nearest |closest |any |random |other )*(?:enem(?:y|ies)|them|people|him|her|someone|somebody|players?|opponents?|foes?|rivals?)(?:\\s+(?:away|far|around|off|into the air|off the map))?\\b(?!\\s+(?:a|an|some|\\d+|with(?!\\s+${ELW}\\b)|into|at|in|up|back)\\b)`), ' enemy throw'],
  [new RegExp(`\\b(?:i\\s+|let me\\s+)?(?:drive|driving|ride|riding|steer|steering|pilot|piloting|control|controlling|take over|taking over|take control of|possess|possessing|hijack|hijacking|puppeteer|mount|mounting|jump on the back of|hop on)s?\\s+${FOE}(?:\\s+(?:around|like an? (?:car|horse|vehicle|puppet|bike|toy)))?\\b`), ' enemy ride'],
  // "ice beam from the sky"
  [/\b(?:orbital|satellite)\s+(?!beam|laser|strike|cannon|ray)([a-z]+)\s+(?:beam|laser|ray|cannon)\b/, (m, x) => x + ' orbital beam'],
  [/\b(?:satellite |orbital |giant space )?(beam|laser|ray|light beam|light)\s+(?:(?:that|which|coming|comes?|falls?|falling|shoots?|shooting|fires?|fired|blasts?|down|straight|strikes?|hits?)\s+)*(?:from|out of)\s+(?:the\s+)?(?:sky|skies|space|above|orbit|heavens?|a satellite|satellites?|clouds)\b/, 'orbital beam'],
  [/\b(?:calls? (?:down|in) |call in )?an? (?:orbital|satellite) (?=beam|laser|strike)/, 'orbital '],
];
const keep = (rest, big) => big ? (/\b(giant|huge|big|massive|enormous|tiny|small)\b/.test(rest) ? ' ' + RegExp.$1 : '') : (/\b(charg\w*|hold\w*|explod\w*|fire|ice|lava|lightning|poison|always|every)\b/.exec(rest) || [''])[0].replace(/^(.)/, ' $1');
/** Says the sentence again in the forge's own words, so that word by word reading gets it right. */
export function feats(text) { let t = text; for (const [r, to] of RX) { const m = r.exec(t.toLowerCase()); if (!m) continue; const put = typeof to === 'string' ? to : to(...m); t = t.slice(0, m.index) + put + t.slice(m.index + m[0].length); } return t; }

const FROM_SKY = /\b(?:from|out of)\s+(?:the\s+|up\s+)*(?:sky|skies|above|space|clouds|heavens?|orbit)\b|\bsky (?:crash|drop)\b/, FROM_OUT = /\b(?:from|off|out)\s+(?:of\s+)?(?:the\s+)?(?:outside|offscreen|off screen|edge|beyond|far away|nowhere|other side|side)\b|\b(?:flies|fly|flying|drives|races|speeds|comes|crashes|bursts|zooms)\s+(?:in|by|through|past)\b(?!\s+(?:a|an|the|my|circles|space|bed)\b)|\b(?:ram|hit|run over|crash into|smash)\s+(?:them|people|enemies|the enemy|him|her|someone|everyone)\s+with\s+(?:a|an|my|the)\b(?=.*\b(?:car|truck|train|bus|tank|van|lorry|taxi|plane|bike|motorbike|boat|ship)s?\b)|\bhit and run\b|\bdrive[- ]?by\b|\broad ?kill\b/, FAST = /\b(fast|speeding|racing|high speed|full speed|supersonic|super|crash\w*|flies|flying|comes|coming|dives?|diving|swoops?|speeds?|sonic|turbo)\b/, RAIN = /\b(rain\w*|storm|shower|summon\w*|army|swarm)\b/;
/** "a super fast car flies in from outside the map": the car is the attack, nobody rides it. */
export function feated(T, text) {
  const low = text.toLowerCase(), v = T.find((t) => t.c === 'veh'); if (v) for (const t of T) if (t.c === 'cre' && /^rams?$/.test(t.typed)) { t.c = 'mod'; delete t.arch; } if (!v || RAIN.test(low)) return; const sky = FROM_SKY.test(low), out = FROM_OUT.test(low); if (out) for (const t of T) if (/^(drives|driving)$/.test(t.typed) && T.indexOf(t) > T.indexOf(v)) { t.c = 'mod'; delete t.act; delete t.a; delete t.m; } if (T.some((t) => t.c === 'ride')) return; if (!out && !(sky && FAST.test(low))) return;
  const { arch, w, typed, color, scale } = v; for (const k of ['fly', 'shoots', 'a', 'm', 'el']) delete v[k]; Object.assign(v, { c: 'act', act: 'feat', form: out ? 'ramcar' : 'skycar', arch, w, typed, color, scale });
  for (const t of T) if (t !== v && ((t.c === 'mov' && !(t.pid || t.tid)) || t.act === 'strike' || t.act === 'summon' || t.act === 'throw' || t.c === 'spd' || t.c === 'atk' && /^(strike|hit|crash|crashes|smash|ram|slam)/.test(t.w) || t.c === 'el' && /^(space|sky|clouds?|heaven)/.test(t.typed) || t.c === 'obj' && /^(clouds?|sky)/.test(t.typed) || t.c === 'siz' && /^(super|mega|ultra)/.test(t.typed))) { t.c = 'mod'; for (const k of ['act', 'a', 'm', 'el', 's', 'v', 'arch']) delete t[k]; }
}

// ───── perks: every hit, every block ─────
const HIT = '(?:hits?|punch(?:es)?|attacks?|strikes?|blows?|swings?)', EACH = '(?:every|each|all(?: of)?(?: my| the)?|my|any)', BLK = '(?:blocks?|guards?|blocking)', DMG = '(?:(?:the|all|their|any|some|enemy|incoming|back)\\s+)*(?:damage|hits?|attacks?|projectiles?|shots?|bullets?|everything)';
export const PERKS = {
  charge: { name: 'Charged Hits', say: 'every hit can be held to charge it up', rx: [new RegExp(`\\b${EACH} ${HIT} (?:can|could|may|will|should|is|are|gets?|to) ?(?:be |also be )?(?:charge(?:d|able|s)?(?: up)?|chargable|held(?: to charge)?)\\b`), new RegExp(`\\b(?:charg(?:e|ed|able|eable|ing)) (?:up )?${EACH} ${HIT}\\b`), /\b(?:chargeable|chargable) (?:hits|punches|attacks|strikes)\b/, new RegExp(`\\bhold (?:to charge |down )?${EACH} ${HIT}(?: to charge(?: (?:it|them))?(?: up)?)?\\b`), /\bcharge up (?:hits|punches|attacks)\b/] },
  double: { name: 'Double Hits', say: 'every hit lands twice', rx: [new RegExp(`\\b${EACH} ${HIT} (?:hits?|lands?|strikes?|counts?|deals?|happens?) (?:twice|two times|double|2 times)(?: damage)?\\b`), /\b(?:double|echo|echoing) (?:hits|punches|strikes|attacks)\b/, /\bhit(?:s|ting)? twice\b/] },
  third: { name: 'Third Hit Crits', say: 'every third hit is a critical hit', rx: [new RegExp(`\\b(?:every|each) (?:third|3rd) ${HIT}(?: (?:is|lands|does|deals|becomes|crits?|will))*(?: (?:a|be))*(?: (?:critical|crit|super|huge|massive|big|extra|triple|double|strong))*(?: (?:hit|punch|damage|strike))?\\b`)] },
  reach: { name: 'Long Reach', say: 'your hits reach much further', rx: [/\b(?:longer|long|extra|extended|more|far) reach\b/, /\b(?:stretchy|stretching|rubber|long|extendable|elastic) arms\b/, new RegExp(`\\b${EACH} ${HIT} (?:reach(?:es)?|go(?:es)?) (?:much |way )?(?:far|further|farther|longer)\\b`)] },
  heavy: { name: 'Heavy Hits', say: 'every hit knocks people off their feet', rx: [new RegExp(`\\b${EACH} ${HIT} (?:knocks?|sends?|throws?|blasts?) (?:them|people|enemies|the enemy|everyone|someone)? ?(?:down|over|flying|back|away|off their feet)(?: hard)?\\b`), /\bheavy (?:hits|hands|fists|punches)\b/] },
  rapid: { name: 'Fast Hands', say: 'your hits come much faster', rx: [/\b(?:faster|quicker) (?:hits|punches|attacks|hands|fists)\b/, /\b(?:hit|punch|attack)(?:ing)? (?:much |way )?(?:faster|quicker)\b/, /\b(?:fast|quick) (?:hands|fists)\b/, /\battack speed\b/] },
  parry: { name: 'Mirror Guard', say: 'every block is a parry that sends the damage back', rx: [new RegExp(`\\b${EACH} ${BLK} (?:is|are|becomes?|turns? into|counts? as|to be|=)? ?(?:always )?(?:a |an )?(?:perfect )?(?:parry|parries|reflections?|counters?|perfect)\\b(?:[,\\s]*(?:which|that|and|with|of|,)*\\s*reflect\\w*(?: of)?(?: ${DMG})?(?: back)?(?: (?:at|to) (?:them|the enemy|enemies))?)?`), new RegExp(`\\b(?:${EACH} |my |a )*(?:${BLK}|shield|parry|parries|parrying)(?: that| which| to)?(?: also)? (?:reflects?|returns?|sends? back|bounces? back|mirrors?|sends?) ${DMG}(?: back)?(?: (?:at|to) (?:them|the enemy|enemies|attackers?|the attacker))?\\b`), new RegExp(`\\b(?:reflect|return|mirror|bounce back|send back)(?:s|ing)? ${DMG}(?: back)?(?: (?:when(?:ever)? i block|with my (?:block|guard|shield)|at them|to them|by blocking))?\\b`), /\b(?:damage reflection|reflection of damage|(?:always|auto|perfect|automatic|endless|mirror|reflecting|reflective) (?:parry|parries|parrying|guard|block|blocks|blocking)|parry (?:everything|master|every hit|all hits|god))\b/] },
  wide: { name: 'Full Guard', say: 'your guard covers you from every side', rx: [/\bblock(?:s|ing)? (?:hits |attacks |damage )?(?:from |on )?(?:all|every) (?:sides?|directions?|angles?)\b/, /\bblock(?:s|ing)? (?:from )?behind(?: me)?\b/, /\b(?:360|all round|all around|full) (?:degree )?(?:block|guard|blocking)\b/] },
  iron: { name: 'Iron Guard', say: 'your guard almost never breaks', rx: [/\b(?:unbreakable|endless|infinite|never breaking|unlimited) (?:guard|block|blocks|blocking)\b|\b(?:iron|steel) (?:guard|blocking)\b/, /\b(?:guard|block|blocks) (?:that )?(?:never|cannot|can not|can't|does not|doesn't) (?:break|breaks|be broken)\b/, /\bblock forever\b/] },
};
const LINK = /^(?:and|then|also|that|which|it|they|,|to|with|\s|always|passive|passively|permanently|constantly|all the time|every time|i|please|make|makes|so|so that|for me|me|can)*$/;
/** Pulls the perks out of a sentence. rest is whatever else it asks for. */
export function perks(text) {
  let low = text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim(); const mods = [];
  for (const k in PERKS) for (const r of PERKS[k].rx) { const m = r.exec(low); if (!m) continue; if (!mods.includes(k)) mods.push(k); low = (low.slice(0, m.index) + ' , ' + low.slice(m.index + m[0].length)).trim(); }
  if (!mods.length) return null; let rest = low.replace(/^(?:\s|,|and|then|also|or)*\s/, '').replace(/^[\s,]+|[\s,]+$/g, '').replace(/(?:[\s,]+(?:and|or|with|that|which))+$/, '').replace(/\s*,(?:\s*,)*\s*/g, ', '); if (LINK.test(rest) || !/[a-z]{3}/.test(rest)) rest = '';
  if (rest && mods.some((k) => ['charge', 'double', 'third', 'reach', 'heavy', 'rapid'].includes(k)) && /^(?:spawns?|summons?|creates?|makes?|drops?|calls?|shoots?|launch(?:es)?|freezes?|burns?|stuns?|poisons?|explodes?|heals?|causes?|sets?|leaves?|erupts?|releases?)\b/.test(rest)) rest = 'every hit ' + rest; // "every hit can be charged and spawns lightning"
  return { mods, rest };
}
