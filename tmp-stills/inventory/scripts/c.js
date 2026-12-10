const {boot}=require('./common');
(async()=>{const {p,b,shot,step,srv}=await boot('?s4=1',{pfx:'C'});
const clean=()=>p.evaluate(()=>{try{delete TC_API.st().welPend;}catch(e){}document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel,.s4max,#s4Lvl,#rbMenuSheet').forEach(e=>e.remove());});
const seed=(tier)=>p.evaluate((tier)=>{save.authSeen=true;save.lessonDone=true;save.totThrows=500;save.name='Hayden Kelly';save.matches=30;newCareer();const c=career();c.tier=tier;c.bank=640;c.wins=6+tier*3;c.losses=3;c.pts=2400;c.darts=150;c.tierAvgs=[41,45,40,48];try{newSeason(c);}catch(e){}save.tcWelSeen=1;persist();$('login').hidden=true;try{TOPS_TOWNVIEW.close('t');}catch(e){}},tier);
// venues: house hub per tier
for(const t of [0,2,3,4,5,6]){await seed(t);await clean();await step('venue_hub_tier'+t,(t)=>{TOPS_RB.open('home');},3500);}
await seed(1);await clean();
// town street
await step('town_street',()=>{try{TOPS_TOWNVIEW.open('t');}catch(e){console.log('town',e.message);}},4500);await clean();await p.evaluate(()=>{try{TOPS_TOWNVIEW.close('t');}catch(e){}});
await step('hub_home',()=>TOPS_RB.open('home'),3500);await clean();
for(const t of ['circuit','mate','shop','locker','money']){await step('tab_'+t,(t)=>TOPS_RB.open(t),1800);await clean();}
for(const k of ['stats','cards','troph']) await step('locker_'+k,(k)=>{TOPS_RB.open('locker');const b=document.querySelector(`#rbApp [data-lk="${k}"]`);if(b)b.click();},1500);
// shop sub-tabs
for(const k of ['barrel','flight','shaft','shirt','setup']) await step('shop_'+k,(k)=>{TOPS_RB.open('shop');try{const b=document.querySelector(`#rbApp [data-sh="${k}"],#rbApp [data-k="${k}"]`);if(b)b.click();}catch(e){}},1500);
await step('circuit_back_page',()=>{TOPS_RB.open('circuit');const e=[...document.querySelectorAll('#rbApp button,#rbApp a,#rbApp div')].find(x=>/back page/i.test(x.textContent)&&x.children.length<4);if(e)e.click();},2000);await clean();
await step('circuit_rivals',()=>{TOPS_RB.open('circuit');const e=[...document.querySelectorAll('#rbApp button,#rbApp a,#rbApp div')].find(x=>/^\s*rivals/i.test(x.textContent)&&x.children.length<4);if(e)e.click();},2000);await clean();
await step('circuit_hof',()=>{TOPS_RB.open('circuit');const e=[...document.querySelectorAll('#rbApp button,#rbApp a,#rbApp div')].find(x=>/hall of fame/i.test(x.textContent)&&x.children.length<4);if(e)e.click();},2000);await clean();
// menu
await step('menu_sheet',()=>{TOPS_RB.open('home');const m=document.getElementById('rbMenu');if(m)m.click();},900);await clean();
// poster promotion
await step('poster_promotion',()=>TC_API.poster({venue:'the Club',tries:2,weeksLeft:3},TC_API.D.LEGENDS[0],true),2200);await clean();
// pack opening
await step('pack_picks_offer',()=>{save.tcIntro=Date.now();TC_API.award('sa1','win','t');},1500);await clean();
await step('pack_opening',()=>{TC_API.openPack(TC_API.st().picks.filter(x=>x.chosen==null),null);},2600);await clean();
await p.evaluate(()=>{const pk=document.querySelector('.tcpk');});
// level-up plates over result
const lvl=async(name,from,to)=>{await p.evaluate(([from,to])=>{document.querySelectorAll('#s4Lvl').forEach(e=>e.remove());TOPS_RB.open('home');const v=C3.V3();v.lv=from;v.xp=Math.round(C3.lvNeed(from)*.5);if(window.TOPS_S4LVUP){TOPS_S4LVUP.M.start={lv:from,xp:v.xp,need:C3.lvNeed(from)};TOPS_S4LVUP.M.shown=null;}v.unl=[];for(let L=from+1;L<=to;L++){const r=Object.assign({lv:L},C3.rewardAt(L));if(r.k==='cash'){r.v=120;r.n='$120 bonus';}v.unl.push(r);}v.lv=to;document.getElementById('rbApp').classList.add('rb-resmode');},[from,to]);await shot(name+'_a',1800);await shot(name+'_b',4500);await p.evaluate(()=>{const e=document.getElementById('s4Lvl');if(e)e.remove();document.getElementById('rbApp').classList.remove('rb-resmode');});};
await lvl('levelup_12',11,12);await lvl('levelup_milestone_15',14,15);
// practice
await step('practice_tab',()=>{TOPS_RB.open('shop');},200);
await step('practice_drills',()=>{showHub('practice');},1800);await clean();
await step('practice_drill_running',()=>{try{startDrill('d1');}catch(e){console.log('drill',e.message);}},4000);
// run
await p.evaluate(()=>{try{location.reload;}catch(e){}});
await step('run_intro',()=>{S=null;startRun();},3000);
await step('run_draft',()=>{const b=document.querySelector('#msgReplies button, .msg-rep button, #msg button');if(b)b.click();},3500);
console.log('PE',p._pe.slice(0,5));await b.close();srv.close();})();
