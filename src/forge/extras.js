// Three things the forge reads from the whole sentence: colours, builds, and "when it hits" or "when I block" clauses.

// ───── colours: only ever a look, never an effect ─────
const C = `red ff3b30|scarlet ff2a1a|crimson c9142f|maroon 8a1a2b|burgundy 7a1530|cherry_red e0163c|ruby_red d6153f|blood_red a80f1c|brick_red b5482f|vermilion ff4a26|dark_red 8f1018|light_red ff8078|bright_red ff1f1f
orange ff8a1f|burnt_orange cc5a14|amber_orange ffb000|rust_orange b7410e|coral ff7f66|salmon_pink ff9a8a|terracotta c8674a|tangerine_orange ff9420|dark_orange d96a00|light_orange ffb870
yellow ffdf2e|gold ffc02e|golden ffc02e|mustard_yellow d9a820|lemon_yellow fff04a|canary_yellow ffee60|sunny_yellow ffd21f|blonde f2d98a|light_yellow fff39a|dark_yellow c99a10
green 45d65a|dark_green 1c7a34|light_green 9cf0a0|emerald_green 12b76a|lime_green a6f02a|forest_green 1f6b35|jade_green 1fae7d|neon_green 5dff3a|olive_green 7f8a2c|chartreuse b9f52a|army_green 5b6b38|mint_green 9df2cc|seafoam 7fe3c1|bright_green 36ff52
teal 12a5a0|cyan 2ee6f0|turquoise_blue 2fd6c3|aquamarine_blue 5ff0cf|dark_teal 0b6a68
blue 2f7bff|dark_blue 1533a8|light_blue 8fc8ff|navy 16255e|navy_blue 16255e|sky_blue 62c0ff|royal_blue 2b4fe0|cobalt_blue 1f4fc9|sapphire_blue 1858d6|baby_blue a9d8ff|electric_blue 1fa0ff|midnight_blue 141b5c|azure 2fa6ff|cerulean 1c9ad6|ultramarine 2a2fd6|indigo 4430c9|ice_blue b5ecff|neon_blue 21d4ff|bright_blue 1f8cff
purple a24bff|dark_purple 5a1f9e|light_purple cfa2ff|violet 8f3dff|magenta ff2fd0|fuchsia ff3aa8|lilac cfa8f0|mauve b784a7|ultraviolet 7a1cff|lavender_purple b9a2ff|plum_purple 7a3a7e|amethyst_purple 9a5fe0|royal_purple 6a2fc0|neon_purple c22bff
pink ff6fb5|hot_pink ff2f92|light_pink ffb8d9|dark_pink d13f86|rose_pink ff7f9f|neon_pink ff3dbb|pastel_pink ffc9e3|blush f7a8b8|bubblegum_pink ff8fd0
white ffffff|snow_white f8fcff|pure_white ffffff|ivory fff6dc|pearl f3eee6|alabaster f4f0e6|pale e9e6df|cream_white fff3d6
black 1b1b22|pitch_black 0c0c10|jet_black 101016|ebony 26201f|onyx_black 141418|inky 1a1a2e|midnight_black 12121a|matte_black 202026
gray 9aa3ad|grey 9aa3ad|dark_gray 4a5058|dark_grey 4a5058|light_gray cfd5db|light_grey cfd5db|ash_gray b0b3b0|slate_gray 66727f|charcoal 3a3f47|gunmetal 4b565f
silver d4dce6|silvery d4dce6|platinum e6ebf0|chrome cfd9e4|bronze c07f3a|copper d0713a|brass cfa63a|rose_gold f0a8a0
brown 8a5a34|tan d2ab7a|beige e6d3ae|chestnut_brown 7a4024|mahogany 6b2e1c|khaki b8a878|sepia 9a6d43|dark_brown 4e2f1a|light_brown b98556
rainbow -1|rainbow_colored -1|rainbow_coloured -1|multicolored -1|multicoloured -1|multicolor -1|colorful -1|colourful -1|prismatic_colored -1`;
export const COLOURS = C.split(/[|\n]/).map((x) => { const [w, h] = x.trim().split(' '); return ['col', { c: h === '-1' ? -1 : parseInt(h, 16) }, w]; });
/** Fruit and flowers that are a colour when something follows them: "lime sword", but "throw a lime". */
export const ALSO_COLOUR = { lime: 0xa6f02a, violet: 0x8f3dff, lavender: 0xb9a2ff, peach: 0xffb38a, plum: 0x7a3a7e, rose: 0xff7f9f, cherry: 0xe0163c, mint: 0x9df2cc, lemon: 0xfff04a, olive: 0x7f8a2c, turquoise: 0x2fd6c3, emerald: 0x12b76a, ruby: 0xd6153f, sapphire: 0x1858d6, amethyst: 0x9a5fe0, jade: 0x1fae7d };

// ───── builds ─────
export const BUILD_WORDS = [
  ['ladder', 'ladder rope_ladder step_ladder stepladder climbing_ladder fire_escape ladder_to_the_sky extension_ladder wall_ladder'], ['bridge', 'bridge footbridge drawbridge rope_bridge skybridge sky_bridge walkway catwalk causeway viaduct suspension_bridge gangplank'],
  ['ramp', 'ramp launch_ramp jump_ramp skate_ramp wedge kicker_ramp'], ['stairs', 'stairs stair staircase stairway steps_up flight_of_stairs stairway_to_heaven escalator'], ['spiral', 'spiral_staircase spiral_stairs winding_stairs spiral_stairway corkscrew_stairs'],
  ['steps', 'stepping_stones floating_steps floating_stones floating_platforms sky_steps cloud_steps stepping_stone floating_stairs jumping_stones'], ['tower', 'tower watchtower watch_tower guard_tower lighthouse skyscraper belfry bell_tower sniper_tower clock_tower lookout lookout_tower minaret'],
  ['pillar', 'pillar_up pillar_under_me stilts pedestal elevator rising_pillar column_under_me lift_me_up pillar_lift podium'], ['platform', 'platform scaffold scaffolding floating_platform sky_platform landing_pad floating_island'], ['pyramid', 'pyramid ziggurat step_pyramid'],
  ['fort', 'fort fortress stronghold snow_fort fortify ramparts battlements keep_walls outpost pillow_fort'], ['castle', 'castle citadel ice_castle ice_palace palace sandcastle sand_castle'], ['house', 'house hut cabin cottage shack gingerbread_house log_cabin shed barn home villa'],
  ['dome', 'dome igloo geodesic_dome biodome'], ['bunker', 'bunker foxhole pillbox bomb_shelter shelter'], ['tunnel', 'tunnel corridor hallway underpass covered_walkway'], ['cage', 'cage jail jail_cell prison_cell birdcage cell dungeon'],
  ['barricade', 'barricade sandbag_wall wall_of_sandbags barbed_wire roadblock palisade low_wall cover spiked_barricade fence picket_fence hedge'], ['maze', 'maze labyrinth hedge_maze'], ['trampoline', 'trampoline bounce_pad jump_pad bouncy_castle spring_pad launch_pad bouncy_mushroom bounce_house jumping_castle'],
  ['boost', 'boost_pad speed_pad speed_boost_pad accelerator_pad dash_pad conveyor_belt speed_strip'], ['slide', 'slide_tower water_slide waterslide giant_slide playground_slide build_a_slide helter_skelter'], ['treehouse', 'treehouse tree_house tree_fort'],
  ['path', 'rainbow_road ice_path sky_path path_under_my_feet floor_under_my_feet bridge_under_my_feet ice_road cloud_path'],
];
const MAKER = /^(build\w*|construct\w*|erect\w*|conjur\w*|summon\w*|spawns?|spawning|creat\w*|mak\w+|plac\w+|puts?|rais\w+|manifest\w*|bring\w*|call\w*|stack\w*|set_up|scaffold|fortify|minecraft|materiali[sz]e\w*|grow\w*|drop\w*|deploy\w*|assembl\w*|rise|rises|rising)$/;
const MAT = { wood: 'plank', wooden: 'plank', timber: 'plank', plank: 'plank', log: 'wood', logs: 'wood', bamboo: 'wood', stone: 'stone', cobblestone: 'stone', concrete: 'stone', granite: 'stone', rock: 'stone', brick: 'brick', bricks: 'brick', metal: 'metal', steel: 'metal', iron: 'metal', titanium: 'metal', gold: 'gold', golden: 'gold', glass: 'glass', marble: 'plaster', plaster: 'plaster', bone: 'plaster', paper: 'plaster', cardboard: 'plank', gingerbread: 'candy', diamond: 'glass' }, STAY = new Set(['ice', 'snow', 'candy', 'crystal']);
const UNDER = /\b(under|beneath|below|behind)\s+(my\s+feet|me|myself)\b(?=.*\b(walk|run|go|move|step|always|passive)\w*)|\b(as|while|wherever|everywhere|when(ever)?)\s+i\s+(walk|run|go|move|step)\b/, PATHY = /\b(bridge|path|road|floor|platforms?|tiles?|walkway|stones?)\b/;
export function builds(T, text) {
  const low = text.toLowerCase(), hot = T.filter((t) => t.act === 'build'); if (!hot.length) return;
  for (const t of hot) {
    if (t.form === 'cage' && /\b(spikes?|stalagmites?|spires?|stakes?|thorns?)\s+cage|cage\s+(made\s+)?(of|with|from)\s+(\w+\s+)?(spikes?|stalagmites?|spires?|stakes?|thorns?)\b/.test(low) || t.w === 'tunnel' && T.some((q) => q.m === 'blink' || q.c === 'cre' && q.to === t.at - 1)) { t.c = 'mod'; for (const k of ['act', 'form']) delete t[k]; continue; }
    const v = T.find((q) => q !== t && (['throw', 'shoot', 'orbit'].includes(q.act) || q.c === 'atk' || q.act === 'strike' && !/^(rais\w+|storm)$/.test(q.w)) && !(t.form === 'cage' && q.act === 'strike') && Math.abs((q.clause ?? 0) - t.clause) < 1 && (q.at < t.at && t.at - q.at < 5 && !T.some((z) => z.at > q.at && z.at < t.at && ['wpn', 'obj', 'cre'].includes(z.c)) && !T.some((z) => z.at < q.at && z.act === 'build') || q.at === t.to + 1)); // "throw a house" and "house throw", but not "build a house and throw"
    if (t.alt && v || t.w === 'cell' && v) { const { c, act, form, ...rest } = t; for (const k in t) if (!['typed', 'clause', 'i', 'at', 'to', 'before', 'next'].includes(k)) delete t[k]; Object.assign(t, rest.alt); continue; }
    if (/\b(force|energy|bubble|shield)\b/.test(low) && t.form === 'dome') { Object.assign(t, { act: 'shield' }); delete t.form; continue; }
    if (PATHY.test(low) && UNDER.test(low) && ['bridge', 'platform', 'steps', 'path', 'ramp'].includes(t.form)) t.form = 'path';
    for (const q of T) {
      if (q === t || Math.abs((q.clause ?? 0) - t.clause) > 0.6 && !(q.at < t.at && t.at - q.at < 5)) continue; const near = q.at < t.at && t.at - q.at < 6 || q.at > t.at && q.at - t.to < 4 && ['of', 'from'].includes(q.before), m = MAT[(q.typed || '').toLowerCase()];
      if (m && near) { t.mat = m; if (!STAY.has(q.typed)) { for (const k of ['el', 'arch', 'hex', 'a', 'pattern', 'n']) delete q[k]; q.c = 'mod'; } } else if (q.act !== 'build' && ['act', 'atk', 'mov'].includes(q.c) && (MAKER.test(q.typed) || q.act === 'wall' && /^(build|construct|erect|stack|scaffold|fortify|cover|barrier)$/.test(q.w)) && !T.some((z) => z !== t && z.at > q.at && z.at < t.at && ['wpn', 'obj', 'cre', 'veh'].includes(z.c))) { q.c = 'mod'; for (const k of ['act', 'a', 'm', 'el']) delete q[k]; }
    }
    if (/^(gingerbread|ice|snow|sand)/.test(t.w)) { if (t.w.startsWith('ginger')) t.mat = 'candy'; if (t.w.startsWith('sand')) t.mat = 'plaster'; if (t.w.startsWith('ice')) t.el = 'ice'; if (t.w.startsWith('snow')) t.el = 'snow'; } if (t.w === 'igloo') t.el ||= 'snow';
  }
}

/** A few ways of saying it that word by word reading gets wrong. */
export const wording = (s) => s.replace(/\b(?:build|make|create|lay|draw|spawn)?\s*(?:a |an |my )?(path|road|bridge|walkway|floor)\s+(?:in|into|through|across|over|up in)\s+(?:the\s+|thin\s+)?(?:sky|air|clouds|void)\b(?: as i (?:walk|run|go))?/i, ' sky path').replace(/\b(?:cage|jail|imprison|lock up|cage up)\s+(them|him|her|it|someone|enem(?:y|ies)|people|everyone|players?|the enemy|my enem(?:y|ies)|my target|the target)\b/i, 'cage around the target').replace(/\bcage of (?!\w*\s?(?:spike|stalag|spire|stake|thorn))(\w+)/i, '$1 cage').replace(/\bfloating (?!stones? (?!steps)|steps\b)(\w+) (?:steps|stairs)\b/i, '$1 floating steps').replace(/\bbuild (?:a |an )?((?:\w+ )?)(?:pillar|column)\b(?! (?:under|around|behind))/i, '$1pillar under me').replace(/\b(\w*dragon|wyvern|hydra|phoenix|wolf|wolves|bear|snake|golem|bird) (?:that|which|who) (?:breathes?|spits?|breathe|spews?) (?:out )?(ice|frost|poison|lightning|acid|water|shadow|light|lava|candy|smoke|wind|snow|sound|plasma)\b/i, '$2 $1').replace(/^\s+/, '');

// ───── "when it hits" and "when I block" ─────
const ONE = "(?:\\s+(?:a |an |any |the |my |with a |with my )?(?:hit|damage|someone|somebody|people|person|enem(?:y|ies)|them|him|her|anyone|anybody|players?|opponents?|foes?|targets?|something))?";
const WHO = '(?:it|they|that|this|one|he|the \\w+|my \\w+(?: \\w+)?|i|you|we|a \\w+|an \\w+|each \\w+|every \\w+)', EACH = '(?:when(?:ever)?|every time(?: that)?|each time(?: that)?|any time|if|once|as soon as|everytime)';
const LANDS = new RegExp(`\\b${EACH}\\s+(${WHO})\\s+(?:hits?|lands?|connects?|strikes?|touch(?:es)?|impacts?|bonks?|smacks?|(?:do|does|deal|deals|land|lands)(?=\\s+(?:a\\s+)?(?:hit|damage)))${ONE}\\b`);
const ON = /\b(?:on|upon|with|after|for|at|per)\s+(?:every\s+|each\s+|a\s+|the\s+|any\s+)?(?:successful\s+)?(?:hit|impact|contact|hits|connection)\b/, EVERY = /(?:^|, )(?:and\s+)?(?:every|each|all(?: of)?(?: my)?)\s+((?:\w+\s+){0,2}?)(?:hit|hits|punch|punches|strike|blow|swing|attack|attacks|jab|slap)\s+(?:of my\s+(\w+(?:\s\w+)?)\s+)?(?=\w)/, MINE = /^(?:all\s+)?(?:my|the)\s+((?:\w+\s+){0,2}\w+?)\s+(?:hits?\s+|attacks?\s+|swings?\s+|punches\s+)?(spawns?|summons?|creates?|makes?|causes?|leaves?|calls?|triggers?|builds?|opens?|drops?|releases?|unleash(?:es)?|sets? off|explodes?|shoots?|rains?|heals?|throws?)\b(.*)$/;
const JOIN = /\s+(?:that|which|and|it|they|to|who|,|with)\s+(?!.*\s(?:that|which)\s)/, FISTS = /^(?:my |the |all |bare )*(?:fists?|punch|punches|hits?|attacks?|kicks?|hands?|blows?|strikes?|swings?|melee|i|you|we|it|they|that|this)?(?: hits?| attacks?| punches)?$/, DO = /\b(spawns?|spawning|summons?|creates?|makes?|drops?|calls?(?: down)?|shoots?|launch(?:es)?|releases?|builds?|opens?|leaves?|erupts?|teleports?|heals?|raises?|sends?|throws?|fires?|rains?|trigger|triggers|causes?|unleash(?:es)?|sets? off|places?|traps?|explodes?|freezes?|burns?|stuns?|poisons?|slows?|blinds?|shrinks?)\b/;
const BLOCKED = new RegExp(`\\b(?:${EACH}|after|on|with|upon)\\s+(?:every\\s+|each\\s+|a\\s+|an\\s+|any\\s+)?(?:i\\s+|you\\s+|my\\s+(?:shield|guard)\\s+)?(?:perfect(?:ly)?\\s+|successful(?:ly)?\\s+)?(?:block|parry|parries|guard|deflect)(?:s|ed|ing)?(?:\\s+(?:a|an|any|every|the|their|someones?|incoming|enemy))*(?:\\s+(?:hits?|attacks?|punch|punches|blows?|swings?|strikes?|sword|damage))?\\b`), EVERYB = /^(?:every|each|my|perfect)\s+(?:perfect\s+|successful\s+)?(?:block|blocks|parry|parries|guard)\s+(?=\w)/;
const COUNTER = /^(.*?)\bcounter(?:s|ed|ing|attack|attacks|-attack| attack| attacks| strike)?\s+(?:them\s+)?(?:with|using|by)\s+(.+)$/, THEN = /^(?:a\s+|perfect\s+)*(?:block|parry|guard)(?:ing)?\s*(?:,|and|then|into|to)\s*(?:then\s+)?(.+)$/, NAMED = /^(?!no\b)(.+?)\s+(?:parry|counter|counterattack|counter attack|riposte block)$/;
const tidy = (s) => (s || '').replace(/^[\s,]*(?:(?:and|then|it|they|that|which|to|will|there is|there are|i|you|also)\s+)*/, '').replace(/(?:[\s,]+(?:and|that|which|it|then|to|,|also|they|will|i))*[\s,]*$/, '').replace(/^\s*,|,\s*$/g, '').trim();
/** "leaves poison" is a puddle, not foliage. */
const FIRES = /^fires?\s+(?=(?:a|an|\d+|two|three|four|five|some|the)\s)/, verb = (s) => s.replace(FIRES, 'shoots ').replace(/^grows?\s+(?!giant|huge|big|bigger|tall|in\b|me\b|wings)/, 'spawns ').replace(/\b(?<!black )(?:hole|portal|void)\b(?=$)/, 'black hole').replace(/^leaves?\s+(?:behind\s+)?(?:a |an |some )?(.+)$/, (m, r) => (/\b(trails?|clouds?|puddles?|pools?|field|traps?|mines?|patch|zone|wall|bombs?|tornado|portal|hole|crater|spikes?)\b/.test(r) ? r : r + ' cloud'));
const strip = (s) => tidy(s).replace(/^(?:my|the|a|an)\s+/, '');
/** Splits an idea into what you do and what a hit sets off. Returns null when there is no such clause. */
export function clauses(text, tool) { const c = split1(text, tool); if (c && c.hit) c.hit = verb(c.hit); if (c && c.block) c.block = c.block.replace(FIRES, 'shoot '); return c; }
function split1(text, tool = () => false) {
  const s = String(text).toLowerCase().replace(/\bparry with\b/, 'parry then').replace(/[’`]/g, "'").replace(/[^a-z0-9ñ' ,-]/g, ' ').replace(/,/g, ' , ').replace(/\s+/g, ' ').trim(); let m;
  if ((m = BLOCKED.exec(s))) { const rest = tidy(s.slice(0, m.index) + ' , ' + s.slice(m.index + m[0].length)); if (rest) return { block: rest }; }
  if ((m = EVERYB.exec(s))) return { block: tidy(s.slice(m[0].length)) };
  if ((m = COUNTER.exec(s)) && !/\b(throw|shoot)\b/.test(m[1])) return { block: tidy(m[2]) };
  if ((m = THEN.exec(s))) return { block: tidy(m[1]) }; if ((m = NAMED.exec(s)) && s.split(' ').length < 6) return { block: tidy(m[1]) };
  const own = (who) => { const w = strip(who); return FISTS.test(who.trim()) || FISTS.test(w) ? '' : w.replace(/\s+(?:hits?|attacks?)$/, ''); };
  if ((m = LANDS.exec(s))) {
    const pre = tidy(s.slice(0, m.index)), post0 = s.slice(m.index + m[0].length), w = /^\s*with\s+(?:my|a|an|the)\s+((?:\w+\s)?\w+)\s*(?:,|(?=\w))(.*)$/.exec(post0), who = own(m[1]); let post = tidy(post0), main = who;
    if (w && !pre) { const bits = post0.replace(/^\s*with\s+(?:my|a|an|the)\s+/, '').split(' , '); if (bits.length > 1) { main = tidy(bits[0]); post = tidy(bits.slice(1).join(' , ')); } else { const q0 = bits[0].trim().split(' '), at = q0.findIndex(tool), d = DO.exec(bits[0]); if (at >= 0 && at < q0.length - 1) { main = q0.slice(0, at + 1).join(' '); post = tidy(q0.slice(at + 1).join(' ')); } else if (d && d.index) { main = tidy(bits[0].slice(0, d.index)); post = tidy(bits[0].slice(d.index)); } else { const q = bits[0].trim().split(' '); main = q[0]; post = tidy(q.slice(1).join(' ')); if (!post) return null; } } }
    if (post) return { main: pre && !/^(?:i|it|and)$/.test(pre) ? pre : main, hit: post }; if (!pre) return null;
    const cut = split2(pre); if (cut) return cut; return who ? { main: who, hit: pre } : { main: '', hit: pre };
  }
  if ((m = ON.exec(s))) {
    const pre = tidy(s.slice(0, m.index)), post0 = s.slice(m.index + m[0].length), post = tidy(post0), w = /^\s*(?:with|from|of)\s+(?:my|a|an|the)\s+(.+)$/.exec(post0);
    if (w && pre) return { main: tidy(w[1]), hit: pre }; if (post) return { main: pre, hit: post }; if (!pre) return null; return split2(pre) || { main: '', hit: pre };
  }
  if ((m = EVERY.exec(s))) { const main = strip(m[2] || m[1] || '').replace(/^(?:my|single)\s*/, ''); const pre = tidy(s.slice(0, m.index)); return { main: FISTS.test(main) ? pre : main, hit: tidy(s.slice(m.index + m[0].length)) }; }
  if ((m = MINE.exec(s))) { const main = own(m[1]); if (/\bshield|feet|eyes|mouth|head|ride|car\b/.test(m[1])) return null; return { main, hit: tidy(m[2] + m[3]) }; }
  if ((m = /^hits\s+(.+)$/.exec(s))) return { main: '', hit: tidy(m[1]) };
  return null;
}
function split2(pre) {
  const j = /\s+(?:that|which)\s+/.exec(pre); if (j && j.index) return { main: tidy(pre.slice(0, j.index)), hit: tidy(pre.slice(j.index + j[0].length)) };
  const d = DO.exec(pre); if (d && d.index > 1) { const main = tidy(pre.slice(0, d.index)); if (main && !/^(?:i|and|it)$/.test(main)) return { main, hit: tidy(pre.slice(d.index)) }; } if (d) return null;
  const k = JOIN.exec(pre); if (k && k.index) return { main: tidy(pre.slice(0, k.index)), hit: tidy(pre.slice(k.index + k[0].length)) }; return null;
}

// ───── things you simply have: "i can always fly", "give me wings" ─────
const BTN = /\b(?:press\w*|tap\w*|button|click\w*|key|when(?:ever)? i (?:hit|press|jump|block|get)|toggle|for \d+|after|then|charg\w*)\b/;
const GO = '(?:fly(?:ing)?(?: around| up)?|hover(?:ing)?|levitat(?:e|ing)|glid(?:e|ing)|float(?:ing)?|soar(?:ing)?|double[- ]jump|triple[- ]jump|air[- ]jump|climb (?:up )?walls|walk (?:up|on) walls|run (?:up|on|along) walls|wall[- ]run|jump (?:much |really |very |super )?high(?:er)?|run (?:much |really |very |super )?fast(?:er)?)', GEAR = '(?:jet ?-?packs?|rocket packs?|rocket boots|jet boots|hover ?-?boards?|wing ?-?suits?|(?:\\w+ )?wings|moon boots|pogo stick|roller ?-?skates|spring shoes|hang ?-?glider|balloons?)', MAY = '(?:can|could|able to|be able to|get to|have the (?:power|ability) (?:to|of)|know how to)', SO = '(?:always|just|also|freely|constantly|now|permanently|even)';
const OWNS = [
  [new RegExp(`\\b(?:i|me|you|let me|the (?:power|ability) (?:to|of)|ability (?:to|of)|power (?:to|of))\\s+(?:am\\s+|${SO}\\s+)*(?:${MAY}\\s+)?(?:${SO}\\s+)*(${GO})\\b(?:\\s+(?:always|all the time|forever|freely|when(?:ever)? i want(?: to)?|any ?time(?: i want)?|everywhere|anywhere|whole game))*`), (m) => new RegExp(`\\b(?:${MAY}|${SO}|let me|power|ability|whenever|when i want|any ?time|all the time|forever|whole game)\\b`).test(m[0])],
  [new RegExp(`\\b(?:i\\s+|let me\\s+|please\\s+)?(?:${SO}\\s+)*(?:have|has|had|wear|wears|wearing|got|give me|gives me|grow|equip|equipped with|having)\\s+(?:on\\s+)?(?:${SO}\\s+)*(?:(?:a|an|my|some|the|pair|of|big|giant|cool|two|pet)\\s+)*(${GEAR})(?:\\s+on(?:\\s+my back)?)?\\b(?:\\s+(?:always|all the time|forever|whole game))*`), () => true],
  [/\b(?:free|unlimited|infinite|endless|permanent|constant|nonstop|non stop)\s+(flight|flying|hovering|gliding|jet ?pack|wings|double jumps?)\b/, () => true],
];
/** Splits off what you always have from what you do. */
export function owned(text) { const low = text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim(); if (BTN.test(low)) return null; for (const [r, ok] of OWNS) { const m = r.exec(low); if (!m || !ok(m)) continue; const rest = (low.slice(0, m.index) + ' ' + low.slice(m.index + m[0].length)).replace(/^[\s,]*(?:(?:and|with|also|that|who|which|while|so|but|to|then|always|permanently|i|can)\b[\s,]*)+/, '').replace(/(?:[\s,]+(?:and|with|also|that|who|while|so|but|always|i|can))+[\s,]*$/, '').trim(); return { have: m[1], rest: /[a-z]{3}/.test(rest) ? rest : '', el: (/\b(?:fire|ice|frost|lightning|shadow|light|water|poison|crystal|golden|angel|demon|dragon)\b/.exec(m[1]) || [])[0] }; } return null; }
