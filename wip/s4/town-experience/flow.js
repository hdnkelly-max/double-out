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
const S=async n=>{await p.waitForTimeout(700);await p.screenshot({path:`${out}_${n}.png`})};
const tapB=async id=>{await p.evaluate(id=>document.querySelector(`[data-b=${id}]`).click(),id);await p.waitForTimeout(5500)};
const close=async()=>{await p.evaluate(()=>{const x=document.querySelector('#card [data-a=close]');x&&x.click()});await p.waitForTimeout(400)};
const click=async sel=>{await p.click(sel);await p.waitForTimeout(500)};
let taps=0;
await go('');await S('01_street');
// first-time path: tap the coach mark (or the pub), pick, play, step up
await click('#hint');taps++;await p.waitForTimeout(4500);await S('02_pub_card');
await click('#card [data-a=pick]');taps++;await S('03_pick');
await click('#card [data-a=play]');taps++;await S('04_walkin');
await click('[data-a=oche]');taps++;const ms=await p.evaluate(()=>window.TOWN_FIRST_MATCH_MS);await S('05_go_goal');
console.log('FIRST MATCH: taps',taps,'ms(headless, includes 4.5s+ waits)',ms);
await click('#go [data-a=restart]');
for(const id of ['tab','chip','rsa','flat','arena']){await tapB(id);await S('06_door_'+id);await close()}
await tapB('tab');await click('#card [data-a=bets]');await S('07_bets');await close();
await tapB('rsa');await click('#card [data-a=honours]');await S('08_honours');await close();
await tapB('flat');await click('#card [data-a=inside]');await S('09_home_inside');await click('#card [data-a=usel][data-k=kit]');await S('09b_inside_kit');await close();
await click('#dock [data-a=circuit]');await S('10_circuit');
await click('#card [data-a=prize]');await click('#card [data-a=prize]');await close();
await tapB('flat');await S('11_flat_affordable');await click('#card [data-a=buyhome]');await p.waitForTimeout(600);await S('12_movein');await click('[data-a=movedin]');await close();await p.waitForTimeout(800);await S('13_street_newhome');
await go('&week=7');await S('14_week7_street');await click('#dock [data-a=tonight]');await S('15_week7_tonight');await close();await tapB('chip');await S('16_week7_chip');
// dock shortcut from a fresh load
await go('');await click('#dock [data-a=tonight]');await S('17_dock_tonight');
console.log('ERRORS',JSON.stringify(errs.slice(0,5)));await b.close();srv.close()})();
