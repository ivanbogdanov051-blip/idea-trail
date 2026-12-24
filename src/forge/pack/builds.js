// 400 builds as short recipes for the blueprint generators in sim/more-builds.js. "@" picks the material.
// Pictures: two hex digits a row, top row first, one bit a block.
import { MORE_ICONS } from './more/builds.js';
const ICONS = `heart 66FFFFFF7E3C18|star 1818FF7E3C7E66|skull 7EFFDBDBFF7E5A|smiley 7EFFDBFFBDC37E|arrow_up 183C7EFF181818|arrow_ahead 080CFEFFFE0C08|sword 18181818187E1818|shield_crest FFFFFFFF7E3C18|crown 9999DBFFFFFF|plus 3C3CFFFFFF3C3C|x_mark C3E77E3C7EE7C3|diamond 183C7EFF7E3C18|crescent_moon 3C70E0E0E0703C|sunburst 995A3CFF3C5A99|fish 397BDFFF7B39|cat_face C3E7FFDBFF7E3C|rabbit 6666667EFFDBFF7E|space_invader 42247EDBFFBDA524|ghost 3C7EDBDBFFFFFFDB|toadstool 3C7EFFDB3C3C7E|pine_tree 183C7E3C7EFF1818|little_house 183C7EFFE7E7E7|big_key 3C66663C181E181E|padlock 3C6666FFE7E7FF|bell 183C7E7E7EFF18|thunderbolt 0E1C387E1C3860|flame 10383C7EFFE77E|teardrop 18183C7EFFFF7E3C|snowflake 995A3CE73C5A99|present 663CFFE7FFE7FF|goblet FF7E7E3C18187E|hourglass FF7E3C183C7EFF|anchor 183C187E1899DB7E|sailboat 10181C1E10FF7E|jet_plane 18187EFF183C|rocket_ship 183C3C3C7EFFA5|little_car 3C7EFFFF66|robot_face 187EDBFFC37E66|big_eye 3C66DBDB663C|music_note 1F1F111177FF66|open_hand 5555557FFF7E3C|question_mark 3C66060C180018|shout_mark 3C3C3C18180018|hash_mark 66FF6666FF66|checkerboard AA55AA55AA55|labyrinth_square FF81BDA5AD21|apple 08107EFFFFFF7E3C|cherries 0C142442E7E742|jack_o_lantern 187EDBFFDBA57E|ice_cream 3C7EFFFF7E3C1818|burger 7EFFAAFFFF7E|pizza_slice FFDB7E6E3C18|dog_bone C3E77E7EE7C3|umbrella 187EFFDB181A0C|snowman 3C5A3C7EFFFF7E|penguin 3C5A66E7C3E766|rubber_duck 0C1E1F9CFCFE7C|dinosaur 0E0F0C9EFC7C6C|cobra 1C36061C303F1E|spider A55ABD7EBD5A81|bat_wing 81C3E7FFFF5A|butterfly C3E7FF3CFFE7C3|daisy 3CDBFFDB3C185A3C|cactus 181999DFF81818|clover 66FF7EFF66181C|ringed_planet 3D7EFFFF7EBC|cog_wheel 5A7EE7E77E5A|bullseye 3C4299BD99423C|war_flag FEFFFE80808080|magnet E7E7C3C3E77E3C|horseshoe 7EFFC3C3C3E7|battery 3CFF81BDBD81FF|dice FFDBFFE7FFDBFF|old_tv 4224FF8181FF66|camera 30FFC399C3FF|moustache 66FFFFDB81|big_tooth 7EFFFFFFE76642|carrot 5A3C7E7E3C3C1818`;
const GLYPHS = 'a0E11111F111111b1E11111E11111Ec0E11101010110Ed1E11111111111Ee1F10101E10101Ff1F10101E101010g0E11101711110Fh1111111F111111i0E04040404040Ej0702020202120Ck11121418141211l1010101010101Fm111B1515111111n11191513111111o0E11111111110Ep1E11111E101010q0E11111115120Dr1E11111E141211s0F10100E01011Et1F040404040404u1111111111110Ev11111111110A04w11111115151B11x11110A040A1111y11110A04040404z1F01020408101F00E11131519110E1040C040404040E20E11010608101F31F02040201110E402060A121F020251F101E0101110E60608101E11110E71F01020408080880E11110E11110E90E11110F01020C';
const art = (h) => h.match(/../g).map((x) => parseInt(x, 16).toString(2).padStart(8, '0').replace(/0/g, '.').replace(/1/g, '#')).map((r, _, A) => { const lo = Math.min(...A.map((q) => (q + '#').indexOf('#'))); return r.slice(lo).replace(/\.+$/, ''); }).join('/');
export const PIX = Object.fromEntries([...ICONS.split('|').map((x) => x.split(' ')), ...GLYPHS.match(/.{15}/g).map((g) => ['=' + g[0], g.slice(1)])].map(([k, h]) => [k, art(h)]));
const PICTURES = Object.keys(PIX).map((k) => (k[0] === '=' ? (/\d/.test(k) ? `number_${k[1]}_wall pix ${k}` : `letter_${k[1]}_wall pix ${k}`) : `${k}_wall pix ${k}`)).join('\n');
for (const x of MORE_ICONS.split('|')) { const [k, h] = x.split(' '); PIX[k] = art(h); }
export const BUILD_DATA = PICTURES + `
# towers: sides, radius, height, taper, floors, top, lift
sentry_tower tower 4 11 45 1 3 battle 0 @brick
siege_tower tower 4 15 60 0 4 battle 1 @plank
wizard_tower tower 8 12 65 3 4 spire 0 @stone
round_keep tower 16 17 48 0 2 battle 1 @stone
crystal_spire tower 6 11 60 5 5 spire 0 @glass
needle_monument tower 4 9 58 4 2 orb 0 @plaster
spirit_totem tower 4 8 52 0 6 horns 0 @wood
water_tower tower 8 10 40 0 2 disc 0 @metal
radio_mast tower 4 7 66 5 6 mast 0 @metal
church_steeple tower 4 12 56 2 3 cross 0 @plaster
five_roof_temple tower 4 16 50 5 5 roof 0 @wood
silo tower 16 14 44 0 1 roof 0 @metal
airport_tower tower 8 10 50 -6 3 canopy 1 @glass
crow_nest tower 6 9 62 0 3 posts 1 @plank
giant_chess_rook tower 16 12 30 1 2 battle 1 @plaster
giant_chess_king tower 16 11 40 4 3 cross 0 @plaster
giant_chess_pawn tower 16 10 26 5 3 orb 0 @plaster
giant_chess_queen tower 16 11 38 4 3 crown 0 @plaster
throne_tower tower 4 18 38 2 2 horns 1 @gold
bounce_tower tower 4 13 30 0 2 bounce 0 @candy
layer_cake_tower tower 16 22 34 6 3 orb 0 @snow
candle_cake_tower tower 16 20 20 0 2 posts 1 @candy
beacon_tower tower 6 12 54 2 3 crown 1 @brick
diving_tower tower 4 12 64 0 2 flat 1 @plank
broadcast_tower tower 4 12 68 6 7 mast 0 @metal
frozen_needle_tower tower 6 8 70 6 7 spire 0 @ice
snow_turret tower 16 14 32 0 2 battle 1 @snow
gothic_turret tower 8 11 46 0 3 horns 0 @stone
step_tower tower 4 24 44 7 4 flat 1 @stone
hive_tower tower 6 16 40 5 6 orb 0 @gold
lava_lamp_tower tower 16 9 40 -3 5 disc 0 @glass
candle_stick tower 16 7 36 0 2 orb 0 @plaster
stone_mushroom tower 8 6 32 0 2 disc 0 @stone
cloud_lift tower 8 15 48 -4 1 flat 1 @snow
gold_stack tower 16 13 28 0 8 flat 1 @gold
crate_stack tower 4 12 36 0 3 flat 1 @plank
hexagon_perch tower 6 15 42 0 1 posts 1 @glass
sniper_perch tower 4 10 70 0 3 canopy 1 @plank
drum_tower tower 16 16 24 0 1 bounce 0 @wood
marble_column tower 16 8 56 1 1 disc 0 @plaster
brick_chimney tower 4 9 60 3 5 flat 1 @brick
castle_keep tower 4 22 36 1 2 battle 1 @stone
pepper_pot tower 8 13 40 2 2 roof 0 @metal
satellite_dish_tower tower 8 8 44 2 2 canopy 0 @metal
twisted_spire tower 6 13 56 7 8 horns 0 @metal
gingerbread_tower tower 4 13 42 2 3 roof 0 @candy
temple_stack tower 4 20 52 6 5 crown 1 @plaster
bell_perch tower 6 11 34 0 2 canopy 1 @wood
idol_statue tower 8 12 36 3 2 crown 0 @gold
storm_rod tower 4 6 60 3 4 spire 0 @metal
# stairs: steps, rise, run, width, curve, kind
grand_staircase stair 14 30 62 44 0 solid @plaster
cloud_stairs stair 11 50 120 18 0 float @snow
curved_stairs stair 15 34 66 22 14 solid @stone
twin_steps stair 12 46 95 26 0 split @plank
handrail_stairs stair 13 36 60 22 0 rail @metal
pillar_steps stair 10 55 130 16 0 post @stone
snail_stairs stair 18 32 80 20 38 float @plaster
temple_steps stair 10 26 90 60 0 solid @brick
ladder_stairs stair 16 48 46 14 0 rail @plank
giant_steps stair 6 92 140 34 0 solid @stone
crystal_steps stair 12 44 110 15 10 float @glass
left_turn_stairs stair 14 36 72 20 -16 rail @wood
zigzag_steps stair 13 40 105 30 0 split @metal
lollipop_steps stair 12 42 98 18 -12 float @candy
palace_steps stair 13 38 84 28 6 solid @gold
sky_escalator stair 20 40 78 18 0 float @metal
icy_steps stair 11 38 100 24 8 float @ice
log_steps stair 10 40 88 26 0 post @wood
stadium_seats stair 8 44 100 72 0 solid @plank
wide_porch stair 5 28 80 56 0 solid @plaster
fairy_steps stair 16 52 104 10 18 float @candy
brick_stoop stair 7 34 56 30 0 solid @brick
tightrope_steps stair 14 34 120 8 0 float @metal
moon_steps stair 10 74 150 22 0 float @plaster
helix_stairs stair 22 30 74 16 42 post @metal
boulder_steps stair 7 70 125 26 12 split @stone
library_steps stair 9 40 52 18 0 rail @wood
blizzard_steps stair 12 32 82 32 -8 solid @snow
pirate_ship_steps stair 11 44 70 16 20 rail @plank
hanging_steps stair 9 60 135 20 -14 split @plank
showroom_staircase stair 14 34 64 26 0 rail @glass
beanstalk_steps stair 20 56 92 14 30 split @wood
quarry_steps stair 8 58 110 40 10 solid @stone
museum_steps stair 16 22 70 50 0 rail @plaster
volcano_steps stair 11 50 104 22 26 post @brick
throne_steps stair 6 40 76 38 0 rail @gold
# bridges: tiles, width, arch, sideways, extras
stone_arch_bridge bridge 11 26 22 0 wall @stone
covered_bridge bridge 10 26 0 0 roof @plank
zigzag_bridge bridge 12 20 0 26 rail @plank
humpback_bridge bridge 9 24 34 0 wall @brick
see_through_bridge bridge 13 22 6 0 plain @glass
jungle_rope_bridge bridge 13 14 -9 0 rope @wood
speed_bridge bridge 12 24 0 0 boost @metal
snake_bridge bridge 15 18 0 40 plain @stone
lantern_bridge bridge 12 24 14 0 lamps @wood
gothic_bridge bridge 12 26 10 0 arches @stone
rail_bridge bridge 14 28 0 0 legs @metal
ice_bridge_span bridge 12 26 18 0 rail @ice
candy_cane_bridge bridge 11 20 26 0 lamps @candy
tightrope bridge 14 7 -6 0 rope @metal
golden_walk bridge 10 30 0 0 rail @gold
aqueduct bridge 14 18 0 0 wall @stone
wide_plaza_bridge bridge 8 52 0 0 rail @plaster
dragon_back_bridge bridge 13 22 30 24 plain @brick
moon_bridge bridge 9 18 46 0 rail @wood
marble_bridge bridge 12 28 16 0 arches @plaster
snow_tunnel_bridge bridge 10 26 8 0 roof @snow
steel_truss bridge 13 22 0 0 roof @metal
log_bridge bridge 9 11 0 0 plain @wood
river_bridge bridge 11 22 8 18 rope @plank
runway bridge 15 34 0 0 lamps @metal
catwalk_bridge bridge 14 12 0 0 rail @metal
s_curve_road bridge 14 26 0 34 boost @brick
rollercoaster_track bridge 15 16 38 0 boost @metal
cloud_bridge bridge 12 30 12 14 plain @snow
castle_causeway bridge 11 32 0 0 wall @brick
temple_walk bridge 12 30 0 0 arches @gold
hanging_garden_bridge bridge 11 24 -10 0 rail @wood
crystal_arch_bridge bridge 11 20 36 0 arches @glass
fishing_pier bridge 10 20 0 0 legs @plank
gangway bridge 7 14 -14 0 rope @plank
boulevard bridge 10 40 0 0 lamps @stone
serpent_walkway bridge 15 20 14 32 rail @metal
winter_boardwalk bridge 13 24 0 12 legs @snow
# rings around you: sides, radius, height, doorways, layers, extras
stone_circle ring 10 36 26 0 1 posts @stone
hexagon_fort ring 6 32 24 1 1 battle @brick
double_wall_fort ring 8 28 20 2 2 plain @stone
arena_wall ring 12 52 22 2 1 wave @brick
royal_crown_ring ring 10 32 24 2 1 alt @gold
spiked_ring ring 9 30 18 1 1 spikes @plank
tall_tipi ring 7 21 34 1 1 lean @plank
flower_fort ring 8 27 22 2 1 out @candy
round_tent ring 10 28 20 1 1 roof @plaster
window_fort ring 6 30 28 1 1 window @plank
triangle_fort ring 3 26 24 1 1 plain @metal
five_point_fort ring 5 30 22 1 2 plain @gold
stadium ring 12 40 14 3 3 step @plaster
bone_circle ring 9 30 30 0 1 posts @plaster
ice_ring_fort ring 12 34 20 3 1 plain @ice
conservatory_room ring 8 30 26 1 1 roof @glass
corral ring 10 44 12 1 1 plain @plank
crystal_garden ring 9 40 22 2 1 posts @glass
bastion ring 5 36 30 1 1 battle @stone
bamboo_ring ring 12 32 28 2 1 posts @wood
snow_ring_fort ring 9 28 15 1 1 battle @snow
barrier_petals ring 6 24 26 2 2 out @metal
fighting_pit ring 14 46 16 2 1 spikes @wood
garden_pavilion ring 6 26 26 3 1 roof @wood
botanic_house ring 6 34 24 2 1 window @glass
colosseum ring 14 48 30 4 1 window @plaster
onion_fort ring 7 24 16 1 3 plain @brick
lotus_wall ring 9 26 20 3 2 out @plaster
campfire_circle ring 8 34 9 2 1 plain @wood
yurt ring 12 27 21 1 1 roof @snow
square_yard ring 4 34 20 1 1 battle @plank
vault_room ring 4 24 28 1 1 roof @metal
gold_ring_wall ring 16 38 18 4 1 plain @gold
thorn_ring ring 11 33 20 1 1 spikes @metal
citadel_ring ring 6 34 26 1 2 battle @stone
picket_ring ring 10 30 11 1 1 posts @plank
wave_fort ring 11 30 22 1 1 wave @ice
candy_ring ring 9 34 20 2 1 alt @candy
tipi_village_wall ring 5 28 30 1 1 lean @wood
bowl_fort ring 10 25 18 1 1 out @stone
pentagon_base ring 5 32 22 1 1 window @metal
moat_wall ring 12 42 13 3 2 plain @brick
henge ring 12 44 34 4 1 plain @stone
prism_shelter ring 3 28 26 1 1 lean @glass
# walls in front: blocks, width, height, outline, lines, bend
saw_tooth_wall row 9 9 22 teeth 1 0 @metal
rising_wall row 8 10 26 up 1 0 @brick
falling_wall row 8 10 26 down 1 0 @stone
mountain_wall row 9 10 28 peak 1 0 @stone
valley_wall row 9 10 28 valley 1 0 @ice
wave_wall row 11 8 22 wave 1 0 @glass
pillar_row row 9 11 28 gap 1 0 @plaster
curved_wall row 9 11 24 flat 1 18 @brick
half_moon_wall row 11 10 26 flat 1 30 @stone
triple_wall row 6 12 18 flat 3 0 @plank
staggered_pillars row 8 12 26 gap 3 0 @stone
broken_wall row 9 10 24 rand 1 0 @brick
great_long_wall row 16 12 26 alt 1 0 @brick
organ_pipes row 10 6 34 peak 1 10 @metal
piano_key_wall row 12 6 20 alt 1 0 @plaster
city_skyline row 11 9 36 rand 1 0 @glass
double_fence row 10 9 13 alt 2 0 @plank
low_trench_line row 10 12 12 flat 2 0 @snow
shield_wall row 7 9 20 flat 1 14 @metal
tidal_wall row 11 10 24 wave 2 0 @ice
gold_bar_wall row 7 13 16 alt 2 0 @gold
slalom_posts row 7 16 22 gap 4 0 @wood
cracked_rampart row 10 11 20 rand 2 12 @stone
crocodile_teeth row 12 7 16 teeth 2 0 @plaster
crystal_ridge row 9 8 30 teeth 1 14 @glass
hedgehog_wall row 13 5 24 rand 1 20 @wood
candy_bar_wall row 6 12 24 flat 1 0 @candy
bookshelf_wall row 8 8 30 flat 1 0 @plank
castle_curtain row 10 11 30 alt 1 24 @stone
domino_row row 5 7 24 gap 5 0 @plaster
snowbank_ridge row 9 13 15 wave 1 16 @snow
standing_stones row 9 13 30 gap 1 22 @stone
barcode_wall row 15 4 26 gap 1 0 @metal
goal_posts row 3 22 28 gap 1 0 @metal
funnel_walls row 9 11 24 valley 2 26 @metal
# pads: layout, count, kind, step up, size, spacing
bounce_line pads line 5 bounce 0 20 34 @candy
bounce_ring pads ring 6 bounce 0 18 40 @candy
bounce_stairs pads line 4 bounce 14 20 36 @metal
turbo_lane pads line 8 boost 0 22 28 @metal
turbo_zigzag pads zig 6 boost 0 20 32 @metal
twin_turbo pads twin 8 boost 0 18 30 @gold
stepping_ring pads ring 8 flat 5 16 36 @stone
lily_pads pads seed 9 flat 0 18 30 @wood
floating_grid pads grid 9 flat 0 18 26 @glass
sky_grid pads grid 9 flat 6 18 27 @plaster
flying_vee pads vee 7 flat 4 16 28 @metal
spiral_pads pads spiral 12 flat 5 15 28 @gold
bouncing_spiral pads spiral 8 mixed 6 17 30 @candy
post_steps pads zig 7 post 6 13 26 @wood
post_circle pads ring 7 post 7 13 34 @stone
asteroid_field pads seed 11 flat 5 15 34 @stone
pogo_field pads seed 7 bounce 0 16 34 @metal
cloud_hop pads zig 8 flat 7 21 30 @snow
ninja_posts pads line 8 post 5 8 22 @plank
stone_lilies pads zig 7 flat 0 17 28 @plaster
rocket_strip pads line 5 boost 0 32 34 @gold
bounce_vee pads vee 5 bounce 5 18 32 @glass
crystal_ladder_pads pads line 9 flat 9 14 20 @glass
trampoline_park pads grid 6 bounce 0 23 28 @metal
crate_course pads zig 6 post 8 16 28 @plank
treetop_posts pads seed 8 post 14 15 32 @wood
speed_ring pads ring 7 boost 0 20 42 @metal
gold_islands pads spiral 9 flat 3 22 34 @gold
ice_floes pads seed 8 flat 0 24 32 @ice
hopscotch pads twin 10 flat 2 14 20 @plaster
twin_columns pads twin 8 post 9 14 30 @plaster
candy_islands pads vee 8 mixed 5 18 30 @candy
# arches: width, height, pieces, count, thickness
stone_archway arch 40 32 7 1 9 @stone
triumphal_arch arch 52 44 9 1 18 @plaster
rainbow_arch arch 70 46 11 1 6 @candy
rib_cage arch 34 30 8 6 5 @plaster
gate_row arch 38 34 6 3 8 @brick
dragon_gate arch 46 52 5 1 12 @gold
ice_arches arch 44 28 9 2 10 @ice
hoop_tunnel arch 36 38 10 5 4 @metal
crystal_gate arch 32 48 4 1 10 @glass
wide_arch arch 86 34 11 1 12 @brick
snow_arch_run arch 34 26 7 4 12 @snow
barrel_hoops arch 42 36 8 3 5 @wood
# models: x,y,z,w,h,d in tenths, m also mirrors
big_throne obj 0,0,0,16,8,14;0,8,6,16,26,3;m7,8,-1,3,6,11 @gold
giant_couch obj 0,0,0,38,8,14;0,8,6,38,13,4;m18,8,0,4,6,14
dinner_table obj 0,12,0,34,3,20;m14,0,7,3,12,3;m14,0,-7,3,12,3 @wood
giant_chair obj 0,14,0,18,3,18;m7,0,7,3,14,3;m7,0,-7,3,14,3;0,17,8,18,24,3 @wood
stacked_beds obj m11,0,14,2,30,2;m11,0,-14,2,30,2;0,7,0,24,4,30;0,24,0,24,4,30 @plank
concert_piano obj 0,12,0,24,8,20;0,14,-13,24,3,6;m10,0,7,3,12,3;0,0,-6,3,12,3;0,20,6,24,14,2 @wood
wishing_well obj m9,0,0,3,10,20;0,0,9,16,10,3;0,0,-9,16,10,3;m9,10,0,2,18,2;0,28,0,26,3,18 @stone
market_stall obj 0,0,-6,30,10,6;m14,0,-8,2,26,2;m14,0,8,2,26,2;0,26,0,34,3,24 @plank
corner_call_box obj m6,0,0,2,26,14;0,0,6,12,26,2;0,26,0,16,4,16 @metal
parked_car obj 0,3,0,20,8,42;0,11,3,18,8,20;m10,0,13,3,7,7;m10,0,-13,3,7,7 @metal
parked_school_bus obj 0,4,0,24,24,60;m12,0,20,3,8,8;m12,0,-20,3,8,8;0,4,-33,22,11,8 @gold
fishing_dinghy obj 0,0,0,18,5,40;m10,5,0,3,8,38;0,5,20,18,10,3;0,5,-21,10,8,4;0,5,2,3,34,3 @wood
parked_locomotive obj 0,4,8,18,14,34;0,4,-14,22,26,14;0,18,18,6,12,6;m10,0,16,3,8,8;m10,0,2,3,8,8 @metal
launchpad_rocket obj 0,6,0,14,40,14;0,46,0,9,10,9;m11,0,0,8,14,3;0,0,11,3,14,8;0,0,-11,3,14,8 @metal
robot_colossus obj m6,0,0,7,16,8;0,16,0,24,20,12;m16,14,0,6,22,8;0,36,0,12,11,11 @metal
sphinx_statue obj 0,0,6,18,14,34;m8,0,-15,6,7,16;0,14,-10,14,16,12;0,14,-7,22,14,5 @plaster
giraffe_statue obj m5,0,10,4,22,4;m5,0,-8,4,22,4;0,22,1,14,13,26;0,33,-13,6,30,6;0,61,-17,8,7,14 @gold
elephant_statue obj m7,0,10,7,14,7;m7,0,-9,7,14,7;0,14,1,24,20,32;0,20,-19,16,16,12;0,2,-26,5,22,5;m13,20,-17,10,15,2 @stone
horse_statue obj m5,0,9,4,16,4;m5,0,-9,4,16,4;0,16,0,13,12,28;0,24,-14,7,18,8;0,38,-19,7,8,15 @wood
turtle_statue obj 0,3,0,30,6,34;0,9,0,24,6,27;0,15,0,15,5,17;0,2,-21,9,8,10;m14,0,12,8,5,8;m14,0,-12,8,5,8 @stone
whale_statue obj 0,0,0,26,18,46;0,4,28,12,8,12;0,8,37,30,4,10;m17,3,-6,10,3,12;0,18,-12,4,12,4 @ice
giant_boot obj 0,0,-8,14,10,30;0,10,2,14,24,12;0,34,2,17,5,15 @wood
giant_teacup obj m11,0,0,3,18,18;0,0,10,22,18,3;0,0,-10,22,18,3;0,0,0,20,3,18;18,6,0,10,3,4;22,6,0,3,10,4;18,14,0,10,3,4 @plaster
giant_hammer_statue obj 0,0,0,8,40,8;0,40,0,34,18,18 @metal
cannon_statue obj 0,8,-6,10,10,40;m8,0,4,3,16,16;0,0,8,16,8,8 @metal
pirate_chest obj 0,0,0,30,14,18;0,14,3,30,8,12;0,10,-10,5,8,2 @gold
giant_snow_globe obj 0,0,0,24,8,24;0,8,0,20,20,20;0,28,0,12,5,12 @glass
wind_mill obj 0,0,0,18,40,18;0,33,-12,5,5,6;0,16,-15,5,40,2;0,33,-15,40,5,2 @plaster
castle_gatehouse obj m16,0,0,14,40,16;0,26,0,20,14,12;m12,40,0,5,6,16;m20,40,0,5,6,16 @stone
bus_shelter obj 0,0,8,36,24,2;m17,0,0,2,24,16;0,24,0,38,3,20;0,0,4,26,7,6 @glass
park_picnic_bench obj 0,11,0,36,3,14;m12,0,0,3,11,12;0,6,13,36,2,6;0,6,-13,36,2,6;m12,0,13,3,6,4;m12,0,-13,3,6,4
photo_frame obj 0,0,0,36,5,4;0,31,0,36,5,4;m16,5,0,5,26,4 @gold
stage_with_speakers obj 0,0,0,60,8,30;m24,8,6,11,24,11;0,8,13,34,26,2 @plank
skate_bowl obj m17,0,0,8,14,40;m12,0,0,4,7,40;0,0,18,20,14,6
wrecked_plane obj 0,2,0,12,12,54;m22,6,-2,32,3,14;0,14,24,3,16,8;m9,10,24,14,2,7 @metal
donut_ring obj 0,0,0,16,8,8;m11,5,0,9,11,8;m15,14,0,8,14,8;m11,26,0,9,11,8;0,34,0,16,8,8 @candy
gravestones obj 0,0,0,10,17,4;m19,0,6,10,13,4;m10,0,16,9,19,4;0,17,0,6,4,4 @stone
playground_frame obj m18,0,0,3,30,3;0,30,0,40,3,3;m7,4,0,1,26,1;0,4,0,16,2,7;m18,0,9,3,18,3 @metal
giant_domino obj 0,0,0,20,40,6;0,0,16,20,40,6;0,0,32,20,40,6 @plaster
`;
