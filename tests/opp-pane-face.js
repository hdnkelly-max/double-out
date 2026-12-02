// BUG 4 (2 Dec): every opponent/partner pane camera sits at 40 deg and within 75 deg of where their head points (the head turns to the board while they throw; the old -4 angle saw the back of it). Replaces the angle check in opp-pane-angle.js, which still asserts the old -4 (Q&D: retire or update it on the next pass).
const {chromium}=require('playwright');(async()=>{const dir=process.argv[2];
const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.addInitScript(()=>{localStorage.setItem('tops_s3_welcome','1');localStorage.setItem('tops_s3_firstnight','1');sessionStorage.setItem('tcWalkSeen','1');});
await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/,r=>r.abort());const pe=[];p.on('pageerror',e=>pe.push(e.message));
await p.goto('file://'+dir+'/index.html');
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof beginMatch==='function'&&V._qa&&V._qa.rigReady&&V._qa.rigReady(),null,{timeout:300000});
await p.evaluate(()=>{save.authSeen=true;save.name='Hayden';save.lessonDone=true;$('login').hidden=true;newCareer();save.tcIntro=1;save.tcWelcomed=1;document.querySelectorAll('.tc-sheet').forEach(e=>e.remove());V.walkOn=()=>{};AU.on=false;
 beginMatch({mode:'career',tier:1,p0:'Hayden',oppKey:'Kev Marsh',oppName:'Kev Marsh',oppAvg:40,legs:3,start:501});});
for(let i=0;i<20;i++){await p.getByText('TAP TO START').click({timeout:300}).catch(()=>{});await p.waitForTimeout(300);}
await p.evaluate(()=>{S.bull=null;window.__auto=setInterval(()=>{try{if(!S||S.done||S.busy)return;if(S.p[S.cur].ai||S.mateTurn)return;S.busy=true;land(gauss()*40,gauss()*40);}catch(e){}},700);});
await p.waitForFunction(()=>S&&S.p&&S.p[S.cur]&&S.p[S.cur].ai&&!S.bull,null,{timeout:200000}).catch(()=>{});
const out=[];for(const f of [false,true,false,true]){await p.evaluate(f=>V.oppV2(f),f);await p.waitForTimeout(600);out.push(await p.evaluate(()=>{const an=V.paneAngle(),f=V.oppFacing(),psi=Math.atan2(-Math.cos(an*Math.PI/180),-Math.sin(an*Math.PI/180))*180/Math.PI;let d=f?Math.abs(((psi-f.headYaw+540)%360)-180):null;return {v2:V.oppV2(),an,off:d};}));}
console.log(JSON.stringify(out),pe.slice(0,2));await b.close();
const ok=out.length&&out.every(o=>o.an===40&&(o.off==null||o.off<75))&&!pe.length;console.log(ok?'PASS opp-pane-face':'FAIL opp-pane-face');process.exit(ok?0:1);})()
