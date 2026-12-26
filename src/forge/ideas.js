// Ready-made ideas for the Attack Forge, one per line, grouped by theme.
// tests/ideas.test.mjs checks that every line is understood and that no two of them play the same.
import { FEAT_SETS } from './feat-ideas.js';
import { MORE_SETS } from './more-ideas.js';
const SETS = {
  'Winter and New Year': `
throw a christmas tree that explodes into party sparks
rain 12 icicles and freeze anyone below
snowball machine gun that slows
turn into a snow bear for 6 seconds
summon 4 snowmen that throw snowballs
ride a santa sleigh with a party trail
leap and drop 5 gifts that explode while I fly
candy cane whip that pulls enemies in
swing a giant candy cane and knock them back
avalanche wave that slows everyone
ice wall then push it away with a gust
10 fireworks in all directions
hold to charge a huge snowball and release
snowboard with an ice trail
when I get hit burst into snow and slow them
every 3 seconds launch a homing firework
orbit 6 ornaments around me
throw a midnight clock that slows time
summon 2 reindeer that stampede
breathe a blizzard that freezes everyone
slide on ice and leave spikes behind
ground pound with ice spikes in all directions
jingle bell that rings with a stun blast
throw 3 bouncing christmas puddings
snow globe shield that protects me
teleport in a puff of snow
champagne bottle that shoots a party beam
drop an igloo from the sky
drop 3 icebergs from the sky
summon 5 elves with candy
santa sack swing that launches them up
roll like a snowball and grow big
frozen fish slap that makes slippery
throw a yule log that burns the floor
plant 4 gift traps that explode
polar express train dash that knocks everyone over
sparkler wand that shoots 8 light stars
ice skates that boost speed always and leave frost
countdown then a big bang of confetti
throw 5 gingerbread men that chase enemies
hot chocolate geyser pool that burns
backflip and throw 3 snowflakes
penguin army that slides at enemies
wrap enemies in garland and root them
ice dragon that breathes frost
mistletoe that charms and confuses them
north pole spear thrust that freezes
snow plow truck that pushes everyone
ice tornado that pulls people in
new year rocket ride through the sky`,
  'Fire and lava': `
wall of flames that burns
throw a fire bottle that leaves a fire pool
lava wave along the ground
fire whip that pulls and burns
phoenix wings flight with a fire trail
spit 10 embers in a spread
flaming uppercut that launches them up
drop a volcano rock from the sky
summon a fire golem
lava pool under my enemies
dash through and explode in fire at the end
burning aura always on
hold to charge a fire explosion and release
throw 3 homing fireballs
flaming hammer smash with a lava wave
orbit 5 fireballs around me
meteor strike dive with an explosion
flamethrower that melts everything
fire bow that shoots 5 arrows
hellhound pack that burns
boomerang of fire that comes back
roll in flames and leave a burning trail
fire breath while I fly
lava trap that erupts
candle that shoots a tiny homing flame
jump out of a volcano and rain lava rocks
flaming chainsaw grind
sun drop from the sky
burning footsteps and speed boost
every 4 seconds a ring of fire bursts out
fire shield that burns attackers
spinning flaming nunchucks
a bouncing fireball that never stops
fire tornado that sucks enemies in
flaming katana combo then a fire crescent
when I jump leave a fire explosion
at low health become a fire giant
two flaming axes thrown at once
lava dragon ride
fire snakes that hunt
barbecue fork stab that roasts
red hot frying pan smack
throw a lantern that starts a wildfire field
burning car crash
piano on fire from the sky
fire claws that rip
chain of fire jumping between enemies
volcano geyser that launches people up
kick a flaming football
backward dash that leaves a wall of fire`,
  'Storm, wind and water': `
chain lightning that stuns
tidal wave that sweeps everyone away
thunder clap that stuns around me
ride a storm cloud and drop lightning
3 homing lightning spears
water cannon that pushes back
wind dash with a gust at the end
tornado that lifts enemies up
25 lightning strikes in a storm
electric net trap that shocks
trident that shoots a water beam
hurricane field that slows
lightning teleport then a thunder nova
tesla coil turret
rain 15 fish from the sky
whirlpool that pulls them in
wind slash waves that pierce
throw a water balloon that makes it slippery
electric eel whip
thunder hammer smash that calls down lightning
fly on the wind and push enemies away
bubble trap that holds them in place
sharks that jump out of the water
lightning claws dash
leap up and strike down with thunder
static aura that shocks people who touch me
hold to charge a lightning bolt sniper shot
fan that blows a huge gale
float with an umbrella shield
orbit 4 water orbs
every 5 seconds lightning strikes
electric guitar chain attack
wave surf ride on a surfboard
pirate ship that crashes through
anchor throw that pulls them in
surf down a huge wave then burst into bubbles
steam breath that blinds
squall push then dash back
thunderbird that shoots lightning
jellyfish that sting and stun
ice cold water spray that freezes
lightning speed boost
wind up a lightning punch
flood wave then chain lightning
harpoon gun that pulls enemies
octopus arms that grab
air punch shockwave
bouncing ball lightning
flying dolphin missiles
rain cloud that heals me`,
  'Blades': `
katana dash that cuts through and bleeds
throw 7 daggers in a fan
spinning sword whirlwind
giant scissors cut
sword that shoots a light crescent
giant scythe that steals life in a wide slash
shadow blade backstab after a teleport
rain of 20 swords from the sky
two boomerang swords that return
greatsword slam that cracks the ground
poison dagger stab
ice rapier thrust that freezes
lightsaber spin that burns
orbit 8 knives around me
wall of swords
leap with a downward sword strike
claws that slash and heal me
throw a homing axe
crystal sword that shatters into shards
saw blade that bounces off walls
chainsaw dash
halberd spin that knocks everyone back
sword uppercut then a slam
blood scythe wave
flying swords that chase enemies
hold to charge a wind katana slash
spear rush that pierces
trident throw with lightning
whip blade that pulls
bamboo sword bonk that stuns
time blade that slows
swordfish slap
golden sword that blinds
throw 5 glass daggers
pirate cutlass and a pistol shot
axe tornado
machete that weakens armor
gravity greatsword that pulls enemies in
plasma katana with an energy wave
thorn sword that roots
bouncing shurikens that poison
5 ninja stars while I backflip
a giant butter knife
bone sword that summons skeletons
rainbow sword with a confetti burst
sword aura always spinning around me
when I get hit slash everyone around me
every punch throws a dagger
roll then stab with a frozen knife
invisible then stab with a critical dagger`,
  'Heavy hitters': `
giant hammer that shrinks people
wrecking ball swing
anvil drop from the sky
rocket hammer that launches me into a leap
boxing glove punch that sends them flying
frying pan uppercut
stone fist slam with an earth wave
hold to charge a mace and release a shockwave
throw a boulder that splits
hammer throw that comes back
ice hammer that freezes
candy hammer bonk that slows
pickaxe that breaks the ground open
baseball bat home run
golf club swing that shoots a ball
dumbbell throw
church bell drop that stuns
punch barrage with lightning
kick that launches a rock
giant shovel uppercut that throws people up
wrench smash and build a turret
ancient pillar that falls on them
drop 2 castles from the sky
elephant stomp
gravity hammer that pulls then smashes
spinning flail that drains life
high leap then a hammer smash and a shockwave
headbutt dash that stuns
sumo push
gorilla that throws rocks
spiked club that bleeds
hammer rain
earthquake that knocks everyone down
steel ball that rolls over people
guitar smash with a sound wave
toilet smash that splashes water
kung fu kick combo with wind
meteor punch dive
brass knuckles with fire
throw a refrigerator that freezes
door bash that blocks attacks
piano hammer
giant fist from the sky
crowbar that weakens
telephone pole swing
shield charge that bashes
stomp that raises a wall
concrete block trap
tree trunk swing that sweeps everyone
nunchucks that shock`,
  'Shots and explosives': `
grenade that sticks and explodes
dash backward and fire off a shotgun
8 homing missiles
minigun that shoots coins
sniper shot that pierces
cluster bomb that splits
sticky mine that slows
bazooka that shoots chickens
time bomb that freezes time
rocket that I ride and crash
crossbow that shoots 3 poison arrows
plasma rifle beam
bouncing grenade that shocks
pistol shot that marks and weakens
drop bombs while flying in a plane
cannon that shoots an anchor
nuke that takes long to recharge
firework bazooka
glue gun that roots
smoke bomb then vanish
paintball gun that blinds
ice grenade that leaves a frozen pool
water pistol that makes slippery
slingshot with a homing rock
dynamite dash that explodes behind me
flare gun that calls an airstrike
laser pistol with a purple beam
acid grenade that melts armor
gravity grenade that pulls people in
candy cannon that shoots gumballs
bullets in all directions
leap and shoot a shotgun while I fly
exploding arrows
machine gun that shoots bees
throw 4 landmines
drones that shoot lasers
snowball mortar
hold to charge a railgun
bouncing bullets
nail gun that pins them down
exploding barrel throw
rockets when I get hit
spike grenade that bleeds
tank that shoots
torpedo shark
potato gun rapid fire
explosion that heals me
sound grenade that confuses
magic missiles that never miss
carpet bomb in a line of fire`,
  'Food fight': `
throw a pizza that comes back
rain 20 donuts
spaghetti whip that ties them up
chili pepper breath
giant burger drop
banana peel trap that slips
throw a bowl of hot soup that blinds
popcorn burst in every direction
bread sword slap
cheese wheel that rolls over people
exploding watermelon
ice cream cannon that freezes
egg minigun
cake wall
flying cupcakes that chase
throw 6 tomatoes in a spread
coffee speed boost
ketchup spray that makes slippery
giant meatball bounce
corn rocket
drink a potion and grow giant
honey trap that sticks
soda bottle rocket leap
chocolate wave that slows
hot sauce fire trail
gummy bears that fight for me
taco boomerang
lollipop smash that stuns
jelly bounce shield
sushi shuriken volley
pumpkin bomb
milkshake tornado
rolling pin whack with a flour cloud that blinds
cotton candy cloud that slows
eat a cake and heal
fork stab that steals life
carrot spear throw
pineapple grenade
sausage nunchucks
lemon acid spray
onion gas that blinds
marshmallow armor
pancakes orbit around me
hold to charge a mega burger throw
bacon whip that burns
cookie shield that slows and heals
tea kettle steam blast
mushroom that shrinks enemies
soda bottle that confuses
candy rain that heals`,
  'Beasts': `
summon a pack of 5 wolves
turn into a dragon
bee swarm that poisons
giant spider that shoots webs
rain 7 sharks with a tornado
summon a kraken
ride an elephant that stomps
throw cats that scratch
bats that drain life
eagle dive that grabs
turn into a bull and charge
snake that spits poison
chicken army
polar bear that roars and stuns
monkey that throws bananas
crab claws that pinch
frog leap with a tongue whip
scorpion sting that poisons and slows
turtle shell shield
horse charge dash
butterfly swarm that heals
summon a ghost dragon
rhino that rams through walls
ants that carry bombs
dinosaur bite
whale drop from the sky
owl that shoots light
exploding penguins
fox that turns invisible
porcupine quills in all directions
gecko wall run dash
snail trail that slows
angry geese that push people
unicorn ride with a rainbow trail
turn into a giant rabbit and leap
ride a crocodile with a mud wave
fireflies that orbit and burn
octopus ink that blinds
kangaroo punch
lion roar that scares
mosquito that steals health
hedgehog roll with spikes
wolf bite when I get hit
dolphin wave
pigeon bomb drop from the sky
sabertooth pounce that bleeds
electric eel that jumps between people
cow launcher
summon 3 squirrels that throw acorns
gorilla ground pound`,
  'Rides': `
drive a fire truck that sprays water
ride a flying carpet and drop bombs
ride a motorbike with an electric trail
ride a shopping cart that explodes
tank ride with ice shells
drive a race car with a fire trail
ride a ufo with a green beam
ride a broomstick with a poison trail
ride a rocket for 4 seconds then explode
skateboard with 5 swords orbiting me
ride a giant snail that leaves slime
ride a horse with a lance thrust
drive a bulldozer that pushes walls
drive a train through everyone
ride a dinosaur that bites
pirate boat with cannons
helicopter that drops grenades
ride a unicorn that shoots light
ride a giant chicken that lays eggs
drive an ice cream truck that slows
ride a bear with a frost aura
ride a bathtub with a water trail
fly a plane with machine guns
hoverboard with a wind boost
ride a spider that roots people
bumper car that knocks people back
ride a dragon that drops lava bombs
drive a garbage truck with a stink cloud
ride a wheelbarrow of dynamite
ride a dog sled and summon 3 wolves
ride a turtle with a shield
ride a giant snowball
drive a monster truck and stomp
ride a bee that shoots stings
ride a reindeer that leaps
ride a couch through the air
ride a shark with a water wave
ride a horse with 5 crystals orbiting me
drive a car of shadow that drains
ride a lightning motorbike always
ride a mammoth that freezes
ride a bicycle with confetti
drive a taxi with a sound blast
ride a boat of lava
ride a train with a black hole behind it
ride a ghost horse invisible
drive a golden car that throws coins
ride a mech with missiles
ride a phoenix that heals me
toggle a hoverboard on and off`,
  'Sky moves': `
high leap with a fire explosion on landing
leap up and throw 8 icicles while I fly
rocket jump that shoots bombs down
double backflip with 2 lightning strikes
fly up and rain arrows
hover and shoot a laser beam
super jump then ground slam
leap and drop anvils in mid air
jetpack flight with a smoke trail
wings that push everyone away
catapult myself and explode
leap with a spinning kick
glide with a tornado behind me
leap over them and stab
giant leap with a gravity pull on landing
fly and breathe poison
pogo jump with spring shockwaves
leap and summon bats in mid air
sky dive with a shield
frontflip axe chop
leap and leave a shadow trail
wall jump with a dagger throw
fly like a superhero with laser eyes that burn
leap and freeze the ground where I land
hold to charge a super jump
leap backwards and shoot arrows
soar and drop candy
jump and throw a net that roots
leap and turn invisible
moon jump with light orbs
leap with a hammer smash
float in a bubble that heals
jetpack with water spray
leap and split into clones
vault with a spear thrust
cartwheel with fire kicks
leap and plant mines below
fly in circles with orbiting stars
rocket boots leap with a nova of plasma
jump up and swing a flail
somersault with 5 cards thrown
fly with an army of birds
leap with a wave of earth
parachute with a machine gun
leap and call a meteor while I fly
dragon wings with frost breath
leap then teleport
high jump when I get hit
leap with a sound blast in the air
swoop down with claws`,
  'Speed and tricks': `
dash and leave ice spikes behind
dash three times with wind blades
teleport behind them and punch
shadow dash that turns me invisible
dash with a shield
speed boost with a snow trail
slide kick that trips people
dash and drop a bomb
blink and leave a clone
sprint with a sonic boom at the end
grappling hook that ends in an explosion
hook them and pull them into my fist
roll and throw shurikens
dash through enemies and drain them
teleport and leave a black hole
moonwalk with music that confuses
dash that poisons
dodge backward and shoot
lightning dash with a sword
warp then rain stars
hookshot that swings me with a fire trail
invisible speed boost
dash with a candy trail that slows
three clones that explode
spin like a top and throw sparks
slide with an uppercut at the end
time warp that slows everyone
warp away with a snow burst
dash with a spear of light
sidestep and stab with an icicle
zoom with orbiting blades
dash with a wind shield
phase through and freeze
sticky dash that roots
tornado spin that moves
dash into a kick
run with a plasma trail always
teleport then slam with ice
dash with a banana trail that slips
blitz of 6 punches
smoke dash that blinds
dash and build a wall behind me
crystal dash that bleeds
grapple with a boost and an axe swing
wolf dash
teleport and heal
dash with two pistols shooting
water slide with a splash at the end
gravity dash that pulls people along
bowling ball roll that knocks everyone over`,
  'Magic and space': `
black hole that pulls and drains
wand that shoots 3 stars
magic circle that shrinks people
rain of planets
arcane beam that bounces
moon drop
spell that turns enemies into frogs
magic missile swarm that is homing
throw a galaxy that explodes
alien ray that lifts people up
orbiting moons that shoot
ufo that drops cows
time stop field
staff that heals me and pushes others
rainbow laser
psychic push that confuses
summon a magic book that shoots spells
asteroid shower that burns
portal dash with arcane sparks
crystal beam that pierces
dark matter wave
starlight sword
magic carpet with stars falling behind
gravity blast that launches everyone up
cosmic punch
comet dash
laser eyes that freeze
antimatter bomb
floating runes that explode
magic shield that reflects
saturn ring boomerang
wizard clones that cast bolts
hold to charge a spirit bomb
acid satellite laser from the sky
mana burst when I am hit
magic wall of crystal
potion that makes me giant
sleep spell
astronaut kick
neutron star that pulls and burns
constellation of 7 stars around me
wormhole blink then plasma nova
telekinesis that throws a table
magic arrows that split
voodoo doll that weakens
meteor that leaves a gravity field
sorcerer staff with chain magic
genie that grants a shield
space drill thrust
sun and moon orbit around me`,
  'Shadow and spooky': `
ghost army that scares
skull that chases and drains
shadow hands trap that grabs people
coffin drop
vampire bite that heals me
zombie pack
haunted piano that chases enemies
scythe spin with ghosts
curse wave that reverses controls
turn into a ghost and vanish
bone spear throw that drains
raise skeletons with bows
pumpkin head that explodes in shadow
bat cloud around me
shadow clone attack with swords
nightmare field that blinds and slows
blood wave that heals
grave trap that grabs
witch broom with cursed potions
dark beam that drains
haunted doll that explodes
tombstone wall
spider web that sticks
raven storm
eyeball turret
soul orbs that heal me
demon claws dash with shadow fire
banshee scream that stuns
creepy clown that throws bombs
black cat that curses and confuses
mummy wrap that roots
skeleton hand grab from below
shadow tornado
eye beam that weakens
werewolf form when health is low
4 shadow decoys
midnight bell that puts everyone to sleep
poison fog
cauldron that spills acid
reaper that hunts one enemy
shadow puddle under me always
chains of darkness that pull
ghost train
3 bone walls
jack in the box that explodes
crow bomb
invisible axe strike
phantom sword rain
skull boomerang
curse aura that weakens nearby people`,
  'Nature and poison': `
vine whip that grabs
thorn wall
throw a cactus that splits into spikes
mushroom trap with poison gas
leaf storm
giant tree falls from the sky
sand storm that blinds
rock slide down the hill
flower that heals me
venom spit spread
acorn minigun
root wave that holds people
bamboo spear rain
poison dart frog summon
toxic barrel drop
3 bouncing coconut bombs
earth shield
quicksand that slows
pollen cloud that makes people sleep
giant venus flytrap bite
snake whip that poisons
spore burst when I am hit
mud wave that is slippery
log roll that crushes
bee grenade
seed trap with thorn spikes
orbit 8 petals around me
stone golem punch
leaf blade throw
poison claws leap
oak club smash
earth spikes behind my dash
forest spirit that heals
acid rain that melts armor
poison breath from my mouth
wind and leaves tornado
wood wall that burns
throw 5 sticky honey balls
radioactive aura
giant sunflower laser
crystal spikes wave from the ground
boulder orbit
poison trail when I roll
ivy trap
mole tunnel teleport
desert scorpion ride
moss armor that heals
rotten egg toss
every 6 seconds a healing flower
plague rats that chase`,
  'Music and party': `
guitar solo with a big sound explosion
drum shockwave
trumpet blast that pushes
disco ball that shoots lasers
confetti cannon
bass drop from the sky
violin bow arrows
dance that heals
balloon bombs that float
party popper burst
microphone scream
bell trap that stuns
rain 8 pianos with sound
harp aura that puts enemies to sleep
birthday cake with candle rockets
breakdance spin kick
music notes that chase
vinyl record boomerang
boombox turret
opera beam
carnival clown car
rave aura that confuses
hula hoop orbit
glitter spray that blinds
cymbal shields
drumstick throw
conga line of clones
party hat spike drop
karaoke wave
new year countdown bomb
maraca smash with sparks
jukebox drop
rainbow slide
balloon flight
pinata that drops candy and explodes
flute that charms snakes
tambourine boomerang
fireworks when I knock someone out
heavy metal guitar axe with lightning
sound wall that pushes
drum beat shockwave every 2 seconds
saxophone smoke
gong smash that slows
megaphone shout that confuses in a big blast
record scratch dash with a sound trail
bagpipe gas
triangle throw that stuns
accordion push and pull
firework dash
fire juggling with 6 torches`,
  'Machines and gadgets': `
laser turret that burns
robot army
robot arm punch with a shockwave
drill dash with metal sparks
tesla trap
magnet that pulls metal and people
shrink beam
freeze ray
flying drone with bombs
saw trap
hologram decoys
gear throw that bounces
rocket fist that comes back
vacuum cleaner that sucks people in and spits fire
spring glove jump
electric fence
plasma wall and a plasma beam
washing machine tornado
toast minigun
satellite dish sound beam
alarm clock bomb
15 cards in a row
microwave blast
camera flash that blinds
leaf blower turret
nano swarm that heals
steam engine charge
bubble machine gun
giant magnet slam
cyber katana with neon wave
10 boxes one after another
turbine that blows a hot gust
battery shock blast around me
oil slick then fire
glue trap
robot dog
plasma tripwire
hydraulic press from the sky
exploding computer
energy shield toggle
radio wave stun
plasma cutter spin
leaf blower that pushes
rail gun beam through everyone
teleport then leave a platform
mech transform
missile rain
traffic light that freezes, slows and burns
gravity gun that throws a car
clock gears orbit that slow`,
  'Traps, walls and shields': `
wall that falls over in a wave
mines around me in a circle
bear trap that holds people and bleeds
ice cage
spike trap that launches people up
shield then explode
stone wall then throw 6 rocks
dome of light that heals
trap door black hole
shock shield always on
sticky tar pool
3 ice turrets
mirror shield that reflects light
three walls of ice
decoy that explodes
lava moat around me and a stone shield
fishing net throw
thorn armor when hit
wind wall that pushes
magnet trap
poison gas trap
invisible mines
sand castle wall
stairs up and a leap
shield bash with ice
firewall that moves in a fire wave
snow fort with snowballs
trap that shrinks
crystal shield with spikes
bubble shot that lifts enemies up
safety cushion shield and heal
3 mousetraps that stun
barrel wall that explodes
rolling log trap
spinning shield throw
stone skin and a stone fist
shield of swords
shadow trap that blinds
water shield that makes slippery
iron door slam
6 fire traps
guard dogs around me
candy wall that slows
time trap that freezes people
shield and roll forward
gravity field that crushes
electric floor
domino wall
invincible for 2 seconds
heal then a light nova`,
  'Always on': `
always leave a snow trail
always orbit 3 lightning balls
always on wind aura that pushes
always run fast with a water trail
always orbit 2 axes
passive poison aura
always surrounded by bees
passive healing every 5 seconds
every 2 seconds shoot a homing star
every 3 seconds stomp a shockwave
every 4 seconds drop an ice bomb
every 5 seconds summon a bat
always riding a skateboard with a fire trail
every 3 seconds throw a random card
always super strong with a fire aura
always orbit 5 snowballs that slow
every 6 seconds a big lightning nova
passive shadow trail that drains
every 4 seconds a laser beam
always float with a gust
passive candy trail that slows
every 5 seconds freeze people around me
every 3 seconds spit acid
always on lava trail
every 2 seconds a sound wave
always orbit a giant skull
every 6 seconds rain 4 rocks
passive sound aura that stuns
always orbit 4 crystals that bleed
every 4 seconds a poison dart in all directions
always super jump
every 5 seconds a chain lightning
every 3 seconds drop a mine
passive ice aura and speed
always leave a gravity trail that pulls
every 6 seconds a tornado
always orbit 7 fish
every 3 seconds a fire breath
always orbit a drone
every 5 seconds three boomerangs
passive light aura that blinds
every 4 seconds push everyone away
always orbit 6 coins
every 6 seconds shield me
every 2 seconds throw a banana
always orbit 3 fire swords
passive plasma trail
every 5 seconds a wave of earth
always run fast with a wind trail
every 4 seconds summon a snowman`,
  'Comebacks': `
when I get hit teleport away
when I get hit shoot 10 spikes in all directions
when I get hit drop a bomb
when I get hit summon 2 wolves
when I get hit shock the attacker with a chain
when I get hit heal me
when I get hit turn invisible
when I get hit throw a shield
when I get hit pull everyone and freeze them
when I get hit send a fire wave
when I jump drop ice bombs
when I jump shoot a light beam
when I jump spin a sword
when I jump throw 4 feathers
when I jump blow a gust
when I jump leave a clone
when I jump slam with thunder
when I punch shoot a fireball
when I punch call down lightning
when I punch freeze people around
when I punch steal life
when I punch launch a rocket fist
when I punch send a sound wave
when I punch poison them with a cloud
when I punch rain a rock
on knockout explode in confetti
when I knock someone out summon a skeleton
when I knock someone out heal me
when I knock someone out become giant
when I knock someone out speed boost
when I knock someone out throw 12 stars in all directions
at low health shield me
at low health meteor storm
at low health turn into a bear
at low health giant shockwave that pushes
at low health heal and vanish
at low health summon 3 golems
at low health rage with a blood aura
at low health black hole
at low health phoenix flight
revenge punch that launches them up
revenge lightning storm when I get hit
revenge ice spikes wave when I get hit
when I get hit dash backward and shoot
when I get hit bubble shield and push
when I get hit leave a poison pool
when I get hit explode with sound and stun
when I get hit throw a boomerang axe
when I jump throw a tornado
when I knock someone out rain gifts`,
  'Household chaos and sports': `
throw a couch
ride a sofa and throw 5 pillows
umbrella stab with a wind blast
throw 5 books that confuse
toilet paper that roots
mop slide that makes slippery
giant pencil stab
rubber duck bomb
sock slingshot
lamp beam
chair throw that stuns
bucket of ice water
broom sweep that pushes
basketball slam dunk
throw a soccer ball that curves
tennis racket serve
hockey puck slide
roll and throw 3 bowling balls
skipping rope whip
trampoline leap
boomerang frisbee that splits
pillow bash that puts them to sleep
magnet hands that pull then punch
giant eraser that shrinks
paper planes that chase
giant key thrust
dice that explode
playing cards in a fan
marbles that make slippery
yo-yo spin that confuses
paint spray
giant spoon launch
plunger that sticks and pulls
tv drop that shocks
bed bounce leap
hot anvil smash that burns
curling stone that slides through everyone
javelin throw
hot air balloon that drops sandbags
golf ball rain
alarm bell drop that confuses
staple gun rapid fire
12 knives from the sky
traffic cone hat dash
ladder swing
bath bubbles in all directions
dodgeball barrage
elbow drop from the sky with a sound blast
dumbbell rain
surfboard on a sand wave`,
  'Barrages': `
hit barrage with a sound blast at the end
punch barrage
fire punch barrage
ice punch barrage that freezes
lightning punch barrage then ice kick
shadow fist barrage that steals health
kick barrage
fire kick barrage
wind kick barrage that launches people
giant arrow barrage
fire arrow barrage
ice arrow barrage
20 poison arrows barrage
homing arrow barrage
exploding arrow barrage
sword barrage
lightning katana flurry
flaming sword flurry
dagger flurry that causes bleeding
poison dagger barrage
claw flurry
ice claw flurry
spear barrage
trident flurry with water
giant hammer barrage
boxing gloves barrage
frying pan flurry
candy cane flurry
gate of babylon
gate of babylon with fire
missile barrage
12 homing missiles barrage
snowball barrage
fireball barrage
icicle barrage
lightning bolt barrage
shuriken barrage
rock barrage
star barrage that blinds
pizza barrage
gift barrage that explodes
dash into a punch barrage
teleport behind them then kick barrage
leap with an arrow barrage
dash into a fire sword flurry
punch barrage then explosion
kick barrage then lightning strike
arrow barrage then a giant arrow
hold to charge a punch barrage
when hit strike back with a punch barrage`,
  'Ground spikes': `
ground spikes
ice stalagmites around me
rock spikes in a straight line
lava spikes from the ground that burn
crystal spikes around me
metal spikes in a zigzag line
shadow spike forest
poison spikes under them
thorns sprout from the ground and hold them
candy spikes in a ring
ice spike cage
rock spike cage
crystal spike cage
lava spike cage
ice spikes in a spiral
earth spikes in a spiral
metal spikes in four directions
ice spikes in four directions
lava spikes in a wide fan
crystal spikes in a wide fan
spikes under them that launch
giant ice spikes under them
giant earth spikes in a line
bone spikes from the ground
swords rise from the ground
swords rise from the ground in a ring
flaming swords rise from the ground
spears burst out of the ground around me
ice trident rises from the ground under them
candy canes sprout from the ground
christmas trees sprout from the ground
cactus field sprouts from the ground
fire pillars in a line
pillars of fire around me
lightning pillars in a zigzag line
light pillars in four directions
water geyser under them
lava geyser under them
geyser field
shadow spikes in a ring that steal health
slam the ground with metal spikes
slam the ground with lava spikes in a wide fan
leap then rock spikes around me
dash then crystal spikes in a line
teleport then shadow spikes around me
hammer smash then earth spikes in a line
ice sword slash then ice spikes in a line
hold to charge giant ground spikes
when hit ice spikes around me
wind spikes from the ground that launch people`,
  'Elemental combos': `
fire and ice punch combo
fire and ice beam
fire and ice tornado
fire and wind tornado
water and lightning tidal wave
lightning and wind explosion
fire and ice arrow barrage
elemental arrow barrage
elemental punch barrage
elemental sword flurry
elemental explosion
elemental beam
elemental tornado
elemental ground spikes
elemental bolts
frostfire sword slash
frostfire kick barrage
light and shadow sword flurry
light and shadow beam
earth and lava ground spikes
ice and crystal spikes around me
fire and lightning ground spikes in a zigzag line
fire and shadow spike cage
poison and nature spike forest
ice and lightning spikes in four directions
fire and lightning explosion
ice and wind tornado
poison and fire breath
water and ice wave
earth and wind tidal wave
fire and ice meteors from the sky
lightning and fire storm from the sky
6 fire and ice orbs orbit around me
8 fire, ice, lightning and wind orbs orbit around me
dash with a fire and ice trail
leap and shoot fire and ice bolts while I fly
water punch then ice kick then fire uppercut
ice punch then rock kick
water wave then lightning strike
ice breath then hammer smash
fire breath then wind tornado
poison cloud then fire explosion
oil trap then fire arrow
tidal wave then freezing explosion
tornado then lightning strike
ice spikes from the ground then fire explosion
vines spikes from the ground then fire breath
snow storm then lightning punch
fire sword slash then ice sword slash then lightning explosion
fire aura and lightning punch barrage always`,
};
export const IDEAS = Object.entries({ ...FEAT_SETS, ...SETS, ...MORE_SETS }).map(([name, t]) => ({ name, list: t.trim().split('\n').map((x) => x.trim()) }));
export const ALL_IDEAS = IDEAS.flatMap((s) => s.list);
