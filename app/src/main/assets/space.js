/* The space trip. A paper rocket flies toward the finger, from planet to planet; every planet has something going on.
   Everything is drawn with crayons on paper, cut out and laid on the scene. Nothing can go wrong: no fuel, no crash, no clock. */
const Space=(()=>{   // closed off, so that its names can't clash with those of the other games
const spaceCv=$('#spaceCv'),TAU=Math.PI*2,SPEED=460,PAPER='#fffaf0';
const {sin,cos,abs,hypot,max,min,atan2,floor,round}=Math,clamp=(v,a,b)=>max(a,min(b,v)),mod=(a,b)=>((a%b)+b)%b,ease=(k,dt)=>1-Math.exp(-k*dt);
let seed=7;const rr=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};   // the same drawings every time
const some=(a,b)=>a+Math.random()*(b-a);

/* ---------- paper and crayons ---------- */
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
const tint=(c,k)=>`rgb(${hex(c).map(v=>round(k<0?v*(1+k):v+(255-v)*k))})`;
const P=d=>new Path2D(d),
  loop=pts=>{const n=pts.length,m=i=>[(pts[i%n][0]+pts[(i+1)%n][0])/2,(pts[i%n][1]+pts[(i+1)%n][1])/2],p=new Path2D();p.moveTo(...m(0));for(let i=1;i<=n;i++)p.quadraticCurveTo(...pts[i%n],...m(i));p.closePath();return p},
  poly=pts=>{const p=new Path2D();pts.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath();return p},
  round_=(n,f)=>[...Array(n)].map((_,i)=>f(i/n*TAU,i)),
  oval=(x,y,rx,ry=rx,w=.03)=>loop(round_(max(10,round(rx/7)),a=>{const k=1.01+rr(-w,w);return[x+cos(a)*rx*k,y+sin(a)*ry*k]})),
  box=(x,y,w,h,r=4)=>P(`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`),
  star=(r,n=5,k=.48,j=.06)=>poly(round_(n*2,(a,i)=>{const q=(i%2?r*k:r)*(1+rr(-j,j));return[sin(a)*q,-cos(a)*q]})),
  HEART='M0 9C-26 -10 -13 -27 0 -13C13 -27 26 -10 0 9Z';
let grain;
function makeGrain(){
  const c=sheet(256,256),g=c.getContext('2d'),d=g.createImageData(256,256);
  for(let i=0;i<d.data.length;i+=4){const v=rr();d.data[i]=d.data[i+1]=d.data[i+2]=v>.5?255:0;d.data[i+3]=v>.5?rr(0,26):rr(0,30)}g.putImageData(d,0,0);
  for(let i=0;i<70;i++){const x=rr(0,240),y=rr(0,240);g.strokeStyle=i%2?'rgba(255,255,255,.13)':'rgba(0,0,0,.09)';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rr(-12,12),y+rr(-12,12),x+rr(-16,16),y+rr(-16,16));g.stroke()}
  grain=c;
}
/* Colors one shape like a child would: crayon strokes, then a dark line around it. o.w: only a line, that wide; o.in: stay inside this shape; o.l: width of the dark line */
function crayon(g,p,col,o,w,h){
  g.save();if(o.in)g.clip(o.in);
  if(o.w){g.strokeStyle=col;g.lineWidth=o.w;g.stroke(p);g.restore();return}
  g.save();g.fillStyle=col;g.fill(p);g.clip(p);g.rotate(rr(-1.1,-.5));const R=hypot(w,h)/2;
  for(let y=-R;y<R;y+=rr(3,7)){g.strokeStyle=rr()<.55?tint(col,rr(.12,.4)):tint(col,-rr(.06,.2));g.globalAlpha=rr(.25,.6);g.lineWidth=rr(1.5,4);g.beginPath();g.moveTo(-R,y);g.quadraticCurveTo(0,y+rr(-9,9),R,y+rr(-7,7));g.stroke()}
  g.restore();const l=o.l??3;
  if(l){g.strokeStyle=tint(col,-.52);g.lineWidth=l;g.globalAlpha=.9;g.stroke(p);g.translate(rr(-1,1),rr(-1,1));g.lineWidth=l*.5;g.globalAlpha=.5;g.stroke(p)}
  g.restore();
}
/* Draws the parts [shape, color, options] on one sheet and cuts around them, leaving a white edge. A color of 0 is bare paper. */
function cut(w,h,parts,S=2,edge=6,paper=PAPER){
  const pad=edge+4,W=w+2*pad,H=h+2*pad,c=sheet(W*S,H*S),g=c.getContext('2d');g.scale(S,S);g.translate(W/2,H/2);g.lineJoin=g.lineCap='round';g.fillStyle=g.strokeStyle=paper;
  for(const[p,,o={}]of parts)if(!o.in){g.lineWidth=edge*2+(o.w||0);g.stroke(p);if(!o.w)g.fill(p)}
  for(const[p,col,o={}]of parts)if(col)typeof p==='function'?p(g):crayon(g,p,col,o,w,h);
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.scale(S*.75,S*.75);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,W*2,H*2);
  const s=sheet(W/2,H/2),k=s.getContext('2d');k.drawImage(c,0,0,s.width,s.height);k.globalCompositeOperation='source-in';k.fillStyle='#060818';k.fillRect(0,0,s.width,s.height);
  return{c,s,W,H};
}
function put(c,a,x=0,y=0,rot=0,sx=1,sy=sx,lift=1){   // lays a cutout on the scene; lift: how high above it, for the shadow
  if(lift){c.save();c.globalAlpha*=.34;c.translate(x+5*lift,y+9*lift);c.rotate(rot);c.scale(sx,sy);c.drawImage(a.s,-a.W/2,-a.H/2,a.W,a.H);c.restore()}
  c.save();c.translate(x,y);c.rotate(rot);c.scale(sx,sy);c.drawImage(a.c,-a.W/2,-a.H/2,a.W,a.H);c.restore();
}
const onRim=(c,R,a,h,fn)=>{c.save();c.rotate(a);c.translate(0,-R-h);fn();c.restore()};   // a: angle from the top; up is away from the planet

/* ---------- the cutouts ---------- */
let art=null;
const ring=(R1,R2,k)=>{const p=new Path2D();p.ellipse(0,0,R1,R1*k,0,0,TAU);p.closePath();p.moveTo(R2,0);p.ellipse(0,0,R2,R2*k,0,0,TAU,true);return p};
const band=(R,y,h,j=9)=>{const a=[],b=[];for(let x=-R-10;x<=R+10;x+=R/5){a.push([x,y+rr(-j,j)]);b.unshift([x,y+h+rr(-j,j)])}return poly([...a,...b])};
/* A planet is cut with scissors: straight snips around a round drawing */
function globe(R,col,inner){const d=oval(0,0,R,R,.006);
  return cut(R*2+16,R*2+16,[[poly(round_(round(R/9)+12,a=>[cos(a)*(R+rr(0,5)),sin(a)*(R+rr(0,5))])),0],[d,col,{l:4}],...inner(d).map(([p,c,o])=>[p,c,{l:2.5,...o,in:d}])],R>300?1.4:1.8)}
const craters=(R,n,col)=>d=>round_(n,(a,i)=>{const q=R*(i%3?.62:.25)*rr(.8,1.2),r=R*rr(.08,.2);return[oval(cos(a)*q,sin(a)*q,r,r*.85,.06),col]});
const suit=(x,y,k,pack)=>{const q=(a,b,rx,ry=rx)=>oval(x+a*k,y+b*k,rx*k,ry*k);return[...(pack?[[box(x-22*k,y-6*k,14*k,30*k,4*k),'#ff8a3d']]:[]),[q(-8,34,7,11),'#dfe6f2'],[q(9,34,7,11),'#dfe6f2'],[q(-19,8,6,12),'#eef2f9'],[q(22,-6,12,6),'#eef2f9'],[q(0,14,16,19),'#f4f7fc'],[q(0,-16,20,18),'#ffffff'],[q(3,-15,13,11),'#ffb347'],[q(8,-19,3.5),'#fff1c9',{l:0}],[box(x-7*k,y+8*k,14*k,10*k,2*k),'#ff5a5a',{l:1.5}]]};
const alien=(x,y,col)=>[[P(`M${x-7} ${y-14}L${x-12} ${y-30}M${x+7} ${y-14}L${x+12} ${y-30}`),tint(col,-.4),{w:3}],[oval(x-12,y-31,4.5),'#ffd23f'],[oval(x+12,y-31,4.5),'#ffd23f'],[oval(x,y,18,17),col],[oval(x-6,y-3,5.5,6.5),'#ffffff',{l:1.5}],[oval(x+7,y-3,5.5,6.5),'#ffffff',{l:1.5}],[oval(x-5,y-2,2.4),'#222222',{l:0}],[oval(x+8,y-2,2.4),'#222222',{l:0}],[P(`M${x-6} ${y+7}Q${x} ${y+13} ${x+7} ${y+7}`),'#2b3a2b',{w:2.5}]];
const cloudy=(k,col,S)=>cut(150*k,70*k,[[loop([[-70,14],[-52,-12],[-26,-14],[-10,-36],[22,-28],[34,-10],[60,-10],[72,12],[50,30],[0,26],[-46,32]].map(p=>p.map(v=>v*k))),col,{l:2}]],S);
function makeArt(){
  makeGrain();seed=7;const A=art={};
  // the rocket's parts, nose to the right
  const hull=P('M74 0C56 -30 16 -38 -46 -27Q-54 0 -46 27C16 38 56 30 74 0Z');
  A.hull=face=>cut(168,112,[[P('M-22 -24C-34 -50 -58 -56 -76 -52C-66 -38 -62 -26 -48 -18Z'),'#ff5b4d'],[P('M-22 24C-34 50 -58 56 -76 52C-66 38 -62 26 -48 18Z'),'#ff5b4d'],[box(-60,-17,16,34,4),'#8d97ad'],[hull,'#fdf3dc'],[P('M42 -40H90V40H42Q54 0 42 -40Z'),'#ff5b4d',{in:hull}],[P('M-34 -40H-22V40H-34Z'),'#4aa8ff',{in:hull}],
    [oval(12,0,22),'#ffd23f'],[oval(12,0,16),'#9fe0ff'],[g=>{g.fillStyle='#000';g.font='23px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(face,12,2)},1,{in:hull}],[P('M-56 0H-30'),'#ff5b4d',{w:7}]],2.4);
  A.fire=[['#ff7a2e',1],['#ffd23f',.62]].map(([c,k])=>cut(74*k,46*k,[[P('M37 -15C12 -26 -8 -18 -36 -4C-26 -2 -22 2 -30 8C-10 12 12 26 37 15Z'),c,{l:2}]].map(([p,...r])=>{const q=new Path2D();q.addPath(p,new DOMMatrix().scale(k));return[q,...r]}),2,4));
  // the sun
  const R=400;A.rays=[['#ff8a2e',1.31,26],['#ffb52e',1.19,22]].map(([c,k,n])=>cut(R*2.7,R*2.7,[[star(R*k,n,.84,.03),c,{l:4}]],1,7));
  A.sun=globe(R,'#ffcf3a',d=>[...round_(9,(a,i)=>[oval(cos(a)*R*.72,sin(a)*R*.72,rr(26,58),rr(16,32),.1),'#ffb02e',{l:0}]),
    [oval(-235,70,52,34),'#ff9a6a',{l:0}],[oval(235,70,52,34),'#ff9a6a',{l:0}],[P('M-90 110Q0 210 90 110'),'#8a3d10',{w:13}],[P('M-90 110Q0 210 90 110Q0 140 -90 110Z'),'#e8484a']]);
  A.shades=cut(400,130,[[P('M-190 -50Q0 -66 190 -50L184 -24Q0 -34 -184 -24Z'),'#2d2f45'],[P('M-176 -46H-22Q-20 56 -98 58Q-178 56 -176 -46Z'),'#3a3d5c'],[P('M176 -46H22Q20 56 98 58Q178 56 176 -46Z'),'#3a3d5c'],[P('M-150 -20L-110 34M-124 -24L-96 14M48 -20L88 34M74 -24L102 14'),'#8f97c9',{w:8}]],1.4);
  A.arch=cut(190,170,[[P('M-92 84C-96 -40 -58 -82 0 -82C62 -82 96 -36 92 84L46 84C52 0 30 -34 0 -34C-32 -34 -52 0 -46 84Z'),'#ff6a2a'],[P('M-70 84C-74 -24 -44 -62 0 -62C46 -62 72 -22 70 84'),'#ffd23f',{w:9}]]);
  A.spark=['#ff6a2a','#ffb52e','#ffe27a'].map(c=>cut(34,34,[[P('M0 -17C4 -4 15 -2 13 8C10 19 -10 19 -13 8C-14 -2 -5 -4 0 -17Z'),c,{l:1.5}]],1.6,3));
  // the planets
  A.mercury=globe(100,'#b9a99a',craters(100,7,'#94836f'));
  A.meteor=cut(110,54,[[P('M-54 -16L4 -22L4 22L-46 18L-30 8L-54 0L-34 -6Z'),'#ff8a2e'],[poly(round_(9,a=>[24+cos(a)*rr(20,26),sin(a)*rr(20,26)])),'#7b6a5c'],[oval(18,-6,5),'#5d4f44',{l:1}],[oval(32,7,6),'#5d4f44',{l:1}]]);
  A.venus=globe(170,'#f2b04a',d=>[[band(170,-110,46),'#f8cd7a',{l:0}],[band(170,-20,40),'#e8953a',{l:0}],[band(170,84,44),'#f8cd7a',{l:0}]]);
  A.volcano=cut(170,120,[[P('M-84 60C-54 40 -40 -10 -26 -56H26C40 -10 54 40 84 60Z'),'#a4543a'],[P('M-26 -56H26C32 -34 36 -22 24 -18C16 -16 16 4 6 2C-4 0 -2 -20 -14 -18C-28 -16 -30 -40 -26 -56Z'),'#ff6a2a'],[P('M-46 36L-34 8M46 40L36 14M-4 44L0 22'),'#7a3a28',{w:4}]]);
  A.puff=cloudy(.62,'#fff0cf',1.6);A.haze=cloudy(1.1,'#ffe3a0',1.6);A.smoke=cloudy(.42,'#b9adc0',1.6);A.white=cloudy(.8,'#ffffff',1.6);
  A.earth=globe(190,'#3f9df0',d=>[[loop([[-150,-120],[-90,-160],[-30,-140],[-20,-90],[-62,-62],[-70,-20],[-104,-34],[-150,-60]]),'#58c265'],[loop([[-74,10],[-30,6],[0,44],[-14,90],[-40,150],[-62,110],[-84,56]]),'#58c265'],[loop([[34,-120],[90,-150],[170,-110],[190,-30],[140,-10],[110,-50],[60,-40],[30,-74]]),'#58c265'],[loop([[44,-14],[96,-20],[128,24],[104,80],[80,122],[58,70],[36,30]]),'#e6c763'],[loop([[-90,-200],[0,-178],[90,-200],[60,-168],[0,-160],[-70,-172]]),'#ffffff'],[loop([[-100,200],[0,168],[100,200],[60,220],[-60,220]]),'#ffffff']]);
  A.plane=cut(120,70,[[P('M-6 -4L-34 -34H-18L22 -4Z'),'#e8484a'],[P('M-52 -6L-60 -30H-44L-32 -8Z'),'#e8484a'],[P('M-54 -8Q0 -18 36 -10Q58 -4 58 4Q54 12 30 12H-30Q-52 6 -54 -8Z'),'#ffffff'],[P('M0 4L-26 32H-8L26 4Z'),'#ff7a6e'],...[-20,-6,8,22].map(x=>[oval(x,-3,3.6),'#4aa8ff',{l:1}])]);
  A.whale=cut(130,90,[[P('M-58 -34C-44 -40 -38 -28 -36 -16C-14 -34 26 -36 48 -12C62 6 54 34 24 36C-14 38 -44 20 -48 -8C-58 -8 -66 -22 -58 -34Z'),'#5a86d8'],[P('M58 12C48 36 4 40 -20 22C6 26 34 22 58 12Z'),'#dfeaff'],[oval(34,-4,4),'#1d2238',{l:0}],[P('M38 12Q46 14 50 8'),'#1d2238',{w:3}]]);
  A.moon=globe(92,'#e4e2dc',craters(92,8,'#c3c0ba'));
  A.astro=cut(74,96,suit(0,-4,1));A.flag=cut(70,96,[[P('M-28 46V-44'),'#8d97ad',{w:6}],[P('M-26 -44Q0 -54 34 -42L26 -26L34 -10Q0 -20 -26 -10Z'),'#ff5b8a'],[P(HEART),'#ffffff',{l:0}]].map(([p,...r],i)=>{if(i<2)return[p,...r];const q=new Path2D();q.addPath(p,new DOMMatrix().translate(0,-24).scale(.7));return[q,...r]}));
  A.mars=globe(155,'#e0683c',d=>[[loop([[-150,-20],[-70,-50],[20,-30],[60,0],[0,30],[-90,20]]),'#c4512c'],[loop([[20,70],[90,50],[140,80],[80,110],[30,104]]),'#c4512c'],[oval(70,-80,26,22),'#c4512c'],[oval(-60,90,18,15),'#c4512c'],[loop([[-70,-160],[0,-138],[70,-160],[40,-130],[-40,-128]]),'#fff3ea']]);
  A.rover=cut(150,110,[[P('M22 -14V-44'),'#8d97ad',{w:6}],[box(6,-56,36,20,5),'#ffffff'],[oval(32,-46,6),'#4aa8ff'],[P('M-30 -14V-24M-44 0L-62 20M44 2L58 20M0 2V20'),'#6d7690',{w:6}],[poly([[-68,-34],[2,-30],[-2,-20],[-66,-23]]),'#3e66c9'],[P('M-48 -33L-48 -22M-28 -32L-28 -21M-10 -31L-12 -21'),'#a9c1ff',{w:2.5}],[box(-46,-14,96,24,7),'#fdf3dc'],[box(-34,-7,20,10,2),'#ffb52e'],[P('M50 -4L70 -14L74 -2'),'#8d97ad',{w:5}]]);
  A.wheel=cut(34,34,[[oval(0,0,16),'#4b5068'],[P('M0 -12V12M-12 0H12M-8 -8L8 8M8 -8L-8 8'),'#c9d0e2',{w:3}]],2,3);
  A.dust=['#f0a27c','#d9d2c4','#ffffff'].map(c=>cut(34,28,[[oval(0,0,14,11,.14),c,{l:1.5}]],1.5,3));
  A.jupiter=globe(340,'#f0cfa0',d=>[[-300,60,'#d99a6c'],[-200,50,'#fbe6c4'],[-120,74,'#cf8456'],[-10,60,'#fbe6c4'],[70,84,'#d99a6c'],[190,54,'#fbe6c4'],[262,90,'#cf8456']].map(([y,h,c])=>[band(340,y,h,13),c]));
  A.spot=cut(180,120,[[oval(0,0,88,58,.03),'#e2543c'],[oval(0,0,60,38,.04),'#f07a55'],[P('M34 0C34 20 -34 22 -34 0C-34 -16 14 -16 14 0C14 8 -12 8 -12 0'),'#fff0dc',{w:6}]]);
  A.twist=cut(200,44,[[oval(0,0,98,20,.03),'#a8b4d4'],[P('M-70 -4Q0 14 74 -6'),'#e9eefb',{w:5}]],1.8,4);
  A.europa=globe(92,'#dcecf5',d=>[[loop([[-60,-60],[-20,-72],[6,-48],[-24,-26],[-58,-34]]),'#b9d9ec',{l:0}],[loop([[10,24],[56,10],[70,44],[30,66]]),'#b9d9ec',{l:0}],[P('M-92 -8L-54 -18L-30 -2L6 -14L34 6L92 -6M-30 -2L-44 34L-26 60L-34 92M34 6L26 -34L44 -60L38 -92M-44 34L-88 44M26 -34L-8 -58'),'#7fb2d6',{w:4}],[P('M6 -14L14 26L-2 52L12 92M14 26L52 44L88 34'),'#d08d78',{w:3}]]);
  A.drop=['#6cc5ff','#c9ecff'].map(c=>cut(24,30,[[P('M0 -14C5 -4 11 1 10 6C8 16 -8 16 -10 6C-11 1 -5 -4 0 -14Z'),c,{l:1.5}]],1.6,3));
  A.saturn=globe(235,'#f0c878',d=>[[-190,50,'#fae3ae'],[-90,44,'#dda553'],[0,40,'#fae3ae'],[90,56,'#dda553'],[180,60,'#fae3ae']].map(([y,h,c])=>[band(235,y,h),c,{l:1.5}]));
  A.rings=cut(960,270,[[ring(470,300,.27),'#c9a06a'],[ring(446,392,.27),'#f3dcae',{l:1.5}],[ring(366,330,.27),'#e58f6a',{l:1.5}]],1.4);
  A.surfer=cut(120,110,[[P('M-56 36Q0 52 58 28Q50 50 0 52Q-44 52 -56 36Z'),'#ff5b8a'],[P('M-10 18L-16 38M10 18L16 36M-16 12L-36 2M16 12L36 -2'),'#3aa65c',{w:7}],...alien(0,2,'#6fdc7f')]);
  A.titan=globe(105,'#e8a94a',d=>[[loop([[-70,-20],[-20,-44],[30,-20],[14,14],[-40,20]]),'#3f6f9c'],[loop([[20,40],[66,30],[60,64],[26,70]]),'#3f6f9c'],[band(105,-92,22),'#f6cd80',{l:0}]]);
  A.drone=cut(130,70,[[P('M-40 -14V-28M40 -14V-28M-26 16L-34 32H-14M26 16L34 32H14'),'#6d7690',{w:5}],[box(-46,-16,92,34,12),'#fdf3dc'],[oval(26,0,9),'#4aa8ff'],[box(-34,-8,30,14,3),'#ff8a3d']]);
  A.blade=cut(66,10,[[oval(0,0,32,4),'#8d97ad',{l:1}]],2,3);
  A.uranus=globe(185,'#8fe0e0',d=>[[band(185,-150,40),'#c3f3f0',{l:0}],[band(185,-20,30),'#73cfd4',{l:0}],[band(185,90,40),'#c3f3f0',{l:0}]]);
  A.hoop=cut(640,150,[[ring(312,282,.21),'#dfe9f5',{l:2}]],1.4,4);
  A.gem=['#7fe3ff','#ffa6e0','#fff0a0'].map(c=>cut(40,38,[[poly([[-18,-6],[-10,-17],[10,-17],[18,-6],[0,18]]),c,{l:2}],[P('M-18 -6H18M-7 -6L0 17L7 -6L0 -16Z'),'#ffffff',{w:2}]],1.7,3));
  A.neptune=globe(185,'#3a62d8',d=>[[band(185,-120,40),'#5b86f0',{l:0}],[oval(60,50,46,26),'#26449f'],[band(185,100,36),'#5b86f0',{l:0}]]);
  A.gust=cut(190,70,[[P('M-88 16H40C84 16 80 -30 48 -28C28 -26 30 -2 48 -4M-60 32H10'),'#d6e6ff',{w:9}]],1.6,3);
  A.kite=cut(90,110,[[poly([[0,-54],[36,-10],[0,46],[-36,-10]]),'#ff5b8a'],[poly([[0,-54],[36,-10],[0,-10]]),'#ffd23f'],[poly([[-36,-10],[0,-10],[0,46]]),'#5fd38a']]);
  A.flyer=cut(70,90,[[P('M-8 18L-12 38M8 18L12 38M14 8L30 -12M-14 8L-26 20'),'#6a4fb8',{w:7}],...alien(0,4,'#b08cf5')]);
  A.pluto=globe(90,'#d8b89a',d=>[[oval(-40,-44,20,15),'#b8926f'],[oval(50,-50,14,11),'#b8926f'],[oval(-56,36,16,12),'#b8926f']]);
  A.heart=cut(100,90,[[P('M0 42C-86 -14 -44 -66 0 -24C44 -66 86 -14 0 42Z'),'#fff1ea']]);
  A.snowman=cut(80,120,[[P('M-18 0L-38 -14M18 0L38 -14'),'#8a5a35',{w:5}],[oval(0,34,28,24),'#ffffff'],[oval(0,0,20,18),'#ffffff'],[oval(0,-28,15,14),'#ffffff'],[P('M-18 -40H18M-11 -42V-58H11V-42Z'),'#3a3d5c',{w:6}],[P('M-20 -14Q0 -6 20 -14'),'#ff5b4d',{w:8}],[oval(-5,-31,2),'#222222',{l:0}],[oval(5,-31,2),'#222222',{l:0}],[poly([[0,-28],[17,-24],[0,-22]]),'#ff8a2e',{l:1}]]);
  A.flake=cut(26,26,[[P('M0 -11V11M-10 -5.5L10 5.5M-10 5.5L10 -5.5'),'#bfe6ff',{w:4}]],1.6,2);
  // the others out there
  const wing=x=>[[box(x,-66,56,132,3),'#3e66c9'],[P(`M${x+28} -62V62M${x+4} -33H${x+52}M${x+4} 0H${x+52}M${x+4} 33H${x+52}`),'#a9c1ff',{w:3}]];
  A.station=cut(470,210,[[P('M-226 0H226'),'#8d97ad',{w:12}],...wing(-230),...wing(-164),...wing(108),...wing(174),[box(-96,-26,192,52,20),'#fdf3dc'],[box(-30,-92,60,184,20),'#ffffff'],[box(-30,-60,60,12,1),'#ff5b4d',{l:1.5}],[box(-30,56,60,12,1),'#ff5b4d',{l:1.5}],[oval(-62,0,15),'#9fe0ff'],[oval(62,0,15),'#9fe0ff'],[oval(0,-4,22),'#9fe0ff'],...suit(0,2,.5).slice(4)]);
  A.arm=cut(20,54,[[P('M0 22V-12'),'#eef2f9',{w:12}],[oval(0,-18,8),'#ff8a3d',{l:2}]],2,3);
  const ship=(c,al)=>cut(190,130,[[P('M-46 0C-50 -66 50 -66 46 0Z'),'#c6f0ff'],...alien(0,-14,al),[P('M-92 14Q-60 -14 0 -14Q60 -14 92 14Q50 44 0 44Q-50 44 -92 14Z'),c],...[-56,-19,19,56].map(x=>[oval(x,15-abs(x)*.04,8),'#ffe27a']),[P('M-30 44L-38 58M30 44L38 58'),'#8d97ad',{w:7}]]);
  A.ufo=[ship('#b58cf0','#7fe08a'),ship('#ff8fb8','#8fc7ff'),ship('#4fc9b0','#ffb35c')];
  A.sat=cut(250,120,[[P('M-110 0H110M0 -26V-46'),'#8d97ad',{w:7}],...[-120,56].flatMap(x=>[[box(x,-30,64,60,3),'#3e66c9'],[P(`M${x+21} -27V27M${x+43} -27V27M${x+3} 0H${x+61}`),'#a9c1ff',{w:3}]]),[box(-30,-28,60,56,8),'#ffc93c'],[P('M-22 -58Q0 -34 22 -58Z'),'#ffffff'],[oval(-9,-6,3.5),'#222222',{l:0}],[oval(9,-6,3.5),'#222222',{l:0}],[P('M-9 6Q0 15 9 6'),'#5b3d10',{w:3}]]);
  A.scope=cut(250,150,[[box(-46,28,60,40,3),'#3e66c9'],[box(-46,-68,60,40,3),'#3e66c9'],[P('M-16 -28V28'),'#8d97ad',{w:8}],[box(-104,-30,170,60,10),'#dfe6f2'],[box(-30,-30,16,60,1),'#ff8a3d',{l:1.5}],[poly([[66,-32],[110,-50],[110,50],[66,32]]),'#fdf3dc'],[oval(110,0,9,44),'#2d2f45']]);
  A.probe=cut(230,130,[[P('M0 0L104 34M0 0L-100 40'),'#8d97ad',{w:6}],[oval(-100,40,9),'#ffc93c'],[box(-24,-8,48,30,4),'#ffc93c'],[P('M-62 -34Q0 26 62 -34Q0 -56 -62 -34Z'),'#ffffff'],[P('M0 -30V-54'),'#6d7690',{w:5}],[oval(0,-54,6),'#ff5b4d']]);
  A.walker=cut(110,110,suit(4,-4,1.05,true));
  A.comet=cut(110,110,[[poly(round_(11,a=>[cos(a)*rr(42,52),sin(a)*rr(42,52)])),'#bfe6ff'],[oval(-16,-16,11),'#8fc3e0'],[oval(18,14,14),'#8fc3e0'],[oval(20,-20,6),'#8fc3e0'],[oval(-20,18,5),'#8fc3e0']]);
  A.rock=[0,1,2,3].map(i=>{const r=30+i*9;return cut(r*2.4,r*2.4,[[poly(round_(8+i,a=>[cos(a)*r*rr(.8,1.15),sin(a)*r*rr(.8,1.15)])),['#a08a7a','#8c7f8f','#b09070','#96877c'][i]],[oval(-r*.3,-r*.2,r*.22),'#6f6058',{l:1.5}],[oval(r*.3,r*.3,r*.16),'#6f6058',{l:1.5}]])});
  const bubble=P('M-34 -40H34Q48 -40 48 -26V12Q48 26 34 26H4L-14 46L-14 26H-34Q-48 26 -48 12V-26Q-48 -40 -34 -40Z'),say=(p,c)=>cut(100,92,[[bubble,'#ffffff'],[p,c]]),low=(p,k=1)=>{const q=new Path2D();q.addPath(p,new DOMMatrix().translate(0,-6).scale(k));return q};
  A.says={heart:say(low(P(HEART),1.1),'#ff5b6e'),star:say(low(star(25)),'#ffc93c'),note:say(P('M-14 14A9 7 0 1 1 -6 6V-30L20 -34V6A9 7 0 1 1 12 -2V-22L2 -20V10A9 7 0 0 1 -14 14Z'),'#8e5be0')};
  // the sky
  A.stars=[[12,'#fff3b8'],[18,'#ffd96a'],[9,'#ffffff'],[25,'#ffc93c'],[7,'#bfe0ff']].map(([r,c])=>cut(r*2,r*2,[[star(r),c,{l:1.5}]],2,2.5));
  A.gold=cut(64,64,[[star(30),'#ffc93c']]);
  A.sky=[['#2e2a6e','#6a62b8'],['#253a7c','#5f7fc4'],['#43246b','#8a5cb8'],['#1f4a72','#5a97b8']].map(([c,e],i)=>cut(900,420,[[loop(round_(26,(a,j)=>[cos(a)*(360+rr(-50,60)),sin(a)*(130+rr(-30,50))])),c,{l:0}]],.8,5,e));
  A.badge=cut(128,104,[[poly([[62,0],[34,-26],[34,26]]),'#ffc93c'],[oval(-10,0,42),'#fff3cf']]);
  A.dot=cut(18,18,[[oval(0,0,8),'#ffc93c',{l:1}]],2,2);
  A.paper=['#ff5b8a','#ffd23f','#5fd38a','#4aa8ff','#b58cf0'].map(c=>cut(22,14,[[box(-10,-6,20,12,1),c,{l:0}]],1.5,1));
}

/* ---------- the places ---------- */
/* o: how far from the ground the rocket circles; d(c, s, t, dt, k): draws it at 0,0, with k = 1 just after it was asked to show its trick, then down to 0 */
const inside=(c,R,fn)=>{c.save();c.beginPath();c.arc(0,0,R,0,TAU);c.clip();fn();c.restore()};
const drift=(c,a,R,t,n,v,y)=>inside(c,R,()=>{for(let i=0;i<n;i++)put(c,a,mod(t*v*(1+i%2*.4)+i*R*2.9/n,R*2.9)-R*1.45,y(i)*R,0,1,1,.6)});
const STOPS=[
{n:'Sun',say:'Hot flames jump up high!',x:0,y:0,R:400,o:200,d(c,s,t,dt,k){
  put(c,art.rays[0],0,0,t*.05);put(c,art.rays[1],0,0,-t*.04,1,1,.6);
  for(let i=0;i<6;i++){const g=max(0,.35+.4*sin(t*.9+i*2.1)+k*.8);if(g>.05)onRim(c,s.R,i*1.047+.4,0,()=>put(c,art.arch,0,30-80*g,0,.6+g*.35,g,.6))}
  put(c,art.sun);put(c,art.shades,0,-60+sin(t*1.3)*5,sin(t*.8)*.03);
  jet(s,dt,.6+40*k,some(0,TAU),0,()=>[some(180,330),some(-.4,.4),art.spark[floor(some(0,3))],some(.9,1.7),260])}},
{n:'Mercury',say:'Watch out, falling rocks!',x:1250,y:-420,R:100,o:120,d(c,s,t,dt,k){
  const q=t/(k>0?1.1:2.4)+.3,n=floor(q),p=q%1,a=((n*2.4)%2.4)-1.2+sin(n*7)*.6,down=.55;
  if(p<down)onRim(c,s.R,a,14+300*(1-p/down),()=>put(c,art.meteor,0,0,Math.PI/2,.8));
  if(p>=down&&s.hit!==n){s.hit=n;jet(s,1,12,a,0,()=>[some(60,190),some(-1.2,1.2),art.dust[1],some(.5,1),200],true);if(dt&&near(s))playNote(41)}
  put(c,art.mercury)}},
{n:'Venus',say:'A volcano goes boom!',x:2250,y:480,R:170,o:150,d(c,s,t,dt,k){
  onRim(c,s.R,.3,0,()=>put(c,art.volcano,0,-46-k*4*sin(t*40),0,1,1+k*.06*sin(t*30)));put(c,art.venus);drift(c,art.haze,s.R,t,3,16,i=>[-.45,.15,.62][i]);
  jet(s,dt,3+45*k,.3,96,()=>[some(140,260+k*130),some(-.35,.35),art.spark[floor(some(0,2))],some(1,1.8),330]);jet(s,dt,.9,.3,104,()=>[some(30,50),some(-.3,.3),art.smoke,2.6,0])}},
{n:'Earth',say:'Our home! Can you see the whale?',x:3400,y:-480,R:190,o:140,d(c,s,t,dt,k){
  const T=k>0?1.5:4,q=t/T,p=q%1*T/1.4,n=floor(q);
  if(p<1)onRim(c,s.R,-.75+p*.34+n%3*.75,sin(p*Math.PI)*105-52,()=>put(c,art.whale,0,0,-.7+p*1.5,.85));
  put(c,art.earth);drift(c,art.white,s.R,t,3,20,i=>[-.35,.3,.7][i]);if(p<.12||p>.9&&p<1)jet(s,dt,40,-.75+p*.34+n%3*.75,0,()=>[some(90,170),some(-.5,.5),art.drop[0],.8,330]);
  s.fly=(s.fly||0)+dt*(.32+k*.9);onRim(c,s.R,s.fly,52+sin(t*2)*6,()=>put(c,art.plane,0,0,0,.72))}},
{n:'Moon',say:'Boing! An astronaut is jumping.',x:4060,y:-1010,R:92,o:135,d(c,s,t,dt,k){
  onRim(c,s.R,-.75,38,()=>put(c,art.flag,0,0,sin(t*2)*.04,.8));put(c,art.moon);
  s.walk=(s.walk||0)+dt*.22;const h=abs(sin(t*2.1));onRim(c,s.R,sin(s.walk)*1.1+.55,28+h*(26+60*k),()=>put(c,art.astro,0,0,sin(t*2.1)*.14+k*k*TAU,.72))}},
{n:'Mars',say:'A little rover drives around.',x:4760,y:430,R:155,o:145,d(c,s,t,dt,k){
  put(c,art.mars);const v=.16+k*.85;s.drive=(s.drive||0)+dt*v;
  onRim(c,s.R,s.drive,42+abs(sin(t*9))*(1+5*k),()=>{put(c,art.rover,0,0,sin(t*7)*.03,.82);for(const x of[-52,0,48])put(c,art.wheel,x*.82,19,s.drive*12,.82,.82,.3)});
  jet(s,dt,3+24*k,s.drive-.36,4,()=>[some(20,60),some(-1,-.2),art.dust[0],some(.4,.9),60])}},
{n:'Jupiter',say:'Whoosh! A giant tornado.',x:6800,y:-480,R:340,o:215,d(c,s,t,dt,k){
  const twister=(a,z)=>onRim(c,s.R,a,-8,()=>{for(let i=0;i<8;i++){const w=(.14+i*.085)*z;put(c,art.twist,sin(t*(4+3*k)+i*.75)*(3+i*2.4),-i*21*z,sin(t*3+i)*.06,w*(1+.12*sin(t*9+i*2)),w*.6+.32,.5)}});
  twister(sin(t*.23)*.7+.1,1+k*.25);twister(sin(t*.17+2)*.5+2.3,.7+k*.2);put(c,art.jupiter);
  inside(c,s.R,()=>put(c,art.spot,110+sin(t*.4)*12,115,sin(t*.9)*.12,1+.05*sin(t*2)+k*.12,1+.05*cos(t*2)+k*.12,.6));
  jet(s,dt,2+14*k,sin(t*.23)*.7+.1,some(20,140),()=>[some(40,120),some(-1.5,1.5),art.dust[1],some(.5,1),0])}},
{n:'Europa',say:'Water sprays out of the ice!',x:7620,y:-1050,R:92,o:135,d(c,s,t,dt,k){
  put(c,art.europa);[-.5,.7,2.6].forEach((a,i)=>{if(k>0||sin(t*1.3+i*2.1)>-.1)jet(s,dt,7+22*k,a,0,()=>[some(130,190+k*110),some(-.2,.2),art.drop[floor(some(0,2))],some(.9,1.4),260])})}},
{n:'Saturn',say:'Somebody surfs on the rings!',x:8050,y:830,R:235,o:285,d(c,s,t,dt,k){
  const T=-.24,b=t*.75,back=sin(b)<0,rider=()=>put(c,art.surfer,cos(b)*400,sin(b)*108-40-abs(sin(k*Math.PI*3))*110*k,sin(t*3)*.1+k*k*TAU*(k<1),(cos(b+Math.PI/2)>0?1:-1)*(.85+.2*sin(b)),.85+.2*sin(b));
  c.save();c.rotate(T);put(c,art.rings);if(back)rider();c.restore();put(c,art.saturn);
  c.save();c.rotate(T);c.save();c.beginPath();c.rect(-600,2,1200,400);c.clip();put(c,art.rings,0,0,0,1,1,.8);c.restore();if(!back)rider();c.restore()}},
{n:'Titan',say:'A drone looks for a place to land.',x:7120,y:1430,R:105,o:140,d(c,s,t,dt,k){
  put(c,art.titan);onRim(c,s.R,sin(t*.4)*1.1,46+22*sin(t*1.7)+42*abs(sin(k*Math.PI*2)),()=>{const r=sin(t*1.1)*.14;for(const x of[-40,40])put(c,art.blade,x*.8,-24-x*.8*-r,r,.35+.65*abs(sin(t*23+x)),1,.4);put(c,art.drone,0,0,r,.8)})}},
{n:'Uranus',say:'It is raining diamonds!',x:5900,y:1950,R:185,o:185,d(c,s,t,dt,k){
  c.save();c.rotate(1.35);put(c,art.hoop);c.restore();put(c,art.uranus,0,0,sin(t*.3)*.1);c.save();c.rotate(1.35);c.beginPath();c.rect(-400,2,800,200);c.clip();put(c,art.hoop,0,0,0,1,1,.6);c.restore();
  jet(s,dt,5+26*k,some(-1.3,1.3),some(150,230),()=>[-20,0,art.gem[floor(some(0,3))],3,170])}},
{n:'Neptune',say:'So windy! Hold on to the kite.',x:4350,y:2080,R:185,o:190,d(c,s,t,dt,k){
  const w=1+k*2,x=70+sin(t*1.7)*18+k*20,y=-118+sin(t*2.3)*16*w;
  onRim(c,s.R,.15,34,()=>{c.strokeStyle='#fffaf0';c.lineWidth=2.5;c.beginPath();c.moveTo(24,-8);c.quadraticCurveTo(60,-20,x,y+36);c.stroke();put(c,art.flyer,0,0,.06*sin(t*3),.85);put(c,art.kite,x,y,.35+sin(t*2.6)*.2*w,.8);
    c.lineWidth=5;c.lineCap='round';for(let i=0;i<4;i++){c.strokeStyle=['#ff5b8a','#ffd23f','#5fd38a','#4aa8ff'][i];c.beginPath();c.moveTo(x-10+i*13,y+38+sin(t*6+i)*7);c.lineTo(x+1+i*13,y+38+sin(t*6+i+1)*7);c.stroke()}});
  put(c,art.neptune);drift(c,art.gust,s.R,t,4,70,i=>[-.6,-.1,.32,.7][i]);
  if(k>0)drift(c,art.gust,s.R,t+3,3,240,i=>[-.35,.1,.55][i])}},
{n:'Pluto',say:'Small, cold, and it has a heart.',x:2650,y:1830,R:90,o:140,d(c,s,t,dt,k){
  onRim(c,s.R,-.55,42,()=>put(c,art.snowman,0,0,sin(t*2)*(.04+k*.25),.75));put(c,art.pluto);put(c,art.heart,8,14,-.12,(1+.05*sin(t*4)+k*.25*abs(sin(t*6)))*.95,undefined,.5);
  jet(s,dt,5+22*k,some(-1.4,1.4),some(110,170),()=>[-some(20,40),some(-.5,.5),art.flake,4,6])}}];
const LAST=STOPS.length;

/* The others met on the way: they turn around like a sheet of paper and say hello when the rocket or a finger comes near */
const FOLK=[
  {a:()=>art.station,x:2780,y:-1080,r:210,say:'heart',tune:[67,72,76],slow:1,more(c,t){put(c,art.arm,33,-22,.5+sin(t*5)*.45,.8,.8,.4)}},
  {a:()=>art.ufo[0],x:1750,y:-60,r:90,say:'star',tune:[76,79,83],fly:[260,110,.5]},{a:()=>art.ufo[1],x:5450,y:1120,r:90,say:'note',tune:[72,79,76],fly:[240,150,.42]},{a:()=>art.ufo[2],x:7500,y:220,r:90,say:'heart',tune:[79,74,79],fly:[180,120,.6]},{a:()=>art.ufo[0],x:3450,y:1180,r:90,say:'note',tune:[74,78,81],fly:[300,130,.45]},
  {a:()=>art.sat,x:4120,y:-180,r:100,say:'note',tune:[88,88,91],turn:.12},{a:()=>art.sat,x:900,y:560,r:100,say:'star',tune:[86,86,89],turn:-.1},{a:()=>art.sat,x:6750,y:560,r:100,say:'heart',tune:[84,84,88],turn:.1},
  {a:()=>art.scope,x:2050,y:1250,r:110,say:'star',tune:[64,71,76],turn:.05},{a:()=>art.probe,x:3500,y:2480,r:100,say:'note',tune:[69,76,81],turn:-.06},
  {a:()=>art.walker,x:4900,y:-560,r:60,say:'heart',tune:[65,69,72],fly:[120,90,.4],turn:.2},{a:()=>art.walker,x:5150,y:2420,r:60,say:'star',tune:[65,72,77],fly:[150,80,.35],turn:-.15},
  {a:()=>art.comet,r:60,say:'star',tune:[84,79,76,72],path:[9400,-1700,-1300,900,30]},{a:()=>art.comet,r:60,say:'star',tune:[72,76,79,84],path:[-1200,2500,9400,1000,36]}];
const at=(f,t)=>{if(f.path){const[x,y,X,Y,T]=f.path,p=(t/T+.35)%1;return[x+(X-x)*p,y+(Y-y)*p+sin(p*9)*90]}const[a,b,v]=f.fly||[10,14,.7];return[f.x+sin(t*v)*a,f.y+sin(t*v*1.7)*b]};
let rocks=[];
const makeRocks=()=>[...Array(24)].map((_,i)=>{const x=5480+rr(-330,330)+sin(i*.5)*110,y=-1250+i*95;return{x,y,hx:x,hy:y,vx:0,vy:0,i:i%4,r:30+i%4*9,a:rr(0,6),w:rr(-.4,.4)}});

/* ---------- the trip ---------- */
let g=null,raf=0,last=0,bits=[],finger=null;   // g: {x, y, vx, vy, ang, flip, at: stop it circles, turn, since, lock: stop it just left, seen, aim, map: 0..1, wide: the map is open, cx, cy, z, t, moved}
const seenAll=()=>g.seen.length>=LAST,near=s=>g&&g.at===s;
/* Throws bits off a planet: rate per second from angle a and height h; make gives [speed, direction off straight up, cutout, seconds, pull back down] */
function jet(s,dt,rate,a,h,make,now){
  if(!dt||bits.length>260)return;let n=rate*dt;n=floor(n)+(Math.random()<n%1);
  while(n-->0){const[v,b,art,life,pull]=make(),x=sin(a),y=-cos(a);bits.push({x:s.x+x*(s.R+h),y:s.y+y*(s.R+h),vx:sin(a+b)*v,vy:-cos(a+b)*v,art,life,full:life,pull,s,rot:some(0,6),w:some(-3,3),z:some(.6,1.1)})}
}
const goal=()=>g.aim??STOPS.findIndex((s,i)=>!g.seen.includes(i));
const size=()=>[spaceCv.clientWidth,spaceCv.clientHeight];
const toWorld=(x,y)=>{const[w,h]=size();return[(x-w/2)/g.z+g.cx,(y-h/2)/g.z+g.cy]};
const tune=(notes,gap=110)=>notes.forEach((m,i)=>setTimeout(()=>{if(cur==='space')playNote(m)},i*gap));
function trick(s){s.b=g.t}
function hello(f){if(g.t-(f.hi??-9)<3)return;f.hi=g.t;tune(f.tune)}
function arrive(s){
  const i=STOPS.indexOf(s),first=!g.seen.includes(i);g.at=s;g.since=0;g.turn=((g.x-s.x)*g.vy-(g.y-s.y)*g.vx)<0?-1:1;if(g.aim===i)g.aim=null;trick(s);
  if(finger){finger.sx=finger.x;finger.sy=finger.y;finger.old=true}
  $('#spaceName').innerHTML=`<b>${s.n}</b><span>${s.say}</span>`;$('#spaceName').classList.add('on');
  if(first){g.seen.push(i);party(26);tune([60,64,67,72])}else tune([67,72]);
  store.set('space',{seen:g.seen,at:i});
  if(first&&seenAll()){party(140);tune([72,76,79,84,79,84],170);saveArt(c=>picture(c))}
}
function leave(){const s=g.at,a=atan2(g.y-s.y,g.x-s.x);g.at=null;g.lock=s;g.vx=cos(a)*160;g.vy=sin(a)*160;$('#spaceName').classList.remove('on')}
function party(n){for(let i=0;i<n;i++){const a=some(0,TAU),v=some(80,420);bits.push({x:g.x,y:g.y,vx:cos(a)*v,vy:sin(a)*v,art:art.paper[i%5],life:some(1.2,2.6),full:2.6,pull:0,rot:a,w:some(-7,7),z:some(.8,1.4),drag:1.6})}}
function pull(){   // where the finger wants the rocket to go: direction and strength
  if(!finger||g.wide)return null;const[x,y]=toWorld(finger.x,finger.y),d=hypot(x-g.x,y-g.y);return d<34?null:[atan2(y-g.y,x-g.x),clamp(d/230,.35,1)];
}
function step(dt){
  g.t+=dt;const p=pull();
  if(g.at){const s=g.at,r=s.R+s.o;g.since+=dt;
    const a=atan2(g.y-s.y,g.x-s.x)+g.turn*dt*150/r,q=r+sin(g.t*1.5)*5,k=ease(5,dt),x=s.x+cos(a)*q,y=s.y+sin(a)*q,h=a+g.turn*Math.PI/2;
    g.x+=(x-g.x)*min(1,k*2);g.y+=(y-g.y)*min(1,k*2);turnTo(h,3.5*dt);
    if(finger&&!g.wide){const far=hypot(finger.x-finger.sx,finger.y-finger.sy),out=()=>{const[X,Y]=toWorld(finger.x,finger.y);return hypot(X-s.x,Y-s.y)>s.R+20};
      if(finger.old?g.since>1.2&&far>60:far>16||performance.now()-finger.t>350&&out())leave()}
  }else{
    if(p){g.moved=true;turnTo(p[0],(2.5+p[1]*3)*dt);const v=SPEED*p[1],k=ease(2.6,dt);g.vx+=(cos(g.ang)*v-g.vx)*k;g.vy+=(sin(g.ang)*v-g.vy)*k}
    else{const k=Math.exp(-dt*1.3);g.vx*=k;g.vy*=k}
    g.x+=g.vx*dt;g.y+=g.vy*dt;
    if(g.lock&&hypot(g.x-g.lock.x,g.y-g.lock.y)>g.lock.R+g.lock.o+70)g.lock=null;
    for(const s of STOPS){const dx=g.x-s.x,dy=g.y-s.y,d=hypot(dx,dy)||1,R=s.R+70;
      if(s!==g.lock){if(d<s.R+s.o){arrive(s);break}}
      else if(d<R){const nx=dx/d,ny=dy/d,i=g.vx*nx+g.vy*ny,side=(g.vx*-ny+g.vy*nx)<0?-1:1;g.x=s.x+nx*R;g.y=s.y+ny*R;if(i<0){g.vx+=-i*nx-ny*side*-i*dt*9;g.vy+=-i*ny+nx*side*-i*dt*9}}}   // it slides around the planet it leaves
    for(const o of rocks){const dx=o.x-g.x,dy=o.y-g.y,d=hypot(dx,dy)||1;if(d<o.r+42){const v=hypot(g.vx,g.vy);o.vx+=dx/d*(90+v*.8);o.vy+=dy/d*(90+v*.8);o.w=some(-4,4);o.x=g.x+dx/d*(o.r+43);o.y=g.y+dy/d*(o.r+43);g.vx*=.94;g.vy*=.94;if(g.t-(g.bump||0)>.15){g.bump=g.t;playNote(43+o.i*3)}}}
    // the edge of the sky is soft: the rocket is carried back in
    const ex=clamp(g.x,-900,9000)-g.x,ey=clamp(g.y,-1700,2900)-g.y;g.vx+=ex*dt*6;g.vy+=ey*dt*6;
  }
  const f=cos(g.ang)>=0?1:-1;g.flip+=clamp(f-g.flip,-dt*6,dt*6);
  for(const o of rocks){o.vx+=(o.hx-o.x)*dt*.5;o.vy+=(o.hy-o.y)*dt*.5;const k=Math.exp(-dt*.9);o.vx*=k;o.vy*=k;o.x+=o.vx*dt;o.y+=o.vy*dt;o.a+=o.w*dt}
  for(const f of FOLK){const[x,y]=at(f,g.t),d=hypot(x-g.x,y-g.y);if(d<f.r+150){if(!f.met){f.met=true;hello(f)}}else if(d>f.r+320)f.met=false}
  bits=bits.filter(b=>{b.life-=dt;if(b.pull){const dx=b.s.x-b.x,dy=b.s.y-b.y,d=hypot(dx,dy);if(d<b.s.R&&b.full-b.life>.15)return false;b.vx+=dx/d*b.pull*dt;b.vy+=dy/d*b.pull*dt}if(b.drag){const k=Math.exp(-dt*b.drag);b.vx*=k;b.vy=b.vy*k+60*dt}b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.w*dt;return b.life>0});
  // the camera
  const[w,h]=size(),m=min(w,h),s=g.at,all=min(w/9700,h/4900);g.map+=((g.wide?1:0)-g.map)*ease(6,dt);
  const near=s?min(w,h-70)/(2*(s.R+s.o+70)):m/760,look=.4,tx=s?s.x:g.x+g.vx*look,ty=s?s.y-34/g.z:g.y+g.vy*look;
  if(g.wide){const k=ease(6,dt);g.z+=(all-g.z)*k;g.cx+=(4050-g.cx)*k;g.cy+=(560-g.cy)*k}else{const k=ease(s?2.6:3.4,dt);g.z+=(near-g.z)*k;g.cx+=(tx-g.cx)*k;g.cy+=(ty-g.cy)*k}
}
function turnTo(a,k){const d=mod(a-g.ang+Math.PI,TAU)-Math.PI;g.ang+=clamp(d,-k*1.4,k*1.4)}

/* ---------- drawing ---------- */
const FAR=[...Array(9)].map((_,i)=>[mod(i*977,2400),mod(i*613,1500),i%4,mod(i*5,7)*.2-.6]),SPARKLE=[...Array(70)].map((_,i)=>[mod(i*761.3,2000),mod(i*431.7,1400),i%5,.35+i%3*.14]);
function sky(c,w,h,cx,cy,t){
  c.fillStyle='#1b2050';c.fillRect(0,0,w,h);
  const tile=(x,y,p,W,H,m)=>[mod(x-cx*p,max(W,w+m*2))-m,mod(y-cy*p,max(H,h+m*2))-m];
  for(const[x,y,i,r]of FAR){const[X,Y]=tile(x,y,.12,2400,1500,480);put(c,art.sky[i],X,Y,r,1,1,1.4)}
  const G=c.createPattern(grain,'repeat'),ox=mod(-cx*.12,256),oy=mod(-cy*.12,256);c.save();c.translate(ox-256,oy-256);c.fillStyle=G;c.fillRect(0,0,w+512,h+512);c.restore();
  for(const[x,y,i,p]of SPARKLE){const[X,Y]=tile(x,y,p*.6,2000,1400,40);if(X<w+30&&Y<h+30)put(c,art.stars[i],X,Y,sin(t*.8+x)*.25,.75+p*.5,undefined,.45)}
}
let thread;
function scene(c,w,h,v,dt){   // v: {cx, cy, z, map}
  const{t}=g,big=s=>1+(max(1,min(w,h)*.045/(s.R*v.z))-1)*v.map;
  sky(c,w,h,v.cx,v.cy,t);c.save();c.translate(w/2,h/2);c.scale(v.z,v.z);c.translate(-v.cx,-v.cy);
  const X=w/2/v.z,Y=h/2/v.z,sees=(x,y,r)=>abs(x-v.cx)<X+r&&abs(y-v.cy)<Y+r;
  // a thread sewn into the sky shows the way
  c.strokeStyle='rgba(255,240,200,.5)';c.lineCap='round';c.lineWidth=max(5,2/v.z);c.setLineDash([max(26,7/v.z),max(24,7/v.z)]);c.stroke(thread);c.setLineDash([]);
  for(const f of FOLK){const[x,y]=at(f,t);if(!sees(x,y,520))continue;const e=t-(f.hi??-9),a=f.a(),flip=e<.9?cos(e/.9*TAU):1,z=(1+v.map*.8);
    if(f.path){const b=.05,[x2,y2]=at(f,t+b),[p,q]=[atan2(y2-y,x2-x),['#bfe6ff','#ffffff','#7fc4ff','#ffd9f0']];c.save();c.translate(x,y);c.rotate(p);
      q.forEach((col,i)=>{const o=(i-1.5)*22,L=300+i%2*110,rib=(d,k)=>{c.fillStyle=k;c.beginPath();for(let j=0;j<=10;j++)c.lineTo(-j/10*L+d,o*(1+j*.05)-13*(1-j/13)+sin(t*5-j*.7+i)*j*1.7+d);for(let j=10;j>=0;j--)c.lineTo(-j/10*L-(j===10?i%2*0:0)+d,o*(1+j*.05)+13*(1-j/13)+sin(t*5-j*.7+i)*j*1.7+d);c.fill()};rib(8,'rgba(6,8,24,.28)');rib(0,col)});
      c.restore();put(c,a,x,y,t,1)}
    else{c.save();c.translate(x,y);c.scale(z,z);const r=(f.turn?sin(t*abs(f.turn)*4)*f.turn*3:0)+(f.fly?cos(t*f.fly[2])*.14:0);put(c,a,0,0,r,abs(flip)<.06?.06:flip,1,1.3);if(e>.9||e<.2)f.more?.(c,t);c.restore()}
    if(e<2.6&&v.map<.1){const k=min(1,e*5,(2.6-e)*5);put(c,art.says[f.say],clamp(x+a.W*.3,v.cx-X+60,v.cx+X-60),max(y-a.H/2-36,v.cy-Y+70)+sin(t*4)*4,sin(t*3)*.06,k*1.05)}}
  STOPS.forEach((s,i)=>{const m=big(s);if(!sees(s.x,s.y,s.R*m+s.o+260))return;const k=s.b==null?0:clamp(1-(t-s.b)/3.4,0,1);c.save();c.translate(s.x,s.y);c.scale(m,m);s.d(c,s,t,dt,k);c.restore()});
  if(v.map<.5)for(const b of bits)if(sees(b.x,b.y,60)){c.globalAlpha=min(1,b.life*4);put(c,b.art,b.x,b.y,b.pull&&b.art===art.meteor?0:b.rot,b.z,b.drag?b.z*cos(b.rot*2):b.z,.5);c.globalAlpha=1}
  for(const o of rocks)if(sees(o.x,o.y,90))put(c,art.rock[o.i],o.x,o.y,o.a);
  if(v.map>.02)STOPS.forEach((s,i)=>{if(g.seen.includes(i)){const m=big(s),q=v.map*min(w,h)*.05/64/v.z;put(c,art.gold,s.x+s.R*m*.75,s.y-s.R*m*.75,.15,q)}});
  if(v.rocket!==false)rocket(c,1+v.map*(max(1,min(w,h)*.085/(150*v.z))-1),v);
  c.restore();
}
function rocket(c,z,v){
  const{t}=g,p=!g.at&&pull();
  if(p&&v.map<.1){const[X,Y]=toWorld(finger.x,finger.y),d=hypot(X-g.x,Y-g.y);for(let q=110+mod(t*90,42);q<d-10;q+=42)put(c,art.dot,g.x+(X-g.x)*q/d,g.y+(Y-g.y)*q/d,0,1,1,.5)}   // dots lead to the finger
  const v0=g.at?.45:p?p[1]+.25:min(.6,hypot(g.vx,g.vy)/SPEED);c.save();c.translate(g.x,g.y);c.scale(z,z);
  const a=g.ang+sin(t*2.2)*.03,f=abs(g.flip)<.08?.08:g.flip,back=(x,k)=>[cos(a)*x,sin(a)*x];
  if(v0>.05)art.fire.forEach((s,i)=>{const L=(v0*1.25+.12*sin(t*31+i*2))*(1-i*.12);put(c,s,...back(-60-s.W*.42*L),a,max(.1,L),.85+.12*sin(t*24+i),.8)});
  put(c,g.ship,0,sin(t*2)*2,a,1,f,1.6);c.restore();
}
function pointer(c,w,h){   // a paper sign at the edge of the screen shows where the next planet is
  const i=goal();if(i<0||g.at||g.map>.1)return;const s=STOPS[i],x=(s.x-g.cx)*g.z,y=(s.y-g.cy)*g.z,m=min(w,h);if(abs(x)<w/2-s.R*g.z*.3&&abs(y)<h/2-s.R*g.z*.3)return;
  const a=atan2(y,x),k=clamp(m/620,.72,1.35),r=74*k,X=w/2+cos(a)*(w/2-r),Y=h/2+sin(a)*(h/2-r),b=1+.05*sin(g.t*4),D=art[s.n.toLowerCase()],q=62*k/D.W;
  put(c,art.badge,X,Y,a,k*b);put(c,D,X-cos(a)*10*k,Y-sin(a)*10*k,0,q*b,undefined,.4);
}
function teach(c,w,h){   // the very first time, a hand shows how to steer
  if(g.moved||g.at||g.wide||finger)return;const p=mod(g.t/2.2,1),s=STOPS[max(0,goal())],a=atan2(s.y-g.y,s.x-g.x),d=min(w,h)*.3*min(1,p*1.4);
  c.save();c.globalAlpha=min(1,p*6,(1-p)*6);c.font=`${min(w,h)*.13}px system-ui`;c.textAlign='center';c.textBaseline='top';c.fillText('👆',w/2+(g.x-g.cx)*g.z+cos(a)*d,h/2+(g.y-g.cy)*g.z+sin(a)*d);c.restore();
}
function picture(c){scene(c,W,H,{cx:4050,cy:560,z:min(W/9700,H/4900),map:1},0)}   // the whole trip, for My Art
function paint(dt){
  const[w,h]=size(),D=min(2,devicePixelRatio||1),c=spaceCv.getContext('2d');if(!w)return;
  if(spaceCv.width!==round(w*D)||spaceCv.height!==round(h*D)){spaceCv.width=round(w*D);spaceCv.height=round(h*D)}
  c.setTransform(D,0,0,D,0,0);scene(c,w,h,g,dt);pointer(c,w,h);teach(c,w,h);
}
function frame(now){
  raf=0;if(cur!=='space'){hiss(false);finger=null;return}
  const dt=min(.05,(now-last)/1000);last=now;step(dt);hiss(!g.at&&pull()?'sponge':false);paint(dt);raf=requestAnimationFrame(frame);
}

/* ---------- the finger ---------- */
const where=e=>{const r=spaceCv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
spaceCv.addEventListener('pointerdown',e=>{e.preventDefault();if(finger)return;wakeAudio();try{spaceCv.setPointerCapture(e.pointerId)}catch(x){}const[x,y]=where(e);finger={id:e.pointerId,x,y,sx:x,sy:y,t:performance.now()}});
spaceCv.addEventListener('pointermove',e=>{if(finger?.id===e.pointerId)[finger.x,finger.y]=where(e)});
for(const n of['pointerup','pointercancel'])spaceCv.addEventListener(n,e=>{
  if(finger?.id!==e.pointerId)return;const f=finger;finger=null;if(n==='pointercancel'||hypot(f.x-f.sx,f.y-f.sy)>16||f.old||performance.now()-f.t>450&&!g.wide)return;
  const[x,y]=toWorld(f.x,f.y);
  if(g.wide){const by=STOPS.map((s,i)=>[hypot(s.x-x,s.y-y)-s.R,i]).sort((a,b)=>a[0]-b[0])[0];if(by[0]*g.z<40&&STOPS[by[1]]!==g.at){g.aim=by[1];playNote(76)}openMap(false);return}   // the sign now points there
  if(g.at&&hypot(x-g.at.x,y-g.at.y)<g.at.R+110){trick(g.at);tune([72,76]);return}
  const o=FOLK.find(o=>{const[X,Y]=at(o,g.t);return hypot(X-x,Y-y)<o.r+30});if(o)hello(o)});
function openMap(on){g.wide=on;$('#spaceMap').setAttribute('aria-pressed',on);$('#spaceName').classList.toggle('on',!on&&!!g.at)}
$('#spaceMap').onclick=()=>openMap(!g.wide);

function open(){
  show('space');wakeAudio();if(!art)makeArt();if(!rocks.length)rocks=makeRocks();
  if(!thread){thread=new Path2D();STOPS.forEach((s,i)=>{if(!i)return thread.moveTo(s.x,s.y);const p=STOPS[i-1],k=i%2?.16:-.16;thread.quadraticCurveTo((p.x+s.x)/2-(s.y-p.y)*k,(p.y+s.y)/2+(s.x-p.x)*k,s.x,s.y)})}
  let{seen=[],at:i=3}=store.get('space',{});const fresh=!seen.length;if(seen.length>=LAST)seen=[];   // a finished trip starts again
  const s=STOPS[i]||STOPS[3],r=s.R+s.o+110;bits=[];finger=null;STOPS.forEach(s=>s.b=null);FOLK.forEach(f=>{f.hi=null;f.met=false});
  g={x:s.x-r*.8,y:s.y+r*.6,vx:0,vy:0,ang:-.5,flip:1,at:null,lock:null,turn:1,since:0,seen,aim:fresh?3:null,map:0,wide:false,cx:s.x-r*.8,cy:s.y+r*.6,z:min(...size())/760,t:0,moved:!fresh,
    ship:art.hull(getKids().find(k=>k.id===kid)?.face||'🦊')};   // the player's own animal is the pilot
  openMap(false);last=performance.now();if(!raf)raf=requestAnimationFrame(frame);
}
return{open,step,paint,STOPS,FOLK,get g(){return g},set g(v){g=v}};
})();
