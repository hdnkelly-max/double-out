// ENG-RESET (Hayden 14:14 / 14:19): after every match, once its result is saved, a fresh page behind a loading screen, on every device.
// node tests/_reset-core.js <dir>   (served over http; rebrand on; real taps for Walk on, the result/reward/pack/message screens and Quit)
// Per profile (iPhone 390, Android 412, desktop 1366), as a guest:
//  1. match 1 played to a win (the player's legs are checked out on D20), then through the result and reward screens to the hub: the page
//     reloads exactly once, only after the match is over (live=false at unload), after the save is written; the hub opens again with no
//     title or login, the loading bar finishes, TOPS_RESET.last.ms is set; career, cards, settings, look, switches identical after it.
//  2. a reset can't run during a match: TOPS_RESET.go() called mid-match does nothing (no reload).
//  3. match 2 quit (Menu, Quit, Forfeit) -> hub -> a second reload; the quit match's perf row carries reset_ms and reset_n (per-OS load time).
// iPhone only, signed-in cases (the game's cloud client replaced by a stub that answers like the server):
//  4. cloud save confirmed -> reset; on the new page an older cloud copy is not adopted over it, a newer one is; 5. cloud save refused ->
//     no reset, hub stays, 'reset_skip' logged; 6. cloud save slower than 5 s -> no reset; 7. another push acknowledged but the reset's own
//     push fails -> no reset; 8. 'Test: no fresh start between matches' on -> no reset.
// iPhone only, guest: 9. a reward card still to show (C3.pending) holds the reset until it's gone; 10. a stale flag (an app closed during
//     the loading screen and reopened later) boots normally.
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]||path.join(__dirname,'..'));const ONLY=process.env.ONLY||'';
const types={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.css':'text/css'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(dir,u==='/'?'index.html':u);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}/* PAGES=1: GitHub Pages' caching (max-age=600 + ETag, 304 on a match), so a reload behaves like the live site */
 const h={'content-type':types[path.extname(f)]||'application/octet-stream'};if(process.env.PAGES){const et='"'+d.length+'-'+fs.statSync(f).mtimeMs+'"';h['cache-control']='max-age=600';h.etag=et;if(q.headers['if-none-match']===et){r.writeHead(304,h);r.end();return;}}
 srv.bytes=(srv.bytes||0)+d.length;(srv.log=srv.log||[]).push(u+' '+d.length);r.writeHead(200,h);r.end(d);});}).listen(0);
const URL0=`http://127.0.0.1:${srv.address().port}/index.html`;
/* PAGES=1 also keeps the browser's HTTP cache on: Playwright's page.route() turns it off, so the outside hosts are made unreachable by DNS instead */
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'].concat(process.env.PAGES?['--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9, MAP cdn.jsdelivr.net 127.0.0.1:9, MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9, MAP cdnjs.cloudflare.com 127.0.0.1:9']:[])});
const T00=Date.now();const out=[];out.push=function(o){console.log(Math.round((Date.now()-T00)/1000)+'s '+JSON.stringify(o));return Array.prototype.push.call(this,o);};const fails=[];const F=(tag,m)=>{console.log(Math.round((Date.now()-T00)/1000)+'s FAIL '+tag+': '+m);fails.push(tag+': '+m);};
const PROF={iphone:{viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:devices['iPhone 13'].userAgent},
 android:{viewport:{width:412,height:915},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'},
 desktop:{viewport:{width:1366,height:768},hasTouch:false,isMobile:false}};
/* big files the server sent since the last call (what a reset downloads) */
const big=()=>{const l=srv.log||[];srv.log=[];return l.filter(x=>+x.split(' ').pop()>100000).map(x=>x.replace(/^\//,''));};
const page=async(prof)=>{const ctx=await b.newContext(PROF[prof]);const p=await ctx.newPage();if(process.env.THROTTLE){const c=await ctx.newCDPSession(p);await c.send('Network.enable');const kb=+process.env.THROTTLE;await c.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:kb*1024/8,uploadThroughput:kb*1024/8});}if(!process.env.PAGES)await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
 const st={loads:0,pe:[]};p.on('pageerror',e=>st.pe.push(e.message));p.on('console',m=>{const t=m.text();if(/reset_|runLaunch|drill/i.test(t))(st.con=st.con||[]).push(t.slice(0,200));});p.on('load',()=>st.loads++);
 await p.addInitScript(()=>{/* speed: no GPU drawing (SwiftShader is CPU) and the game's own timers at 0.2x; the reset's waits run on Date.now, unscaled */
  const iv=setInterval(()=>{try{if(window.V&&V._qa&&V._qa.renderer){V._qa.renderer.render=function(){};clearInterval(iv);}}catch(e){}},50);
  {const iv0=setInterval(()=>{try{if(window.TOPS_RESET_MS!=null&&window.__dig&&!window.__digHub){window.__digHub=__dig();clearInterval(iv0);}}catch(e){}},5);}/* the state on the new page at the hub, before a held start runs */
const st0=window.setTimeout;window.__st0=st0;window.setTimeout=(f,ms,...a)=>st0(f,Math.max(0,(ms||0)*0.2),...a);
  try{if(!sessionStorage.getItem('__i')){sessionStorage.setItem('__i','1');localStorage.setItem('tops_rebrand','1');localStorage.setItem('tops_q20_app','nowalk');}}catch(e){}
  /* at unload: was a match live, and the state the next page must show */
  addEventListener('beforeunload',()=>{try{const live=typeof S!=='undefined'&&S&&!S.done;sessionStorage.setItem('__snap',JSON.stringify({live,dig:window.__dig?__dig():null}));}catch(e){}});
  window.__dig=()=>{let tc=null;try{tc=JSON.stringify(save.tc||null);}catch(e){}const c=Object.assign({},career()||{});/* next = the next fixture, worked out when the hub asks for it (null right after a match) */delete c.next;return {career:JSON.stringify(c),slot:save.slot||'career',name:save.name,matches:save.matches||0,look:JSON.stringify(save.look||{}),walkon:save.walkon||null,
   tc,audio:localStorage.getItem('doubleout_audio'),q20:localStorage.getItem('tops_q20_app'),rb:localStorage.getItem('tops_rebrand'),saveKeys:Object.keys(save).sort().join(' ')};};});
 await p.goto(URL0);return {p,ctx,st};};
const ready=p=>p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&window.TOPS_RESET&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:300000});
const hubShown=p=>p.evaluate(()=>{const a=document.getElementById('rbApp');const l=document.getElementById('loading');return !!(a&&!a.hidden&&a.getClientRects().length)&&!!(l&&l.classList.contains('gone'))&&!(typeof S!=='undefined'&&S&&!S.done);});
const fresh=async p=>{await ready(p);await p.evaluate(()=>{/* the test drives the game from here (it sets the save up itself), so the boot is over: the loader's 45 s cover (v16) would otherwise put the offline login over the hub of a slow case, because the blocked CDN leaves netBoot unfinished */window.TOPS_BOOTEND=window.TOPS_BOOTEND||Date.now();save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;newCareer();save.walkon='off';save.tcIntro=1;save.tcWelcomed=1;try{if(save.tc)delete save.tc.welPend;}catch(e){}try{persist();}catch(e){}document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());showHub();});
 /* CI-STABILITY 5 Dec: wait (condition, not a sleep) until v16's boot watcher is done (TOPS_BOOT_MS: the loader lifted, or its 45 s cover
    put the offline login up on a slow runner, research/105). Only then does the recovery below run, so the cover can't land on the hub later */
 await p.waitForFunction(()=>window.TOPS_BOOT_MS!=null,null,{timeout:120000,polling:100}).catch(()=>{});
 for(let i=0;i<40;i++){const busy=await p.evaluate(()=>{try{const r=TOPS_RIGS();return !!((r.wait&&r.wait.length)||r.loading);}catch(e){return false;}});if(!busy)break;await p.waitForTimeout(250);}await p.waitForTimeout(800);
 /* the first page's own boot (the blocked sign-in ending on the login or title screen) can land after the setup: back to the hub, as a player's Continue would */
 for(let i=0;i<60;i++){if(await vis(p,'#rbGo')||await vis(p,'#s3Go')||await vis(p,'#rbMain .rb-primary')||await vis(p,'#rbApp .s4hh-go'))break;await p.evaluate(()=>{try{/* a first-launch lesson the boot started on its own (seen on desktop with the 0.2x timers) */if(typeof S!=='undefined'&&S&&!S.done){S.done=true;S=null;}}catch(e){}try{$('login').hidden=true;showHub();}catch(e){}});await p.waitForTimeout(500);}};
const vis=(p,sel)=>p.evaluate(sel=>{const e=document.querySelector(sel);return !!(e&&e.getClientRects().length&&!e.disabled&&getComputedStyle(e).visibility!=='hidden');},sel).catch(()=>false);
const tap=async(p,sel,touch)=>{if(!(await vis(p,sel)))return false;try{if(touch)await p.locator(sel).first().tap({timeout:10000});else await p.locator(sel).first().click({timeout:3000});return true;}catch(e){tap.err=e.message.split('\n').filter(l=>/intercepts|not stable|outside|not visible|scroll/.test(l)).slice(-2).join(' | ')||e.message.split('\n')[0];
 /* desktop: report what blocked a real click, then press the button as a keyboard user would (focus + Enter), so the run goes on */
 if(!touch){tap.blocked=(tap.blocked||[]).concat([sel+': '+tap.err.slice(0,200)]);try{await p.focus(sel);await p.keyboard.press('Enter');return true;}catch(x){}}return false;}};
/* Season 3 is on by default now: the hub is the Circuit (no #rbGo). Its welcome closes, the first event you can afford is booked with a real
   tap on Book it, and Walk on is #s3Go */
const s3Walk=async(p,touch)=>{for(let k=0;k<3;k++){const r=await s3Walk1(p,touch);if(r)return r;await p.waitForTimeout(700);}return false;};/* Q&D 30 Nov: a sheet still settling ('not stable' / something over it) gets two more tries */
const s3Walk1=async(p,touch)=>{await p.evaluate(()=>{const w=document.getElementById('s3Wel');if(w)w.remove();}).catch(()=>{});/* Season 4: the house hub's one button books tonight's event and walks on (Play tonight, or Walk on once you're in) */if(await vis(p,'#rbApp .s4hh-go'))return tap(p,'#rbApp .s4hh-go',touch);if(await vis(p,'#s3Go'))return tap(p,'#s3Go',touch);
 const bk=await p.evaluate(()=>{const b=[...document.querySelectorAll('#rbMain button.rb-primary')].find(x=>/Book it/.test(x.textContent));if(!b)return false;b.id=b.id||'__book';return true;}).catch(()=>false);
 if(!bk)return false;await tap(p,'#__book',touch);for(let i=0;i<20&&!(await vis(p,'#s3Go'));i++)await p.waitForTimeout(250);return tap(p,'#s3Go',touch);};
const toAim=async(p,touch)=>{await tap(p,'#tcWelLater',touch);await p.waitForTimeout(300);/* CI 60a65a1d: the first tap after a reload can land while the page still blocks pointers (html intercepts): try the walk-on up to 3 times, 2 s apart */const walk=async()=>{for(let k=0;k<3;k++){if((await tap(p,'#rbGo',touch))||(await s3Walk(p,touch)))return true;await p.waitForTimeout(2000);}return false;};if(!(await walk())&&!(await p.evaluate(()=>{const live=typeof S!=='undefined'&&S&&!S.done;return live&&!S.practice&&!S.drill;}).catch(()=>false)))return 'no Walk on: '+(tap.err||'')+' '+(await p.evaluate(()=>{const e=document.getElementById('rbGo');if(!e)return 'none';const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);let ch=[];for(let c=t,i=0;c&&i<6;i++,c=c.parentElement)ch.push(c.id||(typeof c.className==='string'&&c.className)||c.tagName);return JSON.stringify({r:[r.x,r.y,r.width,r.height],top:ch.join('<'),login:!document.getElementById('login').hidden,ld:document.getElementById('loading').className,scr:[...document.querySelectorAll('.screen')].filter(x=>!x.hidden).map(x=>x.id),rb:!!document.getElementById('rbApp')&&document.getElementById('rbApp').hidden,flag:sessionStorage.getItem('tops_reset_go'),resetting:!!window.TOPS_RESETTING,last:TOPS_RESET.last});}).catch(e=>e.message));for(let i=0;i<400;i++){const s=await p.evaluate(()=>{try{const it=document.getElementById('intro');if(it&&it.classList.contains('show'))it.click();if(!S||S.done)return 'wait';
  if(S.bull){if(S.cur===0&&!S.busy&&S.bull.me==null){S.busy=true;land(gauss()*20,gauss()*20);}return 'bull';}return (S.cur===0&&!S.busy&&!S.p[0].ai&&S.view!==1)?'aim':'wait';}catch(e){return 'ERR '+e.message;}}).catch(()=>'nav');if(s==='aim')return 'aim';if(s.startsWith('ERR'))return s;await p.waitForTimeout(150);}return 'timeout';};
const win=async p=>{for(let i=0;i<1200;i++){const s=await p.evaluate(()=>{try{if(!S||S.done)return 'done';if(S.cur===0&&!S.busy&&!S.p[0].ai&&!S.bull&&S.view!==1){S.p[0].score=40;S.busy=true;land(0,-166);}const it=document.getElementById('intro');if(it&&it.classList.contains('show'))it.click();return 'play';}catch(e){return 'ERR '+e.message;}}).catch(()=>'nav');if(s!=='play')return s;await p.waitForTimeout(150);}return 'timeout';};
const quit=async(p,touch)=>{await p.waitForTimeout(9000);/* >5 s visible, so the match sends a perf row */await tap(p,'#btnMenu',touch);await p.waitForTimeout(300);
 /* Quit, then Forfeit? at once (the confirm disarms after 2.5 s of game time, 0.5 s here): the game's own button handler, clicked twice */
 const q=await p.evaluate(()=>{const pre=window.C3&&C3.pending();const b=document.getElementById('btnQuit');b.click();const t1=b.textContent;b.click();return {pre,t1,live:typeof S!=='undefined'&&S&&!S.done,pend:C3.pending()};}).catch(e=>({err:e.message}));out.push({tag:'quit',q});if(q.live)F('quit','match still live after Quit, Forfeit');};
/* through every post-match screen back to the hub, as a player taps; stops when the page reloads (Season 4: the level-up screen's Claim all, then Continue, is #s4Lvl .lv-go) */
const NEXT=['#s4Lvl .lv-go','#rbRGo','#rbRKeep','#lvFirst','#tcWelLater','#btnResultNext','#c3rwGo','#c3rwKeep','#btnPerkLater','#tcPLater','.tcpk__later','#msgReplies button','.tc-sheet [data-close]','.tc-sheet .tc-x'];
const advance=async(p,st,touch,want)=>{big();const l0=st.loads;let hubSince=0,held=false;const A0=Date.now();for(let i=0;i<400;i++){if(st.loads>l0)return 'reloaded';if(Date.now()-A0>300000)return 'timeout';
  /* the Result screen (the reward) left up for 4 s: it must not be reset away under the player */
  if(!held&&await p.evaluate(()=>!!document.querySelector('#rbApp.rb-resmode,#c3rw:not([hidden])')).catch(()=>false)){held=true;await p.waitForTimeout(4000);if(st.loads>l0){advance.early=true;return 'reloaded on the Result screen';}}/* CI 530d539e: on a slow runner the level-up stat screen came back after every 'Later' (8 taps in 70 s); after 3 Laters in a row, spend the
     points the way a player would (tap a stat) so the run goes on, and record it (Q&D: the repeat itself is logged in advance.perkLoop) */
  if((advance.lastLater||0)>=3&&await p.evaluate(()=>{const o=document.querySelector('#perk:not([hidden]) .st2o:not(.capd):not(.taken)');if(o){o.click();return true;}return false;}).catch(()=>false)){advance.perkLoop=(advance.perkLoop||0)+1;advance.lastLater=0;await p.waitForTimeout(700);continue;}
  for(const s of NEXT){if(st.loads>l0)break;if(await tap(p,s,touch)){advance.lastLater=s==='#btnPerkLater'?(advance.lastLater||0)+1:0;advance.log=(advance.log||[]).concat([Math.round((Date.now()-A0)/1000)+':'+s]).slice(-12);await p.waitForTimeout(250);break;}else if(tap.err){advance.log=(advance.log||[]).concat(['err '+tap.err.slice(0,80)]).slice(-12);tap.err='';}}await p.waitForTimeout(200);
  if(st.loads>l0)return 'reloaded';const h=await hubShown(p).catch(()=>false);if(h){if(!hubSince)hubSince=Date.now();if(Date.now()-hubSince>15000)return 'hub';}else hubSince=0;}return 'timeout';};
const afterReload=async(p,tag)=>{await ready(p);let ok=false;for(let i=0;i<80;i++){if(await hubShown(p).catch(()=>false)){ok=true;break;}await p.waitForTimeout(250);}
 const r=await p.evaluate(()=>({last:TOPS_RESET.last,ms:window.TOPS_RESET_MS,n:window.TOPS_RESET_N,title:!document.getElementById('title').hidden,login:!document.getElementById('login').hidden,tab:(document.querySelector('#rbTabs [aria-selected="true"]')||{}).textContent||null,
  snap:JSON.parse(sessionStorage.getItem('__snap')||'null'),dig:__dig(),flag:sessionStorage.getItem('tops_reset_go')}));if(!ok)F(tag,'hub not shown after the reload');if(r.title||r.login)F(tag,'title/login shown after the reset');
 if(r.flag)F(tag,'reset flag not cleared (could loop)');if(!(r.ms>0))F(tag,'reset_ms not set');if(!r.snap)F(tag,'no unload snapshot');else{if(r.snap.live)F(tag,'page reloaded with a match live');
  const a=r.snap.dig,c=r.dig;if(a&&c)for(const k of Object.keys(a)){if(k==='saveKeys')continue;if(a[k]!==c[k]){let d='';if(k==='career'||k==='tc'){try{const A=JSON.parse(a[k]),C=JSON.parse(c[k]);d=' '+JSON.stringify(Object.keys(Object.assign({},A,C)).filter(x=>JSON.stringify(A[x])!==JSON.stringify(C[x])).map(x=>[x,JSON.stringify(A[x]).slice(0,120),JSON.stringify(C[x]).slice(0,120)]));}catch(e){d=' ?';}}else d=' '+a[k]+' -> '+c[k];F(tag,'state changed across the reset: '+k+d);}}}
 await p.evaluate(()=>sessionStorage.removeItem('__snap'));return r;};
const diag=p=>p.evaluate(()=>{const W=innerWidth,H=innerHeight;const vis=[...document.querySelectorAll('#result,#perk,#msg,#lvFirst,.tcpk,.tc-sheet,#c3rw,#rbApp,#hub,#title,#login,#rbMenuSheet,#hubPop')].map(e=>(e.id||e.className)+':'+(e.hidden?'h':'v')+(e.getClientRects().length?'':'0')+(e.className&&e.id==='rbApp'?'['+e.className+']':''));return {st:TOPS_RESET.state(),last:TOPS_RESET.last,S:typeof S!=='undefined'&&S?{done:S.done,after:S.after}:null,gate:{c3:!!(window.C3&&C3.pending&&C3.pending()),noGL:!!window.__noGL,room:!!(window.NET&&NET.room),off:!!(window.TOPS_q20has&&TOPS_q20has('noreset')),vis:document.visibilityState},els:vis,pts:[[W/2,H/2],[W/2,H*.25],[W/2,H*.8]].map(([x,y])=>{const e=document.elementFromPoint(x,y);let c=e,ch=[];for(let i=0;c&&i<5;i++,c=c.parentElement)ch.push(c.id||c.className||c.tagName);return ch.join('<');})};}).catch(e=>e.message);
const twoMatches=async(prof)=>{const touch=prof!=='desktop';const {p,ctx,st}=await page(prof);await fresh(p);const tag=prof;const T0=Date.now();
 // 1. a won match, through the screens
 const a1=await toAim(p,touch);if(a1!=='aim'){F(tag,'match 1 aim: '+a1);await ctx.close();return;}
 const mid=await p.evaluate(()=>{const l=document.getElementById('loading');TOPS_RESET.go('test');return {live:!!(S&&!S.done),rs:!!(l&&l.classList.contains('rs')&&!l.classList.contains('gone'))};});await p.waitForTimeout(1500);
 if(st.loads>1)F(tag,'TOPS_RESET.go() during a match reloaded the page');if(mid.rs)F(tag,'loading screen shown during a match');
 const w=await win(p);if(w!=='done')F(tag,'match 1: '+w);const loads1=st.loads;const adv=await advance(p,st,touch,'hub');out.push({tag,match1:w,after:adv,perkLoop:advance.perkLoop||0});advance.perkLoop=0;
 if(adv!=='reloaded'){await p.waitForTimeout(500);const d=await p.evaluate(()=>{const W=innerWidth,H=innerHeight;return {st:TOPS_RESET.state(),last:TOPS_RESET.last,pts:[[W/2,H/2],[W/2,H*.25],[W/2,H*.8]].map(([x,y])=>{const e=document.elementFromPoint(x,y);let c=e,ch=[];for(let i=0;c&&i<5;i++,c=c.parentElement)ch.push(c.id||c.className||c.tagName);return ch.join('<');}),sheet:!!document.getElementById('rbMenuSheet'),vis:document.visibilityState};}).catch(e=>e.message);F(tag,'no reset after match 1 ('+adv+') '+JSON.stringify(d)+' taps '+JSON.stringify(advance.log||[]));await ctx.close();return;}
 const r1=await afterReload(p,tag+' reset 1');out.push({tag,reset1:{ms:r1.ms,parts:r1.last&&r1.last.parts,tab:r1.tab,big:big()}});
 if(st.loads!==loads1+1)F(tag,'reloads after match 1: '+(st.loads-loads1));
 // 3. a quit match -> a second reset; its perf row carries reset_ms
 const a2=await toAim(p,touch);if(a2!=='aim'){F(tag,'match 2 aim: '+a2);await ctx.close();return;}await p.waitForTimeout(3000);
 /* the quit row of a guest stays in memory until sign-in (send() holds it), so read the same row builder's output from the hide checkpoint:
    the page hidden for a moment mid-match writes the match row ('interrupted') to tops_perfck, as on a phone switching apps */
 const row=await p.evaluate(()=>{try{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));const e=JSON.parse(localStorage.getItem('tops_perfck')||'null');delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  return e?{os:e.dev&&e.dev.os,reset_ms:e.dev&&e.dev.t20&&e.dev.t20.reset_ms,reset_n:e.dev&&e.dev.t20&&e.dev.t20.reset_n,t20keys:e.dev&&e.dev.t20?Object.keys(e.dev.t20):null}:{none:1};}catch(x){return {err:x.message};}});
 await quit(p,touch);out.push({tag,matchRow:row});if(!row||!(row.reset_ms>0))F(tag,'match 2 perf row (checkpoint) has no reset_ms: '+JSON.stringify(row));
 const adv2=await advance(p,st,touch,'hub');if(adv2!=='reloaded')F(tag,'no reset after the quit ('+adv2+') '+JSON.stringify(await diag(p)));else{const r2=await afterReload(p,tag+' reset 2');out.push({tag,reset2:{ms:r2.ms,n:r2.n,parts:r2.last&&r2.last.parts,big:big()}});if(r2.n!==2)F(tag,'reset_n after 2 resets: '+r2.n);}
 if(tap.blocked&&tap.blocked.length){out.push({tag,clickBlocked:tap.blocked.slice(0,4)});tap.blocked=[];}if(st.pe.length)F(tag,'page errors: '+st.pe.slice(0,3).join(' | '));out.push({tag,secs:Math.round((Date.now()-T0)/1000)});await ctx.close();};
/* signed-in: the cloud client replaced by a stub (rpc/insert answer like the server; 'mode' decides the save push) */
const signedCase=async(mode)=>{const tag='iphone signed-in '+mode;const {p,ctx,st}=await page('iphone');await fresh(p);
 await p.evaluate(mode=>{const ok=async()=>({data:{ok:true},error:null});const fetchOk=()=>fetch('https://stub.supabase.co/rest/v1/x',{method:'POST'}).catch(()=>null);
  NET.user={id:'test-user',email:'t@t'};NET.sb={rpc:async(n,a)=>{(window.__rl=window.__rl||[]).push(n);/* Q&D 30 Nov: the save goes through TOPS_SAVE_NS.rpc (tops_save3_put since Season 3), not tops_save_put */if(n!==((window.TOPS_SAVE_NS&&TOPS_SAVE_NS.rpc)||'tops_save_put'))return {data:null,error:null};if(mode==='refused')return {data:null,error:{message:'refused'}};if(mode==='otherok'&&window.TOPS_RESET&&TOPS_RESET.state().busy)return {data:null,error:{message:'this one failed'}};if(mode==='slow'){await new Promise(z=>__st0(z,7000));/* real 7 s: the game's timers run at 0.2x in this test */}return {data:{ok:true},error:null};},
   from:()=>({insert:async()=>({error:null}),select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})}),upsert:async()=>({error:null})}),channel:()=>({on(){return this;},subscribe(){return this;}}),removeChannel(){},auth:{getSession:async()=>({data:{session:null}})}};
  if(mode==='off'){localStorage.setItem('tops_q20_app','nowalk,noreset');}},mode);
 if(mode==='off')await p.evaluate(()=>{/* the switch is read when the reset would start */});
 const a=await toAim(p,true);if(a!=='aim'){F(tag,'aim: '+a);await ctx.close();return;}const w=await win(p);if(w!=='done')F(tag,'match: '+w);
 const adv=await advance(p,st,true,'hub');const last=adv==='reloaded'?null:await p.evaluate(()=>TOPS_RESET.last).catch(()=>null);out.push({tag,after:adv,last});
 if(mode==='ok'){if(adv!=='reloaded')F(tag,'no reset with the cloud save confirmed ('+adv+')');else{await afterReload(p,tag);
   /* ChatGPT P1: a cloud copy older than the confirmed save must not replace it on the new page; a newer one (another device) still does.
      Season 4 keeps saves in tops_saves_s4 and meets the cloud through TOPS_S4SAVE (tc/rollover.js), not netAdopt (the old netSignedIn is replaced), so the
      same two checks run on that real path: an S4 sign-in against an in-memory server, then pull() against an older row and a newer row. */
   const s4=await p.evaluate(()=>!!(window.TOPS_S4SAVE&&typeof netSignedIn==='function'&&typeof SEASON!=='undefined'&&/^doubleout_s4:/.test((window.TOPS_SAVE_NS&&TOPS_SAVE_NS.key)||'')));
   let g;
   if(s4){g=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));let puts=0;const row={data:null,sv:0};const uid='11111111-1111-4111-8111-111111111111';
     NET.sb={rpc:async(n,a)=>{if(n==='tops_s3_mine')return {data:{status:'found',identity:{name:'Test'}},error:null};/* 'found' skips the guest-career question (askGuest waits for a tap) */
       if(n==='tops_init4'){row.data=Object.assign({},a.p_seed,{career:JSON.parse(JSON.stringify(save.career||{})),matches:save.matches||0});delete row.data.owner;row.sv=5;return {data:{ok:true,created:true,data:row.data,sv:5},error:null};}
       if(n==='tops_save4_put'){puts++;row.sv+=1;row.data=JSON.parse(JSON.stringify(a.p_data));return {data:{ok:true,sv:row.sv},error:null};}
       return {data:{ok:true},error:null};},
       from:()=>({insert:async()=>({error:null}),upsert:async()=>({error:null}),select:()=>({eq:()=>({maybeSingle:async()=>({data:row.data?{data:JSON.parse(JSON.stringify(row.data)),sv:row.sv}:null,error:null})/* a real read is a fresh copy: the stub handed out its own object, so an adopted career and the 'server row' were one object and a local purchase changed the row too (6 Dec) */})})}),channel:()=>({on(){return this;},subscribe(){return this;}}),removeChannel(){},auth:{getSession:async()=>({data:{session:null}}),signOut:async()=>{}}};
     Promise.resolve(netSignedIn({id:uid,user_metadata:{full_name:'Test'}})).catch(()=>{});for(let i=0;i<100&&!TOPS_S4SAVE.active();i++)await wait(100);
     if(!TOPS_S4SAVE.active())return {noS4:true,state:TOPS_S4SAVE.state()};
     /* CI-STABILITY 5 Dec: the save layer must be at rest before the copies are planted. 'unsent' alone wasn't enough: a push already in flight, or
        the hub's own 2.5 s cloudPush timer (0.5 s at this test's 0.2x clock), landed after base0 was read, wrote the stub row over the planted
        older copy and moved save.base (CI: base0 5 and 6, 'kept':false). Now: real-clock polls until no push is unsent or in flight three times
        running, then the pending timer is cleared. The checks below are unchanged. */
     const rwait=ms=>new Promise(r=>(window.__st0||setTimeout)(r,ms));
     {let calm=0;for(let i=0;i<100&&calm<3;i++){const s=TOPS_S4SAVE.state();if(s.unsent||s.inflight){calm=0;try{await TOPS_S4SAVE.pushNow();}catch(e){}}else calm++;await rwait(300);}clearTimeout(NET.pushT);}
     const base0=save.base|0,c0=JSON.stringify(career());
     /* an older server copy (sv below this device's confirmed base, different career): pull must keep this device's save */
     const old=JSON.parse(JSON.stringify(row.data));old.career=Object.assign({},old.career,{bank:-777});row.data=old;row.sv=base0-1;
     await TOPS_S4SAVE.pull();await wait(300);const kept=JSON.stringify(career())===c0&&(save.base|0)===base0;
     /* A newer one (another device). Save v3 (Producer approved option E, 6 Dec, doc 117): what happens depends on whether THIS device holds unsent changes.
        A) unsent set only by the game's own migration persist after the older pull (nothing the player did): stays behind, local kept, nothing written
           over the cloud row, the notice offers Keep my local career / Use cloud copy (a version orders revisions, it does not prove the history).
        B) the player buys something before the newer row arrives: same, and the purchase survives.
        C) a clean device (nothing unsent) follows the newer row, as before. */
     const stB=()=>{const s=TOPS_S4SAVE.state();return s&&s.behind&&s.behind.kind;};
     const nw=JSON.parse(JSON.stringify(row.data));nw.career=Object.assign({},nw.career,{bank:4242});row.data=nw;row.sv=base0+5;
     const putsNow=()=>puts;
     /* CI-STABILITY 6 Dec: case A's premise is 'unsent set only by the game's own migration persist'. Whether the game persisted in the window after the older
        pull was timing (about 1 run in 2): without it the device is clean and, correctly, adopts the newer row, which then failed A, B and C as a cascade (no write
        over the cloud row, nothing lost). The migration persist is now made explicitly, and the premise is asserted. */
     const pu0=putsNow();/* the write counter is taken BEFORE the persist, so noWrite covers it */persist();for(let i=0;i<30&&!save.unsent;i++)await rwait(100);/* bounded wait for the premise; a persist() exception is not swallowed */
     const unsentA=!!save.unsent;/* asserted below as A.unsent */
     const cA=JSON.stringify(career());
     for(let i=0;i<3;i++){await TOPS_S4SAVE.pull();await rwait(400);}
     const A={unsent:unsentA,stayed:JSON.stringify(career())===cA&&(save.base|0)===base0&&career().bank!==4242,behind:stB(),noWrite:putsNow()===pu0,rowKept:row.sv===base0+5&&row.data.career.bank===4242};
     const bankB=(career().bank|0)+111;career().bank=bankB;persist();const unsentB=!!save.unsent;
     for(let i=0;i<3;i++){await TOPS_S4SAVE.pull();await rwait(400);}
     const B={unsent:unsentB,kept:(career().bank|0)===bankB,base:(save.base|0)===base0,behind:stB(),noWrite:putsNow()===pu0};
     save.unsent=false;/* a clean device */
     let adopted=false;for(let i=0;i<20&&!adopted;i++){await TOPS_S4SAVE.pull();await rwait(400);adopted=(save.base|0)===base0+5&&(career().bank===4242);}/* pull waits for a save in flight and re-queues itself: the newer copy is adopted once that clears */
     /* D (ChatGPT, 6 Dec): after the clean device followed the newer copy, an ordinary purchase must save normally: no behind state, one write, the row holds it */
     let D=null;if(adopted){const pu1=putsNow(),bankD=(career().bank|0)+7;career().bank=bankD;persist();for(let i=0;i<3;i++){await TOPS_S4SAVE.pull();await rwait(300);}try{await TOPS_S4SAVE.pushNow();}catch(e){}await rwait(500);
       D={behind:stB()||null,kept:(career().bank|0)===bankD,pushed:putsNow()>pu1,rowHas:!!(row.data&&row.data.career&&row.data.career.bank===bankD),unsent:!!save.unsent};}
     return {kept,adopted,base0,s4:true,A,B,D,dbg:{unsent:!!save.unsent,base:save.base|0}};});
     if(g.noS4)F(tag,'S4 sign-in did not become active, cannot check the older/newer copy rules: '+JSON.stringify(g));}
   else g=await p.evaluate(()=>{const c0=JSON.stringify(career());const old=JSON.parse(JSON.stringify(save));old.sv=(TOPS_RESETTING.sv||1)-1;old.career=Object.assign({},old.career,{bank:-777});netAdopt(old);const kept=JSON.stringify(career())===c0;
     const nw=JSON.parse(JSON.stringify(save));nw.sv=(TOPS_RESETTING.sv||1)+5;nw.season=save.season;let adopted=null;try{netAdopt(nw);adopted=((save.sv||0)>=nw.sv);}catch(e){adopted='err '+e.message;}return {kept,keptLocal:TOPS_RESET.keptLocal|0,adopted};});
   out.push({tag,olderCopy:g});if(!g.kept||(!g.s4&&g.keptLocal!==1))F(tag,'an older cloud copy replaced the confirmed save: '+JSON.stringify(g));if(g.s4){const A=g.A||{},B=g.B||{};
     if(!(A.unsent&&A.stayed&&A.behind==='unverified'&&A.noWrite&&A.rowKept))F(tag,'newer cloud copy with unsent from the game\'s own migration: must stay behind (unverified), keep local, write nothing: '+JSON.stringify(A));
     if(!(B.unsent&&B.kept&&B.base&&B.behind==='unverified'&&B.noWrite))F(tag,'a purchase made before the newer cloud copy arrived must survive (stay behind, nothing written): '+JSON.stringify(B));
     if(g.adopted!==true)F(tag,'a clean device did not follow the newer cloud copy: '+JSON.stringify(g));
     else{const D=g.D||{};if(!(D.behind===null&&D.kept&&D.pushed&&D.rowHas&&!D.unsent))F(tag,'after following the newer cloud copy an ordinary purchase must save normally (no behind state, written to the row): '+JSON.stringify(D));}}
   else if(g.adopted!==true)F(tag,'a newer cloud copy was not adopted: '+JSON.stringify(g));}}
 else{if(adv==='reloaded')F(tag,'reset despite '+mode);else{const shown=await hubShown(p);if(!shown)F(tag,'hub not usable after a skipped reset');if(mode!=='off'&&!(last&&last.skipped))F(tag,'skip not recorded: '+JSON.stringify(last)+' '+JSON.stringify(await p.evaluate(()=>({rl:(window.__rl||[]).slice(-8),ns:TOPS_SAVE_NS&&TOPS_SAVE_NS.rpc,s4:!!(window.TOPS_S4SAVE&&TOPS_S4SAVE.active()),st:TOPS_RESET.state(),user:!!(NET.user),pend:(()=>{try{return !!(window.C3&&C3.pending&&C3.pending());}catch(e){return null;}})(),vis:['#s4Lvl','#rbRGo','#rbApp.rb-resmode','#s3Wel','.tc-sheet'].filter(q=>document.querySelector(q))})))+' taps '+JSON.stringify((advance.log||[]).slice(-8)));}}
 if(st.pe.length)F(tag,'page errors: '+st.pe.slice(0,3).join(' | '));await ctx.close();};
/* Android runs the iPhone's touch path: opt-in (ONLY=android or ONLY=all) so the default run fits CI's 10 minutes (Engine 30 Nov) */
for(const prof of ['iphone','android','desktop'])if(ONLY?(ONLY.includes(prof)||ONLY.includes('all')):prof!=='android')await twoMatches(prof);
const holdCase=async()=>{const tag='iphone reward pending';const {p,ctx,st}=await page('iphone');await fresh(p);/* only this case: Season 4's first-run welcome sheet (s3Wel) would otherwise be the pending card that is never dismissed; seen here, so the reward card is the one under test (every other case keeps the default first run, which the reset handles) */await p.evaluate(()=>{try{localStorage.setItem('tops_s3_welcome','1');}catch(e){}});const a=await toAim(p,true);if(a!=='aim'){F(tag,'aim: '+a);await ctx.close();return;}
 const w=await win(p);if(w!=='done')F(tag,'match: '+w);await p.evaluate(()=>{window.__pd=C3.pending;C3.pending=()=>true;});const l0=st.loads;
 const adv=await advance(p,st,true,'hub');/* 15 s on a clear hub with a reward card still to show */if(adv==='reloaded'||st.loads>l0)F(tag,'reset while a reward card was still to show');
 /* CI-STABILITY 5 Dec: before the card is released, the hub must be the screen up (the reset only runs over a clear hub): a late boot cover's
    login is closed as the player's Continue would (same as fresh()), then the reload is waited for on the condition, up to 60 s (was 10 s) */
 for(let i=0;i<120&&!(await hubShown(p).catch(()=>false));i++){await p.evaluate(()=>{try{if(!$('login').hidden){$('login').hidden=true;showHub();}}catch(e){}}).catch(()=>{});await p.waitForTimeout(250);}
 await p.evaluate(()=>{C3.pending=window.__pd;});for(let i=0;i<240&&st.loads===l0;i++)await p.waitForTimeout(250);if(st.loads===l0)F(tag,'no reset after the reward card was done '+JSON.stringify(await diag(p)));else await afterReload(p,tag);out.push({tag,held:adv});await ctx.close();};
const staleCase=async()=>{const tag='iphone stale flag';const {p,ctx,st}=await page('iphone');await fresh(p);await p.evaluate(()=>{sessionStorage.setItem('tops_reset_go',JSON.stringify({t:Date.now()-600000,sv:1}));});await p.reload();await ready(p);/* plus: the new page's boot watcher has finished (condition) */await p.waitForFunction(()=>window.TOPS_BOOT_MS!=null,null,{timeout:120000,polling:100}).catch(()=>{});await p.waitForTimeout(3000);
 const r=await p.evaluate(()=>({resetting:!!window.TOPS_RESETTING,flag:sessionStorage.getItem('tops_reset_go')}));out.push({tag,r});if(r.resetting)F(tag,'a stale flag forced the reset path');if(r.flag)F(tag,'stale flag not cleared');await ctx.close();};
/* ENG-RESET-ALL (Overseer 18:55): a match started WITHOUT passing the hub also gets a fresh page, and the same match starts on it.
   career win -> while the result chain is still up, Practice (as from the message screen) -> reload -> practice live on the new page;
   quit it -> straight into a Drill -> reload -> drill live; quit -> an exhibition invite -> reload -> exhibition live. Each new page: state
   identical (the same digest as the reset cases), the flag gone, and the started match is the one asked for. */
const startCase=async(prof)=>{const touch=prof!=='desktop';const tag=prof+' start gate';const {p,ctx,st}=await page(prof);await fresh(p);
 const a=await toAim(p,touch);if(a!=='aim'){F(tag,'aim: '+a);await ctx.close();return;}const w=await win(p);if(w!=='done'){F(tag,'match: '+w);await ctx.close();return;}
 for(let i=0;i<40;i++){if(await p.evaluate(()=>!(typeof S!=='undefined'&&S&&!S.done)&&!(window.C3&&C3.pending&&C3.pending())).catch(()=>false))break;await p.waitForTimeout(250);}
 const step=async(label,startJs,check,arg)=>{/* a reward card still to show (C3.pending) holds the fresh start by design (case 9): the next start is made once the previous match's screens are clear, as a player's would be */for(let i=0;i<40&&await p.evaluate(()=>!!(window.C3&&C3.pending&&C3.pending())).catch(()=>false);i++)await p.waitForTimeout(250);const l0=st.loads;const t0=Date.now();await p.evaluate(startJs,arg).catch(()=>{});for(let i=0;i<120&&st.loads===l0;i++)await p.waitForTimeout(250);
  if(st.loads===l0){F(tag,label+': no fresh start '+JSON.stringify(await diag(p)));return false;}await ready(p);
  let x=null;for(let i=0;i<120;i++){x=await p.evaluate(check).catch(()=>null);if(x&&x.ok)break;await p.waitForTimeout(250);}
  const r=await p.evaluate(()=>({why:(window.TOPS_RESETTING||{}).why,launch:(window.TOPS_RESETTING||{}).launch,last:TOPS_RESET.last,flag:sessionStorage.getItem('tops_reset_go'),snap:JSON.parse(sessionStorage.getItem('__snap')||'null'),dig:window.__digHub||null})).catch(()=>({}));if(!r.dig)F(tag,label+': no state read at the hub');
  /* ENG-CHARCACHE (Q&D P1 on 3.51): the started match's figures are the real characters, not the stand-in: the player's at once (the start
     waits for its file), the opponent's within 6 s (waited for when the start names it, else swapped in when its file lands) */
  const figs=()=>p.evaluate(()=>{const rigs=TOPS_RIGS().ids;/* builds before 'stand' existed (live 3.51): a figure whose character isn't loaded is the stand-in */const f=o=>o&&o.userData?{ck:o.userData.ck,stand:o.userData.stand!==undefined?!!o.userData.stand:(o.userData.ck!=='remy'&&!rigs.includes(o.userData.ck)),vis:!!o.visible}:null;return {me:f(V._qa.fp&&V._qa.fp()),opp:f(V._qa.opp&&V._qa.opp()),rigs};}).catch(()=>null);
  const fg0=await figs();let fg=fg0;for(let i=0;i<24&&fg&&fg.opp&&fg.opp.stand;i++){await p.waitForTimeout(250);fg=await figs();}
  if(!fg0||(fg0.me&&fg0.me.stand))F(tag,label+': the player figure is the stand-in '+JSON.stringify(fg0));if(fg&&fg.opp&&fg.opp.stand)F(tag,label+': the opponent is still the stand-in after 6 s '+JSON.stringify(fg));if(/Practice|Drill|exhibition/.test(label)&&fg0&&fg0.opp&&fg0.opp.stand)F(tag,label+': the named opponent was not waited for '+JSON.stringify(fg0)+' '+JSON.stringify((st.con||[]).filter(c=>/reset_figs/.test(c)).slice(-1)));
  out.push({tag,step:label,secs:Math.round((Date.now()-t0)/1000),started:x,figs:{first:fg0,after:fg},last:r.last,why:r.why,launch:r.launch});if(!x||!x.ok)F(tag,label+': the asked-for match did not start on the new page '+JSON.stringify(x)+' console '+JSON.stringify((st.con||[]).slice(-5)));if(r.flag)F(tag,label+': flag left');
  if(r.snap&&r.snap.dig&&r.dig&&JSON.stringify(r.snap.dig)!==JSON.stringify(r.dig)){const A=r.snap.dig,B=r.dig;
   /* a start made mid result chain skips the hub's first-visit setup on the old page (the card welcome picks, the skill defaults); the new
      page's boot adds them, as any relaunch would. Additions are fine: nothing the old page had may be lost or changed. */
   const deepIn=(a,b)=>{if(a===b)return true;if(Array.isArray(a))return Array.isArray(b)&&a.every(x=>b.some(y=>deepIn(x,y)&&deepIn(y,x)));if(a&&typeof a==='object')return !!b&&typeof b==='object'&&Object.keys(a).every(k=>deepIn(a[k],b[k]));return false;};
   const same=k=>{if(k==='saveKeys'){/* game4.js migrateV3 (line 292) deletes the old skill-tree keys on load; nothing else may disappear */const gone=['skills','sp'],o=String(A[k]).split(' ').filter(x=>!gone.includes(x)),n=String(B[k]).split(' ');return o.every(x=>n.includes(x));}if(k==='tc'){try{const x=JSON.parse(A[k]),y=JSON.parse(B[k]);/* the cards' welcome backfill runs on the first hub it sees: when the start was held, that's the new page's (new picks, seq up); nothing of the old page's may go */if(x&&y&&typeof x.seq==='number'&&y.seq>=x.seq){delete x.seq;delete y.seq;}return deepIn(x,y);}catch(e){return false;}}return JSON.stringify(A[k])===JSON.stringify(B[k]);};
   const ks=Object.keys(Object.assign({},A,B)).filter(k=>!same(k));if(ks.length)F(tag,label+': state changed across the reload: '+ks.map(k=>{const a=String(A[k]),b=String(B[k]);let i=0;while(i<a.length&&a[i]===b[i])i++;let miss='';if(k==='tc'){try{const walk=(x,y,pa)=>{if(deepIn(x,y))return null;if(Array.isArray(x)){for(let j=0;j<x.length;j++)if(!(Array.isArray(y)&&y.some(z=>deepIn(x[j],z)&&deepIn(z,x[j]))))return pa+'['+j+'] '+JSON.stringify(x[j]).slice(0,300);return pa;}if(x&&typeof x==='object'){for(const q of Object.keys(x)){const r=walk(x[q],y&&y[q],pa+'.'+q);if(r)return r;}return pa;}return pa+' '+JSON.stringify(x)+' -> '+JSON.stringify(y);};miss=' missing on the new page: '+walk(JSON.parse(A[k]),JSON.parse(B[k]),'tc')+' | ';}catch(e){}}return k+miss+' @'+i+': '+a.slice(Math.max(0,i-40),i+200)+' -> '+b.slice(Math.max(0,i-40),i+200);}).join(' | '));}return true;};
 const cur=()=>({ok:typeof S!=='undefined'&&!!S&&!S.done,practice:!!(S&&S.practice),opp:S&&S.p&&S.p[1]&&S.p[1].name,exh:!!(S&&S.tcExh)});
 if(!(await step('career result -> Practice (tapped twice)',()=>{playPractice();playPractice();/* ChatGPT P1: a second tap while the fresh start is under way must not start it on the old page */},()=>{const c={ok:typeof S!=='undefined'&&!!S&&!S.done&&!!S.practice,practice:!!(S&&S.practice),opp:S&&S.p&&S.p[1]&&S.p[1].name};return c;}))){await ctx.close();return;}
 await quit(p,touch);
 const did=await p.evaluate(()=>{const d=(typeof DRILLS!=='undefined'?DRILLS:[]).find(d=>!d.soon);return d&&d.id;});
 if(did)await step('practice -> Drill '+did,id=>{startDrill(id);},()=>({ok:typeof S!=='undefined'&&!!S&&!S.done&&S.p&&S.p[1]&&S.p[1].name==='Drill',opp:S&&S.p&&S.p[1]&&S.p[1].name,drill:!!(S&&S.drill)}),did);else F(tag,'no drill to start');
 await quit(p,touch);
 await step('drill -> exhibition invite',()=>{const c=career();beginMatch({mode:'career',tier:c.tier,p0:save.name||'You',oppName:'Exhibition Test',oppAvg:60,legs:3,purse:0,local:true,tcExh:'test-exh'});},()=>({ok:typeof S!=='undefined'&&!!S&&!S.done&&S.p&&S.p[1]&&S.p[1].name==='Exhibition Test',opp:S&&S.p&&S.p[1]&&S.p[1].name}));
 if(st.pe.length)F(tag,'page errors: '+st.pe.slice(0,3).join(' | '));await ctx.close();};
if(!ONLY||ONLY.includes('start'))await startCase('iphone');if(ONLY&&ONLY.includes('start-android'))await startCase('android');
if(!ONLY||ONLY.includes('hold'))await holdCase();if(!ONLY||ONLY.includes('stale'))await staleCase();
/* Engine 30 Nov: the signed-in cases' cloud stub predates the launch save layer (reset skips 'cloud' with it), so they run only when asked
   (ONLY=signed, or a mode name) (Q&D 30 Nov: the stub now answers TOPS_SAVE_NS.rpc and reset-c runs them in CI); the guest cases above are the default run (and fit CI's 10 minutes) */
const SIGNED=ONLY&&(ONLY.includes('signed')||['ok','refused','slow','otherok','off'].some(m=>ONLY.split(' ').includes(m)));if(!SIGNED)console.log('SKIP signed-in cases (cloud stub predates the launch save layer: run with ONLY=signed)');
for(const m of ['ok','refused','slow','otherok','off'])if(SIGNED&&(ONLY.includes('signed')||ONLY.split(' ').includes(m)))await signedCase(m);
await b.close();srv.close();console.log(JSON.stringify({fails}));console.log(fails.length?'RESET FAIL':'RESET PASS');process.exit(fails.length?1:0);})();
