// Inventory of live screens (main / v4.39) at 390x844, headless. usage: node capinv.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir='/home/claude/live445', OUT=path.resolve('live'); fs.mkdirSync(OUT,{recursive:true});
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : /\.css$/.test(u)?'text/css':'application/octet-stream' }); r.end(d); }); }).listen(0);
(async()=>{await new Promise(r=>srv.on('listening',r));const base=`http://127.0.0.1:${srv.address().port}/index.html`;
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route(/cdnjs.*three/, r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/home/claude/s3bind/node_modules/three/build/three.min.js')}));
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
const log=[];const shot=async(n,ms)=>{await p.waitForTimeout(ms||900);await p.screenshot({path:`${OUT}/${n}.png`});log.push(n)};
const step=async(n,fn,ms)=>{try{await p.evaluate(fn);await shot(n,ms)}catch(e){log.push(n+' ERR '+e.message.slice(0,120))}};
const clean=()=>p.evaluate(()=>{document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.rb-sheet,.rb-veil').forEach(e=>e.remove());});
await p.goto(base+'?s3=1',{timeout:180000});
await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TC_API&&window.C3&&window.TOPS_S3,null,{timeout:240000});await p.waitForTimeout(2500);
await p.evaluate(()=>{const w=$('s3Wel');if(w)w.remove();localStorage.setItem('tops_s3_welcome','1');save.authSeen=true;save.lessonDone=true;save.name='Hayden';save.totThrows=500;newCareer();save.tcWelSeen=1;persist();const l=$('login');if(l)l.hidden=true;try{delete TC_API.st().welPend}catch(e){}});
const openTab=t=>p.evaluate(t=>{clean0();TOPS_RB.open(t)},t);
await p.evaluate(()=>{window.clean0=()=>document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Sheet,#s3Toast').forEach(e=>e.remove())});
// shop: setup part press + darts item press
await openTab('shop');await p.waitForTimeout(800);
const tiles=await p.$$('#rbApp [data-dart], #rbApp .rb-dtile, #rbApp button');log.push('n '+tiles.length);
const info=await p.evaluate(()=>[...document.querySelectorAll('#rbApp *')].filter(e=>/Level 4 · \$45/.test(e.textContent)&&e.children.length<4).map(e=>e.tagName+'.'+e.className+' '+(e.dataset?JSON.stringify(e.dataset):'')).slice(0,4));log.push(JSON.stringify(info));
await step('dart_compare',()=>{const t=[...document.querySelectorAll('#rbApp button,#rbApp [role=button],#rbApp li,#rbApp div')].filter(e=>/Level 4/.test(e.textContent)&&e.offsetParent&&e.children.length<6).pop();if(!t)throw new Error('no tile');t.click()},1200);
await step('dart_compare_scroll',()=>{const sc=[...document.querySelectorAll('#rbApp *')].find(e=>e.scrollHeight>e.clientHeight+40&&/auto|scroll/.test(getComputedStyle(e).overflowY));if(sc)sc.scrollTop=sc.scrollHeight},700);
await step('dart_compare_l2',()=>{const sc=[...document.querySelectorAll('#rbApp *')].find(e=>e.scrollHeight>e.clientHeight+40&&/auto|scroll/.test(getComputedStyle(e).overflowY));if(sc)sc.scrollTop=0;const t=[...document.querySelectorAll('#rbApp button,#rbApp [role=button],#rbApp li,#rbApp div')].filter(e=>/Level/.test(e.textContent)&&e.offsetParent&&e.children.length<6);(t[2]||t[1]).click()},1200);
fs.writeFileSync(OUT+'/log.json',JSON.stringify({log,pe:pe.slice(0,8)},null,1));console.log(JSON.stringify(log),pe.slice(0,4));await b.close();srv.close()})();
