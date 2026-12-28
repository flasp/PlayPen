/* Write: lines and loops, letters, numbers, words and sentences, in print or cursive, French or English.
   The finger leads a ball along each stroke in the right order. Nothing is ever wrong: away from the line the ball just waits.
   Words can also be written freely, without the ball (🧲 off): they count once the whole shape is covered and INSIDE of the ink is in it.
   Letters on my own are blank paper: nothing is checked, the child says when it is done (✅).
   The strokes are in letters.js, made by tools/letters.py: 500 is the height of an x, 0 the line, up is positive. */
const Write=(()=>{   // closed off, so that its names can't clash with those of the other games
const cv=$('#penCv'),TAU=Math.PI*2,{sin,cos,min,max,hypot,ceil,round,random}=Math;
const INKS=['#e53935','#1e88e5','#2e7d32','#8e24aa','#ef6c00','#00838f'],GAP=10,INSIDE=.7;   // GAP: units between two points of a sampled stroke
// guide: 2 a wide path with arrows, 1 a thin line, 0 only the ball, until the finger gets lost
const LEVELS=[
  {icon:'〰️',guide:2,en:'Lines and loops',fr:'Lignes et boucles'},
  {icon:'✏️',guide:2,en:'Follow the letters',fr:'Je suis les lettres'},
  {icon:'✍️',guide:0,en:'Letters on my own',fr:'Les lettres tout seul'},
  {icon:'🐱',guide:2,en:'Short words',fr:'Petits mots'},
  {icon:'🦋',guide:1,en:'Long words',fr:'Grands mots'},
  {icon:'💬',guide:0,en:'Sentences',fr:'Phrases'}];
const abc='abcdefghijklmnopqrstuvwxyz',TABS={abc:l=>[...abc,...(l==='fr'?'éèêàâç':'')],ABC:()=>[...abc.toUpperCase()],123:()=>[...'0123456789']};

/* ---------- level 1: patterns, each with someone who goes somewhere ---------- */
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n)),rows=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const PATTERNS=[
  ['🌧️','🌷',rows(4,i=>[[i*450,1000],[i*450,0]])],
  ['🐌','🥬',rows(3,i=>[[0,1000-i*450],[1500,1000-i*450]])],
  ['🐥','🐔',rows(4,i=>[[i*450+250,1000],[i*450,0]])],
  ['🐭','🧀',[[[0,0],...rows(6,i=>[i*300+300,i%2?0:900])]]],
  ['🤖','🔋',[[[0,0],...rows(4,i=>[[i*500,700],[i*500+250,700],[i*500+250,0],[i*500+500,0]]).flat()]]],
  ['🐸','🪷',[curve(120,t=>[t*2000,Math.abs(sin(t*4*Math.PI))*700])]],
  ['🐟','🫧',[curve(120,t=>[t*2000,700-Math.abs(sin(t*4*Math.PI))*700])]],
  ['⛵','🏝️',[curve(120,t=>[t*2000,350+sin(t*3*TAU)*300])]],
  ['🐞','🌼',rows(2,i=>curve(60,t=>[450+i*1100-sin(t*TAU)*420,450+cos(t*TAU)*420]))],
  ['🐝','🌸',[curve(160,t=>[t*1500-cos(t*4*TAU+.6)*260+210,300-sin(t*4*TAU+.6)*300])]],
  ['✈️','☁️',[curve(160,t=>[t*1700-cos(t*4*TAU+.6)*230+190,600-sin(t*4*TAU+.6)*600])]],
  ['🐍','🥚',[curve(200,t=>{const a=t*3*TAU,r=650*(1-t*.9);return[650+cos(a)*r,650+sin(a)*r]})]]];

/* ---------- strokes ---------- */
const unpack=s=>{const p=[];let x=0,y=0;for(let i=0;i<s.length;i+=2)p.push([x+=s[i],y+=s[i+1]]);return p};
const wide=ss=>max(...ss.flat().map(p=>p[0]));
function strokesOf(text,script){
  if(LETTERS[script][text])return LETTERS[script][text].map(unpack);
  let x=0;const all=[];for(const c of text){const g=LETTERS[script][c].map(unpack);all.push(...g.map(s=>s.map(p=>[p[0]+x,p[1]])));x+=wide(g)+160}   // print: letters side by side
  return all;
}
function sample(p){   // a point every GAP units, so that the ball moves evenly
  const o=[p[0]];let need=GAP;
  for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[c,d]=p[i],L=hypot(c-a,d-b);let at=need;for(;at<=L;at+=GAP)o.push([a+(c-a)*at/L,b+(d-b)*at/L]);need=at-L}
  if(p.length>1)o.push(p[p.length-1]);return o;
}
const box=ss=>{const p=ss.flat(),x=p.map(q=>q[0]),y=p.map(q=>q[1]);return[min(...x),min(...y),max(...x),max(...y)]};
const line=(c,p,a=0,b=p.length-1)=>{c.beginPath();c.moveTo(...p[a]);for(let i=a+1;i<=b;i++)c.lineTo(...p[i]);if(a===b)c.lineTo(p[a][0]+.1,p[a][1]);c.stroke()};
const pen=(c,style,width)=>{c.strokeStyle=style;c.lineWidth=width;c.lineCap=c.lineJoin='round'};
function face(c,t,x,y,s){c.font=`${s}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+s*.06)}

// words on one or more lines, as large as the space allows; color(i) for each word
function lay(c,words,script,x,y,w,h,color,most=1e9){
  const parts=words.map(t=>{const s=strokesOf(t,script);return{s,b:box(s)}}),up=script==='print'?1050:1450,row=script==='print'?1650:2450,gap=script==='print'?520:330;let best=null;
  for(let n=1;n<=words.length;n++){   // n lines
    const all=parts.reduce((v,p)=>v+p.b[2]-p.b[0]+gap,0);let room=all/n;
    for(let go=0;go<12;go++,room*=1.06){const L=[[]];let at=0;for(const p of parts){const q=p.b[2]-p.b[0];if(at&&at+q>room){L.push([]);at=0}L.at(-1).push([p,at]);at+=q+gap}
      if(L.length>n)continue;const real=max(...L.map(l=>{const[p,a]=l.at(-1);return a+p.b[2]-p.b[0]})),k=min(w/real,h/(row*n),most);if(!best||k>best.k)best={k,L};break}
  }
  const{k,L}=best;let i=0;
  L.forEach((l,j)=>{const[e,a]=l.at(-1),x0=x+(w-(a+e.b[2]-e.b[0])*k)/2,y0=y+(h-row*L.length*k)/2+(j*row+up+60)*k;
    for(const[p,at]of l){c.save();c.translate(x0+(at-p.b[0])*k,y0);c.scale(k,-k);pen(c,color(i++),max(62,1.6/k));p.s.forEach(s=>line(c,s));c.restore()}});
}

/* ---------- menu ---------- */
let level=1,tab='abc',script='print',lang='en',magnet=true,model=true,list=[];
const doneKey=()=>'write:'+script,keyOf=(l,it)=>l+':'+it.key;
function items(){
  if(level===0)return PATTERNS.map(([who,to,s],i)=>({key:'p'+i,who,to,strokes:s,words:[who]}));
  if(level<3)return TABS[tab](lang).map(t=>({key:t,words:[t]}));
  return LETTERS[['short','long','say'][level-3]][lang].map(([t,pic])=>({key:t,words:t.split(' '),pic}));
}
function thumb(it){
  const c=document.createElement('canvas'),big=level===5,W=big?560:level<3&&level?240:400,H=big?300:level<3&&level?240:250;c.width=W;c.height=H;const g=c.getContext('2d');
  if(it.who){const b=box(it.strokes),k=min((W-130)/(b[2]-b[0]),(H-110)/(b[3]-b[1]));g.save();g.translate(W/2-(b[0]+b[2])/2*k,H/2+(b[1]+b[3])/2*k);g.scale(k,-k);pen(g,'#5c6bc0',9/k);it.strokes.forEach(s=>line(g,s));g.restore();
    const at=p=>[W/2+(p[0]-(b[0]+b[2])/2)*k,H/2-(p[1]-(b[1]+b[3])/2)*k];face(g,it.who,...at(it.strokes[0][0]),54);face(g,it.to,...at(it.strokes.at(-1).at(-1)),54);return c}
  if(it.pic){const s=big?76:84;face(g,it.pic,W/2,s*.68,s);lay(g,it.words,script,18,s*1.25,W-36,H-s*1.25-8,()=>'#2b2d52')}
  else lay(g,it.words,script,16,10,W-32,H-20,()=>'#2b2d52',script==='print'?.14:.09);
  return c;
}
const keep=()=>store.set('writeAt',{level,tab,script,lang,magnet,model});
function menu(){
  keep();const done=new Set(store.get(doneKey(),[]));list=items();
  $('#writeLevels').replaceChildren(...LEVELS.map((l,i)=>button(l.icon,l[lang],i===level,()=>{level=i;menu()},i+1)));
  $('#writeTabs').hidden=level!==1&&level!==2;$('#writeTabs').replaceChildren(...['abc','ABC','123'].map(t=>button(t,t,t===tab,()=>{tab=t;menu()})));
  $('#writeScript').replaceChildren(...['print','cursive'].map(s=>{const b=button('',lang==='fr'?{print:'Script',cursive:'Cursive'}[s]:{print:'Print',cursive:'Cursive'}[s],s===script,()=>{script=s;menu()}),c=document.createElement('canvas');c.width=130;c.height=100;lay(c.getContext('2d'),['b'],s,0,0,130,s==='print'?130:150,()=>'#222');b.append(c);return b}));
  $('#writeLang').replaceChildren(...['fr','en'].map(l=>button(l.toUpperCase(),l==='fr'?'Français':'English',l===lang,()=>{lang=l;menu()})));
  const g=$('#writeGrid'),h=document.createElement('h2');h.textContent=`${level+1}. ${LEVELS[level][lang]}`;g.className='grid'+(level===1||level===2?' small':level===5?' large':'');
  g.replaceChildren(h,...list.map((it,i)=>{const b=document.createElement('button');b.className='card';b.setAttribute('aria-label',it.words.join(' '));b.append(thumb(it));if(done.has(keyOf(level,it)))b.insertAdjacentHTML('beforeend','<span class="got">⭐</span>');b.onclick=()=>start(i);return b}));
}
function button(text,label,on,fn,n){const b=document.createElement('button');b.className='btn'+(on?' on':'');b.textContent=text;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',on);if(n)b.insertAdjacentHTML('beforeend',`<small>${n}</small>`);b.onclick=()=>{const top=b.parentNode.id==='writeLevels'||b.parentNode.id==='writeTabs';fn();if(top)$('#writeGrid').scrollTop=0};return b}
function open(){({level,tab,script,lang,magnet,model}={level:1,tab:'abc',script:'print',lang:'en',magnet:true,model:true,...store.get('writeAt',{})});show('write');menu()}

/* ---------- writing ---------- */
let it=null,index=0,word=0,strokes=[],now=0,at=0,ink=[],lost=0,demo=null,idle=0,won=0,pause=0,stars=[],finger=null,raf=0,last=0,view=null,time=0,missing=[],stray=0;
const free=()=>level===2||!magnet&&(level===3||level===4),shown=()=>model&&level===2;   // free: no ball, letters on my own or words with 🧲 off; shown: the model above
const guide=()=>free()&&level!==2?2:LEVELS[level].guide,tol=()=>max(26,130*view.k);
function start(i){index=i;it=list[i];word=0;won=0;stars=[];$('#penEnd').hidden=true;show('writing');buttons();begin();last=performance.now();if(!raf)raf=requestAnimationFrame(frame)}
function buttons(){
  $('#penMagnet').hidden=level!==3&&level!==4;$('#penMagnet').setAttribute('aria-pressed',magnet);$('#penModel').hidden=level!==2;$('#penModel').setAttribute('aria-pressed',model);$('#penUndo').hidden=!free();
}
function row(ss){   // the same letter again and again, up to five times, as long as it stays large enough for a finger
  const b=box(ss),step_=b[2]-b[0]+260,w=cv.clientWidth-.2*min(cv.clientWidth,cv.clientHeight)-24;let n=5;while(n>2&&w/(n*step_-260)<.11)n--;
  return rows(n,i=>ss.map(s=>s.map(([x,y])=>[x+i*step_,y]))).flat();
}
function begin(){strokes=it.strokes||strokesOf(it.words[word],script);if(level===1||level===2)strokes=row(strokes);strokes=strokes.map(sample);missing=[];stray=0;now=at=0;ink=[];lost=0;pause=0;finger=null;demo=null;idle=guide()===2?1.2:-3;fit()}   // the hand shows the way soon where there is a guide
function fit(){
  const w=cv.clientWidth,h=cv.clientHeight,b=box(strokes),top=level===5||shown()?h*.3:it.pic?min(h*.2,120):0,pad=min(w,h)*.1+12,lo=min(b[1],-80),hi=max(b[3],level?script==='print'?1000:900:0);
  const k=min((w-2*pad)/(b[2]-b[0]||1),(h-top-2*pad)/(hi-lo),.62);
  view={w,h,k,top,x:w/2-(b[0]+b[2])/2*k,y:top+(h-top)/2+(lo+hi)/2*k};
}
const spot=p=>[view.x+p[0]*view.k,view.y-p[1]*view.k];
function follow(x,y){   // moves the ball to the nearest place a little further along the stroke
  const s=strokes[now];if(!s)return;const t=tol();
  if(finger.lift){   // a new stroke: lift the finger, or bring it over to the ball
    const[a,b]=spot(s[0]),d=hypot(a-x,b-y);if(d>t*1.2)finger.lift='away';if(finger.lift!=='away'||d>t*.4)return;finger.lift=null}
  const ahead=min(s.length-1,at+ceil(t*1.7/view.k/GAP));let best=t,to=-1;
  for(let i=at;i<=ahead;i++){const[a,b]=spot(s[i]),d=hypot(a-x,b-y);if(d<best-.01){best=d;to=i}}
  if(to<0){const[a,b]=spot(s[at]);if(hypot(a-x,b-y)>t*1.6){lost=2.5;finger.gap=true}return}
  if(finger.gap||!ink.length){ink.push([]);finger.gap=false}
  at=to;ink.at(-1).push([x,y]);
  const[a,b]=spot(s.at(-1)),near=ceil(min(t*.6/view.k/GAP,max(s.length*.15,min(12,s.length*.4))));   // an accent ends sooner than a long stroke
  if(at>=s.length-1-near&&hypot(a-x,b-y)<t){ink.at(-1).push([a,b]);now++;at=0;finger.gap=finger.lift=true;if(now===strokes.length)finish()}
}
const heading=l=>l.map(([x,y],i)=>{const a=l[max(0,i-4)],b=l[min(l.length-1,i+4)],u=b[0]-a[0],v=b[1]-a[1],d=hypot(u,v)||1;return[x,y,u/d,v/d]});
function judge(){   // free writing: is every part of the shape covered, and is enough of the ink inside?
  if(level===2)return;
  const shape=strokes.map(s=>heading(s.map(spot))),all=shape.flat(),dots=ink.flatMap(heading),long=v=>v.reduce((n,l)=>l.reduce((m,q,i)=>i?m+hypot(q[0]-l[i-1][0],q[1]-l[i-1][1]):m,n),0);
  const near=(p,q,d,same)=>p.some(o=>Math.abs(o[0]-q[0])<d&&hypot(o[0]-q[0],o[1]-q[1])<d&&(!same||!(o[2]||o[3])||!(q[2]||q[3])||Math.abs(o[2]*q[2]+o[3]*q[3])>.5));   // same: going the same way, or the stem of a t would count as its bar
  missing=[];if(!dots.length)return;
  shape.forEach((s,i)=>{for(let a=0;a<s.length;a+=10){const part=s.slice(a,a+10);if(part.filter(q=>near(dots,q,max(13,100*view.k),true)).length<part.length*.6)missing.push([i,a,min(s.length-1,a+10)])}});
  const good=dots.filter(q=>near(all,q,max(13,75*view.k))).length>=dots.length*INSIDE;
  if(!good&&(!missing.length||long(ink)>long(shape)))stray=3;   // too much outside: the way back is shown
  else if(good&&!missing.length){now=strokes.length;finish()}
}
function finish(){
  finger=null;lost=0;const[x0,,x1]=box(strokes);for(let i=0;i<26;i++){const a=random()*TAU,v=.25+random()*.5;stars.push({x:view.x+(x0+random()*(x1-x0))*view.k,y:view.y-250*view.k,vx:cos(a)*v,vy:sin(a)*v-.35,age:-random()*.25,c:INKS[i%6]})}
  if(word<it.words.length-1){pause=.9;return}
  won=time;const k=keyOf(level,it),d=store.get(doneKey(),[]);if(!d.includes(k))store.set(doneKey(),[...d,k]);
  $('#penEnd').hidden=false;$('#penNext').hidden=index===list.length-1;
}
const where=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{
  e.preventDefault();if(finger||won||pause||now>=strokes.length)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}
  const[x,y]=where(e);demo=null;idle=0;finger={id:e.pointerId,x,y,gap:true};if(free()){stray=0;ink.push([[x,y]]);return}const s=strokes[now],[a,b]=spot(s[at]);
  if(hypot(a-x,b-y)>tol()*1.4){lost=2.5;return}   // far from the ball: it calls
  if(s.length===1)ink.push([[a,b]]),now++,at=0,now===strokes.length&&finish();   // the dot of an i is a tap
  else follow(x,y);
});
cv.addEventListener('pointermove',e=>{
  if(!finger||finger.id!==e.pointerId)return;const[x,y]=where(e),f=finger,n=ceil(hypot(x-f.x,y-f.y)/5)||1,{x:x0,y:y0}=f;idle=0;
  for(let i=1;i<=n&&finger===f;i++){if(free()){ink.at(-1).push([x0+(x-x0)*i/n,y0+(y-y0)*i/n]);continue}if(strokes[now]?.length===1)break;follow(x0+(x-x0)*i/n,y0+(y-y0)*i/n)}
  f.x=x;f.y=y;
});
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{if(finger?.id===e.pointerId){finger=null;idle=0;if(free())judge()}}));
$('#penHint').onclick=()=>{if(!won&&!pause)demo={i:free()&&missing.length?missing[0][0]:now,p:at,wait:0},lost=level===2?0:4};
$('#penMagnet').onclick=()=>{magnet=!magnet;keep();start(index)};
$('#penModel').onclick=()=>{model=!model;keep();buttons();turned()};
$('#penDone').onclick=()=>{if(!won&&!finger){now=strokes.length;finish()}};
$('#penUndo').onclick=()=>{if(!won&&!pause&&!finger){ink.pop();stray=0;idle=0;judge()}};
$('#penAgain').onclick=()=>start(index);
$('#penNext').onclick=()=>start(index+1);

/* ---------- time and picture ---------- */
function step(dt){
  time+=dt;lost=max(0,lost-dt);stray=max(0,stray-dt);$('#penUndo').classList.toggle('on',stray>0);$('#penDone').hidden=level!==2||!ink.length||!!won;
  if(pause&&(pause-=dt)<=0){word++;begin()}
  if(!finger&&!won&&!pause&&!demo&&(idle+=dt)&&!(free()&&ink.length)&&level!==2&&idle>(guide()===2?2:9)){demo={i:now,p:at,wait:0};if(guide()<2)lost=2.5}
  if(demo){const s=strokes[demo.i];if(!s)demo=null;else if((demo.p+=dt*850/GAP)>=s.length-1){demo.p=s.length-1;if(level===2&&demo.i<strokesOf(it.words[word],script).length-1)demo={i:demo.i+1,p:0,wait:0};else if((demo.wait+=dt)>.5){demo=null;idle=guide()===2?-2:-6}}}
  for(const s of stars){s.age+=dt;if(s.age>0){const m=min(view.w,view.h);s.x+=s.vx*m*dt;s.y+=s.vy*m*dt;s.vy+=1.1*dt}}stars=stars.filter(s=>s.age<1.6);
}
function turned(){const o=view;fit();ink=ink.map(l=>l.map(([x,y])=>spot([(x-o.x)/o.k,(o.y-y)/o.k])))}   // same drawing, new size
function paint(){
  const w=cv.clientWidth,h=cv.clientHeight,s=min(2,devicePixelRatio||1);if(view.w!==w||view.h!==h)turned();
  if(cv.width!==round(w*s)||cv.height!==round(h*s)){cv.width=round(w*s);cv.height=round(h*s)}
  const c=cv.getContext('2d'),{k,x,y}=view,color=INKS[(index+word)%6],g=guide(),own=g===0||free();c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,w,h);
  if(level)for(const[v,style,width]of[[-1000,'#dcebf7',1.5],[-500,'#dcebf7',1.5],[1500,'#dcebf7',1.5],[1000,'#dcebf7',1.5],[500,'#a9cdea',2],[0,'#e58a9b',3]]){const q=y-v*k;if(q>view.top&&q<h){c.strokeStyle=style;c.lineWidth=width;c.beginPath();c.moveTo(0,q);c.lineTo(w,q);c.stroke()}}   // the lines of a school notebook
  if(level===5)lay(c,it.words,script,w*.17,4,w*.8,view.top-8,i=>i<word||won?INKS[(index+i)%6]:i===word?'#222':'#b5b9c9',.16);
  if(shown()){const one=strokesOf(it.words[word],script),b=box(one),k=min(view.top*.76/max(500,b[3]-b[1]),w*.6/(b[2]-b[0]+1));c.save();c.translate(w/2-(b[0]+b[2])/2*k,view.top/2+(b[1]+b[3])/2*k);c.scale(k,-k);pen(c,'#8a90a8',max(62,3/k));one.forEach(p=>line(c,p));c.restore()}
  if(it.pic){const hop=won?Math.abs(sin((time-won)*5))*18*max(0,1-(time-won)/3):0,q=min(w*.15,view.top*.8)*(level===5?.9:1);face(c,it.pic,level===5?w*.085:w/2,view.top/2+6-hop,q)}
  c.save();c.translate(x,y);c.scale(k,-k);const thick=max(66,6/k),show_=g===0?min(1,lost):1;
  if(show_&&!won){c.globalAlpha=show_;pen(c,g===2?'#dfe3f3':'#c9cfe6',g===2?max(120,14/k):max(16,2/k));strokes.forEach(p=>line(c,p));c.globalAlpha=1;
    if(free()&&ink.length&&idle>2.5&&!finger){pen(c,color,max(120,14/k));c.globalAlpha=.2+.12*sin(time*5);c.beginPath();for(const[i,a,b]of missing)for(let j=a;j<max(b,a+1);j++){c.moveTo(...strokes[i][j]);c.lineTo(...(strokes[i][j+1]||[strokes[i][j][0]+.1,strokes[i][j][1]]))}c.stroke();c.globalAlpha=1}}   // what is still missing glows
  if(!own){pen(c,color,thick);strokes.forEach((p,i)=>{if(i<now)line(c,p);else if(i===now&&at)line(c,p,0,at)})}
  c.restore();
  if(own){pen(c,stray?'#b9bccb':color,max(6,66*k));for(const l of ink){c.beginPath();c.moveTo(...l[0]);for(let i=0;i<l.length;i++){const[a,b]=l[i],[e,f]=l[i+1]||l[i];c.quadraticCurveTo(a,b,(a+e)/2,(b+f)/2)}c.stroke()}}
  if(it.to&&!won)face(c,it.to,...spot(strokes.at(-1).at(-1)),max(44,min(w,h)*.1));
  const cur=strokes[now],b=cur&&spot(cur[at]);
  if(cur&&!won&&!pause&&!free()){
    if(g===2&&!it.who){   // arrows run ahead of the ball
      const every=max(230,34/k)/GAP,far=min(cur.length-4,at+max(1100,150/k)/GAP);c.fillStyle='#7480b8';
      for(let i=at+every*(.45+time*.7%1);i<far;i+=every){const j=round(i),[a,e]=spot(cur[j]),[a2,e2]=spot(cur[min(cur.length-1,j+3)]),z=max(7,26*k);c.save();c.globalAlpha=min(1,(far-i)/every);c.translate(a,e);c.rotate(Math.atan2(e2-e,a2-a));c.beginPath();c.moveTo(z,0);c.lineTo(-z*.7,z*.85);c.lineTo(-z*.2,0);c.lineTo(-z*.7,-z*.85);c.fill();c.restore()}
    }
    const beat=1+.12*sin(time*5)*(lost?2:1),r=max(11,58*k)*beat;
    if(it.who)face(c,it.who,b[0],b[1],max(48,min(w,h)*.11)*beat);
    else{if(lost){c.strokeStyle=color;c.lineWidth=3;c.globalAlpha=.6;c.beginPath();c.arc(...b,r*(1.4+time*1.5%1),0,TAU);c.stroke();c.globalAlpha=1}
      c.fillStyle='#fff';c.beginPath();c.arc(...b,r+4,0,TAU);c.fill();c.fillStyle=color;c.beginPath();c.arc(...b,r,0,TAU);c.fill()}
  }
  if(demo){const p=strokes[demo.i],[a,e]=spot(p[round(demo.p)]),z=max(52,min(w,h)*.13);c.globalAlpha=.9;if(!it.who){pen(c,color+'66',max(6,66*k));if(level===2)strokes.slice(0,demo.i).forEach(q=>line(c,q.map(spot)));line(c,p.slice(demo.i===now?at:0,round(demo.p)+1).map(spot))}face(c,'👆',a+z*.08,e+z*.5,z);c.globalAlpha=1}
  for(const q of stars)if(q.age>0){c.globalAlpha=min(1,(1.6-q.age)*2);face(c,'⭐',q.x,q.y,max(20,min(w,h)*.05))}c.globalAlpha=1;
}
function frame(t){raf=0;if(cur!=='writing'){finger=null;return}const dt=min(.05,(t-last)/1000);last=t;step(dt);paint();raf=requestAnimationFrame(frame)}
return{open,step,paint,spot,start,LEVELS,TABS,get state(){return{level,tab,script,lang,list,strokes,now,at,ink,lost,demo,won,word,view,index,magnet,model,missing,stray}}};
})();
