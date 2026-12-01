// BUG B: the bull-off warm-up runs (both steps) without errors and leaves nothing in the scene. node tests/bull-warm.js <abs dir>
const {chromium}=require('playwright');(async()=>{const dir=process.argv[2];
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.addInitScript(()=>{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');});
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:300000});
await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());V.walkOn=()=>{};AU.on=false;
 beginMatch({mode:'career',tier:1,p0:'Hayden',oppKey:'Kev Marsh',oppName:'Kev Marsh',oppAvg:40,legs:3,start:501});});
for(let i=0;i<12;i++){await p.getByText('TAP TO START').click({timeout:300}).catch(()=>{});await p.waitForTimeout(300);}
await p.waitForFunction(()=>S&&S.bull,null,{timeout:60000});
const r=await p.evaluate(()=>{const n0=V.sceneKids();const a=V.warmBull(1),b2=V.warmBull(2);return {a,b2,n0,n1:V.sceneKids()};});
await p.waitForTimeout(3500);
const ok=r.a===true&&r.b2===true&&!pe.length&&r.n0===r.n1;console.log(JSON.stringify(r),pe.slice(0,2));await b.close();console.log(ok?'PASS bull-warm':'FAIL bull-warm');process.exit(ok?0:1);})()
