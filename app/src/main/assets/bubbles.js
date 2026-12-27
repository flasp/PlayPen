/* Bubbles, for the youngest: a press blows a bubble that grows until the finger lifts, a drag leaves a stream, a touch pops.
   Every finger plays by itself. Nothing to win, nothing to lose, and a few bubbles always float by. */
const Bubbles=(()=>{   // closed off, so that its names can't clash with those of the other games
const cv=$('#bubCv'),TAU=Math.PI*2,{sin,cos,min,max,hypot,random,floor,round}=Math,some=(a,b)=>a+random()*(b-a);
const GROW=2.4,FULL=.9,MOST=110;   // seconds to full size, seconds it wobbles there, bubbles at once
const TINTS=[['#ff5fa2','#ffd54a'],['#ff9a3d','#ff6fb5'],['#ffe04a','#5fe0a0'],['#58e08a','#4fc3ff'],['#4fd8ff','#b388ff'],['#a98bff','#ff7ac0']];
const TOYS_IN=['🦆','⭐','🐠','🐸','🦋','🌸','🍓','🐞','🐢','🚗'];
const TUNE=[0,2,4,7,9];   // the pentatonic scale: five notes that sound good in any order
let art=null,w=0,h=0,m=0,bubbles=[],drops=[],toys=[],tint=0,idle=0,raf=0,last=0,out=null,loud=true;
const fingers=new Map();
const small=()=>max(.06*m,28),biggest=()=>.27*m;

/* ---------- pictures, drawn once ---------- */
const sheet=s=>{const c=document.createElement('canvas');c.width=c.height=s;return c};
function bubbleArt([a,b]){
  const c=sheet(512),g=c.getContext('2d'),R=244,ball=()=>{g.beginPath();g.arc(256,256,R,0,TAU)};
  const glow=(x,y,r0,r1,stops)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(([at,col])=>q.addColorStop(at,col));g.fillStyle=q;ball();g.fill()};
  glow(256,256,0,R,[[0,'#ffffff18'],[.6,a+'26'],[.88,a+'73'],[.97,a+'d9'],[1,'#ffffffe6']]);
  glow(190,180,R*.75,R*1.36,[[0,b+'00'],[.75,b+'8c'],[1,b+'d9']]);   // the second color shines on the lower right
  g.lineCap='round';g.strokeStyle='#ffffffeb';g.lineWidth=34;g.beginPath();g.arc(256,256,R*.74,TAU*.56,TAU*.67);g.stroke();
  g.fillStyle='#ffffffeb';g.beginPath();g.arc(256+cos(TAU*.725)*R*.74,256+sin(TAU*.725)*R*.74,17,0,TAU);g.fill();
  g.strokeStyle='#ffffff80';g.lineWidth=16;g.beginPath();g.arc(256,256,R*.8,TAU*.07,TAU*.17);g.stroke();
  return c;
}
function toyArt(t){const c=sheet(192),g=c.getContext('2d');g.font='150px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,96,104);return c}

/* ---------- bubbles ---------- */
function add(x,y,r,o={}){
  const b={x,y,r,vx:0,vy:0,age:0,way:some(0,TAU),tint:tint++%TINTS.length,toy:null,held:false,full:0,...o};bubbles.push(b);
  if(bubbles.length>MOST){const old=bubbles.find(q=>!q.held);if(old)pop(old,true)}
  return b;
}
const surprise=chance=>random()<chance?floor(random()*TOYS_IN.length):null;
function pop(b,quiet){
  const i=bubbles.indexOf(b);if(i<0)return;bubbles.splice(i,1);
  const n=round(min(14,7+b.r/12));drops.push({x:b.x,y:b.y,r:b.r,age:0,tint:b.tint,n,turn:some(0,TAU)});
  if(quiet)return;
  plop(b.r);
  if(b.toy!=null){toys.push({i:b.toy,x:b.x,y:b.y,s:max(b.r*1.15,small()*1.3),vx:some(-.12,.12)*m,vy:-.45*m,rot:0,vr:some(-3,3),rest:0});chime()}
  if(b.r>=biggest())for(let k=0;k<14;k++){const a=k/14*TAU+some(-.2,.2),v=some(.35,.8)*m;add(b.x+cos(a)*b.r*.5,b.y+sin(a)*b.r*.5,some(.028,.055)*m,{vx:cos(a)*v,vy:sin(a)*v})}
}
const near=(x,y)=>{let hit=null,best=1;for(const b of bubbles){if(b.held)continue;const d=hypot(b.x-x,b.y-y)/(b.r+max(12,.02*m));if(d<best){best=d;hit=b}}return hit};

/* ---------- fingers ---------- */
const where=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function release(f){if(f.b){f.b.held=false;f.b=null}}
cv.addEventListener('pointerdown',e=>{
  e.preventDefault();wakeAudio();try{cv.setPointerCapture(e.pointerId)}catch(x){}
  const[x,y]=where(e),hit=near(x,y),f={x,y,sx:x,sy:y,b:null,does:hit?'pop':'blow'};fingers.set(e.pointerId,f);
  if(hit)pop(hit);else f.b=add(x,y,small(),{held:true,toy:surprise(.35)});
});
cv.addEventListener('pointermove',e=>{
  const f=fingers.get(e.pointerId);if(!f)return;const[x,y]=where(e);
  if(f.does==='pop'){   // a finger that started on a bubble pops all the others on its way
    const n=Math.ceil(hypot(x-f.x,y-f.y)/small())||1;for(let i=1;i<=n;i++){const hit=near(f.x+(x-f.x)*i/n,f.y+(y-f.y)*i/n);if(hit)pop(hit)}
    f.x=x;f.y=y;return}
  if(f.does==='blow'){   // small fingers tremble: the bubble goes along until the finger really leaves
    if(hypot(x-f.sx,y-f.sy)<max(24,f.b?f.b.r*.9:small())){f.x=x;f.y=y;if(f.b){f.b.x=x;f.b.y=y}return}
    release(f);f.does='stream';f.next=some(.03,.055)*m}
  for(let d;(d=hypot(x-f.x,y-f.y))>=f.next*2;){   // the same stream whether the finger is slow or fast
    const k=f.next*2/d,r=f.next;f.x+=(x-f.x)*k;f.y+=(y-f.y)*k;add(f.x+some(-.4,.4)*r,f.y+some(-.4,.4)*r,r);f.next=some(.026,.055)*m}
});
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{const f=fingers.get(e.pointerId);if(f){release(f);fingers.delete(e.pointerId)}}));

/* ---------- sound: small bubbles sing high, big ones low ---------- */
function tone(freq,from,at,long,vol){
  if(!ac||!loud)return;if(!out||out.context!==ac){out=ac.createDynamicsCompressor();out.connect(ac.destination)}   // many pops at once stay soft
  const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(freq*from,t);o.frequency.exponentialRampToValueAtTime(freq,t+.05);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+long);
  o.connect(g);g.connect(out);o.onended=()=>g.disconnect();o.start(t);o.stop(t+long+.02);
}
const hz=k=>440*2**((48+12*floor(k/5)+TUNE[k%5]-69)/12);
const note=r=>round(14*(1-min(1,max(0,Math.log(r/(.028*m))/Math.log(.27/.028)))));   // 14 for the smallest bubble, 0 for the biggest
function plop(r){const k=note(r);tone(hz(k),.5,0,.22+.03*(14-k),.28)}
function setSound(on){loud=on;$('#bubSound').textContent=on?'🔊':'🔇';$('#bubSound').setAttribute('aria-checked',on)}
$('#bubSound').onclick=()=>{setSound(!loud);store.set('bubSound',loud);if(loud)chime()};
function chime(){[10,12,14].forEach((k,i)=>tone(hz(k),1,.09+i*.08,.35,.1))}

/* ---------- time ---------- */
function step(dt){
  for(const b of[...bubbles]){
    b.age+=dt;
    if(b.held){
      if(b.r<biggest())b.r=min(biggest(),b.r+(biggest()-small())*dt/GROW);
      else if((b.full+=dt)>FULL){for(const f of fingers.values())if(f.b===b)f.b=null;pop(b)}
      continue}
    const k=1-Math.exp(-2.2*dt);b.vy+=(-(.075-.1*b.r/m)*h-b.vy)*k;b.vx+=(sin(b.age*1.1+b.way)*.03*m-b.vx)*k;b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)}if(b.x>w-b.r){b.x=w-b.r;b.vx=-Math.abs(b.vx)}
  }
  bubbles=bubbles.filter(b=>b.held||b.y>-b.r*1.2);
  for(const d of drops)d.age+=dt;drops=drops.filter(d=>d.age<.45);
  for(const t of toys){
    t.vy+=1.5*m*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.rot+=t.vr*dt;const floor_=h-t.s*.55;
    if(t.y>floor_){t.y=floor_;t.vy*=-.5;t.vx*=.7;t.vr*=.5;if(t.vy>-.12*m)t.vy=0}
    if(t.y>=floor_-1)t.rest+=dt;t.x=min(w-t.s/2,max(t.s/2,t.x));
  }
  toys=toys.filter(t=>t.rest<2.2);
  idle-=dt;if(!fingers.size&&idle<0&&bubbles.length<5){idle=some(.7,1.5);const r=some(.055,.11)*m;add(some(r,w-r),h+r,r,{toy:surprise(.5),age:1,vy:-.05*h})}
}
function paint(){
  const s=min(2,devicePixelRatio||1);if(cv.width!==round(w*s)||cv.height!==round(h*s)){cv.width=round(w*s);cv.height=round(h*s)}
  const c=cv.getContext('2d');c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,w,h);
  const toy=(i,x,y,size,rot)=>{c.save();c.translate(x,y);c.rotate(rot);c.drawImage(art.toys[i],-size/2,-size/2,size,size);c.restore()};
  for(const t of toys)toy(t.i,t.x,t.y,t.s*min(1,(2.2-t.rest)*4),t.rot);
  for(const b of bubbles){
    const fresh=b.age<.45?1-Math.exp(-b.age*14)*cos(b.age*22):1,shake=b.full?.03+.05*b.full/FULL:.022,q=sin(b.age*(b.full?26:3.4)+b.way)*shake;   // it wobbles harder just before it bursts
    if(b.toy!=null)toy(b.toy,b.x,b.y,b.r*1.15*fresh,sin(b.age*1.6+b.way)*.25);
    const R=b.r*fresh*512/488;c.drawImage(art.bubbles[b.tint],b.x-R*(1+q),b.y-R*(1-q),2*R*(1+q),2*R*(1-q));
  }
  c.lineCap='round';
  for(const d of drops){const k=d.age/.45,e=1-(1-k)**3;c.globalAlpha=1-k;
    for(let i=0;i<d.n;i++){const a=d.turn+i/d.n*TAU,q=d.r*(.85+.55*e);c.fillStyle=i%2?'#ffffff':TINTS[d.tint][i%4/2];c.beginPath();c.arc(d.x+cos(a)*q,d.y+sin(a)*q+d.r*.3*k*k,max(2.5,d.r*.085)*(1-k*.6),0,TAU);c.fill()}}
  c.globalAlpha=1;
}
function fit(){w=cv.clientWidth;h=cv.clientHeight;m=min(w,h)}
function frame(t){
  raf=0;if(cur!=='bubbles'){fingers.clear();return}
  const dt=min(.05,(t-last)/1000);last=t;fit();step(dt);paint();raf=requestAnimationFrame(frame);
}
function open(){
  show('bubbles');wakeAudio();setSound(store.get('bubSound',true));art=art||{bubbles:TINTS.map(bubbleArt),toys:TOYS_IN.map(toyArt)};fit();
  fingers.clear();bubbles=[];drops=[];toys=[];idle=1;
  [[.22,.62],[.5,.38],[.76,.68]].forEach(([x,y],i)=>add(w*x,h*y,(.1-.015*i)*m,{toy:i*3}));   // something to pop right away
  last=performance.now();if(!raf)raf=requestAnimationFrame(frame);
}
return{open,step,paint,note,pop,biggest,small,get bubbles(){return bubbles},set bubbles(v){bubbles=v},get toys(){return toys},fingers};
})();
