const {boot}=require('./common');
(async()=>{const {p,b,shot,step,srv}=await boot('?s4=1',{pfx:'A'});
const clean=()=>p.evaluate(()=>{try{delete TC_API.st().welPend;}catch(e){}document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel,.s4max,#s4Lvl').forEach(e=>e.remove());});
await step('login',()=>{$('login').hidden=false;showScreen('login');});
await step('title_first',()=>{save.authSeen=true;$('login').hidden=true;showTitle();},1500);
await step('creator',()=>{showCreator(false);},2500);
await p.evaluate(()=>{save.authSeen=true;save.lessonDone=true;save.totThrows=500;save.name='Hayden Kelly';save.matches=30;newCareer();const c=career();c.tier=1;c.bank=640;c.wins=6;c.losses=3;c.pts=2400;c.darts=150;c.tierAvgs=[41,45,40,48];try{newSeason(c);}catch(e){}save.tcWelSeen=1;persist();$('login').hidden=true;});
await clean();
await step('title_returning',()=>showTitle(),1500);
await step('hub_home',()=>{showHub('home');},4000);await clean();
await step('hub_tonight',()=>{showHub('play');},3000);await clean();
for(const t of ['season','circuit','money','shop','locker','practice','home']){await step('hub_'+t,(t)=>{const b=document.querySelector(`#rbTabs [data-t="${t}"]`);if(b)b.click();else{try{TOPS_RB.open(t);}catch(e){}}},t==='home'?3000:1500);await clean();}
for(const k of ['stats','cards','troph']) await step('locker_'+k,(k)=>{const t=document.querySelector('#rbTabs [data-t="locker"]');if(t)t.click();const b=document.querySelector(`#rbApp [data-lk="${k}"]`);if(b)b.click();},1200);
await step('menu',()=>{const m=document.getElementById('rbMenu');if(m)m.click();},700);await p.evaluate(()=>{const m=document.getElementById('rbMenuSheet');if(m)m.remove();});
await step('binder',()=>TC_API.binder(),1800);await clean();
await step('cabinet',()=>TC_API.cabinet(),3000);await clean();
await step('online',()=>openMultiplayer(),2000);
await step('message',()=>{showMsg({from:'Deano',sub:'League',thread:['Big one Thursday.'],replies:['Bring it','Nervous']});},1500);
console.log('PE',p._pe.slice(0,5));await b.close();srv.close();})();
