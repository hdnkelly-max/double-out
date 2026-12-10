const {chromium,devices}=require('playwright');const path=require('path');const http=require('http');const fs=require('fs');
const root='/home/claude/src1c';
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}const x=path.extname(f);s.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png'}[x]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:devices['iPhone 13'].userAgent});const p=await ctx.newPage();
const pe=[];p.on('pageerror',e=>pe.push(e.message));await p.route(/cdnjs.*three\.min\.js/,r=>r.fulfill({path:'/home/claude/rig/node_modules/three/build/three.min.js',contentType:'text/javascript'}));await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.addInitScript(()=>{window.TOPS_PORTRIG=1;window.TOPS_PORTK=+(localStorage.getItem('pk')||1.85);try{localStorage.setItem('tops_rebrand','1');}catch(e){}});
await p.goto(`http://localhost:${port}/index.html`);
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof showHub==='function'&&window.TOPS_R&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});
await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;if(!career())newCareer();career().tier=0;save.tcIntro=1;save.tcWelcomed=1;try{persist();}catch(e){}document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());showHub();});
for(let i=0;i<60;i++){const busy=await p.evaluate(()=>{try{const r=TOPS_RIGS();return !!((r.wait&&r.wait.length)||r.loading);}catch(e){return false;}});if(!busy)break;await p.waitForTimeout(500);}await p.waitForTimeout(3000);

await p.evaluate((v)=>{window.TOPS_TRIPO=v;},process.env.TRI==='1');const names=JSON.parse(process.env.NAMES);const res={};
for(const n of names){for(let k=0;k<14;k++){const u=await p.evaluate((n)=>{try{const l=n==='Hayden'?save.look:lookFor(n);return V.portrait(l,n,0,0);}catch(e){return 'ERR '+e.message;}},n);if(u&&u.startsWith('data:')){res[n]=u;break;}if(u&&u.startsWith('ERR')){console.log(n,u);break;}await p.waitForTimeout(1500);}}
for(const n in res)fs.writeFileSync((process.env.PFX||'rg_')+n.replace(/\W/g,'_')+'.png',Buffer.from(res[n].split(',')[1],'base64'));
console.log('got',Object.keys(res).join(','));
console.log('pe',pe.slice(0,3));await b.close();srv.close();})();
