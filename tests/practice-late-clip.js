// Practice starts without waiting for anims.glb (it never walks on). The clip file can land at any moment, even mid-practice. This proves:
//  1 with anims.glb held back, a practice launch (real fresh-page path) starts the match with the player's own character (the figure the pane draws) in the scene (not the stand-in)
//  2 when the clip file lands mid-practice, nothing is rebuilt under the player: same figure object, still visible, match still on, no page error
// usage: node tests/practice-late-clip.js [dir]
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(process.argv[2]||path.resolve(__dirname,'..'));const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css','.jpg':'image/jpeg'};
(async()=>{
 if(!fs.existsSync(path.join(root,'assets/anims.glb'))){console.log('SKIP: no assets/anims.glb in this checkout');return;}
 const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
 await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 let release;const gate=new Promise(r=>release=r);let held=false;
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;});
 await p.route(/anims\.glb/,async r=>{held=true;await gate;r.continue();});
 const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 try{
  await p.goto(`http://localhost:${port}/index.html?s3=1&s4=1&homenew=1`,{timeout:180000});
  await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
  await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';newCareer();save.tcWelSeen=1;save.tcIntro=1;save.tcWelcomed=1;persist();$('login').hidden=true;});
  await p.reload({timeout:180000});await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
  await p.waitForFunction(()=>TOPS_RIGS().ids.includes('hayden'),null,{timeout:180000});await p.waitForTimeout(1500);
  await p.evaluate(()=>{try{career().tier=3;persist();}catch(e){}showHub();});await p.waitForTimeout(1500);
  await p.evaluate(()=>{sessionStorage.removeItem('tcWalkSeen');playPractice();});   // the real launcher: reloads the page, gates on the character files, starts the match
  await p.waitForFunction(()=>typeof S!=='undefined'&&S&&S.practice&&!S.done&&document.body.classList.contains('lk-match'),null,{timeout:120000});await p.waitForTimeout(800);
  const a=await p.evaluate(()=>{const m=V._qa.fpFig();window.__f0=m;return {ck:m&&m.userData&&m.userData.ck,vis:!!(m&&m.visible&&m.parent),loaded:TOPS_ANIMSLOADED(),prac:!!S.practice};});
  ok(held,'the rig held anims.glb back (test setup)');
  ok(a.prac&&a.ck==='hayden'&&a.vis&&!a.loaded,'1 practice starts with the player\'s own character visible while the clip file is still out',a);
  release();await p.waitForFunction(()=>TOPS_ANIMSLOADED(),null,{timeout:60000});await p.waitForTimeout(1500);
  const c=await p.evaluate(()=>{const m=V._qa.fpFig();return {same:m===window.__f0,ck:m&&m.userData&&m.userData.ck,vis:!!(m&&m.visible&&m.parent),on:!!S&&!S.done&&document.body.classList.contains('lk-match')};});
  ok(c.same&&c.ck==='hayden'&&c.vis&&c.on,'2 the clip landing mid-practice leaves the player\'s figure alone and the match on',c);
 }catch(e){f.push('crashed: '+(e.stack||e.message));}
 if(errs.length)f.push('page errors: '+errs.slice(0,2).join(' | '));
 await b.close();srv.close();console.log(f.length?'FAIL\n- '+f.join('\n- '):'PASS: practice starts with the character visible and a late clip changes nothing mid-match');process.exit(f.length?1:0);})();
