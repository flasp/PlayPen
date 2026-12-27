/* The washing game. Every point of a toy's surface carries its own dirt (1 = muddy, 0 = clean) and the water lowers it.
   One finger does everything: on the toy it washes, beside the toy it turns the toy. */
const WET=.35,     // a point with less dirt than this looks clean
  ENOUGH=.93,      // with this much washed, the rest comes off by itself: no hunting for the last specks
  REACH=.4;        // size of the water jet on the toy
const washCv=$('#washCv'),washMud={value:1},washGlow={value:0},washTime={value:0};
let wash=null,    // {i, t: toy, yaw, tilt, spin: speed, to: [yaw, tilt] to turn to, won, end: when it was won}
  gl=null;        // {r: renderer, scene, cam, group, table, gun, jet, bits}
const washPtrs=new Map();   // finger -> {x, y, washes, hit}

const NOISE=`float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0,1);
return mix(mix(mix(hash(i),hash(i+o.yxx),f.x),mix(hash(i+o.xyx),hash(i+o.yyx),f.x),f.y),mix(mix(hash(i+o.xxy),hash(i+o.yxy),f.x),mix(hash(i+o.xyy),hash(i+o.yyy),f.x),f.y),f.z);}
`;
function setup3d(){
  if(gl)return;
  const r=new THREE.WebGLRenderer({canvas:washCv,antialias:true,alpha:true});r.toneMapping=THREE.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,60),group=new THREE.Group();scene.add(cam,group);
  const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;scene.environmentIntensity=.75;
  const sun=new THREE.DirectionalLight('#fff4e0',2.2);sun.position.set(-3.5,7,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;sun.shadow.normalBias=.04;
  Object.assign(sun.shadow.camera,{left:-3.4,right:3.4,top:3.6,bottom:-3.4,near:1,far:18});scene.add(sun);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uMud:washMud,uGlow:washGlow});
    s.vertexShader='attribute float dirt;varying float vDirt;varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDirt=dirt;vAt=position;');
    s.fragmentShader='uniform float uMud,uGlow;varying float vDirt;varying vec3 vAt;\n'+NOISE+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float n1=noise(vAt*7.)*.65+noise(vAt*17.)*.35,mud=smoothstep(0.,.1,vDirt*uMud-${WET}-(n1-.5)*.5);
        vec3 mudC=mix(vec3(.26,.125,.05),vec3(.115,.05,.02),smoothstep(.3,.7,noise(vAt*3.5+9.)*.6+n1*.4));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(mudC,vec3(1.,.62,.08),uGlow),mud);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,mud);');
  };
  const plain=c=>new THREE.MeshStandardMaterial({color:c,roughness:.4}),rod=(r1,r2,h,c)=>new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,h,40).rotateX(Math.PI/2),plain(c));
  // the turntable
  const table=new THREE.Mesh(new THREE.LatheGeometry([[0,-.3],[.94,-.3],[.98,-.28],[1,-.24],[1,-.06],[.98,-.02],[.94,0],[0,0]].map(p=>new THREE.Vector2(p[0],p[1])),72),Object.assign(plain('#d3dbe8'),{transparent:true}));table.receiveShadow=true;scene.add(table);
  // the water gun, held at the bottom of the screen, and its water
  const gun=new THREE.Group(),a=rod(.24,.24,1.2,'#ff5a7a'),b=rod(.2,.11,.5,'#ffc93c'),c=rod(.28,.28,.14,'#ffffff');a.position.z=-1.15;c.position.z=-.5;b.position.z=-.25;gun.add(a,b,c);cam.add(gun);
  const jet=new THREE.Mesh(new THREE.CylinderGeometry(1,.3,1,20,1,true).rotateX(Math.PI/2).translate(0,0,.5),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:washTime,len:{value:1}},
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:NOISE+'uniform float t,len;varying vec3 p;void main(){float s=noise(vec3(normalize(p.xy)*5.,p.z*len*2.5-t*26.));gl_FragColor=vec4(mix(vec3(.42,.8,1.),vec3(1.),s),(.2+.55*s)*(1.-smoothstep(.8,1.,p.z)));}'}));
  jet.visible=false;jet.renderOrder=2;scene.add(jet);
  // drops and confetti
  const N=260,g=new THREE.BufferGeometry(),at=(k,n)=>{const x=new THREE.BufferAttribute(new Float32Array(N*n),n);g.setAttribute(k,x);return x.array};
  const bits={N,next:0,pos:at('position',3),col:at('tint',3),size:at('size',1),vel:new Float32Array(N*3),life:new Float32Array(N),full:new Float32Array(N),fall:new Float32Array(N),px:{value:1}};
  bits.pts=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:bits.px},
    vertexShader:'attribute vec3 tint;attribute float size;uniform float px;varying vec3 c;void main(){c=tint;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=size*px/-q.z;if(size<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.28,.05,length(gl_PointCoord-vec2(.38,.34)))*.8),.9);}'}));
  bits.pts.frustumCulled=false;bits.pts.renderOrder=3;scene.add(bits.pts);
  gl={r,scene,cam,group,table,gun,jet,bits,mat};
}
function throwBit(p,v,size,color,life,fall){
  const b=gl.bits,i=b.next;b.next=(i+1)%b.N;b.pos.set(p,i*3);b.vel.set(v,i*3);b.col.set(color,i*3);b.size[i]=size;b.life[i]=b.full[i]=life;b.fall[i]=fall;
}
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- toys ---------- */
const fogHash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
function fog(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),e=t=>t*t*(3-2*t),u=e(x-i),v=e(y-j),w=e(z-k),m=(a,b,t)=>a+(b-a)*t,h=fogHash;
  return m(m(m(h(i,j,k),h(i+1,j,k),u),m(h(i,j+1,k),h(i+1,j+1,k),u),v),m(m(h(i,j,k+1),h(i+1,j,k+1),u),m(h(i,j+1,k+1),h(i+1,j+1,k+1),u),v),w)}
const SIDES=[.25,.8].flatMap(tilt=>[...Array(12)].map((_,i)=>[i*Math.PI/6,tilt]));   // the directions a toy is looked at from
const toCam=(yaw,tilt)=>[-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)];   // toward the camera, as the turned toy sees it
const toys={};
function getToy(i){
  if(toys[i])return toys[i];setup3d();
  const d=TOYS[i],g=new Toy();d.make(g);const geo=g.done(),b=geo.boundingBox;geo.translate(-(b.min.x+b.max.x)/2,-b.min.y,0);
  const pos=geo.attributes.position.array,nor=geo.attributes.normal.array,n=pos.length/3,area=new Float32Array(n),ix=geo.index.array;
  for(let k=0;k<ix.length;k+=3){const[p,q,r]=[ix[k]*3,ix[k+1]*3,ix[k+2]*3],ax=pos[q]-pos[p],ay=pos[q+1]-pos[p+1],az=pos[q+2]-pos[p+2],bx=pos[r]-pos[p],by=pos[r+1]-pos[p+1],bz=pos[r+2]-pos[p+2];
    const s=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/6;area[ix[k]]+=s;area[ix[k+1]]+=s;area[ix[k+2]]+=s}
  // points inside other shapes or under the toy can't be washed, so they don't count: only what is in front from some side does
  const seen=new Uint8Array(n),G=64,C=.12,front=new Float32Array(G*G),cell=new Int32Array(n),deep=new Float32Array(n);
  for(const[yaw,tilt]of SIDES){const[x,y,z]=toCam(yaw,tilt),rx=Math.cos(yaw),rz=Math.sin(yaw),ux=-y*rz,uy=Math.cos(tilt)*1,uz=y*rx;front.fill(-99);
    for(let k=0,j=0;k<n;k++,j+=3){const X=pos[j],Y=pos[j+1]-1.4,Z=pos[j+2];cell[k]=Math.floor((X*rx+Z*rz)/C+G/2)+G*Math.floor((-X*ux+Y*uy-Z*uz)/C+G/2);deep[k]=X*x+Y*y+Z*z;
      if(nor[j]*x+nor[j+1]*y+nor[j+2]*z>0&&deep[k]>front[cell[k]])front[cell[k]]=deep[k]}
    for(let k=0,j=0;k<n;k++,j+=3)if(nor[j]*x+nor[j+1]*y+nor[j+2]*z>.4&&deep[k]>front[cell[k]]-.2)seen[k]=1}
  for(let k=0;k<n;k++)if(!seen[k])area[k]=0;
  const dirt=new Float32Array(n);geo.setAttribute('dirt',new THREE.BufferAttribute(dirt,1));
  const mesh=new THREE.Mesh(geo,gl.mat);mesh.castShadow=mesh.receiveShadow=true;let R=0;for(let j=0;j<pos.length;j+=3)R=Math.max(R,Math.hypot(pos[j],pos[j+2]));
  return toys[i]={d,key:'wash:'+d.n,mesh,pos,nor,n,area,dirt,R,tall:b.max.y-b.min.y,seed:d.n.length*31};
}
function restore(t){   // read every time, never kept in memory only: what is saved is what counts
  muddy(t);const{n,dirt}=t,old=store.get(t.key,{}).left;   // unwashed points of last time, one bit each
  if(old){try{const s=atob(old);if(s.length===Math.ceil(n/8)){for(let k=0;k<n;k++)if(!(s.charCodeAt(k>>3)>>(k&7)&1))dirt[k]=0;count(t)}}catch(e){}}
}
function muddy(t){const{pos,dirt}=t;for(let k=0,j=0;k<t.n;k++,j+=3){const n=fog(pos[j]*1.7+t.seed,pos[j+1]*1.7,pos[j+2]*1.7)*.7+fog(pos[j]*4+t.seed,pos[j+1]*4,pos[j+2]*4)*.3;dirt[k]=Math.min(1,Math.max(0,.5+(n-.36)*5))}
  t.all=0;count(t);t.all=t.left}
function count(t){let s=0;for(let k=0;k<t.n;k++)if(t.dirt[k]>WET)s+=t.area[k];t.left=s;t.mesh.geometry.attributes.dirt.needsUpdate=true}
const washed=t=>Math.min(1,(1-t.left/t.all)/ENOUGH);
function keepWash(){
  if(!wash||wash.won)return;const{t}=wash,s=new Uint8Array(Math.ceil(t.n/8));for(let k=0;k<t.n;k++)if(t.dirt[k]>WET)s[k>>3]|=1<<(k&7);
  let b='';s.forEach(c=>b+=String.fromCharCode(c));store.set(t.key,{...store.get(t.key,{}),left:btoa(b)});
}

/* ---------- drawing ---------- */
function place(t,yaw,tilt,w,h,lift=0,pad=0){   // pad: room around the toy for the arrows, in pixels
  const{cam,group,table,gun}=gl;if(group.children[0]!==t.mesh){group.clear();group.add(t.mesh)}
  group.rotation.y=yaw;group.position.y=lift;const R=t.R+.25;table.scale.set(R,1,R);table.material.opacity=Math.max(0,Math.min(1,tilt*8+.4));table.visible=tilt>-.05;
  cam.aspect=w/h;const k=Math.tan(cam.fov*Math.PI/360),far=Math.max((t.tall*.5+R*.12)/(k*(1-2*pad/h)),R/(k*cam.aspect*(1-1.6*pad/w)))+R*.3,y=t.tall*.46;
  cam.position.set(0,y+Math.sin(tilt)*far,Math.cos(tilt)*far);cam.lookAt(0,y,0);cam.updateProjectionMatrix();
  const near=far*.5,s=near*k;gun.position.set(Math.min(s*cam.aspect*.6,s*1.1),-s*.72,-near);gun.scale.setScalar(s*.3);gl.scene.updateMatrixWorld();
}
function toyPicture(c,i,w,h,mud){   // draws a toy on another canvas, with the same renderer
  const t=getToy(i),{r,gun,jet,bits}=gl,keep=washMud.value,size=r.getSize(new THREE.Vector2()),dpr=r.getPixelRatio(),glow=washGlow.value,jv=jet.visible;
  washMud.value=mud;washGlow.value=0;gun.visible=jet.visible=bits.pts.visible=false;r.setPixelRatio(1);r.setSize(w,h,false);place(t,-.65,.32,w,h);r.render(gl.scene,gl.cam);
  const f=c.createLinearGradient(0,0,0,h);f.addColorStop(0,t.d.bg[0]);f.addColorStop(1,t.d.bg[1]);c.fillStyle=f;c.fillRect(0,0,w,h);c.drawImage(washCv,0,0,w,h);
  washMud.value=keep;washGlow.value=glow;gun.visible=bits.pts.visible=true;jet.visible=jv;r.setPixelRatio(dpr);r.setSize(size.x,size.y,false);if(cur==='wash')paintWash();
}
function toyThumb(d,w,h){const c=document.createElement('canvas'),i=TOYS.indexOf(d);c.width=w;c.height=h;setTimeout(()=>{if(cur!=='picker')return;try{restore(getToy(i));toyPicture(c.getContext('2d'),i,w,h,washWon(d)?0:1)}catch(e){console.error(e)}});return c}
const washWon=d=>!!store.get('wash:'+d.n,{}).won;
function sizeWash(){const s=$('#washStage');gl.r.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.r.setSize(s.clientWidth,s.clientHeight,false);gl.bits.px.value=s.clientHeight*gl.r.getPixelRatio()*2;paintWash()}
function paintWash(){const w=wash,s=$('#washStage'),a=w.won?Math.min(1,(performance.now()-w.end)/1500):1;
  place(w.t,w.yaw,w.tilt,s.clientWidth,s.clientHeight,w.won?Math.abs(Math.sin(a*Math.PI*3))*(1-a)*.6:0,w.won?s.clientHeight*.08:$('.turn.u').offsetHeight+8);aim();gl.gun.visible=!w.won;gl.r.render(gl.scene,gl.cam)}
function aim(){   // points the gun, and its water, at the last finger that hit the toy
  const{gun,jet,group,scene}=gl,p=[...washPtrs.values()].findLast(p=>p.hit),to=p?group.localToWorld(new THREE.Vector3(...p.hit)):new THREE.Vector3(0,wash.t.tall/2,0);
  gun.lookAt(to);jet.visible=!!p;if(p){gun.getWorldPosition(jet.position);const d=jet.position.distanceTo(to);jet.lookAt(to);jet.scale.set(REACH*.42,REACH*.42,d);jet.material.uniforms.len.value=d;jet.updateMatrixWorld()}
}
let washLast=0,washRaf=0;
function washLoop(now){
  washRaf=0;if(cur!=='wash'){hiss(false);washPtrs.clear();return}
  const w=wash,b=gl.bits,dt=Math.min(.05,(now-washLast)/1000);washLast=now;washTime.value=now/1000%100;let busy=washPtrs.size>0;
  for(const p of washPtrs.values())if(p.washes){spray(p,p.x,p.y,dt*5);if(p.hit)drops(p.hit)}
  if(w.to){const d=w.to[0]-w.yaw,e=w.to[1]-w.tilt,k=1-Math.exp(-dt*7);w.yaw+=d*k;w.tilt+=e*k;if(Math.abs(d)+Math.abs(e)<.005)w.to=null;busy=true}
  else if(Math.abs(w.spin)>.05){w.yaw+=w.spin*dt;w.spin*=Math.exp(-dt*3);busy=true}
  if(washGlow.on>now){washGlow.value=.5-.5*Math.cos((washGlow.on-now)/1600*Math.PI*4);busy=true}else washGlow.value=0;
  if(w.won){washMud.value=Math.max(0,1-(now-w.end)/700);if(now-w.end<2500)busy=true}
  for(let i=0;i<b.N;i++){if(b.life[i]<=0){b.size[i]=0;continue}busy=true;b.life[i]-=dt;b.vel[i*3+1]-=b.fall[i]*dt;for(let a=0;a<3;a++)b.pos[i*3+a]+=b.vel[i*3+a]*dt;if(b.life[i]<.2)b.size[i]=b.size[i]<.03?0:b.size[i]*.85}
  for(const k of['position','tint','size'])b.pts.geometry.attributes[k].needsUpdate=true;
  hiss([...washPtrs.values()].some(p=>p.hit));paintWash();if(busy)wakeWash();
}
function wakeWash(){if(!washRaf){if(performance.now()-washLast>100)washLast=performance.now();washRaf=requestAnimationFrame(washLoop)}}   // rests when nothing moves, to save the battery

/* ---------- washing ---------- */
function pick(x,y,near){   // the point of the toy under the finger, or the closest one within `near`
  const s=$('#washStage'),m=new THREE.Matrix4().copy(gl.group.matrixWorld).invert(),o=new THREE.Vector3().setFromMatrixPosition(gl.cam.matrixWorld).applyMatrix4(m),
    d=new THREE.Vector3(x/s.clientWidth*2-1,1-y/s.clientHeight*2,.5).unproject(gl.cam).applyMatrix4(m).sub(o).normalize(),{pos,nor,n}=wash.t;
  for(const r of[.05,near]){let best=-1,min=1e9;
    for(let k=0,j=0;k<n;k++,j+=3){if(nor[j]*d.x+nor[j+1]*d.y+nor[j+2]*d.z>0)continue;const X=pos[j]-o.x,Y=pos[j+1]-o.y,Z=pos[j+2]-o.z,t=X*d.x+Y*d.y+Z*d.z;if(t<min&&X*X+Y*Y+Z*Z-t*t<r*r){min=t;best=j}}
    if(best>=0)return[pos[best],pos[best+1],pos[best+2]]}
  return null;
}
function spray(p,x,y,power){
  if(wash.won){p.hit=null;return}
  const h=p.hit=pick(x,y,.16);if(!h)return;const{pos,dirt,n}=wash.t,R=REACH*REACH;
  for(let k=0,j=0;k<n;k++,j+=3){const a=pos[j]-h[0],b=pos[j+1]-h[1],c=pos[j+2]-h[2],q=a*a+b*b+c*c;if(q<R)dirt[k]=Math.max(0,dirt[k]-power*(1.25-q/R))}
  count(wash.t);showWash();if(washed(wash.t)>=1)winWash();
}
function showWash(){$('#washEnd').hidden=!wash.won;$('#wash').classList.toggle('won',wash.won);const v=wash.won?100:Math.round(washed(wash.t)*100);$('#washBar').style.setProperty('--v',v+'%');$('#washBar').parentNode.setAttribute('aria-valuenow',v)}
function drops(h){const w=gl.group.localToWorld(new THREE.Vector3(...h)),out=gl.cam.position.clone().sub(w).normalize();
  for(let i=0;i<3;i++){const a=Math.random();throwBit([w.x,w.y,w.z],[out.x*1.2+rnd(-1.6,1.6),out.y+rnd(.2,2),out.z*1.2+rnd(-1.6,1.6)],rnd(.05,.15),[.45+a*.55,.82+a*.18,1],rnd(.3,.7),6)}}
const fingerAt=e=>{const r=washCv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
washCv.addEventListener('pointerdown',e=>{e.preventDefault();try{washCv.setPointerCapture(e.pointerId)}catch(x){}
  const[x,y]=fingerAt(e),p={x,y,washes:!wash.won&&!!pick(x,y,.2),hit:null};washPtrs.set(e.pointerId,p);wash.to=null;wash.spin=0;if(p.washes){spray(p,x,y,.7);if(p.hit)drops(p.hit)}wakeWash()});
washCv.addEventListener('pointermove',e=>{const p=washPtrs.get(e.pointerId);if(!p)return;const[x,y]=fingerAt(e),s=$('#washStage'),dx=x-p.x,dy=y-p.y;
  if(p.washes){const n=Math.min(12,Math.ceil(Math.hypot(dx,dy)/(Math.min(s.clientWidth,s.clientHeight)*.05)));for(let i=1;i<=n&&!wash.won;i++)spray(p,p.x+dx*i/n,p.y+dy*i/n,.6)}
  else{const a=dx/Math.min(s.clientWidth,900)*6;wash.yaw+=a;wash.spin=Math.max(-7,Math.min(7,a*30));wash.tilt=tiltTo(wash.tilt+dy/s.clientHeight*1.8)}
  p.x=x;p.y=y;p.t=e.timeStamp;wakeWash()});
['pointerup','pointercancel'].forEach(n=>washCv.addEventListener(n,e=>{const p=washPtrs.get(e.pointerId);if(!p)return;washPtrs.delete(e.pointerId);if(p.washes)keepWash();else if(e.timeStamp-p.t>80)wash.spin=0;wakeWash()}));

function winWash(){
  const w=wash,t=w.t,first=!washWon(t.d);w.won=true;w.end=performance.now();w.spin=0;w.to=[-.65+Math.PI*2*Math.ceil((w.yaw+3)/Math.PI/2),.32];
  washPtrs.forEach(p=>{p.hit=null;p.washes=false});store.set(t.key,{won:true});showWash();
  for(let i=0;i<150;i++)throwBit([rnd(-t.R,t.R)*1.2,t.tall+rnd(.2,1.6),rnd(-1,1.6)],[rnd(-.6,.6),rnd(-.4,1.6),rnd(-.3,.6)],rnd(.09,.2),hex(COLORS[i%11]).map(v=>v/255),rnd(1.4,2.4),1.8);
  [60,64,67,72].forEach((m,i)=>setTimeout(()=>{if(cur==='wash')playNote(m)},i*130));
  if(first)saveArt(c=>toyPicture(c,w.i,W,H,0));wakeWash();
}
function openWash(i){
  let t;try{t=getToy(i)}catch(e){console.error(e);return toast("This screen can't show 3D toys")}
  wakeAudio();washPtrs.clear();restore(t);   // a finished toy got dirty again
  wash={i,t,yaw:-.65,tilt:.32,spin:0,to:null,won:false,end:0};washMud.value=1;washGlow.on=0;gl.bits.life.fill(0);  $('#washStage').style.background=`linear-gradient(${t.d.bg})`;show('wash');showWash();sizeWash();wakeWash();
}
const tiltTo=t=>Math.min(1.2,Math.max(-.5,t));   // from a peek underneath to nearly from above
document.querySelectorAll('#washStage [data-turn]').forEach(b=>b.onclick=()=>{   // the toy turns the way the arrow points
  const[x,y]=b.dataset.turn.split(','),[yaw,tilt]=wash.to||[wash.yaw,wash.tilt];wash.spin=0;wash.to=[yaw+x*Math.PI/4,tiltTo(tilt+y*.42)];wakeWash()});
$('#washHint').onclick=()=>{   // turns the muddiest side to the front and lights the mud up
  if(wash.won)return;const{nor,dirt,area,n}=wash.t;let best=0,side;
  for(const v of SIDES){const[x,y,z]=toCam(...v);let s=0;for(let k=0,j=0;k<n;k++,j+=3)if(dirt[k]>WET)s+=area[k]*Math.max(0,nor[j]*x+nor[j+1]*y+nor[j+2]*z);if(s>best){best=s;side=v}}
  if(!side)return;const turn=Math.PI*2,d=((side[0]-wash.yaw)%turn+turn*1.5)%turn-turn/2;wash.spin=0;wash.to=[wash.yaw+d,side[1]];washGlow.on=performance.now()+1600;wakeWash()};
$('#washAgain').onclick=()=>openWash(wash.i);
$('#washNext').onclick=()=>openWash((wash.i+1)%TOYS.length);
addEventListener('resize',()=>{if(cur==='wash')sizeWash()});

let water=null;
function hiss(on){   // the sound of the water: soft noise
  if(!ac||!on&&!water)return;
  if(!water){const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const s=ac.createBufferSource(),f=ac.createBiquadFilter();water=ac.createGain();water.gain.value=0;s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=2200;f.Q.value=.6;s.connect(f);f.connect(water);water.connect(ac.destination);s.start()}
  water.gain.setTargetAtTime(on?.09:0,ac.currentTime,.05);
}
