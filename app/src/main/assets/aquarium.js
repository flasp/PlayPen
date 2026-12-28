/* Aquarium: the child colors a sea animal, and it swims in their tank with all the others they made.
   A touch in the water drops food, a touch on an animal makes it somersault, and a long press takes it out to be colored again. */
const Aqua=(()=>{   // closed off, so that its names can't clash with those of the other games
const cv=$('#aqCv'),pv=$('#aqPaintCv'),TAU=Math.PI*2,{sin,cos,min,max,hypot,random,floor,round,abs,sqrt,exp}=Math,some=(a,b)=>a+random()*(b-a),clamp=(v,a,b)=>min(b,max(a,v));
const PW=900,PH=640,INK='#22304f',HOLD=1.2,MOST=60;   // the paper an animal is drawn on; seconds to take an animal out; animals in the water at once
const PAINTS=['#e53935','#fb8c00','#fdd835','#9ccc65','#2e7d32','#26c6da','#1e88e5','#8e24aa','#ec407a','#ffb3c7','#c5a3ff','#ffcc99','#795548','#212121','#ffffff','rainbow'];

/* ---------- the animals, looking right ----------
   parts: from back to front, each can be filled with a tap; [path, k] lies on part k and is cut off at its edge. eyes: x, y, size. */
const dot=(x,y,r)=>`M${x-r} ${y} a${r} ${r} 0 1 0 ${2*r} 0 a${r} ${r} 0 1 0 ${-2*r} 0 Z`;
const leg=(x,d,w=34,y=350,l=590)=>`M${x-w} ${y} C${x-w} ${y+100} ${x+d-w} ${l-110} ${x+d-w*.8} ${l-30} C${x+d-w*.7} ${l+12} ${x+d+w*.7} ${l+12} ${x+d+w*.8} ${l-30} C${x+d+w} ${l-110} ${x+w} ${y+100} ${x+w} ${y} Z`;
const spikes=Array.from({length:44},(_,i)=>{const a=i/44*TAU,r=i%2?205:262;return`${i?'L':'M'}${round(470+r*cos(a))} ${round(320+r*.95*sin(a))}`}).join(' ')+' Z';
const ANIMALS=[
{n:'Fish',size:.25,parts:['M260 320 C200 250 130 180 80 185 C50 190 75 250 105 320 C75 390 50 450 80 455 C130 460 200 390 260 320 Z','M330 200 C350 80 500 50 600 120 C625 140 610 180 600 210 Z','M410 430 C380 520 430 580 510 570 C540 560 540 480 530 430 Z',
  'M215 320 C300 160 480 125 620 160 C745 195 825 260 832 320 C825 385 745 450 620 480 C480 515 300 480 215 320 Z',['M660 100 C600 240 600 400 660 540 L900 540 L900 100 Z',3],['M420 100 C370 250 370 390 420 540 L520 540 C480 390 480 250 520 100 Z',3],'M585 345 C550 300 470 300 440 335 C430 370 440 410 470 420 C530 425 575 395 585 345 Z'],
  eyes:[[715,275,34]],line:'M800 365 Q770 395 735 385'},
{n:'Angelfish',size:.25,parts:['M280 320 C230 260 170 215 105 215 C135 285 135 355 105 425 C170 425 230 380 280 320 Z','M600 190 C520 130 440 50 270 25 C330 100 320 190 330 290 Z','M600 450 C520 510 440 590 270 615 C330 540 320 450 330 350 Z',
  'M245 320 C330 195 460 130 560 145 C685 165 770 260 800 320 C770 380 685 475 560 495 C460 510 330 445 245 320 Z',['M610 90 C570 240 570 400 610 550 L680 550 C640 400 640 240 680 90 Z',3],['M430 90 C390 240 390 400 430 550 L510 550 C470 400 470 240 510 90 Z',3]],
  eyes:[[706,285,28]],line:'M785 345 Q760 365 738 352'},
{n:'Pufferfish',size:.24,parts:['M260 320 C210 260 160 230 110 235 C125 290 125 350 110 405 C160 410 210 380 260 320 Z',spikes,dot(470,320,212),['M200 380 C330 430 560 430 740 340 L740 640 L200 640 Z',2],[dot(400,190,30),2],[dot(490,150,22),2],[dot(330,270,24),2],[dot(470,250,26),2],'M480 340 C440 300 380 305 355 340 C350 380 370 410 400 415 C450 415 480 385 480 340 Z'],
  eyes:[[590,255,40]],line:'M668 345 Q640 385 596 372'},
{n:'Shark',size:.42,parts:['M200 305 C160 220 110 140 50 105 C45 190 75 260 105 310 C80 360 65 430 75 500 C135 460 180 390 210 330 Z','M390 220 C400 130 450 65 515 45 C515 115 545 170 595 215 Z',
  'M150 315 C260 220 420 170 580 180 C725 190 835 250 862 320 C850 405 720 455 560 455 C400 455 260 400 150 315 Z',['M150 315 C300 395 480 410 610 385 C710 365 800 370 900 330 L900 640 L100 640 Z',2],'M480 385 C455 470 400 530 335 565 C430 580 550 525 600 400 Z'],
  eyes:[[738,275,26]],line:'M812 372 Q770 400 725 384 M618 265 Q600 305 618 345 M655 262 Q637 302 655 340'},
{n:'Whale',size:.52,parts:['M175 270 C95 255 35 195 35 125 C90 120 130 145 152 180 C160 135 205 95 265 95 C268 165 235 235 190 275 Z','M120 225 C160 215 200 235 220 275 C290 170 450 120 600 135 C765 152 855 250 855 355 C855 480 730 545 550 545 C330 545 150 460 120 225 Z',
  ['M190 480 C380 480 520 400 660 400 C760 400 820 410 900 380 L900 640 L190 640 Z',1],'M500 420 C480 500 420 560 350 580 C440 610 560 560 590 440 Z'],
  eyes:[[715,315,24]],line:'M838 400 Q800 425 750 412 M640 545 Q655 495 645 450 M705 530 Q720 490 712 452'},
{n:'Turtle',size:.34,parts:['M300 370 C240 400 190 440 120 455 C150 520 270 510 350 400 Z','M640 370 C690 400 720 450 725 510 C670 520 600 470 575 390 Z','M660 340 C680 240 730 200 790 205 C855 212 882 265 870 315 C852 375 760 400 690 385 Z',
  'M200 365 C205 205 330 125 460 125 C590 125 700 205 710 365 C570 420 340 420 200 365 Z',['M390 185 L500 185 L545 270 L500 350 L390 350 L345 270 Z',3],['M150 200 L300 190 L345 270 L300 350 L150 350 Z',3],['M740 200 L590 190 L545 270 L590 350 L760 350 Z',3],'M545 385 C590 450 580 535 505 600 C445 560 420 460 440 385 Z'],
  eyes:[[795,272,24]],line:'M853 325 Q825 345 797 335'},
{n:'Octopus',size:.33,float:1,parts:[leg(300,-120),leg(600,120),leg(370,-60),leg(530,60),leg(450,0),
  'M450 45 C610 45 685 150 675 275 C668 370 610 425 450 425 C290 425 232 370 225 275 C215 150 290 45 450 45 Z',[dot(330,130,30),5],[dot(570,120,34),5],[dot(450,90,22),5],[dot(620,210,20),5]],
  eyes:[[385,265,42],[515,265,42]],line:'M405 345 Q450 385 495 345'},
{n:'Jellyfish',size:.29,float:1,parts:[leg(320,-30,20,300,560),leg(580,30,20,300,560),leg(400,-20,22,300,615),leg(500,20,22,300,615),
  'M225 300 C230 130 330 40 450 40 C570 40 670 130 675 300 C665 355 610 355 595 315 C580 360 515 360 500 318 C485 362 415 362 400 318 C385 360 320 360 305 315 C290 355 235 355 225 300 Z',[dot(330,150,34),4],[dot(570,150,34),4],[dot(450,95,28),4]],
  eyes:[[395,225,32],[505,225,32]],line:'M420 280 Q450 305 480 280'},
{n:'Seahorse',size:.3,float:1,parts:['M365 250 C290 225 255 270 262 330 C268 385 320 400 370 385 Z',
  'M500 60 C590 60 625 115 622 165 L720 190 C742 197 742 235 720 238 L600 245 C590 270 560 285 545 300 C590 360 590 440 535 495 C500 530 470 540 470 565 C470 590 510 590 510 565 C510 548 540 545 545 568 C552 610 510 632 470 628 C410 622 395 565 425 515 C445 480 440 460 410 430 C355 375 345 300 375 235 C395 190 395 170 400 140 C410 90 450 60 500 60 Z',
  ['M560 290 C500 330 500 420 560 490 L640 490 L640 290 Z',1],'M400 150 C370 130 360 100 375 75 L410 90 C410 60 425 35 450 25 L475 60 C490 40 510 30 535 35 L540 72 C480 65 420 90 400 150 Z'],
  eyes:[[540,145,30]],line:'M700 215 L680 215 M372 310 L500 345 M392 385 L515 410 M430 445 L525 465'},
{n:'Crab',size:.26,walk:1,parts:['M300 430 C240 440 190 480 180 560 C220 560 280 530 330 480 Z','M600 430 C660 440 710 480 720 560 C680 560 620 530 570 480 Z','M350 460 C310 490 280 530 285 600 C330 590 375 550 400 500 Z','M550 460 C590 490 620 530 615 600 C570 590 525 550 500 500 Z',
  'M290 380 C200 370 160 310 150 250 C110 230 70 190 80 120 C110 70 170 60 200 90 L165 160 L245 125 C270 190 240 230 200 250 C215 290 260 320 320 330 Z','M610 380 C700 370 740 310 750 250 C790 230 830 190 820 120 C790 70 730 60 700 90 L735 160 L655 125 C630 190 660 230 700 250 C685 290 640 320 580 330 Z',
  'M375 330 L365 215 L400 215 L415 330 Z M525 330 L535 215 L500 215 L485 330 Z','M450 270 C620 270 690 340 680 410 C665 500 570 540 450 540 C330 540 235 500 220 410 C210 340 280 270 450 270 Z',[dot(330,350,26),7],[dot(570,350,26),7],[dot(450,320,22),7]],
  eyes:[[380,195,38],[520,195,38]],line:'M380 430 Q450 500 520 430'}
];
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function ready(a){   // once per animal: its paths, its outline and its shape
  if(a.path)return a;a.path=a.parts.map(p=>new Path2D([].concat(p)[0]));
  a.shape=sheet(PW,PH);const s=a.shape.getContext('2d');s.fillStyle='#fff';a.path.forEach((p,i)=>{if(!Array.isArray(a.parts[i]))s.fill(p)});
  a.lines=sheet(PW,PH);const g=a.lines.getContext('2d');g.lineJoin=g.lineCap='round';g.strokeStyle=INK;g.lineWidth=13;
  a.path.forEach((p,i)=>on(g,a,i,()=>{g.globalCompositeOperation='destination-out';g.fill(p);g.globalCompositeOperation='source-over';g.stroke(p);if(Array.isArray(a.parts[i]))g.stroke(a.path[a.parts[i][1]])}));   // an animal's front hides the lines behind it
  g.stroke(new Path2D(a.line));
  for(const[x,y,r]of a.eyes)for(const[dx,dy,q,c]of[[0,0,1,'#fff'],[.18,.05,.62,INK],[.36,-.2,.22,'#fff']]){g.fillStyle=c;g.beginPath();g.arc(x+dx*r,y+dy*r,q*r,0,TAU);g.fill();if(q===1){g.lineWidth=8;g.stroke()}}
  return a;
}
function on(g,a,i,draw){g.save();if(Array.isArray(a.parts[i]))g.clip(a.path[a.parts[i][1]]);draw();g.restore()}
function compose(g,a,paint){   // paint outside the shape does not show, so little hands always stay inside the lines
  g.drawImage(a.shape,0,0);g.globalCompositeOperation='source-atop';if(paint)g.drawImage(paint,0,0,PW,PH);g.globalCompositeOperation='source-over';g.drawImage(a.lines,0,0);
}
function sprite(a,paint){const c=sheet(PW/2,PH/2),g=c.getContext('2d');g.scale(.5,.5);compose(g,ready(a),paint);return c}

/* ---------- choosing and coloring ---------- */
const paint=sheet(PW,PH),pc=paint.getContext('2d'),strokes=new Map();
let who=null,rec=null,dirty=false,color=PAINTS[0],hist=[],hue=0;   // rec: the saved animal that is being colored
function choose(){
  show('aqPick');const g=$('#aqGrid');g.scrollTop=0;if(g.children.length)return;
  ANIMALS.forEach(a=>{const b=document.createElement('button');b.className='card';b.setAttribute('aria-label',a.n);b.append(sprite(a));b.onclick=()=>color_(a);g.append(b)});
}
async function color_(a,r=null){   // r: an animal from the tank, to go on with
  let old;try{old=r&&await picture(r.blob)}catch(e){return toast("Couldn't open")}
  who=ready(a);rec=r;dirty=false;hist=[];strokes.clear();pc.clearRect(0,0,PW,PH);if(old)pc.drawImage(old,0,0);
  $('#aqBin').hidden=!r;show('aqPaint');look();
}
const picture=blob=>new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(blob);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no()};i.src=u});
function look(){const g=pv.getContext('2d');g.clearRect(0,0,PW,PH);compose(g,who,paint)}
function remember(){const c=sheet(PW,PH);c.getContext('2d').drawImage(paint,0,0);hist.push(c);if(hist.length>12)hist.shift();dirty=true}
const spot=e=>{const r=pv.getBoundingClientRect(),k=min(r.width/PW,r.height/PH);return[(e.clientX-r.left-(r.width-PW*k)/2)/k,(e.clientY-r.top-(r.height-PH*k)/2)/k,k]};
function pour(x,y){   // a tap fills the part under the finger
  let i=who.path.length;while(--i>=0){const p=who.parts[i];if(pc.isPointInPath(who.path[i],x,y)&&(!Array.isArray(p)||pc.isPointInPath(who.path[p[1]],x,y)))break}
  if(i<0)return;remember();const m=sheet(PW,PH),g=m.getContext('2d');
  if(color==='rainbow'){g.fillStyle=g.createLinearGradient(100,150,800,490);for(let k=0;k<=12;k++)g.fillStyle.addColorStop(k/12,`hsl(${k*50},90%,60%)`)}else g.fillStyle=color;
  on(g,who,i,()=>g.fill(who.path[i]));g.globalCompositeOperation='destination-out';for(let k=i+1;k<who.path.length;k++)on(g,who,k,()=>g.fill(who.path[k]));
  pc.drawImage(m,0,0);look();plop(3);
}
function brush(s,x,y){
  pc.lineWidth=56;pc.lineCap='round';const n=color==='rainbow'?max(1,round(hypot(x-s.x,y-s.y)/12)):1;
  for(let i=1;i<=n;i++){const a=s.x+(x-s.x)*i/n,b=s.y+(y-s.y)*i/n;pc.strokeStyle=color==='rainbow'?`hsl(${hue+=6},90%,60%)`:color;pc.beginPath();pc.moveTo(s.x+(x-s.x)*(i-1)/n,s.y+(y-s.y)*(i-1)/n);pc.lineTo(a,b);pc.stroke()}
  s.x=x;s.y=y;look();
}
pv.addEventListener('pointerdown',e=>{e.preventDefault();wakeAudio();try{pv.setPointerCapture(e.pointerId)}catch(x){}const[x,y]=spot(e);strokes.set(e.pointerId,{x,y,drawn:false})});
pv.addEventListener('pointermove',e=>{const s=strokes.get(e.pointerId);if(!s)return;const[x,y,k]=spot(e);
  if(!s.drawn){if(hypot(x-s.x,y-s.y)*k<14)return;remember();s.drawn=true}   // small fingers tremble: that is still a tap
  brush(s,x,y)});
pv.addEventListener('pointerup',e=>{const s=strokes.get(e.pointerId);strokes.delete(e.pointerId);if(s&&!s.drawn)pour(s.x,s.y)});
pv.addEventListener('pointercancel',e=>strokes.delete(e.pointerId));
PAINTS.forEach(c=>{const b=document.createElement('button');b.className='btn sw';b.setAttribute('aria-label',c==='rainbow'?'Rainbow':c);b.style.setProperty('--c',c==='rainbow'?'linear-gradient(135deg,#e53935,#fb8c00,#fdd835,#43a047,#1e88e5,#8e24aa)':c);b.onclick=()=>{color=c;mark()};b.c=c;$('#aqColors').append(b)});
const mark=()=>[...$('#aqColors').children].forEach(b=>b.classList.toggle('on',b.c===color));mark();
$('#aqUndo').onclick=()=>{const h=hist.pop();if(h){pc.clearRect(0,0,PW,PH);pc.drawImage(h,0,0);dirty=true;look()}};
async function save(){   // called by saveNow(), so also when the app goes to the background
  if(!dirty||cur!=='aqPaint')return;dirty=false;const a=who,r=rec||{fish:a.n,kid,t:Date.now()},fresh=!rec;rec=r;
  const pic=sprite(a,paint);r.blob=await new Promise(ok=>paint.toBlob(ok));
  let s=school.find(q=>q.rec===r);if(s)s.pic=pic;else if(fresh)s=join(r,a,pic);
  if(s)s.dive=true;
  try{const id=await dbPut(r);r.id=id}catch(e){toast("Couldn't save")}   // it still swims until the app closes
}
async function release(){dirty=true;await saveNow();tank()}
async function back(){if(cur==='aqPaint'&&!dirty&&!rec)return choose();await saveNow();tank()}   // nothing that was colored is ever lost
$('#aqGo').onclick=release;$('#aqAdd').onclick=choose;document.querySelectorAll('.aqBack').forEach(b=>b.onclick=back);
hold($('#aqBin'),async()=>{const r=rec;dirty=false;try{if(r.id!=null)await dbDel(r.id)}catch(e){return toast("Couldn't delete")}school=school.filter(s=>s.rec!==r);rec=null;tank()});

/* ---------- the tank ---------- */
let school=[],owner=null,food=[],bubbles=[],weeds=[],back_=null,w=0,h=0,m=0,raf=0,last=0,time=0,bub=0;
const fingers=new Map(),sand=x=>h*(.9+.018*sin(x/w*7+1)),scale=()=>m*min(1,sqrt(12/max(1,school.length)));   // a full tank has smaller animals
const width=s=>s.a.size*s.far*scale(),tall=s=>width(s)*PH/PW;
function join(r,a,pic){const s={rec:r,a,pic,x:some(.15,.85),y:a.walk?.85:some(.2,.7),vx:0,vy:0,face:random()<.5?1:-1,turn:1,far:some(.8,1.1),beat:some(0,TAU),way:null,joy:0,gulp:0,held:0,dive:false};s.turn=s.face;school.push(s);school.sort((a,b)=>width(b)-width(a));if(school.length>MOST)school.splice(school.findIndex(q=>q.rec===school.reduce((o,q)=>q.rec.t<o.rec.t?q:o).rec),1);return s}   // shortcut: past 60 the oldest rests in storage, show them in turns if a child gets there
async function open(){show('aqua');wakeAudio();
  if(owner!==kid){owner=kid;school=[];const me=kid;let all=[];try{all=(await dbAll()).filter(r=>r.fish&&(r.kid??1)===me)}catch(e){}
    for(const r of all.sort((a,b)=>b.t-a.t).slice(0,MOST)){const a=ANIMALS.find(q=>q.n===r.fish),img=a&&await picture(r.blob).catch(()=>null);if(owner!==me)return;if(img)join(r,a,sprite(a,img))}}
  if(cur==='aqua')tank()}
function tank(){
  show('aqua');fingers.clear();food=[];fit();$('#aqAdd').classList.toggle('call',!school.length);
  for(const s of school){s.held=0;if(s.dive){s.dive=false;s.x=.5;s.y=-.12;s.vy=.75;s.vx=0;s.way=[some(.3,.7),some(.4,.6)];s.splash=true}}
  last=performance.now();if(!raf)raf=requestAnimationFrame(frame);
}
function fit(){
  const W=cv.clientWidth,H=cv.clientHeight;if(W===w&&H===h&&back_)return;w=W;h=H;m=sqrt(w*h)*.95;
  const k=min(2,devicePixelRatio||1);cv.width=round(w*k);cv.height=round(h*k);scenery(k);
}
function scenery(k){   // everything that does not move, drawn once
  back_=sheet(cv.width,cv.height);const g=back_.getContext('2d');g.scale(k,k);let q=5;const rnd=(a,b)=>a+(q=q*48271%2147483647)/2147483647*(b-a),u=min(w,h);
  const water=g.createLinearGradient(0,0,0,h);[[0,'#8fe6f5'],[.4,'#43b9e6'],[1,'#1f6fbf']].forEach(c=>water.addColorStop(...c));g.fillStyle=water;g.fillRect(0,0,w,h);
  const hill=(y,a,f,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w+8;x+=8)g.lineTo(x,h*(y+a*sin(x/w*f+f)));g.lineTo(w,h);g.fill()};
  hill(.7,.05,9,'#2f86cc55');hill(.79,.035,13,'#2a6fb866');
  const coral=(x,s,c)=>{g.strokeStyle=c;g.lineCap='round';const twig=(x,y,a,l,t)=>{const X=x+sin(a)*l,Y=y-cos(a)*l;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();if(t>s*.05){twig(X,Y,a-rnd(.3,.6),l*.78,t*.72);twig(X,Y,a+rnd(.3,.6),l*.78,t*.72)}};twig(x,sand(x)+s*.1,rnd(-.1,.1),s*.4,s*.17)};
  coral(w*.13,u*.2,'#ff8fa3');coral(w*.71,u*.16,'#ffb06b');
  const stone=(x,r,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,sand(x)+r*.2,r*1.3,r,0,Math.PI,TAU);g.fill();g.fillStyle='#ffffff30';g.beginPath();g.ellipse(x-r*.35,sand(x)-r*.4,r*.45,r*.2,-.4,0,TAU);g.fill()};
  stone(w*.83,u*.1,'#6f86b5');stone(w*.9,u*.065,'#8b9cc7');stone(w*.3,u*.06,'#7d8fbd');
  g.fillStyle='#ffe2a3';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w+8;x+=8)g.lineTo(x,sand(x));g.lineTo(w,h);g.fill();
  for(let i=0;i<w*h/6000;i++){const x=rnd(0,w),y=rnd(sand(x)+6,h);g.fillStyle=i%3?'#eec77c':'#fff4d6';g.beginPath();g.ellipse(x,y,rnd(1.5,4),rnd(1,2.5),0,0,TAU);g.fill()}
  weeds=[.04,.08,.22,.26,.42,.46,.59,.78,.95,.985].map((x,i)=>({x:x*w,l:u*rnd(.22,.48),t:u*rnd(.018,.03),c:['#2fae7a','#58c46b','#1f9180'][i%3],s:rnd(0,TAU)}));
}
const roomy=(s,spots)=>{const free=p=>min(...school.map(q=>q===s?9e9:hypot((p[0]-(q.way||[q.x])[0])*w,(p[1]-(q.way||[0,q.y])[1])*h)));return spots.reduce((a,b)=>free(b)>free(a)?b:a)};   // where the others are not going, so that every animal can be seen
const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const under=(x,y)=>school.findLast(s=>hypot((x-s.x*w)/max(width(s)*.46,34),(y-s.y*h)/max(tall(s)*.46,34))<1);
function drop(x,y){food.push({x:x+some(-6,6),y,s:some(0,TAU),c:['#ff7043','#ffd54a','#c6f06a'][floor(random()*3)],age:0});if(food.length>50)food.shift()}
cv.addEventListener('pointerdown',e=>{e.preventDefault();wakeAudio();try{cv.setPointerCapture(e.pointerId)}catch(x){}
  const[x,y]=at(e),s=under(x,y);fingers.set(e.pointerId,{x,y,s});if(s)s.held=.001;else{for(let i=0;i<3;i++)drop(x+some(-.02,.02)*m,y+some(-.02,.02)*m);plop(floor(some(0,5)))}});
cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;const[x,y]=at(e);
  if(f.s){if(hypot(x-f.x,y-f.y)>30&&f.s.held){f.s.held=0;f.s=null}return}   // the finger left the animal: it swims on
  if(hypot(x-f.x,y-f.y)>.05*m){f.x=x;f.y=y;drop(x,y)}});
const lift=tap=>e=>{const f=fingers.get(e.pointerId);fingers.delete(e.pointerId);if(!f?.s)return;const s=f.s,was=s.held;s.held=0;if(tap&&was&&!s.joy){s.joy=.001;puff(s,7);plop(5+floor(some(0,4)))}};
cv.addEventListener('pointerup',lift(true));cv.addEventListener('pointercancel',lift(false));
function puff(s,n){for(let i=0;i<n;i++)bubbles.push({x:s.x*w+some(-.4,.4)*width(s),y:s.y*h+some(-.3,.3)*tall(s),r:some(.006,.016)*m,s:some(0,TAU)})}

function step(dt){
  time+=dt;
  for(const f of food){f.age+=dt;const y=sand(f.x)+4;f.y=min(y,f.y+.055*h*dt);if(f.y<y)f.x+=sin(time*2+f.s)*.012*m*dt}
  food=food.filter(f=>f.age<26);
  const taken=new Set();
  for(const s of[...school]){
    if(s.held){s.held+=dt;s.beat+=dt*9;if(s.held>HOLD){fingers.clear();s.held=0;color_(s.a,s.rec);return}continue}
    if(s.joy&&(s.joy+=dt/.9)>1)s.joy=0;s.gulp=max(0,s.gulp-dt*3);
    const W=width(s),low=s.a.walk?sand(s.x*w)/h-tall(s)/h*.3:.86-tall(s)/h*.4,high=.06+tall(s)/h*.4,side=min(.45,W/w*.5);
    let bite=null,best=1e9;for(const f of food){if(taken.has(f)||s.a.walk&&f.y<h*.8)continue;const d=hypot(f.x-s.x*w,f.y-s.y*h);if(d<best){best=d;bite=f}}
    if(bite){taken.add(bite);s.way=null}
    if(!bite&&(!s.way||hypot((s.way[0]-s.x)*w,s.a.walk?0:(s.way[1]-s.y)*h)<.06*m||random()<dt*.04))s.way=roomy(s,Array.from({length:6},()=>[some(side,1-side),some(high,max(high,low))]));
    // it aims with its mouth, not with its middle
    const tx=bite?bite.x/w-(s.a.float||s.a.walk?0:s.face*W*.36/w):s.way[0],ty=bite?bite.y/h:s.way[1],dx=(tx-s.x)*w,dy=s.a.walk?0:(ty-s.y)*h,d=hypot(dx,dy)||1;
    const v=(bite?.26:s.a.float?.05:s.a.walk?.045:.085)*m*(.8+.4*sin(s.far*50)**2)*min(1,d/(.05*m)+.15),k=1-exp(-(bite?3.5:1.3)*dt);
    s.vx+=(dx/d*v/m-s.vx)*k;s.vy+=(dy/d*v/m-s.vy)*k;s.x+=s.vx*m/w*dt;s.y+=s.vy*m/h*dt;
    if(s.a.walk&&s.y>low-.02)s.y+=(low-s.y)*min(1,6*dt);else if(s.a.walk)s.y+=.3*dt;
    if(!s.a.walk&&s.y>low)s.y+=(low-s.y)*min(1,(bite?0:3)*dt);
    if(s.splash&&s.y>.03){s.splash=false;puff(s,16);plop(1);plop(6)}
    if(abs(s.vx)>.02&&!(bite&&best<W*.6))s.face=s.vx>0?1:-1;s.turn+=(s.face-s.turn)*min(1,5*dt);
    s.beat+=dt*(s.a.float?2.4:s.a.walk?3+abs(s.vx)*90:3+hypot(s.vx,s.vy)*45);
    if(bite&&hypot((s.x*w+(s.a.float||s.a.walk?0:s.face*W*.36))-bite.x,s.y*h-bite.y)<max(W*(s.a.float||s.a.walk?.4:.2),16)){food.splice(food.indexOf(bite),1);s.gulp=1;if(random()<.5)puff(s,1)}
  }
  bub-=dt;if(bub<0){bub=some(.5,1.6);const x=w*[.18,.52,.87][floor(random()*3)];bubbles.push({x,y:sand(x),r:some(.004,.013)*m,s:some(0,TAU)})}
  for(const b of bubbles){b.y-=(.09+b.r/m*4)*h*dt;b.x+=sin(time*3+b.s)*.02*m*dt}bubbles=bubbles.filter(b=>b.y>-20);
}
function animal(g,s){
  const many=school.length>25,W=width(s),H=tall(s),p=s.pic,g1=s.gulp?sin(s.gulp*Math.PI)*.12:0;g.save();g.translate(s.x*w,s.y*h+(s.a.float?sin(s.beat*.7)*.012*m:s.a.walk?-abs(sin(s.beat))*.006*m:0));
  if(s.joy)g.rotate((1-(1-s.joy)**2)*TAU*s.face);
  if(s.held)g.rotate(sin(s.beat*2)*.06);
  if(!s.a.walk){const t=s.turn;g.scale(s.a.float&&s.a.eyes.length>1?1:abs(t)<.12?(t<0?-.12:.12):t,1);if(!s.a.float&&!s.joy)g.rotate(clamp(s.vy*2.2,-.4,.4))}
  g.scale(1+g1,1+g1);
  if(s.a.walk){g.rotate(sin(s.beat)*.03);g.drawImage(p,-W/2,-H/2,W,H)}
  else if(s.a.float){   // rows that sway more and more to the tips; each row leans to meet the next one
    const N=many?6:12,pulse=s.a.n==='Jellyfish'?sin(s.beat)*.05:0,X=v=>v*v*sin(s.beat-v*4)*W*.06,Y=v=>H*(v-.5)*(1+pulse);
    for(let i=0;i<N;i++){const v=i/N,y=Y(v),l=Y(v+1/N)-y,lean=(X(v+1/N)-X(v))/l,q=1-pulse*(1-v*2);g.save();g.transform(1,0,lean,1,X(v)-lean*y,0);g.drawImage(p,0,p.height*v,p.width,p.height/N,-W/2*q,y,W*q,l+.8);g.restore()}}
  else{   // the same with columns: the tail swings, the head stays
    const N=many?7:14,X=u=>(u+.13*(1-u)**2*(sin(s.beat)*.5+.5)-.5)*W,Y=u=>(1-u)**2*sin(s.beat+u*3)*H*.07;
    for(let i=0;i<N;i++){const u=i/N,x=X(u),l=X(u+1/N)-x,lean=(Y(u+1/N)-Y(u))/l;g.save();g.transform(1,lean,0,1,0,Y(u)-lean*x);g.drawImage(p,p.width*u,0,p.width/N,p.height,x,-H/2,l+.8,H);g.restore()}}
  g.restore();
  if(s.held>.25){g.strokeStyle='#ffffffd0';g.lineWidth=max(5,.01*m);g.lineCap='round';g.beginPath();g.arc(s.x*w,s.y*h,W*.56,-TAU/4,-TAU/4+TAU*min(1,(s.held-.25)/(HOLD-.25)));g.stroke()}
}
function draw(){
  const g=cv.getContext('2d'),k=cv.width/w;g.setTransform(1,0,0,1,0,0);g.drawImage(back_,0,0);g.setTransform(k,0,0,k,0,0);
  const sun=g.createLinearGradient(0,0,0,h*.86);sun.addColorStop(0,'#fff');sun.addColorStop(1,'#fff0');g.fillStyle=sun;
  for(let i=0;i<5;i++){const x=w*(.1+.22*i)+sin(time*.25+i*2)*w*.04,a=time*.5+i*1.7;g.globalAlpha=.13+.07*sin(a);g.beginPath();g.moveTo(x,0);g.lineTo(x+w*.07,0);g.lineTo(x-w*.02,h*.86);g.lineTo(x-w*.16,h*.86);g.fill()}g.globalAlpha=1;   // sunlight
  for(const q of weeds){g.fillStyle=q.c;g.beginPath();const y0=sand(q.x)+8,X=u=>q.x+sin(time*.9+q.s+u*3)*u*u*q.l*.16+sin(u*9+q.s)*q.t*.5;
    const T=u=>q.t*(1-u**3)*min(1,.35+u*4);
    for(let i=0;i<=16;i++){const u=i/16;g.lineTo(X(u)-T(u),y0-u*q.l)}for(let i=16;i>=0;i--){const u=i/16;g.lineTo(X(u)+T(u),y0-u*q.l)}g.fill()}
  for(const f of food){g.globalAlpha=min(1,(26-f.age)/2);g.fillStyle=f.c;g.beginPath();g.ellipse(f.x,f.y,max(4,.009*m),max(3,.0065*m),f.s+time,0,TAU);g.fill()}g.globalAlpha=1;
  for(const s of school)animal(g,s);
  for(const b of bubbles){g.fillStyle='#ffffff38';g.strokeStyle='#ffffffb0';g.lineWidth=1.5;g.beginPath();g.arc(b.x,b.y,b.r,0,TAU);g.fill();g.stroke();g.fillStyle='#ffffffd0';g.beginPath();g.arc(b.x-b.r*.35,b.y-b.r*.35,b.r*.22,0,TAU);g.fill()}
}
function frame(t){raf=0;if(cur!=='aqua'){fingers.clear();return}const dt=min(.05,(t-last)/1000);last=t;fit();step(dt);if(cur==='aqua')draw();raf=requestAnimationFrame(frame)}
function plop(k){   // a soft water drop, on the pentatonic scale
  if(!ac)return;const t=ac.currentTime,f=440*2**(([0,2,4,7,9][k%5]+12*floor(k/5)-5)/12),o=ac.createOscillator(),g=ac.createGain();
  o.frequency.setValueAtTime(f*.7,t);o.frequency.exponentialRampToValueAtTime(f,t+.07);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.36);o.onended=()=>g.disconnect();
}
return{open,save,back,step,draw,ANIMALS,sprite,get school(){return school},get food(){return food},get dirty(){return dirty}};
})();
