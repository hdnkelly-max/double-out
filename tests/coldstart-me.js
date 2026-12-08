// ENG-COLDSTART 1: the player's own figure file (hayden.glb) is not asked for at boot. It waits for the title, the hub, a first tap or 25 s.
//  1 nothing asks for hayden.glb while the page boots and sits on the login screen
//  2 showTitle() asks for it (once)
//  3 a first tap asks for it on a fresh page
//  4 the opponent/stand-in rig the title needs (leonard.glb) is still asked for at boot
// usage: node tests/coldstart-me.js [dir]
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const http=require('http');
const dir=path.resolve(process.argv[2]||path.resolve(__dirname,'..'));
(async()=>{const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
 let log=[];const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);log.push(u);const fp=path.join(dir,u==='/'?'index.html':u);fs.readFile(fp,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('Content-Type',mime[path.extname(fp)]||'application/octet-stream');r.end(d);});});
 await new Promise(x=>srv.listen(0,x));const base='http://127.0.0.1:'+srv.address().port+'/';
 const b=await chromium.launch({args:['--use-gl=swiftshader']});
 const open=async()=>{log=[];const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());await p.goto(base);await p.waitForTimeout(5000);return p;};
 const n=()=>log.filter(u=>/chars\/hayden\.glb/.test(u)).length;
 {const p=await open();ok(n()===0,'1 hayden.glb is not asked for at boot',log.filter(u=>/glb/.test(u)));ok(log.some(u=>/chars\/leonard\.glb/.test(u)),'4 leonard.glb still is',log.filter(u=>/glb/.test(u)));
  await p.evaluate(()=>{showTitle();});await p.waitForTimeout(2500);ok(n()===1,'2 showTitle() asks for it once',n());await p.evaluate(()=>{showTitle();});await p.waitForTimeout(800);ok(n()===1,'2 and not twice',n());await p.context().close();}
 {const p=await open();ok(n()===0,'3 still not asked for on a fresh page',n());await p.mouse.click(200,400);await p.waitForTimeout(2500);ok(n()===1,'3 a first tap asks for it',n());await p.context().close();}
 await b.close();srv.close();
 if(f.length){console.log('FAIL');f.forEach(x=>console.log('- '+x));process.exit(1);}console.log('PASS: the player figure file waits for the title, the hub or a first tap; the page figure still loads at boot');})();
