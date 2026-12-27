/* The bakery: a little factory. The child draws belts with a finger from what grows on the farm, through the machines, to a hungry animal.
   Nothing can be lost: a wrong belt only gets a "yuck" and goes away by itself. */
const ORDER=3,        // how many of its wish an animal eats
  SPEED=1.7,          // of the belts; every length here is in units of one machine
  GAP=.62,            // between two things waiting on a belt
  EVERY=1.9,          // between two things leaving the farm
  STORE=2,            // of each thing a machine keeps ready
  WORK=1.1;           // seconds a machine needs

/* ---------- pictures, all 100 x 100 ---------- */
const INK='stroke="#5b3a29" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const ov=(x,y,rx,ry,f,o='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`,pa=(d,f='none',o='')=>`<path d="${d}" fill="${f}" ${o}/>`,re=(x,y,w,h,r,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`,no='stroke="none"';
const shine=(x,y,rx,ry,a=-30)=>ov(x,y,rx,ry,'#fff',`${no} opacity=".55" transform="rotate(${a} ${x} ${y})"`);
const berry=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${pa('M0 34C-34 14-34-18-14-20Q0-22 0-16Q0-22 14-20C34-18 34 14 0 34Z','#f0384f')}${pa('M-10-4v3M8-6v3M0 6v3M-12 10v2M12 9v2M-1 20v2','none','stroke="#ffe082"')}${pa('M0-16L-16-24L-6-26L0-34L6-26L16-24Z','#5cb85c')}</g>`;
const apple=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${pa('M0-16C-10-26-34-22-32 4C-30 28-12 36 0 29C12 36 30 28 32 4C34-22 10-26 0-16Z','#e8413c')}${pa('M0-16Q0-28 6-34')}${pa('M5-24Q12-38 26-32Q20-20 5-24Z','#6cc04a')}${shine(-16,-4,5,9,20)}</g>`;
const ear=(x,y,a,s=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${pa('M0 40V-4')}${[0,1,2].map(i=>ov(-8,12-i*13,6,10,'#ffc83d',`transform="rotate(-32 -8 ${12-i*13})"`)+ov(8,12-i*13,6,10,'#ffb21f',`transform="rotate(32 8 ${12-i*13})"`)).join('')}${ov(0,-28,6,11,'#ffd75e')}</g>`;
const splat='M20 62Q8 50 20 40Q18 24 36 26Q46 12 60 24Q78 18 80 36Q94 46 82 60Q84 78 66 76Q52 88 40 78Q20 82 20 62Z';
const THINGS={
  wheat:ear(34,54,-16,.95)+ear(66,54,16,.95)+ear(50,50,0,1.05)+pa('M36 76Q50 84 64 76','none','stroke="#e8413c" stroke-width="7"'),
  milk:pa('M36 14H64V28Q76 38 76 50V84Q76 92 68 92H32Q24 92 24 84V50Q24 38 36 28Z','#fff')+pa('M26 56H74V80H26Z','#64b5f6',no)+pa('M36 14H64V28Q76 38 76 50V84Q76 92 68 92H32Q24 92 24 84V50Q24 38 36 28Z')+re(33,8,34,11,4,'#42a5f5')+pa('M50 60Q60 70 50 76Q40 70 50 60Z','#fff',no),
  apple:apple(50,52,1.2),
  strawberry:berry(50,50,1.3),
  egg:pa('M50 10C72 10 84 42 82 60C80 80 66 90 50 90C34 90 20 80 18 60C16 42 28 10 50 10Z','#ffe9d0')+shine(36,38,7,13,20),
  water:pa('M20 30H80L73 86Q72 92 64 92H36Q28 92 27 86Z','#dfe7f0')+ov(50,30,30,10,'#5bb8f5')+pa('M20 30Q20 2 50 2Q80 2 80 30')+pa('M50 42Q66 60 50 72Q34 60 50 42Z','#5bb8f5')+shine(34,60,3,10,-6),
  hay:pa('M12 40H88V82Q88 88 82 88H18Q12 88 12 82Z','#f2c84b')+pa('M24 50H40M50 48H70M20 62H34M46 64H58M68 60H80M28 76H44M56 78H74','none','stroke="#c8922a"')+pa('M30 40V88M70 40V88','none','stroke="#e8413c" stroke-width="6"')+pa('M20 40L28 24M40 40L42 20M56 40L62 22M74 40L84 28','none','stroke="#c8922a"'),
  flour:pa('M26 26Q18 60 20 84Q22 92 50 92Q78 92 80 84Q82 60 74 26Z','#fffaf0')+pa('M24 12Q50 20 76 12L72 28Q50 34 28 28Z','#f3e3c3')+ear(50,64,0,.62),
  bread:pa('M14 50Q14 24 50 24Q86 24 86 50Q86 58 80 60V80Q80 86 74 86H26Q20 86 20 80V60Q14 58 14 50Z','#e39a45')+pa('M34 38L42 52M50 34L58 50M66 36L72 48','none','stroke="#fbe0b0" stroke-width="6"'),
  butter:pa('M10 72H90L82 86H18Z','#cfe8fb')+pa('M20 46L34 32H84L78 46V72H20Z','#ffe169')+pa('M20 46H78L84 32M78 46V72')+shine(34,56,8,4,0),
  juice:pa('M62 34L72 6H86','none','stroke="#ff7043" stroke-width="6"')+pa('M22 26H78L72 86Q71 92 64 92H36Q29 92 28 86Z','#eaf6ff')+pa('M25 44H75L71 84Q70 89 64 89H36Q30 89 29 84Z','#ffb938',no)+pa('M22 26H78L72 86Q71 92 64 92H36Q29 92 28 86Z')+apple(50,68,.42),
  jam:pa('M24 30H76V40Q84 44 84 54V80Q84 92 72 92H28Q16 92 16 80V54Q16 44 24 40Z','#e02f4f')+re(20,12,60,20,6,'#fff')+pa('M34 12V32M50 12V32M66 12V32','none','stroke="#ff8a9b" stroke-width="6"')+re(28,54,44,28,6,'#fff6e0')+berry(50,68,.42),
  cake:pa('M16 48H84V84Q84 90 78 90H22Q16 90 16 84Z','#ffd9a0')+pa('M16 66H84','none','stroke="#ff8fab" stroke-width="7"')+pa('M16 66M12 50Q12 34 28 34H72Q88 34 88 50Q88 60 80 60Q74 60 72 54Q68 66 60 62Q56 54 50 56Q44 68 36 62Q32 54 28 56Q22 62 16 58Q12 56 12 50Z','#fff')+berry(50,22,.6),
  pie:pa('M12 56H88L78 84Q76 88 70 88H30Q24 88 22 84Z','#b9d3e6')+pa('M8 56Q10 26 50 26Q90 26 92 56Q86 64 78 58Q70 66 62 58Q56 66 50 58Q42 66 36 58Q30 66 22 58Q14 64 8 56Z','#eda84f')+pa('M34 40Q38 46 34 52M50 36Q54 43 50 50M66 40Q70 46 66 52','none','stroke="#a85f1f"')+apple(50,16,.3),
  toast:pa('M16 36Q10 14 34 14H66Q90 14 84 36Q80 42 80 48V80Q80 88 72 88H28Q20 88 20 80V48Q20 42 16 36Z','#d98f3f')+pa('M24 36Q20 22 36 22H64Q80 22 76 36Q72 42 72 50V74Q72 80 66 80H34Q28 80 28 74V50Q28 42 24 36Z','#ffe3ae',no)+pa('M32 40Q32 28 48 32Q66 26 68 40Q64 52 66 62Q62 74 52 68Q38 76 34 62Q38 50 32 40Z','#ef3b59',no)+shine(44,42,7,4),
  pancake:ov(50,82,42,9,'#d5e6f5')+[72,60,48].map(y=>pa(`M16 ${y}Q16 ${y+13} 50 ${y+13}Q84 ${y+13} 84 ${y}Z`,'#c97f35')+ov(50,y,34,11,'#f5bd6b')).join('')+pa('M30 44Q50 34 70 44Q74 56 66 58Q62 48 56 52Q54 66 48 64Q46 50 36 54Q26 56 30 44Z','#a8561c',no)+re(42,30,18,13,3,'#ffe169'),
  cookie:ov(50,52,39,37,'#e0a45c')+[[34,38],[60,34],[72,54],[48,56],[30,64],[58,74]].map(([x,y])=>ov(x,y,6,5.5,'#6d3f22',no)).join('')+shine(28,34,8,4,-40),
  shake:pa('M58 26L66 4H78','none','stroke="#42a5f5" stroke-width="6"')+pa('M24 34H76L68 86Q67 92 60 92H40Q33 92 32 86Z','#ff9db8')+pa('M18 36Q14 22 30 24Q34 10 50 14Q66 10 70 24Q86 22 82 36Q66 44 50 38Q34 44 18 36Z','#fff')+berry(42,14,.45)+shine(38,60,4,13,6)
};
const box=(c,d,hat)=>hat+re(22,86,14,10,4,'#6b7a90')+re(64,86,14,10,4,'#6b7a90')+re(12,40,76,50,15,c)+pa('M14 76H86Q86 88 74 88H26Q14 88 14 76Z',d,no)+re(12,40,76,50,15,'none')+shine(27,49,8,3.5,0);
const FARM={
  wheat:ov(50,84,44,12,'#b9824a')+[[18,64,-10],[82,64,10],[34,56,-5],[66,56,5],[50,50,0]].map(([x,y,a])=>ear(x,y,a,1)).join(''),
  milk:pa('M20 30Q4 26 6 40Q14 50 26 42M80 30Q96 26 94 40Q86 50 74 42','#f7b6c2')+pa('M32 22Q22 16 26 6Q38 8 40 20M68 22Q78 16 74 6Q62 8 60 20','#ffe9b8')+pa('M22 44Q22 16 50 16Q78 16 78 44L80 66Q80 94 50 94Q20 94 20 66Z','#fff')+pa('M24 38Q24 20 42 18Q48 34 38 46Q28 50 24 38Z','#5a5560',no)+pa('M22 44Q22 16 50 16Q78 16 78 44L80 66Q80 94 50 94Q20 94 20 66Z')+ov(50,74,28,18,'#ffc2cf')+ov(40,72,3,4.5,'#5b3a29',no)+ov(60,72,3,4.5,'#5b3a29',no)+pa('M42 82Q50 88 58 82')+ov(37,46,4.5,5.5,'#33231b',no)+ov(63,46,4.5,5.5,'#33231b',no)+ov(38.5,44,1.6,2,'#fff',no)+ov(64.5,44,1.6,2,'#fff',no),
  water:pa('M22 48V14M78 48V14','none','stroke-width="9"')+pa('M22 48V14M78 48V14','none','stroke="#a8693a" stroke-width="4"')+pa('M8 22L50 0L92 22Z','#ef6a5a')+pa('M50 22V44')+re(39,40,22,18,4,'#dfe7f0')+pa('M14 56H86L80 88Q79 94 70 94H30Q21 94 20 88Z','#b9bfcc')+ov(50,57,36,9,'#5bb8f5')+pa('M18 74H82M36 66V74M62 66V74M50 74V84M30 76V86M70 76V86','none','stroke="#7d8598"')+shine(38,56,8,2,0),
  apple:pa('M42 60L38 94H62L58 60Z','#a8693a')+pa('M50 6Q70 2 76 18Q96 24 90 44Q92 66 68 64Q50 74 32 64Q8 66 10 44Q4 24 24 18Q30 2 50 6Z','#74c365')+shine(34,20,10,5)+apple(30,42,.36)+apple(68,36,.36)+apple(50,54,.36)+apple(50,24,.32),
  strawberry:ov(50,86,42,10,'#b9824a')+pa('M50 14Q66 6 74 22Q94 24 90 46Q98 66 78 74Q50 90 22 74Q2 66 10 46Q6 24 26 22Q34 6 50 14Z','#5fb45a')+berry(30,38,.46)+berry(66,34,.46)+berry(48,60,.5)+berry(76,60,.42)+berry(20,62,.4),
  egg:pa('M44 20Q40 8 48 8Q50 2 56 8Q64 6 62 20Z','#ef4b4b')+pa('M12 58Q6 40 18 36Q24 48 34 42Q36 16 54 16Q74 16 74 40Q92 48 86 68Q80 86 50 86Q18 86 12 58Z','#fff8ec')+pa('M30 58Q44 50 54 60Q52 74 38 74Q30 70 30 58Z','#ffe0b0')+pa('M74 34L90 40L74 46Z','#ffab2e')+ov(63,34,4.5,5.5,'#33231b',no)+ov(64.5,32,1.6,2,'#fff',no)+pa('M8 82H92L84 96H16Z','#e2b25c')+pa('M18 88H82','none','stroke-dasharray="6 6"')
};
const GIVES={milk:['milk','butter']};   // the cow gives two things; the others give what they are named after
const SAILS=[0,90,180,270].map(a=>`<g transform="rotate(${a} 50 50)">${re(47,8,6,42,2,'#a8693a')}${re(53,10,14,28,3,'#fff')}</g>`).join('')+ov(50,50,6,6,'#ffc83d');
const MACHINES={
  mill:{in:['wheat'],out:['flour'],pic:box('#fff3dc','#ecd3a4',pa('M24 42L30 24H70L76 42Z','#fff3dc')+pa('M22 26L50 2L78 26Z','#ef6a5a'))},
  oven:{in:['wheat','water'],out:['bread'],pic:box('#f0805e','#d9603f',re(62,4,14,24,3,'#d9603f')+pa('M16 46Q16 16 50 16Q84 16 84 46Z','#f0805e')+pa('M36 40Q36 26 50 26Q64 26 64 40Z','#5b3a29')+pa('M42 40Q42 32 50 30Q58 34 58 40Z','#ffb938',no))},
  press:{in:['apple'],out:['juice'],pic:box('#8fd16f','#6bb34c',pa('M24 14H76L66 42H34Z','#eaf6ff')+apple(41,20,.3)+apple(58,21,.3)+pa('M50 30V4M34 5H66','none','stroke-width="6"'))},
  pot:{in:['strawberry'],out:['jam'],pic:box('#ff7f98','#e85a78',pa('M20 42Q20 20 50 20Q80 20 80 42Z','#ffd1da')+ov(50,16,7,6,'#ffc83d'))},
  mixer:{in:['egg','milk'],out:['cake'],pic:box('#c39bec','#a377d6',pa('M18 24H82Q80 42 66 42H34Q20 42 18 24Z','#eef3fa')+pa('M22 24Q34 12 46 20Q60 8 78 24Z','#fff')+pa('M62 20L74 2','none','stroke="#6b7a90" stroke-width="6"'))},
  piemaker:{in:['flour','apple'],out:['pie'],pic:box('#ffb74d','#ef9a2a',re(20,18,60,18,9,'#e0a262')+re(6,23,15,8,4,'#c98a4f')+re(79,23,15,8,4,'#c98a4f')+shine(38,23,10,2.5,0))},
  toaster:{in:['bread','jam'],out:['toast'],pic:box('#5fd0c5','#3cb0a5',pa('M26 42V20Q22 8 34 8H42Q54 8 48 20V42ZM54 42V24Q50 12 62 12H70Q82 12 76 24V42Z','#e8b066'))},
  pan:{in:['flour','egg','milk'],out:['pancake'],pic:box('#8ea2c9','#6c82ad',re(72,24,26,7,3,'#5b4a45')+pa('M14 24H78Q76 42 62 42H30Q16 42 14 24Z','#6f6a75')+ov(46,24,32,8,'#f5bd6b'))},
  tray:{in:['flour','butter'],out:['cookie'],pic:box('#f7a86b','#e08a48',pa('M14 34H86L80 42H20Z','#8d98ab')+ov(32,28,12,8,'#e0a45c')+ov(56,28,12,8,'#e0a45c')+ov(44,20,12,8,'#e0a45c')+ov(76,29,9,6,'#e0a45c')+[[30,27],[42,19],[48,21],[58,28],[36,30],[76,28]].map(([x,y])=>ov(x,y,2,2,'#6d3f22',no)).join(''))},
  tractor:{in:['wheat'],out:['flour','hay'],pic:box('#ff6b5e','#dd4b40',re(68,8,8,34,3,'#6b7a90')+pa('M22 42V14H56V42Z','#d9f0fb')+re(16,6,46,10,5,'#ff6b5e'))+ov(26,86,13,13,'#4a4350')+ov(26,86,5,5,'#ffc83d')+ov(74,88,11,11,'#4a4350')+ov(74,88,4,4,'#ffc83d')},
  blender:{in:['strawberry','milk'],out:['shake'],pic:box('#ff9ecb','#ec74ad',pa('M28 10H72L68 42H32Z','#eaf6ff')+pa('M30 22H70L68 42H32Z','#ff9db8',no)+pa('M28 10H72L68 42H32Z')+re(24,3,52,9,4,'#6b7a90'))}
};
const beast=(ears,c,more='',belly='#fff')=>ears+pa('M20 99Q20 74 50 74Q80 74 80 99Z',c)+ov(50,96,15,14,belly,no)+ov(50,50,34,31,c)+more;
const cheeks=ov(26,60,5,4,'#ff9d9d',no)+ov(74,60,5,4,'#ff9d9d',no);
const ANIMALS={
  bunny:beast(pa('M34 28Q18-6 32 0Q46 6 44 26ZM66 28Q82-6 68 0Q54 6 56 26Z','#f4eef8'),'#f4eef8',cheeks),
  bear:beast(ov(24,24,12,12,'#c08552')+ov(76,24,12,12,'#c08552')+ov(24,24,5,5,'#f2cfa5',no)+ov(76,24,5,5,'#f2cfa5',no),'#c08552',ov(50,61,16,12,'#f2cfa5',no),'#f2cfa5'),
  cat:beast(pa('M20 40L20 8L44 24ZM80 40L80 8L56 24Z','#ffab5e'),'#ffab5e',pa('M50 20V28M40 21L42 28M60 21L58 28M18 54L4 50M18 60L4 62M82 54L96 50M82 60L96 62')),
  pig:beast(pa('M22 34L14 12L40 22ZM78 34L86 12L60 22Z','#ff9fb4'),'#ffb3c4',cheeks,'#ffd9e1'),
  frog:beast(ov(30,22,13,13,'#7ccf6b')+ov(70,22,13,13,'#7ccf6b'),'#7ccf6b',cheeks,'#e6f8c8'),
  fox:beast(pa('M20 40L16 6L44 24ZM80 40L84 6L56 24Z','#f4743b'),'#f4743b',pa('M17 54Q32 48 50 62Q68 48 83 54Q80 80 50 81Q20 80 17 54Z','#fff',no)+ov(50,50,34,31,'none')),
  chick:beast(pa('M42 22Q36 6 46 10Q50 0 54 10Q64 6 58 22Z','#ffd84d'),'#ffe169',cheeks,'#fff3c0')
};
const FACES3={   // drawn over the machines and the animals, around 50, 50
  ok:ov(34,42,4.5,6,'#33231b',no)+ov(66,42,4.5,6,'#33231b',no)+ov(35.5,40,1.7,2.2,'#fff',no)+ov(67.5,40,1.7,2.2,'#fff',no)+pa('M42 54Q50 62 58 54'),
  happy:pa('M27 44Q34 34 41 44M59 44Q66 34 73 44')+pa('M38 51H62Q61 67 50 67Q39 67 38 51Z','#a02c3c')+pa('M43 63Q50 57 57 63Q50 69 43 63Z','#ff8a9b',no),
  yuck:pa('M27 36L39 42L27 48M73 36L61 42L73 48')+pa('M34 57Q40 51 45 57Q50 62 55 57Q60 51 66 57')+pa('M47 59H61V67Q61 74 54 74Q47 74 47 67Z','#ff7f98')
};
const svg100=(s,more='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="300" height="300" ${more}><g ${INK}>${s}</g></svg>`;
const PICS={sails:SAILS};
for(const k in THINGS)PICS[k]=THINGS[k];
for(const k in FARM)PICS['farm:'+k]=FARM[k];
for(const k in MACHINES)PICS[k]=MACHINES[k].pic;
Object.assign(PICS,ANIMALS);for(const k in FACES3)PICS['face:'+k]=FACES3[k];
let pics=null;   // name -> canvas
const loadPics=async()=>pics??=Object.fromEntries(await Promise.all(Object.entries(PICS).map(async([k,s])=>{
  const i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(svg100(s));await i.decode();
  const c=document.createElement('canvas');c.width=c.height=300;c.getContext('2d').drawImage(i,0,0,300,300);return[k,c]})));

/* ---------- levels ---------- */
// [what, along, across, wish]: along goes from the farm (0) to the animals (1), across is 0 to 1. An upright screen turns the plan by itself.
// Every level brings one new idea, said in the comment beside it.
const BAKES=[
  {n:'Juice for the bear',at:[['apple',0,.5],['press',.5,.5],['bear',1,.5,'juice']]},   // one belt after another
  {n:'Two hungry friends',at:[['apple',0,.1],['strawberry',0,.9],['pot',.5,.1],['press',.5,.9],['bear',1,.1,'juice'],['pig',1,.9,'jam']]},   // two at once, each to its own machine
  {n:'Fresh bread',at:[['wheat',0,.1],['water',0,.9],['oven',.5,.5],['frog',1,.5,'bread']]},   // a machine that needs two things
  {n:'Pie for the fox',at:[['apple',0,.1],['wheat',0,.9],['mill',.35,.9],['piemaker',.7,.45],['fox',1,.45,'pie']]},   // one of the two has to be made first
  {n:'The generous cow',at:[['egg',0,.1],['milk',0,.8],['mixer',.5,.25],['bunny',1,.2,'cake'],['cat',1,.95,'butter']]},   // the cow gives two things
  {n:'Butter cookies',at:[['wheat',0,.1],['milk',0,.8],['mill',.35,.05],['tray',.68,.35],['chick',1,.2,'cookie'],['cat',1,.95,'milk']]},   // two things from the cow, one of them to a machine
  {n:'Toast and jam',at:[['wheat',0,0],['water',0,.5],['strawberry',0,1],['oven',.38,.15],['pot',.38,.95],['toaster',.7,.55],['pig',1,.55,'toast']]},   // two made things come together
  {n:'The tractor',at:[['wheat',0,.15],['apple',0,.9],['tractor',.35,.2],['piemaker',.68,.8],['bunny',1,.1,'hay'],['bear',1,.85,'pie']]},   // a machine that gives two things
  {n:'Pancake morning',at:[['wheat',0,0],['egg',0,.5],['milk',0,1],['mill',.34,.02],['pan',.68,.45],['chick',1,.35,'pancake'],['cat',1,1,'butter']]},   // a machine that needs three things
  {n:'Shake and cookies',at:[['wheat',0,0],['milk',0,.5],['strawberry',0,1],['mill',.34,0],['tray',.68,.2],['blender',.68,.92],['frog',1,.15,'cookie'],['pig',1,.92,'shake']]},   // both things of the cow go to machines
  {n:'Three friends',at:[['wheat',0,0],['egg',0,.5],['milk',0,1],['tractor',.36,.05],['pan',.68,.52],['bunny',1,0,'hay'],['fox',1,.5,'pancake'],['cat',1,1,'butter']]},   // three animals
  {n:'The big party',rows:4,at:[['wheat',0,0],['water',0,.333],['strawberry',0,.667],['milk',0,1],['oven',.3,.12],['pot',.37,.6],['toaster',.68,.28],['blender',.68,.78],['frog',1,.12,'toast'],['chick',1,.56,'shake'],['cat',1,1,'butter']]}   // everything together
];
const baked=l=>!!store.get('bake:'+l.n);
const bakeCard=l=>{const who=l.at.filter(a=>a[3]),k=who.length,put=(s,x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z})">${s}</g>`,face=(a,x,y,z)=>put(ANIMALS[a[0]]+FACES3.happy,x,y,z);   // the animals and what they wish for
  return`<svg viewBox="0 0 160 100"><rect width="160" height="100" fill="${['#ffe3ec','#e2f4d8','#ddeefc','#fff0c9'][BAKES.indexOf(l)%4]}"/><g ${INK}>${k===1?face(who[0],8,26,.74)+ov(116,44,36,34,'#fff')+ov(79,62,4,3.5,'#fff')+put(THINGS[who[0][3]],92,20,.48):who.map((a,i)=>{const x=160/k*(i+.5)+(k===2?4:0);return face(a,x-23,52,.46)+ov(x,27,23,22,'#fff')+put(THINGS[a[3]],x-16,11,.32)}).join('')}</g></svg>`};

/* ---------- the factory ---------- */
const bakeCv=$('#bakeCv');
let bake=null;   // {i, nodes, belts, drag, hint, bits, t, won, up, w, h, s: pixels of one machine}
const loud=()=>cur==='bakery'&&!bake.won;
const tune=(...m)=>m.forEach((n,i)=>setTimeout(()=>{if(cur==='bakery')playNote(n)},i*110));
async function openBake(i){
  wakeAudio();try{await loadPics()}catch(e){console.error(e);return toast("Couldn't open")}
  bake={i,belts:[],drag:null,hint:null,bits:[],t:0,won:0,nodes:BAKES[i].at.map(([id,u,v,wish])=>({id,u,v,k:wish?'eat':FARM[id]?'farm':'make',outs:wish?[]:FARM[id]?GIVES[id]||[id]:MACHINES[id].out,in:wish?[wish]:MACHINES[id]?.in||[],
    have:{},got:0,busy:0,ready:[],next:0,mood:'ok',until:0,hop:-9}))};
  $('#bakeEnd').hidden=true;show('bakery');sizeBake();if(!i)bake.hint={at:0,soon:.8};bakeLast=0;if(!bakeRaf)bakeRaf=requestAnimationFrame(bakeLoop);
}
const feel=(n,mood,time=.9)=>{n.mood=mood;n.until=bake.t+time;n.hop=bake.t};
const outOf=n=>bake.belts.filter(b=>b.a===n&&!b.bad);
const free=(b,gap)=>!b.things.length||b.things.at(-1)>=gap;   // is there room for one more at the start of the belt
function bakeStep(dt){
  const B=bake;B.t+=dt;
  for(const n of B.nodes){
    if(B.t>n.until)n.mood='ok';
    if(n.k==='farm')for(const b of outOf(n)){if(free(b,EVERY))b.things.push(0)}
    if(n.k!=='make')continue;
    if(!n.busy&&n.ready.length<n.outs.length&&n.in.every(t=>n.have[t]>0)){n.in.forEach(t=>n.have[t]--);n.busy=WORK}
    if(n.busy){n.busy=Math.max(0,n.busy-dt);if(!n.busy){n.ready=[...n.outs];feel(n,'happy',.6);steam(n.x,n.y-B.s*.5,8,'#ffffff');if(loud())playNote(79)}}
    for(const t of[...n.ready]){const o=outOf(n).filter(b=>b.t===t);for(let i=0;i<o.length;i++){const b=o[(n.next+i)%o.length];if(free(b,GAP)){b.things.push(0);n.next=(n.next+i+1)%o.length;n.ready.splice(n.ready.indexOf(t),1);break}}}   // shares between its belts; a thing without a belt waits and never stops the other one
  }
  for(const b of[...B.belts]){
    if(b.bad){b.things=b.things.map(d=>d-dt*SPEED*1.4).filter(d=>d>0);if(!b.things.length)dropBelt(b);continue}
    const n=b.b,t=b.t,likes=n.in.includes(t),room=!likes||n.k==='eat'||(n.have[t]||0)<STORE,end=b.len-(room?.25:.78);
    b.things.forEach((d,i)=>{b.things[i]=Math.max(d,Math.min(d+dt*SPEED,i?b.things[i-1]-GAP:end))});
    if(!room||!b.things.length||b.things[0]<end-1e-6)continue;
    if(!likes){b.bad=true;feel(n,'yuck',1.3);if(loud())tune(50,46);continue}
    b.things.shift();
    if(n.k==='make'){n.have[t]=(n.have[t]||0)+1;n.hop=B.t;continue}
    feel(n,'happy');if(n.got<ORDER){n.got++;steam(n.x,n.y-B.s*.1,6,'#ff7f98');if(loud())tune(67+n.got*2,72+n.got*2);if(B.nodes.every(n=>n.k!=='eat'||n.got>=ORDER))winBake()}
  }
  if(B.hint){B.hint.at+=dt;if(B.hint.at>HINT+(B.hint.soon||0)){B.hint=B.hint.soon&&!B.belts.length?{at:0,soon:.8}:null}}
  B.bits=B.bits.filter(p=>{p.life-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.life>0});
}
function winBake(){
  const B=bake;B.won=B.t;B.drag=B.hint=null;store.set('bake:'+BAKES[B.i].n,true);tune(60,64,67,72,76);
  for(let i=0;i<130;i++)B.bits.push({x:rnd(0,B.w),y:rnd(-B.h*.5,0),vx:rnd(-20,20),vy:rnd(40,160),g:90,life:rnd(2,3.6),r:rnd(.03,.07)*B.s,c:COLORS[i%11]});
}
function steam(x,y,n,c){for(let i=0;i<n;i++){const a=i/n*6.28,v=bake.s*rnd(.3,.7);bake.bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:0,life:rnd(.3,.6),r:rnd(.05,.1)*bake.s,c})}}

/* ---------- belts ---------- */
const spot=(b,d)=>{const i=Math.max(0,Math.min(b.pts.length-1.001,d/b.len*(b.pts.length-1))),j=Math.floor(i),f=i-j,p=b.pts[j],q=b.pts[j+1];return[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,Math.atan2(q[1]-p[1],q[0]-p[0])]};
function evenly(p,step){   // the same line, with a point every `step` pixels
  const at=[0];for(let i=1;i<p.length;i++)at.push(at[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const len=at.at(-1),n=Math.max(2,Math.round(len/step)),o=[];let j=0;
  for(let i=0;i<=n;i++){const d=len*i/n;while(j<p.length-2&&at[j+1]<d)j++;const f=(d-at[j])/(at[j+1]-at[j]||1);o.push([p[j][0]+(p[j+1][0]-p[j][0])*f,p[j][1]+(p[j+1][1]-p[j][1])*f])}
  return{pts:o,len};
}
function layBelt(b){   // from the finger's line to a smooth belt between the two middles
  const{s,w,h,up}=bake,away=(p,n)=>Math.hypot(p[0]-n.x,p[1]-n.y)>s*.62;
  let mid=b.line.map(([u,v])=>up?[v*w,u*h]:[u*w,v*h]).filter(p=>away(p,b.a)&&away(p,b.b));
  let{pts}=evenly([[b.a.x,b.a.y],...mid,[b.b.x,b.b.y]],s*.1);
  for(let k=0;k<12;k++)pts=pts.map((p,i)=>i&&i<pts.length-1?[(pts[i-1][0]+p[0]*2+pts[i+1][0])/4,(pts[i-1][1]+p[1]*2+pts[i+1][1])/4]:p);
  const e=evenly(pts,s*.1);b.pts=e.pts;b.len=e.len/s;
}
function addBelt(a,b,px){
  if(a.k==='eat'||b.k==='farm'){[a,b]=[b,a];px=[...px].reverse()}   // drawn from the animal back to the machine is fine too
  if(a===b||a.k==='eat'||b.k==='farm')return null;
  const{w,h,up}=bake,fits=a.outs.filter(t=>b.in.includes(t)),t=fits.find(t=>!bake.belts.some(o=>o.a===a&&o.b===b&&o.t===t))||fits[0]||a.outs[0],belt={a,b,t,things:[],bad:false,line:px.map(([x,y])=>up?[y/h,x/w]:[x/w,y/h])};
  bake.belts=bake.belts.filter(o=>o.a!==a||o.b!==b||fits.length&&o.t!==t);bake.belts.push(belt);layBelt(belt);feel(b,'happy',.4);a.hop=bake.t;if(loud())playNote(72);return belt;
}
function dropBelt(b){bake.belts=bake.belts.filter(o=>o!==b);for(let d=.6;d<b.len-.3;d+=.45){const[x,y]=spot(b,d);steam(x,y,3,'#b8c2d6')}}
const nodeAt=(x,y,r=.8)=>bake.nodes.map(n=>[Math.hypot(x-n.x,y-n.y)/bake.s,n]).sort((a,b)=>a[0]-b[0]).find(a=>a[0]<r)?.[1];
const beltAt=(x,y)=>{let best=.38,hit=null;for(const b of bake.belts)for(const p of b.pts){const d=Math.hypot(p[0]-x,p[1]-y)/bake.s;if(d<best){best=d;hit=b}}return hit};
const inBake=e=>{const r=bakeCv.getBoundingClientRect();return[Math.max(0,Math.min(r.width,e.clientX-r.left)),Math.max(0,Math.min(r.height,e.clientY-r.top))]};
bakeCv.addEventListener('pointerdown',e=>{
  e.preventDefault();if(bake.drag||bake.won)return;try{bakeCv.setPointerCapture(e.pointerId)}catch(x){}
  const p=inBake(e),n=nodeAt(...p,.72);bake.hint=null;bake.drag={id:e.pointerId,from:n,belt:n?null:beltAt(...p),px:[p]};if(n)n.hop=bake.t});
bakeCv.addEventListener('pointermove',e=>{const d=bake?.drag;if(d?.id===e.pointerId)for(const x of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])d.px.push(inBake(x))});
bakeCv.addEventListener('pointerup',e=>{
  const d=bake?.drag;if(d?.id!==e.pointerId)return;bake.drag=null;const p=inBake(e),moved=Math.max(...d.px.map(q=>Math.hypot(q[0]-d.px[0][0],q[1]-d.px[0][1])));
  if(d.belt){if(moved<bake.s*.35){dropBelt(d.belt);playNote(55)}return}
  if(!d.from)return;const to=nodeAt(...p,1);
  if(!to||!addBelt(d.from,to,d.px)){if(moved>bake.s*.5)steam(...p,6,'#b8c2d6')}});
bakeCv.addEventListener('pointercancel',e=>{if(bake?.drag?.id===e.pointerId)bake.drag=null});

const HINT=3.4;
function nextBelt(){   // the first belt still missing, starting from the farm
  const maker=t=>bake.nodes.find(n=>n.outs.includes(t)),need=n=>{for(const t of n.in){const m=maker(t),deep=need(m);if(deep)return deep;if(!outOf(m).some(b=>b.b===n&&b.t===t))return[m,n]}return null};
  for(const n of bake.nodes)if(n.k==='eat'&&n.got<ORDER){const f=need(n);if(f)return f}
  return null;
}
$('#bakeHint').onclick=()=>{if(bake.won)return;if(nextBelt())bake.hint={at:0};else bake.nodes.forEach(n=>{if(n.k==='eat')n.hop=bake.t})};   // all belts are there: just wait
$('#bakeAgain').onclick=()=>openBake(bake.i);
$('#bakeNext').onclick=()=>openBake((bake.i+1)%BAKES.length);

/* ---------- drawing ---------- */
function sizeBake(){
  const st=$('#bakeStage'),w=st.clientWidth,h=st.clientHeight,up=h>w,long=up?h:w,wide=up?w:h,s=Math.min(wide/(BAKES[bake.i].rows===4?5.2:4.5),long/(up?8.6:8),190),r=Math.min(2,devicePixelRatio||1),B=bake;
  Object.assign(B,{w,h,s,up,r,drag:null});bakeCv.width=w*r;bakeCv.height=h*r;
  for(const n of B.nodes){const a=s*.86+n.u*(long-s*1.72),c=s*.76+n.v*(wide-s*1.52);n.x=up?c:a;n.y=(up?a:c)+(n.k==='eat'?s*.2:-s*.2)}   // the middle of the body: a sign hangs below, a wish floats above
  B.belts.forEach(layBelt);
  const c=B.ground=document.createElement('canvas');c.width=w*r;c.height=h*r;const g=c.getContext('2d');g.scale(r,r);if(up)g.transform(0,1,1,0,0,0);
  g.fillStyle='#fff3dd';g.fillRect(0,0,long,wide);const q=s*.8;g.fillStyle='#ffeac6';for(let i=0;i*q<long;i++)for(let j=i%2;j*q<wide;j+=2)g.fillRect(i*q,j*q,q,q);
  const edge=(x,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,0);for(let y=0;y<=wide+4;y+=4)g.lineTo(x+Math.sin(y/s*3.2)*s*.09,y);g.lineTo(0,wide);g.fill()};edge(s*1.78,'#93cf72');edge(s*1.64,'#b5e08f');
  g.fillStyle='#8fcb6c';for(let i=0;i<26;i++){const x=fogHash(i,1,2)*s*1.4,y=fogHash(i,5,3)*wide;g.beginPath();g.arc(x,y,s*.035,0,7);g.arc(x+s*.07,y+s*.03,s*.028,0,7);g.fill()}
  g.fillStyle='#ffd3de';g.fillRect(long-s*1.7,0,s*1.7,wide);g.fillStyle='#ffc2d1';for(let y=0;y<wide;y+=s*.6)g.fillRect(long-s*1.7,y,s*1.7,s*.3);g.fillStyle='#fff';g.fillRect(long-s*1.74,0,s*.08,wide);
}
function stamp(g,name,x,y,size,turn=0,sx=1,sy=1){g.save();g.translate(x,y);if(turn)g.rotate(turn);g.scale(sx,sy);g.drawImage(pics[name],-size/2,-size/2,size,size);g.restore()}
function track(g,pts,s,ghost){
  g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.lineCap=g.lineJoin='round';
  if(ghost){g.setLineDash([s*.02,s*.24]);g.strokeStyle='#ff8a2f';g.lineWidth=s*.13;g.stroke();g.setLineDash([]);return}
  for(const[c,w]of[['#4f5b73',.42],['#8a97b1',.33],['#74819c',.25]]){g.strokeStyle=c;g.lineWidth=s*w;g.stroke()}
}
function pill(g,x,y,w,h,r){g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,r);g.fillStyle='#fff';g.fill();g.strokeStyle='#5b3a29';g.lineWidth=h*.07;g.stroke()}
function drawBake(){
  const B=bake,{s,t}=B,g=bakeCv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(B.ground,0,0);g.setTransform(B.r,0,0,B.r,0,0);g.imageSmoothingQuality='high';
  for(const b of B.belts){track(g,b.pts,s);g.strokeStyle='#c3cce0';g.lineWidth=s*.035;
    for(let d=(b.bad?-t:t)*SPEED%.4;d<b.len;d+=.4){if(d<0)continue;const[x,y,a]=spot(b,d),c=Math.cos(a)*s*.05,q=Math.sin(a)*s*.05;g.beginPath();g.moveTo(x-c+q*1.4,y-q-c*1.4);g.lineTo(x+c,y+q);g.lineTo(x-c-q*1.4,y-q+c*1.4);g.stroke()}}
  const d=B.drag;let aim=null;
  if(d?.from&&d.px.length>1){track(g,[[d.from.x,d.from.y],...d.px],s);aim=nodeAt(...d.px.at(-1),1);if(aim===d.from)aim=null}
  for(const b of B.belts)for(const at of b.things){const[x,y]=spot(b,at);stamp(g,b.t,x,y-s*.05,s*.46)}
  for(const n of B.nodes)drawNode(g,n,n===aim||n===d?.from);
  if(d?.from&&d.px.length>1){const o=d.from,all=o.k==='eat'?o.in:o.outs,fits=aim?all.filter(t=>aim.in.includes(t)):[],[x,y]=d.px.at(-1);(fits.length?fits:all).forEach((t,i,l)=>stamp(g,t,x+(i-(l.length-1)/2)*s*.36,y,s*.4))}   // the belt takes what the machine under the finger likes
  if(B.hint&&B.hint.at>=(B.hint.soon||0)){const f=nextBelt();if(f){const k=((B.hint.at-(B.hint.soon||0))%(HINT/2))/(HINT/2),e=Math.min(1,k*1.35),q=e*e*(3-2*e),[a,b]=f,x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q;
    track(g,[[a.x,a.y],[x,y]],s,true);g.font=`${s*.62}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='top';g.fillStyle='#000';g.fillText('👆',x,y)}}
  for(const p of B.bits){g.globalAlpha=Math.min(1,p.life*3);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}g.globalAlpha=1;
}
function drawNode(g,n,lit){
  const{s,t,won}=bake,since=t-n.hop,hop=since<.45?Math.sin(since/.45*Math.PI):0,party=won&&n.k==='eat'?Math.abs(Math.sin((t-won)*5))*.12:0;let sx=1+hop*.08,sy=1-hop*.08,turn=0,x=n.x,y=n.y-party*s;
  if(n.busy){turn=Math.sin(t*26)*.035;sy*=1+Math.sin(t*20)*.04}
  if(n.mood==='yuck')x+=Math.sin(t*28)*s*.04;
  if(lit){g.fillStyle='rgba(255,214,51,.75)';g.beginPath();g.arc(n.x,n.y,s*.66,0,7);g.fill()}
  g.fillStyle='rgba(70,50,30,.18)';g.beginPath();g.ellipse(n.x,n.y+s*.48,s*.44,s*.09,0,0,7);g.fill();
  stamp(g,n.k==='farm'?'farm:'+n.id:n.id,x,y,s,turn,sx,sy);
  if(n.id==='mill')stamp(g,'sails',x,y-s*.26,s*.62,t*(n.busy?7:.5));
  if(n.k==='make')stamp(g,'face:'+n.mood,x,y+s*.15,s*.62,turn);
  if(n.k==='eat')stamp(g,'face:'+(won?'happy':n.mood),x,y+s*.02,s*.8);
  if(n.k==='farm'){const k=n.outs.length;pill(g,n.x,n.y+s*.62,s*(.1+.36*k),s*.4,s*.13);return n.outs.forEach((o,i)=>stamp(g,o,n.x+(i-(k-1)/2)*s*.36,n.y+s*.62,s*.32))}
  if(n.k==='make'){   // the sign: what goes in, and what comes out
    const c=s*.36,k=n.in.length,m=n.outs.length,wide=c*(k+m)+s*.34,yy=n.y+s*.64;pill(g,n.x,yy,wide,s*.42,s*.13);let at=n.x-wide/2+s*.08+c/2;
    for(const i of n.in){g.globalAlpha=n.have[i]||n.busy?1:.5;stamp(g,i,at,yy,s*.32);g.globalAlpha=1;at+=c}
    at-=c/2-s*.02;g.fillStyle='#ff8a2f';g.beginPath();g.moveTo(at,yy-s*.09);g.lineTo(at+s*.13,yy);g.lineTo(at,yy+s*.09);g.fill();n.outs.forEach((o,i)=>stamp(g,o,n.x+wide/2-s*.07-c*(m-i-.5),yy,s*.35));
    n.ready.forEach((o,i,l)=>stamp(g,o,n.x+(i-(l.length-1)/2)*s*.45,n.y-s*(.5+Math.abs(Math.sin(t*4))*.12),s*.5));   // finished, and waiting for a belt
    return;
  }
  const by=n.y-s*.68;pill(g,n.x,by,s*1.16,s*.52,s*.2);stamp(g,n.in[0],n.x-s*.28,by,s*.44);
  for(let i=0;i<ORDER;i++){g.beginPath();g.arc(n.x+s*(.08+i*.18),by,s*.07,0,7);g.fillStyle=i<n.got?'#43a047':'#e3e3e3';g.fill()}
}
let bakeLast=0,bakeRaf=0;
function bakeLoop(now){
  bakeRaf=0;if(cur!=='bakery')return;
  bakeStep(Math.min(.05,bakeLast?(now-bakeLast)/1000:0));bakeLast=now;drawBake();
  if(bake.won&&bake.t-bake.won>1.4)$('#bakeEnd').hidden=false;
  bakeRaf=requestAnimationFrame(bakeLoop);
}
addEventListener('resize',()=>{if(cur==='bakery')sizeBake()});
