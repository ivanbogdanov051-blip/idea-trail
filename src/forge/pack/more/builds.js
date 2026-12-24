// More builds: another set of pictures, words made of blocks, five new generators (word dome pyr frame slide tree) and more of the first nine.
export const MORE_ICONS = `big_hammer FEFEFE1010101010|big_axe 70F8FCFE7C181818|trophy_cup FFBDBD7E3C18187E|coffee_mug FCFFFDFDFFFCFC|teapot_shape 183C7DFFFE7E3C|old_tv 4224FF818181FF|photo_camera 30FFC3DBDBC3FF|flip_phone 7E424242427E667E|game_controller 3C7EDBFFDBE7C3|bow_tie C3E7FFFFE7C3|magician_top_hat 3C3C3C3C3CFFFF|rain_boot F0F0F0F0FCFFFF|birthday_candle 1038103838387C|lighthouse_shape 183C183C3C3C7EFF|dutch_windmill C3663C3C7E3C3C3C|puppy_face 81C3FFDBFFE77E3C|elephant_shape 7CFEFFFDFD6D6C|tortoise 3C7EFEFFFF5A5A|garden_snail 38445A4B7FFF|happy_crab 81C37EDBFF7EA5|spouting_whale 0A043C7EDFFF7E|wise_owl 81FFDBDBFF7E3C24|tree_frog 66FFDBFFC37E66|piggy_face 427EFFDBE7DB7E|desert_cactus 181BDBDBFF7E1818|spring_tulip 5A7E7E3C185A3C18|lucky_clover 66FF7E3C7EFF6618|mountain_peak 10387CFEFFFF|ocean_wave 1C3E63E1C3FFFF|palm_tree 367FC9080808083E|thunder_cloud 3C7EFFFF1830180C|ringed_planet 3D7EFEFF7F7EBC|flying_saucer 183C7EFFFF2442|battle_tank 183F38FEFFDB7E|school_bus FF9999FFFFFF66|steam_engine 4E4AFAFFFFFF66|rescue_helicopter FF183D5FFD3C7E|camping_tent 183C7E66C3C3|castle_gate DBFFFF7EE7E7E7|open_doorway 7EC3C3C3C7C3C3C3|chess_pawn 183C3C183C3C7EFF|chess_knight 183C7EEE1E3E7EFF|chess_rook DBFF7E3C3C7EFF|ace_of_spades 183C7EFFFF5A183C|ace_of_clubs 183C18DBFFDB183C|peace_symbol 3C5A9999BDDB7E3C|wifi_symbol 7EC33C660018|play_button C0F0FCFFFCF0C0|pause_button E7E7E7E7E7E7|kitchen_clock 183C7EEFE7FF7E3C|light_bulb 3C7EFFFF7E3C183C|horseshoe_magnet E7A5E7E7E7FF7E3C|detective_lens 78CC84CC780C0603|paper_scissors C3663C183CDBDB66|big_wrench 66667E3C18181818|ripe_banana 03060E1E3CF870|strawberry_shape 5A3CFFDBFF6E3C18|giant_donut 3C7EFFE7E7FF7E3C|cupcake_shape 183C7EFF7E7E3C|wrapped_candy 81DBFFFFDB81|lollipop_shape 3C7EDBFF7E3C1818|fried_egg 3C7EE7C3E77F3E|santa_hat 061E3E7E7CFFFF|striped_cane 3C666606060606|christmas_stocking FEFE7C7C7E7F7F3E|gingerbread_man 3C3C18FF3C3C6666|snow_angel 1818DBFF7E3C7E`;
const WORDS = 'go yes no wow lol hi bye boo pow zap bam ouch help love home cool epic haha wait run jump win king hero snow fire ice star oops nope moo meow woof ha team ping pong duck cake'.split(' ').map((w) => `${w}_sign word ${w} @${{ snow: 'snow', ice: 'ice', fire: 'brick', king: 'gold', win: 'gold', star: 'gold', love: 'candy', cake: 'candy', moo: 'plank', home: 'wood', cool: 'ice' }[w] || 'plaster'}`).join('\n');
export default MORE_ICONS.split('|').map((x) => `${x.split(' ')[0]}_wall pix ${x.split(' ')[0]}`).join('\n') + '\n' + WORDS + `
# domes over you: sides, radius, rows, doorways, kind
snow_brick_igloo dome 10 34 5 1 full @snow
glass_observatory dome 12 38 6 2 full @glass
jungle_gym_dome dome 8 36 5 2 bars @metal
golden_cupola dome 10 30 4 2 full @gold
beehive_hut dome 9 30 6 2 full @wood
half_dome_stage dome 12 40 5 0 half @plaster
ice_grotto dome 8 32 4 1 half @ice
brick_oven_dome dome 8 30 4 1 full @brick
bird_cage_dome dome 14 30 6 2 bars @gold
candy_dome dome 10 32 5 2 full @candy
greenhouse_dome dome 12 42 4 3 bars @glass
stone_beehive dome 7 28 6 1 full @stone
band_shell dome 14 46 4 0 half @plank
turtle_shell_dome dome 6 34 3 2 full @brick
# stepped pyramids: sides, radius, levels, step height, top
aztec_temple pyr 4 40 6 42 altar @stone
sand_ziggurat pyr 4 46 5 45 none @brick
wedding_cake_steps pyr 16 36 4 60 flag @plaster
frozen_pyramid pyr 4 34 7 38 orb @ice
hexagon_steps pyr 6 38 5 40 none @metal
golden_podium pyr 8 28 3 50 none @gold
candy_pyramid pyr 4 32 6 40 flag @candy
snow_mound pyr 16 40 5 34 flag @snow
crystal_ziggurat pyr 6 32 6 44 orb @glass
wooden_bandstand pyr 8 40 2 40 posts @plank
temple_mount pyr 4 44 4 48 posts @stone
winners_podium pyr 4 20 3 44 flag @gold
log_pile pyr 4 26 5 46 none @wood
octagon_shrine pyr 8 34 4 46 altar @plaster
# scaffolds with a ladder: posts a side, floors, width, floor height, kind
builders_scaffold frame 2 3 30 26 rail @metal
watch_platform frame 2 1 28 42 rail @wood
bunk_tower frame 2 4 24 20 plain @plank
parking_garage frame 3 2 52 28 rail @stone
glass_shelves frame 2 3 34 24 plain @glass
hunting_stand frame 2 1 20 34 roof @wood
market_stall frame 2 1 32 24 roof @candy
lifeguard_post frame 2 1 22 26 roof @plank
bamboo_scaffold frame 3 3 40 25 plain @wood
display_rack frame 2 5 22 17 plain @metal
rooftop_terrace frame 3 1 48 32 rail @brick
stilt_house frame 2 2 32 27 roof @plank
golden_pavilion frame 2 2 38 30 roof @gold
ice_shelves frame 2 3 30 22 plain @ice
spectator_stand frame 3 2 44 22 plain @plank
bell_frame frame 2 1 24 48 roof @brick
# slides: pieces, width, start height, curve, kind. Climb the ladder, then slide down
water_park_slide slide 12 18 52 14 rail @glass
helter_skelter_slide slide 16 16 60 40 rail @plank
fire_pole_slide slide 7 14 46 0 plain @metal
ice_luge slide 14 17 40 10 rail @ice
snow_chute slide 12 26 44 0 plain @snow
golden_slide slide 10 16 42 -16 rail @gold
wide_ramp_slide slide 9 34 32 0 plain @plaster
dizzy_slide slide 18 15 66 -36 rail @metal
barn_hay_slide slide 8 22 36 0 plain @wood
escape_chute slide 10 18 58 0 rail @brick
toboggan_run slide 16 22 48 18 rail @plank
dragon_back_slide slide 12 20 46 24 plain @stone
# trees: trunk height, crown width, layers, kind
old_oak_tree tree 26 44 3 round @wood
christmas_tree_build tree 10 38 6 cone @wood
giant_mushroom_tree tree 24 46 1 cap @plaster
candy_floss_tree tree 22 34 3 round @candy
umbrella_acacia tree 32 56 2 flat @wood
bonsai_giant tree 14 40 3 steps @wood
ice_crystal_tree tree 16 28 5 cone @ice
golden_tree tree 22 36 3 round @gold
snowy_pine tree 12 32 7 cone @snow
weeping_willow_tree tree 28 44 2 droop @wood
lollipop_tree tree 24 22 2 round @candy
metal_palm tree 38 40 1 droop @metal
toadstool_house_tree tree 20 38 2 cap @brick
baobab_tree tree 34 38 1 flat @wood
cube_tree tree 20 32 1 steps @plank
tall_spruce tree 14 26 9 cone @wood
# more towers
clock_tower_build tower 4 12 72 1 4 spire 0 @brick
chess_rook_tower tower 8 14 42 1 3 battle 0 @plaster
rocket_gantry tower 4 10 66 0 5 mast 0 @metal
windmill_tower tower 8 15 50 3 3 cross 0 @plank
snow_spire tower 6 10 48 4 4 orb 0 @snow
candy_tower tower 6 12 44 0 5 disc 0 @candy
trampoline_tower tower 4 13 38 0 2 bounce 0 @metal
obsidian_obelisk tower 4 8 64 5 1 none 0 @glass
pagoda_tower tower 4 16 56 4 4 roof 0 @wood
elevator_tower tower 4 14 70 0 5 posts 1 @metal
lookout_lift tower 8 13 52 0 3 canopy 1 @plank
crown_tower tower 6 13 46 2 3 crown 0 @gold
# more stairs
marble_entrance_stairs stair 10 28 80 60 0 solid @plaster
fire_escape_stairs stair 16 38 52 18 0 rail @metal
stepping_clouds stair 9 55 150 20 6 float @snow
tree_house_steps stair 12 42 70 16 30 post @wood
crystal_stairway stair 16 34 72 24 -12 float @glass
castle_stairs stair 18 32 54 36 0 solid @stone
piano_key_stairs stair 13 26 60 30 8 split @plaster
ice_staircase stair 12 36 70 30 -20 solid @ice
golden_stairway stair 15 34 60 40 0 rail @gold
dizzy_drop_stairs stair 14 46 90 14 -34 float @brick
# more bridges
frozen_bridge bridge 13 24 10 0 wall @ice
golden_gate bridge 14 28 8 0 arches @gold
snake_bridge bridge 16 20 4 34 plain @plank
plank_over_troubled_water bridge 12 9 0 0 plain @wood
lantern_bridge bridge 13 24 12 0 lamps @wood
boost_snake bridge 14 22 0 30 boost @metal
trestle_bridge bridge 14 22 0 0 legs @plank
snowy_covered_bridge bridge 9 28 8 0 roof @snow
sagging_vine_bridge bridge 15 15 -14 0 rope @wood
castle_drawbridge bridge 8 34 0 0 wall @plank
skyscraper_beam bridge 16 7 0 0 legs @metal
# more rings
ice_stockade ring 14 34 22 1 1 posts @ice
candy_corral ring 9 38 14 2 1 wave @candy
fairy_ring ring 12 40 10 3 1 alt @plaster
maze_of_two_walls ring 8 24 24 1 3 plain @brick
glass_atrium ring 10 34 34 2 1 window @glass
thorn_ring ring 11 32 18 1 1 spikes @wood
colosseum ring 12 40 30 2 2 step @stone
snow_corral ring 8 44 16 2 1 battle @snow
satellite_dish_ring ring 10 30 26 2 1 out @metal
golden_fence ring 16 42 14 3 1 posts @gold
garden_gazebo ring 6 26 26 2 1 roof @plaster
flower_petal_ring ring 7 30 24 2 1 out @candy
totem_circle ring 6 38 34 2 1 posts @wood
storm_shelter_ring ring 6 26 22 1 1 roof @brick
# more walls
piano_key_wall row 14 6 20 alt 1 0 @plaster
crumbling_wall row 11 9 24 rand 1 0 @brick
double_ice_wall row 7 12 26 flat 2 0 @ice
bent_shield_wall row 9 9 24 flat 1 18 @metal
organ_pipes row 13 5 32 valley 1 0 @gold
snow_ridge row 8 13 18 wave 2 0 @snow
triple_hurdles row 5 16 8 flat 3 0 @plank
stadium_wall row 13 9 22 peak 1 22 @plaster
hedge_rows row 9 10 14 flat 3 0 @wood
glass_stairs_wall row 10 8 30 up 2 0 @glass
curved_candy_wall row 12 7 20 wave 1 26 @candy
# more pads
bounce_zigzag pads zig 7 bounce 0 18 40 @candy
sky_bounce_spiral pads spiral 7 bounce 10 18 34 @gold
boost_ring pads ring 9 boost 0 20 44 @metal
lily_pads pads seed 9 flat 2 17 34 @wood
floating_islands pads line 6 flat 12 26 42 @stone
piston_posts pads zig 7 post 6 15 32 @metal
mixed_nuts_pads pads vee 7 mixed 0 18 34 @plank
bounce_grid pads grid 9 bounce 0 17 30 @metal
snow_steps_pads pads twin 8 flat 9 16 28 @snow
boost_vee pads vee 7 boost 0 20 32 @gold
crystal_posts pads ring 7 post 4 14 38 @glass
hopscotch pads grid 9 flat 1 13 18 @plaster
# more arches
whale_bones arch 48 40 8 5 4 @plaster
neon_tunnel arch 36 34 8 7 6 @metal
stone_moon_gate arch 34 42 10 1 11 @stone
snow_arch arch 50 34 7 2 14 @snow
candy_cane_arch arch 38 40 9 3 5 @candy
golden_archway arch 42 46 9 2 9 @gold
glass_tunnel arch 40 32 10 5 12 @glass
wooden_hoops arch 32 36 7 4 4 @wood
# more models
bumper_car_build obj 0,3,0,18,6,24;0,9,-6,14,4,8;0,9,5,14,9,3;m7,0,8,3,4,5;m7,0,-8,3,4,5 @metal
giant_table_lamp obj 0,0,0,12,3,12;0,3,0,3,22,3;0,25,0,18,12,18 @gold
bathtub_build obj 0,3,0,34,3,18;0,6,8,34,9,2;0,6,-8,34,9,2;m16,6,0,2,9,14;m13,0,6,3,3,3;m13,0,-6,3,3,3 @plaster
fire_place_build obj m12,0,0,6,22,10;0,22,0,34,5,12;0,27,1,16,24,8;0,0,3,18,3,3 @brick
picnic_table_build obj 0,14,0,36,3,16;m12,0,0,3,14,12;0,7,14,36,3,6;0,7,-14,36,3,6 @plank
wishing_fountain obj 0,0,0,34,4,34;0,4,16,34,5,3;0,4,-16,34,5,3;m16,4,0,3,5,29;0,4,0,5,18,5;0,22,0,16,3,16 @stone
rowing_boat_build obj 0,2,0,14,3,36;m7,4,0,2,8,34;0,4,17,13,9,2;0,4,-17,13,9,2;0,8,2,13,2,4 @plank
treasure_chest_build obj 0,0,0,24,12,16;0,12,0,24,5,16;0,17,0,22,3,12;0,9,-9,4,5,2 @gold
grandfather_clock_build obj 0,0,0,14,6,10;0,6,0,10,26,8;0,32,0,14,13,10;0,45,0,8,4,6 @wood
seesaw_build obj 0,0,0,8,9,8;0,9,0,8,2,50;0,11,22,8,5,2;0,11,-22,8,5,2 @candy
swing_set_build obj m22,0,6,3,34,3;m22,0,-6,3,34,3;0,34,0,48,3,3;m9,8,0,10,2,6 @metal
park_bench_build obj 0,8,0,32,3,10;m13,0,0,3,8,9;0,13,5,32,4,2;0,19,5,32,4,2 @wood
snow_plough_build obj 0,4,0,18,12,28;0,16,4,16,12,12;0,0,-19,28,14,3;m9,0,8,4,8,8;m9,0,-8,4,8,8 @metal
giant_robot_build obj m6,0,0,7,20,8;0,20,0,24,22,12;m16,18,0,6,22,7;0,42,0,14,12,11;m3,54,0,1,6,1 @metal
telephone_box_build obj 0,0,0,16,3,16;m7,3,7,2,34,2;m7,3,-7,2,34,2;0,3,7,12,34,1;0,37,0,17,6,17 @brick
market_cart_build obj 0,10,0,30,4,16;m16,3,0,2,14,14;m13,14,7,2,16,2;m13,14,-7,2,16,2;0,30,0,34,3,22 @plank
pirate_ship_build obj 0,0,0,20,10,52;0,10,-22,20,10,10;0,10,20,20,7,12;0,10,0,4,46,4;0,26,1,30,20,2;0,50,0,8,4,8 @wood
ice_throne_build obj 0,0,0,24,4,20;0,4,1,18,9,14;0,13,7,20,26,4;m9,13,0,4,8,12;m9,39,7,3,9,3;0,39,7,4,14,3 @ice
snow_plane_build obj 0,8,0,9,9,46;0,12,-6,60,2,12;0,17,19,3,13,8;0,14,20,22,2,6;0,0,-14,3,8,3 @snow
drum_kit_build obj 0,0,0,18,18,12;m16,10,3,11,8,11;m19,0,-4,3,24,3;m19,24,-4,14,2,14 @candy
skateboard_build obj 0,5,0,14,2,46;0,7,24,14,5,3;0,7,-24,14,5,3;m5,0,14,4,5,5;m5,0,-14,4,5,5 @plank
castle_oven_build obj 0,0,0,30,8,24;m13,8,0,4,14,24;0,8,11,22,14,3;0,22,0,30,5,24;0,27,6,8,20,8 @brick
giant_anvil_build obj 0,0,0,22,6,14;0,6,0,10,8,8;0,14,0,34,10,14;m20,17,0,8,5,8 @metal
totem_dog_build obj m5,0,8,4,12,4;m5,0,-8,4,12,4;0,12,0,14,10,24;0,20,-14,12,12,12;0,22,-22,6,5,6;m4,32,-13,3,5,3;0,20,14,3,10,3 @stone
polar_bear_statue obj m7,0,10,6,14,7;m7,0,-10,6,14,7;0,14,0,22,18,34;0,22,-22,14,13,13;0,23,-30,8,7,6;m5,35,-20,4,4,3 @snow
snow_fort_dome dome 8 38 5 2 bars @snow
circus_tent_dome dome 12 36 3 2 full @candy
stone_step_circle pyr 8 48 3 36 posts @stone
sugar_cube_steps pyr 4 30 5 50 orb @candy
fire_watch_frame frame 2 2 24 34 rail @wood
castle_scaffold frame 3 2 36 30 rail @stone
glass_spiral_slide slide 20 15 62 34 rail @glass
snowball_tree tree 18 30 3 round @snow
crystal_palm tree 32 38 1 droop @glass
giant_toaster_build obj 0,3,0,26,18,14;0,21,4,20,3,2;0,21,-4,20,3,2;m9,24,0,6,8,3;0,12,-8,3,4,3 @metal
steam_boiler_build obj 0,4,0,18,20,18;0,24,0,8,16,8;m10,10,0,3,8,8;0,0,0,22,4,22 @metal
beach_hut_build obj m14,0,0,2,20,28;0,0,13,28,20,2;0,20,0,32,2,32;0,22,0,22,4,22;0,26,0,10,4,10 @plank
giant_gift_build obj 0,0,0,24,20,24;0,20,0,26,4,26;0,0,0,5,25,27;m5,25,0,8,5,4 @candy
stone_table_build obj m13,0,0,6,16,20;0,16,0,40,5,24 @stone
barber_chair_build obj 0,0,0,14,3,14;0,3,0,4,7,4;0,10,0,16,4,16;0,14,8,16,20,3;m8,14,0,3,6,12 @metal
sand_bag_wall row 8 11 11 rand 2 14 @plank
broken_columns row 7 15 26 rand 1 0 @plaster
ladder_of_pads pads line 8 flat 8 15 24 @glass
candy_bounce_steps pads spiral 6 post 9 17 36 @candy
`;
