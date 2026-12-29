// What the forge understands in Russian, Spanish and Arabic. A row is: English for the forge ; Russian ; Spanish ; Arabic.
// Words of one meaning are divided by commas. The first one is also shown to the player. Endings are cut by src/i18n/read.js, so one form is enough.
// "phrases" of up to four words are found before single words.
export const WORDS = `
sword;меч,клинок,сабля;espada;سيف
greatsword;двуручный меч,большой меч;espadón,mandoble;سيف عظيم
katana;катана;katana;كاتانا
lightsaber;световой меч,лазерный меч;sable láser,espada láser;سيف ليزر,سيف ضوئي
dagger;кинжал,нож;daga,cuchillo,puñal;خنجر,سكين
axe;топор,топорик;hacha;فأس
greataxe;секира,большой топор;gran hacha;فأس عظيمة
hammer;молот,молоток,молотка,молотком,кувалда;martillo,mazo;مطرقة
mace;булава,палица;maza;صولجان,دبوس حرب
flail;цеп,кистень;mangual;كرة وسلسلة
spear;копьё,копь,пика;lanza,pica;رمح
trident;трезубец,трезубц;tridente;رمح ثلاثي
scythe;коса;guadaña;منجل
staff;посох;bastón,báculo;عصا سحرية
wand;волшебная палочка,палочка;varita;عصا صغيرة
club;дубина,бита;garrote,bate;هراوة,مضرب
claws;когти,коготь;garras;مخالب
gauntlet;перчатка,боксёрские перчатки;guantelete,guante;قفاز
whip;кнут,хлыст,плеть;látigo;سوط
chainsaw;бензопила,пила;motosierra,sierra;منشار
shield;щит;escudo;درع,ترس
boomerang;бумеранг;bumerán;بوميرانغ,مرتدة
shuriken;сюрикен,звёздочка ниндзя;shuriken,estrella ninja;شوريكن,نجمة نينجا
candy cane;карамельная трость,леденец,леденц;bastón de caramelo,piruleta;عصا حلوى,مصاصة
pickaxe;кирка;pico;معول
shovel;лопата;pala;مجرفة
broom;метла,швабра;escoba;مكنسة
frying pan;сковорода,сковородка;sartén;مقلاة
fork;вилка;tenedor;شوكة طعام
wrench;гаечный ключ;llave inglesa;مفتاح ربط
guitar;гитара;guitarra;غيتار
fan;веер;abanico;مروحة يد
umbrella;зонт,зонтик;paraguas;مظلة
pencil;карандаш;lápiz;قلم رصاص
bow;лук;arco;قوس
crossbow;арбалет;ballesta;قوس نشاب
slingshot;рогатка;tirachinas,honda;مقلاع
arrow;стрела;flecha;سهم,سهام
bullet;пуля;bala;رصاصة
bomb;бомба;bomba;قنبلة,قنابل
missile;ракета;misil,cohete;صاروخ,صواريخ
firework;фейерверк,салют;fuegos artificiales,fuego artificial,petardo;ألعاب نارية,مفرقعات
cannonball;пушечное ядро,ядро;bala de cañón;قذيفة مدفع
cannon;пушка;cañón;مدفع
turret;турель;torreta;برج دفاعي
raygun;бластер,лазерная пушка;pistola de rayos;مسدس أشعة
laser;лазер;láser;ليزر
grappling hook;крюк-кошка,крюк,крючок,крючк;gancho;خطاف
rope;верёвка,верёвк,канат;cuerda;حبل,حبال
anchor;якорь;ancla;مرساة
net;сеть,сетка;red;شبكة
ball;мяч,шар,шарик;bola,pelota,balón;كرة,كرات
fireball;огненный шар,фаербол;bola de fuego;كرة نار,كرة نارية,كرات نار,كرات نارية
snowball;снежок,снежки,снежк,снежный ком;bola de nieve;كرة ثلج,كرات ثلج
icicle;сосулька,сосульк;carámbano;كتلة جليد مدببة
rock;камень,камн,булыжник,скала,валун;roca,piedra,pedrusco;صخرة,صخور,حجر,حجارة
crystal;кристалл;cristal;بلورة,بلورات,كريستال
star;звезда,звёзды;estrella;نجمة,نجوم
meteor;метеор,метеорит;meteoro,meteorito;نيزك,نيازك
comet;комета;cometa;مذنب
planet;планета;planeta;كوكب
moon;луна;luna;قمر
sun;солнце;sol;شمس
cloud;облако,туча;nube;سحابة,غيمة
rainbow;радуга,радужный;arcoíris;قوس قزح
anvil;наковальня;yunque;سندان
piano;пианино,рояль;piano;بيانو
drum;барабан;tambor;طبل
trumpet;труба;trompeta;بوق
bell;колокол,колокольчик;campana;جرس,أجراس
gear;шестерня,шестерёнка;engranaje;ترس آلي
coin;монета;moneda;عملة,عملات
dice;кубик,игральная кость;dado;نرد
card;карта,карты;carta,naipe;بطاقة,بطاقات
book;книга;libro;كتاب
clock;часы;reloj;ساعة
gift;подарок,подарк;regalo;هدية,هدايا
candy;конфета,карамель,сладость;caramelo,dulce;حلوى
cake;торт,пирог;tarta,pastel;كعكة
pizza;пицца;pizza;بيتزا
burger;бургер;hamburguesa;برغر
donut;пончик;rosquilla,dónut;دونات
ice cream;мороженое;helado;مثلجات,بوظة
sausage;сосиска,колбаса;salchicha;نقانق
egg;яйцо;huevo;بيضة,بيض
banana;банан;plátano,banana;موزة,موز
banana peel;банановая кожура,кожура;cáscara de plátano;قشرة موز,قشور موز
fruit;фрукт,яблоко,арбуз;fruta,manzana,sandía;فاكهة,تفاحة,بطيخة
mushroom;гриб;seta,hongo,champiñón;فطر
flower;цветок,цветк,цветы;flor;زهرة,زهور,وردة
leaf;лист,листья;hoja;ورقة شجر,أوراق شجر
cactus;кактус;cactus;صبار
tree;дерево,ёлка;árbol;شجرة,أشجار
log;бревно,брёвна;tronco;جذع
feather;перо,перья;pluma;ريشة,ريش
bone;кость,кости;hueso;عظمة,عظام
barrel;бочка;barril;برميل,براميل
box;коробка,ящик;caja;صندوق,صناديق
bucket;ведро;cubo;دلو
bottle;бутылка;botella;زجاجة
chair;стул,кресло;silla;كرسي
table;стол;mesa;طاولة
couch;диван;sofá;أريكة
toilet;унитаз;inodoro,váter;مرحاض
tv;телевизор;televisor,tele;تلفاز
magnet;магнит;imán;مغناطيس
balloon;воздушный шар,воздушный шарик;globo;بالون,بالونات
hat;шляпа,шапка;sombrero;قبعة
shoe;ботинок,ботинки,башмак;zapato;حذاء
tire;шина,покрышка;neumático;إطار سيارة
lantern;фонарь;farol,linterna;فانوس,مصباح
spike;шип;púa,pincho;شوكة
spikes;шипы,шипов,шипами;púas,pinchos;أشواك
house;дом,домик;casa;بيت,منزل
car;машина,автомобиль,тачка;coche,auto,carro;سيارة,سيارات
race car;гоночная машина;coche de carreras;سيارة سباق
truck;грузовик;camión;شاحنة
bus;автобус;autobús;حافلة
tank;танк;tanque;دبابة
train;поезд,паровоз;tren;قطار
motorbike;мотоцикл;moto,motocicleta;دراجة نارية
bike;велосипед;bicicleta,bici;دراجة
quad;квадроцикл;cuatrimoto,quad;دراجة رباعية
skateboard;скейтборд,скейт;monopatín;لوح تزلج
hoverboard;ховерборд;aerotabla;لوح طائر
sled;санки,сани,санках;trineo;زلاجة
boat;лодка,корабль;barco,barca;قارب,سفينة
plane;самолёт;avión;طائرة
helicopter;вертолёт;helicóptero;مروحية
ufo;летающая тарелка,нло;ovni,platillo volante;طبق طائر
magic carpet;ковёр-самолёт;alfombra voladora,alfombra mágica;بساط طائر
rocket;ракета-носитель;cohete espacial;صاروخ فضاء
jetpack;реактивный ранец,джетпак;mochila cohete,mochila propulsora;حقيبة نفاثة
wings;крылья,крыль,крыло;alas,ala;أجنحة,جناح
glider;планёр,дельтаплан;ala delta,planeador;طائرة شراعية
pogo stick;пого,палка-прыгалка;pogo;عصا قفز
dragon;дракон;dragón;تنين,تنانين
horse;лошадь,конь,кон;caballo;حصان
unicorn;единорог;unicornio;وحيد القرن
wolf;волк,волчий;lobo;ذئب,ذئاب
bear;медведь;oso;دب,دببة
lion;лев,львы;león;أسد
tiger;тигр;tigre;نمر
cat;кошка,кот;gato;قطة,قطط
dog;собака,пёс;perro;كلب
fox;лиса,лис;zorro;ثعلب
bunny;кролик,заяц,зайц;conejo;أرنب,أرانب
bird;птица;pájaro,ave;طائر,طيور
eagle;орёл,орл;águila;نسر
owl;сова;búho,lechuza;بومة
chicken;курица;gallina,pollo;دجاجة
penguin;пингвин;pingüino;بطريق
bat swarm;летучая мышь,летучие мыши;murciélago;خفاش,خفافيش
bee;пчела,пчёлы;abeja;نحلة,نحل
spider;паук;araña;عنكبوت
snake;змея,змей;serpiente;ثعبان,أفعى
scorpion;скорпион;escorpión;عقرب
frog;лягушка;rana;ضفدع
turtle;черепаха;tortuga;سلحفاة
fish;рыба;pez,pescado;سمكة,سمك
shark;акула;tiburón;قرش
whale;кит;ballena;حوت
octopus;осьминог;pulpo;أخطبوط
elephant;слон;elefante;فيل
dinosaur;динозавр;dinosaurio;ديناصور
robot;робот;robot;روبوت,إنسان آلي
golem;голем;gólem;غولم,عملاق حجري
snowman;снеговик;muñeco de nieve;رجل ثلج
ghost;привидение,призрак;fantasma;شبح,أشباح
skeleton;скелет;esqueleto;هيكل عظمي
slime;слизь,слайм;baba,moco;هلام,مادة لزجة
phoenix;феникс;fénix;عنقاء
knight;рыцарь;caballero;فارس
ninja;ниндзя;ninja;نينجا
fire;огонь,огненный,огня,огнём,пламя,пламен,горящий;fuego,ígneo,llama,llameante;نار,ناري,لهب
ice;лёд,ледяной,льда,льдом;hielo,helado,glacial;جليد,جليدي,متجمد
snow;снег,снежный;nieve,nevado;ثلج,ثلجي
lightning;молния,гром,электричество,электрический;rayo,relámpago,trueno,eléctrico;برق,صاعقة,صواعق,كهرباء,كهربائي,رعد
water;вода,водяной,водный;agua,acuático;ماء,مائي
wind;ветер,ветряной,ветр,воздух;viento,aire;ريح,رياح,هواء
earth;земля,земляной;tierra;أرض,تراب,ترابي
poison;яд,ядовитый;veneno,venenoso;سم,سام
acid;кислота,кислотный;ácido;حمض,حمضي
light;свет,световой,светлый;luz,luminoso;ضوء,ضوئي,نور
shadow;тень,теневой,тьма,тёмный;sombra,sombrío,oscuridad,oscuro;ظل,ظلام,مظلم
magic;магия,магический,волшебный;magia,mágico;سحر,سحري
gravity;гравитация,притяжение,гравитационный;gravedad;جاذبية
nature;природа,лиана,лианы,природный;naturaleza,enredadera;طبيعة,نباتات
metal;металл,металлический,железный;metal,metálico,hierro;معدن,معدني,حديد,حديدي
sound;звук,звуковой;sonido,sónico;صوت,صوتي
plasma;плазма,плазменный;plasma;بلازما
lava;лава;lava;حمم
party;праздник,конфетти;fiesta,confeti;حفلة
smoke;дым,дымовой;humo;دخان
time;время,временной;tiempo;زمن,وقت
wood;деревянный,дерева;madera;خشب,خشبي
stone;каменный,из камня;pétreo,de piedra;حجري
glass;стекло,стеклянный;vidrio;زجاج,زجاجي
gold;золото,золотой;oro,dorado;ذهب,ذهبي
brick;кирпич,кирпичный;ladrillo;طوب,قرميد
red;красный;rojo;أحمر,حمراء
blue;синий,голубой;azul;أزرق,زرقاء
green;зелёный;verde;أخضر,خضراء
yellow;жёлтый;amarillo;أصفر,صفراء
purple;фиолетовый;morado,violeta;بنفسجي,بنفسجية
pink;розовый;rosa,rosado;وردي,وردية
orange;оранжевый;naranja,anaranjado;برتقالي,برتقالية
black;чёрный;negro;أسود,سوداء
white;белый;blanco;أبيض,بيضاء
giant;огромный,гигантский,громадный,гигант;gigante,enorme,gigantesco;عملاق,عملاقة,ضخم,ضخمة
big;большой;grande,gran;كبير,كبيرة
tiny;маленький,крошечный,мини;pequeño,diminuto,mini;صغير,صغيرة
fast;быстрый,быстро;rápido,veloz;سريع,سريعة
slow;медленный;lento;بطيء
strong;сильный,мощный;fuerte,potente;قوي,قوية
homing;самонаводящийся,наводящийся;teledirigido;متتبع,موجهة,يتبع
bouncing;прыгающий,отскакивающий;rebotador,rebota;مرتد,يرتد
exploding;взрывной,взрывающийся,взрывается;explosivo,explota;متفجر,متفجرة,ينفجر
swipe;взмах,режущий удар;tajo,barrido;ضربة عرضية
strike;удар;golpe,golpea;ضربة,اضرب
slash;рубящий,рубит,руби,разрез;corte,corta;قطع
stab;укол,пронзает;estocada;طعنة
punch;удар кулаком,кулак;puñetazo,puño;لكمة,لكم
punches;кулаки,удары кулаками,кулаков;puñetazos,puños;لكمات
kick;удар ногой,пинок,пинк;patada;ركلة
throw;бросок,бросаю,бросает,брось,метает,кидаю;que lanza,que lanzan,lanza un,lanzo,lanzar,tira,arroja;رمي,ارم,يرمي,أرمي
shoot;выстрел,стреляю,стреляет,стрелять,стрельба;disparo,dispara,disparar;إطلاق,أطلق,يطلق,أطلقي
spin;вращение,кружусь,крутится,вращается;giro,gira;دوران,يدور,أدور
slam;удар о землю,обрушиваю,обрушивает;golpe al suelo,aplasta;سحق,يسحق
charge;заряжается,заряжать,накапливает,заряд;se carga,cargar,carga,cargado;يشحن,أشحن,مشحونة,شحن
hold;держу,удерживаю,держать;mantengo,mantener,sostengo;أضغط مطولا,أمسك,مطولا
release;отпускаю,отпусти;suelto,suelta;أترك,اترك
dash;рывок,рывк,рывком;impulso,embestida,acometida;اندفاع,اندفاعة,أندفع
leap;прыжок,прыжк,прыгаю,прыгает,прыгать;salto,salta,saltar;قفزة,قفز,أقفز,يقفز
teleport;телепорт,телепортация,телепортируюсь;teletransporte,teletransporta;انتقال,انتقل,انتقال آني
fly;полёт,летаю,летать,лечу,летает;vuelo,volar,vuela;طيران,أطير,يطير
roll;кувырок,кувырк;voltereta;دحرجة,تدحرج
slide;скольжение,скольжу;deslizamiento,deslizo;انزلاق,أنزلق
run fast;бег,ускорение,скорость;velocidad,correr;سرعة,ركض,جري
swing;качаюсь,раскачиваюсь;balanceo;تأرجح
wall run;бег по стене,бегу по стене;correr por la pared;ركض على الجدار
climb;лезу,карабкаюсь;trepar,trepo;تسلق,أتسلق
surf;сёрфинг;surf;ركوب الأمواج
portal;портал;portal;بوابة
beam;луч;haz,rayo láser;شعاع,أشعة
explosion;взрыв;explosión,estallido;انفجار
barrage;град ударов,залп,шквал;ráfaga,lluvia de golpes;وابل
rain;дождь,дожд;lluvia;مطر
wave;волна,волн;ola,onda;موجة,أمواج
tornado;торнадо,смерч,ураган;tornado,huracán;إعصار
vortex;вихрь,воронка,вихр;vórtice,remolino;دوامة
black hole;чёрная дыра;agujero negro;ثقب أسود
earthquake;землетрясение;terremoto;زلزال
volcano;вулкан;volcán;بركان
tsunami;цунами;tsunami;تسونامي
blizzard;метель,вьюга,пурга;ventisca;عاصفة ثلجية
avalanche;лавина;avalancha;انهيار ثلجي
storm;буря,гроза,шторм;tormenta;عاصفة
orbital beam;луч с неба,орбитальный луч,луч из космоса;rayo orbital,rayo desde el cielo,rayo del cielo;شعاع من السماء,شعاع مداري
ground spikes;шипы из земли;púas del suelo,pinchos del suelo;أشواك من الأرض
from the sky;с неба,из неба,падает,падают с неба;del cielo,desde el cielo,cae del cielo,cae;من السماء,تسقط من السماء,يسقط,تسقط
breath;дыхание,дышит,дышу;aliento,escupe;نفث,ينفث
from the ground;из земли;del suelo,desde el suelo;من الأرض
around me;вокруг меня,вокруг себя;a mi alrededor,alrededor de mí,alrededor;حولي,من حولي
behind enemies;за спину врага,за спиной врага,за врага;detrás del enemigo,detrás de los enemigos;خلف العدو,خلف الخصم,خلف الأعداء
trail;след,дорожка;rastro,estela;أثر,خلفي
trap;ловушка,ловушк,капкан;trampa;فخ,فخاخ,مصيدة
bear trap;медвежий капкан;cepo;مصيدة دببة
mine;мина;mina;لغم
glue;клей,клейкий;pegamento;غراء,صمغ
oil slick;масло,масляная лужа;aceite,charco de aceite;زيت
wall;стена,стенка;muro,pared;جدار,حائط
ladder;лестница;escalera de mano,escalera;سلم
bridge;мост,мостик;puente;جسر
tower;башня;torre;برج
fort;крепость,форт;fuerte de,fortaleza,fortín;حصن,قلعة صغيرة
castle;замок;castillo;قلعة
dome;купол;cúpula;قبة
cage;клетка;jaula;قفص
pyramid;пирамида;pirámide;هرم
stairs;ступени,ступеньки;escalones,escalinata;درج
ramp;рампа,трамплин;rampa;منحدر
platform;платформа;plataforma;منصة
trampoline;батут;trampolín,cama elástica;ترامبولين,منصة قفز
maze;лабиринт;laberinto;متاهة
tunnel;туннель,тоннель;túnel;نفق
bunker;бункер;búnker;مخبأ
tree house;дом на дереве;casa del árbol;بيت شجرة
boost pads;ускорители,ускоритель;turbos,turbo;لوحات تسارع
aura;аура;aura;هالة
shield bubble;пузырь,силовое поле,защитное поле;burbuja,campo de fuerza;فقاعة,حقل طاقة
heal;лечение,лечит,лечу себя,исцеление;curación,cura,curar;شفاء,علاج,يشفي,أشفي
invisible;невидимость,невидимый,невидимым;invisible,invisibilidad;اختفاء,مخفي,غير مرئي
giant form;стать великаном,становлюсь великаном,великан;me vuelvo gigante,hacerme gigante;أصبح عملاقا
clone;клон,двойник;clon,doble;نسخة,نسخ,توأم
summon;призываю,призвать,вызываю,призыв;invoco,invocar,invocación;أستدعي,استدعاء
ride;еду на,верхом на,катаюсь на;monto,montar;أركب,ركوب
drive;еду,водить,веду;conduzco,conducir;أقود,قيادة
pull;притягиваю,притягивает,тянет,притяну;atrae,atraigo,tirón;جذب,يجذب,أجذب,سحب
push;отталкиваю,отталкивает,толчок,толчк,толкаю;empujón,empuja,empujo;دفع,يدفع,أدفع
freeze;замораживает,заморозить,замораживаю,заморозка;congela,congelar,congelo;يجمد,تجميد,أجمد
burn;поджигает,сжигает,поджигаю;quema,quemar;يحرق,حرق,أحرق
stun;оглушает,оглушить,оглушаю;aturde,aturdir;يصعق,صعق
bleed;кровотечение;sangrado;نزيف
blind;ослепляет,ослепить;ciega,cegar;يعمي
parry;парирование,отражает,отражаю;contraataque,refleja;رد الضربة,يعكس
dance;танец,танц,танцую;baile,bailar;رقصة,أرقص
always;всегда,постоянно;siempre;دائما,دوما
when i get hit;когда меня бьют,когда меня ударили,когда получаю удар;cuando me golpean,cuando me pegan;عندما أتلقى ضربة,عندما يضربني
when i jump;когда прыгаю,когда я прыгаю;cuando salto;عندما أقفز
when i block;когда блокирую,когда я блокирую,при блоке;cuando bloqueo;عندما أصد
on hit;при ударе,от удара,когда бью,при попадании;al golpear,cuando golpeo,al acertar;عند الضرب,عندما أضرب
every hit;каждый удар,каждым ударом;cada golpe;كل ضربة
on knockout;при нокауте;al noquear;عند الإسقاط
low health;мало здоровья;poca vida;صحة منخفضة
every second;каждую секунду;cada segundo;كل ثانية
seconds;секунд,секунды,секунду;segundos;ثوان,ثوانٍ,ثانية
every;каждые,каждый,каждую;cada;كل
while;пока;mientras;بينما
that;который,которая,которое,которые;que;الذي,التي
two;два,две,двойной;dos;اثنان,اثنين
three;три,трёх,тройной;tres;ثلاثة,ثلاث
four;четыре;cuatro;أربعة,أربع
five;пять,пяти;cinco;خمسة,خمس
six;шесть;seis;ستة,ست
seven;семь;siete;سبعة,سبع
eight;восемь;ocho;ثمانية,ثماني
nine;девять;nueve;تسعة,تسع
ten;десять;diez;عشرة,عشر
twenty;двадцать;veinte;عشرون,عشرين
many;много;muchos,muchas;كثير,كثيرة
in a fan;веером;en abanico;على شكل مروحة
in a circle;по кругу,кругом;en círculo;في دائرة
in a line;в линию,в ряд;en línea;في خط
spiral;спираль,спиралью;espiral;حلزوني,لولب
enemies;враги,врагов,враг,соперник,соперников;enemigos,enemigo,rivales;أعداء,عدو,خصوم,خصم
me;меня,мне;me,mí;لي
map;кусок карты;mapa;خريطة
car from the sky;машина с неба;coche del cielo,coche desde el cielo;سيارة من السماء
healing field;поле лечения,лечебное поле;campo de curación;حقل شفاء
slow field;поле замедления;campo de lentitud;حقل إبطاء
trapdoor;люк;trampilla;باب سقوط
`.trim().split('\n').map((r) => r.split(';').map((c, i) => (i ? c.split(',').map((x) => x.trim()) : c.trim())));
