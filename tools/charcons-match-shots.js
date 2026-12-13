// charcons in-match stills: QS='&charcons=0' node tools/charcons-match-shots.js <outdir> <tag> "Terry Jowett,Lisa Tane"  -> the opponent waiting at the oche, 390x844
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const OUT=process.argv[2]||'/tmp/hc',TAG=process.argv[3]||'x',NAMES=(process.argv[4]||'Terry Jowett,Lisa Tane,Scott Mabey').split(',');
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const res={};
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 for(const nm of NAMES){const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;window.TOPS_WAIT=true;try{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');}catch(e){}});await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
  await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1${process.env.QS||""}`);await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
  await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';persist();});await p.reload();await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
  await p.evaluate(n=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;beginMatch({mode:'career',tier:0,p0:'Hayden',oppName:n,oppAvg:45,legs:3,start:501});},nm);
  await p.waitForSelector('.go',{timeout:150000}).catch(()=>{});await p.evaluate(()=>{const g=document.querySelector('.go');if(g)g.click();});await p.waitForTimeout(1500);
  await p.waitForFunction(()=>{const o=TOPS_DBG.opp&&TOPS_DBG.opp();return o&&o.userData&&o.userData.B&&o.userData.B.LeftHandIndex1&&o.userData.B;},null,{timeout:150000}).catch(()=>{});
  for(let i=0;i<20;i++){const has=await p.evaluate(()=>{const g=document.querySelector('.go');return !!(g&&g.offsetParent);});if(has)await p.mouse.click(195,566).catch(()=>{});const gone=!has;if(gone&&i>2)break;await p.waitForTimeout(700);}
  await p.evaluate(()=>{window.TOPS_WAIT=false;try{S.cur=1;S.p[1].ai=true;S.busy=true;}catch(e){}});if(process.env.PRE)await p.evaluate(process.env.PRE);await p.waitForTimeout(3500);
  res[nm]=await p.evaluate(()=>{const o=TOPS_DBG.opp(),B=o.userData.B;o.updateMatrixWorld(true);const W=b=>b.getWorldPosition(new THREE.Vector3());const H=B.LeftHand,hp=W(H),mid=W(B.LeftHandMiddle1);
   // palm direction: from hand toward knuckle; curl check = fingertip vs knuckle along the palm normal (palm normal = cross of knuckle line and finger line, sign fixed by thumb side)
   const out={wait:!!o.userData.waiting,ck:o.userData.ck,tb:!!(window.TOPS_TRIPO)};const tipOf=n=>B[n+'3']||B[n+'2'];
   ['Index','Middle','Ring','Pinky'].forEach(f=>{const k=W(B['LeftHand'+f+'1']),m=W(B['LeftHand'+f+'2']),t=W(B['LeftHand'+f+'3']);const hv=k.clone().sub(hp).normalize();const seg=t.clone().sub(k);out[f]={ang:+(Math.acos(Math.max(-1,Math.min(1,m.clone().sub(k).normalize().dot(hv))))*180/Math.PI).toFixed(0),tipToPalm:+t.distanceTo(hp).toFixed(3),knToPalm:+k.distanceTo(hp).toFixed(3)};});
   const fa=W(B.LeftForeArm);out.wristAng=+(Math.acos(Math.max(-1,Math.min(1,hp.clone().sub(fa).normalize().dot(mid.clone().sub(hp).normalize())))) *180/Math.PI).toFixed(0);return out;});
  await p.screenshot({path:`${OUT}/${TAG}_${nm.replace(/ /g,"_")}_390x844.png`,scale:"css"});await p.screenshot({path:`${OUT}/${TAG}_${nm.replace(/ /g,"_")}_hands.png`,clip:{x:40,y:470,width:310,height:230}});
  if(process.env.EVAL)res[nm].ev=await p.evaluate(process.env.EVAL);
  if(errs.length)res[nm].errs=errs.slice(0,2);await p.close();}
 await b.close();srv.close();console.log(JSON.stringify(res,null,1));})();
