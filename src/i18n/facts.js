// The pieces of an ability as short labels: key ; Russian ; Spanish ; Arabic. Put together they describe it without any grammar to get wrong.
export const FACTS = Object.fromEntries(`
k.feat;Особый приём;Movimiento especial;حركة خاصة
k.summon;Призыв;Invocación;استدعاء
k.melee;Удар;Golpe;ضربة
k.spikes;Шипы из земли;Púas del suelo;أشواك من الأرض
k.trail;След;Rastro;أثر
k.grapple;Крюк притягивает тебя;Un gancho tira de ti;خطاف يسحبك
k.proj;Бросок;Lanzamiento;رمية
k.strike;Удар с неба;Ataque desde el cielo;ضربة من السماء
k.shot;Необычный снаряд;Proyectil especial;مقذوف خاص
k.ride;Верхом;Montura;ركوب
k.pull;Притягивает врагов;Atrae a los enemigos;يجذب الأعداء
k.wave;Волна по земле;Ola por el suelo;موجة على الأرض
k.wall;Стена;Muro;جدار
k.push;Отталкивает врагов;Empuja a los enemigos;يدفع الأعداء
k.nova;Взрыв вокруг тебя;Explosión a tu alrededor;انفجار من حولك
k.orbit;Кружит вокруг тебя;Gira a tu alrededor;يدور حولك
k.spray;Дыхание;Aliento;نفث
k.zone;Поле на земле;Campo en el suelo;حقل على الأرض
k.shield;Щит;Escudo;درع
k.beam;Луч;Rayo;شعاع
k.giant;Ты становишься великаном;Te vuelves gigante;تصبح عملاقًا
k.trap;Ловушка;Trampa;فخ
k.tornado;Торнадо;Tornado;إعصار
k.aura;Аура;Aura;هالة
k.chain;Молния между врагами;Rayo entre enemigos;برق بين الأعداء
k.heal;Лечение;Curación;شفاء
k.invis;Невидимость;Invisibilidad;اختفاء
k.wreck;Большое разрушение;Gran destrucción;تدمير كبير
k.clone;Двойники;Dobles;نسخ منك
k.build;Постройка;Construcción;بناء
k.dance;Танец;Baile;رقصة
k.power;Больше силы;Más fuerza;قوة أكبر
k.rite;Заклинание;Hechizo;تعويذة
k.combo;Серия ударов;Serie de golpes;سلسلة ضربات
f.peel;Банановая кожура;Cáscaras de plátano;قشور موز
f.orbital;Луч с неба;Rayo orbital;شعاع مداري
f.skycar;Машина падает с неба;Un coche cae del cielo;سيارة تسقط من السماء
f.ramcar;Машина влетает из-за карты;Un coche llega de fuera del mapa;سيارة تأتي من خارج الخريطة
f.drive;Управляй врагом;Conduce a un enemigo;قُد خصمك
f.hurl;Брось врага;Lanza a un enemigo;ارمِ خصمك
f.rip;Вырви кусок карты и брось;Arranca un trozo del mapa y lánzalo;انتزع قطعة من الخريطة وارمها
f.ripput;Вырви кусок карты и поставь;Arranca un trozo del mapa y colócalo;انتزع قطعة من الخريطة وضعها
f.ripany;Вырви кусок карты: бросить или поставить;Arranca un trozo del mapa: lánzalo o colócalo;انتزع قطعة من الخريطة: ارمها أو ضعها
f.implode;Взрыв внутрь;Implosión;انفجار نحو الداخل
f.volcano;Вулкан;Volcán;بركان
f.tsunami;Цунами;Tsunami;تسونامي
f.nettrap;Сеть-ловушка;Trampa de red;فخ شبكة
f.slowfield;Поле замедления;Campo de lentitud;حقل إبطاء
f.vortex;Вихрь;Vórtice;دوامة
f.bear;Капкан;Cepo;مصيدة
f.godfist;Огромный кулак с неба;Puño gigante del cielo;قبضة عملاقة من السماء
f.mine;Мина;Mina;لغم
f.nuke;Огромный взрыв;Explosión enorme;انفجار هائل
f.railgun;Сверхбыстрый выстрел;Disparo rapidísimo;طلقة فائقة السرعة
f.glue;Лужа клея;Charco de pegamento;بركة غراء
f.healfield;Поле лечения;Campo de curación;حقل شفاء
f.comet;Комета;Cometa;مذنب
f.heavy;Сильная гравитация;Gravedad alta;جاذبية ثقيلة
f.shock;Электрическая ловушка;Trampa eléctrica;فخ كهربائي
f.saw;Пила-ловушка;Trampa de sierra;فخ منشار
f.wire;Натянутая верёвка;Cuerda trampa;سلك تعثر
f.spring;Пружина-ловушка;Trampa de resorte;فخ نابض
f.trapdoor;Люк;Trampilla;باب سقوط
f.logtrap;Бревно-ловушка;Trampa de tronco;فخ جذع
b.slide;Горка;Tobogán;زحليقة
b.barricade;Баррикада;Barricada;متراس
b.platform;Платформа;Plataforma;منصة
b.cage;Клетка;Jaula;قفص
b.dome;Купол;Cúpula;قبة
b.castle;Замок;Castillo;قلعة
b.stairs;Лестница;Escalera;درج
b.fort;Крепость;Fuerte;حصن
b.trampoline;Батут;Cama elástica;ترامبولين
b.tower;Башня;Torre;برج
b.maze;Лабиринт;Laberinto;متاهة
b.house;Дом;Casa;بيت
b.boost;Ускорители;Turbos;لوحات تسارع
b.pyramid;Пирамида;Pirámide;هرم
b.bunker;Бункер;Búnker;مخبأ
b.ramp;Рампа;Rampa;منحدر
b.treehouse;Дом на дереве;Casa del árbol;بيت شجرة
b.ladder;Лестница;Escalera de mano;سلم
b.spiral;Винтовая лестница;Escalera de caracol;درج حلزوني
b.bridge;Мост;Puente;جسر
b.path;Дорога под ногами;Camino bajo tus pies;طريق تحت قدميك
b.steps;Ступени в небо;Escalones al cielo;درجات نحو السماء
b.tunnel;Туннель;Túnel;نفق
b.pillar;Столб;Pilar;عمود
m.trick;Акробатический приём;Acrobacia;حركة بهلوانية
y.kick;Удар ногой;Patada;ركلة
y.whirl;Удар с разворота;Golpe giratorio;ضربة دوارة
y.uppercut;Удар снизу вверх;Gancho hacia arriba;لكمة صاعدة
y.punch;Удар кулаком;Puñetazo;لكمة
y.overhead;Удар сверху;Golpe desde arriba;ضربة علوية
y.stab;Укол;Estocada;طعنة
y.slash;Взмах;Tajo;ضربة قاطعة
y.claw;Удар когтями;Zarpazo;ضربة مخالب
y.whip;Удар кнутом;Latigazo;جلدة سوط
j.jetpack;Реактивный ранец;Mochila cohete;حقيبة نفاثة
j.glide;Планирование;Planeo;انزلاق في الهواء
j.board;Летающая доска;Tabla voladora;لوح طائر
j.rail;Рельс в воздухе;Raíl en el aire;سكة في الهواء
j.swing;Полёт на верёвке;Balanceo con cuerda;تأرجح بالحبل
j.zip;Канатный спуск;Tirolina;حبل انزلاقي
j.portal;Портал;Portal;بوابة
j.pearl;Бросок-телепорт;Lanzamiento con teletransporte;رمية انتقال
j.rewind;Назад во времени;Vuelta atrás en el tiempo;رجوع بالزمن
j.mark;Возврат к метке;Regreso a la marca;عودة إلى العلامة
j.swap;Обмен местами;Cambio de lugar;تبادل المكان
j.burrow;Путь под землёй;Camino bajo tierra;طريق تحت الأرض
j.cannon;Выстрел собой из пушки;Hombre bala;انطلاق من مدفع
j.balloon;Подъём на шаре;Subida en globo;صعود بالبالون
j.airjump;Прыжки в воздухе;Saltos en el aire;قفزات في الهواء
j.ball;Катание в шаре;Rodar en una bola;تدحرج داخل كرة
j.phase;Сквозь стены;A través de los muros;عبور الجدران
j.updraft;Восходящий ветер;Corriente ascendente;تيار صاعد
j.cyclone;Полёт в вихре;Vuelo en remolino;طيران في دوامة
j.momentum;Разгон;Aceleración;تسارع
j.surf;Езда на волне;Surf sobre una ola;ركوب الموج
j.pogo;Прыжки всё выше;Saltos cada vez más altos;قفزات أعلى فأعلى
j.flicker;Серия телепортов;Serie de teletransportes;سلسلة انتقالات
j.moon;Лунные прыжки;Saltos lunares;قفزات قمرية
j.skydrop;Падение с высоты;Caída desde el cielo;هبوط من السماء
j.lane;Быстрая дорожка;Carril rápido;مسار سريع
j.climb;Лазание по стенам;Escalada de muros;تسلق الجدران
j.wallrun;Бег по стене;Carrera por el muro;ركض على الجدار
b.sign;Большая надпись;Letrero gigante;لافتة كبيرة
b.arch;Арка;Arco;قوس
b.statue;Статуя;Estatua;تمثال
b.tree;Большое дерево;Árbol gigante;شجرة كبيرة
b.ring;Кольцо стен;Anillo de muros;حلقة جدران
b.pads;Площадки для прыжков;Plataformas para saltar;منصات للقفز
b.wall;Стена;Muro;جدار
b.thing;Огромный предмет;Objeto gigante;شيء عملاق
m.dash;Рывок;Impulso;اندفاع
m.leap;Прыжок;Salto;قفزة
m.blink;Телепорт;Teletransporte;انتقال
m.slide;Скольжение;Deslizamiento;انزلاق
m.slam;Удар о землю;Golpe al suelo;ضربة بالأرض
m.roll;Кувырок;Voltereta;دحرجة
m.trip;Особое перемещение;Viaje especial;تنقل خاص
m.speed;Быстрый бег;Carrera veloz;ركض سريع
m.fly;Полёт;Vuelo;طيران
m.spin;Вращение;Giro;دوران
m.path;Дорога под ногами;Camino bajo tus pies;طريق تحت قدميك
e.phys;сталь;acero;فولاذ
e.fire;огонь;fuego;نار
e.ice;лёд;hielo;جليد
e.snow;снег;nieve;ثلج
e.lightning;молния;rayo;برق
e.water;вода;agua;ماء
e.wind;ветер;viento;ريح
e.earth;земля;tierra;أرض
e.poison;яд;veneno;سم
e.acid;кислота;ácido;حمض
e.light;свет;luz;ضوء
e.shadow;тень;sombra;ظل
e.arcane;магия;magia;سحر
e.gravity;гравитация;gravedad;جاذبية
e.nature;природа;naturaleza;طبيعة
e.metal;металл;metal;معدن
e.blood;алая сила;fuerza carmesí;قوة قرمزية
e.sound;звук;sonido;صوت
e.plasma;плазма;plasma;بلازما
e.lava;лава;lava;حمم
e.candy;карамель;caramelo;حلوى
e.party;праздник;fiesta;احتفال
e.smoke;дым;humo;دخان
e.crystal;кристалл;cristal;بلور
e.time;время;tiempo;زمن
s.burn;поджигает;quema;يحرق
s.freeze;замораживает;congela;يجمد
s.stun;оглушает;aturde;يصعق
s.slow;замедляет;frena;يبطئ
s.poison;отравляет;envenena;يسمم
s.bleed;ранит ещё какое-то время;sigue haciendo daño;يستمر ضرره
s.knock;отбрасывает;empuja;يدفع
s.launch;подбрасывает;lanza hacia arriba;يقذف إلى الأعلى
s.root;удерживает на месте;inmoviliza;يثبت في المكان
s.blind;ослепляет;ciega;يعمي
s.drain;забирает здоровье;roba vida;يسلب الصحة
s.confuse;путает управление;confunde los controles;يربك التحكم
s.weaken;ослабляет;debilita;يضعف
s.shrink;уменьшает;encoge;يصغّر
s.slip;заставляет скользить;hace resbalar;يجعله ينزلق
s.pull;притягивает;atrae;يجذب
t.spread;переходит на соседей;salta a quien esté cerca;ينتقل إلى القريبين
t.echo;бьёт ещё раз чуть позже;golpea otra vez poco después;يضرب ثانية بعد لحظة
t.burst;взрывается при ударе;estalla al impactar;ينفجر عند الإصابة
t.leech;даёт тебе здоровье;te da vida;يمنحك صحة
t.heavy;бьёт очень тяжело;golpea como un camión;ضربته ثقيلة جدًا
t.swift;ускоряет тебя с каждым ударом;te acelera con cada golpe;يسرعك مع كل ضربة
t.shatter;ломает землю вокруг;rompe el suelo alrededor;يحطم الأرض من حوله
t.ward;ненадолго защищает тебя;te protege un momento;يحميك للحظة
t.combo;сильнее с каждым ударом подряд;más fuerte con cada golpe seguido;يقوى مع كل ضربة متتالية
t.execute;сильнее бьёт ослабевших;golpea más fuerte a los débiles;أقوى على الضعفاء
t.opener;сильнее бьёт тех, кто ещё цел;golpea más fuerte a los intactos;أقوى على من لم يُصب بعد
t.skyborne;сильнее бьёт в воздухе;golpea más fuerte en el aire;أقوى في الهواء
t.linger;оставляет лужу;deja un charco;يترك بركة
t.quake;поднимает шипы под целью;levanta púas bajo el rival;يرفع أشواكًا تحت الخصم
t.quicken;быстрее возвращает способности;recarga tus habilidades;يعيد شحن قدراتك
t.chaos;добавляет случайный эффект;añade un efecto al azar;يضيف تأثيرًا عشوائيًا
t.reel;подтягивает к тебе;los arrastra hacia ti;يسحبهم نحوك
t.toss;бросает в воздух;los lanza al aire;يرميهم في الهواء
t.feather;делает тебя лёгким как перо;te vuelve ligero como una pluma;يجعلك خفيفًا كالريشة
t.whirl;оставляет маленькое торнадо;deja un pequeño tornado;يترك إعصارًا صغيرًا
p.charge;Каждый удар можно усилить, если держать;Puedes cargar cada golpe;يمكن شحن كل ضربة
p.double;Каждый удар бьёт дважды;Cada golpe acierta dos veces;كل ضربة تصيب مرتين
p.third;Каждый третий удар очень сильный;Cada tercer golpe es crítico;كل ضربة ثالثة حاسمة
p.reach;Удары достают дальше;Tus golpes llegan más lejos;ضرباتك تصل أبعد
p.heavy;Каждый удар сбивает с ног;Cada golpe derriba;كل ضربة تسقط الخصم
p.rapid;Удары намного быстрее;Tus golpes son mucho más rápidos;ضرباتك أسرع بكثير
p.parry;Каждый блок возвращает урон;Cada bloqueo devuelve el daño;كل صدّ يعيد الضرر
p.wide;Защита со всех сторон;Tu guardia cubre todos los lados;دفاعك يغطي كل الجهات
p.iron;Защита почти не ломается;Tu guardia casi nunca se rompe;دفاعك لا ينكسر تقريبًا
x.big;большой размер;tamaño grande;حجم كبير
x.giant;огромный размер;tamaño gigante;حجم عملاق
x.tiny;маленький размер;tamaño pequeño;حجم صغير
x.homing;сам находит цель;sigue al rival;يتبع الهدف
x.bounce;отскакивает;rebota;يرتد
x.boom;взрывается;explota;ينفجر
x.onhit;при каждом ударе;con cada golpe;مع كل ضربة
x.always;Работает всегда;Siempre activa;تعمل دائمًا
x.random;Необычный эффект;Efecto especial;تأثير خاص
g.element;Стихия;Elemento;عنصر
`.trim().split('\n').map((r) => { const [k, ...t] = r.split(';'); return [k, t]; }));
/** Where the forge's own name for a thing differs from the word in words.js. */
export const ARCH = { saber: 'lightsaber', candycane: 'candy cane', pan: 'frying pan', heli: 'helicopter', carpet: 'magic carpet', broomride: 'broom', rocketride: 'rocket', hook: 'grappling hook', icecream: 'ice cream', dino: 'dinosaur', bat: 'bat swarm', orb: 'ball', crescent: 'moon', cannonball: 'cannonball', rifle: 'raygun', pistol: 'raygun', shotgun: 'raygun', bag: 'box', statue: 'golem', plushie: 'bear', gravestone: 'rock', skull: 'bone', heart: 'heal', sign: 'wood', cone: 'ramp', human: 'knight' };
