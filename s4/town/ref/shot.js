// node shot.js <dir> <outprefix> [tods]  : serve dir, screenshot the street at each time of day
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]),out=process.argv[3],tods=(process.argv[4]||'golden').split(',');
const T3='/home/claude/tops/node_modules/three/build/three.min.js';
(async()=>{const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':u.endsWith('.html')?'text/html':u.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
for(const t of tods){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()=='error')errs.push(m.text())});
 await p.route(/three\.min\.js/,r=>r.fulfill({path:T3,contentType:'application/javascript'}));
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?tod=${t}&fps=1&fixed=1${process.env.Q||''}`);
 await p.waitForFunction(()=>window.TOWN&&window.TOWN.PERF.log.length>1,null,{timeout:60000}).catch(e=>{console.log('ERRS',errs.join(' | '));throw e});await p.waitForTimeout(2500);
 if(process.env.WALK){await p.evaluate(z=>{window.TOWN.player.position.set(0,0,+z)},process.env.WALK);await p.waitForTimeout(2500)}
 await p.screenshot({path:`${out}_${t}.png`});console.log(t,JSON.stringify(await p.evaluate(()=>window.TOWN.state())),errs.slice(0,4).join(' | '));await ctx.close()}
await b.close();srv.close()})();
