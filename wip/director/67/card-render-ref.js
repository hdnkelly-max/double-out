// doc 59: v2 vs v3 cast captures. node cap59.js <dir> <v3cast 0|1> <out prefix> [names csv]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]),CAST=process.argv[3]==='1',OUT=process.argv[4];const only=(process.argv[5]||'').split(',').filter(Boolean);
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':/\.html$/.test(u)?'text/html':/\.js$/.test(u)?'text/javascript':'application/octet-stream'});r.end(d);});}).listen(0);
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});const p=await (await b.newContext({viewport:{width:700,height:700}})).newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));p.on('console',m=>{if(/v2 hair|s3 dress|Error/i.test(m.text()))pe.push(m.text());});
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.addInitScript(([c,G])=>{window.TOPS_S3FLAG=true;try{localStorage.setItem('tops_s3','1');localStorage.setItem('tops_v2','1');localStorage.setItem('tops_v3','1');localStorage.setItem('tops_s3pros','1');localStorage.setItem('tops_v3cast',c?'1':'0');localStorage.setItem("tops_pers23","0");Object.assign(window,JSON.parse(G));}catch(e){}},[CAST,process.env.G||'{}']);
await p.addInitScript(cd=>{window.__CARD=cd;},process.env.CARD==='1');await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&v3=1&pers23=0`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
await p.evaluate(()=>{V.loadAnims();});await p.waitForFunction(()=>V._qa.animNames().length>0,null,{timeout:180000});
const N=JSON.parse(process.argv[5]||'[]');
const shots=await p.evaluate((N)=>{const Q=V._qa,T=Q.T,R=Q.renderer,gl=R.getContext();const out=[];const S=600;
 const sc=new T.Scene();sc.background=new T.Color(0x2a2a30);const boardC=new T.Vector3(0,1.73,0.045);
 const grab=(cam,w,h)=>{const pr=R.getPixelRatio();const one=bg=>{R.setRenderTarget(null);sc.background=new T.Color(bg);R.setScissorTest(true);R.setViewport(0,0,w/pr,h/pr);R.setScissor(0,0,w/pr,h/pr);R.clear(true,true,true);cam.aspect=w/h;cam.updateProjectionMatrix();R.render(sc,cam);
   const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);R.setScissorTest(false);return px;};
   let px;if(window.__CARD){const b=one(0x000000),wt=one(0xffffff);px=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++){const q=4*i;let a=255-((wt[q]-b[q])+(wt[q+1]-b[q+1])+(wt[q+2]-b[q+2]))/3;a=Math.max(0,Math.min(255,a));px[q+3]=a;for(let c=0;c<3;c++)px[q+c]=a>0?Math.min(255,Math.round(b[q+c]*255/a)):0;}}else px=one(0x2a2a30);
   let bs='';for(let i=0;i<px.length;i+=8192)bs+=String.fromCharCode.apply(null,px.subarray(i,i+8192));return btoa(bs);};
 const cam=new T.PerspectiveCamera(30,1,.05,60);
 for(const [bse,mom,tt] of N){const n=bse.replace(/\W+/g,'')+'_'+mom;const lk=bse==='Deano Marsh'?RIVAL.look:lookFor(bse);let f;try{f=Q.makeFigure(lk,bse,0);}catch(e){out.push({n,err:e.message});continue;}
  sc.add(f);f.position.set(0,0,0);f.rotation.set(0,0,0);if(f.userData.mixer)f.userData.mixer.stopAllAction();
  f.updateMatrixWorld(true);let ok=false;if(mom.startsWith('clip-')){const [_,cn,fr]=mom.split('-');if(f.userData.mixer)f.userData.mixer.stopAllAction();f.userData.act=null;const a=Q.playClip(f,cn,{});if(a){a.time=a.getClip().duration*(+fr);f.userData.mixer.update(0);}if(f.userData.dt)f.userData.dt.visible=false;ok=true;}else if(mom!=='v2idle'){ok=Q.pers(f,mom,tt||0);}if(!ok){Q.poseFigure(f,{phase:'idle'},new T.Vector3(0,1.73,-2.4));}f.updateMatrixWorld(true);if(window.TOPS_V2LIGHT&&TOPS_V2LIGHT.relight)TOPS_V2LIGHT.relight(f);
  const h=f.userData.B.Head.getWorldPosition(new T.Vector3());const shots={};cam.fov=30;
  for(const [k,an,D,cy,ly,w,hh] of window.__CARD?[['card',-22,4.4,-0.3,-0.42,460,690]]:[['body',-18,4.2,-0.35,-0.45,300,450],['face',-25,1.5,0.0,-0.06,400,300],['cam390',-12,2.3,0.04,-0.04,390,390]]){const r=an*Math.PI/180;
   cam.position.set(h.x+Math.sin(r)*D,h.y+cy,h.z-Math.cos(r)*D);cam.lookAt(h.x,h.y+ly,h.z);shots[k]=grab(cam,w,hh);}
  out.push({n,ok,shots});sc.remove(f);try{Q.dispose(f);}catch(e){}}
 return out;},N);
const meta=[];for(const s of shots){if(s.err){console.log(s.n,s.err);continue;}const id=s.n.replace(/\W+/g,'_');for(const k in s.shots)fs.writeFileSync(`${OUT}_${id}_${k}.raw`,Buffer.from(s.shots[k],'base64'));meta.push({n:s.n,ok:s.ok,dbg:s.dbg});}
console.log(JSON.stringify(meta));console.log('errs',pe.slice(0,5).join(' | '));await b.close();srv.close();})();
