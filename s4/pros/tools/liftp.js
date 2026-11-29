// S4 trophy card figure: v3 figure in a two-hand overhead trophy lift, holding TOPS_TROPHY. node lift.js <built dir> <outdir> '<[{id,name,trophy,opts}]>' '<pose json>'
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]),out=process.argv[3],specs=JSON.parse(process.argv[4]),POSE=JSON.parse(process.argv[5]||'null');fs.mkdirSync(out,{recursive:true});
const TJ=fs.readFileSync(process.env.TJ,'utf8');
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':/\.html$/.test(u)?'text/html; charset=utf-8':/\.js$/.test(u)?'text/javascript; charset=utf-8':'application/octet-stream'});r.end(d);});}).listen(0);
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});const p=await (await b.newContext({viewport:{width:700,height:700}})).newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.addInitScript(()=>{try{localStorage.setItem('tops_s3','1');localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_v3','1');localStorage.setItem('tops_v3cast','1');localStorage.setItem('tops_s3pros','1');}catch(e){}});
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&s3gloss=full&v3cast=1&s3pros=1`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
await p.evaluate(()=>{V.loadAnims();});await p.waitForFunction(()=>V._qa.animNames().length>0,null,{timeout:180000});
await p.addScriptTag({content:TJ});
for(const sp of specs){const r=await p.evaluate(async([sp,POSE])=>{const Q=V._qa,T=Q.T,R0=Q.renderer;window.TOPS_FACEX=sp.facex?{'*':sp.facex}:null;window.__FK=sp.facex||null;window.TOPS_KITX=sp.kit?{'*':sp.kit}:null;let f;try{f=Q.makeFigure(sp.look?Object.assign(lookFor(sp.name),{s3:sp.look}):lookFor(sp.name),sp.name,0);}catch(e){return {err:e.message};}
  try{TOPS_V2LIGHT.setMode('match');}catch(e){}const hb=[];f.traverse(o=>{if(o.isBone)hb.push(o.name);if(sp.headS&&o.isBone&&/head$/i.test(o.name)&&!/top|end/i.test(o.name))o.scale.set(sp.headS[0],sp.headS[1],sp.headS[0]);});if(sp.dumpBones)window.__hb=hb;
  const sc=new T.Scene();sc.add(f);f.position.set(0,0,0);f.rotation.set(0,0,0);if(f.userData.mixer)f.userData.mixer.stopAllAction();f.userData.act=null;
  const CP=window.TOPS_V3CARDPOSE;const tr=sp.trophy?TOPS_TROPHY.build(T,sp.trophy,Object.assign({name:sp.plate||'YOUR NAME'},sp.opts||{})):new T.Group();const spec=TOPS_TROPHY.spec(sp.trophy)||{h:.3};const KS=POSE.scale==="auto"?Math.min(2.1,Math.max(1.3,.58/spec.h)):(POSE.scale||1);tr.scale.setScalar(KS);
  const bb=new T.Box3().setFromObject(tr),tw=bb.max.x-bb.min.x;const P=JSON.parse(JSON.stringify(POSE.pose));if(sp.face&&!sp.keepPoseFace)P.face=sp.face;
  const sp2=POSE.onehand?0:Math.max(-.2,Math.min(.35,(tw-.3)*1.2));P.R.u[1]+=sp2;P.L.u[1]-=sp2;   // hands spread with the trophy width
  CP.table.s4lift={pose:P};const s3v2=f.userData.s3v2;if(POSE.noclear)f.userData.s3v2=false;CP.apply(f,'s4lift');f.userData.s3v2=s3v2;if(f.userData.dt)f.userData.dt.visible=false;f.traverse(o=>{if(o.userData&&(o.userData.spare||o.userData.dart))o.visible=false;});f.updateMatrixWorld(true);
  const B=f.userData.B,w=n=>B[n].getWorldPosition(new T.Vector3());const gr=s=>w(s+'Hand').lerp(w(s+'HandMiddle1'),.7);const gR=gr('Right'),gL=gr('Left'),mid=POSE.onehand?gR.clone():gR.clone().lerp(gL,.5);
  const gy=(sp.grip!=null?sp.grip:POSE.grip[sp.trophy]!=null?POSE.grip[sp.trophy]:.62)*spec.h;const PO=(POSE.prop&&POSE.prop[sp.trophy])||{};tr.rotation.y=Math.PI+(PO.ry||0);tr.rotation.z=(PO.rz!=null?PO.rz:(POSE.trz||0));tr.position.set(mid.x+(PO.dx||0),mid.y-gy*KS+(PO.dy||0),mid.z+(POSE.dz||0)+(PO.dz||0));sc.add(tr);
  try{TOPS_V2LIGHT.relight(f);}catch(e){}
  const h=w('Head'),W=POSE.W||1000,H=POSE.H||1500,C=POSE.cam,cam=new T.PerspectiveCamera(C.fov,W/H,.05,60),rr=C.yaw*Math.PI/180;cam.position.set(h.x+Math.sin(rr)*C.dist,h.y+C.y,h.z-Math.cos(rr)*C.dist);cam.lookAt(new T.Vector3(h.x,h.y+C.ly,h.z));
  const env=new T.PMREMGenerator(R0).fromScene(new T.RoomEnvironment(),.04).texture;tr.traverse(o=>{if(o.isMesh&&o.material&&!o.material.envMap){o.material=o.material.clone();o.material.envMap=env;o.material.envMapIntensity=(o.material.envMapIntensity||1)*1.7;o.material.needsUpdate=true;}});
  const sz=R0.getSize(new T.Vector2()),pr=R0.getPixelRatio(),cv0=R0.domElement;
  const grab=bg=>{R0.setRenderTarget(null);R0.setScissorTest(false);R0.setViewport(0,0,W,H);R0.setClearColor(bg,1);R0.clear();R0.render(sc,cam);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(cv0,0,0,W,H,0,0,W,H);return c.getContext('2d').getImageData(0,0,W,H).data;};
  R0.setPixelRatio(1);R0.setSize(W,H,false);const K=grab(0x000000),Wt=grab(0xffffff);R0.setPixelRatio(pr);R0.setSize(sz.x,sz.y,false);
  const big=document.createElement('canvas');big.width=W;big.height=H;const bx=big.getContext('2d'),im=bx.createImageData(W,H),o=im.data;
  for(let i=0;i<o.length;i+=4){const al=Math.max(0,Math.min(1,1-((Wt[i]-K[i])+(Wt[i+1]-K[i+1])+(Wt[i+2]-K[i+2]))/(3*255)));o[i+3]=Math.round(al*255);if(al>0.004){o[i]=Math.min(255,K[i]/al);o[i+1]=Math.min(255,K[i+1]/al);o[i+2]=Math.min(255,K[i+2]/al);}}
  bx.putImageData(im,0,0);Q.dispose(f);return {png:big.toDataURL('image/png'),hands:[gR.toArray(),gL.toArray()].map(a=>a.map(v=>+v.toFixed(3))),head:h.toArray().map(v=>+v.toFixed(3))};},[sp,POSE]);
 if(r.err){console.log(sp.id,'ERR',r.err);continue;}fs.writeFileSync(`${out}/${sp.id}.png`,Buffer.from(r.png.split(',')[1],'base64'));console.log(sp.id,JSON.stringify({hands:r.hands,head:r.head}));}
if(pe.length)console.log('ERR',pe.slice(0,3).join(' | '));await b.close();srv.close();})();
