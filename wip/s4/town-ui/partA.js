(function(){
'use strict';
const T=THREE,V3=T.Vector3,PI=Math.PI;
const $=id=>document.getElementById(id);
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ---------- renderer ---------- */
const DPR_MAX=2;let dpr=Math.min(window.devicePixelRatio||1,DPR_MAX);
const R=new T.WebGLRenderer({antialias:dpr<1.5,powerPreference:'high-performance'});
R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight);
document.body.prepend(R.domElement);
const scene=new T.Scene();
const FOG=0x4e4862;scene.fog=new T.Fog(FOG,34,110);scene.background=new T.Color(FOG);
const cam=new T.PerspectiveCamera(50,innerWidth/innerHeight,.5,300);

/* ---------- helpers ---------- */
const _q=new T.Quaternion(),_e=new T.Euler(),_s=new V3(),_p=new V3();
function M(x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1){return new T.Matrix4().compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sx,sy,sz))}
let BM=new T.Matrix4();
const L=(...a)=>BM.clone().multiply(M(...a));
const LIT=[],UNLIT=[];
function put(list,g,c,m){if(m)g.applyMatrix4(m);g.userData.c=new T.Color(c);list.push(g);return g}

// rounded box: vinyl-toy corners. k rounding steps per edge.
function rbox(w,h,d,r=.2,k){if(k===undefined)k=Math.max(w,h,d)<1.3?1:2;
  r=Math.min(r,w/2,h/2,d/2)*.999;const S=2+2*k,g=new T.BoxGeometry(1,1,1,S,S,S);
  const p=g.attributes.position,n=g.attributes.normal,hw=[w/2,h/2,d/2],c=[0,0,0],f=[0,0,0];
  for(let i=0;i<p.count;i++){
    const v=[p.getX(i),p.getY(i),p.getZ(i)];
    for(let a=0;a<3;a++){const ix=Math.round((v[a]+.5)*S),e=hw[a]-r;
      if(ix<=k){c[a]=-e;f[a]=-(k-ix)/k}else if(ix>=S-k){c[a]=e;f[a]=(ix-(S-k))/k}
      else{c[a]=-e+(ix-k)/(S-2*k)*2*e;f[a]=0}}
    const l=Math.hypot(f[0],f[1],f[2])||1;
    p.setXYZ(i,c[0]+f[0]/l*r,c[1]+f[1]/l*r,c[2]+f[2]/l*r);n.setXYZ(i,f[0]/l,f[1]/l,f[2]/l);
  }
  return g;
}
function capsule(r,len,seg=12){const pts=[],q=6;
  for(let i=0;i<=q;i++){const a=-PI/2+i/q*PI/2;pts.push(new T.Vector2(Math.cos(a)*r+1e-4,Math.sin(a)*r-len/2))}
  for(let i=0;i<=q;i++){const a=i/q*PI/2;pts.push(new T.Vector2(Math.cos(a)*r+1e-4,Math.sin(a)*r+len/2))}
  return new T.LatheGeometry(pts,seg)}
const sph=(r,w=14,h=10)=>new T.SphereGeometry(r,w,h);
const cyl=(r1,r2,h,s=10)=>new T.CylinderGeometry(r1,r2,h,s);
function corr(w,d,n,a=.045){const g=new T.PlaneGeometry(w,d,Math.max(4,n*4),1);g.rotateX(-PI/2);
  const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,a*Math.sin(p.getX(i)/w*n*2*PI));
  g.computeVertexNormals();return g}
function tri(a,b,c){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));g.computeVertexNormals();return g}

/* ---------- sign atlas (all text in one texture) ---------- */
const AC=document.createElement('canvas');AC.width=AC.height=1024;const X=AC.getContext('2d');
X.fillStyle='#fff';X.fillRect(0,0,16,16);
let ax=18,ay=0,arow=0;
function atlas(w,h,draw){if(ax+w>1024){ax=0;ay+=arow+4;arow=0}const x=ax,y=ay;X.save();X.translate(x,y);draw(X,w,h);X.restore();ax+=w+4;arow=Math.max(arow,h);return[x/1024,1-(y+h)/1024,w/1024,h/1024]}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fit(c,t,max,size,weight='900'){let s=size;do{c.font=weight+' '+s+'px Poppins,"Arial Black",system-ui,sans-serif';s-=2}while(c.measureText(t).width>max&&s>10)}
function plate(bg,fg,t1,t2,o={}){return(c,w,h)=>{
  rr(c,2,2,w-4,h-4,o.r||16);c.fillStyle=bg;c.fill();
  if(o.edge){c.lineWidth=6;c.strokeStyle=o.edge;rr(c,8,8,w-16,h-16,(o.r||16)-4);c.stroke()}
  if(o.stripe){c.fillStyle=o.stripe;c.fillRect(10,h-26,w-20,12)}
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  fit(c,t1,w-44,o.size||h*(t2?.46:.6));c.fillText(t1,w/2,t2?h*.42:h*.53);
  if(t2){fit(c,t2,w-60,h*.17,'700');c.fillStyle=o.fg2||fg;c.fillText(t2,w/2,h*.78)}
  if(o.icon)o.icon(c,w,h)}}
const WHITE=[8/1024,1-8/1024];
function signQuad(rect,w,h,m,tint=0xffffff){const g=new T.PlaneGeometry(w,h);g.userData.rect=rect;return put(UNLIT,g,tint,m)}

/* ---------- merge: one draw call per material ---------- */
function merge(list,uv){
  let nv=0,ni=0;for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),U=uv?new Float32Array(nv*2):null,I=new Uint32Array(ni);
  let vo=0,io=0;
  for(const g of list){const p=g.attributes.position,n=g.attributes.normal,c=g.userData.c,cnt=p.count;
    P.set(p.array,vo*3);if(n)N.set(n.array,vo*3);
    for(let i=0;i<cnt;i++){const j=(vo+i)*3;C[j]=c.r;C[j+1]=c.g;C[j+2]=c.b}
    if(uv){const r=g.userData.rect,a=g.attributes.uv&&g.attributes.uv.array;
      for(let i=0;i<cnt;i++){const j=(vo+i)*2;if(r){U[j]=r[0]+a[i*2]*r[2];U[j+1]=r[1]+a[i*2+1]*r[3]}else{U[j]=WHITE[0];U[j+1]=WHITE[1]}}}
    if(g.index){const a=g.index.array;for(let k=0;k<a.length;k++)I[io+k]=a[k]+vo;io+=a.length}
    else{for(let k=0;k<cnt;k++)I[io+k]=vo+k;io+=cnt}
    vo+=cnt;g.dispose()}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3));
  G.setAttribute('color',new T.BufferAttribute(C,3));if(uv)G.setAttribute('uv',new T.BufferAttribute(U,2));
  G.setIndex(new T.BufferAttribute(I,1));G.computeBoundingSphere();return G}

/* ---------- palette ---------- */
const COL={grass:0x55703f,grass2:0x4b663a,road:0x2a2c33,path:0x9c9488,kerb:0xcfc6b6,line:0xf1ead8,
  dark:0x2a2b31,glass:0x2c3a52,white:0xf3eee3,trunk:0x5b4535,leaf:0x2f5a3b,leaf2:0x3a6b45,bloom:0xd9343e,
  pole:0x8b8d93,warm:0xffc46b,warm2:0xffa94d};

/* ---------- places ---------- */
const PLACES={},OBST=[];
function addObst(x0,x1,z0,z1,h=3){OBST.push({x0,x1,z0,z1,b3:new T.Box3(new V3(x0,0,z0),new V3(x1,h,z1))})}
function building(o){
  const side=o.side,fx=side<0?-4.2-(o.set||0):4.2+(o.set||0),{w,d,h}=o;
  const cx=side<0?fx-d/2:fx+d/2,ry=side<0?PI/2:-PI/2,f=d/2;
  BM=M(cx,0,o.z,ry);
  put(LIT,rbox(w,h,d,.32),o.wall,L(0,h/2,0));
  put(LIT,rbox(w+.18,.38,d+.18,.14),o.base||0x5d5149,L(0,.19,0));
  if(o.kind==='house'){
    const th=.5,rise=w/2*Math.tan(th),sl=(w/2+.45)/Math.cos(th);
    for(const s of[1,-1]){const g=corr(d+.6,sl,Math.round(d*2.2));g.translate(0,0,sl/2);g.rotateX(th);g.rotateY(s*PI/2);put(LIT,g,o.roof,L(0,h+.02,0))}
    put(LIT,tri([-w/2,h,f+.001],[w/2,h,f+.001],[0,h+rise,f+.001]),o.wall,L());put(LIT,tri([w/2,h,-f-.001],[-w/2,h,-f-.001],[0,h+rise,-f-.001]),o.wall,L());
    put(LIT,rbox(.5,.25,.5,.1),0x7a3b2e,L(w*.25,h+rise*.6,-d*.15));// chimney cap
    put(LIT,rbox(.42,1.4,.42,.08),0x8c4c3a,L(w*.25,h+rise*.3,-d*.15));
    put(LIT,rbox(w*.5,.18,1.6,.08),o.trim,L(-w*.12,.09,f+.8));// porch deck
    put(LIT,rbox(1.6,.14,1.4,.06),o.trim,L(-w*.12,2.5,f+.7));
  }else{
    const ph=o.para||.95;
    put(LIT,rbox(w+.12,ph,.4,.12),o.trim,L(0,h+ph/2-.12,f-.18));
    {const g=corr(w-.3,d-.6,Math.round(w*2.2),.035);g.rotateX(-.07);put(LIT,g,o.roof,L(0,h-.05,-.2))}
    // verandah
    const vd=1.3;put(LIT,rbox(w+.1,.16,vd,.06),o.trim,L(0,2.85,f+vd/2));
    {const g=corr(w+.1,vd,Math.round(w*2.4),.03);g.rotateX(.12);put(LIT,g,o.roof,L(0,3.0,f+vd/2))}
    for(const s of[-1,1])put(LIT,cyl(.07,.07,2.85,8),o.trim,L(s*(w/2-.25),1.43,f+vd-.1));
  }
  // door
  const dc=o.door||0x2b1f19;put(LIT,rbox(1.15,2.15,.22,.08),o.trim,L(o.dx||0,1.1,f+.02));
  put(LIT,rbox(.92,1.95,.14,.06),dc,L(o.dx||0,1.02,f+.08));
  if(o.lit)signQuad(null,.62,.9,L(o.dx||0,1.42,f+.16),o.lit);
  // windows
  for(const wx of o.win||[]){put(LIT,rbox(1.5,1.3,.18,.07),o.trim,L(wx,1.65,f+.02));put(UNLIT,new T.PlaneGeometry(1.26,1.06),o.glow||COL.warm,L(wx,1.65,f+.115))}
  if(o.sign){const s=o.sign,r=atlas(s.pw,s.ph,s.draw);o.rect=r;signQuad(r,s.w,s.h,L(0,s.y,f+(o.kind==='house'?.02:.05)));
    // blade sign over the footpath, facing the camera so names read on a portrait screen
    if(o.kind!=='house'){const bx=fx-side*.95,bz=o.z+w/2-.35,bw=Math.min(2.4,.66*s.pw/s.ph),bh=bw*s.ph/s.pw,y=o.bladeY||3.75;
      signQuad(r,bw,bh,M(bx,y,bz));put(LIT,rbox(bw+.12,bh+.12,.08,.04),o.trim,M(bx,y,bz-.05));
      put(LIT,rbox(.06,.06,1.0,.02),COL.dark,M(bx,y+bh/2+.08,bz-.5));}}
  const door=new V3(o.dx||0,0,f).applyMatrix4(BM),trig=new V3(o.dx||0,0,f+(o.tz||1.35)).applyMatrix4(BM);
  const box={x0:cx-d/2,x1:cx+d/2,z0:o.z-w/2,z1:o.z+w/2};addObst(box.x0,box.x1,box.z0,box.z1,h+1.2);
  PLACES[o.id]=Object.assign(o,{door,trig,b3:OBST[OBST.length-1].b3,bm:BM.clone()});
  return o;
}

/* ---------- ground & street ---------- */
put(LIT,new T.PlaneGeometry(240,240).rotateX(-PI/2),COL.grass,M(0,-.02,-30));
put(LIT,new T.PlaneGeometry(5.2,150).rotateX(-PI/2),COL.road,M(0,.01,-45));
for(const s of[-1,1]){put(LIT,rbox(1.7,.16,52,.06),COL.path,M(s*3.45,.08,-9));put(LIT,rbox(.22,.2,52,.08),COL.kerb,M(s*2.65,.1,-9))}
for(let z=12;z>-110;z-=4)put(LIT,new T.PlaneGeometry(.16,1.8).rotateX(-PI/2),COL.line,M(0,.02,z));
for(let i=0;i<6;i++)put(LIT,new T.PlaneGeometry(.5,2.6).rotateX(-PI/2),COL.white,M(-2.1+i*.84,.025,9));// zebra
for(const s of[-1,1])put(LIT,cyl(.05,.05,2.2,6),COL.dark,M(s*3,1.1,10.6)),put(UNLIT,sph(.2,10,8),0xffb02e,M(s*3,2.3,10.6));// belisha
// distant hills and ranges (fog tints them)
for(const h of[[-70,-40,40,14,30],[-60,-95,50,20,30],[60,-70,45,12,28],[0,-140,90,22,30],[75,10,40,9,25],[-80,20,40,10,25]])put(LIT,sph(1,16,10),0x34485a,M(h[0],-2,h[1],0,0,0,h[2],h[3],h[4]));
// background houses (roof silhouettes)
for(let i=0;i<14;i++){const s=i%2?1:-1,z=12-i*3.6,x=s*(17+rnd()*6);BM=M(x,0,z,rnd()*.4-.2);const w=3+rnd()*1.6,c=[0xc9d3c1,0xe3d6b8,0xb8c7cf,0xd9c4b0][i%4];
  put(LIT,rbox(w,2.4,4,.25),c,L(0,1.2,0));const g=corr(4.4,w*.62,8);g.translate(0,0,w*.31);g.rotateX(.55);put(LIT,g,[0xa5352f,0x3f5f4a,0x6f7278][i%3],L(0,2.4,0));
  const g2=corr(4.4,w*.62,8);g2.translate(0,0,w*.31);g2.rotateX(.55);g2.rotateY(PI);put(LIT,g2,[0xa5352f,0x3f5f4a,0x6f7278][i%3],L(0,2.4,0))}

/* ---------- the six buildings ---------- */
const S=(pw,ph,w,h,y,draw)=>({pw,ph,w,h,y,draw});
building({id:'pub',side:-1,z:2,w:9,d:7,h:4.4,kind:'shop',wall:0xeadcbc,trim:0x24503a,roof:0x3f5f4a,door:0x5a2b17,dx:0,win:[-2.9,2.9],glow:0xffb347,lit:0xffb04a,para:1.15,
  sign:S(512,128,7.6,1.05,4.78,plate('#173826','#f3d27a','KAURI ARMS','EST. 1962 · DARTS · SPORTS BAR',{edge:'#c9a24a',fg2:'#e9d9a8'}))});
building({id:'tab',side:-1,z:-8,w:5.2,d:6,h:3.9,kind:'shop',wall:0x2a3e6d,trim:0xe9edf2,roof:0x6f7278,win:[1.5],dx:-.9,lit:0xd8e6ff,glow:0xd7e9ff,
  sign:S(256,112,3.9,1,4.3,plate('#11234b','#ffffff','TAB','RACING · SPORTS',{stripe:'#2bb673'}))});
building({id:'rsa',side:-1,z:-18,w:9.5,d:7.5,h:4.2,kind:'shop',wall:0x9a5a45,trim:0xefe8da,roof:0x6f7278,win:[-3,3],dx:0,para:1.05,
  sign:S(512,120,7.4,1.05,4.58,plate('#f4efe4','#13254a','TŪĪ DOWNS RSA','MEMBERS · GUESTS WELCOME',{fg2:'#9a2a2a',icon:(c,w,h)=>{c.fillStyle='#c8202a';for(let i=0;i<4;i++){c.beginPath();c.arc(48+Math.cos(i*PI/2)*11,h*.45+Math.sin(i*PI/2)*11,11,0,7);c.fill()}c.fillStyle='#111';c.beginPath();c.arc(48,h*.45,6,0,7);c.fill()}}))});
building({id:'dairy',side:1,z:3,w:5.4,d:6,h:3.8,kind:'shop',wall:0x8fc3d6,trim:0xf4f0e6,roof:0xa5352f,win:[-1.4],dx:1.2,lit:0xfff1c8,glow:0xfff1c8,
  sign:S(256,110,4.2,1.05,4.2,plate('#c8202a','#ffffff','DAIRY','PIES · LOTTO · ICE CREAM'))});
building({id:'chip',side:1,z:-6.2,w:5.4,d:6,h:3.8,kind:'shop',wall:0xf4efe2,trim:0xf2b632,roof:0x6f7278,win:[1.3],dx:-1.1,lit:0xffe6a8,
  sign:S(256,110,4.4,1.05,4.2,plate('#f2b632','#b3141b','GOLDEN FRY','FISH & CHIPS · OPEN TILL 9'))});
building({id:'flat',side:1,set:1.6,z:-17,w:7,d:6.5,h:3,kind:'house',wall:0xc9d3c1,trim:0xf4f0e6,roof:0xa5352f,door:0x2f5d72,win:[1.8],dx:-1,tz:1.4,lit:0xffd28a,
  sign:S(200,80,1.1,.44,2.2,plate('#f4f0e6','#22303a','No. 12',null,{size:44}))});
// the flat: fence + gate gap, letterbox, wheelie bin
{const fz=-17,fx=4.75;for(let z=fz-3.4;z<=fz+3.4;z+=.36){if(Math.abs(z-(fz+1))<.75)continue;put(LIT,rbox(.12,.9,.14,.05),COL.white,M(fx,.45,z))}
 put(LIT,rbox(.08,.1,3.0,.03),COL.white,M(fx,.72,fz-1.35));put(LIT,rbox(.08,.1,1.95,.03),COL.white,M(fx,.72,fz+2.75));
 addObst(fx-.1,fx+.1,fz-3.5,fz+.25,1.2);addObst(fx-.1,fx+.1,fz+1.75,fz+3.5,1.2);
 put(LIT,rbox(.42,.42,.55,.1),0xc8202a,M(fx-.25,1.05,fz+2.05));put(LIT,cyl(.05,.05,.9,6),COL.dark,M(fx-.25,.45,fz+2.05));
 put(LIT,rbox(.6,.95,.6,.12),0x2f5a3b,M(fx+1.3,.48,fz+3.0));put(LIT,rbox(.64,.08,.64,.04),0xf2c14e,M(fx+1.3,.98,fz+3.0));
 put(LIT,new T.PlaneGeometry(1.4,2.4).rotateX(-PI/2),COL.path,M(fx+1.3,.03,fz+1));signQuad(atlas(220,80,plate('#f4f0e6','#22303a','YOUR FLAT',null,{size:40,edge:'#a5352f',r:10})),1.3,.47,M(fx,1.25,fz+3.45));put(LIT,rbox(1.4,.57,.06,.03),COL.white,M(fx,1.25,fz+3.42))}
PLACES.flat.via=[new V3(3.9,0,-16)];
// pub extras: sandwich board, picnic table
{BM=M(-3.3,0,5.9,PI/2+.3);put(LIT,rbox(.9,1.2,.08,.04),0x5a3a22,L(0,.62,.18,0,-.16));put(LIT,rbox(.9,1.2,.08,.04),0x5a3a22,L(0,.62,-.18,0,.16));
 signQuad(atlas(160,210,(c,w,h)=>{rr(c,2,2,w-4,h-4,10);c.fillStyle='#1d2420';c.fill();c.fillStyle='#f4efe2';c.textAlign='center';fit(c,'DARTS',w-24,48,'800');c.fillText('DARTS',w/2,62);fit(c,'TONIGHT',w-24,30,'800');c.fillText('TONIGHT',w/2,104);c.fillStyle='#f2c14e';fit(c,'7PM',w-24,44,'800');c.fillText('7PM',w/2,160)}),.78,1.02,L(0,.66,.24,0,-.16),0xe6e0d2)}
{BM=M(-7.5,0,9,0);put(LIT,rbox(2.2,.12,.8,.05),0x7b5a3c,L(0,.78,0));for(const s of[-1,1])put(LIT,rbox(2.2,.08,.32,.04),0x7b5a3c,L(0,.45,s*.62)),put(LIT,rbox(.12,.78,1.5,.05),0x6a4c32,L(s*.9,.39,0))}
// neon DARTS in pub window
{BM=PLACES.pub.bm;signQuad(atlas(220,80,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#1a0c08';rr(c,0,0,w,h,10);c.fill();c.shadowColor='#ff3b3b';c.shadowBlur=14;c.fillStyle='#ff5a4a';c.textAlign='center';c.textBaseline='middle';fit(c,'DARTS',w-30,52,'800');c.fillText('DARTS',w/2,h/2+2)}),1.1,.4,L(2.9,1.95,3.64))}
// street sign
{put(LIT,cyl(.05,.05,2.6,6),COL.pole,M(-2.9,1.3,7.4));const r=atlas(300,70,plate('#1f4e8c','#ffffff','MAIN ROAD',null,{r:8,size:40}));
 signQuad(r,1.5,.35,M(-2.9,2.45,7.4,PI/2+.6));signQuad(r,1.5,.35,M(-2.9,2.45,7.4,-PI/2+.6))}

/* ---------- arena road (locked) ---------- */
{const z=-27;for(const s of[-1,1])put(LIT,rbox(.32,1.3,.32,.1),COL.white,M(s*2.85,.65,z));
 for(let i=0;i<8;i++)put(LIT,rbox(.7,.2,.2,.07),i%2?COL.white:0xd22a2a,M(-2.45+i*.7,1.05,z));
 put(LIT,rbox(1.9,.9,.12,.08),COL.white,M(0,.65,z+.3));
 signQuad(atlas(260,120,(c,w,h)=>{rr(c,2,2,w-4,h-4,12);c.fillStyle='#c8202a';c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';fit(c,'LOCKED',w-40,56);c.fillText('LOCKED',w/2,h*.4);fit(c,'REGIONAL OPENS',w-40,22,'700');c.fillText('REGIONAL OPENS',w/2,h*.78)}),1.7,.78,M(0,.65,z+.37));
 put(LIT,cyl(.06,.06,3.2,6),COL.pole,M(3.3,1.6,z+1.2));
 signQuad(atlas(300,110,plate('#1f4e8c','#ffffff','THE ARENA ▲','2 KM',{r:10})),1.8,.66,M(3.3,2.9,z+1.25));
 for(const c of[[-1.5,z+1.4],[1.1,z+1.6],[2.0,z+1.1]]){put(LIT,cyl(.04,.22,.55,10),0xf06a1d,M(c[0],.28,c[1]));put(LIT,cyl(.13,.17,.1,10),COL.white,M(c[0],.32,c[1]))}
 addObst(-16,16,-40,z+.25,1.5);
 PLACES.arena={id:'arena',trig:new V3(0,0,z+1.9),b3:new T.Box3(new V3(-3.2,0,z-.5),new V3(3.2,2,z+.6))};
 // the arena itself, far off
 BM=M(0,0,-88);put(LIT,rbox(40,11,20,6),0x4d5068,L(0,5.5,0));put(LIT,rbox(30,4,14,4),0x5b5f7a,L(0,12,0));
 signQuad(atlas(512,96,(c,w,h)=>{c.fillStyle='#2a0f22';rr(c,0,0,w,h,20);c.fill();c.shadowColor='#ff3c6a';c.shadowBlur=18;c.fillStyle='#ff6a8a';c.textAlign='center';c.textBaseline='middle';fit(c,'THE ARENA',w-60,70,'900');c.fillText('THE ARENA',w/2,h/2+3)}),13,2.4,L(0,7.5,10.05));
 put(UNLIT,new T.PlaneGeometry(38,.5),0xff3c6a,L(0,2.2,10.05))}

/* ---------- pohutukawa, lamps, utes ---------- */
const GLOWS=[];
function pohutukawa(x,z,s=1){BM=M(x,0,z,rnd()*6,0,0,s,s,s);
  put(LIT,cyl(.18,.3,2.2,8),COL.trunk,L(0,1.0,0,0,0,.18));put(LIT,cyl(.12,.2,1.8,7),COL.trunk,L(.45,1.3,.2,0,.3,-.45));
  const blobs=[[0,2.6,0,1.5],[1.2,2.3,.3,1.1],[-1.1,2.35,-.2,1.15],[.3,2.4,1.0,1.05],[-.2,2.5,-1.0,1.1],[.5,3.25,-.1,1.05]];
  for(const b of blobs)put(LIT,sph(b[3],10,7),rnd()>.5?COL.leaf:COL.leaf2,L(b[0],b[1],b[2],0,0,0,1,.78,1));
  for(let i=0;i<34;i++){const b=blobs[i%blobs.length],a=rnd()*PI*2,e=rnd()*1.1+.25;put(LIT,sph(.08+rnd()*.07,5,4),COL.bloom,L(b[0]+Math.cos(a)*Math.cos(e)*b[3],b[1]+Math.sin(e)*b[3]*.78,b[2]+Math.sin(a)*Math.cos(e)*b[3]))}
  addObst(x-.35,x+.35,z-.35,z+.35,3)}
for(const t of[[5.2,10.5,1],[-11,13,1.2],[-5.4,-11.2,.8],[12.5,-1,1.3],[-12.5,-6,1.2],[-5.4,-24.5,1],[6.2,-25.5,1.1],[13,-22,1.25],[-13,-26,1.3],[9,12,.9]])pohutukawa(...t);
function lamp(x,z){const s=x<0?1:-1;/*arm over road*/put(LIT,cyl(.07,.09,4.4,8),COL.pole,M(x,2.2,z));put(LIT,rbox(1.1,.1,.12,.04),COL.pole,M(x+s*.5,4.35,z));
  put(LIT,rbox(.5,.16,.3,.07),COL.dark,M(x+s*1,4.3,z));put(UNLIT,new T.PlaneGeometry(.42,.22).rotateX(PI/2),0xffe0a6,M(x+s*1,4.21,z));GLOWS.push(x+s*1,4.1,z)}
for(const l of[[-2.9,-1.6],[2.9,7.6],[2.9,-11],[-2.9,-13.2],[2.9,-22.4],[-2.9,-23.6]])lamp(...l);
for(const o of[PLACES.pub,PLACES.tab,PLACES.dairy,PLACES.chip,PLACES.rsa])GLOWS.push(o.trig.x*.88,2.75,o.trig.z);
function car(x,z,ry,c,ute){BM=M(x,0,z,ry);
  put(LIT,rbox(1.75,.72,4.2,.3),c,L(0,.78,0));put(LIT,rbox(1.62,.68,ute?1.7:2.4,.3),c,L(0,1.4,ute?.55:-.1));
  put(LIT,rbox(1.66,.5,ute?1.5:2.2,.18),COL.glass,L(0,1.46,ute?.55:-.1));
  if(ute)put(LIT,rbox(1.6,.4,1.7,.12),0x3a3c42,L(0,1.1,-1.15));
  for(const a of[-1,1])for(const b of[-1.3,1.3])put(LIT,cyl(.38,.38,.3,12).rotateZ(PI/2),0x1c1d21,L(a*.82,.38,b));
  put(UNLIT,new T.PlaneGeometry(.35,.16),0xfff2c8,L(.55,.9,2.11));put(UNLIT,new T.PlaneGeometry(.35,.16),0xfff2c8,L(-.55,.9,2.11));
  put(UNLIT,new T.PlaneGeometry(.3,.14).rotateY(PI),0xd0202a,L(.6,.9,-2.11));put(UNLIT,new T.PlaneGeometry(.3,.14).rotateY(PI),0xd0202a,L(-.6,.9,-2.11));
  addObst(x-.9,x+.9,z-2.15,z+2.15,1.8)}
car(1.5,-.6,PI,0xe9e4d8,true);car(-1.5,-12.6,0,0x2f6f9a,false);

/* ---------- build static world: 2 draw calls ---------- */
const atlasTex=new T.CanvasTexture(AC);atlasTex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
const worldMat=new T.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x1c1c1c});
const world=new T.Mesh(merge(LIT,false),worldMat);scene.add(world);
const glowMesh=new T.Mesh(merge(UNLIT,true),new T.MeshBasicMaterial({vertexColors:true,map:atlasTex}));scene.add(glowMesh);

// sky dome with sun glow (1 call)
const SUN=new V3(-.82,.13,-.56).normalize();
{const g=sph(220,32,16),p=g.attributes.position,c=new Float32Array(p.count*3),top=new T.Color(0x253463),mid=new T.Color(0xc77a86),low=new T.Color(0xf7b46a),k=new T.Color(),v=new V3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const y=Math.max(0,v.y);
  if(y<.18)k.copy(low).lerp(mid,y/.18);else k.copy(mid).lerp(top,Math.min(1,(y-.18)/.5));
  const s=Math.pow(Math.max(0,v.dot(SUN)),10);k.r+=s*.5;k.g+=s*.32;k.b+=s*.1;c.set([k.r,k.g,k.b],i*3)}
 g.setAttribute('color',new T.BufferAttribute(c,3));
 const sky=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);window.__sky=sky}

// lights
scene.add(new T.HemisphereLight(0xffd6b8,0x3d3150,.72));
const sun=new T.DirectionalLight(0xffa766,.95);sun.position.copy(SUN).multiplyScalar(50);scene.add(sun);
const fill=new T.DirectionalLight(0x8fa0ff,.25);fill.position.set(30,20,30);scene.add(fill);

// glow sprites as one Points cloud
function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
const GT=glowTex();
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(GLOWS,3));
 scene.add(new T.Points(g,new T.PointsMaterial({size:2.6,map:GT,color:0xffb860,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75})))}
// pub sign glow: pulses
const pubGlow=new T.Sprite(new T.SpriteMaterial({map:GT,color:0xffc35a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.6}));
pubGlow.position.set(-3.25,3.75,6.2);pubGlow.scale.set(6.5,3,1);scene.add(pubGlow);
const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:GT,color:0xffb15c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55}),6);
{const m=new T.Matrix4();[PLACES.pub,PLACES.tab,PLACES.rsa,PLACES.dairy,PLACES.chip,PLACES.flat].forEach((o,i)=>{const s=o.id==='pub'?6:4;m.compose(new V3(o.trig.x,.06,o.trig.z),new T.Quaternion(),new V3(s,1,s*.8));pools.setMatrixAt(i,m)});pools.renderOrder=2;scene.add(pools)}
const arenaGlow=new T.Sprite(new T.SpriteMaterial({map:GT,color:0xff3c6a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.22,fog:false}));
arenaGlow.position.set(0,8,-76);arenaGlow.scale.set(26,8,1);scene.add(arenaGlow);

/* ---------- figures ---------- */
function figure(shirt,skin,hair,pants,cap){const P=[];
  put(P,capsule(.42,.5,14),shirt,M(0,1.02,0));put(P,cyl(.44,.44,.3,14),pants,M(0,.66,0));
  put(P,sph(.37,16,12),skin,M(0,1.82,0));
  const hg=new T.SphereGeometry(.39,16,8,0,PI*2,0,PI*.42);put(P,hg,hair,M(0,1.84,-.02,0,-.25));
  if(cap)put(P,cyl(.25,.25,.05,12),hair,M(0,2.05,.28,0,.5));
  for(const s of[-1,1]){put(P,sph(.055,8,6),0x15161a,M(s*.13,1.86,.33));put(P,capsule(.13,.3,8),shirt,M(s*.52,1.06,0,0,0,s*.28));put(P,sph(.13,8,6),skin,M(s*.6,.78,0))}
  put(P,new T.TorusGeometry(.09,.025,6,10,PI),0x6b2b25,M(0,1.71,.33,0,0,PI));
  const m=new T.Mesh(merge(P,false),worldMat);const grp=new T.Group();grp.add(m);scene.add(grp);return grp}
const player=figure(0xd8282e,0xe8b48a,0x2a1d16,0x23283a);player.position.set(-1.2,0,8.2);player.rotation.y=PI*.85;
const NPCS=[{g:figure(0x2f8a63,0xc98d66,0xd8d2c6,0x3a3428),side:-1,speed:1.5,name:'Big Mal'},{g:figure(0x3a63b8,0xf0c29e,0x5c3a22,0x22222a,true),side:1,speed:1.8,name:'Shazza'}];
NPCS[0].g.position.set(-3.4,0,-4);NPCS[1].g.position.set(3.4,0,-2.6);
const FIGS=[player,...NPCS.map(n=>n.g)];
for(const f of FIGS){f.userData.phase=rnd()*6;f.userData.walk=0}
// feet + blob shadows: one InstancedMesh each for every figure
const feet=new T.InstancedMesh(rbox(.24,.17,.36,.07),new T.MeshPhongMaterial({color:0x26262c,shininess:30}),FIGS.length*2);scene.add(feet);
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const shadows=new T.InstancedMesh(new T.PlaneGeometry(1.3,1.3).rotateX(-PI/2),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false}),FIGS.length);shadows.renderOrder=1;scene.add(shadows);
// tap marker
const marker=new T.Mesh(new T.RingGeometry(.32,.46,24).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xe1262d,transparent:true,opacity:0,depthWrite:false}));marker.position.y=.05;scene.add(marker);

/* ---------- movement ---------- */
const ZMIN=-26.2;
function blocked(x,z){if(x<-15||x>15||z<ZMIN||z>13)return true;for(const b of OBST)if(x>b.x0-.36&&x<b.x1+.36&&z>b.z0-.36&&z<b.z1+.36)return true;return false}
const ANG=[0,.45,-.45,.9,-.9,1.4,-1.4];
function stepToward(f,tx,tz,speed,dt){const dx=tx-f.position.x,dz=tz-f.position.z,d=Math.hypot(dx,dz);if(d<.06)return true;
  const st=Math.min(d,speed*dt),ux=dx/d,uz=dz/d;
  for(const a of ANG){const c=Math.cos(a),s=Math.sin(a),vx=ux*c-uz*s,vz=ux*s+uz*c,nx=f.position.x+vx*st,nz=f.position.z+vz*st;
    if(!blocked(nx,nz)){f.position.x=nx;f.position.z=nz;f.userData.yaw=Math.atan2(vx,vz);return false}}
  return true}
let path=[],goal=null,stuck=0,best=1e9;
// a tap inside a car, tree or wall walks you to the nearest free spot
function freeSpot(v){if(!blocked(v.x,v.z))return v;for(let r=.4;r<4;r+=.4)for(let a=0;a<6.28;a+=.39){const x=v.x+Math.cos(a)*r,z=v.z+Math.sin(a)*r;if(!blocked(x,z))return v.set(x,0,z)}return v}
function setGoal(pts,id){path=pts.map(p=>p.clone());goal=id||null;stuck=0;best=1e9;
  const end=path[path.length-1];marker.position.x=end.x;marker.position.z=end.z;marker.material.opacity=.95;marker.scale.setScalar(1.4);hideHint()}

/* ---------- input: tap to walk ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2(),gp=new T.Plane(new V3(0,1,0),0),hit=new V3(),hb=new V3();
let down=null;
R.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now()}});
R.domElement.addEventListener('pointerup',e=>{if(!down)return;const m=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=performance.now()-down.t;down=null;if(m<14&&dt<700)tap(e.clientX,e.clientY)});
function tap(cx,cy){if(G.inside)return;
  ndc.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);ray.setFromCamera(ndc,cam);
  // pick what the player actually sees (one merged mesh, so this is cheap enough per tap)
  const hs=ray.intersectObjects([world,glowMesh],false);let g=null;
  if(hs.length){const pt=hs[0].point;
    for(const k in PLACES){const p=PLACES[k];hb.copy(pt);if(p.b3.clone().expandByScalar(.35).containsPoint(hb)){setGoal([...(p.via||[]),p.trig],p.id);return}}
    hit.set(pt.x,0,pt.z);g=hit}
  else g=ray.ray.intersectPlane(gp,hit);
  if(g){hit.x=Math.max(-14.6,Math.min(14.6,hit.x));hit.z=Math.max(ZMIN+.1,Math.min(12.8,hit.z));
    // ground tap right at a door counts as that door
    for(const k in PLACES){const p=PLACES[k];if(Math.hypot(hit.x-p.trig.x,hit.z-p.trig.z)<1.1){setGoal([...(p.via||[]),p.trig],p.id);return}}
    setGoal([freeSpot(hit.clone())],null)}}

