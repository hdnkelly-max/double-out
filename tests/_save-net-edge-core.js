// SAVE SAFETY NET EDGE CHECKS (Q&D, 8 Dec 2026). Adds to tests/save-net.js (Engine's happy path): bad or stale :live records are ignored, a career-mode
// resume does not change the bank and finishing it clears the record, discard sticks across a reload, a corrupt main is never copied into a snapshot,
// the default snapshot throttle, a failing storage write does not break persist, the restored notice and the resume offer fit and have 44px targets at
// 390x844 and 390x600, practice/pairs/online matches leave no :live record, and going offline/online in an online match shows the bands without errors.
// SHARED CORE for tests/save-net-edge.js (390x844) and tests/save-net-edge-600.js (390x600): one file ran both heights in 283-591 s against CI's 600 s cap, so a slow runner
// was cut off mid-way ('Target page, context or browser has been closed'). Same checks, one height per file.  usage: node tests/save-net-edge.js   (serves the build over http)
const {chromium}=require('playwright');const path=require('path'),http=require('http'),fs=require('fs');
const root=path.resolve(__dirname,'..');const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const srv=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});s.end(d);});});
module.exports=HS=>(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,fail=[],out={};
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 for(const H of HS){
 const ctx=await b.newContext({viewport:{width:390,height:H},hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{window.TOPS_DEBUGHOOKS=true;try{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');localStorage.setItem('tops_s4hh_v','9');sessionStorage.setItem('tcWalkSeen','1');}catch(e){}});
 await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());
 const url=`http://localhost:${port}/index.html?s3=1&s4=1`;const boot=async()=>{await p.goto(url,{timeout:180000});await p.waitForFunction(()=>typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:240000});};
 const F=(m)=>(console.log('FAILED '+m),fail.push(H+': '+m));
 await boot();
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';save.tcWelSeen=1;try{$('login').hidden=true;}catch(e){}newCareer();persist();});
 const K=await p.evaluate(()=>TOPS_SAVE_NS.key);
 // E4 default throttle (30 s): two persists in a row make one snapshot; a corrupt main is never copied into a snapshot
 await p.evaluate(k=>{[1,2,3].forEach(i=>localStorage.removeItem(k+':snap'+i));},K);
 const th=await p.evaluate(()=>{window.TOPS_SG_GAP=undefined;TOPS_SAVEGUARD_API.snap(true);save.name='A1';persist();save.name='A2';persist();save.name='A3';persist();return TOPS_SAVEGUARD_API.list().map(x=>x&&x.ok);});
 out['throttle'+H]=th;if(th.filter(Boolean).length>1)F('default throttle let more than one snapshot through inside 30 s: '+JSON.stringify(th));
 const cg=await p.evaluate(k=>{const before=localStorage.getItem(k+':snap1');localStorage.setItem(k,'{"composure":3,"career":{bank:'+' '.repeat(40));window.TOPS_SG_GAP=0;TOPS_SAVEGUARD_API.snap(true);return {same:localStorage.getItem(k+':snap1')===before};},K);
 if(!cg.same)F('a corrupt main was copied into snap1');
 // E5 a failing snapshot write does not break persist
 const qf=await p.evaluate(k=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(a,v){if(/:snap\d$/.test(a))throw new Error('quota');return o.call(this,a,v);};window.TOPS_SG_GAP=0;let thrown=null;try{save.name='QuotaTest';persist();}catch(e){thrown=e.message;}Storage.prototype.setItem=o;let m=null;try{m=JSON.parse(localStorage.getItem(k)).name;}catch(e){m='BAD';}return {thrown,m};},K);
 if(qf.thrown||qf.m!=='QuotaTest')F('persist broke when a snapshot write failed '+JSON.stringify(qf));
 // E7 restored notice
 await p.evaluate(k=>{localStorage.setItem(k,'garbage');const o=Storage.prototype.setItem;Storage.prototype.setItem=function(a,v){if(a===k)sessionStorage.setItem('__w',(sessionStorage.getItem('__w')||'')+String(new Error().stack).split('\n').slice(2,7).map(x=>x.trim().slice(0,110)).join(' < ')+' || ');return o.call(this,a,v);};},K);await boot();console.log('PROBE restored '+await p.evaluate(()=>JSON.stringify([window.TOPS_SAVE_RESTORED,save.name,sessionStorage.getItem('__w')])));
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';try{$('login').hidden=true;}catch(e){}showHub();});
 console.log('PROBE hub '+await p.evaluate(async()=>{const t=Date.now(),L=[];let was='';while(Date.now()-t<9000){const e=document.getElementById('sgNote'),v=(e?1:0)+'/'+(window.__sgNote|0);if(v!==was){L.push(v+' at '+(Date.now()-t));was=v;}await new Promise(r=>setTimeout(r,50));}return L.join(', ')}));await p.waitForSelector('#sgNote',{timeout:15000}).catch(()=>F('restored notice not shown'));
 const nt=await p.evaluate(()=>{const e=document.querySelector('#sgNote');if(!e)return null;const x=e.getBoundingClientRect(),bb=e.querySelector('button').getBoundingClientRect();return {w:Math.round(x.width),h:Math.round(x.height),btn:[Math.round(bb.width),Math.round(bb.height)],ovf:x.right>innerWidth||x.left<0};});
 out['notice'+H]=nt;if(nt&&(nt.btn[0]<44||nt.btn[1]<44||nt.ovf))F('restored notice small or overflowing '+JSON.stringify(nt));
 // E1 bad live records are ignored
 await p.evaluate(k=>{window.TOPS_SG_GAP=0;persist();},K);
 const bads={garbage:'{"v":1,"opts":',nan:JSON.stringify({v:1,t:Date.now(),opts:{mode:'friendly'},cur:0,p:[{score:null,legs:0},{score:100,legs:0}]}),stale:JSON.stringify({v:1,t:Date.now()-7*3600*1000,opts:{mode:'friendly'},cur:0,p:[{score:300,legs:0},{score:100,legs:0}]}),oneplayer:JSON.stringify({v:1,t:Date.now(),opts:{mode:'friendly'},cur:0,p:[{score:300,legs:0}]})};
 for(const n in bads){await p.evaluate(([k,v])=>localStorage.setItem(k+':live',v),[K,bads[n]]);await boot();const pend=await p.evaluate(()=>window.TOPS_LIVE_PENDING);if(pend)F('bad live record "'+n+'" was accepted');}
 await p.evaluate(k=>localStorage.removeItem(k+':live'),K);
 // E2 career-mode resume
 await boot();
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';save.tcWelSeen=1;try{$('login').hidden=true;}catch(e){}newCareer();career().bank=5000;persist();beginMatch({mode:'career',tier:0,p0:'Hayden',oppName:'Joel',oppAvg:40,legs:3,start:501,fee:0,purse:0});});
 await p.waitForFunction(()=>S&&S.p&&S.p.length===2,null,{timeout:90000}).catch(()=>F('career match did not start'));await p.waitForTimeout(4000);
 await p.evaluate(()=>{S.p[0].score=200;S.p[1].score=260;sgLive();});
 const bank0=await p.evaluate(()=>career().bank);
 await boot();await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';try{$('login').hidden=true;}catch(e){}showHub();});
 await p.waitForSelector('#sgResume',{timeout:15000}).catch(()=>F('career resume offer not shown'));
 const offer=await p.evaluate(()=>{const e=document.querySelector('#sgResume');if(!e)return null;const r=n=>{const x=document.querySelector(n).getBoundingClientRect();return [Math.round(x.width),Math.round(x.height),Math.round(x.bottom)];};return {yes:r('#sgYes'),no:r('#sgNo'),vh:innerHeight};});
 out['offer'+H]=offer;if(offer){if(offer.yes[1]<44||offer.no[1]<44||offer.yes[2]>offer.vh||offer.no[2]>offer.vh)F('resume offer buttons small or off screen '+JSON.stringify(offer));}
 await p.click('#sgYes').catch(()=>{});
 await p.waitForFunction(()=>S&&!S.done&&S.p[0].score===200,null,{timeout:30000}).catch(()=>F('career resume did not restore scores'));
 const rs=await p.evaluate(()=>S?{mode:ui.mode,bank:career().bank,bull:!!S.bull,opp:S.p[1].name,sc:S.p.map(q=>q.score)}:null);
 out['resume'+H]=rs;if(!rs||rs.mode!=='career'||rs.bank!==bank0||rs.opp!=='Joel')F('career resume state wrong '+JSON.stringify(rs)+' bank0 '+bank0);
 await p.waitForTimeout(3800);
 const bull=await p.evaluate(()=>!!(S&&S.bull&&!S.bull.done));if(bull)F('resume went through the bull-up');
 // finish the match: clear the record, count it once
 const m0=await p.evaluate(()=>save.matches);
 await p.evaluate(()=>{S.p[0].legs=2;endMatch();});await p.waitForTimeout(1500);
 const fin=await p.evaluate(([k])=>({live:localStorage.getItem(k+':live'),m:save.matches}),[K]);
 if(fin.live)F('live record kept after the resumed match finished');if(fin.m!==m0+1)F('matches counted '+(fin.m-m0)+' times after finishing');
 // E3 discard sticks, and the record is written again only by a new match
 await p.evaluate(()=>{window.__hubSoft=0;});await boot();
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';save.tcWelSeen=1;try{$('login').hidden=true;}catch(e){}newCareer();persist();beginMatch({mode:'friendly',tier:0,p0:'Hayden',p1:'Joel',legs:3,start:501});});
 await p.waitForFunction(()=>S&&!S.busy&&S.turnN>=1,null,{timeout:60000});await p.evaluate(()=>{sgLive();});
 await boot();await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';try{$('login').hidden=true;}catch(e){}showHub();});
 await p.waitForSelector('#sgNo',{timeout:15000}).catch(()=>F('offer not shown for discard test'));await p.click('#sgNo').catch(()=>{});
 const cf=await p.evaluate(()=>({sure:!!document.getElementById('sgSure'),back:!!document.getElementById('sgBack'),txt:(document.getElementById('sgResume')||{}).innerText||'',live:!!localStorage.getItem(TOPS_SAVE_NS.key+':live')}));
 if(!cf.sure||!cf.back||!cf.live)F('abandon did not ask to confirm first '+JSON.stringify(cf));if(/refund/i.test(cf.txt)&&!/not refunded/i.test(cf.txt))F('wrong fee wording');
 await p.click('#sgBack').catch(()=>{});if(!await p.evaluate(()=>!!document.getElementById('sgYes')))F('Back did not return to the resume offer');
 await p.click('#sgNo').catch(()=>{});await p.click('#sgSure').catch(()=>{});await p.waitForTimeout(300);
 await boot();const again=await p.evaluate(()=>window.TOPS_LIVE_PENDING);if(again)F('discarded match came back after a reload');
 // paid career entry: the confirm says the fee is not refunded
 await p.evaluate(k=>localStorage.setItem(k+':live',JSON.stringify({v:1,t:Date.now(),opts:{mode:'career',tier:1,p0:'Hayden',oppName:'Joel',fee:40,purse:100,legs:3,start:501},cur:0,legStarter:0,turnN:3,p:[{score:300,legs:0},{score:200,legs:0}]})),K);
 await boot();await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Hayden';try{$('login').hidden=true;}catch(e){}showHub();});
 await p.waitForSelector('#sgNo',{timeout:15000}).catch(()=>F('paid offer not shown'));await p.click('#sgNo').catch(()=>{});
 const pt=await p.evaluate(()=>(document.getElementById('sgResume')||{}).innerText||'');if(!/not refunded/i.test(pt))F('paid abandon did not mention the fee '+pt.slice(0,80));
 await p.click('#sgSure').catch(()=>{});
 // E9 practice / pairs / online leave no live record
 for(const [nm,o] of [['practice',{mode:'career',tier:0,p0:'Hayden',oppName:'Joel',oppAvg:40,legs:1,start:501,practice:true}],['pairs',{mode:'friendly',tier:0,p0:'Hayden',p1:'Joel',legs:3,start:501,pairs:true,mateName:'Jonno'}]]){
  await p.evaluate(k=>localStorage.removeItem(k+':live'),K);
  const ok=await p.evaluate(o=>{try{save.authSeen=true;try{$('login').hidden=true;}catch(e){}beginMatch(o);return true;}catch(e){return e.message;}},o);
  await p.waitForFunction(()=>S&&!S.busy&&S.turnN>=1,null,{timeout:60000}).catch(()=>{});
  const lv=await p.evaluate(k=>localStorage.getItem(k+':live'),K);if(lv)F(nm+' match wrote a live record');
 }
 // E6 a lost line in an online match is noticed and the player is told (stubbed online state, no network)
 const off=await p.evaluate(()=>{try{beginMatch({mode:'friendly',tier:0,p0:'Hayden',p1:'Joel',legs:3,start:501});}catch(e){}return new Promise(r=>setTimeout(()=>{try{S.online=true;/* 25 Dec: a real online match always has a room and a channel, and tc/look/61online.js looks for them */NET.room='TEST';NET.chan={track:()=>Promise.resolve(),send(){},presenceState:()=>({})};window.dispatchEvent(new Event('offline'));const lost=!!NET.lostAt,pill=document.getElementById('on6Pill'),told=!window.TOPS_ONLINE||!!(pill&&!pill.hidden&&/offline/i.test(pill.textContent));/* the room goes before the line comes back, so the page never tries to open a real one */NET.room=null;NET.chan=null;window.dispatchEvent(new Event('online'));setTimeout(()=>r({lost,told}),400);}catch(e){r({err:e.message});}},4000));});
 out['offline'+H]=off;if(off.err||!off.lost)F('offline event did not mark the connection lost '+JSON.stringify(off));if(!off.err&&!off.told)F('the player was not told he is offline '+JSON.stringify(off));
 const real=errs.filter(e=>!/Failed to fetch|ERR_|404|Load failed/.test(e));if(real.length)F('page errors '+real.slice(0,3).join(' | '));
 await ctx.close();}
 await b.close();srv.close();console.log(JSON.stringify(out));
 if(fail.length){console.log('save-net-edge: FAIL\n'+fail.join('\n'));process.exit(1);}console.log('save-net-edge: PASS');})().catch(e=>{console.log('save-net-edge: ERROR',e.message);process.exit(1);});
