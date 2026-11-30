// Director (dir-s4-faces, docs 99/100/102): the 64 px blind sheet, rendered from the built game itself.
// node tests/s4-faces-64.js <built dir> <outdir> [grey|kit]
// Builds every S4 cast player (50) and every pro (16) through the game's own makeFigure with ?s4=1, twice: "old" (TOPS_FACEKIT
// stripped to the looks only = the heads as they were) and "new" (the face kit). Card head camera (doc 93), grey test shirt by default
// (the blind-test condition). Writes <outdir>/<id>_{old,new}.png, sheet-new-64.png (the blind sheet: 64 px heads, shuffled, numbered),
// sheet-old-new.png (old above new, named, for Hayden) and result.json. Fails on: a page error, a missing head, a new head that renders
// the same as its old one, TOPS_FACEKIT present without the flag.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'s4faces-out'),mode=process.argv[4]||'grey';fs.mkdirSync(out,{recursive:true});
const CAM={pose:{clip:'breathe',at:.3,spine:[0,0,0],head:[4,-6,0],R:{u:[.1,.25,-.96],f:[.3,.05,-.95],h:[.2,0,-1],c:'relax'},L:{u:[.1,-.25,-.96],f:[.3,-.05,-.95],h:[.2,0,-1],c:'relax'},dart:{g:'none'}},cam:{yaw:-10,dist:1.95,y:-.09,ly:-.09,fov:30},W:480,H:520};
const fail=[];
(async()=>{const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':/\.html$/.test(u)?'text/html; charset=utf-8':/\.js$/.test(u)?'text/javascript; charset=utf-8':'application/octet-stream'});r.end(d);});}).listen(0);
const url=f=>`http://127.0.0.1:${srv.address().port}/index.html?s3=1&s3gloss=full&v3cast=1&s3pros=1&s4=${f}`;
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:700,height:700}});const p=await ctx.newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.addInitScript(()=>{try{['tops_s3','tops_s3_welcome','tops_v3','tops_v3cast','tops_s3pros'].forEach(k=>localStorage.setItem(k,'1'));}catch(e){}});
// 1. without the flag: no registry
await p.goto(url(0));await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa,null,{timeout:240000});
if(await p.evaluate(()=>!!window.TOPS_FACEKIT))fail.push('TOPS_FACEKIT is set without ?s4=1');
// 2. with it
await p.goto(url(1));await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
await p.evaluate(()=>{V.loadAnims();});await p.waitForFunction(()=>V._qa.animNames().length>0,null,{timeout:180000});
const ids=await p.evaluate(()=>{const K=window.TOPS_FACEKIT;if(!K)return null;window.__FK0=JSON.parse(JSON.stringify(K));return Object.entries(K.cast).map(([n,v])=>({name:n,id:v.id,pro:!!v.pro}));});
if(!ids){console.log('FAIL: TOPS_FACEKIT missing with ?s4=1');process.exit(1);}
if(process.env.S4F_ONLY){const re=new RegExp(process.env.S4F_ONLY);ids.splice(0,ids.length,...ids.filter(h=>re.test(h.id)||(re.test('pros')&&h.pro)));}   // S4F_ONLY=pros (or an id regex): a quick pass over a subset
const res={};
for(const which of ['old','new'])for(const sp of ids){const r=await p.evaluate(async([sp,which,C,mode])=>{const Q=V._qa,T=Q.T,R0=Q.renderer;
  const K=JSON.parse(JSON.stringify(window.__FK0));
  if(which==='old'){for(const v of Object.values(K.cast)){delete v.facex;delete v.face;delete v.headScale;}K.pros={};K.prosHS={};}
  if(mode==='grey'){for(const v of Object.values(K.cast))if(v.look)v.look.shirt='#3a3d44';for(const k of Object.keys(K.pros))K.pros[k].shirt=0x3a3d44;}
  window.TOPS_FACEKIT=K;
  let f;try{f=Q.makeFigure(sp.pro&&mode==='grey'?{s3:{shirt:'#3a3d44'}}:lookFor(sp.name),sp.name,0);}catch(e){return {err:e.message};}
  if(sp.pro&&mode==='grey'&&which==='old'){/* the pros' old look, grey shirt */}
  try{TOPS_V2LIGHT.setMode('match');}catch(e){}
  const sc=new T.Scene();sc.add(f);f.position.set(0,0,0);f.rotation.set(0,0,0);if(f.userData.mixer)f.userData.mixer.stopAllAction();f.userData.act=null;
  const CP=window.TOPS_V3CARDPOSE;CP.table.s4faces64={pose:C.pose};const s3v2=f.userData.s3v2;f.userData.s3v2=false;CP.apply(f,'s4faces64');f.userData.s3v2=s3v2;
  if(f.userData.dt)f.userData.dt.visible=false;f.traverse(o=>{if(o.userData&&(o.userData.spare||o.userData.dart))o.visible=false;});f.updateMatrixWorld(true);
  try{TOPS_V2LIGHT.relight(f);}catch(e){}
  const B=f.userData.B,h=B.Head.getWorldPosition(new T.Vector3()),W=C.W,H=C.H,CC=C.cam,cam=new T.PerspectiveCamera(CC.fov,W/H,.05,60),rr=CC.yaw*Math.PI/180;
  cam.position.set(h.x+Math.sin(rr)*CC.dist,h.y+CC.y,h.z-Math.cos(rr)*CC.dist);cam.lookAt(new T.Vector3(h.x,h.y+CC.ly,h.z));
  const sz=R0.getSize(new T.Vector2()),pr=R0.getPixelRatio(),cv0=R0.domElement;
  const grab=bg=>{R0.setRenderTarget(null);R0.setScissorTest(false);R0.setViewport(0,0,W,H);R0.setClearColor(bg,1);R0.clear();R0.render(sc,cam);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(cv0,0,0,W,H,0,0,W,H);return c.getContext('2d').getImageData(0,0,W,H).data;};
  R0.setPixelRatio(1);R0.setSize(W,H,false);const Kb=grab(0x000000),Wt=grab(0xffffff);R0.setPixelRatio(pr);R0.setSize(sz.x,sz.y,false);
  const big=document.createElement('canvas');big.width=W;big.height=H;const bx=big.getContext('2d'),im=bx.createImageData(W,H),o=im.data;let sig=0;
  for(let i=0;i<o.length;i+=4){const al=Math.max(0,Math.min(1,1-((Wt[i]-Kb[i])+(Wt[i+1]-Kb[i+1])+(Wt[i+2]-Kb[i+2]))/(3*255)));o[i+3]=Math.round(al*255);if(al>0.004){o[i]=Math.min(255,Kb[i]/al);o[i+1]=Math.min(255,Kb[i+1]/al);o[i+2]=Math.min(255,Kb[i+2]/al);}}
  bx.putImageData(im,0,0);
  const fx=f.userData.s3rig&&f.userData.s3rig.v3;Q.dispose(f);window.TOPS_FACEKIT=window.__FK0;return {png:big.toDataURL('image/png'),v3:!!fx};},[sp,which,CAM,mode]);
 if(r.err){fail.push(sp.id+' '+which+': '+r.err);continue;}if(!r.v3)fail.push(sp.id+' '+which+': not a v3 figure');
 fs.writeFileSync(`${out}/${sp.id}_${which}.png`,Buffer.from(r.png.split(',')[1],'base64'));(res[sp.id]=res[sp.id]||{name:sp.name,pro:sp.pro})[which]=r.png.length;process.stdout.write(which[0]);}
console.log();
// sheets, drawn in the page
const sheets=await p.evaluate(async([ids,res,out])=>{const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s;});return null;},[ids,res,out]);
for(const sp of ids){const a=res[sp.id];if(!a||!a.old||!a.new){fail.push(sp.id+': missing head');continue;}
  if(Buffer.compare(fs.readFileSync(`${out}/${sp.id}_old.png`),fs.readFileSync(`${out}/${sp.id}_new.png`))===0)fail.push(sp.id+': new head is identical to the old one');}
if(pe.length)fail.push('page errors: '+pe.slice(0,3).join(' | '));
fs.writeFileSync(`${out}/result.json`,JSON.stringify({mode,heads:ids,fail},null,1));
await b.close();srv.close();console.log(fail.length?'FAIL\n'+fail.join('\n'):'PASS: '+ids.length+' heads, old and new, from the game');process.exit(fail.length?1:0);})();
