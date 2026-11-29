// node flow.js <dir> <outprefix>   : drive the town UI through every state, screenshot each
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]),out=process.argv[3];const T3='/home/claude/s3bind/node_modules/three/build/three.min.js';
(async()=>{const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u=='/')u='/index.html';fs.readFile(path.join(dir,u),(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':u.endsWith('.html')?'text/html':u.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(d)})}).listen(0);
const PORT=srv.address().port;const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:+(process.env.W||390),height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:[['Barlow Condensed','normal',800,'barlow-condensed-latin-800-normal'],['Barlow Condensed','italic',800,'barlow-condensed-latin-800-italic'],['Inter','normal',600,'inter-latin-600-normal'],['Inter','normal',700,'inter-latin-700-normal'],['Inter','normal',800,'inter-latin-700-normal']].map(([f,s,w,n])=>`@font-face{font-family:'${f}';font-style:${s};font-weight:${w};src:url(http://127.0.0.1:${PORT}/fonts/${n}.woff2)}`).join('')}));
await p.route(/fonts\.gstatic/,r=>r.abort());await p.route(/three\.min\.js/,r=>r.fulfill({path:T3,contentType:'application/javascript'}));
await p.goto(`http://127.0.0.1:${PORT}/index.html?fixed=1&back=1`);await p.waitForFunction(()=>window.TOWN&&window.TOWN.PERF.log.length>1,null,{timeout:60000});await p.waitForTimeout(1200);
const S=async n=>{await p.waitForTimeout(700);await p.screenshot({path:`b_${n}.png`})};let taps=0;
await S('1_welcome');await p.click('[data-a=intotown]');taps++;await S('2_street');
await p.click('#hint');taps++;await p.waitForTimeout(4500);await S('3_pub');
await p.click('#card [data-a=play]');taps++;await S('5_walkin');
await p.click('[data-a=oche]');taps++;console.log('taps',taps,'ms',await p.evaluate(()=>window.TOWN_FIRST_MATCH_MS));
console.log('ERRORS',JSON.stringify(errs));await b.close();srv.close()})();
