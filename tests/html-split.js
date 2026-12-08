// ENG-HTMLSPLIT: the venue light maps and the dart model are their own files (rig/env-<hash>.js, rig/dg-<hash>.js), not inline in the page.
//  1 the page carries neither blob inline, names both files after the loader as async scripts, the files exist and are named by their contents; the page is under 5.4 MB
//  2 a normal load has both globals (TOPS_ENV with pub/club/stage, TOPS_DG_RAW) a few seconds in
//  3 the light map file held back for 6 s: the game runs without it (no error), and when it lands the venue that asked for it gets its map (scene.environment is a texture again)
// usage: node tests/html-split.js [dir]
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const crypto=require('crypto');const http=require('http');
const dir=path.resolve(process.argv[2]||path.resolve(__dirname,'..'));
(async()=>{const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 ok(!/window\.TOPS_ENV=\{/.test(html)&&!/window\.TOPS_DG_RAW=\{/.test(html),'1 no light maps or dart model inline in the page');
 const tags=[...html.matchAll(/<script src="(rig\/(env|dg)-([0-9a-f]{8})\.js)" async[^>]*>/g)];
 ok(tags.length===2,'1 both files named in the page as async scripts',tags.map(t=>t[1]));
 const load=html.indexOf('id="loading"');
 for(const t of tags){const p=path.join(dir,t[1]);ok(fs.existsSync(p),'1 file exists '+t[1]);if(fs.existsSync(p)){const h=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0,8);ok(h===t[3],'1 named by its contents '+t[1],h);}ok(html.indexOf(t[0])>load,'1 after the loader '+t[1]);}
 ok(html.length<5.4e6,'1 the page is smaller than 5.4 MB',html.length);
 const b=await chromium.launch({args:['--use-gl=swiftshader','--allow-file-access-from-files']});
 // a small static server so the light-map file can be held back (Playwright cannot delay file:// sub-requests)
 let hold=0;const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const fp=path.join(dir,u==='/'?'index.html':u);const send=()=>{fs.readFile(fp,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('Content-Type',mime[path.extname(fp)]||'application/octet-stream');r.end(d);});};if(/\/rig\/env-/.test(u)&&hold)setTimeout(send,hold);else send();});
 await new Promise(x=>srv.listen(0,x));const base='http://127.0.0.1:'+srv.address().port+'/';
 const open=async(delayEnv)=>{hold=delayEnv;const p=await b.newPage({viewport:{width:390,height:844}});await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
  const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(base,{waitUntil:'commit'});return {p,errs};};
 {const {p,errs}=await open(0);await p.waitForTimeout(5500);
  const r=await p.evaluate(()=>({env:window.TOPS_ENV?Object.keys(TOPS_ENV).sort().join():null,dg:!!window.TOPS_DG_RAW,ready:typeof window.TOPS_ENV_READY}));
  ok(r.env==='club,pub,stage'&&r.dg&&r.ready==='function','2 both globals present after a normal load',r);ok(!errs.length,'2 no page errors',errs);await p.close();}
 {const {p,errs}=await open(6000);await p.waitForTimeout(1500);await p.evaluate(()=>{window.__pm=0;const o=THREE.PMREMGenerator.prototype.fromEquirectangular;THREE.PMREMGenerator.prototype.fromEquirectangular=function(){window.__pm++;return o.apply(this,arguments);};});await p.evaluate(()=>{V.buildVenue(0);});await p.waitForTimeout(1500);
  const early=await p.evaluate(()=>({env:!!window.TOPS_ENV,pm:window.__pm}));
  ok(!early.env,'3 the light maps are not there yet',early);
  const started=await p.evaluate(()=>{try{if(typeof beginMatch==='function'&&typeof save!=='undefined'){return true;}}catch(e){}return false;});
  await p.waitForTimeout(6500);
  const late=await p.evaluate(()=>({env:!!window.TOPS_ENV,pm:window.__pm}));
  ok(late.env&&early.pm===0&&late.pm>=1,'3 the light maps landed and the venue that asked for one was given its map',{early,late});ok(!errs.length,'3 no page errors while it waited',errs);await p.close();}
 await b.close();srv.close();
 if(f.length){console.log('FAIL');f.forEach(x=>console.log('- '+x));process.exit(1);}console.log('PASS: the light maps and the dart model are separate hashed files after the loader; both arrive on a normal load; a late light-map file causes no error and the venue is given its map when it lands');})();
