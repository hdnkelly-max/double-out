// ENG-COLDSTART 3: crowd/pub takes (1.4 MB) wait for the first dart on a page that is slow to load; fast pages are unchanged.
//  1 fast page: TOPS_AFTERTHROW runs at once
//  2 slow page: it holds until save.darts goes up, then runs once
//  3 slow page: the crowd/pub takes are not fetched while it holds (audLoad and the venue set), and are fetched after a dart
// usage: node tests/coldstart-audio.js [dir]
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const http=require('http');
const dir=path.resolve(process.argv[2]||path.resolve(__dirname,'..'));
(async()=>{const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
 let log=[];const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);log.push(u);const fp=path.join(dir,u==='/'?'index.html':u);fs.readFile(fp,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('Content-Type',mime[path.extname(fp)]||'application/octet-stream');r.end(d);});});
 await new Promise(x=>srv.listen(0,x));const base='http://127.0.0.1:'+srv.address().port+'/';
 const b=await chromium.launch({args:['--use-gl=swiftshader','--autoplay-policy=no-user-gesture-required']});
 const open=async slow=>{log=[];const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());if(slow)await p.addInitScript(()=>{window.TOPS_SLOWPAGE=()=>true;});await p.goto(base);await p.waitForTimeout(4000);return p;};
 {const p=await open(false);const r=await p.evaluate(()=>{let n=0;TOPS_AFTERTHROW(()=>n++);return n;});ok(r===1,'1 a fast page runs it at once',r);await p.context().close();}
 {const p=await open(true);await p.evaluate(()=>{window.__n=0;TOPS_AFTERTHROW(()=>window.__n++);});await p.waitForTimeout(1500);const a=await p.evaluate(()=>window.__n);await p.evaluate(()=>{save.darts=(save.darts|0)+1;});await p.waitForTimeout(1500);const c=await p.evaluate(()=>window.__n);await p.waitForTimeout(1200);const d=await p.evaluate(()=>window.__n);
  ok(a===0&&c===1&&d===1,'2 a slow page holds until a dart, then runs once',{a,c,d});
  await p.mouse.click(200,300);await p.evaluate(()=>{try{audioInit();}catch(e){}});await p.waitForTimeout(800);const hasCtx=await p.evaluate(()=>!!(typeof AU!=='undefined'&&AU.ctx));ok(hasCtx,'3 the test has an audio context',hasCtx);
  const v0=log.filter(u=>/voice\/(crowd|pub)_/.test(u)).length;
  await p.evaluate(()=>{try{TOPS_S4PRE&&TOPS_S4PRE();}catch(e){}});await p.waitForTimeout(1500);const v1=log.filter(u=>/voice\/(crowd|pub)_/.test(u)).length;
  ok(v1===v0,'3 the ceremony takes are not fetched while it holds',{v0,v1});
  await p.evaluate(()=>{save.darts=(save.darts|0)+1;});await p.waitForTimeout(2500);const v2=log.filter(u=>/voice\/(crowd|pub)_/.test(u)).length;
  ok(v2>v1,'3 and are fetched after a dart',{v1,v2});await p.context().close();}
 await b.close();srv.close();
 if(f.length){console.log('FAIL');f.forEach(x=>console.log('- '+x));process.exit(1);}console.log('PASS: crowd and pub takes wait for the first dart on a slow-loading page and load at once on a fast one');})();
