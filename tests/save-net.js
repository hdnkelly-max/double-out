// SAVE SAFETY NET (8 Dec): (1) persist keeps up to 3 rolling local snapshots of the last good save; (2) a save that won't parse is replaced by the newest
// good snapshot on load (flag TOPS_SAVE_RESTORED, bad copy kept as :corrupt), and with no snapshot the game starts fresh and says so; (3) an offline match
// leaves a :live record at each turn start, the hub offers to resume it after a reload, resuming restores the scores, discarding clears it.
// usage: node tests/save-net.js
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,fail=[];
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;window.TOPS_SG_GAP=0;try{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');}catch(e){}});
 await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 const url=`http://localhost:${port}/index.html?s3=1&s4=1`;const boot=async()=>{await p.goto(url,{timeout:180000});await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});};
 await boot();
 // 1 snapshots
 const snaps=await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';persist();for(const n of ['One','Two','Three','Four']){save.name=n;persist();}const k=TOPS_SAVE_NS.key;return {k,s:[1,2,3].map(i=>{const t=localStorage.getItem(k+':snap'+i);return t?JSON.parse(t).name:null;}),main:JSON.parse(localStorage.getItem(k)).name};});
 if(snaps.main!=='Four')fail.push('main not latest '+JSON.stringify(snaps));
 if(snaps.s.join()!=='Three,Two,One')fail.push('snapshots not the 3 previous saves, newest first: '+JSON.stringify(snaps));
 // 2 corrupt main
 await p.evaluate(k=>{localStorage.setItem(k,'{"composure":3,"career":{bank:');},snaps.k);await boot();
 const r2=await p.evaluate(()=>({res:window.TOPS_SAVE_RESTORED,name:save.name,cor:!!localStorage.getItem(TOPS_SAVE_NS.key+':corrupt'),main:(()=>{try{return JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)).name;}catch(e){return 'BAD';}})()}));
 if(!r2.res||r2.res.from!==1||r2.name!=='Three'||!r2.cor||r2.main!=='Three')fail.push('corrupt save not restored from snap1: '+JSON.stringify(r2));
 // NaN bank counts as corrupt
 await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k));o.career={bank:'x',tier:0};localStorage.setItem(k,JSON.stringify(o));},snaps.k);await boot();
 const r3=await p.evaluate(()=>({res:window.TOPS_SAVE_RESTORED,ok:!save.career||Number.isFinite(save.career.bank)}));
 if(!r3.res||!r3.ok)fail.push('bad bank not restored: '+JSON.stringify(r3));
 // no snapshot at all
 await p.evaluate(k=>{[1,2,3].forEach(i=>localStorage.removeItem(k+':snap'+i));localStorage.setItem(k,'garbage');},snaps.k);await boot();
 const r4=await p.evaluate(()=>window.TOPS_SAVE_RESTORED);if(!r4||!r4.lost)fail.push('no backup case not flagged: '+JSON.stringify(r4));
 // 3 interrupted match
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';save.tcWelSeen=1;try{$('login').hidden=true;}catch(e){}newCareer();persist();beginMatch({mode:'friendly',tier:0,p0:'Hayden',p1:'Joel',legs:3,start:501});});
 await p.waitForFunction(()=>S&&!S.busy&&S.turnN>=1,null,{timeout:60000});
 await p.evaluate(()=>{S.p[0].score=321;S.p[1].score=180;S.p[0].legs=1;sgLive();});
 const live=await p.evaluate(()=>{const t=localStorage.getItem(TOPS_SAVE_NS.key+':live');return t?JSON.parse(t):null;});
 if(!live||live.p[0].score!==321||live.p[1].score!==180||live.p[0].legs!==1)fail.push('live record wrong '+JSON.stringify(live&&live.p));
 await boot();
 const pend=await p.evaluate(()=>window.TOPS_LIVE_PENDING&&window.TOPS_LIVE_PENDING.p.map(q=>q.score));
 if(!pend||pend.join()!=='321,180')fail.push('pending not read after reload '+JSON.stringify(pend));
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';try{$('login').hidden=true;}catch(e){}showHub();});
 await p.waitForSelector('#sgResume',{timeout:15000}).catch(()=>fail.push('resume offer not shown'));
 await p.click('#sgYes').catch(()=>{});
 await p.waitForFunction(()=>S&&!S.done&&S.p[0].score===321,null,{timeout:30000}).catch(()=>fail.push('resume did not restore scores'));
 const res=await p.evaluate(()=>S?{s:S.p.map(q=>q.score),l:S.p.map(q=>q.legs),opp:S.p[1].name}:null);
 if(!res||res.s.join()!=='321,180'||res.l[0]!==1||res.opp!=='Joel')fail.push('resumed state wrong '+JSON.stringify(res));
 // leaving on purpose clears
 await p.evaluate(()=>{window.__hubSoft=0;showHub();});await p.waitForTimeout(4500);
 const gone=await p.evaluate(()=>localStorage.getItem(TOPS_SAVE_NS.key+':live'));if(gone)fail.push('live record kept after leaving the match');
 // abandon needs a confirm, and a restored save never offers a live match
 await p.evaluate(([k,l])=>{localStorage.setItem(k+':live',JSON.stringify(Object.assign(l,{t:Date.now()})));},[snaps.k,live]);await boot();
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';try{$('login').hidden=true;}catch(e){}showHub();});
 await p.waitForSelector('#sgResume',{timeout:15000}).catch(()=>fail.push('offer 2 not shown'));
 await p.click('#sgNo').catch(()=>{});const conf=await p.evaluate(()=>!!document.getElementById('sgSure')&&!!localStorage.getItem(TOPS_SAVE_NS.key+':live'));if(!conf)fail.push('abandon did not ask to confirm (or cleared early)');
 await p.click('#sgSure').catch(()=>{});await p.waitForTimeout(300);if(await p.evaluate(()=>localStorage.getItem(TOPS_SAVE_NS.key+':live')))fail.push('abandon did not clear the live record');
 await p.evaluate(([k,l])=>{localStorage.setItem(k+':live',JSON.stringify(Object.assign(l,{t:Date.now()})));localStorage.setItem(k,'broken{');localStorage.setItem(k+':snap1',localStorage.getItem(k+':corrupt')&&JSON.stringify({composure:1,name:'Snap'}));},[snaps.k,live]);await boot();
 if(await p.evaluate(()=>!!window.TOPS_LIVE_PENDING))fail.push('live match offered after a rollback');
 if(errs.length)fail.push('page errors '+errs.slice(0,2).join(' | '));
 await b.close();srv.close();console.log(JSON.stringify({snaps,r2,live:live&&live.p.map(q=>q.score),res}));
 if(fail.length){console.log('save-net: FAIL\n'+fail.join('\n'));process.exit(1);}console.log('save-net: PASS');})().catch(e=>{console.log('save-net: ERROR',e.message);process.exit(1);});
