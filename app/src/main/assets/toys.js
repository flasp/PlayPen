/* The toys to wash, built from soft rounded shapes. A toy faces +x, y is up and it stands on y = 0.
   Dirt is kept per point of the surface, so every shape is cut into points about h apart. */
class Toy{
  constructor(h){this.parts=[];this.h=h}
  // shape: geometry with even points. bend(v) reshapes it before it is turned and moved into place
  add(g,color,at=[0,0,0],turn=[0,0,0],bend){
    g.deleteAttribute('uv');g.deleteAttribute('normal');
    const p=g.attributes.position,v=new THREE.Vector3();
    if(bend)for(let i=0;i<p.count;i++){bend(v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z)}
    g=THREE.mergeVertices(g,1e-4);g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(1,1,1)));
    const c=new THREE.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));this.parts.push(g);return this;
  }
  box(color,[w,h,d],r,at,turn,bend){
    r=Math.min(r,w/2,h/2,d/2);const n=s=>Math.max(4,Math.ceil(s/this.h)),c=(x,s)=>Math.max(r-s/2,Math.min(s/2-r,x)),q=new THREE.Vector3();
    return this.add(new THREE.BoxGeometry(w,h,d,n(w),n(h),n(d)),color,at,turn,v=>{q.set(c(v.x,w),c(v.y,h),c(v.z,d));v.sub(q).setLength(r).add(q);bend?.(v)});
  }
  ball(color,[x,y,z],at,turn,bend){
    const n=s=>Math.max(4,Math.ceil(1.6*s/this.h));
    return this.add(new THREE.BoxGeometry(2,2,2,n(x),n(y),n(z)),color,at,turn,v=>{for(const k of'xyz')v[k]=Math.tan(v[k]*Math.PI/4);v.normalize();v.set(v.x*x,v.y*y,v.z*z);bend?.(v)});
  }
  // a rounded disc or rod standing along y; r2 is its radius at the top
  rod(color,r,len,edge,at,turn=[0,0,0],r2=r){
    const out=[],e=Math.min(edge,r,r2,len/2),line=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/this.h));for(let i=0;i<n;i++)out.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])},
      arc=(x,y,from)=>{for(let i=0;i<4;i++){const t=from+i*Math.PI/8;out.push([x+Math.cos(t)*e,y+Math.sin(t)*e])}};
    line([0,-len/2],[r-e,-len/2]);arc(r-e,e-len/2,-Math.PI/2);line([r,e-len/2],[r2,len/2-e]);arc(r2-e,len/2-e,0);line([r2-e,len/2],[0,len/2]);out.push([0,len/2]);
    return this.add(new THREE.LatheGeometry(out.map(p=>new THREE.Vector2(Math.max(0,p[0]),p[1])),Math.max(12,Math.ceil(6.3*Math.max(r,r2)/this.h))),color,at,turn);
  }
  ring(color,R,r,at,turn,arc=Math.PI*2){return this.add(new THREE.TorusGeometry(R,r,Math.max(8,Math.ceil(6.3*r/this.h)),Math.ceil(arc*R/this.h),arc),color,at,turn)}
  // a bent rod through points; size(t) is its radius along the way
  tube(color,pts,size){
    const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n=Math.ceil(curve.getLength()/this.h),m=Math.max(8,Math.ceil(6.3*Math.max(size(0),size(1))/this.h)),g=new THREE.TubeGeometry(curve,n,1,m),p=g.attributes.position,v=new THREE.Vector3();
    for(let i=0;i<=n;i++){const o=curve.getPointAt(i/n);for(let j=0;j<=m;j++){const k=i*(m+1)+j;v.fromBufferAttribute(p,k).sub(o).multiplyScalar(size(i/n)).add(o);p.setXYZ(k,v.x,v.y,v.z)}}
    for(const t of[0,1]){const s=size(t);this.ball(color,[s,s,s],curve.getPointAt(t).toArray())}
    return this.add(g,color);
  }
  both(f){f(1);f(-1);return this}
  wheel(x,y,z,r,w,hub,tire='#3d3a4d'){const s=Math.sign(z),t=[Math.PI/2,0,0];
    return this.rod(tire,r,w,w*.42,[x,y,z],t).rod(hub,r*.62,.1,.04,[x,y,z+s*w*.5],t).ball('#fff8e7',[r*.24,r*.24,.07],[x,y,z+s*(w*.5+.05)])}
  eye(x,y,z,r,turn=[0,0,0]){   // looks along +x
    const e=new THREE.Euler(...turn),at=(a,b,c)=>new THREE.Vector3(a,b,c).applyEuler(e).add(new THREE.Vector3(x,y,z)).toArray();
    return this.ball('#ffffff',[r*.5,r,r],[x,y,z],turn).ball('#2b2540',[r*.3,r*.62,r*.62],at(r*.32,0,0),turn).ball('#ffffff',[r*.12,r*.2,r*.2],at(r*.58,r*.24,r*.2),turn)}
  done(){const g=THREE.mergeGeometries(this.parts);g.computeBoundingBox();return g}
}
const TOYS=[
{n:'Car',bg:['#c9f0ff','#7fd0f5'],make:t=>{
  t.box('#ff5a4f',[3,.8,1.6],.36,[0,.82,0],[0,0,0],v=>{if(v.x>.5)v.y-=(v.x-.5)**2*.1*(v.y>0)})
   .box('#ff5a4f',[1.8,1.15,1.44],.2,[-.2,1.53,0],[0,0,0],v=>{const k=1-.16*(v.y+.57);v.x*=k;v.z*=k})
   .box('#8fe0ff',[.12,.52,1.02],.06,[.62,1.5,0],[0,0,.17]).box('#8fe0ff',[.12,.5,.98],.06,[-1.02,1.5,0],[0,0,-.17])
   .box('#d5e6f2',[.34,.34,1.78],.14,[1.44,.58,0]).box('#d5e6f2',[.34,.34,1.78],.14,[-1.44,.58,0])
   .rod('#3d3a4d',.035,.55,.02,[-.75,2.3,.42],[0,0,.12]).ball('#ffc93c',[.12,.12,.12],[-.78,2.6,.42]);
  t.both(s=>{t.box('#8fe0ff',[.62,.46,.12],.06,[.17,1.5,s*.67],[-s*.1,0,0]).box('#8fe0ff',[.55,.46,.12],.06,[-.55,1.5,s*.67],[-s*.1,0,0])
    .wheel(.92,.44,s*.78,.44,.36,'#ffc93c').wheel(-.92,.44,s*.78,.44,.36,'#ffc93c').eye(1.42,1,s*.44,.23)
    .tube('#d5e6f2',[[.72,1.2,s*.74],[.76,1.24,s*.88],[.78,1.34,s*.94]],()=>.045).ball('#d5e6f2',[.1,.17,.2],[.78,1.42,s*.98],[0,s*.3,0]).ball('#ff9d2e',[.08,.13,.16],[-1.5,.98,s*.5])
    .box('#ffffff',[.24,.08,.1],.04,[-.18,1.08,s*.82])})}},
{n:'Duck',bg:['#d5f5e3','#8fdcc0'],make:t=>{
  t.ball('#ffd23f',[1.25,.9,1],[-.1,.92,0],[0,0,.06],v=>{if(v.x<-.3)v.y+=(v.x+.3)**2*.75})
   .ball('#ffd23f',[.76,.74,.74],[.68,2.02,0])
   .ball('#ff8b3d',[.42,.13,.36],[1.42,1.95,0],[0,0,.12],v=>{v.y+=v.x*v.x*.35}).ball('#f2702a',[.32,.09,.28],[1.36,1.8,0],[0,0,-.1])
   .tube('#ffd23f',[[.55,2.66,0],[.5,2.85,0],[.32,2.95,0]],k=>.1-.04*k)
   .ring('#4aa8ff',.55,.13,[.58,1.5,0],[Math.PI/2,.12,0]).ball('#ff5a7a',[.17,.17,.17],[1.13,1.36,0]);
  t.both(s=>t.ball('#ffb921',[.68,.42,.17],[-.3,1.05,s*.93],[-s*.12,s*.12,.2],v=>{if(v.x<0)v.y+=v.x*v.x*.4}).eye(1.18,2.2,s*.36,.19,[0,-s*.55,0]).ball('#ff9a8a',[.08,.12,.14],[1.2,1.88,s*.52],[0,-s*.85,0])
    .ball('#ff8b3d',[.4,.12,.28],[.22,.12,s*.42]))}},
{n:'Train',bg:['#ffe9c7','#ffc987'],make:t=>{const z=[0,0,Math.PI/2];
  t.box('#4a6cf0',[3.1,.3,1.3],.14,[0,.62,0]).rod('#35b56b',.6,1.85,.16,[.45,1.32,0],z).rod('#ffc93c',.63,.16,.07,[.05,1.32,0],z).rod('#ffc93c',.63,.16,.07,[.85,1.32,0],z)
   .rod('#fff3d6',.5,.16,.07,[1.42,1.32,0],z)
   .box('#ff5a4f',[1.05,1.6,1.32],.2,[-.95,1.5,0]).box('#ffc93c',[1.4,.24,1.65],.12,[-.95,2.36,0])
   .rod('#ff5a4f',.17,.6,.05,[1,2.12,0],[0,0,0],.27).rod('#ffc93c',.31,.14,.06,[1,2.42,0]).ball('#ffc93c',[.24,.24,.24],[.25,1.96,0])
   .box('#8fe0ff',[.12,.55,.8],.06,[-.41,1.92,0]).box('#8fe0ff',[.12,.6,.8],.06,[-1.48,1.75,0])
   .box('#ff5a4f',[.4,.34,1.25],.12,[1.62,.48,0],[0,0,-.35]).ball('#ff8a80',[.1,.1,.14],[1.52,1.2,0]);
  t.both(s=>t.eye(1.48,1.44,s*.2,.17).box('#8fe0ff',[.62,.6,.12],.06,[-.95,1.8,s*.64])
    .wheel(-.95,.5,s*.7,.5,.26,'#ffc93c','#e8483f').wheel(.12,.36,s*.7,.36,.26,'#ffc93c','#e8483f').wheel(.98,.36,s*.7,.36,.26,'#ffc93c','#e8483f'))}},
{n:'Firetruck',bg:['#d8f3ff','#9adcf5'],make:t=>{const r='#f2433a',y='#ffc93c',w='#ffffff';
  t.box(r,[1.25,1.5,1.5],.3,[1.15,1.2,0]).box(r,[2.3,1.05,1.5],.2,[-.72,1,0]).box(w,[3.6,.2,1.6],.1,[.02,.62,0])
   .box('#8fe0ff',[.12,.62,1.16],.06,[1.75,1.5,0]).box(y,[.28,.26,1.6],.13,[1.8,.6,0]).box(y,[.24,.26,1.5],.12,[-1.88,.6,0])
   .box('#6d6880',[.3,.12,.9],.05,[1.15,1.98,0]).ball('#4aa8ff',[.2,.18,.2],[1.15,2.08,.28]).ball('#ff8a3d',[.2,.18,.2],[1.15,2.08,-.28])
   .rod(y,.34,.24,.08,[-.95,1.62,0]);
  const a=.13,at=(x,z)=>[-.6+x*Math.cos(a),1.98+x*Math.sin(a),z];   // the ladder
  for(let x=-1.15;x<1.2;x+=.38)t.rod(w,.055,.56,.03,at(x,0),[Math.PI/2,0,0]);
  t.both(s=>{t.box(w,[2.75,.15,.13],.06,at(0,s*.3),[0,0,a]).box('#8fe0ff',[.6,.52,.12],.06,[1.1,1.52,s*.72]).eye(1.76,1.02,s*.44,.19)
    .wheel(1.1,.43,s*.74,.43,.34,y).wheel(-1.05,.43,s*.74,.43,.34,y).box('#ffe1dd',[.62,.5,.1],.05,[-.3,1.12,s*.75]).box('#ffe1dd',[.62,.5,.1],.05,[-1.15,1.12,s*.75])
    .ring(y,.13,.05,[-.3,1.12,s*.8]).box(y,[.2,.07,.07],.03,[-1.15,1.12,s*.82])})}},
{n:'Plane',bg:['#e6e0ff','#b9a9f7'],make:t=>{
  t.ball('#4ab5ff',[1.65,.68,.68],[0,1.3,0],[0,0,0],v=>{if(v.x<0)v.y+=v.x*v.x*.12})
   .ball('#ffffff',[.42,.56,.56],[1.28,1.3,0]).ball('#ff5a7a',[.2,.2,.2],[1.78,1.3,0])
   .box('#ffc93c',[.1,1.5,.24],.05,[1.74,1.3,0],[.5,0,0]).box('#ffc93c',[.1,1.5,.24],.05,[1.74,1.3,0],[.5+Math.PI/2,0,0])
   .box('#ff7a59',[.95,.2,4],.1,[.12,1.12,0],[0,0,0],v=>{v.x=v.x*(1-.13*Math.abs(v.z))-.05*Math.abs(v.z);v.y+=v.z*v.z*.05})
   .box('#ff7a59',[.55,.14,1.6],.07,[-1.4,1.68,0]).box('#ff7a59',[.62,.8,.16],.08,[-1.42,2.02,0],[0,0,0],v=>{v.x-=v.y*.35})
   .ball('#bdeeff',[.52,.42,.4],[.35,1.85,0]).wheel(-1.05,.3,.001,.2,.18,'#ffc93c').box('#ffffff',[.12,.5,.12],.05,[-1.05,.62,0]);
  t.both(s=>t.wheel(.5,.3,s*.55,.3,.22,'#ffc93c').tube('#ffffff',[[.5,.36,s*.5],[.45,.7,s*.4],[.4,.95,s*.3]],()=>.08).ball('#fff3d6',[.2,.09,.2],[.02,1.3,s*1.45]).ball('#fff3d6',[.16,.16,.08],[-.35,1.42,s*.65]).ball('#fff3d6',[.13,.13,.08],[-.82,1.42,s*.57])
    .eye(1.42,1.55,s*.33,.16,[0,-s*.45,.2]))}},
{n:'Dino',bg:['#fff3b8','#ffd95e'],make:t=>{const g='#5fcf6b',l='#d9f7b0';
  t.ball(g,[.98,1,.84],[-.1,1.32,0]).ball(l,[.74,.8,.62],[.22,1.22,0]).tube(g,[[.1,1.75,0],[.42,2.2,0],[.62,2.6,0]],k=>.58-.14*k)
   .ball(g,[.7,.52,.58],[.85,2.72,0]).ball(g,[.42,.36,.46],[1.32,2.6,0])
   .tube(g,[[-.65,1.05,0],[-1.25,.62,0],[-1.8,.5,0],[-2.2,.75,0]],k=>.52-.42*k);
  [[.45,3.18,.2],[.02,2.72,.24],[-.45,2.32,.27],[-.95,1.82,.26],[-1.4,1.2,.2],[-1.85,.88,.15]].forEach(([x,y,r],i)=>t.rod('#ff8b3d',r,r*2,r*.35,[x,y,0],[0,0,[.35,.75,.7,.8,.5,.2][i]],r*.35));
  t.both(s=>t.ball(g,[.46,.6,.36],[-.15,.72,s*.58]).ball(g,[.48,.24,.33],[.1,.24,s*.62]).ball(l,[.1,.1,.09],[.52,.2,s*.76]).ball(l,[.1,.1,.09],[.56,.2,s*.56])
    .tube(g,[[.5,1.72,s*.5],[.85,1.55,s*.66],[1.05,1.68,s*.62]],k=>.18-.04*k).eye(1.12,2.98,s*.36,.2,[0,-s*.5,.1]).ball('#ff9a8a',[.09,.11,.14],[1.35,2.52,s*.42],[0,-s*.9,0]).ball('#2f8f45',[.04,.05,.05],[1.7,2.72,s*.16]))}},
{n:'Pirate ship',bg:['#c4f1f0','#74cfd6'],make:t=>{const b='#b8713a',d='#8a4f2a',y='#ffc93c';
  const hull=v=>{const f=Math.max(0,v.x-.3);v.z*=(1-.2*(.45-v.y))*(1-.32*f*f);v.x*=1+.2*v.y;v.y+=.11*v.x*v.x};
  t.box(b,[3,.95,1.5],.36,[-.1,.62,0],[0,0,0],hull).box(d,[3.02,.13,1.56],.06,[-.1,.85,0],[0,0,0],v=>{v.y+=.22;hull(v)})
   .box(b,[.85,.6,1.36],.16,[-1.35,1.5,0]).box(y,[1,.14,1.5],.07,[-1.36,1.84,0])
   .rod(d,.09,2.4,.04,[.1,2.3,0]).ball(y,[.14,.14,.14],[.1,3.52,0]).rod(d,.07,.9,.03,[1.72,1.42,0],[0,0,-1.05]).rod(d,.06,1.9,.03,[.16,2.95,0],[Math.PI/2,0,0])
   .box('#fff8e7',[.14,1.35,1.75],.07,[.22,2.27,0],[0,0,0],v=>{v.x+=.32*(1-(v.y/.68)**2)*(1-.3*v.z*v.z)})
   .box('#33304a',[.6,.4,.07],.03,[-.22,3.28,0],[0,0,0],v=>{v.z+=.06*Math.sin(v.x*9)})
   .ball('#fff8e7',[.12,.12,.06],[-.2,3.31,.05]).ball('#fff8e7',[.12,.12,.06],[-.2,3.31,-.05]).ring('#ff5a4f',.24,.06,[-1.82,1.5,0],[0,Math.PI/2,0]);
  // the smile of a skull on the sail
  t.ball('#33304a',[.07,.25,.24],[.6,2.38,0]).box('#33304a',[.1,.2,.26],.05,[.6,2.13,0]);
  t.both(s=>{t.ball('#fff8e7',[.04,.07,.06],[.67,2.38,s*.1]).eye(1.3,1.12,s*.42,.18,[0,-s*.75,0]);
    for(const x of[-1.05,-.35,.35])t.rod('#5b5675',.13,.3,.05,[x,.66+.02*x*x,s*.74],[Math.PI/2,0,0]).ring(y,.14,.04,[x,.66+.02*x*x,s*.8]);
    t.box('#8fe0ff',[.34,.3,.08],.04,[-1.35,1.52,s*.68])})}},
{n:'Digger',bg:['#ffd9e2','#ff9fb5'],make:t=>{const y='#ffc22e',o='#ff8b3d';
  t.box('#4a6cf0',[1.7,.22,1.2],.1,[-.35,.92,0]).box(y,[1.95,.75,1.4],.28,[-.5,1.36,0]).box(y,[1,1.15,1.15],.24,[-.15,2.1,0]).box(o,[1.2,.18,1.35],.09,[-.15,2.72,0])
   .box('#8fe0ff',[.12,.66,.84],.06,[.33,2.2,0]).box('#8fe0ff',[.12,.5,.8],.06,[-.65,2.25,0]).ball('#ff5a4f',[.14,.16,.14],[-.35,2.88,0]).rod('#6d6880',.1,.5,.04,[-1.1,1.95,.35])
   .tube(o,[[.45,1.45,0],[.95,2.1,0],[1.4,2.55,0]],()=>.2).tube(o,[[1.4,2.55,0],[1.75,2,0],[1.95,1.4,0]],()=>.17).rod('#4a6cf0',.26,.5,.08,[1.4,2.55,0],[Math.PI/2,0,0]).rod('#4a6cf0',.2,.45,.07,[1.95,1.35,0],[Math.PI/2,0,0])
   .box('#7a86f7',[.8,.62,1],.16,[1.85,.92,0],[0,0,.25],v=>{v.x*=1+v.y*.5});
  for(let i=-1;i<2;i++)t.rod('#ffffff',.1,.3,.04,[1.42,.62,i*.32],[0,0,.7],.05);
  t.both(s=>{t.box('#3d3a4d',[2.5,.78,.5],.38,[-.35,.42,s*.68]).box('#8fe0ff',[.6,.6,.12],.06,[-.15,2.22,s*.55]).eye(.44,1.42,s*.42,.19);
    for(const x of[-1.15,-.35,.45])t.rod('#ffc22e',.23,.12,.05,[x,.42,s*.93],[Math.PI/2,0,0])})}},
/* big ones: long levels, with coarser points (h) because there is much more to wash */
{n:'Castle',big:true,h:.12,bg:['#ffe3f1','#f7a8cf'],make:t=>{const w='#fbe9cf',e='#e6c79c',cols=['#8e6cf0','#ff6fa3','#4ab5ff','#ffb42e'];
  t.rod('#7ed067',3.2,.4,.18,[0,.2,0]).rod('#5cb8f0',2.95,.12,.05,[0,.42,0]).rod('#8fd977',2.6,.2,.09,[0,.46,0])
   .box(w,[2.5,3.2,2.5],.2,[0,2.1,0]).rod('#ff6fa3',1.95,1.9,.14,[0,4.6,0],[0,Math.PI/4,0],.12).ball('#ffd23f',[.2,.2,.2],[0,5.68,0])
   .box('#a8693a',[.3,1.25,1.05],.12,[1.75,1.1,0]).ball('#a8693a',[.15,.52,.52],[1.76,1.7,0]).box('#c98a52',[1.5,.12,1],.05,[2.45,.56,0]);
  for(const x of[-.28,0,.28])t.rod('#6b4226',.04,1.5,.02,[1.94,1.3,x]);
  for(let i=0;i<4;i++){const x=i%3?-1.7:1.7,z=i<2?1.7:-1.7;
    t.rod(w,.62,3.2,.1,[x,2,z]).rod(e,.74,.32,.1,[x,3.6,z]).rod(cols[i],.86,1.5,.1,[x,4.5,z],[0,0,0],.07).rod('#8a4f2a',.045,.7,.02,[x,5.5,z]).box('#ffd23f',[.5,.3,.07],.03,[x-.24,5.68,z],[0,0,0],v=>{v.z+=.07*Math.sin(v.x*10)})
     .ball('#6fd0ff',[.62,.3,.2],[x,2.75,z]).ball('#6fd0ff',[.2,.3,.62],[x,2.75,z])}
  for(let i=0;i<4;i++){const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a),at=(x,y,z)=>[x*c-z*s,y,x*s+z*c],turn=[0,-a,0];
    t.box(e,[.36,1.6,2.5],.08,at(1.62,1.3,0),turn);for(const z of[-.8,-.27,.27,.8])t.box(w,[.4,.34,.3],.07,at(1.62,2.2,z),turn);
    if(i)t.box('#6fd0ff',[.12,.75,.55],.06,at(1.25,2.95,0),turn).ball('#5fbf5a',[.42,.36,.42],at(2.28,.72,0)).ball('#ff6fa3',[.1,.1,.1],at(2.62,.85,.12)).ball('#ffd23f',[.1,.1,.1],at(2.5,1,-.2))}
  t.both(s=>t.eye(1.3,3,s*.5,.32).ball('#ff9a8a',[.08,.13,.18],[1.27,2.6,s*.86]).ball('#5fbf5a',[.36,.42,.36],[2.35,.75,s*.95]))}},
{n:'Rocket',big:true,h:.09,bg:['#cdd3ff','#8b94ee'],make:t=>{const r='#ff5a4f',y='#ffc93c';
  t.rod('#8d8aa5',2.75,.3,.12,[0,.15,0]).ring(y,2.35,.09,[0,.3,0],[Math.PI/2,0,0])
   .ball('#ffffff',[1.3,3,1.3],[0,4.1,0]).ball(r,[1.02,1.25,1.02],[0,6.05,0]).ball(y,[.2,.2,.2],[0,7.35,0]).ring('#4aa8ff',1.24,.1,[0,5.1,0],[Math.PI/2,0,0]).ring('#4aa8ff',1.26,.1,[0,3,0],[Math.PI/2,0,0])
   .rod('#6d6880',.75,.7,.1,[0,1.1,0],[0,0,0],.5).rod(y,.5,.3,.1,[0,.65,0])
   .ring(y,.62,.13,[1.22,4.3,0],[0,Math.PI/2,0]).ball('#8fe0ff',[.2,.6,.6],[1.18,4.3,0]).eye(1.36,4.36,.23,.2).eye(1.36,4.36,-.23,.2);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,c=Math.cos(a),s=Math.sin(a);
    t.box(r,[1.25,1.7,.28],.13,[c*1.55,1.75,s*1.55],[0,-a,0],v=>{v.y-=v.x*.75}).ball(y,[.2,.2,.2],[c*2.15,.52,s*2.15]);
    const b=i*Math.PI/2,x=Math.cos(b)*1.42,z=Math.sin(b)*1.42;
    t.rod('#4aa8ff',.4,1.7,.1,[x,2.1,z]).ball(r,[.4,.55,.4],[x,2.95,z]).rod('#6d6880',.36,.4,.06,[x,1.15,z],[0,0,0],.24);
    if(i)t.ball('#8fe0ff',[Math.abs(Math.cos(b))*-.18+.38,.38,Math.abs(Math.sin(b))*-.18+.38],[Math.cos(b)*1.15,4.4,Math.sin(b)*1.15])}
  // a small visitor
  t.ball('#7be06f',[.38,.46,.38],[2.05,.75,1]).ball('#7be06f',[.36,.34,.4],[2.05,1.35,1]).tube('#7be06f',[[2.05,1.6,1],[2.05,1.85,1.05],[2.1,2,1.1]],()=>.05).ball(y,[.11,.11,.11],[2.1,2.05,1.1]).eye(2.36,1.42,1.15,.13).eye(2.36,1.42,.85,.13)}},
{n:'Robot',big:true,h:.09,bg:['#d2f7ec','#7fd9c0'],make:t=>{const b='#3f9df5',y='#ffc93c',r='#ff5a4f',g='#6d6880';
  t.box(g,[1.5,.6,1.5],.2,[0,1.1,0]).box(b,[2.1,2.3,2.7],.42,[0,2.5,0]).box('#eef6ff',[.24,1.4,1.8],.1,[1.02,2.6,0]).rod(g,.45,.6,.08,[0,3.8,0]).ring(g,.5,.09,[0,3.72,0],[Math.PI/2,0,0])
   .box(y,[1.8,1.55,2.3],.4,[0,4.75,0]).box('#eef6ff',[.2,.42,1.2],.1,[.9,4.3,0]).rod(r,.24,.14,.05,[1.18,2.95,-.45],[0,0,Math.PI/2]).ball('#ff6fa3',[.12,.2,.2],[1.16,2.98,.35]).ball('#ff6fa3',[.12,.2,.2],[1.16,2.98,.6]).ball('#ff6fa3',[.12,.22,.22],[1.16,2.83,.475])
   .box('#4aa8ff',[.12,.2,1.3],.06,[1.15,2.2,0]).box(r,[.7,1.5,1.5],.25,[-1.2,2.7,0]).rod(y,.28,.5,.08,[-1.25,3.6,.4]).rod(y,.28,.5,.08,[-1.25,3.6,-.4]).rod(g,.06,.7,.03,[0,5.8,0]).ball(r,[.24,.24,.24],[0,6.2,0]);
  for(const z of[-.4,-.13,.13,.4])t.box(g,[.1,.42,.07],.03,[1.02,4.3,z]);
  for(let i=0;i<3;i++)t.ball([r,y,'#5fcf6b'][i],[.1,.12,.12],[1.24,2.2,i*.4-.4]);
  t.both(s=>{t.eye(.92,4.98,s*.52,.36).box('#33304a',[2.7,1,.95],.48,[0,.5,s*1.05]).rod(r,.4,.3,.1,[0,4.8,s*1.25],[Math.PI/2,0,0]).rod(y,.24,.24,.08,[0,4.8,s*1.45],[Math.PI/2,0,0])
     .ball(r,[.48,.48,.42],[0,3.2,s*1.45]).tube('#9fb2c8',[[0,3.2,s*1.6],[.2,2.5,s*2.05],[.9,2.1,s*2.05],[1.45,2.4,s*1.95]],()=>.2).ball(r,[.34,.34,.34],[1.5,2.42,s*1.95])
     .tube(y,[[1.6,2.6,s*1.95],[1.85,2.95,s*1.95],[2.25,2.85,s*1.95]],()=>.13).tube(y,[[1.65,2.25,s*1.95],[2,2,s*1.95],[2.35,2.2,s*1.95]],()=>.13);
    for(const x of[-.85,0,.85])t.rod(y,.33,.16,.06,[x,.5,s*1.54],[Math.PI/2,0,0]).ball('#ffffff',[.12,.12,.07],[x,.5,s*1.63])})}}
];
