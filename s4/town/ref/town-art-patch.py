import re
s=open('orig.html').read()
def R(a,b,cnt=1):
  global s
  assert s.count(a)>=1, 'MISSING: '+a[:80]
  s=s.replace(a,b,cnt)
R('<title>TOPS The Town</title>','<title>Tui Downs Art</title>')
# HUD: time-of-day pill
R('<div id="fps" hidden></div>','<div id="fps" hidden></div><button id="tod" class="pill" aria-label="Change time of day">Golden hour</button>')
R('#fps{','#tod{position:fixed;right:16px;top:calc(env(safe-area-inset-top) + 60px);z-index:3;color:var(--ink);font:700 12px/1 system-ui,sans-serif;cursor:pointer}\n#fps{')
# ---- art config + textures (before helpers)
R("const $=id=>document.getElementById(id);","""const $=id=>document.getElementById(id);
/* ---------- S4 art (Director): facades, ground, sky ---------- */
const ART=!/art=0/.test(location.search);
const FAC={pub:{x:0,y:0,w:755,a:1.5406},rsa:{x:763,y:0,w:891,a:1.8189},tab:{x:0,y:498,w:766,a:1.5639},chip:{x:774,y:498,w:722,a:1.4741},dairy:{x:0,y:996,w:745,a:1.5208},flat:{x:753,y:996,w:739,a:1.5088},arena:{x:0,y:1494,w:754,a:1.5391}};
const FH=490,FS=2048;
const TODS={morning:{band:0,label:'Morning',hemi:[0xffe2d0,0x6a6080,.85],sun:[0xffc9a0,.75],fog:0xc9a6b4,bg:0x9e8fc6,fac:0xf2e6e6,glow:.35},
  day:{band:1,label:'Midday',hemi:[0xffffff,0x6f7d68,.95],sun:[0xfff4e0,.9],fog:0x9fc0de,bg:0x4f86cf,fac:0xffffff,glow:.15},
  golden:{band:2,label:'Golden hour',hemi:[0xffd6b8,0x3d3150,.72],sun:[0xffa766,.95],fog:0xb7728a,bg:0xa66a9e,fac:0xfff0e0,glow:.75},
  night:{band:3,label:'Night',hemi:[0x7b86c8,0x1d1b33,.55],sun:[0x8fa0ff,.25],fog:0x2a2c55,bg:0x23224e,fac:0x8e93c6,glow:1}};
const TODK=['morning','day','golden','night'];let tod=(location.search.match(/tod=(\\w+)/)||[])[1];if(!TODS[tod])tod='golden';""")
s=s.replace("let seed=11;","let seed=11;",1)
# ---- building(): facade mode
R("""function building(o){
  const side=o.side,fx=side<0?-4.2-(o.set||0):4.2+(o.set||0),{w,d,h}=o;""","""function building(o){
  const fc=ART&&FAC[o.id];if(fc){o.fh=(o.w+.3)/fc.a;o.h=Math.min(o.h,o.fh*(o.kind==='house'?.5:.78));o.para=.01}
  const side=o.side,fx=side<0?-4.2-(o.set||0):4.2+(o.set||0),{w,d,h}=o;""")
R("""  if(o.kind==='house'){""","""  if(fc){const g=new T.PlaneGeometry(o.w+.3,o.fh);g.userData.rect=[fc.x/FS,1-(fc.y+FH)/FS,fc.w/FS,FH/FS];put(FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07))}
  else if(o.kind==='house'){""")
R("""  // door
  const dc=o.door||0x2b1f19;put(LIT""","""  // door
  const dc=o.door||0x2b1f19;if(!fc){put(LIT""")
R("""for(const wx of o.win||[]){put(LIT,rbox(1.5,1.3,.18,.07),o.trim,L(wx,1.65,f+.02));put(UNLIT,new T.PlaneGeometry(1.26,1.06),o.glow||COL.warm,L(wx,1.65,f+.115))}""","""for(const wx of o.win||[]){put(LIT,rbox(1.5,1.3,.18,.07),o.trim,L(wx,1.65,f+.02));put(UNLIT,new T.PlaneGeometry(1.26,1.06),o.glow||COL.warm,L(wx,1.65,f+.115))}}""")
R("""const s=o.sign,r=atlas(s.pw,s.ph,s.draw);o.rect=r;signQuad(r,s.w,s.h,L(0,s.y,f+(o.kind==='house'?.02:.05)));""","""const s=o.sign,r=atlas(s.pw,s.ph,s.draw);o.rect=r;if(!fc)signQuad(r,s.w,s.h,L(0,s.y,f+(o.kind==='house'?.02:.05)));""")
R("const LIT=[],UNLIT=[];","const LIT=[],UNLIT=[],FACADE=[];")
# flat props: facade already paints fence, letterbox, bin, sign
R("{const fz=-17,fx=4.75;for(let z=fz-3.4;z<=fz+3.4;z+=.36){","{const fz=-17,fx=4.75;if(!ART)for(let z=fz-3.4;z<=fz+3.4;z+=.36){")
R(" put(LIT,rbox(.08,.1,3.0,.03),COL.white,M(fx,.72,fz-1.35));"," if(!ART){put(LIT,rbox(.08,.1,3.0,.03),COL.white,M(fx,.72,fz-1.35));")
R("put(LIT,new T.PlaneGeometry(1.4,2.4).rotateX(-PI/2),COL.path,M(fx+1.3,.03,fz+1));signQuad(","}put(LIT,new T.PlaneGeometry(1.4,2.4).rotateX(-PI/2),COL.path,M(fx+1.3,.03,fz+1));if(!ART)signQuad(")
R(" addObst(fx-.1,fx+.1,fz-3.5,fz+.25,1.2);addObst(fx-.1,fx+.1,fz+1.75,fz+3.5,1.2);\n put(LIT,rbox(.42"," addObst(fx-.1,fx+.1,fz-3.5,fz+.25,1.2);addObst(fx-.1,fx+.1,fz+1.75,fz+3.5,1.2);\n if(!ART){put(LIT,rbox(.42")
R("put(LIT,rbox(.64,.08,.64,.04),0xf2c14e,M(fx+1.3,.98,fz+3.0));","put(LIT,rbox(.64,.08,.64,.04),0xf2c14e,M(fx+1.3,.98,fz+3.0));}")
# pub neon window sign: facade has its own
R("{BM=PLACES.pub.bm;signQuad(","if(!ART){BM=PLACES.pub.bm;signQuad(")
# arena far: facade card
R(" BM=M(0,0,-88);put(LIT,rbox(40,11,20,6),0x4d5068,L(0,5.5,0));put(LIT,rbox(30,4,14,4),0x5b5f7a,L(0,12,0));\n signQuad("," BM=M(0,0,-88);if(ART){const fc=FAC.arena,aw=36,ah=aw/fc.a,g=new T.PlaneGeometry(aw,ah);g.userData.rect=[fc.x/FS,1-(fc.y+FH)/FS,fc.w/FS,FH/FS];put(FACADE,g,0xffffff,L(0,ah/2-.5,10));put(LIT,rbox(aw-1,ah*.6,18,3),0x6b6f62,L(0,ah*.3,0))}else{put(LIT,rbox(40,11,20,6),0x4d5068,L(0,5.5,0));put(LIT,rbox(30,4,14,4),0x5b5f7a,L(0,12,0));\n signQuad(")
R(" put(UNLIT,new T.PlaneGeometry(38,.5),0xff3c6a,L(0,2.2,10.05))}"," put(UNLIT,new T.PlaneGeometry(38,.5),0xff3c6a,L(0,2.2,10.05))}}")
# ground: hide vertex-colour centre dashes + zebra when textured
R("for(let z=12;z>-110;z-=4)put(LIT,","if(!ART)for(let z=12;z>-110;z-=4)put(LIT,")
R("for(let i=0;i<6;i++)put(LIT,new T.PlaneGeometry(.5,2.6)","if(!ART)for(let i=0;i<6;i++)put(LIT,new T.PlaneGeometry(.5,2.6)")
# ---- materials/meshes after build
R("""// sky dome with sun glow (1 call)""","""/* ---------- S4 art meshes ---------- */
const TL=new T.TextureLoader();
function bandTex(img,y,h,rep){const c=document.createElement('canvas');c.width=1024;c.height=h;c.getContext('2d').drawImage(img,0,y,1024,h,0,0,1024,h);const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(rep)t.repeat.set(rep[0],rep[1]);return t}
if(ART){
  const facTex=TL.load('art/town_facades.webp');facTex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  ART_M.fac=new T.MeshBasicMaterial({map:facTex,vertexColors:true,alphaTest:.45,transparent:false,side:T.FrontSide});
  ART_M.facMesh=new T.Mesh(merge(FACADE,true),ART_M.fac);scene.add(ART_M.facMesh);
  const gi=new Image();gi.onload=()=>{
    const gm=k=>new T.MeshLambertMaterial({map:k});
    // road: texture u runs along the street
    const road=new T.Mesh(new T.PlaneGeometry(150,5.2).rotateX(-PI/2).rotateY(PI/2),gm(bandTex(gi,320,256,[150/(5.2*4),1])));road.position.set(0,.015,-45);scene.add(road);ART_M.ground=[road];
    for(const sd of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(52,1.7).rotateX(-PI/2).rotateY(PI/2),gm(bandTex(gi,0,256,[52/(1.7*4),1])));p.position.set(sd*3.45,.165,-9);if(sd>0)p.rotation.y=PI;scene.add(p);ART_M.ground.push(p)}
    const zt=bandTex(gi,576,256,[.62,1]);const z=new T.Mesh(new T.PlaneGeometry(5.2,2.6).rotateX(-PI/2),new T.MeshLambertMaterial({map:zt}));z.position.set(0,.02,9);scene.add(z);ART_M.ground.push(z)};
  gi.src='art/town_ground.webp';
}
// sky dome with sun glow (1 call)""")
# sky: textured cylinder band, swap by TOD
R("""const sky=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);window.__sky=sky}""","""const sky=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);window.__sky=sky;
 if(ART){sky.visible=false;const si=new Image();si.onload=()=>{ART_M.skyImg=si;
   const cg=new T.CylinderGeometry(200,200,78,48,1,true);cg.translate(0,30,0);
   ART_M.sky=new T.Mesh(cg,new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false}));ART_M.sky.renderOrder=-1;ART_M.sky.position.z=-30;scene.add(ART_M.sky);applyTod()};si.src='art/town_sky.webp'}}""")
# lights: keep refs for TOD
R("scene.add(new T.HemisphereLight(0xffd6b8,0x3d3150,.72));","const hemi=new T.HemisphereLight(0xffd6b8,0x3d3150,.72);scene.add(hemi);")
R("""// glow sprites as one Points cloud""","""function applyTod(){const t=TODS[tod];$('tod').textContent=t.label;
  hemi.color.setHex(t.hemi[0]);hemi.groundColor.setHex(t.hemi[1]);hemi.intensity=t.hemi[2];sun.color.setHex(t.sun[0]);sun.intensity=t.sun[1];
  scene.fog.color.setHex(t.fog);scene.background.setHex(t.bg);
  if(ART_M.fac)ART_M.fac.color.setHex(t.fac);
  if(ART_M.sky&&ART_M.skyImg){if(ART_M.sky.material.map)ART_M.sky.material.map.dispose();ART_M.sky.material.map=bandTex(ART_M.skyImg,t.band*256+2,252,[3,1]);ART_M.sky.material.needsUpdate=true}
  if(window.__glowPts)window.__glowPts.material.opacity=.25+.6*t.glow;
  if(window.__sky)window.__sky.visible=!ART;}
$('tod').addEventListener('click',()=>{tod=TODK[(TODK.indexOf(tod)+1)%4];applyTod()});
// glow sprites as one Points cloud""")
R("scene.add(new T.Points(g,new T.PointsMaterial({size:2.6,map:GT,color:0xffb860,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75})))}",
  "window.__glowPts=new T.Points(g,new T.PointsMaterial({size:2.6,map:GT,color:0xffb860,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75}));scene.add(window.__glowPts)}\napplyTod();")
# cast reconciliation: S4 circuit cast names
R("""const PUB=[
  {n:"Kev 'The Plumber' Marsh",s:"Deano's big brother. Fixes pipes, breaks hearts.",a:52,c:'#b8462f',f:'W W L W'},
  {n:"Shazza 'Lady Luck' Pearce",s:'Three tons already tonight.',a:49,c:'#3a63b8',f:'W L W W'},
  {n:"Big Mal 'The Fridge' Tuilagi","s":"Hasn't missed a Friday since '98.",a:46,c:'#2f8a63',f:'L L W L'}];""","""const PUB=[
  {n:"Big Mal 'The Hammer'",s:'Throws like he is angry at the board, and usually is.',a:52,c:'#1c1c1c',f:'W W L W'},
  {n:"Shazza 'The Shark'",s:'Runs the meat raffle. Checks out on 2 every time.',a:49,c:'#7a1f2b',f:'W L W W'},
  {n:"Kev 'The Kettle' Marsh",s:"Deano's little brother. Shaky till the third beer.",a:46,c:'#3a8fd0',f:'L L W L'}];""")
R("""const RSA=[
  {n:"Wiremu 'Wi' Rewiri",s:'Club captain. Sees every double.',a:64,c:'#7a3b8c',f:'W W W L'},
  {n:"Lisa 'Ice' Tane",s:'Never smiles at the oche.',a:66,c:'#1f6f8b',f:'W W W W'},
  {n:"Shane 'Ding Dong' Bell",s:'Rings the bell on every 180.',a:63,c:'#9a5a45',f:'L W L W'}];""","""const RSA=[
  {n:"Tama 'Te Kaha' Rewiri",s:'Club champ three years running. Smiles after the last double.',a:64,c:'#7a1f2b',f:'W W W L'},
  {n:"Mia 'The Professor' Tane",s:'Maths teacher. Knows your checkout better than you.',a:66,c:'#1d2b55',f:'W W W W'},
  {n:"Bill 'The Colonel' Hendry",s:'RSA committee. The handshake hurts.',a:63,c:'#1f6b3a',f:'L W L W'}];""")
R("Anika from Shah Electrical is at the bar.","Raewyn from Kauri Savings is at the bar.")
R("""<tr><td>Kev Marsh</td><td class="wl">W W L W</td><td>7/4</td></tr><tr><td>Shazza Pearce</td>""","""<tr><td>Big Mal</td><td class="wl">W W L W</td><td>7/4</td></tr><tr><td>Shazza</td>""")
R("""<tr><td>Big Mal</td><td class="wl">L L W L</td><td>6/1</td></tr>""","""<tr><td>Kev Marsh</td><td class="wl">L L W L</td><td>6/1</td></tr>""")
R("Kev's been backed in from 3/1.","Big Mal's been backed in from 3/1.")
R("Lisa Tane's averaging 66 at club night.","Mia Tane's averaging 66 at club night.")
R("Wi reckons the Open is his this year.","Tama reckons the Open is his this year.")
R("""const CHAT=["Kev's throwing well tonight.","Shazza's hit three tons already.","Deano reckons the Cup is his.","League starts at 7, mate.","Mal's shouting. Get in quick.","Heard the RSA lot are watching."];""","""const CHAT=["Mal's throwing angry tonight.","Shazza's hit three tons already.","Deano reckons the Cup is his.","League starts at 7, mate.","Mal's shouting. Get in quick.","Heard the RSA lot are watching.","Tui's loud this morning."];""")
open('index.html','w').write(s);print('ok',len(s))
s=open('index.html').read()
def R2(a,b):
  global s
  assert a in s,'MISSING2 '+a[:70]; s=s.replace(a,b,1)
# toe-in: shopfronts turn ~20 deg toward the camera (camera sits at +z looking -z)
R2("const cx=side<0?fx-d/2:fx+d/2,ry=side<0?PI/2:-PI/2,f=d/2;","const TOE=fc&&o.id!=='arena'?.36:0,cx=side<0?fx-d/2:fx+d/2,ry=side<0?PI/2-TOE:-PI/2+TOE,f=d/2;")
R2("{const g=corr(w-.3,d-.6,Math.round(w*2.2),.035);g.rotateX(-.07);put(LIT,g,o.roof,L(0,h-.05,-.2))}","{const g=corr(w-.3,d-.6,Math.round(w*2.2),.035);g.rotateX(-.07);put(LIT,g,o.roof,L(0,h+(fc?.06:-.05),-.2))}")
R2("const fc=ART&&FAC[o.id];if(fc){","const fc=ART&&FAC[o.id];if(fc){Object.assign(o,ART_WALL[o.id]||{});")
R2("const FH=490,FS=2048;","const FH=490,FS=2048,ART_M={};\nconst ART_WALL={pub:{wall:0xe9dcc0,roof:0x7d8a86},rsa:{wall:0xb5583c,roof:0x8a8f94},tab:{wall:0x26335f,roof:0x6f7278},chip:{wall:0xf3e7c9,roof:0xc8302c},dairy:{wall:0x6f9cc4,roof:0xb8352f},flat:{wall:0xe8dcbf,roof:0xb8452f}};")
R2("const bx=fx-side*.95,bz=o.z+w/2-.35,","const bx=fx-side*.95,bz=o.z+w/2-.35+(fc?.9:0),")
R2("#tod{position:fixed;right:16px;top:calc(env(safe-area-inset-top) + 60px)","#tod{position:fixed;right:16px;top:calc(env(safe-area-inset-top) + 104px)")
open('index.html','w').write(s);print('ok2')

s=open('index.html').read()
def R3(a,b):
  global s
  assert a in s,'MISSING3 '+a[:70]; s=s.replace(a,b,1)
R3("const LIT=[],UNLIT=[],FACADE=[];","const LIT=[],UNLIT=[],FACADE=[],PROPS=[];\nconst PROP={pole:[0.0,0.56543,0.18359,0.43457,0.4225],cabbage:[0.18945,0.74512,0.24219,0.25488,0.9502],pohutukawa:[0.4375,0.78223,0.30664,0.21777,1.4081],fence:[0.75,0.84766,0.21777,0.15234,1.4295],tui_fly:[0.0,0.39453,0.19922,0.16504,1.2071],tui_hop:[0.20508,0.45996,0.18457,0.09961,1.8529],tui_sing:[0.39551,0.41895,0.11523,0.14062,0.8194],tui_look:[0.5166,0.42773,0.09961,0.13184,0.7556],posts:[0.62207,0.37695,0.12012,0.18262,0.6578],flag:[0.74805,0.39453,0.0625,0.16504,0.3787],letterbox:[0.81641,0.39746,0.08691,0.16211,0.5361],bin:[0.0,0.22559,0.10547,0.14551,0.7248],icon_pub:[0.0,0.00586,0.1709,0.21289,0.8028],icon_rsa:[0.1748,0.00586,0.18066,0.21289,0.8486],icon_chip:[0.35938,0.00586,0.25391,0.21289,1.1927],icon_dairy:[0.61719,0.00586,0.1582,0.21289,0.7431],icon_tab:[0.7793,0.00586,0.16895,0.21289,0.7936],icon_flat:[0.11523,0.22656,0.12305,0.14258,0.863]};")
# arena smaller and further
R3("BM=M(0,0,-88);if(ART){const fc=FAC.arena,aw=36,","BM=M(0,0,ART?-100:-88);if(ART){const fc=FAC.arena,aw=27,")
R3("/* ---------- pohutukawa, lamps, utes ---------- */","""/* ---------- NZ touches: power lines + tui, cabbage trees, rugby field ---------- */
const FLY=[];
function prop(k,x,z,h,ry=0,y=0){if(!ART)return;const p=PROP[k],w=h*p[4],g=new T.PlaneGeometry(w,h);g.translate(0,h/2,0);g.userData.rect=p.slice(0,4);put(PROPS,g,0xffffff,M(x,y,z,ry));return w}
if(ART){
  // poles along the right kerb, two sagging lines between crossarm ends
  const PH=5.4,PZ=[4.5,-9,-22.5,-36,-49.5],LX=[-.75,.75],TOP=PH*.955;
  for(const z of PZ){prop('pole',3.3,z,PH);addObst(3.15,3.45,z-.15,z+.15,3)}
  for(let i=0;i<PZ.length-1;i++)for(const lx of LX){const z0=PZ[i],z1=PZ[i+1],N=8;
    for(let j=0;j<N;j++){const a=j/N,b=(j+1)/N,sag=t=>-.45*4*t*(1-t),za=z0+(z1-z0)*a,zb=z0+(z1-z0)*b,ya=TOP+sag(a),yb=TOP+sag(b),len=Math.hypot(zb-za,yb-ya);
      put(LIT,new T.BoxGeometry(.025,.025,len),0x17181c,M(3.3+lx,(ya+yb)/2,(za+zb)/2,0,Math.atan2(yb-ya,-(zb-za))))}}
  // tui perched on the lines (sprite feet sit on the wire)
  const lineY=(i,t)=>TOP-.45*4*t*(1-t);
  for(const [k,i,t,lx,h] of[['tui_sing',0,.38,-1,.7],['tui_look',0,.52,-1,.66],['tui_hop',1,.6,1,.56],['tui_sing',2,.3,1,.7],['tui_look',2,.45,1,.66],['tui_sing',3,.55,-1,.7]]){
    const z=PZ[i]+(PZ[i+1]-PZ[i])*t;prop(k,3.3+lx*.75,z,h,0,lineY(i,t)-h*.1)}
  // cabbage trees
  for(const [x,z,h] of[[-8.6,10.5,4.2],[8.4,13,3.6],[-13.5,-3,4.8],[13.8,-13,4.4],[-9.2,-30,4.6],[7.5,-31,3.9],[-26,-50,5],[11,-62,4.4],[-3.8,-82,4.6],[4.6,-86,4.1]])prop('cabbage',x,z,h);
  // rugby field past the Arena gate, left of the road
  const FX=-14.5,FZ=-54,FW=17,FL=40;
  put(LIT,new T.PlaneGeometry(FW,FL).rotateX(-PI/2),0x6f9f4f,M(FX,.012,FZ));
  for(let i=0;i<9;i++)put(LIT,new T.PlaneGeometry(FW,1.25).rotateX(-PI/2),i%2?0x77a856:0x6a9849,M(FX,.014,FZ-FL/2+2.2+i*4.45));// mow stripes
  const ln=(x,z,w,d)=>put(LIT,new T.PlaneGeometry(w,d).rotateX(-PI/2),0xf4f1e6,M(x,.02,z));
  for(const dz of[-FL/2,FL/2])ln(FX,FZ+dz,FW,.14);for(const dx of[-FW/2,FW/2])ln(FX+dx,FZ,.14,FL);
  for(const dz of[-FL/2+3,FL/2-3])ln(FX,FZ+dz,FW,.1);for(const dz of[-FL*.22,FL*.22])ln(FX,FZ+dz,FW,.1);ln(FX,FZ,FW,.12);
  for(const dz of[-FL/2+3,FL/2-3])prop('posts',FX,FZ+dz,6.2);
  for(const dx of[-FW/2,FW/2])for(const dz of[-FL/2,FL/2])prop('flag',FX+dx,FZ+dz,1.1);
}
/* ---------- pohutukawa, lamps, utes ---------- */""")
R3("const glowMesh=new T.Mesh(merge(UNLIT,true),new T.MeshBasicMaterial({vertexColors:true,map:atlasTex}));scene.add(glowMesh);","""const glowMesh=new T.Mesh(merge(UNLIT,true),new T.MeshBasicMaterial({vertexColors:true,map:atlasTex}));scene.add(glowMesh);
if(ART){const pt=new T.TextureLoader().load('art/town_props.webp');pt.anisotropy=4;ART_M.prop=new T.MeshLambertMaterial({map:pt,vertexColors:true,alphaTest:.45,side:T.DoubleSide});
  ART_M.propMesh=new T.Mesh(merge(PROPS,true),ART_M.prop);scene.add(ART_M.propMesh);
  // one tui flies the length of the street
  const p=PROP.tui_fly,ft=pt;const fm=new T.SpriteMaterial({map:ft,transparent:true,alphaTest:.4});
  const ftex=pt.clone();ftex.needsUpdate=true;ftex.offset.set(p[0],p[1]);ftex.repeat.set(p[2],p[3]);fm.map=ftex;
  ART_M.flyer=new T.Sprite(fm);ART_M.flyer.scale.set(.9*p[4],.9,1);scene.add(ART_M.flyer)}""")
R3("  // ambient\n","  // ambient\n  if(ART_M.flyer){const u=(tAll*.045)%1,z=14-u*70;ART_M.flyer.position.set(2.2+Math.sin(tAll*.9)*1.6,6.4+Math.sin(tAll*3.1)*.35,z);ART_M.flyer.material.rotation=Math.sin(tAll*3.1)*.12}\n")
open('index.html','w').write(s);print('ok3')
s=open('index.html').read()
def R4(a,b):
  global s
  assert a in s,'MISSING4 '+a[:70]; s=s.replace(a,b,1)
R4("ART_M.facMesh=new T.Mesh(merge(FACADE,true),ART_M.fac);scene.add(ART_M.facMesh);","""ART_M.facMesh=new T.Mesh(merge(FACADE,true),ART_M.fac);scene.add(ART_M.facMesh);
  // night window glow: same quads, additive warm-light layer
  ART_M.glow=new T.MeshBasicMaterial({map:TL.load('art/town_facades_glow.webp'),transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthFunc:T.LessEqualDepth,opacity:0,fog:false});
  ART_M.glowMesh=new T.Mesh(ART_M.facMesh.geometry,ART_M.glow);ART_M.glowMesh.renderOrder=2;scene.add(ART_M.glowMesh);""")
R4("if(ART_M.fac)ART_M.fac.color.setHex(t.fac);","if(ART_M.fac)ART_M.fac.color.setHex(t.fac);if(ART_M.glow){ART_M.glow.opacity=Math.max(0,t.glow-.15)*1.1;ART_M.glowMesh.visible=ART_M.glow.opacity>.02}")
open('index.html','w').write(s);print('ok4')
s=open('index.html').read()
assert "if(o.kind!=='house'){const bx" in s
s=s.replace("if(o.kind!=='house'){const bx","if(o.kind!=='house'&&(!fc||/blade=1/.test(location.search))){const bx",1)
open('index.html','w').write(s);print('ok5')
import re
s=open('index.html').read()
def R6(a,b):
  global s
  assert a in s,'MISSING6 '+a[:70]; s=s.replace(a,b,1)
# --- round 2: painted side walls from each facade's own edge strip
R6("if(fc){const g=new T.PlaneGeometry(o.w+.3,o.fh);g.userData.rect=[fc.x/FS,1-(fc.y+FH)/FS,fc.w/FS,FH/FS];put(FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07))}",
"""if(fc){const g=new T.PlaneGeometry(o.w+.3,o.fh);g.userData.rect=[fc.x/FS,1-(fc.y+FH)/FS,fc.w/FS,FH/FS];put(FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07));
    /* round 2 (ChatGPT town r1 #1): the camera-facing side wall wears a strip cut from the facade's own edge, a value darker */
    {const sd=o.side,hh=o.h,sw=fc.w*.09,ins=fc.w*.05,sx=sd<0?fc.x+ins:fc.x+fc.w-ins-sw,y0=fc.y+FH*.3,y1=fc.y+FH*.9;
     const sg=new T.PlaneGeometry(o.d-.1,hh);sg.rotateY(sd<0?-PI/2:PI/2);sg.userData.rect=[sx/FS,1-y1/FS,sw/FS,(y1-y0)/FS];put(FACADE,sg,0xa9a6a8,L(sd*(o.w/2+.015),hh/2,0))}
    /* parapet lip: a thin trim cap so the front isn't a card on a box */
    put(LIT,rbox(o.w+.36,.16,.5,.05),o.trim||0xeeeeee,L(0,o.h+.06,f-.12))}""")
# --- Arena: own layer, brighter, fog-light, beams
R6("put(FACADE,g,0xffffff,L(0,ah/2-.5,10));put(LIT,rbox(aw-1,ah*.6,18,3),0x6b6f62,L(0,ah*.3,0))}",
"put(ARENA,g,0xffffff,L(0,ah/2-.5,10));put(LIT,rbox(aw-1,ah*.6,18,3),0x6b6f62,L(0,ah*.3,0))}")
R6("const LIT=[],UNLIT=[],FACADE=[],PROPS=[];","const LIT=[],UNLIT=[],FACADE=[],PROPS=[],ARENA=[];")
R6("  // night window glow: same quads, additive warm-light layer","""  ART_M.arenaM=new T.MeshBasicMaterial({map:facTex,vertexColors:true,alphaTest:.45,fog:false});ART_M.arenaMesh=new T.Mesh(merge(ARENA,true),ART_M.arenaM);scene.add(ART_M.arenaMesh);
  ART_M.arenaGlowM=new T.MeshBasicMaterial({map:TL.load('art/town_facades_glow.webp'),transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthFunc:T.LessEqualDepth,fog:false,opacity:.5});
  {const gm=new T.Mesh(ART_M.arenaMesh.geometry,ART_M.arenaGlowM);gm.renderOrder=2;scene.add(gm)}
  {const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d'),gr=x.createLinearGradient(0,256,0,0);gr.addColorStop(0,'rgba(255,240,210,.9)');gr.addColorStop(1,'rgba(255,240,210,0)');x.fillStyle=gr;const hg=x.createLinearGradient(0,0,64,0);x.fillRect(0,0,64,256);
   const bt=new T.CanvasTexture(c);ART_M.beamM=new T.MeshBasicMaterial({map:bt,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide,opacity:0});
   const bg=new T.PlaneGeometry(2.2,46);bg.translate(0,23,0);ART_M.beams=[];for(const [x,r] of[[-11,.32],[-8.5,.14],[8.5,-.14],[11,-.32]]){const b=new T.Mesh(bg,ART_M.beamM);b.position.set(x,12,-92);b.rotation.z=r;b.userData.r=r;scene.add(b);ART_M.beams.push(b)}}
  // night window glow: same quads, additive warm-light layer""")
R6("if(ART_M.fac)ART_M.fac.color.setHex(t.fac);","if(ART_M.fac)ART_M.fac.color.setHex(t.fac);if(ART_M.arenaM)ART_M.arenaM.color.setHex(t.fac).multiplyScalar(1.18);if(ART_M.arenaGlowM)ART_M.arenaGlowM.opacity=.25+.75*t.glow;if(ART_M.beamM)ART_M.beamM.opacity=Math.max(0,t.glow-.3)*.55;")
R6("  // ambient\n","  // ambient\n  if(ART_M.beams)ART_M.beams.forEach((b,i)=>b.rotation.z=b.userData.r+Math.sin(tAll*.5+i*1.7)*.08);\n")
# --- TOD: split morning from midday, warmer golden, cooler night
TODS="""const TODS={morning:{band:0,label:'Morning',hemi:[0xdde4ff,0x5a6078,.82],sun:[0xffd9b8,.62],fog:0xb4b9d6,bg:0xa59ad0,fac:0xe6e5f2,glow:.3},
  day:{band:1,label:'Midday',hemi:[0xffffff,0x7a8a70,1.05],sun:[0xfffaf0,1.1],fog:0xa8cbea,bg:0x5b92d6,fac:0xffffff,glow:.05},
  golden:{band:2,label:'Golden hour',hemi:[0xffd2b0,0x3d3150,.74],sun:[0xffa060,1.0],fog:0xb7728a,bg:0xa66a9e,fac:0xffe4c8,glow:.75},
  night:{band:3,label:'Night',hemi:[0x6f7cc8,0x15152a,.5],sun:[0x8fa0ff,.22],fog:0x262a55,bg:0x21204a,fac:0x7f88c4,glow:1}};"""
s,n=re.subn(r"const TODS=\{.*?\}\};",TODS.replace('\\','\\\\'),s,count=1,flags=re.S);assert n==1
# thinner wires
R6("new T.BoxGeometry(.025,.025,len)","new T.BoxGeometry(.018,.018,len)")
open('index.html','w').write(s);print('ok6')

s=open('index.html').read()
def R7(a,b):
  global s
  assert a in s,'MISSING7 '+a[:70]; s=s.replace(a,b,1)
# round 2: one iconic sign shape per venue, hung where the text blade used to be (ChatGPT town r1 #3)
R7("  // cabbage trees","""  const ICON={pub:1.55,rsa:1.45,chip:1.15,dairy:1.05,tab:1.0};
  for(const id in ICON){const o=PLACES[id];if(!o)continue;const sd=o.side,fx=sd<0?-4.2-(o.set||0):4.2+(o.set||0),h=ICON[id];
    prop('icon_'+id,fx-sd*(.55+h*.18),o.z+o.w/2+.25,h,0,2.55)}
  prop('icon_flat',4.75,-17+3.55,.62,0,1.0);
  // cabbage trees""")
open('index.html','w').write(s);print('ok7')
s=open('index.html').read()
def R8(a,b):
  global s
  assert a in s,'MISSING8 '+a[:70]; s=s.replace(a,b,1)
# --- round 3 (ChatGPT town r2): painted corrugated roofs + fascia, baked contact shadows, porch light
R8("const LIT=[],UNLIT=[],FACADE=[],PROPS=[],ARENA=[];","const LIT=[],UNLIT=[],FACADE=[],PROPS=[],ARENA=[],ROOFS=[],SHADOW=[];const PORCH=[];")
R8("    /* parapet lip: a thin trim cap so the front isn't a card on a box */","""    /* round 3: painted corrugated roof over the whole box top (tinted per building) and a dark fascia */
    {const rg=new T.PlaneGeometry(o.w+.1,o.d+.1).rotateX(-PI/2);rg.userData.rect=[0,0,Math.max(1,(o.w)/1.6),Math.max(1,o.d/1.6)];put(ROOFS,rg,o.roof||0x888888,L(0,o.h+.035,0));
     for(const [sx,sz,lw,ld] of[[0,-o.d/2,o.w+.2,.12],[0,o.d/2-.25,o.w+.2,.12],[-o.w/2,0,.12,o.d+.2],[o.w/2,0,.12,o.d+.2]])put(LIT,rbox(lw,.14,ld,.03),0x2a2622,L(sx,o.h+.02,sz))}
    /* baked contact shadow strip along the front base */
    {const sg=new T.PlaneGeometry(o.w+.9,1.1).rotateX(-PI/2);sg.userData.rect=[0,0,1,1];put(SHADOW,sg,0xffffff,L(0,.17,f+.6))}
    /* parapet lip: a thin trim cap so the front isn't a card on a box */""")
R8("  prop('icon_flat',4.75,-17+3.55,.62,0,1.0);","  prop('icon_flat',4.75,-17+3.55,.62,0,1.0);PORCH.push([5.15,2.05,-17+.9]);")
R8("  // night window glow: same quads, additive warm-light layer","""  { // roofs: one painted corrugated-iron texture, tinted per building through vertex colour (UVs repeat per metre)
    const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');
    for(let i=0;i<256;i++){const t=(i%16)/16,v=180+60*Math.sin(t*PI*2);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i,0,1,256)}
    let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let k=0;k<70;k++){x.fillStyle=`rgba(${90+r()*40|0},${60+r()*30|0},${40|0},${.06+r()*.12})`;x.beginPath();x.ellipse(r()*256,r()*256,6+r()*26,4+r()*14,r()*3,0,7);x.fill()}
    x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,256,3);x.fillRect(0,128,256,2);
    const rt=new T.CanvasTexture(c);rt.wrapS=rt.wrapT=T.RepeatWrapping;rt.anisotropy=4;
    const rgeo=merge(ROOFS,true);const uv=rgeo.attributes.uv;// merge() maps uv into rect: rect[2..3] are the repeat counts here
    ART_M.roof=new T.Mesh(rgeo,new T.MeshLambertMaterial({map:rt,vertexColors:true}));scene.add(ART_M.roof);
    // contact shadows: soft dark gradient strips
    const c2=document.createElement('canvas');c2.width=8;c2.height=64;const y=c2.getContext('2d'),gr=y.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(20,14,20,.0)');gr.addColorStop(.75,'rgba(20,14,20,.38)');gr.addColorStop(1,'rgba(20,14,20,.5)');y.fillStyle=gr;y.fillRect(0,0,8,64);
    ART_M.shadow=new T.Mesh(merge(SHADOW,true),new T.MeshBasicMaterial({map:new T.CanvasTexture(c2),transparent:true,depthWrite:false}));ART_M.shadow.renderOrder=1;scene.add(ART_M.shadow);
  }
  // night window glow: same quads, additive warm-light layer""")
# roof UVs: merge() writes rect offset+scale; we want repeats, so rect=[0,0,rx,ry] gives u*rx, v*ry. Good.
# --- night: player and signs readable, road lift; Arena keeps some fog, quieter by day
R8("if(ART_M.fac)ART_M.fac.color.setHex(t.fac);if(ART_M.arenaM)ART_M.arenaM.color.setHex(t.fac).multiplyScalar(1.18);if(ART_M.arenaGlowM)ART_M.arenaGlowM.opacity=.25+.75*t.glow;",
"""if(ART_M.fac)ART_M.fac.color.setHex(t.fac);
  if(ART_M.arenaM){ART_M.arenaM.color.setHex(t.fac).multiplyScalar(1+.18*t.glow).lerp(new T.Color(t.fog),.25);}
  if(ART_M.arenaGlowM)ART_M.arenaGlowM.opacity=.12+.88*t.glow;
  if(ART_M.prop)ART_M.prop.emissive.setHex(t.glow>.9?0x3a2c1c:t.glow>.6?0x1a120a:0x000000);
  if(window.__playerMat)window.__playerMat.emissive.setHex(t.glow>.9?0x40342c:0x000000);
  if(ART_M.porch)ART_M.porch.material.opacity=.15+.75*t.glow;
  if(ART_M.ground)ART_M.ground.forEach(g=>g.material.emissive&&g.material.emissive.setHex(t.glow>.9?0x15151c:0));""")
R8("const player=figure(0xd8282e,0xe8b48a,0x2a1d16,0x23283a);","const player=figure(0xd8282e,0xe8b48a,0x2a1d16,0x23283a);if(ART){const pm=worldMat.clone();player.children[0].material=pm;window.__playerMat=pm;const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(PORCH.flat(),3));ART_M.porch=new T.Points(pg,new T.PointsMaterial({size:2.2,map:GT,color:0xffc27a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.5}));scene.add(ART_M.porch);applyTod();}")
open('index.html','w').write(s);print('ok8')
s=open('index.html').read()
def R9(a,b):
  global s
  assert a in s,'MISSING9 '+a[:70]; s=s.replace(a,b,1)
R9("const bg=new T.PlaneGeometry(2.2,46);bg.translate(0,23,0);ART_M.beams=[];for(const [x,r] of[[-11,.32],[-8.5,.14],[8.5,-.14],[11,-.32]]){const b=new T.Mesh(bg,ART_M.beamM);b.position.set(x,12,-92);b.rotation.z=r;b.userData.r=r;scene.add(b);ART_M.beams.push(b)}}",
"const parts=[];for(const [x,r] of[[-11,.32],[-8.5,.14],[8.5,-.14],[11,-.32]]){const g=new T.PlaneGeometry(2.2,46);g.translate(0,23,0);g.rotateZ(r);g.translate(x,0,0);parts.push(g)}\n   /* one draw call for all four beams; the group sways as one */const bm=new T.Mesh(mergeGeo(parts),ART_M.beamM);bm.position.set(0,12,-92);scene.add(bm);ART_M.beams=[bm];bm.userData.r=0;}")
R9("function merge(list,uv){","function mergeGeo(gs){let n=0;gs.forEach(g=>n+=g.index.count);const P=[],U=[],I=[];let vo=0;gs.forEach(g=>{P.push(...g.attributes.position.array);U.push(...g.attributes.uv.array);g.index.array.forEach(i=>I.push(i+vo));vo+=g.attributes.position.count});const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);return G}\nfunction merge(list,uv){")
R9("ART_M.beams.forEach((b,i)=>b.rotation.z=b.userData.r+Math.sin(tAll*.5+i*1.7)*.08);","ART_M.beams.forEach((b,i)=>b.rotation.z=Math.sin(tAll*.45)*.05);")
R9("window.__playerMat.emissive.setHex(t.glow>.9?0x40342c:0x000000);","window.__playerMat.emissive.setHex(t.glow>.9?0x2c241e:0x000000);")
open('index.html','w').write(s);print('ok9')
s=open('index.html').read()
def R10(a,b):
  global s
  assert a in s,'MISSING10 '+a[:70]; s=s.replace(a,b,1)
# --- home upgrade tiers (Hayden 16:48): ?home=1..7 swaps Your Flat No. 12 for that tier's exterior, sized to the tier
import json as _j
_H=_j.load(open('../../home/home_art.json'))['tiers'];_C={'shack':(0x8f7f68,0x6e5440),'villa':(0x4f6a55,0x5d6b7a),'bungalow':(0x3a3c40,0x2c2e30),'lifestyle':(0xd9cdb5,0x7a3a2c),'beach':(0xb88a5c,0x5a5e62),'mansion':(0xe6dcc8,0x3c4048)}
_L=[]
for t in _H:
  if t['id']=='flat':_L.append("{id:'flat',n:'Rented flat'}");continue
  e=t['ext'];c=_C[t['id']];_L.append("{id:'%s',n:'%s',a:%s,w:%d,wm:%s,wall:%d,roof:%d}"%(t['id'],t['name'],e['aspect'],e['size'][0],e['width_m'],c[0],c[1]))
R10("const FH=490,FS=2048,","const HOMES=["+",\n  ".join(_L)+"""];
let HOME=+((location.search.match(/home=(\\d)/)||[])[1]||2);if(!(HOME>=1&&HOME<=7))HOME=2;
const HOME_T=ART&&HOME!==2?Object.assign({home:1,x:0,y:0},HOMES[HOME-1]):null;const HOMEFAC=[];
const FH=490,FS=2048,""")
R10("const fc=ART&&FAC[o.id];if(fc){Object.assign(o,ART_WALL[o.id]||{});",
    "const fc=ART&&(o.id==='flat'&&HOME_T?HOME_T:FAC[o.id]);if(fc){if(fc.home){o.w=fc.wm;o.wall=fc.wall;o.roof=fc.roof}else Object.assign(o,ART_WALL[o.id]||{});")
R10("g.userData.rect=[fc.x/FS,1-(fc.y+FH)/FS,fc.w/FS,FH/FS];put(FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07));",
    "g.userData.rect=fc.home?[0,0,1,1]:[fc.x/FS,1-(fc.y+FH)/FS,fc.w/FS,FH/FS];put(fc.home?HOMEFAC:FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07));")
R10("sg.userData.rect=[sx/FS,1-y1/FS,sw/FS,(y1-y0)/FS];put(FACADE,sg,",
    "sg.userData.rect=fc.home?[sx/fc.w,1-y1/FH,sw/fc.w,(y1-y0)/FH]:[sx/FS,1-y1/FS,sw/FS,(y1-y0)/FS];put(fc.home?HOMEFAC:FACADE,sg,")
R10("ART_M.facMesh=new T.Mesh(merge(FACADE,true),ART_M.fac);scene.add(ART_M.facMesh);",
    """ART_M.facMesh=new T.Mesh(merge(FACADE,true),ART_M.fac);scene.add(ART_M.facMesh);
  if(HOMEFAC.length){const ht=TL.load('art/home/home_ext_'+HOME_T.id+'.webp');ht.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
    ART_M.homeM=new T.MeshBasicMaterial({map:ht,vertexColors:true,alphaTest:.45});ART_M.home=new T.Mesh(merge(HOMEFAC,true),ART_M.homeM);scene.add(ART_M.home)}""")
R10("function applyTod(){const t=TODS[tod];$('tod').textContent=t.label;",
    "function applyTod(){const t=TODS[tod];$('tod').textContent=t.label;if(ART_M.homeM)ART_M.homeM.color.setHex(t.fac);")
# HUD pill to step through the tiers (demo only)
R10('<button id="tod" class="pill" aria-label="Change time of day">Golden hour</button>',
    '<button id="tod" class="pill" aria-label="Change time of day">Golden hour</button><button id="home" class="pill" aria-label="Change home tier">Home</button>')
R10('#tod{','#home{position:fixed;right:16px;top:calc(env(safe-area-inset-top) + 100px);z-index:3;color:var(--ink);font:700 12px/1 system-ui,sans-serif;cursor:pointer}\n#tod{')
R10("$('tod').addEventListener('click',",
    "$('home').textContent='Home '+HOME+'/7: '+HOMES[HOME-1].n;$('home').addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.set('home',HOME%7+1);u.searchParams.set('tod',tod);location.href=u.href});\n$('tod').addEventListener('click',")
open('index.html','w').write(s);print('ok10')
s=open('index.html').read()
# home reads from the street: turn it further toward the camera than the shops (doc 90 layout note)
R10("const TOE=fc&&o.id!=='arena'?.36:0,","const TOE=fc&&o.id!=='arena'?(o.id==='flat'?+(new URLSearchParams(location.search).get('htoe')||.62):.36):0,")
open('index.html','w').write(s);print('ok10b')
s=open('index.html').read()
# camera eases toward your home when you're on its footpath, so the whole front fits on a portrait screen
R10("const cxp=Math.max(-1,Math.min(1,player.position.x*.3));",
    "let cxp=Math.max(-1,Math.min(1,player.position.x*.3));if(ART){const hw=Math.max(0,1-Math.abs(player.position.z+15.5)/6)*Math.max(0,Math.min(1,(player.position.x+1)/3));cxp+=(2.6-cxp)*hw}")
open('index.html','w').write(s);print('ok10c')
s=open('index.html').read()
R10("cxp+=(2.6-cxp)*hw}","cxp+=(3.6-cxp)*hw}")
R10("const fc=ART&&(o.id==='flat'&&HOME_T?HOME_T:FAC[o.id]);if(fc){","const fc=ART&&(o.id==='flat'&&HOME_T?HOME_T:FAC[o.id]);if(fc&&o.id==='flat')o.set=1.0;if(fc){")
open('index.html','w').write(s);print('ok10d')
s=open('index.html').read()
# home camera pose (ChatGPT home r1 P2): on your footpath the camera yaws toward the front and pulls back by the home's width
R10("cxp+=(3.6-cxp)*hw}","cxp+=(3.6-cxp)*hw;window.__hw=hw}")
R10("tmpV.copy(player.position).add(camOff);tmpV.x=cxp+camOff.x;",
    "tmpV.copy(player.position).add(camOff);tmpV.x=cxp+camOff.x;if(ART&&window.__hw>0){camLook.x+=window.__hw*.9}")
open('index.html','w').write(s);print('ok10e')
s=open('index.html').read()
# car in the drive (upgrade prop): ?car=ute|wagon|dualcab|4wd|ev|sports|none, default = the tier's default car
_P=_j.load(open('../../home/home_art.json'));_cars={k[4:]:v['uv'] for k,v in _P['props'].items() if k.startswith('car_')}
_dr={t['id']:t['ext']['drive'] for t in _P['tiers']};_dc={t['id']:[p for p in t['default_props'] if p.startswith('car_')][0][4:] for t in _P['tiers']}
_asp={k[4:]:v['aspect'] for k,v in _P['props'].items() if k.startswith('car_')}
R10("const HOMEFAC=[];","const HOMEFAC=[],CARQ=[];const CARS="+_j.dumps(_cars)+",CARA="+_j.dumps(_asp)+",DRIVE="+_j.dumps(_dr)+",DEFCAR="+_j.dumps(_dc)+";")
R10("put(fc.home?HOMEFAC:FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07));",
    """put(fc.home?HOMEFAC:FACADE,g,0xffffff,L(0,o.fh/2-.02,f+.07));
  if(o.id==='flat'&&ART){const tid=HOMES[HOME-1].id,cq=(location.search.match(/car=(\\w+)/)||[])[1]||DEFCAR[tid];if(CARS[cq]){const dv=DRIVE[tid],W=o.w+.3,cw=dv[2]*W,ch=cw/CARA[cq],cg=new T.PlaneGeometry(cw,ch);cg.userData.rect=CARS[cq];put(CARQ,cg,0xffffff,L((dv[0]-.5)*W,(1-dv[1])*o.fh-.02+ch/2,f+.16))}}""")
R10("if(HOMEFAC.length){","if(CARQ.length){const ct=TL.load('art/home/home_props.webp');ART_M.carM=new T.MeshBasicMaterial({map:ct,vertexColors:true,alphaTest:.45});ART_M.car=new T.Mesh(merge(CARQ,true),ART_M.carM);scene.add(ART_M.car)}\n  if(HOMEFAC.length){")
R10("if(ART_M.homeM)ART_M.homeM.color.setHex(t.fac);","if(ART_M.homeM)ART_M.homeM.color.setHex(t.fac);if(ART_M.carM)ART_M.carM.color.setHex(t.fac);")
open('index.html','w').write(s);print('ok10f')
s=open('index.html').read()
def R11(a,b):
  global s
  assert a in s,'MISSING11 '+a[:70]; s=s.replace(a,b,1)
# round 4 (Producer 18:37): Arena bloom down 18% at golden hour (it out-shouted the street); beams follow
R11("ART_M.arenaGlowM.opacity=.12+.88*t.glow;","ART_M.arenaGlowM.opacity=(.12+.88*t.glow)*(tod==='golden'?.72:1);")
R11("ART_M.beamM.opacity=Math.max(0,t.glow-.3)*.55;","ART_M.beamM.opacity=Math.max(0,t.glow-.3)*.55*(tod==='golden'?.82:1);")
R11("ART_M.arenaM.color.setHex(t.fac).multiplyScalar(1+.18*t.glow)","ART_M.arenaM.color.setHex(t.fac).multiplyScalar(1+.18*t.glow*(tod==='golden'?.6:1))")
# night: a warm pool of light that walks with the player (one additive ground quad, 1 draw call), plus a soft rim on the figure
R11("if(ART_M.porch)ART_M.porch.material.opacity=.15+.75*t.glow;","if(ART_M.porch)ART_M.porch.material.opacity=.15+.75*t.glow;if(ART_M.pool)ART_M.pool.material.opacity=Math.max(0,t.glow-.6)*2.5*.575;")
R11("  // ambient\n","  // ambient\n  if(ART_M.pool){ART_M.pool.position.set(player.position.x,.09,player.position.z);}\n")
R11("ART_M.porch=new T.Points(pg,","{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,'rgba(255,214,150,1)');gr.addColorStop(.3,'rgba(255,198,130,.62)');gr.addColorStop(.62,'rgba(255,180,110,.2)');gr.addColorStop(1,'rgba(255,170,100,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);\n   ART_M.pool=new T.Mesh(new T.PlaneGeometry(4.2,4.2).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,fog:false}));ART_M.pool.renderOrder=3;scene.add(ART_M.pool);}\n  ART_M.porch=new T.Points(pg,")
R11("window.__playerMat.emissive.setHex(t.glow>.9?0x2c241e:0x000000);","window.__playerMat.emissive.setHex(t.glow>.9?0x382c22:0x000000);")
open('index.html','w').write(s);print('ok11')
