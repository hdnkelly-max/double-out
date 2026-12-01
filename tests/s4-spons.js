globalThis.TOPS_SPONS_TEST=1;require('../tc/s4spons.js');
const {LIST,RULES:R}=TOPS_SPONSORS;let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}};
ok(LIST.length===14,'14');for(let t=0;t<7;t++)ok(LIST.filter(s=>s.tier===t).length===2,'2 per tier '+t);
ok(new Set(LIST.map(s=>s.id)).size===14,'unique');
for(const s of LIST){for(let lv=0;lv<7;lv++){const c=R.newContract(s,lv,1,false);ok(c.goal<c.beat&&c.cap>0,s.id+lv);
 let paid=0;for(let i=0;i<10;i++)paid+=R.count(c,{won:true,n180:4,bigCo:3,avgOk:true});ok(paid<=c.cap&&c.earned===paid,'cap '+s.id+lv+' '+paid+'/'+c.cap);}}
const s=LIST[0],c=R.newContract(s,0,1,false);for(let i=0;i<10;i++)R.count(c,{won:i<2});ok(R.result(c)==='miss','miss');
let r=R.settle(c,0,1);ok(r.stay&&r.misses===1,'first miss stays');r=R.settle(c,1,1);ok(!r.stay&&r.small,'second miss leaves');
const h=R.newContract(s,0,1,false);for(let i=0;i<10;i++)R.count(h,{won:i<4});ok(R.result(h)==='hit','hit');r=R.settle(h,1,1);ok(r.gift>0&&r.misses===0&&r.stay,'hit resets');
const b=R.newContract(s,0,1,false);for(let i=0;i<10;i++)R.count(b,{won:i<7});ok(R.settle(b,0,1).boost>1,'beat boosts');
ok(R.offerIds(2,null).length===3&&!R.offerIds(2,'loosescrew').includes('loosescrew'),'offers');
ok(R.offerIds(0,null).length===2,'pub offers');
const BY=TOPS_SPONSORS.BY;ok(['shot','reddragon','harrows','unicorn','bulls','target','winmau','targetpro'].every(i=>BY[i]&&BY[i].real&&BY[i].logo===null),'real brands: no logo file');ok(['goldenfry','shank','possum','hokey','loosescrew','fatwallet'].every(i=>BY[i]&&!BY[i].real&&BY[i].logo),'fictional keep logos');ok(Object.values(R.LEGACY).every(i=>BY[i]),'legacy map');ok(R.LEGACY.shot==='shot','shot stays shot');
console.log(bad?'FAILED '+bad:'ok s4-spons');process.exit(bad?1:0);
