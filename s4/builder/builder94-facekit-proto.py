# doc 94 face kit: the prototype patch applied to the doc-92 rig build (c93 index.html).
# Each R.append((old, new)) is one change. Engine: port the NEW halves into the rig; the prototype reads per-face eye values from window.__FK, the real version must read them from the figure's v3face.
# patch97.py: doc 93b face kit prototype on the doc-92 build (c93/build) -> c97/build
import shutil,os,sys
src='../c93/build';dst='build'
if not os.path.exists(dst):shutil.copytree(src,dst)
s=open(src+'/index.html',encoding='utf-8').read()
R=[]
# 1 eyes per face: size, width, height, spacing, height offset (prototype reads window.__FK, set per figure before build)
R.append(("const V3EYE={dx:178,get v(){return 0.455+(window.TOPS_EYE17!==0?(window.TOPS_EYE_DV!=null?window.TOPS_EYE_DV:0.025):0);},rx:83,ry:92};",
 "const V3EYE={get dx(){return 178*((window.__FK&&__FK.eyeDx)||1);},get v(){return 0.455+(window.TOPS_EYE17!==0?(window.TOPS_EYE_DV!=null?window.TOPS_EYE_DV:0.025):0)+((window.__FK&&__FK.eyeDv)||0);},get rx(){return 83*((window.__FK&&__FK.eyeS)||1)*((window.__FK&&__FK.eyeW)||1);},get ry(){return 92*((window.__FK&&__FK.eyeS)||1)*((window.__FK&&__FK.eyeH)||1);}};/* doc 93b face kit: per-face eye size and spacing */"))
# 2 head shapes: long, round, square jaw, heart, wide cheeks, double chin (lower face only, the cranium under the hair is untouched)
R.append(("  const p=new T.Vector3(d.x*R[0]*sx,d.y*R[1]*sy,d.z*R[2]*sz);const ph=Math.atan2(d.x,d.z)",
 "  const HS=FP&&FP.hs;if(HS){const y=d.y,lo=smf(0.15,-0.9,y);sy*=1+(HS.long||0)*0.12*lo-(HS.round||0)*0.12*lo;sx*=1-(HS.long||0)*0.1*lo+(HS.round||0)*0.12*lo+(HS.wide||0)*0.3*gs(y,-0.3,0.3);sx*=1+(HS.sq||0)*0.36*smf(-0.25,-0.8,y);sy*=1-(HS.sq||0)*0.07*smf(-0.7,-1,y);sx*=1-(HS.heart||0)*0.34*smf(-0.2,-0.95,y);sx*=1+(HS.heart||0)*0.06*gs(y,0.05,0.2);}\n  const p=new T.Vector3(d.x*R[0]*sx,d.y*R[1]*sy,d.z*R[2]*sz);const ph=Math.atan2(d.x,d.z)"))
R.append(("p.multiplyScalar(1+ch+mz+br);p.z+=0.032*R[2]*(cheek||1)",
 "p.multiplyScalar(1+ch+mz+br);if(HS&&HS.dchin){const k=HS.dchin*0.16*gs(th,2.5,0.22)*gs(ph,0,0.9);p.multiplyScalar(1+k);p.y-=k*0.5*R[1];}p.z+=0.032*R[2]*(cheek||1)"))
# 3 resting lids: sleepy top lid (lidT), squint lower lid (lidB)
R.append(("const LD0=EX.lid?(EX.lid[i]||0):0,LW0=EX.low?(EX.low[i]||0):0;x.save();x.translate(cx,ey);v3Eye64(x,i,RX,RY,Object.assign({},Fp,{squint:Math.max(Fp.squint||0,LD0/1.1)}),sk,EX.look,LW0);",
 "const LD0=EX.lid?(EX.lid[i]||0):0,LW0=Math.max(EX.low?(EX.low[i]||0):0,Fp.lidB||0);x.save();x.translate(cx,ey);v3Eye64(x,i,RX,RY,Object.assign({},Fp,{squint:Math.max(Fp.squint||0,LD0/1.1,Fp.lidT||0)}),sk,EX.look,LW0);"))
# 4 noses: per-face ellipsoid shape and offset
R.append(("const NS=N65?NP.k:1,ng=ell(0.058*(L.nose||1)*NK*NS,0.047*NK*NS*(N65?1.04:1),0.05*NK*NS*(N65?1.08:1),20,14);",
 "const NS=N65?NP.k:1,NT=Object.assign({x:1,y:1,z:1,dy:0,dz:0,rx:0},FP.nt||{}),ng=ell(0.058*(L.nose||1)*NK*NS*NT.x,0.047*NK*NS*(N65?1.04:1)*NT.y,0.05*NK*NS*(N65?1.08:1)*NT.z,20,14);"))
R.append(("nmh.castShadow=false;if(window.TOPS_NOSETEST)","nmh.castShadow=false;nmh.position.y+=NT.dy;nmh.position.z+=NT.dz;nmh.rotation.x=NT.rx;if(FP.nt&&FP.nt.bridge){const bg=ell(0.03*NT.x,0.05,0.035,14,10);const bm=mesh(bg,skin,head,0,nmh.position.y+0.045,nmh.position.z-0.012);bm.castShadow=false;}if(window.TOPS_NOSETEST)"))
# 5 ears: stick-out angle
R.append(("const e=mesh(ell(0.032*EK,0.082*EK,0.058*EK,16,12),skin,head,ex,-0.02,-0.015);e.rotation.y=s*0.32;",
 "const e=mesh(ell(0.032*EK,0.082*EK,0.058*EK,16,12),skin,head,ex,-0.02,-0.015);e.rotation.y=s*(0.32+(FP.earOut||0));"))
R.append(("/* r21: ears per character (earK) */ie.rotation.y=s*0.32;","/* r21: ears per character (earK) */ie.rotation.y=s*(0.32+(FP.earOut||0));"))
# 6 freckles, scar, cheek blush on the face sheet (after the age lines, before the mouth)
R.append(("  const M17=window.TOPS_MOUTH17!==0&&window.TOPS_MOUTH16!==0;",
 """  {/* doc 93b face kit: freckles, scar, cheek blush */const ey0=H*E.v;
   if(Fp.freck){let sd=4242;const rn=()=>{sd=(sd*1103515245+12345)>>>0;return sd/4294967296;};x.save();x.fillStyle=Fp.freckC||'#8a4426';for(const s of[-1,1])for(let k=0;k<Fp.freck*16;k++){const a=rn()*Math.PI*2,r=Math.sqrt(rn());x.globalAlpha=.5+rn()*.4;x.beginPath();x.arc(W/2+s*(E.dx-10)+Math.cos(a)*r*120,ey0+E.ry+62+Math.sin(a)*r*46,6+rn()*5,0,7);x.fill();}
    for(let k=0;k<Fp.freck*7;k++){x.globalAlpha=.5;x.beginPath();x.arc(W/2+(rn()-.5)*70,ey0+40+rn()*50,5+rn()*3,0,7);x.fill();}x.restore();}
   if(Fp.hs&&Fp.hs.dchin){x.save();x.lineCap='round';x.strokeStyle='rgba(90,40,25,.38)';x.lineWidth=12;x.beginPath();x.moveTo(W/2-170,H*0.728+170);x.quadraticCurveTo(W/2,H*0.728+235,W/2+170,H*0.728+170);x.stroke();x.restore();}
   if(Fp.blush){for(const s of[-1,1]){const g=x.createRadialGradient(W/2+s*(E.dx+30),ey0+E.ry+70,10,W/2+s*(E.dx+30),ey0+E.ry+70,130);g.addColorStop(0,`rgba(225,80,70,${.42*Fp.blush})`);g.addColorStop(1,'rgba(225,80,70,0)');x.fillStyle=g;x.fillRect(0,0,W,H);}}
   if(Fp.scar){const s=Fp.scar>0?1:-1,cx0=W/2+s*E.dx;x.save();x.lineCap='round';for(const [a,b] of [[[cx0-s*34,ey0-E.ry-95],[cx0+s*6,ey0-E.ry-12]],[[cx0+s*16,ey0+E.ry+14],[cx0+s*54,ey0+E.ry+120]]]){x.strokeStyle='rgba(60,20,15,.45)';x.lineWidth=24;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();x.strokeStyle='rgba(240,190,170,.95)';x.lineWidth=11;x.stroke();for(let t=0.25;t<0.9;t+=0.3){const mx=a[0]+(b[0]-a[0])*t,my2=a[1]+(b[1]-a[1])*t;x.strokeStyle='rgba(240,190,170,.85)';x.lineWidth=6;x.beginPath();x.moveTo(mx-14,my2+4);x.lineTo(mx+14,my2-4);x.stroke();}}x.restore();}}
  const M17=window.TOPS_MOUTH17!==0&&window.TOPS_MOUTH16!==0;"""))
# 7 gap tooth on the open grin
R.append(("x.bezierCurveTo(W/2+mw*0.12,my-22,W/2+mw*0.4,my-30,rc[0]-mw*0.08,rc[1]-6);x.stroke();\n  return c;}",
 "x.bezierCurveTo(W/2+mw*0.12,my-22,W/2+mw*0.4,my-30,rc[0]-mw*0.08,rc[1]-6);x.stroke();\n  if(Fp.gap){x.fillStyle='#2a0c0a';x.beginPath();x.ellipse(W/2+(Fp.gapX||0),my-2,13,30,0,0,7);x.fill();}\n  return c;}"))
# 8 glasses frames: colour, rim weight, shape (round or square), size
R.append(("const gm=v2M(SR?0x2a2420:0x111111,'shoe'),F=V3P.face;","const GX=Object.assign({c:null,t:1,w:1,h:1,sq:0},FP.gl||{});const gm=v2M(GX.c!=null?GX.c:(SR?0x2a2420:0x111111),GX.c!=null&&GX.metal?'trim':'shoe'),F=V3P.face;"))
R.append(("const lr=V3EYE.rx/1024*F.phi[1]*R[0]*1.35*(SR?0.92:1),lh=V3EYE.ry/640*F.theta[1]*R[1]*1.12*(SR?0.92:1);","const lr=V3EYE.rx/1024*F.phi[1]*R[0]*1.35*(SR?0.92:1)*GX.w,lh=V3EYE.ry/640*F.theta[1]*R[1]*1.12*(SR?0.92:1)*GX.h;"))
R.append(("const o=mesh(new T.TorusGeometry(.962,SR?.09:.12,8,24),gm,head,e.x+n.x*.022,e.y+n.y*.022,e.z+n.z*.022);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);",
 "const tg=new T.TorusGeometry(.962,(SR?.09:.12)*GX.t,8,GX.sq?4:24);if(GX.sq){tg.rotateZ(Math.PI/4);tg.scale(1.06,1.06,1);}const o=mesh(tg,gm,head,e.x+n.x*.022,e.y+n.y*.022,e.z+n.z*.022);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);"))
for a,b in R:
  n=s.count(a)
  if n!=1:print('MISS',n,a[:70]);sys.exit(1)
  s=s.replace(a,b)
open(dst+'/index.html','w',encoding='utf-8').write(s);print('patched',len(R))
