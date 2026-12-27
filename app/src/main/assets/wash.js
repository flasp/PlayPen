/* The washing game. Every point of a toy's surface carries its own dirt (1 = muddy, 0 = clean) and the water lowers it.
   One finger does everything: on the toy it washes, beside the toy it turns the toy. */
const WET=.35,     // a point with less dirt than this looks clean
  ENOUGH=.93;      // with this much washed, the rest comes off by itself: no hunting for the last specks
/* A toy is washed in steps. Each one takes the whole toy from one look to the next:
   0 mud, 1 grime, 2 foam, 3 dull, 4 shiny. reach: size of the tool on the toy, power: how fast it works */
const STEPS=[{icon:'💦',tool:'gun',look:0,reach:.32,power:.5},{icon:'🧽',tool:'sponge',look:1,reach:.32,power:.5},{icon:'🚿',tool:'gun',look:2,reach:.42,power:.8},{icon:'✨',tool:'cloth',look:3,reach:.32,power:.55}],
  SHORT=[{icon:'💦',tool:'gun',look:0,reach:.4,power:1}];   // for the little ones: water only
const washSteps=()=>getKids().find(k=>k.id===kid)?.easy?SHORT:STEPS,nextLook=(s,i)=>s[i+1]?.look??4;
const washCv=$('#washCv'),washFrom={value:0},washTo={value:4},washMud={value:1},washGlow={value:0},washTime={value:0};
let wash=null,    // {i, t: toy, steps, done: when this step was finished, yaw, tilt, spin: speed, to: [yaw, tilt] to turn to, won, end: when it was won}
  gl=null;        // {r: renderer, scene, sun, cam, group, table, gun, sponge, cloth, jet, bits, mat}
const washPtrs=new Map();   // finger -> {x, y, washes, hit}

const NOISE=`float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0,1);
return mix(mix(mix(hash(i),hash(i+o.yxx),f.x),mix(hash(i+o.xyx),hash(i+o.yyx),f.x),f.y),mix(mix(hash(i+o.xxy),hash(i+o.yxy),f.x),mix(hash(i+o.xyy),hash(i+o.yyy),f.x),f.y),f.z);}
`;
function makeBits(scene,N){
  const g=new THREE.BufferGeometry(),at=(k,n)=>{const x=new THREE.BufferAttribute(new Float32Array(N*n),n);g.setAttribute(k,x);return x.array};
  const bits={N,next:0,pos:at('position',3),col:at('tint',3),size:at('size',1),vel:new Float32Array(N*3),life:new Float32Array(N),full:new Float32Array(N),fall:new Float32Array(N),px:{value:1}};
  bits.pts=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:bits.px},
    vertexShader:'attribute vec3 tint;attribute float size;uniform float px;varying vec3 c;void main(){c=tint;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=size*px/-q.z;if(size<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.28,.05,length(gl_PointCoord-vec2(.38,.34)))*.8),.9);}'}));
  bits.pts.frustumCulled=false;bits.pts.renderOrder=3;scene.add(bits.pts);
  return bits;
}
function setup3d(){
  if(gl)return;
  const r=new THREE.WebGLRenderer({canvas:washCv,antialias:true,alpha:true});r.toneMapping=THREE.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,60),group=new THREE.Group();scene.add(cam,group);
  const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;scene.environmentIntensity=.75;
  const sun=new THREE.DirectionalLight('#fff4e0',2.2);sun.position.set(-3.5,7,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;sun.shadow.normalBias=.04;
  Object.assign(sun.shadow.camera,{left:-3.4,right:3.4,top:3.6,bottom:-3.4,near:1,far:18});scene.add(sun);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uMud:washMud,uGlow:washGlow,uFrom:washFrom,uTo:washTo});
    s.vertexShader='uniform float uMud,uFrom,uTo;attribute float dirt;varying float vDirt;varying vec3 vAt;\n'+NOISE+
      'float thick(float k){return k<.5?.03:abs(k-2.)<.5?.02+.07*noise(position*9.):0.;}\n'+   // mud and foam lie on top of the toy
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDirt=dirt;vAt=position;transformed+=normal*mix(thick(uTo),thick(uFrom),smoothstep(.15,.6,dirt*uMud));');
    s.fragmentShader='uniform float uMud,uGlow,uFrom,uTo;varying float vDirt;varying vec3 vAt;\n'+NOISE+`
      vec4 look(float k,vec3 c,float n1,float n2,float n3){   // color and roughness
        if(k<.5)return vec4(mix(vec3(.26,.125,.05),vec3(.115,.05,.02),smoothstep(.3,.7,n2*.6+n1*.4)),.95);
        if(k<1.5)return vec4(mix(c*.45,vec3(.13,.14,.06),.35+.5*smoothstep(.35,.65,n2*.5+n1*.5)),.9);
        if(k<2.5)return vec4(mix(vec3(.66,.85,.98),vec3(1.),smoothstep(.05,.5,n3)),.4);
        if(k<3.5)return vec4(mix(c*.6,vec3(.42,.46,.5),.3+.25*smoothstep(.5,.6,n1)),.95);
        return vec4(c,.24);}
      `+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float n1=noise(vAt*7.)*.65+noise(vAt*17.)*.35,mud=smoothstep(0.,.1,vDirt*uMud-${WET}-(n1-.5)*.5);
        float n2=noise(vAt*3.5+9.),n3=noise(vAt*15.);vec4 now=look(uFrom,diffuseColor.rgb,n1,n2,n3),then=look(uTo,diffuseColor.rgb,n1,n2,n3);
        now.rgb=mix(now.rgb,vec3(1.,.62,.08),uGlow);now=mix(then,now,mud);diffuseColor.rgb=now.rgb;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=now.a;');
  };
  const plain=c=>new THREE.MeshStandardMaterial({color:c,roughness:.4}),rod=(r1,r2,h,c)=>new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,h,40).rotateX(Math.PI/2),plain(c));
  // the turntable
  const table=new THREE.Mesh(new THREE.LatheGeometry([[0,-.3],[.94,-.3],[.98,-.28],[1,-.24],[1,-.06],[.98,-.02],[.94,0],[0,0]].map(p=>new THREE.Vector2(p[0],p[1])),72),Object.assign(plain('#d3dbe8'),{transparent:true}));table.receiveShadow=true;scene.add(table);
  // the water gun, held at the bottom of the screen, and its water
  const gun=new THREE.Group(),a=rod(.24,.24,1.2,'#ff5a7a'),b=rod(.2,.11,.5,'#ffc93c'),c=rod(.28,.28,.14,'#ffffff');a.position.z=-1.15;c.position.z=-.5;b.position.z=-.25;gun.add(a,b,c);cam.add(gun);
  // the sponge and the cloth lie on the toy, under the finger
  const held=make=>{const t=new Toy(.06);make(t);const m=new THREE.Mesh(t.done(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));m.visible=false;scene.add(m);return m},
    sponge=held(t=>{t.box('#ffd23f',[.8,.52,.26],.09,[0,0,0]).box('#4fc27f',[.8,.52,.1],.05,[0,0,-.16]);for(const[x,y]of[[-.25,.1],[-.08,-.12],[.12,.12],[.27,-.08],[-.28,-.14]])t.ball('#e0a91e',[.05,.05,.03],[x,y,.125])}),
    cloth=held(t=>t.box('#ff8ab5',[.85,.68,.09],.04,[0,0,0],[0,0,0],v=>{v.z+=.05*Math.sin(v.x*9+v.y*5)}).box('#ffffff',[.8,.1,.1],.04,[0,-.2,.01],[0,0,0],v=>{v.z+=.05*Math.sin(v.x*9-1)}));
  const jet=new THREE.Mesh(new THREE.CylinderGeometry(1,.3,1,20,1,true).rotateX(Math.PI/2).translate(0,0,.5),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:washTime,len:{value:1}},
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:NOISE+'uniform float t,len;varying vec3 p;void main(){float s=noise(vec3(normalize(p.xy)*5.,p.z*len*2.5-t*26.));gl_FragColor=vec4(mix(vec3(.42,.8,1.),vec3(1.),s),(.2+.55*s)*(1.-smoothstep(.8,1.,p.z)));}'}));
  jet.visible=false;jet.renderOrder=2;scene.add(jet);
  // drops and confetti
  const bits=makeBits(scene,260);
  gl={r,scene,sun,cam,group,table,gun,sponge,cloth,jet,bits,mat};
}
function throwBit(p,v,size,color,life,fall,b=gl.bits){
  const i=b.next;b.next=(i+1)%b.N;b.pos.set(p,i*3);b.vel.set(v,i*3);b.col.set(color,i*3);b.size[i]=size;b.life[i]=b.full[i]=life;b.fall[i]=fall;
}
function moveBits(b,dt){   // true while something still flies
  let busy=false;
  for(let i=0;i<b.N;i++){if(b.life[i]<=0){b.size[i]=0;continue}busy=true;b.life[i]-=dt;b.vel[i*3+1]-=b.fall[i]*dt;for(let a=0;a<3;a++)b.pos[i*3+a]+=b.vel[i*3+a]*dt;if(b.life[i]<.2)b.size[i]=b.size[i]<.03?0:b.size[i]*.85}
  for(const k of['position','tint','size'])b.pts.geometry.attributes[k].needsUpdate=true;
  return busy;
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
  const d=TOYS[i],h=d.h||.06,g=new Toy(h);d.make(g);const geo=g.done(),b=geo.boundingBox;geo.translate(-(b.min.x+b.max.x)/2,-b.min.y,0);
  const pos=geo.attributes.position.array,nor=geo.attributes.normal.array,n=pos.length/3,area=new Float32Array(n),ix=geo.index.array;
  for(let k=0;k<ix.length;k+=3){const[p,q,r]=[ix[k]*3,ix[k+1]*3,ix[k+2]*3],ax=pos[q]-pos[p],ay=pos[q+1]-pos[p+1],az=pos[q+2]-pos[p+2],bx=pos[r]-pos[p],by=pos[r+1]-pos[p+1],bz=pos[r+2]-pos[p+2];
    const s=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/6;area[ix[k]]+=s;area[ix[k+1]]+=s;area[ix[k+2]]+=s}
  // points inside other shapes or under the toy can't be washed, so they don't count: only what is in front from some side does
  const seen=new Uint8Array(n),G=64,mid=(b.max.y-b.min.y)/2,C=Math.max(.12,h*2,Math.hypot(mid,(b.max.x-b.min.x)/2,b.max.z)*2.1/64),front=new Float32Array(G*G),cell=new Int32Array(n),deep=new Float32Array(n);
  for(const[yaw,tilt]of SIDES){const[x,y,z]=toCam(yaw,tilt),rx=Math.cos(yaw),rz=Math.sin(yaw),ux=-y*rz,uy=Math.cos(tilt)*1,uz=y*rx;front.fill(-99);
    for(let k=0,j=0;k<n;k++,j+=3){const X=pos[j],Y=pos[j+1]-mid,Z=pos[j+2];cell[k]=Math.floor((X*rx+Z*rz)/C+G/2)+G*Math.floor((-X*ux+Y*uy-Z*uz)/C+G/2);deep[k]=X*x+Y*y+Z*z;
      if(nor[j]*x+nor[j+1]*y+nor[j+2]*z>0&&deep[k]>front[cell[k]])front[cell[k]]=deep[k]}
    for(let k=0,j=0;k<n;k++,j+=3)if(nor[j]*x+nor[j+1]*y+nor[j+2]*z>.4&&deep[k]>front[cell[k]]-.2)seen[k]=1}
  for(let k=0;k<n;k++)if(!seen[k])area[k]=0;
  const dirt=new Float32Array(n);geo.setAttribute('dirt',new THREE.BufferAttribute(dirt,1));
  const mesh=new THREE.Mesh(geo,gl.mat);mesh.castShadow=mesh.receiveShadow=true;let R=0;for(let j=0;j<pos.length;j+=3)R=Math.max(R,Math.hypot(pos[j],pos[j+2]));
  const tall=b.max.y-b.min.y;
  return toys[i]={d,h,step:0,wide:Math.max(1,Math.sqrt(Math.hypot(tall,2*R)/4.5)),   // wide: larger tools for larger toys
    key:'wash:'+d.n,mesh,pos,nor,n,area,dirt,R,tall,seed:d.n.length*31};
}
function restore(t){   // read every time, never kept in memory only: what is saved is what counts
  const o=store.get(t.key,{}),go=o.step?!!washSteps()[o.step]:true,old=go&&o.left;soil(t,go&&o.step||0);const{n,dirt}=t;   // left: unwashed points of last time, one bit each
  if(old){try{const s=atob(old);if(s.length===Math.ceil(n/8)){for(let k=0;k<n;k++)if(!(s.charCodeAt(k>>3)>>(k&7)&1))dirt[k]=0;count(t)}}catch(e){}}
}
function soil(t,step){const{pos,dirt}=t;t.step=step;if(step)dirt.fill(1);else for(let k=0,j=0;k<t.n;k++,j+=3){const n=fog(pos[j]*1.7+t.seed,pos[j+1]*1.7,pos[j+2]*1.7)*.7+fog(pos[j]*4+t.seed,pos[j+1]*4,pos[j+2]*4)*.3;dirt[k]=Math.min(1,Math.max(0,.5+(n-.36)*5))}
  t.all=0;count(t);t.all=t.left}
function count(t){let s=0;for(let k=0;k<t.n;k++)if(t.dirt[k]>WET)s+=t.area[k];t.left=s;t.mesh.geometry.attributes.dirt.needsUpdate=true}
const washed=t=>Math.min(1,(1-t.left/t.all)/ENOUGH);
function keepWash(){
  if(!wash||wash.won||wash.done)return;const{t}=wash,s=new Uint8Array(Math.ceil(t.n/8));for(let k=0;k<t.n;k++)if(t.dirt[k]>WET)s[k>>3]|=1<<(k&7);
  let b='';s.forEach(c=>b+=String.fromCharCode(c));store.set(t.key,{won:washWon(t.d),step:t.step,left:btoa(b)});
}

/* ---------- drawing ---------- */
function place(t,yaw,tilt,w,h,lift=0,pad=0){   // pad: room around the toy for the arrows, in pixels
  const{cam,group,table,gun}=gl;if(group.children[0]!==t.mesh){group.clear();group.add(t.mesh);   // the light follows the size of the toy
    const{sun}=gl,k=Math.max(1,(t.R+1.3)/3.4,t.tall/3.5),c=sun.shadow.camera;sun.position.set(-3.5*k,7*k,5*k);Object.assign(c,{left:-3.4*k,right:3.4*k,top:3.6*k,bottom:-3.4*k,far:18*k});c.updateProjectionMatrix()}
  group.rotation.y=yaw;group.position.y=lift;const R=t.R+.25;table.scale.set(R,1,R);table.material.opacity=Math.max(0,Math.min(1,tilt*8+.4));table.visible=tilt>-.05;
  cam.aspect=w/h;const k=Math.tan(cam.fov*Math.PI/360),far=Math.max((t.tall*.5+R*.12)/(k*(1-2*pad/h)),R/(k*cam.aspect*(1-1.6*pad/w)))+R*.3,y=t.tall*.46;
  cam.position.set(0,y+Math.sin(tilt)*far,Math.cos(tilt)*far);cam.lookAt(0,y,0);cam.updateProjectionMatrix();
  const near=far*.5,s=near*k;gun.position.set(Math.min(s*cam.aspect*.6,s*1.1),-s*.72,-near);gun.scale.setScalar(s*.3);gl.scene.updateMatrixWorld();
}
function toyPicture(c,i,w,h,mud){   // draws a toy on another canvas, with the same renderer
  const t=getToy(i),{r,gun,jet,bits,sponge,cloth}=gl,keep=[washMud,washFrom,washTo].map(u=>u.value),size=r.getSize(new THREE.Vector2()),dpr=r.getPixelRatio(),glow=washGlow.value,jv=jet.visible;
  showLook(t,mud);washGlow.value=0;sponge.visible=cloth.visible=gun.visible=jet.visible=bits.pts.visible=false;r.setPixelRatio(1);r.setSize(w,h,false);place(t,-.65,.32,w,h);r.render(gl.scene,gl.cam);
  const f=c.createLinearGradient(0,0,0,h);f.addColorStop(0,t.d.bg[0]);f.addColorStop(1,t.d.bg[1]);c.fillStyle=f;c.fillRect(0,0,w,h);c.drawImage(washCv,0,0,w,h);
  [washMud.value,washFrom.value,washTo.value]=keep;washGlow.value=glow;gun.visible=bits.pts.visible=true;jet.visible=jv;r.setPixelRatio(dpr);r.setSize(size.x,size.y,false);if(cur==='wash')paintWash();
}
const showLook=(t,mud)=>{const s=washSteps();washMud.value=mud;washFrom.value=s[t.step].look;washTo.value=mud?nextLook(s,t.step):4};
function toyThumb(d,w,h){const c=document.createElement('canvas'),i=TOYS.indexOf(d);c.width=w;c.height=h;setTimeout(()=>{if(cur!=='picker')return;try{restore(getToy(i));toyPicture(c.getContext('2d'),i,w,h,washWon(d)?0:1)}catch(e){console.error(e)}});return c}
const washWon=d=>!!store.get('wash:'+d.n,{}).won;
function sizeWash(){const s=$('#washStage');gl.r.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.r.setSize(s.clientWidth,s.clientHeight,false);gl.bits.px.value=s.clientHeight*gl.r.getPixelRatio()*2;paintWash()}
function paintWash(){const w=wash,s=$('#washStage'),a=w.won?Math.min(1,(performance.now()-w.end)/1500):1;
  place(w.t,w.yaw,w.tilt,s.clientWidth,s.clientHeight,w.won?Math.abs(Math.sin(a*Math.PI*3))*(1-a)*.6:0,w.won?s.clientHeight*.08:$('.turn.u').offsetHeight+8);aim();gl.r.render(gl.scene,gl.cam)}
function aim(){   // points the gun, and its water, at the last finger that hit the toy
  const{gun,jet,group,scene}=gl,p=[...washPtrs.values()].findLast(p=>p.hit),to=p?group.localToWorld(new THREE.Vector3(...p.hit)):new THREE.Vector3(0,wash.t.tall/2,0);
  const s=wash.steps[wash.t.step],show=!wash.won;for(const k of['gun','sponge','cloth'])gl[k].visible=show&&s.tool===k;
  const soft=gl[s.tool];if(soft!==gun){const{cam}=gl,q=washTime.value*14;soft.quaternion.copy(cam.quaternion);soft.rotateX(-.45);
    if(p){soft.position.copy(cam.position).sub(to).setLength(.3*wash.t.wide).add(to);soft.rotateZ(Math.sin(q)*.18);soft.scale.setScalar(wash.t.wide)}else{cam.localToWorld(soft.position.copy(gun.position));soft.scale.setScalar(gun.scale.x*1.5)}jet.visible=false;return}
  const r=s.reach*wash.t.wide*.42;gun.lookAt(to);jet.visible=!!p;if(p){gun.getWorldPosition(jet.position);const d=jet.position.distanceTo(to);jet.lookAt(to);jet.scale.set(r,r,d);jet.material.uniforms.len.value=d;jet.updateMatrixWorld()}
}
let washLast=0,washRaf=0;
function washLoop(now){
  washRaf=0;if(cur!=='wash'){hiss(false);washPtrs.clear();return}
  const w=wash,b=gl.bits,dt=Math.min(.05,(now-washLast)/1000);washLast=now;washTime.value=now/1000%100;let busy=washPtrs.size>0;
  for(const p of washPtrs.values())if(p.washes){spray(p,p.x,p.y,dt*5);tally();if(p.hit)drops(p.hit)}
  if(w.to){const d=w.to[0]-w.yaw,e=w.to[1]-w.tilt,k=1-Math.exp(-dt*7);w.yaw+=d*k;w.tilt+=e*k;if(Math.abs(d)+Math.abs(e)<.005)w.to=null;busy=true}
  else if(Math.abs(w.spin)>.05){w.yaw+=w.spin*dt;w.spin*=Math.exp(-dt*3);busy=true}
  if(washGlow.on>now){washGlow.value=.5-.5*Math.cos((washGlow.on-now)/1600*Math.PI*4);busy=true}else washGlow.value=0;
  if(w.done){washMud.value=Math.max(0,1-(now-w.done)/600);busy=true;if(now-w.done>750)nextStep()}
  if(w.won){washMud.value=Math.max(0,1-(now-w.end)/700);if(now-w.end<2500)busy=true}
  if(moveBits(b,dt))busy=true;
  hiss([...washPtrs.values()].some(p=>p.hit)&&w.steps[w.t.step].tool);paintWash();if(busy)wakeWash();
}
function wakeWash(){if(!washRaf){if(performance.now()-washLast>100)washLast=performance.now();washRaf=requestAnimationFrame(washLoop)}}   // rests when nothing moves, to save the battery

/* ---------- washing ---------- */
function pick(x,y,near){   // the point of the toy under the finger, or the closest one within `near`
  const s=$('#washStage'),m=new THREE.Matrix4().copy(gl.group.matrixWorld).invert(),o=new THREE.Vector3().setFromMatrixPosition(gl.cam.matrixWorld).applyMatrix4(m),
    d=new THREE.Vector3(x/s.clientWidth*2-1,1-y/s.clientHeight*2,.5).unproject(gl.cam).applyMatrix4(m).sub(o).normalize(),{pos,nor,n,h}=wash.t;
  for(const r of[h*.85,near]){let best=-1,min=1e9;
    for(let k=0,j=0;k<n;k++,j+=3){if(nor[j]*d.x+nor[j+1]*d.y+nor[j+2]*d.z>0)continue;const X=pos[j]-o.x,Y=pos[j+1]-o.y,Z=pos[j+2]-o.z,t=X*d.x+Y*d.y+Z*d.z;if(t<min&&X*X+Y*Y+Z*Z-t*t<r*r){min=t;best=j}}
    if(best>=0)return[pos[best],pos[best+1],pos[best+2]]}
  return null;
}
function spray(p,x,y,power){
  if(wash.won||wash.done){p.hit=null;return}
  const h=p.hit=pick(x,y,.16);if(!h)return;const{pos,dirt,n}=wash.t,s=wash.steps[wash.t.step],R=(s.reach*wash.t.wide)**2;power*=s.power;
  for(let k=0,j=0;k<n;k++,j+=3){const a=pos[j]-h[0],b=pos[j+1]-h[1],c=pos[j+2]-h[2],q=a*a+b*b+c*c;if(q<R)dirt[k]=Math.max(0,dirt[k]-power*(1.25-q/R))}
}
function tally(){if(wash.won||wash.done)return;count(wash.t);showWash();if(washed(wash.t)>=1)wash.steps[wash.t.step+1]?endStep():winWash()}
function showWash(){$('#washEnd').hidden=!wash.won;$('#wash').classList.toggle('won',wash.won);$('#washSteps').innerHTML=wash.steps.length>1?wash.steps.map((s,i)=>`<i class="${wash.won||i<wash.t.step?'ok':i===wash.t.step?'on':''}">${s.icon}</i>`).join(''):'';const v=wash.won?100:Math.round(washed(wash.t)*100);$('#washBar').style.setProperty('--v',v+'%');$('#washBar').parentNode.setAttribute('aria-valuenow',v)}
function drops(h){const w=gl.group.localToWorld(new THREE.Vector3(...h)),out=gl.cam.position.clone().sub(w).normalize(),{tool,look}=wash.steps[wash.t.step];
  if(tool!=='gun'){for(let i=0;i<2;i++){const foam=tool==='sponge',c=foam?[[1,1,1],[.8,.93,1],[1,.86,.94]][i+(Math.random()<.5)]:[1,.86,.3];throwBit([w.x+rnd(-.3,.3)+out.x*.35,w.y+rnd(-.25,.25)+out.y*.35,w.z+rnd(-.3,.3)+out.z*.35],[rnd(-.5,.5),rnd(.2,1),rnd(-.5,.5)],foam?rnd(.06,.2):rnd(.03,.1),c,rnd(.4,1),foam?-.5:0)}return}
  for(let i=0;i<3;i++){const a=Math.random();throwBit([w.x,w.y,w.z],[out.x*1.2+rnd(-1.6,1.6),out.y+rnd(.2,2),out.z*1.2+rnd(-1.6,1.6)],rnd(.05,.15),look===0&&!i?[.5,.32,.16]:[.45+a*.55,.82+a*.18,1],rnd(.3,.7),6)}}
const fingerAt=e=>{const r=washCv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
washCv.addEventListener('pointerdown',e=>{e.preventDefault();try{washCv.setPointerCapture(e.pointerId)}catch(x){}
  const[x,y]=fingerAt(e),p={x,y,washes:!wash.won&&!!pick(x,y,.2),hit:null};washPtrs.set(e.pointerId,p);wash.to=null;wash.spin=0;if(p.washes){spray(p,x,y,.7);tally();if(p.hit)drops(p.hit)}wakeWash()});
washCv.addEventListener('pointermove',e=>{const p=washPtrs.get(e.pointerId);if(!p)return;const[x,y]=fingerAt(e),s=$('#washStage'),dx=x-p.x,dy=y-p.y;
  if(p.washes){const n=Math.min(12,Math.ceil(Math.hypot(dx,dy)/(Math.min(s.clientWidth,s.clientHeight)*.04)));for(let i=1;i<=n;i++)spray(p,p.x+dx*i/n,p.y+dy*i/n,.6);tally()}
  else{const a=dx/Math.min(s.clientWidth,900)*6;wash.yaw+=a;wash.spin=Math.max(-7,Math.min(7,a*30));wash.tilt=tiltTo(wash.tilt+dy/s.clientHeight*1.8)}
  p.x=x;p.y=y;p.t=e.timeStamp;wakeWash()});
['pointerup','pointercancel'].forEach(n=>washCv.addEventListener(n,e=>{const p=washPtrs.get(e.pointerId);if(!p)return;washPtrs.delete(e.pointerId);if(p.washes)keepWash();else if(e.timeStamp-p.t>80)wash.spin=0;wakeWash()}));

function endStep(){   // the last specks go, then the next tool comes; saved at once, so leaving now loses nothing
  const w=wash;w.done=performance.now();washPtrs.forEach(p=>p.hit=null);store.set(w.t.key,{won:washWon(w.t.d),step:w.t.step+1});[67,72,76].forEach((m,i)=>setTimeout(()=>{if(cur==='wash')playNote(m)},i*110));wakeWash()}
function nextStep(){wash.done=0;soil(wash.t,wash.t.step+1);showLook(wash.t,1);showWash();showTool()}
function showTool(){const e=$('#washTool');e.textContent=wash.steps[wash.t.step].icon;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}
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
  wash={i,t,steps:washSteps(),done:0,yaw:-.65,tilt:.32,spin:0,to:null,won:false,end:0};showLook(t,1);washGlow.on=0;gl.bits.life.fill(0);  $('#washStage').style.background=`linear-gradient(${t.d.bg})`;show('wash');showWash();sizeWash();showTool();wakeWash();
}
const tiltTo=t=>Math.min(1.2,Math.max(-.5,t));   // from a peek underneath to nearly from above
document.querySelectorAll('#washStage [data-turn]').forEach(b=>b.onclick=()=>{   // the toy turns the way the arrow points
  const[x,y]=b.dataset.turn.split(','),[yaw,tilt]=wash.to||[wash.yaw,wash.tilt];wash.spin=0;wash.to=[yaw+x*Math.PI/4,tiltTo(tilt+y*.42)];wakeWash()});
$('#washHint').onclick=()=>{   // turns the muddiest side to the front and lights the mud up
  if(wash.won||wash.done)return;const{nor,dirt,area,n}=wash.t;let best=0,side;
  for(const v of SIDES){const[x,y,z]=toCam(...v);let s=0;for(let k=0,j=0;k<n;k++,j+=3)if(dirt[k]>WET)s+=area[k]*Math.max(0,nor[j]*x+nor[j+1]*y+nor[j+2]*z);if(s>best){best=s;side=v}}
  if(!side)return;const turn=Math.PI*2,d=((side[0]-wash.yaw)%turn+turn*1.5)%turn-turn/2;wash.spin=0;wash.to=[wash.yaw+d,side[1]];washGlow.on=performance.now()+1600;wakeWash()};
$('#washAgain').onclick=()=>openWash(wash.i);
$('#washNext').onclick=()=>openWash((wash.i+1)%TOYS.length);
addEventListener('resize',()=>{if(cur==='wash')sizeWash()});

let water=null,ting=0;
function hiss(on){   // the sound of the tool: soft noise for water, lower for the sponge, little bells for the cloth
  if(on==='cloth'){if(performance.now()-ting>230){ting=performance.now();playNote([79,81,84,86,88,91][Math.random()*6|0])}on=false}
  if(!ac||!on&&!water)return;
  if(!water){const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const s=ac.createBufferSource(),f=ac.createBiquadFilter();water=ac.createGain();water.tone=f.frequency;water.gain.value=0;s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=2200;f.Q.value=.6;s.connect(f);f.connect(water);water.connect(ac.destination);s.start()}
  if(on)water.tone.value=on==='sponge'?650:2200;water.gain.setTargetAtTime(on?.09:0,ac.currentTime,.05);
}
