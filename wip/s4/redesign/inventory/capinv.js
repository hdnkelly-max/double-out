// Inventory of live screens (main / v4.39) at 390x844, headless. usage: node capinv.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir='/home/claude/live437', OUT=path.resolve('shots'); fs.mkdirSync(OUT,{recursive:true});
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : /\.css$/.test(u)?'text/css':'application/octet-stream' }); r.end(d); }); }).listen(0);
(async()=>{await new Promise(r=>srv.on('listening',r));const base=`http://127.0.0.1:${srv.address().port}/index.html`;
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.route(/cdnjs.*three/, r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('/home/claude/s3bind/node_modules/three/build/three.min.js')}));
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
const log=[];const shot=async(n,ms)=>{await p.waitForTimeout(ms||900);await p.screenshot({path:`${OUT}/${n}.png`});log.push(n)};
const step=async(n,fn,ms)=>{try{await p.evaluate(fn);await shot(n,ms)}catch(e){log.push(n+' ERR '+e.message.slice(0,120))}};
const clean=()=>p.evaluate(()=>{document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.rb-sheet,.rb-veil').forEach(e=>e.remove());});
await p.goto(base,{timeout:180000});await p.waitForTimeout(1800);await shot('01_loading',10);
await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TC_API&&window.C3&&window.TOPS_S3,null,{timeout:240000});await p.waitForTimeout(2500);
await shot('02_first_screen',10);
await step('03_login',()=>{showLogin()});
await step('04_title',()=>{const l=$('login');if(l)l.hidden=true;showTitle()});
await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';save.totThrows=500;newCareer();save.tcWelSeen=1;persist();const l=$('login');if(l)l.hidden=true;try{delete TC_API.st().welPend}catch(e){}});
await step('05_creator',()=>{showCreator()},2500);
await step('06_s3_welcome',()=>{const w=$('s3Wel');if(w){w.hidden=false;w.style.display=''}else throw new Error('no s3Wel')});
await p.evaluate(()=>{const w=$('s3Wel');if(w)w.remove();localStorage.setItem('tops_s3_welcome','1')});
await step('07_tutorial_lesson',()=>{const l=$('lesson');if(l){l.hidden=false}else throw new Error('no lesson')});
await p.evaluate(()=>{const l=$('lesson');if(l)l.hidden=true});
await step('08_hub_circuit',()=>{TOPS_RB.open('circuit')},1500);
// locker sub tabs
for(const k of ['stats','cards','troph']){await step('09_locker_'+k,(k)=>{document.querySelector('#rbTabs [data-t="locker"]').click();},500);
  try{await p.evaluate(k=>{const b=document.querySelector(`#rbApp [data-lk="${k}"]`)||[...document.querySelectorAll('#rbApp button')].find(x=>x.textContent.trim().toLowerCase().startsWith(k));if(b)b.click()},k);await shot('09_locker_'+k,900)}catch(e){log.push('lk '+k+' '+e.message)}}
await step('10_binder',()=>{TC_API.grant('deano','test');TC_API.grant('kauri','test');TC_API.binder()},1500);await clean();
await step('11_trophy_cabinet',()=>{TC_API.cabinet2D()},1500);await clean();
await step('12_tiers',()=>{TC_API.tiersView()},1200);await clean();
await step('13_pack_open',()=>{save.tcIntro=Date.now();TC_API.award('rbtest1','win','test');TC_API.openPicks&&TC_API.openPicks()},2500);await clean();
await step('14_settings_menu',()=>{TOPS_RB.open('circuit');document.getElementById('rbMenu').click()},900);
await clean();await p.evaluate(()=>{document.querySelectorAll('[id*=Menu][class*=open],.rb-menu').forEach(e=>e.remove?e.hidden=true:0)});
await step('15_shop_compare',()=>{TOPS_RB.open('shop');const c=[...document.querySelectorAll('#rbApp .rb-it,#rbApp [data-bar],#rbApp [data-cmp]')];if(c[1])c[1].click();else throw new Error('no cards '+c.length)},1200);
await step('16_shop_setup',()=>{TOPS_RB.open('shop');const b=[...document.querySelectorAll('#rbApp button')].find(x=>/Setup/.test(x.textContent));b&&b.click()},900);
await step('17_old_player',()=>{showPlayer()},1500);
await step('18_old_shop',()=>{showShop()},1500);
await step('19_multiplayer',()=>{openMultiplayer()},2500);
await p.evaluate(()=>{try{window.scrollTo(0,0)}catch(e){}});
await step('20_mp_records',()=>{const r=document.getElementById('mpRecords');if(r)r.scrollIntoView();else throw new Error('no mpRecords')},1500);
await step('21_credits',()=>{showScreen('credits')},1200);
await step('22_levelup_reward',()=>{showHub('play');const c=career(),v=C3.V3();const lv0=v.lv;C3.gainLevels(v,C3.lvNeed(v.lv)+20);C3.showRewardTest({m:{won:true},L:[['Win',120]],ups:[],done:[],before:{lv:lv0,xp:0,bank:c.bank-55,fame:0},after:{},xp:120,cash:55,ranked:true})},2500);
await p.evaluate(()=>{const r=document.getElementById('c3rw');if(r)r.hidden=true});
await step('23_new_look',()=>{TOPS_S3UI.v3NewLook(1)},1500);await clean();
// result after a circuit match
try{await p.evaluate(()=>{const c=career();c.bank=200;persist();TOPS_S3.book('pub_night');TOPS_S3._playNow()});
 await p.waitForFunction(()=>typeof S!=='undefined'&&S&&S.p&&S.p[1],null,{timeout:60000});await p.waitForTimeout(2500);await shot('24_walkon_or_match',10);
 await p.evaluate(()=>{const w=document.getElementById('tcWalk');if(w)w.remove();S.won=true;S.p[0].legs=2;S.p[1].legs=1;S.p[0].pts=900;S.p[0].darts=54;S.p[1].pts=700;S.p[1].darts=54;careerAfterMatch();S.done=true;try{showScreen('result')}catch(e){}try{TOPS_RB_S3RESULT()}catch(e){}});
 await shot('25_result',2500);
}catch(e){log.push('result ERR '+e.message.slice(0,150))}
fs.writeFileSync(OUT+'/log.json',JSON.stringify({log,pe:pe.slice(0,8)},null,1));console.log(JSON.stringify(log),pe.slice(0,4));await b.close();srv.close()})();
