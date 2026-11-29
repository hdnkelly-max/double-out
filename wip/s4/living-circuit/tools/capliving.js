// Plays real league nights through the game's own result path on car-s4-living (?s4=1) and dumps TOPS_LIVING output.
const path=require('path'),fs=require('fs');const dir=process.argv[2];
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch({args:['--use-gl=swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('tops_s3_welcome','1')}catch(e){}});await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/,r=>r.abort());
await p.goto('file://'+path.join(dir,'index.html')+'?s3=1&s4=1');await p.waitForFunction(()=>window.TOPS_S3&&window.TOPS_LIVING,null,{timeout:180000});await p.waitForTimeout(800);
await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.tcWelSeen=1;save.name='Hayden';$('login').hidden=true;V.walkOn=()=>{};newCareer();const c=career();c.bank=5000;c.circuit.week=3;c.circuit.level=0;c.circuit.history=[{week:1,id:'pub_night',fin:'QF',level:0}];persist()});
const play=(x)=>p.evaluate(async x=>{const w=ms=>new Promise(r=>setTimeout(r,ms));TOPS_S3._playNow();for(let i=0;i<60&&!(S&&S.bull);i++)await w(100);
 if(S.bull){S.bull=null;S.cur=0;startTurn()}const me=S.p[0],op=S.p[1],need=Math.ceil(S.bestOf/2),opp=op.disp||op.name;
 const lose=/Shazza|Kev Marsh|Terry Jowett/.test(opp)&&x.q<.85||(x.r<.12);const won=!lose;
 const md=45+Math.round(x.r*12),od=45+Math.round(x.q*12);const ma=(won?52:47)+x.r*8,oa=(won?47:53)+x.q*8;
 Object.assign(me,{pts:Math.round(ma*md/3),darts:md,hf:won?40+Math.round(x.q*80):30+Math.round(x.q*40),bestLeg:won?15+Math.round(x.r*6):0,t180:x.q>.7?1:0});Object.assign(op,{pts:Math.round(oa*od/3),darts:od});
 if(won){me.legs=need;op.legs=x.q>.5?1:0;S.lastLegWinner={name:me.disp||me.name,out:[32,40,36,16,20][Math.floor(x.q*5)],darts:me.bestLeg}}else{op.legs=need;me.legs=x.r>.5?1:0;S.lastLegWinner={name:opp,out:40,darts:20}}
 const k=career().circuit,wk=k.week;endLeg();await w(300);return {opp,won,wk,live:!!career().circuit.live}},x);
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const log=[];
for(let wk=0;wk<14;wk++){const r=await p.evaluate(()=>{const c=career();c.bank=5000;const v=TOPS_S3.view();const ev=(v.cal||v.calendar||[]).filter(e=>e.kind!=='pairs'&&!/pair|killer|cricket/i.test(e.id+e.n));const ids=ev.map(e=>e.id);for(const id of ids){const r=TOPS_S3.book(id);if(r&&r.ok)return {ok:1,id,ids}}return {ok:0,ids}});log.push(r);if(!r||!r.ok){await p.evaluate(()=>{TOPS_S3.rest&&TOPS_S3.rest()});continue}
 for(let m=0;m<12;m++){const o=await play({r:rnd(),q:rnd()});log.push(o);if(!o.live)break}}
const out=await p.evaluate(async()=>{const k=career().circuit;const R=TOPS_LIVING.rivals();const sl={};for(const kd of ['nemesis','banker','shadow'])if(R[kd])sl[kd]=TOPS_LIVING.sledge(R[kd].oppId);
 let hof=null;try{hof=await Promise.race([TOPS_LIVING.hof(),new Promise(r=>setTimeout(()=>r('timeout'),8000))])}catch(e){hof='err '+e.message}
 return {mlog:k.mlog,editions:TOPS_LIVING.editions(),latest:TOPS_LIVING.latest(),rivals:R,sledge:sl,summary:TOPS_LIVING.summary(),first:TOPS_LIVING.first(),hof,week:k.week,level:k.level}});
out.log=log;out.errs=errs;fs.writeFileSync('living.json',JSON.stringify(out,null,1));
console.log('matches',out.mlog&&out.mlog.length,'editions',out.editions&&out.editions.length,'rivals',JSON.stringify(Object.fromEntries(Object.entries(out.rivals||{}).map(([k,v])=>[k,v&&v.oppId]))),'errs',errs.length,JSON.stringify(errs.slice(0,2)));
await b.close()})().catch(e=>{console.log('FAIL',e);process.exit(1)});
