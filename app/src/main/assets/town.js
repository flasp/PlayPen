/* The toy town. The child draws roads and puts buildings on a small island; animals live there and wish for things.
   Nothing can go wrong: wishes wait forever, everything can be moved, put in the bin or undone. */
const Town=(()=>{   // closed off, so that its names can't clash with those of the other games
const TW=8,TH=6,GIFT=2,BIG=1.1;   // one land in tiles, stars for each new building
const LANDS=[[0,0],[1,0],[0,1],[1,1]],GROW=[15,35,60];   // the island grows land by land, once this many things (not roads) stand on it
const ROOFS=['#ff6b5e','#4aa8ff','#ffb22e','#9b7bf0','#3fc08a','#ff7eb6'];
const gable=(t,c,[w,h,d],y,hip=.25,z=0)=>t.box(c,[w,h,d],.05,[0,y+h/2,z],[0,0,0],v=>{const k=v.y/h+.5;v.z*=1-.85*k;v.x*=1-hip*k}),
  pane=(t,x,y,z,s=.13)=>t.box('#ffffff',[s+.05,s+.05,.04],.02,[x,y,z]).box('#7fd4ff',[s,s,.05],.02,[x,y,z+.008]),
  door=(t,c,x,z,w=.15)=>t.box(c,[w,.24,.05],.05,[x,.13,z]).ball('#ffe08a',[.015,.015,.015],[x+w*.28,.13,z+.03]);
/* Every thing stands on one tile, faces +z and is at most 1 high. tall: for taps, say: what flies up when tapped, part: a piece that moves */
const THINGS={
  road:{n:'Road',make:t=>t.box('#7f879c',[.9,.1,.5],.04,[0,.05,0]).box('#ffffff',[.2,.03,.06],.01,[-.24,.1,0]).box('#ffffff',[.2,.03,.06],.01,[.2,.1,0])},
  house:{n:'House',tall:.85,say:'💛',tune:[60,64,67],colors:ROOFS.length,make:(t,c)=>{t.box('#fff3dc',[.68,.44,.56],.06,[0,.22,0]).box('#ffffff',[.12,.26,.12],.03,[.2,.72,-.04]);gable(t,ROOFS[c],[.84,.36,.76],.4);door(t,ROOFS[c],0,.28);pane(t,-.21,.24,.28);pane(t,.21,.24,.28)}},
  tree:{n:'Tree',tall:.8,deco:1,say:'🍎',tune:[72,69],colors:3,make:(t,c)=>{t.rod('#9a6a43',.07,.34,.03,[0,.17,0]);
    if(c===1)t.rod('#2fa36b',.32,.34,.08,[0,.4,0],[0,0,0],.12).rod('#3bb87b',.25,.32,.08,[0,.62,0],[0,0,0],.05);
    else{const g=c?'#a6d93f':'#4fc25f';t.ball(g,[.3,.27,.3],[0,.52,0]).ball(g,[.2,.18,.2],[.14,.7,.02]).ball(g,[.17,.16,.17],[-.17,.65,.06]);for(const[x,y,z]of[[-.12,.5,.27],[.16,.56,.25],[.02,.7,.2]])t.ball(c?'#ffcf3f':'#ff5a4f',[.045,.045,.045],[x,y,z])}}},
  flower:{n:'Flowers',tall:.15,deco:1,say:'🦋',tune:[79,84],make:t=>{t.box('#5fbf57',[.7,.06,.6],.03,[0,.03,0]);
    [[-.2,.12,'#ff7eb6'],[.03,.17,'#ffcf3f'],[.23,.08,'#ff6b5e'],[-.1,-.13,'#9b7bf0'],[.15,-.15,'#ffffff']].forEach(([x,z,c])=>{t.rod('#3f9e4a',.02,.18,.01,[x,.12,z]);for(let i=0;i<5;i++)t.ball(c,[.05,.03,.05],[x+Math.cos(i*1.257)*.06,.23,z+Math.sin(i*1.257)*.06]);t.ball(c==='#ffcf3f'?'#ff9d2e':'#ffe27a',[.04,.04,.04],[x,.245,z])})}},
  ice:{n:'Ice cream',tall:.95,say:'🍦',tune:[76,79,84],make:t=>{t.box('#ffe3ef',[.62,.4,.46],.07,[0,.2,-.02]).box('#7a5aa8',[.4,.17,.05],.03,[0,.27,.2]).box('#ffffff',[.5,.05,.12],.02,[0,.17,.25]);
    for(let i=0;i<6;i++)t.box(i%2?'#ffffff':'#ff7eb6',[.12,.05,.3],.02,[-.3+i*.12,.44,.2],[.35,0,0]);
    t.rod('#e9a85c',.03,.26,.02,[0,.55,-.06],[0,0,0],.14).ball('#ff9cc6',[.16,.14,.16],[0,.74,-.06]).ball('#fff3dc',[.12,.11,.12],[0,.88,-.06]).ball('#ff4f4f',[.04,.04,.04],[0,1,-.06])}},
  swing:{n:'Playground',tall:.6,say:'🎈',tune:[67,72,67,72],make:t=>{t.box('#ffe2a0',[.86,.06,.74],.03,[0,.03,0]);
      for(const x of[-.36,.06])t.rod('#ff6b5e',.028,.6,.02,[x,.32,.13],[-.22,0,0]).rod('#ff6b5e',.028,.6,.02,[x,.32,-.13],[.22,0,0]);t.rod('#ff6b5e',.03,.5,.02,[-.15,.61,0],[0,0,Math.PI/2]);
      t.box('#9b7bf0',[.2,.05,.2],.02,[.3,.42,-.22]);for(const x of[.22,.38])t.rod('#ffffff',.022,.42,.01,[x,.22,-.3]);t.box('#ffcf3f',[.2,.05,.6],.02,[.3,.24,.08],[.62,0,0])},
    part:t=>{for(const x of[-.24,-.06])t.rod('#ffffff',.012,.4,.005,[x,-.2,0]);t.box('#4aa8ff',[.24,.04,.12],.02,[-.15,-.41,0])},hang:[0,.61,0]},
  bakery:{n:'Bakery',tall:.9,say:'🥐',tune:[64,67,71],make:t=>{t.box('#ffd9a0',[.72,.48,.54],.06,[0,.24,-.04]).box('#b5713c',[.8,.1,.62],.04,[0,.5,-.04]);door(t,'#8a5230',.2,.24);t.box('#ffffff',[.32,.2,.05],.03,[-.13,.22,.23]).box('#7fd4ff',[.27,.15,.05],.02,[-.13,.22,.24]);
    for(let i=0;i<6;i++)t.box(i%2?'#ffffff':'#ff9d2e',[.12,.04,.18],.02,[-.3+i*.12,.41,.28],[.4,0,0]);
    t.ball('#e39a4b',[.3,.15,.17],[-.03,.68,0]);for(const x of[-.18,-.03,.12])t.box('#ffe3b3',[.04,.03,.2],.015,[x,.81-Math.abs(x+.03)*.25,.02],[0,.5,0]);t.box('#d8604a',[.12,.3,.12],.03,[.3,.68,-.2])}},
  pool:{n:'Pool',tall:.2,say:'💦',tune:[74,71,67],make:t=>{t.box('#ffffff',[.88,.12,.76],.06,[0,.06,0]).box('#45c4f5',[.72,.06,.6],.03,[0,.105,0]).ring('#ff6b5e',.09,.04,[-.16,.16,.1],[Math.PI/2,0,0]).ball('#ffd23f',[.09,.07,.07],[.14,.18,.12]).ball('#ffd23f',[.055,.055,.055],[.19,.26,.12]).ball('#ff8b3d',[.035,.015,.03],[.25,.255,.12]);
    t.rod('#ffffff',.018,.5,.01,[.28,.3,-.24]).rod('#ff7eb6',.24,.12,.04,[.28,.5,-.24],[0,0,0],.04)}},
  doctor:{n:'Doctor',tall:.85,say:'❤️',tune:[67,71,74],make:t=>{t.box('#ffffff',[.74,.56,.54],.07,[0,.28,-.04]).box('#3fc0a8',[.8,.09,.6],.04,[0,.57,-.04]);door(t,'#3fc0a8',0,.24,.2);pane(t,-.24,.24,.24);pane(t,.24,.24,.24);
    t.box('#ffffff',[.32,.32,.1],.05,[0,.72,.12]).box('#ff5a7a',[.22,.08,.06],.02,[0,.72,.17]).box('#ff5a7a',[.08,.22,.06],.02,[0,.72,.17])}},
  school:{n:'School',tall:.95,say:'🔔',tune:[76,72,76,72],make:t=>{t.box('#ffcf6b',[.82,.44,.5],.06,[0,.22,-.06]);gable(t,'#4a7de0',[.92,.24,.66],.42,.15,-.06);t.box('#ffe6ae',[.26,.72,.2],.05,[0,.36,.14]);
    t.box('#4a7de0',[.34,.2,.32],.04,[0,.8,.1],[0,0,0],v=>{const k=1-.9*(v.y/.2+.5);v.x*=k;v.z*=k});door(t,'#d8604a',0,.24);t.rod('#ffffff',.085,.04,.01,[0,.56,.25],[Math.PI/2,0,0]).box('#2b2540',[.015,.06,.02],.005,[0,.58,.275]).box('#2b2540',[.045,.015,.02],.005,[.02,.56,.275]);pane(t,-.27,.24,.19);pane(t,.27,.24,.19)}},
  fire:{n:'Fire station',tall:.9,say:'🚨',tune:[69,74,69,74],make:t=>{t.box('#f2564a',[.8,.5,.42],.05,[0,.25,-.18]).box('#ffffff',[.86,.08,.48],.03,[0,.51,-.18]).box('#f2564a',[.22,.84,.22],.04,[.28,.42,-.22]).box('#ffcf3f',[.28,.08,.28],.03,[.28,.86,-.22]).box('#e4ecf5',[.42,.32,.04],.03,[-.12,.18,.03]);for(const y of[.1,.18,.26])t.box('#b9c6d6',[.38,.02,.05],.008,[-.12,y,.035]);pane(t,.28,.62,-.11,.1)},
    part:t=>{t.box('#ff3f34',[.42,.17,.2],.04,[-.02,.15,0]).box('#ff3f34',[.16,.24,.2],.05,[.15,.18,0]).box('#8fe0ff',[.03,.09,.15],.01,[.225,.22,0]).box('#ffffff',[.32,.03,.06],.01,[-.08,.27,0],[0,0,.1]).ball('#4aa8ff',[.03,.03,.03],[.15,.32,0]).box('#ffffff',[.4,.03,.21],.01,[-.02,.12,0]);for(const x of[-.13,.13])for(const s of[1,-1])t.rod('#3d3a4d',.055,.05,.02,[x,.055,s*.09],[Math.PI/2,0,0])},hang:[-.05,0,.26]}
};
const START=['road','house','tree','flower','ice','swing'],LATER=['bakery','pool','doctor','school','fire'];
// the animals: body, belly and what is on the head. They face +x, like the toys
const ANIMALS=[['#ff9d4a','#fff0dc','point'],['#8a94a8','#ffffff','long'],['#a8714a','#f3d3b0','round'],['#66c95a','#e6f7c8','frog'],['#ff9fbb','#ffd9e4','point'],['#ffffff','#ffffff','panda'],['#ffd23f','#fff3b0','chick'],['#b79af0','#efe6ff','round']];
function makeAnimal(t,[c,b,ears]){
  const dark='#2b2540',e=ears==='panda'?dark:c;
  t.ball(e,[.2,.21,.2],[0,.2,0]).ball(b,[.1,.14,.14],[.11,.2,0]).ball(c,[.24,.22,.25],[.02,.56,0]);
  if(ears==='chick')t.ball('#ff8b3d',[.09,.035,.07],[.26,.53,0]).ball(c,[.05,.08,.03],[0,.79,0]);
  else t.ball(b,[.09,.07,.1],[.2,.5,0]).ball(dark,[.03,.025,.035],[.29,.53,0]);
  t.both(s=>{
    if(ears==='panda')t.ball(dark,[.05,.075,.065],[.19,.6,s*.11],[0,-s*.4,0]);
    if(ears==='frog')t.ball(c,[.09,.09,.09],[.08,.77,s*.13]).ball('#ffffff',[.055,.06,.06],[.13,.79,s*.13]).ball(dark,[.03,.035,.035],[.175,.79,s*.13]);
    else t.ball(ears==='panda'?'#ffffff':dark,[.02,.035,.028],[.235,.6,s*.1],[0,-s*.4,0]);
    if(ears==='long')t.ball(c,[.05,.2,.07],[0,.88,s*.1],[s*.12,0,0]).ball('#ffc4d6',[.02,.14,.04],[.045,.88,s*.1],[s*.12,0,0]);
    if(ears==='round'||ears==='panda')t.ball(e,[.05,.09,.09],[0,.74,s*.18]);
    if(ears==='point')t.ball(c,[.05,.13,.08],[0,.76,s*.15],[s*.3,0,0]);
    t.ball(e,[.08,.06,.07],[.06,.05,s*.1]).ball(e,[.06,.1,.05],[.04,.25,s*.2],[s*.5,0,0])});
}
const townCv=$('#townCv'),townStage=$('#townStage'),townTray=$('#townTray');
let town=null,   // {items: [{id,k,x,y,c}], res: [{a: animal, home: id, wish: {k,id: only newer things count}}], stars, next: id, land: how many lands} as saved, plus {sel, past: for undo}
  tg=null;       // the 3D side: {r, scene, cam, mat, ground, land, road, things, folk, boat, ring, hand}
let townUp=false;   // an upright screen shows the island turned by a quarter
const spot=(x,y)=>townUp?[TH/2-.5-y,x-TW/2+.5]:[x-TW/2+.5,y-TH/2+.5],tileOf=(X,Z)=>townUp?[Z+TW/2-.5,TH/2-.5-X]:[X+TW/2-.5,Z+TH/2-.5];
const landOf=(x,y)=>LANDS.findIndex(([a,b],i)=>i<town.land&&a===Math.floor(x/TW)&&b===Math.floor(y/TH)),inTown=(x,y)=>landOf(x,y)>=0,thingAt=(x,y)=>town.items.find(i=>i.x===x&&i.y===y),thing=id=>town.items.find(i=>i.id===id),isRoad=(x,y)=>thingAt(x,y)?.k==='road';
const near4=()=>townUp?[[1,0],[0,1],[0,-1],[-1,0]]:[[0,1],[1,0],[-1,0],[0,-1]];   // the side toward the child first
const middle=i=>spot((LANDS[i][0]+.5)*TW-.5,(LANDS[i][1]+.5)*TH-.5);   // of a land, in the 3D world
const built=()=>town.items.filter(i=>i.k!=='road').length;
const unlocked=()=>[...START,...LATER.slice(0,Math.floor(town.stars/GIFT))];

/* ---------- 3D ---------- */
const shapes={};
function shape(name,h,make){return shapes[name]??=(()=>{const t=new Toy(h);make(t);return t.done()})()}
function solid(geo,mat=tg.mat){const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m}
function build(k,c=0){
  const d=THINGS[k],g=new THREE.Group();g.add(solid(shape(k+c,.055,t=>d.make(t,c))));
  if(d.part){const p=solid(shape(k+'part',.055,d.part));p.position.set(...d.hang);g.add(p);g.userData.part=p}
  return g;
}
function setupTown(){
  if(tg)return;
  const r=new THREE.WebGLRenderer({canvas:townCv,antialias:true,alpha:true});r.toneMapping=THREE.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,1,200);
  const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;scene.environmentIntensity=.7;
  const sun=new THREE.DirectionalLight('#fff0d6',2.3);sun.position.set(-5,11,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=4;sun.shadow.normalBias=.03;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:26});scene.add(sun,sun.target);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38}),ground=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),mesh=m=>{m.receiveShadow=true;scene.add(m);return m};
  tg={r,scene,cam,mat,ground,land:mesh(new THREE.Mesh(new THREE.BufferGeometry(),ground)),road:mesh(new THREE.Mesh(new THREE.BufferGeometry(),ground)),sun,fresh:mesh(new THREE.Mesh(new THREE.BufferGeometry(),ground)),things:new Map(),folk:[],pics:{}};
  tg.ring=new THREE.Mesh(new THREE.TorusGeometry(.42,.045,8,40).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff'}));tg.ring.visible=false;scene.add(tg.ring);
  tg.boat=solid(shape('boat',.07,t=>t.box('#ff6b5e',[1,.28,.5],.12,[0,.1,0],[0,0,0],v=>{const k=1-Math.max(0,v.x)*1.3*(v.x>.1);v.z*=Math.max(.15,k);if(v.x>.2)v.y+=(v.x-.2)*.3}).box('#ffe2a0',[.7,.06,.36],.03,[-.08,.24,0]).rod('#9a6a43',.025,.8,.01,[.12,.6,0]).box('#ffffff',[.4,.5,.03],.015,[-.1,.72,0],[0,0,0],v=>{v.x=.2+(v.x-.2)*(1-.85*(v.y/.5+.5))})));scene.add(tg.boat);
  for(const k in THINGS)tg.pics[k]=picture(k);
}
function picture(k){   // a small picture of a thing, for the tray and the wishes
  const{r,scene}=tg,s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(20,1,.5,20),g=build(k),sun=new THREE.DirectionalLight('#fff0d6',2.3),low=k==='road'||k==='flower'||k==='pool';sun.position.set(-3,6,5);s.environment=scene.environment;s.environmentIntensity=.7;s.add(g,sun);g.rotation.y=k==='road'?-.5:-.35;
  cam.position.set(0,low?2.7:1.75,low?2.4:3.1);cam.lookAt(0,low?.1:.44,0);r.setPixelRatio(1);r.setSize(180,180,false);r.render(s,cam);return townCv.toDataURL();
}
function landShape(lands,pier){   // some of the lands as one island, turned for this screen
  const w=townUp?TH:TW,d=townUp?TW:TH,t=new Toy(.14*lands.length),slab=(c,m,h,y,R)=>{for(const i of lands)for(const j of lands){   // one with round corners under each land and each two neighbors
    const[X,Z]=middle(i),[P,Q]=middle(j);if(j<i||X!==P&&Z!==Q)continue;const W=w+m+Math.abs(X-P),D=d+m+Math.abs(Z-Q),a=W/2-R,b=D/2-R;t.box(c,[W,h,D],h*.45,[(X+P)/2,y,(Z+Q)/2],[0,0,0],v=>{
      const x=Math.abs(v.x)-a,z=Math.abs(v.z)-b;if(x>0&&z>0){const k=Math.max(x,z)/Math.hypot(x,z);v.x=Math.sign(v.x)*(a+x*k);v.z=Math.sign(v.z)*(b+z*k)}})}};
  slab('#a5e6f5',1.9,.1,-.6,1.2);slab('#c9f4fa',1.45,.1,-.56,1);slab('#f7cf85',.95,.5,-.31,.75);slab('#5fae45',.2,.4,-.2,.2);t.h=.5;
  for(const i of lands){const[X,Z]=middle(i);for(let x=0;x<w;x++)for(let z=0;z<d;z++)t.box((x+z)%2?'#74c552':'#69ba48',[.98,.1,.98],.03,[X+x-w/2+.5,-.03,Z+z-d/2+.5])}
  if(pier){const[jx,jz]=jetty();for(let i=0;i<4;i++)t.box(i%2?'#c98f58':'#d9a26b',[.6,.1,.27],.03,[jx,-.06,jz-.45+i*.29])}
  return t.done();
}
const allLands=()=>LANDS.slice(0,town.land).map((_,i)=>i),pierLand=()=>townUp?+(town.land>1):town.land>2?2:0;   // the pier is at the front of the island
function layLand(){tg.fresh.visible=false;tg.land.geometry.dispose();tg.land.geometry=landShape(allLands(),true)}
function jetty(){const[X,Z]=middle(pierLand());return[X-(townUp?1.5:2.5),Z+(townUp?TW:TH)/2+.75]}
function layRoads(){
  const t=new Toy(.3),c='#7f879c';tg.road.visible=false;
  for(const{k,x,y}of town.items)if(k==='road'){tg.road.visible=true;const[X,Z]=spot(x,y),sides=near4().filter(([a,b])=>isRoad(x+a,y+b));
    t.rod(c,.33,.06,.02,[X,.045,Z]);
    for(const[a,b]of near4()){const o=thingAt(x+a,y+b);if(!o||THINGS[o.k].deco)continue;const[A,B]=spot(x+a,y+b),dx=A-X,dz=B-Z,at=q=>[X+dx*q,0,Z+dz*q],box=(col,len,wide,h,q)=>{const p=at(q);p[1]=h;t.box(col,dx?[len,.06,wide]:[wide,.06,len],.015,p)};
      if(o.k==='road'){box(c,.52,.66,.045,.25);box('#ffffff',.2,.06,.052,.28)}else box('#e9d3a4',.5,.3,.04,.55)}
    if(!sides.length)t.rod('#ffffff',.06,.06,.01,[X,.052,Z])}
  if(tg.road.visible){tg.road.geometry.dispose();tg.road.geometry=t.done()}
}
function syncTown(){   // makes the 3D side match the saved things
  const{things,scene}=tg,want=new Set();
  for(const i of town.items){if(i.k==='road')continue;const look=i.k+(i.c||0);want.add(i.id);let g=things.get(i.id);
    if(g&&g.userData.look!==look){scene.remove(g);g=null}
    if(!g){g=build(i.k,i.c);g.userData={...g.userData,look,pop:things.get(i.id)?.userData.pop??0};scene.add(g);things.set(i.id,g)}}
  for(const[id,g]of things)if(!want.has(id)){scene.remove(g);things.delete(id)}
  layRoads();
}
function townView(at,w,h){   // where to look from: as close as the land and the boat allow. at: a land, or -1 for the whole island
  const{cam}=tg,ms=at<0?allLands().map(middle):[middle(at)],[x0,x1,z0,z1]=[0,1].flatMap(k=>[Math.min(...ms.map(m=>m[k])),Math.max(...ms.map(m=>m[k]))]);
  const X=(townUp?TH:TW)/2+(x1-x0)/2+(at>=0&&town.land>1?1:.5),Z=(townUp?TW:TH)/2+(z1-z0)/2,pts=[-X,X].flatMap(x=>[[x,0,Z+1.85],[x,1.1,-Z]]),v=new THREE.Vector3();let far=6,mid=.4;
  cam.aspect=w/h;cam.updateProjectionMatrix();
  for(let i=0;i<60;i++){aim({x:0,z:mid,far});let lo=9,hi=-9,x=0;
    for(const p of pts){v.set(...p).project(cam);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);x=Math.max(x,Math.abs(v.x))}
    mid-=(lo+hi)/2*far*.2;const k=Math.max(x,(hi-lo)/2);far*=1+(k/.985-1)*.6}
  return{x:(x0+x1)/2,z:(z0+z1)/2+mid,far,size:Math.max(X,Z)+2.6};
}
function aim({x,z,far,size}){
  const{cam,sun}=tg,tilt=.96;cam.position.set(x,Math.sin(tilt)*far,z+Math.cos(tilt)*far);cam.lookAt(x,0,z);cam.updateMatrixWorld();
  if(size){const c=sun.shadow.camera;sun.target.position.set(x,0,z);sun.position.set(x-10,22,z+10);Object.assign(c,{left:-size,right:size,top:size,bottom:-size,near:1,far:60});c.updateProjectionMatrix()}
}
function look(at,now){   // goes to a land, or shows the whole island
  tg.at=at;tg.goal=townView(at,townStage.clientWidth,townStage.clientHeight);if(now||!tg.view)tg.view={...tg.goal};aim(tg.view);
  if(at>=0)tg.last=at;$('#townAll').hidden=town.land<2;$('#townAll').setAttribute('aria-pressed',at<0);
  for(const b of townStage.querySelectorAll('.turn'))b.hidden=at<0||beyond(b.dataset.to)<0;
}
function beyond(to){   // the land on that side of the one on screen, or -1
  const[x,z]=to.split(',').map(Number),[a,b]=LANDS[tg.at];return LANDS.findIndex(([p,q],i)=>i<town.land&&(townUp?p===a+z&&q===b-x:p===a+x&&q===b+z))}
function grow(){   // a new land rises out of the sea
  if(town.land>=LANDS.length||built()<GROW[town.land-1])return;
  town.land++;saveTown();const i=town.land-1,[x,z]=middle(i),{fresh}=tg;fresh.geometry.dispose();fresh.geometry=landShape([i]).translate(-x,0,-z);fresh.position.set(x,0,z);fresh.scale.setScalar(.01);fresh.visible=true;tg.rise=0;
  look(-1);[60,64,67,72,76,79].forEach((n,k)=>later(k*.16,()=>playNote(n)));drawGrow();later(3,()=>{if(tg.at<0)look(i)});
}
function drawGrow(){const e=$('#townGrow'),n=town.land,last=GROW[n-2]??0;e.hidden=n>=LANDS.length;if(!e.hidden)e.style.setProperty('--v',Math.max(0,Math.min(1,(built()-last)/(GROW[n-1]-last)))*100+'%')}
function sizeTown(){
  const w=townStage.clientWidth,h=townStage.clientHeight,up=innerHeight>innerWidth,{r}=tg;
  if(up!==townUp||!tg.laid){townUp=up;tg.laid=true;layLand();layRoads()}
  r.setPixelRatio(Math.min(1.75,devicePixelRatio||1));r.setSize(w,h,false);look(tg.at,true);
}
const onScreen=(X,Y,Z)=>{const v=new THREE.Vector3(X,Y,Z).project(tg.cam);return[(v.x+1)/2*townStage.clientWidth,(1-v.y)/2*townStage.clientHeight]};
function groundAt(px,py,y=0){const o=tg.cam.position,d=new THREE.Vector3(px/townStage.clientWidth*2-1,1-py/townStage.clientHeight*2,.5).unproject(tg.cam).sub(o),k=(y-o.y)/d.y;return[o.x+d.x*k,o.z+d.z*k]}
const tileAt=(px,py)=>{const c=tileOf(...groundAt(px,py)).map(Math.round);return inTown(...c)?c:null};
function touched(px,py){   // the thing under the finger; what stands in front wins
  for(let y=.9;y>=0;y-=.1){const g=groundAt(px,py,y),i=thingAt(...tileOf(...g).map(Math.round));if(!i||i.k==='road'||THINGS[i.k].tall<y)continue;
    const[X,Z]=spot(i.x,i.y);if(Math.abs(g[0]-X)<.44&&Math.abs(g[1]-Z)<.44-y*.3)return i}   // slimmer toward the top, so the tile behind stays free to touch
}

/* ---------- residents ---------- */
// what each one is doing now, in tiles; never saved: {at: [x,y], path: [[x,y]..], then, wait, joy, car, sail: still on the boat}
let doing=[];
function route(from,to){   // over the roads from a tile to a thing, or null
  const key=(x,y)=>x+','+y,seen=new Map([[key(...from),null]]),line=[from];
  for(const c of line)for(const[a,b]of near4()){const n=[c[0]+a,c[1]+b];if(n[0]===to.x&&n[1]===to.y){const way=[];for(let p=c;p;p=seen.get(key(...p)))way.unshift(p);return way}
    if(isRoad(...n)&&!seen.has(key(...n))){seen.set(key(...n),c);line.push(n)}}
  return null;
}
const beside=(i,[x,y],k=.6)=>[i.x+(x-i.x)*k,i.y+(y-i.y)*k];
function porch(i){const s=near4().find(([a,b])=>isRoad(i.x+a,i.y+b)),f=near4()[0];return s?beside(i,[i.x+s[0],i.y+s[1]]):[i.x+f[0]*.42,i.y+f[1]*.42]}
const here=(r,d)=>{const c=d.at.map(Math.round),h=thing(r.home);return isRoad(...c)?c:h?[h.x,h.y]:c};
function walkTo(r,d,i,then){   // by road when there is one, else straight over the grass
  const from=here(r,d),way=route(from,i),h=thing(r.home);
  if(way){const p=way.filter(c=>isRoad(...c));d.path=[...p,beside(i,way.at(-1))];if(h&&way.length&&way[0][0]===h.x&&way[0][1]===h.y&&way[1])d.path.unshift(beside(h,way[1]))}
  else d.path=[i.k==='house'?porch(i):[i.x+near4()[0][0]*.45,i.y+near4()[0][1]*.45]];
  d.car=!!way&&d.path.length>5;d.then=then;d.wait=0;
}
function granted(r){   // the thing that makes the wish come true, if it is there and can be reached
  const w=r.wish,h=thing(r.home);if(!w)return;
  if(w.k==='house')return town.items.find(i=>i.k==='house'&&!town.res.some(q=>q.home===i.id));
  if(THINGS[w.k].deco)return town.items.find(i=>i.k===w.k&&i.id>=w.id);
  return h&&town.items.find(i=>i.k===w.k&&i.id>=(w.id||0)&&route([h.x,h.y],i));
}
function think(r,d){   // what a resident does next
  const home=thing(r.home);
  if(r.home&&!home){r.home=null;r.wish={k:'house'};d.path=[];d.busy=false;d.wait=0}   // the house was put away
  if(!r.home&&!r.wish)r.wish={k:'house'};
  if(d.busy||d.sail>0)return;
  const i=granted(r);
  if(i){d.busy=true;d.goal=i.id;return walkTo(r,d,i,()=>grant(r,d,i))}
  if(d.path.length||d.wait>0||!home)return;
  if(d.out){d.out=false;d.wait=rnd(3,8);return walkTo(r,d,home,()=>{})}
  if(!r.wish&&makeWish(r))return saveTown();
  const nice=town.items.filter(q=>q.k!=='road'&&q.k!=='house'&&route([home.x,home.y],q)),q=nice[Math.random()*nice.length|0];
  if(q){d.out=true;walkTo(r,d,q,()=>{d.wait=rnd(1.5,3);d.joy=1.2;pop(q.id)})}else d.wait=4;
}
function makeWish(r){
  if(town.res.filter(q=>q.wish).length>=3)return false;   // a few at a time
  const asked=k=>town.res.some(q=>q.wish?.k===k),count=k=>town.items.filter(i=>i.k===k).length,open=unlocked().filter(k=>k!=='road'&&k!=='house'&&!asked(k)),free=TW*TH*town.land-town.items.length;
  const k=open.find(k=>!THINGS[k].deco&&count(k)<town.land&&free>0)??open.filter(k=>THINGS[k].deco&&count(k)<1+town.res.length/2&&free>8).sort((a,b)=>count(a)-count(b))[0];
  if(!k)return false;r.wish={k,id:town.next};return true;
}
function grant(r,d,i){
  d.busy=false;if(!thing(i.id))return;   // taken away again on the way
  if(r.wish.k==='house')r.home=i.id;else d.out=true;
  r.wish=null;d.joy=2.2;d.wait=2.6;pop(i.id);[67,71,74,79].forEach((n,k)=>later(k*.11,()=>playNote(n)));
  const before=unlocked().length,[X,Z]=spot(...d.at),[x,y]=onScreen(X,.7,Z),s=$('#townStars').getBoundingClientRect(),o=townStage.getBoundingClientRect();town.stars++;saveTown();
  const e=fly('⭐',x,y,'star');e.animate([{translate:'0 0',scale:.4},{translate:'0 -40px',scale:2.2,offset:.35},{translate:`${s.left+s.width/2-o.left-x}px ${s.top+s.height/2-o.top-y}px`,scale:.8}],{duration:1500,easing:'ease-in-out'}).onfinish=()=>{e.remove();drawStars()};
  later(1.6,()=>{if(unlocked().length>before)gift(unlocked().at(-1));if(town.res.length<Math.min(6+2*town.land,1+Math.ceil(town.stars/2))&&town.res.every(q=>q.home))arrive()});
}
function arrive(){town.res.push({a:town.res.length%ANIMALS.length,home:null,wish:{k:'house'}});doing.push({at:[0,0],path:[],wait:0,joy:0,sail:1});saveTown()}
function gift(k){drawTray();const e=$('#townGift');e.src=tg.pics[k];e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');[72,76,79,84].forEach((n,i)=>later(i*.12,()=>playNote(n)));showPick(k)}
let soon=[];   // things to do a little later; dropped when the child leaves
const later=(s,fn)=>soon.push({s,fn});
const pop=id=>{const g=tg.things.get(id);if(g)g.userData.pop=1};
function fly(text,x,y,cls=''){const e=document.createElement('span');e.className='fly '+cls;e.textContent=text;e.style.left=x+'px';e.style.top=y+'px';townStage.append(e);return e}
function puffs(i,text=THINGS[i.k].say){const[X,Z]=spot(i.x,i.y);for(let k=0;k<3;k++)later(k*.16,()=>{const[x,y]=onScreen(X+rnd(-.3,.3),THINGS[i.k].tall,Z),e=fly(text,x,y);e.animate([{translate:'0 0',scale:.4,opacity:1},{translate:`${rnd(-30,30)}px -${rnd(60,110)}px`,scale:1.3,opacity:0}],{duration:1300,easing:'ease-out'}).onfinish=()=>e.remove()})}

/* ---------- moving pictures ---------- */
let townLast=0,townRaf=0,townTick=0;   // the shadows are drawn anew every third time only: half the work in a big town
function townLoop(now){
  if(cur!=='town'){townRaf=0;return}
  townRaf=requestAnimationFrame(townLoop);if(now-townLast<30)return;   // 30 pictures a second is enough, and saves the battery
  stepTown(Math.min(.08,(now-townLast)/1000),now/1000);townLast=now;tg.r.shadowMap.needsUpdate=!(townTick=(townTick+1)%3);tg.r.render(tg.scene,tg.cam);
}
function move(d,dt,speed){   // along the path; true when it has just arrived
  let go=speed*dt;while(d.path.length&&go>0){const[x,y]=d.path[0],a=x-d.at[0],b=y-d.at[1],l=Math.hypot(a,b);if(l>.01){const[p,q]=spot(...d.at),[s,t]=spot(x,y);d.face=Math.atan2(-(t-q),s-p)}
    if(l<=go){d.at=[x,y];d.path.shift();go-=l;if(!d.path.length)return true}else{d.at=[d.at[0]+a/l*go,d.at[1]+b/l*go];go=0}}
}
function stepTown(dt,t){
  const{things,folk,scene,boat}=tg,[jx,jz]=jetty(),turn=(m,to,k=10)=>{m.rotation.y+=Math.atan2(Math.sin(to-m.rotation.y),Math.cos(to-m.rotation.y))*Math.min(1,dt*k)};
  {const v=tg.view,k=1-Math.exp(-dt*5);let d=0;for(const q in v){d+=Math.abs(tg.goal[q]-v[q]);v[q]+=(tg.goal[q]-v[q])*k}if(d>.001)aim(v)}
  if(tg.fresh.visible){tg.rise+=dt/1.4;const q=Math.min(1,tg.rise);tg.fresh.scale.setScalar(Math.max(.01,1-(1-q)**3));if(q===1)layLand()}
  if(press?.carry&&tg.at>=0){   // held at the edge of the screen: on to the next land
    const[x,y]=townXY(press.last),W=townStage.clientWidth,H=townStage.clientHeight,to=!inside(x,y)?null:x<W*.07?'-1,0':x>W*.93?'1,0':y<H*.1?'0,-1':y>H*.9?'0,1':null,l=to&&!(press.item&&overBin(press.last))?beyond(to):-1;
    press.wait=l>=0?(press.wait||0)+dt:0;if(press.wait>.6){press.wait=0;look(l)}carry(press.last)}
  const due=soon.filter(q=>(q.s-=dt)<=0);soon=soon.filter(q=>q.s>0);due.forEach(q=>q.fn());
  for(const i of town.items){const g=things.get(i.id);if(!g||press?.item===i&&press.carry)continue;const[x,z]=spot(i.x,i.y),u=g.userData,p=u.pop=Math.max(0,u.pop-dt*1.6),k=Math.sin(p*14)*p*.22;g.position.set(x,0,z);g.scale.set(BIG-k*.6,BIG+k,BIG-k*.6);
    if(i.k==='swing')u.part.rotation.x=Math.sin(t*2.6)*(.22+p*.6);
    if(i.k==='fire'){const c=u.car;if(c?.path.length){if(move(c,dt,3))u.car=null;const[X,Z]=spot(...c.at);u.part.position.set((X-x)/BIG,.06+Math.abs(Math.sin(t*20))*.02,(Z-z)/BIG);turn(u.part,c.face||0,12)}else{u.part.position.set(...THINGS.fire.hang);u.part.rotation.y=0}}}
  town.res.forEach((r,n)=>{const d=doing[n];let m=folk[n];
    if(!m||m.userData.a!==r.a){if(m)scene.remove(m);m=folk[n]=new THREE.Group();const a=solid(shape('animal'+r.a,.045,q=>makeAnimal(q,ANIMALS[r.a])));a.scale.setScalar(.8);const c=solid(shape('car'+r.a%6,.06,q=>q.box(ROOFS[(r.a+1)%6],[.6,.17,.36],.07,[0,.15,0]).box('#fff3dc',[.2,.04,.24],.02,[-.02,.22,0]).ball('#fff3b0',[.03,.04,.04],[.27,.16,.1]).ball('#fff3b0',[.03,.04,.04],[.27,.16,-.1]).both(s=>{for(const x of[-.16,.17])q.rod('#3d3a4d',.075,.06,.02,[x,.075,s*.15],[Math.PI/2,0,0])})));m.add(a,c);m.userData={a:r.a};scene.add(m)}
    think(r,d);d.wait=Math.max(0,d.wait-dt);d.joy=Math.max(0,d.joy-dt);const[a,c]=m.children,moving=d.path.length>0;
    if(!r.home&&!moving){const k=town.res.slice(0,n).filter(q=>!q.home).length;d.at=tileOf(jx-k*.45,jz+.1);if(d.sail>0)d.sail=Math.max(0,d.sail-dt*.35)}
    else if(moving&&move(d,dt,d.car?2.6:1.5)){const f=d.then;d.then=null;f?.()}
    const[x,z]=spot(...d.at),side=(n%3-1)*.09,s=d.sail>0?d.sail*d.sail*6:0;   // side: friends do not stand inside each other
    c.visible=moving&&d.car;m.position.set(x+(r.home?side:0)-s,(d.sail>0?-.12:.02)+(d.joy>0?Math.abs(Math.sin(t*9))*.3:moving&&!c.visible?Math.abs(Math.sin(t*11+n))*.09:0),z+(r.home?Math.abs(side)*.5:0));if(d.sail>0)m.position.z+=.62;
    a.position.set(c.visible?-.03:0,c.visible?.13:0,0);a.scale.y=.8*(1+Math.sin(t*3+n)*.02);turn(m,moving?d.face||0:d.sail>0?0:-Math.PI/2+(d.joy>0?Math.sin(t*6)*.5:0));
    if(d.sail>0)tg.sail=d.sail});
  tg.sail=doing.some(d=>d.sail>0)?tg.sail:0;boat.position.set(jx-tg.sail*tg.sail*6,-.42+Math.sin(t*1.8)*.03,jz+.62);boat.rotation.z=Math.sin(t*1.4)*.04;
  drawWishes();
}
function drawWishes(){   // a bubble over everyone who wishes for something
  const box=$('#townWishes');
  town.res.forEach((r,n)=>{let e=box.children[n];if(!e){e=document.createElement('button');e.className='wish';e.onclick=()=>{const w=town.res[n]?.wish;if(!w)return;if(tg.at<0||e.classList.contains('far')){const l=landOf(...doing[n].at.map(Math.round));look(l<0?pierLand():l)}showPick(e.dataset.k.endsWith('+')?'road':w.k,true)};box.append(e)}
    const d=doing[n],w=r.wish,show=w&&!d.busy&&!(d.sail>.25)&&!(press?.carry);e.hidden=!show;if(!show)return;
    const lost=!['house'].includes(w.k)&&!THINGS[w.k].deco&&town.items.some(i=>i.k===w.k&&i.id>=(w.id||0)),k=w.k+(lost?'+':'');   // it is there, but no road leads to it
    if(e.dataset.k!==k){e.dataset.k=k;e.setAttribute('aria-label','Wish: '+THINGS[lost?'road':w.k].n);e.innerHTML=`<img src="${tg.pics[w.k]}" alt="">`+(lost?`<img src="${tg.pics.road}" alt="">`:'')}
    e.style.pointerEvents=town.sel===(lost?'road':w.k)&&tg.at>=0&&!e.classList.contains('far')?'none':'';   // once chosen, the bubble is no longer in the way of the finger
    const m=tg.folk[n].position,[x,y]=onScreen(m.x,.8,m.z),half=e.offsetWidth/2,w2=townStage.clientWidth,h2=townStage.clientHeight;e.classList.toggle('far',x<0||x>w2||y<0||y>h2);   // someone on another land: the bubble waits at the edge
    e.style.translate=`${Math.max(half+2,Math.min(w2-half-2,x))-half}px ${Math.max(2,Math.min(h2-e.offsetHeight-2,y-e.offsetHeight-10))}px`});
  while(box.children.length>town.res.length)box.lastChild.remove();
}
function drawStars(){const n=town.stars,more=unlocked().length<START.length+LATER.length;$('#townStars').innerHTML=more?Array.from({length:GIFT},(_,i)=>`<i class="${i<n%GIFT?'':'no'}">⭐</i>`).join('')+'🎁':'🌟'}
function drawTray(){townTray.replaceChildren(...unlocked().map(k=>{const b=document.createElement('button');b.className='btn';b.dataset.k=k;b.setAttribute('aria-label',THINGS[k].n);b.innerHTML=`<img src="${tg.pics[k]}" alt="" draggable="false">`;return b}));pickThing(town.sel)}
function pickThing(k){town.sel=k;for(const b of townTray.children){const on=b.dataset.k===k;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}}
function showPick(k,choose){const b=[...townTray.children].find(b=>b.dataset.k===k);if(!b)return;if(choose){pickThing(k);playNote(72)}b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});wiggle([b])}

/* ---------- building ---------- */
function saveTown(){const{items,res,stars,next,land}=town;store.set('town',{items,res,stars,next,land})}
function remember(){town.past.push(JSON.stringify([town.items,town.res.map(r=>r.home)]));if(town.past.length>40)town.past.shift();$('#townUndo').disabled=false}
function changed(){   // walks that lead over a road or to a thing that is gone start again
  syncTown();saveTown();drawGrow();
  town.res.forEach((r,n)=>{const d=doing[n];if(d.busy&&(!thing(d.goal)||granted(r)?.id!==d.goal)){d.busy=false;d.path=[]}
    if(!d.busy&&d.path.slice(0,-1).some(p=>p.every(Number.isInteger)&&!isRoad(...p))){d.path=[];d.out=true;d.wait=0}
    const h=thing(r.home);if(h&&!d.path.length&&!d.out&&!d.busy)d.at=porch(h)});
}
function put(k,[x,y]){
  if(thingAt(x,y))return false;const n=THINGS[k].colors,id=town.next++;town.items.push({id,k,x,y,...n&&{c:k==='house'?id%n:Math.random()*n|0}});changed();
  if(k==='road')playNote(60+(x+y)%8);else{pop(id);playNote(55);later(.08,()=>playNote(62));later(1,grow)}return true;
}
function take(i){town.items.splice(town.items.indexOf(i),1);changed();playNote(50)}
function react(i){
  const d=THINGS[i.k];pop(i.id);puffs(i);d.tune.forEach((n,k)=>later(k*.13,()=>playNote(n)));
  if(i.k==='house'){i.c=(i.c+1)%ROOFS.length;syncTown();saveTown()}
  if(i.k==='fire'){const u=tg.things.get(i.id).userData;if(u.car?.path.length)return;   // the truck drives to the end of the road and back
    let far=null;for(const q of town.items)if(q.k==='road'){const w=route([i.x,i.y],{x:q.x,y:q.y});if(w&&w.length>=(far?.length??1))far=[...w,[q.x,q.y]]}
    if(far){const w=far.slice(1);u.car={at:[i.x,i.y],path:[...w,...w.slice(0,-1).reverse(),[i.x,i.y]]};for(let k=0;k<6;k++)later(.6+k*.3,()=>playNote(k%2?69:74))}}
}
let press=null;   // the finger: {id, x, y, item: thing under it, k: kind from the tray, cell: last road tile, fresh: road just made, carry: 3D model in the hand}
const townXY=e=>{const r=townStage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const inside=(x,y)=>x>=0&&y>=0&&x<=townStage.clientWidth&&y<=townStage.clientHeight;
function overBin(e){const r=$('#townBin').getBoundingClientRect();return e.clientX>r.left-12&&e.clientX<r.right+12&&e.clientY>r.top-12&&e.clientY<r.bottom+12}
function mark(x,y,item){const c=tileAt(x,y),o=c&&thingAt(...c),{ring}=tg;ring.visible=!!c;if(c){const[X,Z]=spot(...c);ring.position.set(X,.08,Z);ring.material.color.set(o&&o!==item?'#ff5a4f':'#ffffff')}}
function carry(e){
  const p=press,[x,y]=townXY(e);p.last=e;if(!p.carry){p.carry=p.item?tg.things.get(p.item.id):build(p.k);if(!p.item)tg.scene.add(p.carry);townStage.classList.add('carrying');$('#townBin').hidden=!p.item}
  const[X,Z]=groundAt(x,y);p.carry.visible=inside(x,y);p.carry.position.set(X,.35,Z);p.carry.scale.setScalar(BIG);mark(x,y,p.item);const bin=!!p.item&&overBin(e);$('#townBin').classList.toggle('on',bin);if(bin)tg.ring.visible=false;
}
function letGo(e,cancel){
  const p=press,bin=overBin(e);press=null;tg.ring.visible=false;townStage.classList.remove('carrying');$('#townBin').classList.remove('on');$('#townBin').hidden=true;
  if(!p?.carry)return p;const[x,y]=townXY(e),c=inside(x,y)&&tileAt(x,y);p.carry.visible=true;if(!p.item)tg.scene.remove(p.carry);
  if(cancel)return p;
  if(p.item&&bin){remember();take(p.item)}
  else if(c&&!thingAt(...c)){remember();if(p.item){[p.item.x,p.item.y]=c;changed();pop(p.item.id);playNote(57)}else put(p.k,c)}
  return p;
}
townCv.addEventListener('pointerdown',e=>{
  e.preventDefault();if(press)return;wakeAudio();const[x,y]=townXY(e);if(tg.at<0){const c=tileAt(x,y);if(c)look(landOf(...c));return}   // from far away a tap only goes closer
  const item=touched(x,y),cell=tileAt(x,y);press={id:e.pointerId,x,y,item};try{townCv.setPointerCapture(e.pointerId)}catch(q){}
  if(!item&&town.sel==='road'){press.road=true;press.cell=cell;if(cell&&!thingAt(...cell)){remember();press.fresh=put('road',cell)}}else if(!item)mark(x,y);
});
townCv.addEventListener('pointermove',e=>{
  const p=press;if(p?.id!==e.pointerId)return;const[x,y]=townXY(e);
  if(p.item){if(p.carry||Math.hypot(x-p.x,y-p.y)>14)carry(e)}
  else if(p.road){const c=tileAt(x,y);if(!c)return;   // fills the tiles in between, so a fast finger leaves no gaps
    if(!p.cell){p.cell=c;if(!thingAt(...c)){remember();p.fresh=put('road',c)}return}
    while(p.cell[0]!==c[0]||p.cell[1]!==c[1]){const a=c[0]-p.cell[0],b=c[1]-p.cell[1];p.cell=Math.abs(a)>=Math.abs(b)?[p.cell[0]+Math.sign(a),p.cell[1]]:[p.cell[0],p.cell[1]+Math.sign(b)];p.moved=true;if(!thingAt(...p.cell)){if(!p.fresh){remember();p.fresh=true}put('road',p.cell)}}}
  else mark(x,y);
});
townCv.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return;const p=letGo(e),[x,y]=townXY(e),c=tileAt(x,y);if(p.carry)return;
  if(p.item){if(thing(p.item.id))react(p.item)}
  else if(p.road){if(c&&!p.fresh&&!p.moved&&isRoad(...c)){remember();take(thingAt(...c))}}   // a tap on a road takes it away
  else if(c&&!thingAt(...c)){remember();put(town.sel,c)}
});
townCv.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)letGo(e,true)});
// the tray: a tap chooses, dragging onto the island puts it there at once
townTray.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-k]');if(!b||press)return;wakeAudio();press={id:e.pointerId,k:b.dataset.k,x:e.clientX,y:e.clientY};try{b.setPointerCapture(e.pointerId)}catch(q){}});
townTray.addEventListener('pointermove',e=>{const p=press;if(p?.id!==e.pointerId||!p.k)return;if(p.carry||inside(...townXY(e))&&p.k!=='road'){pickThing(p.k);carry(e)}});
townTray.addEventListener('pointerup',e=>{const p=press;if(p?.id!==e.pointerId)return;letGo(e)});
townTray.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)letGo(e,true)});
townTray.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){pickThing(b.dataset.k);playNote(72);if(tg.at<0)look(tg.last)}});
$('#townAll').onclick=()=>look(tg.at<0?tg.last:-1);
townStage.querySelectorAll('.turn').forEach(b=>b.onclick=()=>{const l=beyond(b.dataset.to);if(l>=0)look(l)});
$('#townUndo').onclick=()=>{
  if(press||!town.past.length)return;const[items,homes]=JSON.parse(town.past.pop());town.items=items;
  town.res.forEach((r,n)=>{const h=homes[n];if(!thing(r.home))r.home=thing(h)&&!town.res.some(q=>q!==r&&q.home===h)?h:null;if(r.home&&r.wish?.k==='house')r.wish=null});
  $('#townUndo').disabled=!town.past.length;changed();playNote(64)};
$('#townPhoto').onclick=()=>{townStage.animate([{filter:'brightness(2.5)'},{filter:'none'}],500);playNote(88);saveArt(c=>{const{r,scene,cam,ring}=tg;ring.visible=false;r.setPixelRatio(1);r.setSize(W,H,false);aim(townView(-1,W,H));r.shadowMap.needsUpdate=true;r.render(scene,cam);const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8fdcf5');g.addColorStop(1,'#4fbfe8');c.fillStyle=g;c.fillRect(0,0,W,H);c.drawImage(townCv,0,0);sizeTown()})};
function openTown(){
  try{setupTown()}catch(e){console.error(e);return toast("This screen can't show the town")}
  wakeAudio();soon=[];press=null;townStage.querySelectorAll('.fly').forEach(e=>e.remove());$('#townWishes').replaceChildren();
  const x=TW>>1,y=TH>>1,s=store.get('town',null)??{items:[{id:1,k:'house',x:x-2,y:y-1,c:0},...[x-3,x-2,x-1].map((x,i)=>({id:2+i,k:'road',x,y})),{id:5,k:'tree',x:x+2,y:y-2,c:0}],res:[{a:0,home:1,wish:{k:'ice',id:6}}],stars:0,next:6,land:1};
  town={land:1,...s,sel:'road',past:[]};tg.at=tg.last=0;tg.fresh.visible=tg.laid=false;tg.things.forEach(g=>tg.scene.remove(g));tg.things.clear();tg.folk.forEach(m=>tg.scene.remove(m));tg.folk=[];$('#townUndo').disabled=true;
  show('town');sizeTown();drawGrow();doing=town.res.map(r=>({at:thing(r.home)?porch(thing(r.home)):[0,0],path:[],wait:rnd(0,3),joy:0,sail:0}));syncTown();drawTray();townTray.scrollTo(0,0);drawStars();
  townLast=performance.now();if(!townRaf)townRaf=requestAnimationFrame(townLoop);
}
addEventListener('resize',()=>{if(cur==='town')sizeTown()});
return{open:openTown,get state(){return{town,doing,tg}},onScreen,spot,granted,look,step:stepTown,inTown,thingAt};   // all but open are for tests/check.py
})();
