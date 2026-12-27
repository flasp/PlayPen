/* The rescue game. A firetruck drives through a toy city, seen from above, and puts out the fires.
   One finger: the truck drives toward it for as long as it is held. Near a fire the truck sprays by itself, and a finger on the flames aims the water.
   It never ends: new fires keep appearing, a few at a time, and nothing gets worse by waiting. The city is always the same one, so that children learn their way. It is built with the shapes of toys.js; north is -z, the camera looks from the south. */
const Rescue=(()=>{   // closed off, so that its names can't clash with those of the other games
const LOT=[11,9],ROAD=6,       // a block between the roads: x, z
  BODY=1.35,                   // the truck keeps this far from a block
  REACH=5.6,SPEED=8.5,         // how far the water goes, how fast the truck drives
  BLOCKS=4,FIRES=3,            // blocks along each side of the city, most fires at the same time
  TILT=.88,FRIENDS='🐱🐶🐰🐼🐨🐯🐸🐵🐷🐭🦊🐻';
const cityCv=$('#rescueCv'),cityStage=$('#rescueStage');
let city=null,    // {half: [x, z] size, blocks: [x, z], homes: buildings, fires: [{b: building, flames, friend}] that burn now, wait: seconds to the next one, saved: how many so far, x, z, yaw, side: way around a block, idle}
  town=null,      // {r: renderer, scene, sun, cam, bits, truck, gun, lamps, map: this city's meshes, mat, flame}
  steer=null;     // the finger: {id, x, y, aim: on a flame, truck: on the truck}

/* ---------- the city ---------- */
class CityToy extends Toy{
  // a rounded box with few points: the whole city is on screen at once
  slab(color,[w,h,d],r,at,bend){
    r=Math.min(r,w/2,h/2,d/2);const n=Math.max(w,h,d)>2?5:3,q=new THREE.Vector3(),line=n>3?[0,.35,1]:[0,1],
      put=(v,s)=>{const i=Math.round((v/s+.5)*n),k=Math.min(i,n-i);return(i<=n/2?-1:1)*(s/2-r*line[k])},core=(v,s)=>Math.max(r-s/2,Math.min(s/2-r,v));
    return this.add(new THREE.BoxGeometry(w,h,d,n,n,n),color,at,[0,0,0],v=>{v.set(put(v.x,w),put(v.y,h),put(v.z,d));q.set(core(v.x,w),core(v.y,h),core(v.z,d));v.sub(q).setLength(r).add(q);bend?.(v)});
  }
  tree(x,z,s,c='#4fb85a'){return this.rod('#9b6a43',.17*s,1*s,.05,[x,.6*s,z]).ball(c,[.85*s,.95*s,.85*s],[x,1.7*s,z])}
}
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const WALLS=['#ff9f6b','#ffd166','#7cc6fe','#f49ac1','#b79cf2','#8edbb0','#fff1d6','#ff8b8b'],ROOFS=['#d9483b','#3f7fd1','#7a5bc7','#2f9e8f','#c9622b'],GLASS='#5aa9dc',WHITE='#ffffff';
// a building stands around (x, z); returns where it is and where it can burn
function building(t,kind,x,z,w,d,wall,roof,rand){
  const h={house:2.3,tower:4.1,shop:2.1}[kind],front=z+d/2,win=(a,y,s=.8,k=.9)=>t.slab(WHITE,[s+.24,k+.24,.14],.06,[a,y,front]).slab(GLASS,[s,k,.14],.05,[a,y,front+.06]);
  t.slab(wall,[w,h,d],.16,[x,h/2+.2,z]);let top=h+.2;
  if(kind==='house'){
    t.slab(roof,[w+.7,1.7,d+.6],.14,[x,top+.75,z],v=>{v.z*=1-.86*Math.max(0,(v.y+.7)/1.55)}).slab('#fff1d6',[.6,1.3,.6],.08,[x+w*.28,top+1.2,z-.5]);
    t.slab('#8a5a3c',[.9,1.4,.16],.07,[x,.9,front]).ball('#ffc93c',[.08,.08,.08],[x+.28,.9,front+.12]);win(x-w*.3,1.35);win(x+w*.3,1.35);top+=.8;
  }else if(kind==='tower'){
    t.slab(roof,[w+.3,.4,d+.3],.12,[x,top,z]).slab(WHITE,[w-.5,.12,d-.5],.05,[x,top+.2,z]);
    for(const y of[1.95,3.2])for(let a=-1;a<2;a++)win(x+a*w*.31,y,.7,.75);t.slab('#46618f',[1.3,1.1,.16],.07,[x,.75,front]);
    rand()<.5?t.rod('#c98f5a',.55,.9,.08,[x+w*.22,top+.75,z-.6]).ball(roof,[.62,.4,.62],[x+w*.22,top+1.2,z-.6]):t.slab('#dfe6ee',[1.1,.7,1],.12,[x+w*.2,top+.5,z-.7]);top+=.2;
  }else{
    t.slab(roof,[w+.25,.35,d+.25],.12,[x,top,z]).slab(GLASS,[w*.5,1,.14],.06,[x-w*.17,.95,front+.02]).slab('#8a5a3c',[.8,1.35,.16],.07,[x+w*.3,.85,front]);
    const n=6,s=(w+.1)/n;for(let i=0;i<n;i++)t.slab(i%2?WHITE:roof,[s,.18,1.1],.06,[x-w/2+s*(i+.5)-.05,1.85,front+.45],v=>{v.y-=(v.z+.55)*.35});
    const y=top+.2,q=x+w*.2,k=rand()*3|0;   // what the shop sells stands on its roof
    if(k===0)t.rod('#e8a860',.2,1.1,.05,[q,y+.55,z],[0,0,0],.5).ball('#ff9ac2',[.62,.6,.62],[q,y+1.4,z]).ball('#fff1d6',[.45,.42,.45],[q,y+2,z]).ball('#e53935',[.16,.16,.16],[q,y+2.45,z]);
    else if(k===1)t.ring('#e0a060',.62,.33,[q,y+.9,z]).ring('#ff8ab5',.62,.29,[q,y+.92,z+.1]);
    else t.ball('#e53935',[.72,.68,.72],[q,y+.62,z]).rod('#7a5230',.06,.45,.02,[q,y+1.4,z]).ball('#58b04c',[.3,.09,.16],[q+.3,y+1.45,z]);
    top+=.15}
  const f=front+.35;return{x,z,w,d,top,burn:[[x-w*.28,top+.1,z+d*.12],[x+w*.3,h*.5,f],[x-w*.3,h*.55,f],[x+w*.24,top+.1,z+d*.2]]};
}
function buildCity(){
  const rand=dice(7919),pickOne=a=>a[rand()*a.length|0],nx=BLOCKS,nz=BLOCKS,
    half=[(nx*LOT[0]+(nx+1)*ROAD)/2,(nz*LOT[1]+(nz+1)*ROAD)/2],blocks=[],homes=[],geos=[],g=new CityToy(.35),[W2,D2]=half;
  // the ground: road, dashes, zebra crossings, and trees all around
  g.slab('#8ed36b',[W2*2+90,.4,D2*2+90],.1,[0,-.32,0]).slab('#f3ead8',[W2*2+1.6,.3,D2*2+1.6],.1,[0,-.2,0]).slab('#6f7787',[W2*2,.3,D2*2],.1,[0,-.15,0]);
  const at=(i,k)=>-half[k]+ROAD+LOT[k]/2+i*(LOT[k]+ROAD),dash=(x,z,w,d)=>g.slab(WHITE,[w,.06,d],.02,[x,.01,z]);
  for(let j=0;j<=nz;j++)for(let i=0;i<nx;i++)for(let a=-1;a<2;a++)dash(at(i,0)+a*3.2,at(j,1)-(LOT[1]+ROAD)/2,1.5,.24);
  for(let i=0;i<=nx;i++)for(let j=0;j<nz;j++)for(const a of[-.5,.5])dash(at(i,0)-(LOT[0]+ROAD)/2,at(j,1)+a*3.2,.24,1.5);
  for(let i=1;i<nx;i++)for(let a=-2;a<3;a++)dash(at(i,0)-(LOT[0]+ROAD)/2+a*1.05,at(nz-1,1)+LOT[1]/2-1,.55,1.8);
  for(let k=0;k<(W2+D2)*1.1;k++){const s=rand()*4|0,a=rand()*2-1,o=2.5+rand()*7;g.tree(s<2?a*(W2+6):(s-2.5)*2*(W2+o),s<2?(s-.5)*2*(D2+o):a*(D2+6),1+rand()*.5,pickOne(['#4fb85a','#3fa35a','#74c455']))}
  geos.push(g.done());
  const parks=[2,nx*2+1,nx*nz-1];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=at(i,0),z=at(j,1),t=new CityToy(.35);blocks.push([x,z]);t.slab('#efe6d6',[LOT[0],.36,LOT[1]],.12,[x,0,z]).slab('#a5dd7d',[LOT[0]-1.6,.36,LOT[1]-1.6],.12,[x,.08,z]);
    if(parks.includes(j*nx+i)){
      t.ball('#6cc9f2',[2.6,.08,1.6],[x-.8,.27,z+.5]).tree(x+3.6,z-2.4,1.2).tree(x-3.8,z-2.6,1,'#f7a8c4').tree(x+3.7,z+2.2,1,'#f7a8c4').tree(x-.2,z-2.7,1.1);
      t.ball('#ffd23f',[.5,.34,.36],[x-1.2,.5,z+.5]).ball('#ffd23f',[.24,.24,.24],[x-.85,.88,z+.5]).ball('#ff8b3d',[.14,.06,.1],[x-.62,.86,z+.5]);
    }else if(rand()<.72){
      for(const s of[-1,1])homes.push(building(t,pickOne(['house','tower','shop']),x+s*2.35,z-.3,3.9,4.2,pickOne(WALLS),pickOne(ROOFS),rand));t.tree(x,z+3,.7).tree(x-4.3,z+3,.6,'#74c455');
    }else{homes.push(building(t,pickOne(['house','tower']),x,z-.3,6.4,4.4,pickOne(WALLS),pickOne(ROOFS),rand));t.tree(x-4,z+2.6,.9).tree(x+4,z+2.6,.9,'#74c455')}
    geos.push(t.done());
  }
  return{half,blocks,geos,homes,fires:[],wait:0,saved:store.get('rescue',{}).saved||0,x:0,z:0,yaw:Math.PI/2,side:0,way:[0,0],free:0,idle:3,steam:0};
}

/* ---------- drawing ---------- */
function setupTown(){
  if(town)return;
  const r=new THREE.WebGLRenderer({canvas:cityCv,antialias:true});r.toneMapping=THREE.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.setClearColor('#8ed36b');
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,1,140),pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;scene.environmentIntensity=.7;
  const sun=new THREE.DirectionalLight('#fff4e0',2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=3;sun.shadow.normalBias=.06;Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:80});scene.add(sun,sun.target);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45}),mesh=(t,m=mat)=>{const o=new THREE.Mesh(t.done(),m);o.castShadow=true;return o};
  const body=new Toy(.13);TOYS.find(d=>d.n==='Firetruck').make(body);const truck=new THREE.Group();truck.add(mesh(body));
  const gun=mesh(new Toy(.12).rod('#ffc93c',.24,1.1,.08,[.35,.1,0],[0,0,-Math.PI/2],.15).ball('#ffffff',[.32,.32,.32],[-.1,.1,0]));gun.position.set(-.95,2.35,0);truck.add(gun);
  const lamps=[['#39a0ff',.28],['#ff7a2d',-.28]].map(([c,z])=>{const l=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),new THREE.MeshBasicMaterial({color:c}));l.position.set(1.15,2.14,z);truck.add(l);return l});
  const drop=(t,c,s,x,y,z)=>t.ball(c,[s*.62,s,s*.5],[x,y,z],[0,0,0],v=>{if(v.y>0){const k=1-v.y/s*.75;v.x*=k;v.z*=k;v.y*=1.5}}),flame=new Toy(.14);
  drop(flame,'#ff5a1f',.62,-.42,.45,0);drop(flame,'#ff5a1f',.55,.44,.4,0);drop(flame,'#ff7a1f',.95,0,.75,.1);drop(flame,'#ffb52e',.6,0,.7,.42);drop(flame,'#fff27a',.34,0,.6,.66);
  const map=new THREE.Group();scene.add(truck,map);
  town={r,scene,sun,cam,truck,gun,lamps,map,mat,flame:flame.done(),fireMat:new THREE.MeshBasicMaterial({vertexColors:true}),bits:makeBits(scene,420)};
}
function sizeCity(){
  const w=cityStage.clientWidth,h=cityStage.clientHeight,{r,cam,bits}=town;r.setPixelRatio(Math.min(2,devicePixelRatio||1));r.setSize(w,h,false);bits.px.value=h*r.getPixelRatio()*1.59;
  cam.aspect=w/h;cam.updateProjectionMatrix();const k=Math.tan(cam.fov*Math.PI/360);town.far=Math.max(11/k,11/(k*cam.aspect));   // always a block to each side in view
}
const onScreen=(x,y,z)=>{const v=new THREE.Vector3(x,y,z).project(town.cam);return[(v.x+1)/2*cityStage.clientWidth,(1-v.y)/2*cityStage.clientHeight]};
function onGround(x,y){   // the spot of the city under the finger, at the height of the truck
  const o=town.cam.position,d=new THREE.Vector3(x/cityStage.clientWidth*2-1,1-y/cityStage.clientHeight*2,.5).unproject(town.cam).sub(o),k=(.8-o.y)/d.y;return[o.x+d.x*k,o.z+d.z*k];
}
function paintCity(now){
  const{r,scene,sun,cam,truck,gun,lamps,far}=town,c=city;
  truck.position.set(c.x,.02,c.z);truck.rotation.y=c.yaw;
  lamps.forEach((l,i)=>l.scale.setScalar((c.fires.length||c.horn>now)&&(now/(c.horn>now?130:260)|0)%2===i?1.35:.85));
  cam.position.set(c.x,Math.sin(TILT)*far,c.z+Math.cos(TILT)*far);cam.lookAt(c.x,0,c.z);cam.updateMatrixWorld();sun.position.set(c.x-13,30,c.z+16);sun.target.position.set(c.x,0,c.z);
  gun.rotation.set(0,0,0);if(c.jet){const[x,y,z]=c.jet.at;gun.rotation.set(0,Math.atan2(c.z-z,x-c.x)-c.yaw,.45)}
  for(const f of c.fires)for(const a of f.flames){a.mesh.visible=a.left>0;const s=(.35+.65*a.left)*a.grown,t=now/1000*7+a.beat;a.mesh.scale.set(s*(1+.08*Math.sin(t*1.3)),s*(1+.16*Math.sin(t)),s);a.mesh.rotation.z=.12*Math.sin(t*.7)}
  r.render(scene,cam);
  // over the picture: the way the finger steers, the nearest fire that is out of sight, and what to do
  const[x,y]=onScreen(c.x,.8,c.z),aim=$('#rescueAim'),on=steer&&!steer.aim&&steer.moved;aim.style.display=on?'':'none';
  if(on){const l=aim.firstChild;[['x1',x],['y1',y],['x2',steer.x],['y2',steer.y]].forEach(([k,v])=>l.setAttribute(k,v));aim.lastChild.setAttribute('cx',steer.x);aim.lastChild.setAttribute('cy',steer.y)}
  const f=nearest(),w=cityStage.clientWidth,h=cityStage.clientHeight,way=$('#rescueWay'),hand=$('#rescueHand');let far2=false;
  if(f){const[a,b]=onScreen(f.b.x,1.5,f.b.z),p=way.offsetWidth/2+10||50,dx=f.b.x-c.x,dz=(f.b.z-c.z)*Math.sin(TILT),k=Math.min((dx>0?w-p-x:x-p)/Math.abs(dx||.01),(dz>0?h-p-y:y-p)/Math.abs(dz||.01));
    far2=a<0||b<0||a>w||b>h;way.style.transform=`translate(${x+dx*k}px,${y+dz*k}px) rotate(${Math.atan2(dz,dx)+Math.PI/4}rad)`;way.firstChild.style.rotate=-Math.atan2(dz,dx)-Math.PI/4+'rad';
    const q=Math.min(w,h)*.26/Math.hypot(dx,dz);hand.style.left=x+'px';hand.style.top=y+'px';hand.style.setProperty('--x',dx*q+'px');hand.style.setProperty('--y',dz*q+'px')}
  way.hidden=!far2;hand.hidden=!f||c.idle<4||!!c.jet;
  for(const e of cityStage.querySelectorAll('.saved')){const[a,b]=onScreen(...e.at);e.style.transform=`translate(${a}px,${b}px)`}
}

/* ---------- playing ---------- */
const gap=(b,x,z)=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2));   // from the truck to a building
const nearest=()=>[...city.fires].sort((a,b)=>gap(a.b,city.x,city.z)-gap(b.b,city.x,city.z))[0];
// the nearest point of a block that the truck would touch at (x, z), as [push x, push z, distance]
function touching(x,z){
  for(const[bx,bz]of city.blocks){const dx=x-Math.max(bx-LOT[0]/2,Math.min(bx+LOT[0]/2,x)),dz=z-Math.max(bz-LOT[1]/2,Math.min(bz+LOT[1]/2,z)),d=Math.hypot(dx,dz);if(d<BODY&&d>0)return[dx/d,dz/d,d,bx,bz]}
}
function drive(dt){
  const c=city;if(!steer||steer.aim||!steer.moved)return;
  const[gx,gz]=onGround(steer.x,steer.y);let dx=gx-c.x,dz=gz-c.z;const far=Math.hypot(dx,dz);if(far<1.2)return;dx/=far;dz/=far;
  // straight at a block: go around it by the nearest corner, and keep to that way, so that nobody gets stuck
  if(c.side&&(c.free>.4||dx*c.way[0]+dz*c.way[1]<.6))c.side=0;   // off the block again, or the finger went elsewhere
  const hit=touching(c.x+dx*.3,c.z+dz*.3),into=hit?dx*hit[0]+dz*hit[1]:0;c.free+=dt;
  if(into<-.05){const[nx,nz,,bx,bz]=hit,tx=-nz,tz=nx,along=dx*tx+dz*tz;c.free=0;
    if(!c.side){c.side=Math.sign(Math.abs(along)>.35?along:(c.x-bx)*tx+(c.z-bz)*tz)||1;c.way=[dx,dz]}dx=tx*c.side;dz=tz*c.side}
  const want=Math.atan2(-dz,dx),turn=((want-c.yaw)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;c.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),dt*5.5);
  const v=SPEED*Math.min(1,far/6)*Math.max(0,Math.cos(turn))*(c.jet?.5:1)*dt;   // slower beside a fire, to have time to spray
  c.x+=Math.cos(c.yaw)*v;c.z-=Math.sin(c.yaw)*v;
  const t=touching(c.x,c.z);if(t){c.x+=t[0]*(BODY-t[2]);c.z+=t[1]*(BODY-t[2])}
  const[a,b]=c.half;c.x=Math.max(BODY-a,Math.min(a-BODY,c.x));c.z=Math.max(BODY-b,Math.min(b-BODY,c.z));
}
function flameAt(x,y,r){   // the burning flame within reach of the truck that is closest to the finger
  let best=null;for(const f of city.fires)if(gap(f.b,city.x,city.z)<REACH)for(const a of f.flames)if(a.left>0){const[u,v]=onScreen(a.at[0],a.at[1]+.6,a.at[2]),d=Math.hypot(u-x,v-y);if(d<r){r=d;best=a}}
  return best;
}
function splash(dt){
  const c=city,f=nearest(),near=f&&gap(f.b,c.x,c.z)<REACH,b=town.bits;
  const aimed=steer?.aim&&flameAt(steer.x,steer.y,1e9);
  if(aimed)c.jet=aimed;else if(!near)c.jet=null;else if(!c.jet||c.jet.left<=0||!f.flames.includes(c.jet))c.jet=f.flames.find(a=>a.left>0);
  if(c.jet){
    const[x,y,z]=c.jet.at,a=Math.atan2(c.z-z,x-c.x),from=[c.x-.95*Math.cos(c.yaw)+Math.cos(a),2.9,c.z+.95*Math.sin(c.yaw)-Math.sin(a)],T=.55,G=14;
    c.steam+=dt*110;for(;c.steam>1;c.steam--){const q=Math.random();throwBit(from,[(x-from[0])/T+rnd(-.5,.5),(y+.5-from[1])/T+G*T/2+rnd(-.5,.5),(z-from[2])/T+rnd(-.5,.5)],rnd(.16,.38),[.35+q*.6,.75+q*.25,1],T+.1,G,b)}
    c.jet.left-=dt*(aimed?.85:.38);if(c.jet.left<=0){c.jet.left=0;playNote(72);for(let i=0;i<14;i++)throwBit([x+rnd(-.5,.5),y+rnd(0,1),z],[rnd(-1,1),rnd(.5,2),rnd(0,1)],rnd(.4,.8),[1,1,1],rnd(.5,1.1),-1,b)}
  }
  for(const f of [...c.fires]){
    for(const a of f.flames)a.grown=Math.min(1,a.grown+dt);
    for(const a of f.flames)if(a.left>0&&Math.random()<dt*5)throwBit([a.at[0]+rnd(-.3,.3),a.at[1]+1.5,a.at[2]],[rnd(-.2,.5),rnd(1,1.8),0],rnd(.5,1),Array(3).fill(rnd(.55,.75)),rnd(.9,1.6),-.4,b);
    if(f.flames.every(a=>a.left<=0))saveHome(f)}
}
function light(){   // a fire starts somewhere else: not where one just was, nor right beside the truck
  const c=city,free=c.homes.filter(b=>b!==c.last&&!c.fires.some(f=>f.b===b)&&gap(b,c.x,c.z)>REACH+3),b=free[Math.random()*free.length|0],friends=[...FRIENDS];
  const f={b,friend:friends[c.homes.indexOf(b)%friends.length],flames:b.burn.slice(0,3).map((at,k)=>({at,left:1,grown:0,beat:k*1.7,mesh:new THREE.Mesh(town.flame,town.fireMat)}))};
  f.flames.forEach(a=>{a.mesh.position.set(...a.at);town.map.add(a.mesh)});c.fires.push(f);showFires();
}
function saveHome(f){   // the fire is out: whoever lives there says thank you
  const c=city;c.fires=c.fires.filter(o=>o!==f);f.flames.forEach(a=>town.map.remove(a.mesh));c.last=f.b;c.jet=null;c.saved++;c.wait=Math.max(c.wait,c.fires.length?3:1.5);
  const e=document.createElement('div');e.className='saved';e.innerHTML=`<b>${f.friend}❤️</b>`;e.at=[f.b.x,f.b.top+.6,f.b.z];cityStage.append(e);setTimeout(()=>e.remove(),3000);
  const party=c.saved%5===0;store.set('rescue',{saved:c.saved});showFires();   // every fifth one is a party
  (party?[60,64,67,72,76,79]:[67,72,76]).forEach((m,i)=>setTimeout(()=>{if(cur==='rescue')playNote(m)},i*120));
  if(party)for(let i=0;i<200;i++)throwBit([c.x+rnd(-9,9),rnd(5,12),c.z+rnd(-7,7)],[rnd(-1,1),rnd(-1,2),rnd(-1,1)],rnd(.25,.5),hex(COLORS[i%11]).map(v=>v/255),rnd(2,3.6),2,town.bits);
}
function showFires(){const l=$('#rescueFires'),n=city.fires.length;l.innerHTML=`<b>❤️<span>${city.saved}</span></b>`+'<i>🔥</i>'.repeat(n);l.setAttribute('aria-label',`${city.saved} homes saved, ${n} on fire`)}
function stepCity(dt){const c=city;if(c.fires.length<FIRES&&(c.wait-=dt)<=0){light();c.wait=rnd(4,8)}c.idle=steer?0:c.idle+dt;drive(dt);splash(dt);moveBits(town.bits,dt)}
let cityLast=0,cityRaf=0;
function cityLoop(now){
  cityRaf=0;if(cur!=='rescue'){hiss(false);steer=null;return}
  stepCity(Math.min(.05,(now-cityLast)/1000));cityLast=now;hiss(city.jet&&'gun');paintCity(now);cityRaf=requestAnimationFrame(cityLoop);
}
function openRescue(){
  try{setupTown()}catch(e){console.error(e);return toast("This screen can't show 3D toys")}
  wakeAudio();const{map,mat,flame,bits}=town;steer=null;
  map.children.forEach(k=>{if(k.geometry!==flame)k.geometry.dispose()});map.clear();cityStage.querySelectorAll('.saved').forEach(e=>e.remove());bits.life.fill(0);
  city=buildCity();city.geos.forEach(g=>{const k=new THREE.Mesh(g,mat);k.castShadow=k.receiveShadow=true;map.add(k)});
  showFires();show('rescue');sizeCity();cityLast=performance.now();if(!cityRaf)cityRaf=requestAnimationFrame(cityLoop);
}
function siren(){city.horn=performance.now()+1500;[76,71,76,71].forEach((m,i)=>setTimeout(()=>{if(cur==='rescue')playNote(m)},i*330))}
const cityFinger=e=>{const r=cityCv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cityCv.addEventListener('pointerdown',e=>{e.preventDefault();if(steer)return;try{cityCv.setPointerCapture(e.pointerId)}catch(x){}
  const[x,y]=cityFinger(e),[gx,gz]=onGround(x,y),truck=Math.hypot(gx-city.x,gz-city.z)<2.2;steer={id:e.pointerId,x,y,x0:x,y0:y,truck,moved:!truck,aim:!truck&&!!flameAt(x,y,Math.max(46,cityStage.clientHeight*.08))}});
cityCv.addEventListener('pointermove',e=>{if(steer?.id!==e.pointerId)return;[steer.x,steer.y]=cityFinger(e);if(Math.hypot(steer.x-steer.x0,steer.y-steer.y0)>14)steer.moved=true});
['pointerup','pointercancel'].forEach(n=>cityCv.addEventListener(n,e=>{if(steer?.id!==e.pointerId)return;if(n==='pointerup'&&steer.truck&&!steer.moved)siren();steer=null}));
addEventListener('resize',()=>{if(cur==='rescue')sizeCity()});
return{open:openRescue,get state(){return{city,town}},stepCity,nearest,gap,onScreen,touching,TILT,REACH,BODY,FIRES};   // all but open are for tests/check.py
})();
