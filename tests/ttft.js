// Time to first throw (telemetry): the game logs how long a player takes from opening the game, and from the match going live, to the first dart.
//  1 a live match is noticed (ttft_match) and the first dart after it logs ttft with open_s, match_s, mode and tier
//  2 only the first dart of a match logs; a second dart adds nothing
//  3 the next match logs its own first dart, and first=false
// usage: node tests/ttft.js
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});
 await p.route(/jsdelivr|supabase\.co|googleapis|gstatic/,r=>r.abort());const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(800);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(4500);
 const f=[];const ok=(c,m,d)=>{if(!c)f.push(m+(d!==undefined?' '+JSON.stringify(d).slice(0,300):''));};
 await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.name='Tester';$('login').hidden=true;newCareer();persist();});
 const start=o=>p.evaluate(o=>{beginMatch(o);},o);const live=()=>p.waitForFunction(()=>typeof S!=='undefined'&&S&&!S.done,null,{timeout:60000});
 const throwOne=async()=>{await p.waitForTimeout(700);await p.evaluate(()=>{save.darts=(save.darts|0)+1;});await p.waitForTimeout(700);};
 const OPT={mode:'career',tier:0,p0:'Tester',oppName:'Matt',oppAvg:40,legs:1,purse:0};
 await start(OPT);await live();await p.waitForTimeout(600);
 const none=await p.evaluate(()=>TOPS_TTFT.list.length);await throwOne();
 const a=await p.evaluate(()=>({n:TOPS_TTFT.list.length,e:TOPS_TTFT.last()}));
 ok(none===0&&a.n===1&&a.e&&a.e.first===true&&a.e.mode==='career'&&a.e.tier===0&&a.e.match_s>0&&a.e.open_s>=a.e.match_s,'1 the first dart of a live match logs ttft',a);
 await throwOne();const b2=await p.evaluate(()=>TOPS_TTFT.list.length);ok(b2===1,'2 a second dart adds nothing',b2);
 await p.evaluate(()=>{S.done=true;});await p.waitForTimeout(700);await start(Object.assign({},OPT,{practice:true,oppName:'Practice',legs:1}));await live();await p.waitForTimeout(600);await throwOne();
 const c=await p.evaluate(()=>({n:TOPS_TTFT.list.length,e:TOPS_TTFT.last()}));
 ok(c.n===2&&c.e.first===false&&c.e.mode==='practice','3 the next match logs its own first dart',c);
 if(errs.length)f.push('page errors: '+errs.slice(0,2).join(' | '));
 await b.close();console.log(f.length?'FAIL\n- '+f.join('\n- '):'PASS: first-throw timing is logged once per match');process.exit(f.length?1:0);})();
