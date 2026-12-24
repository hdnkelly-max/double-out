// 24 Dec (look sound): run with the new sound engine (tc/look/40audio*.js) on; the checks are unchanged.
// NO SPEECH IN A MATCH (Producer 1 Dec, Hayden 9:55): in a live match speechSynthesis is never called (speak or cancel); every caller line is mapped to a recording.
// node tests/no-speech-in-match.js [dir] -> NO-SPEECH PASS / FAIL.
const {chromium,devices}=require('playwright');(async()=>{const dir=process.argv[2]||require('path').resolve(__dirname,'..');const fails=[],out={};
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:devices['iPhone 13'].userAgent});const p=await ctx.newPage();
await p.addInitScript(()=>{window.__sp={speak:0,cancel:0};try{const P=SpeechSynthesis.prototype,s=P.speak,c=P.cancel;P.speak=function(){window.__sp.speak++;try{return s.apply(this,arguments);}catch(e){}};P.cancel=function(){window.__sp.cancel++;try{return c.apply(this,arguments);}catch(e){}};}catch(e){}localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');});
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&typeof V!=='undefined'&&V._qa&&V._qa.rigReady&&V._qa.rigReady()&&window.TOPS_lineClip,null,{timeout:300000});
await p.evaluate(()=>{V._qa.renderer.render=function(){};save.authSeen=true;save.name='Lee';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());V.walkOn=()=>{};AU.on=true;AU.caller=true;try{audioInit();}catch(e){}});
await p.waitForTimeout(1500);
// outside a match: speech still passes through (the warm-up / menus)
out.outside=await p.evaluate(()=>{const a=window.__sp.speak;speechSynthesis.speak(new SpeechSynthesisUtterance('menu line'));return window.__sp.speak-a;});
await p.evaluate(()=>{beginMatch({mode:'career',tier:0,p0:'Lee',oppKey:'Carl Maddox',oppName:'Carl Maddox',oppAvg:40,legs:3,start:501});});
for(let i=0;i<60;i++){await p.evaluate(()=>{const it=document.getElementById('intro');if(it&&it.classList.contains('show'))it.click();});await p.waitForTimeout(250);}
out.live=await p.evaluate(()=>!!(S&&!S.done));
// every line kind a match makes, for each caller style, through the game's own callers and the raw say()/speak()
const r=await p.evaluate(async()=>{const c0={...window.__sp};const styles=['pub','club','pro'],lines=[];
 for(const st of styles){S.tier.caller=st;for(const t of [0,26,45,60,81,100,121,140,180]){try{callVisit(t);}catch(e){}}try{callVisit(0,'bust');}catch(e){}try{callVisit(0,'gameshot');}catch(e){}try{say(st==='pro'?'Game on!':'Game on.',st);}catch(e){}try{say(st==='pro'?'You require eighty one.':(st==='club'?'eighty one required':'eighty one you want'),st);}catch(e){}}
 try{speak([{t:'Lee,',r:.9,p:.8},{t:'you require forty.',r:.9,p:.8}]);}catch(e){}try{speak([{t:'Game shot!',r:.85,p:.75},{t:'And the CHAMPIONSHIP!',r:.78,p:.95}]);}catch(e){}
 await new Promise(r=>setTimeout(r,300));
 const map={};for(const x of ['Game on.','Game on!','No score.','Bust.','nothing','no score','one eighty! get in!','ONE HUNDRED AND EIGHTYYY!','Game shot.','Game shot, and the leg.','Game shot, and the match.','Game shot! And the CHAMPIONSHIP!','Lee, you require forty one.','You require eighty one.','forty one required','sixty you want','forty five','one hundred and twenty scored','one hundred and forty!','seven'])map[x]=TOPS_lineClip(x);
 return {speak:window.__sp.speak-c0.speak,cancel:window.__sp.cancel-c0.cancel,map};});
out.r=r;console.log(JSON.stringify(out));
const chk=(n,c)=>{if(!c)fails.push(n);};
chk('outside a match speech still passes through',out.outside===1);chk('a match is live',out.live);
chk('zero speechSynthesis.speak in the match',r.speak===0);chk('zero speechSynthesis.cancel in the match',r.cancel===0);
const m=r.map;chk('game on -> gameon',m['Game on.']==='gameon'&&m['Game on!']==='gameon');chk('bust/no score -> bust',m['No score.']==='bust'&&m['Bust.']==='bust');chk('pub/club zero -> s0',m['nothing']==='s0'&&m['no score']==='s0');
chk('180 -> s180',m['one eighty! get in!']==='s180'&&m['ONE HUNDRED AND EIGHTYYY!']==='s180');chk('match -> gsm',m['Game shot, and the match.']==='gsm'&&m['Game shot! And the CHAMPIONSHIP!']==='gsm');chk('leg -> gl<n>',/^gl\d+$/.test(m['Game shot, and the leg.']||'')&&/^gl\d+$/.test(m['Game shot.']||''));
chk('you require -> r<N>',m['Lee, you require forty one.']==='r41'&&m['You require eighty one.']==='r81'&&m['forty one required']==='r41'&&m['sixty you want']==='r60');chk('visit score -> s<N>',m['forty five']==='s45'&&m['one hundred and twenty scored']==='s120'&&m['one hundred and forty!']==='s140'&&m['seven']==='s7');
chk('no page errors',!pe.length);
await b.close();console.log(fails.length?'NO-SPEECH FAIL\n- '+fails.join('\n- '):'NO-SPEECH PASS');process.exit(fails.length?1:0);})();
