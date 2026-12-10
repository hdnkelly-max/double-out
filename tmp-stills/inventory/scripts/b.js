const {boot}=require('./common');
const tier=+(process.argv[2]||1), full=process.argv[3]==='full', wk=+(process.argv[4]||0);
(async()=>{const {p,b,shot,step,srv}=await boot('?s4=1',{pfx:'B'+tier+(wk?'w':'')});
await p.evaluate(([tier,wk])=>{save.authSeen=true;save.lessonDone=true;save.totThrows=500;save.name='Hayden Kelly';newCareer();save.tcWelSeen=1;const c=career();c.bank=900;c.tier=tier;c.wins=8;c.losses=3;if(wk){try{c.week=wk;}catch(e){}}persist();$('login').hidden=true;
 try{TOPS_TOWNVIEW.close('t');}catch(e){}document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e=>e.remove());
 const v=TOPS_S3.view();const e=v.calendar.find(x=>x.canAfford)||v.calendar[0];TOPS_S3.book(e.id);persist();TOPS_S3._playNow();},[tier,wk]);
await p.waitForFunction(()=>typeof S!=='undefined'&&S&&S.p&&S.p.length>=2,null,{timeout:90000});
await shot('loading',500);
await p.waitForTimeout(3500);await shot('prematch_intro',200);
await p.evaluate(()=>{const i=document.getElementById('s4Intro');if(i){i.click();}});await p.waitForTimeout(1500);
await p.evaluate(()=>{const i=document.getElementById('s4Intro');if(i)i.remove();document.body.classList.remove('s4in');document.querySelectorAll('.ach-pop,.achpop,.tc-sheet').forEach(e=>e.remove());});await shot('aiming',1200);
if(full){
 const pa=async()=>{await p.evaluate(()=>document.getElementById('pullArea').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:195,clientY:560})));await p.waitForTimeout(500);};
 await pa();await shot('pull_back',100);
 await p.evaluate(()=>document.getElementById('pullArea').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await shot('dart_flight',160);await shot('dart_landed',1100);
 await p.waitForTimeout(2500);await shot('after_throw_score',500);
 await p.evaluate(()=>{window.__s4maxHold=1;achVisit(0,{tot:180,bust:false,won:false,labels:['T20','T20','T20']},501);});await shot('moment_180',350);
 await p.evaluate(()=>{window.__s4maxHold=0;const m=document.querySelector('.s4max');if(m)m.remove();document.body.classList.remove('s4maxon');});await p.waitForTimeout(500);
 await p.evaluate(()=>{window.__s4maxHold=1;achVisit(0,{tot:121,bust:false,won:false,labels:['T20','S11','D25']},121);});await shot('moment_checkout_100plus',350);
 await p.evaluate(()=>{window.__s4maxHold=0;const m=document.querySelector('.s4max');if(m)m.remove();document.body.classList.remove('s4maxon');});await p.waitForTimeout(500);
 await p.evaluate(()=>{const ev=achVisit; try{ S.p[0].legs=S.p[0].legs||0; }catch(e){} });
 // leg won (not the match)
 await p.evaluate(()=>{const need=Math.ceil(S.bestOf/2);S.p[0].legs=need-1;S.p[0].score=0;try{endLeg();}catch(e){console.log('leg err',e.message);}});await shot('leg_won',900);await shot('leg_won_2',1800);
 await p.evaluate(()=>{const need=Math.ceil(S.bestOf/2);S.p[0].legs=need;S.p[1].legs=Math.max(0,need-1);S.p[0].score=0;try{endMatch();}catch(e){console.log('match err',e.message);}});await shot('match_won',900);await shot('match_won_2',2500);await shot('match_won_3',3000);
 await p.evaluate(()=>{document.querySelectorAll('button').forEach(b=>{});});
}
console.log('PE',p._pe.slice(0,5));await b.close();srv.close();})();
