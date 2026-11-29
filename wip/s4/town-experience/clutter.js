// node flow.js <dir> <outprefix>   : drive the town UI through every state, screenshot each
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]),out=process.argv[3];const T3='/home/claude/s3bind/node_modules/three/build/three.min.js';
(async()=>{const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':u.endsWith('.html')?'text/html':u.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(d)})}).listen(0);
const PORT=srv.address().port;const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:+(process.env.W||390),height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:[['Barlow Condensed','normal',800,'barlow-condensed-latin-800-normal'],['Barlow Condensed','italic',800,'barlow-condensed-latin-800-italic'],['Inter','normal',600,'inter-latin-600-normal'],['Inter','normal',700,'inter-latin-700-normal'],['Inter','normal',800,'inter-latin-700-normal']].map(([f,s,w,n])=>`@font-face{font-family:'${f}';font-style:${s};font-weight:${w};src:url(http://127.0.0.1:${PORT}/fonts/${n}.woff2)}`).join('')}));
await p.route(/fonts\.gstatic/,r=>r.abort());await p.route(/three\.min\.js/,r=>r.fulfill({path:T3,contentType:'application/javascript'}));
const go=async q=>{await p.goto(`http://127.0.0.1:${PORT}/index.html?fixed=1${q||''}`);await p.waitForFunction(()=>window.TOWN&&window.TOWN.PERF.log.length>1,null,{timeout:60000});await p.waitForTimeout(1500)};
const W=+(process.env.W||390);
await go('&week=7');await p.waitForTimeout(800);await p.screenshot({path:`${out}_w7_${W}.png`});
const ov=await p.evaluate(()=>{const r=[...document.querySelectorAll('.bcn:not(.far)')].map(e=>{const b=e.getBoundingClientRect();return [e.dataset.b,b.left,b.top,b.right,b.bottom]});let n=0;for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){const a=r[i],c=r[j];if(a[1]<c[3]&&a[3]>c[1]&&a[2]<c[4]&&a[4]>c[2])n++}return {shown:r.map(x=>x[0]).join(','),overlaps:n}});
console.log(W,'week7 markers',JSON.stringify(ov));
// bubbles: sample 30s of chatter in week 3, check bounds every 100ms
await go('&week=7');let bad=0,seen=0;for(let i=0;i<300;i++){const r=await p.evaluate(()=>{const b=document.getElementById('bubble');if(!b.classList.contains('on')||getComputedStyle(b).opacity<.5)return null;const x=b.getBoundingClientRect();return [x.left,x.right]});if(r){seen++;if(r[0]<15.5||r[1]>W-15.5)bad++;if(seen===1)await p.screenshot({path:`${out}_bub_${W}.png`})}await p.waitForTimeout(100)}
console.log(W,'bubble frames',seen,'out of bounds',bad,'errors',JSON.stringify(errs.slice(0,3)));await b.close();srv.close()})();
