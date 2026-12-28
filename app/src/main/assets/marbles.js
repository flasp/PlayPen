/* Marble run: marbles keep dropping from a pipe, and the child draws ramps with a finger to lead them into the bucket.
   Nothing can be lost: a marble that misses grows a flower where it lands, and the next one is already on its way. */
const Marbles=(()=>{   // closed off, so that its names can't clash with those of the other games
const cv=$('#runCv'),stage=$('#runStage'),TAU=Math.PI*2,{sin,cos,min,max,hypot,abs,floor,round,random}=Math,some=(a,b)=>a+random()*(b-a),clamp=(v,a,b)=>max(a,min(b,v));
// lengths are in units; a unit is a tenth of the board's short side, seconds for the rest
const R=.36,HALF=.15,GRASS=.6,GRAVITY=7,FASTEST=9,EVERY=2.3,NEED=3,PIPE=1.5,STEP=1/240,
  BUCKET={top:1.15,foot:.85,tall:1.6},CAP=1,JUMP=9.4,WIND=7,HOOP=.75,PADDLE=1.35,SPIN=1.1;
const CRAYONS=['#ff8a2f','#8e5bd6','#22a884','#ec5f9c','#3d8bfd','#e0a800'],MARBLE={red:['#ff5a4f','#c22b2b'],blue:['#3fa2ff','#1c5fc0'],white:['#ffffff','#9aa7b8'],yellow:['#ffcf3a','#d99a00'],green:['#5fce7e','#2c8f4c']};
const TUNE=[60,62,64,67,69,72,74,76];

/* ---------- levels ---------- */
// Places go from 0 to 1, across and down, for a wide board (16 x 10) and an upright one (10 x 15). Every level brings one new idea.
// pipes [across, color]; buckets [across, color, how far it wanders]; walls [left, top, right, bottom]; tunnels [in, in, out, out]; hint: ramps that solve it, up: the same for an upright board
const LEVELS=[
  {n:'The first ramp',pipes:[[.22,'red']],buckets:[[.76,'red']],hint:[[[.2,.35],[.62,.71]]],up:[[[.03,.39],[.53,.74]]]},
  {n:'Over the wall',pipes:[[.18,'red']],buckets:[[.8,'red']],walls:[[.47,.5,.53,1]],hint:[[[.17,.16],[.62,.59]]],up:[[[.02,.29],[.52,.33]]]},
  {n:'Back and forth',pipes:[[.2,'red']],buckets:[[.2,'red']],walls:[[0,.5,.6,.55]],hint:[[[.17,.24],[.69,.46]],[[.91,.49],[.87,.63],[.73,.69],[.32,.76]]],up:[[[.1,.25],[.63,.49]],[[.91,.52],[.83,.63],[.79,.64],[.39,.76]]]},
  {n:'Red and blue',pipes:[[.38,'red'],[.62,'blue']],buckets:[[.14,'red'],[.86,'blue']],hint:[[[.41,.33],[.17,.64]],[[.56,.36],[.72,.64]]],up:[[[.53,.35],[.26,.67]],[[.51,.41],[.74,.78]]]},
  {n:'The bouncy mushroom',pipes:[[.13,'red']],buckets:[[.84,'red']],walls:[[.25,0,.3,.42],[.58,.55,.63,1]],springs:[[.42,1]],hint:[[[.1,.45],[.35,.82]]],up:[[[.12,.37],[.26,.69]]]},
  {n:'The walking bucket',pipes:[[.2,'red']],buckets:[[.68,'red',.17]],hint:[[[.1,.36],[.53,.56]]],up:[[[.02,.43],[.6,.77]]]},
  {n:'Splash of paint',pipes:[[.18,'white']],buckets:[[.8,'blue']],paints:[[.5,.36,'blue']],hint:[[[.17,.16],[.61,.61]]],up:[[[.1,.13],[.47,.47]]]},
  {n:'Up with the wind',pipes:[[.13,'red']],buckets:[[.86,'red']],walls:[[.25,0,.3,.42],[.62,.45,.67,1]],fans:[[.46,1,.8]],hint:[[[.12,.44],[.45,.75]],[[.4,.3],[.52,.17],[.8,.32]]],up:[[[.1,.39],[.43,.72]],[[.26,.25],[.68,.2],[.72,.22]]]},
  {n:'The secret tunnel',pipes:[[.16,'red']],buckets:[[.84,'red']],walls:[[.475,0,.525,1]],tunnels:[[.38,.7,.62,.25]],hint:[[[.07,.45],[.3,.73]],[[.56,.42],[.75,.63]]],up:[[[.09,.38],[.38,.81]],[[.58,.48],[.77,.62]]]},
  {n:'The turning wheel',pipes:[[.18,'red']],buckets:[[.82,'red']],walls:[[.475,0,.525,.26],[.475,.74,.525,1]],wheels:[[.5,.5]],hint:[[[.05,.27],[.42,.37]],[[.51,.55],[.76,.74]]],up:[[[.08,.32],[.42,.46]],[[.6,.69],[.72,.76]]]},
  {n:'Trading places',pipes:[[.16,'red'],[.84,'blue']],buckets:[[.16,'blue'],[.84,'red']],walls:[[.475,0,.525,1]],tunnels:[[.39,.4,.61,.62],[.61,.4,.39,.62]],hint:[[[.07,.17],[.44,.53]],[[.9,.14],[.62,.49]],[[.39,.72],[.2,.8]],[[.5,.68],[.8,.74]]],up:[[[.06,.35],[.41,.41]],[[.93,.27],[.62,.45]],[[.42,.68],[.27,.8]],[[.56,.68],[.7,.76]]]},
  {n:'The big marble party',pipes:[[.12,'white']],buckets:[[.86,'blue',.04]],walls:[[.23,0,.28,.42],[.52,.6,.57,1]],springs:[[.4,1]],paints:[[.7,.56,'blue']],hint:[[[.07,.47],[.32,.78]],[[.47,.48],[.83,.43]]],up:[[[.02,.37],[.2,.69]]]}
];
// The endless board: marbles of all colors never stop, and every bucket takes them all and counts. Without a ramp they all miss. buckets [across, color, how far it wanders, down]
const FREE={n:'Endless marbles',free:true,pipes:[[.27,'white'],[.74,'white']],buckets:[[.12,'red'],[.5,'yellow',0,.46],[.9,'green',0,.66],[.56,'blue']],walls:[[.38,.46,.62,.49],[.79,.66,1,.69]],tunnels:[[.9,.83,.1,.28]]};
const ALL=[FREE,...LEVELS];
const won=l=>!!store.get('run:'+l.n);

/* ---------- the board ---------- */
let game=null,raf=0,last=0,rung=0,color=0;
function build(l,up){   // the level's things, measured in units
  const W=up?10:16,H=up?15:10,floor_=H-GRASS,at=(u,v)=>[u*W,v>=1?floor_:v*H];
  return{l,up,W,H,floor:floor_,
    pipes:l.pipes.map(([u,c],i)=>({x:u*W,c,wait:.5+i*EVERY/l.pipes.length,hop:9})),
    buckets:l.buckets.map(([u,c,far=0,v=1])=>({x:u*W,x0:u*W,far:far*W,y:at(u,v)[1],c,free:l.free,got:0,hop:9,no:9})),
    walls:(l.walls||[]).map(([a,b,c,d])=>[a?a*W:-60,b?b*H:-60,c<1?c*W:W+60,d<1?d*H:H+60]),   // a wall that touches the edge goes on outside the board
    springs:(l.springs||[]).map(([u,v])=>{const[x,y]=at(u,v);return{x,y:y-.9,hop:9}}),
    fans:(l.fans||[]).map(([u,v,far])=>{const[x,y]=at(u,v);return{x,y,top:y-far*H}}),
    paints:(l.paints||[]).map(([u,v,c])=>({x:u*W,y:v*H,c,hop:9})),
    tunnels:(l.tunnels||[]).map(([a,b,c,d],i)=>({x:a*W,y:b*H,ox:c*W,oy:d*H,tint:i,hop:9})),
    wheels:(l.wheels||[]).map(([u,v])=>({x:u*W,y:v*H}))};
}
const flat=pts=>pts.map(([u,v])=>[u*game.W,v*game.H]);
function smooth(p){   // small hands tremble: the same line without the bumps that would stop a marble
  const at=[0];for(let i=1;i<p.length;i++)at.push(at[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const len=at.at(-1),n=max(2,round(len/.25));let o=[],j=0;
  for(let i=0;i<=n;i++){const d=len*i/n;while(j<p.length-2&&at[j+1]<d)j++;const f=(d-at[j])/(at[j+1]-at[j]||1);o.push([p[j][0]+(p[j+1][0]-p[j][0])*f,p[j][1]+(p[j+1][1]-p[j][1])*f])}
  for(let k=0;k<10;k++)o=o.map((q,i)=>i&&i<n?[(o[i-1][0]+q[0]*2+o[i+1][0])/4,(o[i-1][1]+q[1]*2+o[i+1][1])/4]:q);
  return o;
}
function lay(q,pts){q.pts=pts;const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]);q.box=[min(...x)-1,min(...y)-1,max(...x)+1,max(...y)+1];return q}
const FREEKEY='runFree';   // the ramps of the endless board stay for the next time
function keep(){const g=game;if(g.l.free)store.set(FREEKEY,g.lines.map(q=>({id:q.id,p:q.pts.map(([x,y])=>[round(x/g.W*1e3)/1e3,round(y/g.H*1e3)/1e3])})))}
const kept=()=>store.get(FREEKEY,[]).map(({id,p})=>lay({id,c:CRAYONS[id%CRAYONS.length],hop:9},flat(p)));
function fit(){
  const w=stage.clientWidth,h=stage.clientHeight,up=h>w,r=min(2,devicePixelRatio||1),g=game;if(!w||!h||g.w===w&&g.h===h)return;
  if(g.up!==up){const had=g.buckets.map(b=>b.got),old=[g.W,g.H];Object.assign(g,build(g.l,up),{balls:[],flowers:[],draw:null});g.buckets.forEach((b,i)=>b.got=had[i]);   // the tablet was turned: the ramps go along
    for(const q of g.lines)lay(q,smooth(q.pts.map(([x,y])=>[x/old[0]*g.W,y/old[1]*g.H])))}
  g.w=w;g.h=h;g.r=r;g.s=min(w/g.W,h/g.H);g.ox=(w-g.W*g.s)/2;g.oy=h-g.H*g.s;cv.width=round(w*r);cv.height=round(h*r);
  g.back=scenery(g,w,h,r);
}

/* ---------- marbles ---------- */
function near(px,py,[ax,ay],[bx,by]){const dx=bx-ax,dy=by-ay,k=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1);return[ax+dx*k,ay+dy*k]}
function touch(b,qx,qy,gap,spring=.3,mx=0,my=0){   // keeps the marble `gap` away from a point; mx, my: how fast that point moves. Returns how hard it hit, or -1
  const dx=b.x-qx,dy=b.y-qy,d=hypot(dx,dy);if(d>=gap||!d)return-1;
  const nx=dx/d,ny=dy/d,v=(b.vx-mx)*nx+(b.vy-my)*ny;b.x=qx+nx*gap;b.y=qy+ny*gap;
  if(v<0){const k=v<-1.2?1+spring:1;b.vx-=k*v*nx;b.vy-=k*v*ny}
  return max(0,-v);
}
const ring=n=>{if(cur==='run'&&game.t-rung>.09){rung=game.t;playNote(n)}};
const puff=(x,y,n,c)=>{for(let i=0;i<n;i++){const a=i/n*TAU,v=some(1,2.6);game.bits.push({x,y,vx:cos(a)*v,vy:sin(a)*v,g:0,life:some(.3,.6),r:some(.06,.13),c})}};
const lose=b=>{b.gone=true;puff(b.x,b.y,8,'#ffffff')};
const rims=b=>[[b.x-BUCKET.top,b.y-BUCKET.tall,b.x-BUCKET.foot,b.y],[b.x+BUCKET.top,b.y-BUCKET.tall,b.x+BUCKET.foot,b.y]];
function moveBall(b,dt){
  const g=game;b.age+=dt;b.vy+=GRAVITY*dt;
  for(const f of g.fans)if(abs(b.x-f.x)<1&&b.y>f.top&&b.y<f.y)b.vy+=(-WIND-b.vy)*4*dt;
  const v=hypot(b.vx,b.vy);if(v>FASTEST){b.vx*=FASTEST/v;b.vy*=FASTEST/v}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vx/R*dt;
  const lines=g.draw?.pts.length>1?[...g.lines,g.draw]:g.lines;   // a ramp works while the finger still draws it
  for(const q of lines){if(q.box&&(b.x<q.box[0]||b.y<q.box[1]||b.x>q.box[2]||b.y>q.box[3]))continue;let hard=-1;for(let i=1;i<q.pts.length;i++){const[x,y]=near(b.x,b.y,q.pts[i-1],q.pts[i]);hard=max(hard,touch(b,x,y,R+HALF))}if(hard>1.5){ring(TUNE[q.id%TUNE.length]);q.hop=0}if(hard>=0){b.vx*=1-.3*dt;b.vy*=1-.3*dt}}
  for(const[x0,y0,x1,y1]of g.walls){const hard=touch(b,clamp(b.x,x0,x1),clamp(b.y,y0,y1),R);if(hard>1.5)ring(48)}
  for(const s of g.springs){const[x,y]=near(b.x,b.y,[s.x-CAP,s.y],[s.x+CAP,s.y]);if(touch(b,x,y,R+.3)>=0&&b.y<s.y){b.vy=-JUMP;s.hop=0;ring(79)}}
  for(const w of g.wheels)for(let i=0;i<4;i++){const a=g.t*SPIN+i*TAU/4,[x,y]=near(b.x,b.y,[w.x,w.y],[w.x+cos(a)*PADDLE,w.y+sin(a)*PADDLE]);touch(b,x,y,R+.12,.2,-(y-w.y)*SPIN,(x-w.x)*SPIN)}
  for(const p of g.paints)if(b.c!==p.c&&hypot(b.x-p.x,b.y-p.y)<HOOP){b.c=p.c;p.hop=0;ring(81);puff(b.x,b.y,10,MARBLE[p.c][0])}
  for(const t of g.tunnels)if(hypot(b.x-t.x,b.y-t.y)<HOOP){puff(b.x,b.y,8,'#d9c2ff');b.x=t.ox;b.y=t.oy;t.hop=0;ring(74);puff(b.x,b.y,8,'#d9c2ff');break}
  for(const k of g.buckets){
    const over=k.y-BUCKET.tall-b.y,off=k.x-b.x;if((g.l.free||b.c===k.c)&&b.vy>0&&over>-.3&&over<2.4&&abs(off)<(g.l.free?1.35:2))b.vx+=(off*3-b.vx)*6*dt;   // a near miss still falls in
    for(const[ax,ay,bx,by]of rims(k)){const[x,y]=near(b.x,b.y,[ax,ay],[bx,by]);touch(b,x,y,R+.08,0)}
    if(abs(b.x-k.x)<BUCKET.top-.1&&b.y>k.y-BUCKET.tall+.25&&b.y<k.y){b.gone=true;
      if(g.l.free){k.hop=0;k.got++;ring(TUNE[k.got%TUNE.length]);puff(b.x,k.y-BUCKET.tall,8,MARBLE[b.c][0]);continue}
      if(b.c!==k.c){k.no=0;ring(50);puff(b.x,k.y-BUCKET.tall,8,MARBLE[b.c][0]);continue}   // not its color: it shakes its head
      k.hop=0;if(k.got<NEED){k.got++;rung=-9;ring(67+k.got*3);puff(b.x,k.y-BUCKET.tall,12,'#ffd23f');if(g.buckets.every(q=>q.got>=NEED))win()}}
  }
  if(b.gone)return;
  if(b.y>g.floor-R*.4){b.gone=true;if(b.x>-R-g.ox/g.s&&b.x<g.W+g.ox/g.s){g.flowers.push({x:b.x+some(-.6,.6),age:0,c:some(0,6)|0,tall:some(.5,.95)});if(g.flowers.length>40)g.flowers.shift()}return}
  if(b.x<-1-g.ox/g.s||b.x>g.W+1+g.ox/g.s){b.gone=true;return}
  if(hypot(b.x-b.px,b.y-b.py)>.35){b.px=b.x;b.py=b.y;b.still=0}else if((b.still+=dt)>1.8)lose(b);   // stuck: it makes room by itself
  if(b.age>25)lose(b);
}
const COLORED=Object.keys(MARBLE);
function step(dt){
  const g=game;g.t+=dt;
  for(const p of g.pipes){p.hop+=dt;if((p.wait-=dt)<=0&&!g.won){p.wait+=EVERY;p.hop=0;g.balls.push({x:p.x,y:PIPE-.3,px:p.x,py:0,vx:0,vy:1,c:g.l.free?COLORED[floor(random()*COLORED.length)]:p.c,rot:0,age:0,still:0})}}
  for(const k of g.buckets){k.hop+=dt;k.no+=dt;k.x=k.x0+k.far*sin(g.t*.7)}
  for(const s of[...g.springs,...g.paints,...g.tunnels,...g.lines])s.hop+=dt;
  for(const b of g.balls)moveBall(b,dt);
  g.balls=g.balls.filter(b=>!b.gone);
  for(const f of g.flowers)f.age+=dt;
  for(const p of g.bits){p.life-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}g.bits=g.bits.filter(p=>p.life>0);
  if(g.hint!=null&&(g.hint+=dt)>hintLines().length*DRAWS+5)g.hint=null;
}
function win(){
  const g=game,top=-g.oy/g.s;g.won=g.t;g.draw=g.hint=null;store.set('run:'+g.l.n,true);[60,64,67,72,76].forEach((n,i)=>setTimeout(()=>{if(cur==='run')playNote(n)},150+i*110));
  for(let i=0;i<130;i++)g.bits.push({x:some(-g.ox/g.s,g.W+g.ox/g.s),y:top-some(0,5),vx:some(-.3,.3),vy:some(.7,2.4),g:1.6,life:some(2,3.8),r:some(.05,.12),c:CRAYONS[i%6]});
}

/* ---------- drawing ramps ---------- */
const DRAWS=1.3,hintLines=()=>game.up?game.l.up:game.l.hint;   // seconds the hint takes for one ramp
const where=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left-game.ox)/game.s,(e.clientY-r.top-game.oy)/game.s]};
const lineAt=(x,y)=>{let best=.75,hit=null;for(const q of game.lines)for(let i=1;i<q.pts.length;i++){const[a,b]=near(x,y,q.pts[i-1],q.pts[i]),d=hypot(a-x,b-y);if(d<best){best=d;hit=q}}return hit};
function erase(q){game.lines=game.lines.filter(o=>o!==q);q.pts.forEach(([x,y],i)=>{if(i%3===0)puff(x,y,2,q.c)});playNote(55);keep()}
cv.addEventListener('pointerdown',e=>{e.preventDefault();wakeAudio();if(!game||game.draw||game.won)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}
  game.draw={finger:e.pointerId,pts:[where(e)],id:color,c:CRAYONS[color%CRAYONS.length],hop:9}});
cv.addEventListener('pointermove',e=>{const d=game?.draw;if(d?.finger!==e.pointerId)return;
  for(const x of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const p=where(x),q=d.pts.at(-1);if(hypot(p[0]-q[0],p[1]-q[1])>.12)d.pts.push(p)}});
cv.addEventListener('pointerup',e=>{const d=game?.draw;if(d?.finger!==e.pointerId)return;game.draw=null;const[x,y]=d.pts[0];
  if(max(...d.pts.map(p=>hypot(p[0]-x,p[1]-y)))<.6){const q=lineAt(x,y);if(q)erase(q);return}   // a tap on a ramp takes it away
  lay(d,smooth(d.pts));d.hop=0;game.lines.push(d);color++;keep()});
cv.addEventListener('pointercancel',e=>{if(game?.draw?.finger===e.pointerId)game.draw=null});
$('#runUndo').onclick=()=>{const q=game.lines.at(-1);if(q&&!game.won)erase(q)};
$('#runHint').onclick=()=>{if(!game.won)game.hint=0};
hold($('#runClear'),()=>{for(const q of game.lines)q.pts.forEach(([x,y],i)=>{if(i%4===0)puff(x,y,1,q.c)});game.lines=[];keep();playNote(50)});
$('#runAgain').onclick=()=>open(game.l);
$('#runNext').onclick=()=>open(LEVELS[(LEVELS.indexOf(game.l)+1)%LEVELS.length]);

/* ---------- pictures ---------- */
const INK='#5b3a29';
function box(c,x,y,w,h,r,fill,line=.09){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(line){c.strokeStyle=INK;c.lineWidth=line;c.stroke()}}
function disc(c,x,y,r,fill,line){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=INK;c.lineWidth=line;c.stroke()}}
function trace(c,pts){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p))}
function scenery(g,w,h,r){   // what never moves, drawn once
  const o=document.createElement('canvas');o.width=round(w*r);o.height=round(h*r);const c=o.getContext('2d');c.setTransform(g.s*r,0,0,g.s*r,g.ox*r,g.oy*r);
  const l=-g.ox/g.s,t=-g.oy/g.s,W=w/g.s,H=h/g.s,sky=c.createLinearGradient(0,t,0,g.H);sky.addColorStop(0,'#cdeafd');sky.addColorStop(1,'#fdf6e0');c.fillStyle=sky;c.fillRect(l,t,W,H);
  c.fillStyle='#ffffffb0';for(const[u,v,z]of[[.1,.24,1],[.62,.12,1.25],[.92,.34,.9],[.4,.46,.8]]){const x=l+u*W,y=t+v*H;for(const[a,b,q]of[[-.9,.1,.5],[-.2,-.2,.75],[.6,0,.6],[1.1,.15,.4]]){c.beginPath();c.arc(x+a*z,y+b*z,q*z,0,TAU);c.fill()}}
  for(const[col,up,q,o_]of[['#cfe9b4',1.5,.45,0],['#b4dd92',.8,.6,2]]){c.fillStyle=col;c.beginPath();c.moveTo(l,g.H);for(let x=0;x<=W+.3;x+=.3)c.lineTo(l+x,g.floor-up-sin(x*q+o_)*.6);c.lineTo(l+W,g.H);c.fill()}
  for(const f of g.fans){const air=c.createLinearGradient(0,f.y,0,f.top);air.addColorStop(0,'#ffffffa0');air.addColorStop(1,'#ffffff00');c.fillStyle=air;c.fillRect(f.x-1,f.top,2,f.y-f.top);box(c,f.x-1,f.y-.55,2,.7,.2,'#ffb03a');c.fillStyle='#5b3a29';c.fillRect(f.x-.75,f.y-.62,1.5,.16)}
  c.fillStyle='#7cc65f';c.fillRect(l,g.floor,W,GRASS+1);c.fillStyle='#69b34e';for(let i=0;i<W*2.2;i++){const x=l+i/2.2;c.beginPath();c.moveTo(x,g.floor+.02);c.lineTo(x+.13,g.floor-.2);c.lineTo(x+.26,g.floor+.02);c.fill()}
  for(const[x0,y0,x1,y1]of g.walls){   // wooden blocks
    const a=max(x0,l-1),b=max(y0,t-1),e=min(x1,l+W+1),d=min(y1,g.H+1);box(c,a,b,e-a,d-b,.2,'#e0a868',.11);c.save();c.clip();c.strokeStyle='#c4884a';c.lineWidth=.07;
    const tall=d-b>e-a;for(let i=1;i<(tall?d-b:e-a);i+=1.5){c.beginPath();if(tall){c.moveTo(a,b+i);c.lineTo(e,b+i)}else{c.moveTo(a+i,b);c.lineTo(a+i,d)}c.stroke()}
    c.fillStyle='#ffffff55';if(tall)c.fillRect(a+.1,b,.13,d-b);else c.fillRect(a,b+.1,e-a,.1);c.restore()}
  return o;
}
function mark(c,x,y,r,col){   // a star for red, a ring for blue: the pairs are clear without the color too
  if(col==='red'){c.fillStyle='#ffe082';c.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-TAU/4,q=i%2?r*.45:r;c.lineTo(x+cos(a)*q,y+sin(a)*q)}c.fill()}
  else if(col==='blue'){c.strokeStyle='#e3f4ff';c.lineWidth=r*.42;c.beginPath();c.arc(x,y,r*.66,0,TAU);c.stroke()}
}
function marble(c,x,y,r,col,rot=0){
  disc(c,x,y,r,MARBLE[col][0]);c.save();c.translate(x,y);c.rotate(rot);if(col==='white'){c.strokeStyle='#c3cddb';c.lineWidth=r*.22;c.beginPath();c.arc(-r*.5,0,r*.8,-.9,.9);c.stroke()}else mark(c,0,0,r*.62,col);c.restore();
  c.strokeStyle=MARBLE[col][1];c.lineWidth=r*.2;c.beginPath();c.arc(x,y,r*.9,0,TAU);c.stroke();c.fillStyle='#ffffffd0';c.beginPath();c.ellipse(x-r*.36,y-r*.42,r*.26,r*.15,-.7,0,TAU);c.fill();
}
const jelly=hop=>hop<.5?sin(hop*26)*(.5-hop)*.5:0;
function face(c,x,y,z,mood){   // two eyes and a mouth
  c.fillStyle=c.strokeStyle='#33231b';c.lineWidth=.07*z;c.lineCap='round';
  for(const e of[-.3,.3]){c.beginPath();if(mood==='happy')c.arc(x+e*z,y+.04*z,.12*z,TAU*.5,0);else c.arc(x+e*z,y,.08*z,0,TAU);mood==='happy'?c.stroke():c.fill()}
  c.beginPath();if(mood==='no')c.arc(x,y+.32*z,.1*z,0,TAU);else c.arc(x,y+.12*z,.17*z,.3,TAU/2-.3);c.stroke();
}
function bucket(c,k,party){
  c.lineJoin='round';
  const j=jelly(k.hop),x=k.x+(k.no<.6?sin(k.no*32)*.12:0),y=k.y-(party?abs(sin(party*6))*.35:0),{top,foot,tall}=BUCKET,h=tall*(1-j*.3);
  c.fillStyle='#4632201c';c.beginPath();c.ellipse(k.x,k.y+.06,foot*1.25,.16,0,0,TAU);c.fill();
  c.strokeStyle=INK;c.lineWidth=.1;c.beginPath();c.ellipse(x,y-h,top,.24,0,0,TAU);c.fillStyle=MARBLE[k.c][1];c.fill();c.stroke();
  c.beginPath();c.moveTo(x-top,y-h);c.lineTo(x-foot,y-.1);c.quadraticCurveTo(x-foot,y,x-foot+.15,y);c.lineTo(x+foot-.15,y);c.quadraticCurveTo(x+foot,y,x+foot,y-.1);c.lineTo(x+top,y-h);c.ellipse(x,y-h,top,.24,0,0,TAU/2);c.fillStyle=MARBLE[k.c][0];c.fill();c.stroke();
  mark(c,x-.72,y-h*.62,.2,k.c);mark(c,x+.72,y-h*.62,.2,k.c);face(c,x,y-h*.62,.95,party||k.hop<.8?'happy':k.no<.8?'no':'');
  if(k.free){const wide=max(1,.27*(k.got+'').length+.2);box(c,x-wide/2,y-.56,wide,.46,.23,'#fff',.06);c.fillStyle='#33231b';c.font='800 .4px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(k.got,x,y-.32)}
  else for(let i=0;i<NEED;i++)disc(c,x+(i-1)*.46,y-.3,.16,i<k.got?'#ffd23f':'#ffffffa0',.06);
}
function pipe(c,p,top){
  const j=jelly(p.hop)*.25,w=.55+j;box(c,p.x-w,top-1,w*2,PIPE-.35-top+1,.1,'#9fb0cc',.1);c.fillStyle='#ffffff70';c.fillRect(p.x-w+.15,top-1,.17,PIPE-.4-top+1);
  box(c,p.x-.75-j,PIPE-.6,1.5+j*2,.5,.15,MARBLE[p.c][0],.1);mark(c,p.x,PIPE-.35,.17,p.c);
}
function mushroom(c,s,floor_){
  const j=jelly(s.hop),y=s.y+j*.5;box(c,s.x-.4,y,.8,floor_-y+.05,.2,'#fff3df',.1);face(c,s.x,y+.36,.75,s.hop<.8?'happy':'');
  c.beginPath();c.moveTo(s.x-CAP-.3,y+.12);c.bezierCurveTo(s.x-CAP-.2,y-.45+j,s.x+CAP+.2,y-.45+j,s.x+CAP+.3,y+.12);c.quadraticCurveTo(s.x,y+.4,s.x-CAP-.3,y+.12);c.fillStyle='#f0555f';c.fill();c.strokeStyle=INK;c.lineWidth=.1;c.stroke();
  for(const[a,b,q]of[[-.75,0,.14],[-.1,-.1,.2],[.65,.02,.16]])disc(c,s.x+a,y+b,q,'#fff');
}
function wind(c,f,t){
  c.save();c.translate(f.x,f.y-.78);c.fillStyle='#4fa3e0';for(let i=0;i<4;i++){c.beginPath();c.ellipse(cos(t*9+i*TAU/4)*.45,0,.32*abs(cos(t*9+i*TAU/4))+.08,.1,0,0,TAU);c.fill()}c.restore();
  c.lineCap='round';c.lineWidth=.1;const tall=f.y-.7-f.top;
  for(let i=0;i<9;i++){const k=(t*.55+i*.37)%1,x=f.x-.8+(i*.618%1)*1.6,y=f.y-.7-k*tall;c.strokeStyle=`rgba(255,255,255,${.95*sin(k*TAU/2)})`;c.beginPath();for(let q=0;q<=8;q++)c.lineTo(x+sin(q*.8+i)*.09,y+q*.14);c.stroke()}
}
function hoop(c,x,y,cols,t,j,inward){   // a tunnel's end: rings that run in or out
  const r=HOOP+.12+j*.4;disc(c,x,y,r,cols[inward?0:1],.1);for(let i=0;i<3;i++){const k=(t*.5+i/3)%1,q=r*(inward?1-k:k);c.strokeStyle=cols[inward?1:0];c.globalAlpha=sin(k*TAU/2);c.lineWidth=.1;c.beginPath();c.arc(x,y,q*.92,0,TAU);c.stroke()}c.globalAlpha=1;
}
function splash(c,p,t){   // paint falling from a little can
  const col=MARBLE[p.c][0],j=jelly(p.hop);c.globalAlpha=.35;disc(c,p.x,p.y,HOOP+j*.3,col);c.globalAlpha=1;
  c.fillStyle=col;for(let i=0;i<6;i++){const k=(t*.8+i/6)%1;c.beginPath();c.ellipse(p.x-.4+(i*.618%1)*.8,p.y-.7+k*1.4,.08,.14,0,0,TAU);c.fill()}
  box(c,p.x-.5,p.y-1.75,1,.8,.12,'#dfe7f0',.1);c.beginPath();c.moveTo(p.x-.55,p.y-1.05);c.quadraticCurveTo(p.x-.3,p.y-.45,p.x-.1,p.y-.85);c.quadraticCurveTo(p.x+.2,p.y-.35,p.x+.55,p.y-1.05);c.fillStyle=col;c.fill();c.strokeStyle=INK;c.lineWidth=.1;c.stroke();mark(c,p.x,p.y-1.4,.2,p.c);
}
function ramp(c,q){
  const y=jelly(q.hop)*.25;c.save();c.translate(0,y);c.lineCap=c.lineJoin='round';
  trace(c,q.pts);c.strokeStyle=INK;c.lineWidth=HALF*2+.1;c.stroke();c.strokeStyle=q.c;c.lineWidth=HALF*2-.06;c.stroke();c.translate(0,-.05);c.strokeStyle='#ffffff80';c.lineWidth=.06;c.stroke();c.restore();
}
const PETALS=['#ff7fa8','#ffb03a','#a98bff','#ff6b5e','#5db8ff','#ffffff'];
function flower(c,f,y){const k=1-Math.exp(-f.age*5)*cos(f.age*9),h=f.tall*k,s=.17*k;c.strokeStyle='#4f9a3a';c.lineWidth=.08;c.beginPath();c.moveTo(f.x,y+.1);c.lineTo(f.x,y-h);c.stroke();for(let i=0;i<5;i++)disc(c,f.x+cos(i/5*TAU)*s,y-h+sin(i/5*TAU)*s,max(0,s*.8),PETALS[f.c]);disc(c,f.x,y-h,max(0,s*.6),'#ffd23f')}
function things(c,g,top){   // all but the ramps and the marbles
  const t=g.t;
  for(const f of g.fans)wind(c,f,t);for(const p of g.paints)splash(c,p,t);
  for(const q of g.tunnels){const cols=q.tint?['#1f8a70','#b9f5dc']:['#6a3fb5','#e2cbff'],j=jelly(q.hop);hoop(c,q.x,q.y,cols,t,j,true);hoop(c,q.ox,q.oy,cols,t,-j,false)}
  for(const w of g.wheels){for(let i=0;i<4;i++){const a=t*SPIN+i*TAU/4;c.save();c.translate(w.x,w.y);c.rotate(a);box(c,0,-.12,PADDLE+.12,.24,.12,i%2?'#ffd23f':'#ff8a5c',.09);c.restore()}disc(c,w.x,w.y,.28,'#fff',.09)}
  for(const f of g.flowers)flower(c,f,g.floor);
  for(const s of g.springs)mushroom(c,s,g.floor);
  for(const p of g.pipes)pipe(c,p,top);
}
function paint(){
  const g=game,c=cv.getContext('2d'),k=g.s*g.r;c.setTransform(1,0,0,1,0,0);c.drawImage(g.back,0,0);c.setTransform(k,0,0,k,g.ox*g.r,g.oy*g.r);
  for(const q of g.lines)ramp(c,q);if(g.draw?.pts.length>1)ramp(c,g.draw);
  for(const b of g.balls)marble(c,b.x,b.y,R,b.c,b.rot);
  things(c,g,-g.oy/g.s);for(const b of g.buckets)bucket(c,b,g.won?g.t-g.won+.01:0);
  if(g.hint!=null){c.lineCap='round';hintLines().forEach((l,i)=>{const f=clamp(g.hint/DRAWS-i,0,1);if(!f)return;const p=smooth(flat(l)),n=max(1,round(f*(p.length-1))),part=p.slice(0,n+1);
    trace(c,part);c.setLineDash([.02,.42]);c.strokeStyle='#fff';c.lineWidth=.36;c.stroke();c.strokeStyle='#ff5f2e';c.lineWidth=.23;c.stroke();c.setLineDash([]);
    if(f<1){c.font='1.3px system-ui,sans-serif';c.textAlign='center';c.textBaseline='top';c.fillStyle='#000';c.fillText('👆',...part.at(-1))}})}
  for(const p of g.bits){c.globalAlpha=min(1,p.life*3);disc(c,p.x,p.y,p.r,p.c)}c.globalAlpha=1;
}
function card(l){   // the level itself, small
  const c=document.createElement('canvas'),g={...build(l,false),ox:0,oy:0,s:30,t:.6,flowers:[]};c.width=480;c.height=300;const x=c.getContext('2d');x.drawImage(scenery(g,480,300,1),0,0);x.setTransform(30,0,0,30,0,0);things(x,g,0);g.buckets.forEach(b=>bucket(x,b,0));for(const p of g.pipes)marble(x,p.x,PIPE+.6,R*1.3,p.c);return c;
}

/* ---------- time ---------- */
let owed=0;
function frame(now){
  raf=0;if(cur!=='run')return;
  owed=min(.05,owed+(now-last)/1000);last=now;fit();while(owed>=STEP){step(STEP);owed-=STEP}paint();
  if(game.won&&game.t-game.won>1.4)$('#runEnd').hidden=false;
  raf=requestAnimationFrame(frame);
}
function open(l){
  wakeAudio();$('#runEnd').hidden=true;show('run');const up=stage.clientHeight>stage.clientWidth;
  game={...build(l,up),t:0,won:0,balls:[],lines:[],flowers:[],bits:[],draw:null,hint:l===LEVELS[0]?-2:null};rung=-9;if(l.free)game.lines=kept();$('#runHint').hidden=!!l.free;$('#runClear').hidden=!l.free;fit();   // the first level shows by itself what to do, after one marble has missed
  last=performance.now();owed=0;if(!raf)raf=requestAnimationFrame(frame);
}
return{ALL,LEVELS,won,card,open,step,paint,hintLines,get game(){return game}};
})();
