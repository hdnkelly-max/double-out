"""Engine's step of the town build (S4 slice 1): Director's art + Experience's town page -> a module the game mounts.

make(h, assets) takes the combined page (Director's town-art.html after Experience's two patches) and returns
(js, files): the text of tc/town.js and the image files to write under s3/town/.

What changes (every anchor is checked: a count that isn't what we expect stops the build, so a new Director or
Experience file can't half-apply):
  - The page becomes mount(ROOT, API): it draws into a shadow root with its own canvas and renderer, and close()
    frees the GPU (geometries, materials, textures, the renderer, the GL context) and stops the frame loop.
  - Art comes from s3/town/ with the build's content hash (new art = a new URL on every phone).
  - The card images (Experience's town_assets.json, inlined as data URIs) are written out as files.
  - Prototype-only state goes (the ?week= and ?back= story states, made-up bets, tips, rival, sponsor, home prices,
    prototype buttons, the time-of-day toggle). Slice 1 keeps: the street, the HUD, the dock, the markers, the coach
    mark, the door cards, and tonight's real match: Enter (the Circuit's own booking), the walk-in with the real
    opponent, Step up (the Circuit's own walk-on). The rest of the doors get their card and a line; their actions
    are slice 2 (and the home ladder slice 3).
"""
import os, re, json, base64

ENGINE_A = r"""
/* ---------- town experience (Experience S4 design) on the real Circuit (Engine, slice 1) ---------- */
const T0=performance.now();
let ST=API.week;                         // TOPS_TOWN.week(): level, points, week, bank, tonight, venues
const HV=ST.tonight.v,HOT=ST.tonight.state!=='circuit';
const G={inside:null,near:null,dismissed:null,opp:null,stake:5};
const card=$('card'),sheet=$('sheet'),fade=$('fade'),dock=$('dock');
const im=k=>IMG[k]||'';
const money=API.money;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const VN={pub:'Kauri Arms',rsa:'Tūī Downs RSA',tab:'TAB',chip:'Golden Fry',flat:'Your place',arena:'The Arena',dairy:'The dairy'};
const VART={pub:'pub',rsa:'v_club',tab:'v_tab',chip:'v_chip',flat:'v_flat',arena:'v_arena'};
function setHud(){const ring=$('hudRing');if(ring)ring.setAttribute('stroke-dashoffset',(100.5*(1-(ST.need?Math.min(1,ST.pts/ST.need):1))).toFixed(1));
  const t=$('title');t.querySelector('.lv b').innerHTML=`${ST.pts}<em>PTS</em>`;t.querySelector('small').textContent=`${ST.levelShort} · Wk ${ST.week}`;
  t.setAttribute('aria-label',ST.need?`${ST.pts} of ${ST.need} points to ${ST.nextName||'the next level'}. ${ST.levelName}, week ${ST.week}`:`${ST.pts} points. ${ST.levelName}, week ${ST.week}`);
  $('chip').querySelector('b').textContent=money(ST.bank);$('chip').setAttribute('aria-label','Bank '+money(ST.bank));
  $('gtB').textContent=ST.tonight.t;$('gtS').textContent=ST.tonight.s;$('goTonight').setAttribute('aria-label',`${ST.tonight.t}. ${ST.tonight.s}`)}
setHud();
function show(html,state){card.className='card v';card.innerHTML='<button class="x" data-a="close" aria-label="Close">×</button>'+html;sheet.classList.add('on');sheet.dataset.state=state;card.scrollTop=0;dock.classList.add('off')}
function hideSheet(){sheet.classList.remove('on');sheet.dataset.state='';dock.classList.remove('off')}
const art=(k,ch,g)=>`<div class="vart" style="background-image:url(${im(VART[k])})">${ch?`<span class="ch${g?' g':''}">${ch}</span>`:''}<span class="nm">${VN[k]}</span></div>`;
const act=(a,ic,b,s,cls)=>`<button class="act ${cls||''}" data-a="${a}"><span class="ai">${ICON[ic]}</span><span><b>${b}</b><br><small>${s}</small></span></button>`;
const isTonight=id=>HOT&&HV===id;
const LADDER=['Pub','Club','Opens','Arena'];
/* one card per building. Tonight's venue: the night and one red action. Locked: the Circuit's own reason. The rest: a line (their actions come in slice 2) */
function doorCard(id,res){if(id==='flat'&&API.T.homeView&&API.T.homeView()){home(res);return}G.near=id;const t=ST.tonight,vn=ST.venues[id]||{open:true};let h='';
  const resH=res?`<div class="res">${esc(res)}</div>`:'';
  if(isTonight(id)){const live=t.state==='live';
    h=`${art(id,live?'You’re in':'On tonight')}<div class="vb">${resH}${res?'':`<p class="vl">${live?`${esc(t.t)}. ${esc(t.round||'Next round')} is up.`:`${esc(t.t)} is on. Entry ${money(t.cost)}.`}</p>`}<div class="acts">
      ${act('enter','dart',live?esc(t.round||'Next round'):`Enter · ${money(t.cost)}`,live?'Walk on · you’re entered':`${esc(t.t)} · bank ${money(ST.bank)} · play now`,'main')}${act('circuit','list','The Circuit','Every event this week')}</div></div>`}
  else if(!vn.open){h=`${art(id,'Locked',true)}<div class="vb">${resH}<p class="vl">${esc(vn.why)}</p>
    ${id==='rsa'?`<div class="acts">${act('honours','board','Honours board','Every club champion')}</div>`:''}${id==='arena'?`<div class="steps">${LADDER.map((s,i)=>`${i?`<i class="${Math.min(ST.level,3)>=i?'on':''}"></i>`:''}<span class="${i===Math.min(ST.level,3)?'you':''}">${s}</span>`).join('')}</div>`:''}<button class="gh" data-a="close">OK</button></div>`}
  else if(id==='tab'&&TABNEW()){h=tabDoor(resH)}
  else if(id==='tab'){const q=API.T.betQuote(),F=API.T.form(),o=q&&q.open;
    h=`${art('tab','Game money only',true)}<div class="vb">${resH}<p class="vl">Back yourself, read the form. Game money only, never needed to move up.</p>
    ${o?`<div class="lbl"><span>Your bet</span><span>settles after the match</span></div><div class="mine"><div><span>$${o.stake} on you to beat ${esc(o.opp)}</span><b>pays $${o.pays}</b></div></div>`:''}
    <div class="acts">${act('bets','ticket','Back yourself',o?'You’re on':q?(q.max>=1?`v ${esc(q.opp.n)} · up to $${q.max}`:'Bank too low'):'Enter tonight first')}${act('form','people','Form guide',F.n?`Your last ${Math.min(5,F.n)} · ${F.avg==null?'3 to go':F.avg+' avg'}`:'After your first match')}</div></div>`}
  else if(id==='chip'){const T2=API.T.tips(),sp=API.T.sponsorState();
    h=`${art('chip','Locals',true)}<div class="vb">${resH}${T2.tips.length?T2.tips.map(x=>`<div class="tip">${ICON['bulb']}<span>${esc(x.t)}<small>${esc(x.s)}</small></span></div>`).join(''):`<div class="tip">${ICON['bulb']}<span>Tips come from your own darts.<small>${T2.need} more darts at a double in Circuit matches</small></span></div>`}
    <div class="acts">${act('feed','food','Grab a feed','On the house · just for fun')}${sp&&sp.offer?act('sponsor','star','Sponsor offer',`${esc(sp.offer.brand)} want a word`,'new'):act('sponsorinfo','star',sp&&sp.cur?esc(sp.cur.brand):'Sponsor',sp&&sp.cur?'Your sponsor':sp&&sp.next?`${esc(sp.next.brand)} · at ${esc(sp.next.lvl)} level`:'No deals yet')}</div></div>`}
  else if(id==='dairy'){h=`<div class="vb" style="padding-top:18px">${resH}<p class="vl">The dairy. Pies, Lotto, cold Coke.</p><div class="acts">${act('pie','food','Pie and a Coke','On the house · just for fun')}</div><button class="gh" data-a="close">OK</button></div>`}
  else{const L={pub:ST.level>0?`Your nights are at ${VN[HV]} now. The locals still play here.`:'Locals at the board most nights.',
      rsa:ST.level>1?`Your nights are at ${VN[HV]} now. The club still remembers you.`:'Club night. Members at the board.',
      arena:'The big nights.',flat:'Home. The shack, for now.'}[id]||'';
    h=`${VART[id]?art(id,id==='flat'?'Home':'Open',true):''}<div class="vb"${VART[id]?'':' style="padding-top:18px"'}>${resH}<p class="vl">${L}</p>${id==='rsa'?`<div class="acts">${act('honours','board','Honours board','Every club champion')}</div>`:''}<button class="gh" data-a="close">OK</button></div>`}
  show(h,'door:'+id)}
/* ---------- the TAB, Career's rules (tc/tab.js, Hayden 19:58): five markets on your next round, stakes from the level's minimum up to half
   the bank above your entry-and-travel floor, one slip a match (an event bet can sit beside it), the slip shows the return, the profit and
   how much closer a win gets you to the next home. Prices and settling are Career's; this only draws the card and asks. ---------- */
const TABNEW=()=>API.T&&API.T.by==='career';
/* the market names on the card (Career's ids; ChatGPT: say 'your next match', not 'tonight', which could read as the whole night) */
const MKN={match:'Win your next match',event:'Win the event',whitewash:'Win without losing a leg','180':'Hit a 180',co100:'Checkout over 100'};const mkn=m=>m.id==='whitewash'&&/set/.test(m.label)?'Win without losing a set':MKN[m.id]||m.label;const ln=t=>String(t||'').replace(/Win tonight/,MKN.match).replace(/Win without dropping a/,'Win without losing a').replace(/Check out over 100/,MKN.co100);
function tabSlips(){try{const t=API.tab&&API.tab();return t&&t.open?t.open():[]}catch(e){return[]}}
function tabDoor(resH){const q=API.T.betQuote(),F=API.T.form(),sl=tabSlips(),on=q&&q.markets&&q.markets.length;
  return `${art('tab','Game money only',true)}<div class="vb">${resH}<p class="vl">Back yourself on tonight’s match or the whole event. Game money only, never needed to move up.</p>
  ${sl.length?`<div class="lbl"><span>Your slips</span><span>settle on the Circuit’s result</span></div>${sl.map(b=>`<div class="mine"><div><span>${esc(ln(b.line)||'Your bet')}<small>Pending · $${b.stake} stake</small></span><b><small>potential return</small>${money(b.pays)}</b></div></div>`).join('')}`:''}
  <div class="acts">${act('bets','ticket','Back yourself',!q?'Enter tonight first':on?`${q.markets.length} prices · $${q.stake.min} to $${q.stake.max.toLocaleString()}`:'No prices on this night')}${act('form','people','Form guide',F.n?`Your last ${Math.min(5,F.n)} · ${F.avg==null?'3 to go':F.avg+' avg'}`:'After your first match')}</div></div>`}
function betsNew(){const q=API.T.betQuote();if(!q){toast('Enter tonight first, then back yourself');return}if(!q.markets||!q.markets.length){toast('No prices on this night');return}
  if(!q.stake.can){toast(q.stake.max<=0?'Keep your entry and travel: nothing spare to bet':`The smallest bet here is $${q.stake.min}`);return}
  const ORD=['match','event','whitewash','180','co100'];const rk=m=>{const i=ORD.indexOf(m.id);return i<0?99:i};q.markets.sort((a,b)=>rk(a)-rk(b));
  const ms=q.markets.filter(m=>!m.taken);if(!ms.length){toast('You’re on tonight already');doorCard('tab');return}
  if(!ms.find(m=>m.id===G.pick))G.pick=ms[0].id;const chips=q.stake.chips;if(!(G.stake>=q.stake.min&&G.stake<=q.stake.max))G.stake=chips[0];
  let sl=API.T.bet([G.pick],G.stake);if(!sl.ok&&sl.maxStake>=q.stake.min&&G.stake>sl.maxStake){G.stake=sl.maxStake;sl=API.T.bet([G.pick],G.stake)}
  const opp=ST.tonight.opp||{},me=API.me();
  show(`${art('tab','Game money only',true)}<div class="vb"><div class="lbl"><span>${esc(ST.tonight.t)}${ST.tonight.round?' · '+esc(ST.tonight.round):''}</span><span>${q.field?'no form yet: priced on the field':`your form ${Math.round(q.me)} v his ${Math.round(q.opp)}`}</span></div>
  <div class="mkts">${q.markets.map(m=>`<button class="mk${m.id===G.pick?' sel':''}${m.taken?' off':''}" data-a="pick" data-m="${m.id}"${m.taken?' disabled':''}>${m.id==='match'||m.id==='event'||m.id==='whitewash'?`<img alt="" src="${me||im('h_me')}">`:`<span class="mkic">${ICON[m.id==='180'?'dart':'star']}</span>`}<span><b>${esc(mkn(m))}</b><small>${m.taken?'Already on':m.id==='event'?'every round left':m.id==='match'?'v '+esc(opp.name||'tonight’s man'):'tonight’s match'}</small></span><span class="od">×${(+m.mult).toFixed(2)}</span></button>`).join('')}</div>
  <div class="lbl"><span>Stake · max $${(sl.maxStake||q.stake.max).toLocaleString()}</span><span>${money(q.stake.reserve)} kept for travel</span></div><div class="stakes">${chips.map(x=>`<button class="${G.stake===x?'on':''}" data-a="stake" data-s="${x}">$${x.toLocaleString()}</button>`).join('')}</div>
  ${sl.ok?`<div class="slip"><div><span>Return</span><b>${money(sl.pays)}</b></div><div><span>Profit</span><b>${money(sl.profit)}</b></div>${sl.home&&sl.home.closer>0?`<p>A win gets you ${money(sl.home.closer)} closer to the ${esc(sl.home.name)}.</p>`:''}</div>
    <div class="foot"><button class="btn2" data-a="bet">Place $${G.stake.toLocaleString()}<small>${esc(ln(sl.line))} · ${sl.home&&sl.home.closer>0?`a win: ${money(sl.home.closer)} closer to the ${esc(sl.home.name)}`:`lose: the $${G.stake.toLocaleString()} is gone`}</small></button></div>`:`<div class="slip"><p>${esc(sl.why||'Not on')}</p></div>`}
  <div class="note">${ICON['info']}Prices from your recent Circuit form against his; the TAB keeps its cut. One slip a match, plus one on the event. ${q.stake.limited?'You’re limited to the minimum until you move up a level. ':''}Game money only. The Circuit’s result settles it.</div><button class="gh" data-a="back">Back</button></div>`,'bets')}
/* the TAB's back-yourself sheet: the price, a stake, place it */
function bets(){if(TABNEW()){betsNew();return}const q=API.T.betQuote();if(!q){toast('Enter tonight first, then back yourself');return}if(q.open){doorCard('tab');return}if(q.max<1){toast('Bank too low to bet');return}
  const ss=[2,5,10,20].filter(x=>x<=q.max);if(!ss.includes(q.max))ss.push(q.max);if(!ss.includes(G.stake))G.stake=ss.includes(5)?5:ss[0];const me=API.me();
  show(`${art('tab','Game money only',true)}<div class="vb"><div class="lbl"><span>Back yourself</span><span>${q.me==null?'price: an even chance':`your form ${q.me} v his ${q.oa}`}</span></div>
  <button class="mk sel" data-a="bets"><img alt="" src="${me||im('h_me')}"><span><b>You to beat ${esc(q.opp.n)}</b><small>${esc(ST.tonight.t)}${q.opp.round?' · '+esc(q.opp.round):''}</small></span><span class="od">×${q.mult}</span></button>
  <div class="lbl"><span>Stake</span><span>Bank ${money(ST.bank)}</span></div><div class="stakes">${ss.map(x=>`<button class="${G.stake===x?'on':''}" data-a="stake" data-s="${x}">$${x}</button>`).join('')}</div>
  <div class="foot"><button class="btn2" data-a="bet">Place $${G.stake}<small>Win: you get $${Math.round(G.stake*q.mult)} back in total · lose: the $${G.stake} is gone</small></button></div>
  <div class="note">${ICON['info']}An estimate from form, not a promise: your last five Circuit averages against his, less the TAB’s cut. Up to $20, or a tenth of your bank. Game money only. The match settles it, as the Circuit records it.</div><button class="gh" data-a="back">Back</button></div>`,'bets')}
/* the form guide: only numbers the game recorded */
function formGuide(){const F=API.T.form(),t=ST.tonight,o=t.state==='live'&&t.opp,h=o&&F.h2h[o.name],pc=F.dbl.att?Math.round(F.dbl.hit/F.dbl.att*100):null;
  const row=(img,b,sm,od)=>`<div class="mk"><img alt="" src="${img}"><span><b>${b}</b><small>${sm}</small></span><span class="od">${od}</span></div>`;
  show(`${art('tab','Form guide',true)}<div class="vb"><div class="lbl"><span>Form guide</span><span>Circuit matches</span></div>
  ${o?row(API.T.betQuote()&&API.T.betQuote().opp&&API.T.betQuote().opp.img||im('pub'),esc(o.name),`Tonight · Circuit average · ${h?`head-to-head ${h[0]}W–${h[1]}L`:'first meeting'}`,Math.round(o.avg)):`<p class="vl">Enter tonight to see who you’ve drawn.</p>`}
  ${row(API.me()||im('h_me'),'You',F.n?`Recent average · won ${F.won} of ${F.n} · darts at a double ${pc==null?'–':pc+' %'}`:'Your form shows after three Circuit matches',F.avg==null?'–':F.avg)}
  <div class="note">${ICON['info']}Your average is your last five Circuit matches (from three). His is the Circuit’s.</div><button class="gh" data-a="back">Back</button></div>`,'form')}
/* the RSA honours board: the club's past champions (the club's own history) and your Club titles from the Circuit */
function honours(){const H=API.T.honours(),me=esc(API.name);
  show(`${art('rsa','Club',true)}<div class="vb"><div class="honb"><h4>Tūī Downs RSA · Club champions</h4>
  <div><span>2023</span><span>T. Rewiri</span></div><div><span>2024</span><span>T. Rewiri</span></div><div><span>2025</span><span>P. Hona</span></div>
  ${H.club.map(t=>`<div class="me"><span>S${t.season||''}</span><span>${me} · ${esc(t.n||'Club night')}</span></div>`).join('')}
  <div class="me"><span>Next</span><span>${H.club.length?'Your name again?':'Your name goes here'}</span></div></div>
  <p class="vl" style="margin-top:10px">Win club night and your name goes up.</p>
  ${H.all.length?`<p class="vl" style="margin-top:10px">Your titles: ${H.all.length}. Latest: ${esc(H.all[H.all.length-1].n||'')}.</p>`:''}<button class="gh" data-a="back">Back</button></div>`,'honours')}
const FEED=['Scoops and a lemonade. Tama shouts the sauce.','Hot chips, extra salt. Board’s free when you are.','Fish bites and a Fanta. On the house tonight.'],PIES=['Mince and cheese. Still hot.','Steak and cheese, and a cold Coke.','Butter chicken pie. Don’t tell the pub.'];let feedN=0;
const SLEDGE=['Hope you brought a cushion for the landing.','I’ll be nice. For one leg.','Twenty bucks says you bottle it.','Mind the step, bro.','Every ton I hit, you’re buying.','Don’t blink.'];
function walkIn(o){hideSheet();dock.classList.add('off');G.inside='walk';G.opp=o;const t=ST.tonight;
  const wi=$('walkin');wi.style.backgroundImage=`url(${im(HV==='pub'?'pubwalk':VART[HV])})`;
  let hs=0;for(const c of o.f)hs=(hs*31+c.charCodeAt(0))>>>0;const me=API.me();
  $('walkBox').innerHTML=`<div class="sledge">${SLEDGE[hs%SLEDGE.length]}<small>${esc(o.f)}</small></div><div class="chalk"><div class="k"><span>${VN[HV]} · ${esc(t.t)}</span><span>${esc(o.round||('Wk '+ST.week))}</span></div>
    <div class="vs"><div>${me?`<img alt="" src="${me}">`:`<img alt="" src="${im('h_me')}">`}<b>${esc(API.name)}</b><small>${esc(ST.levelShort)}</small></div><span class="v">v</span><div>${o.img?`<img alt="" src="${o.img}">`:'<span class="ph"></span>'}<b>${esc(o.n)}</b><small>${o.a} avg</small></div></div></div>
    <button class="btn2" data-a="oche">Step up to the oche<small>${esc(o.fmt)}</small></button><button class="gh" data-a="walkback" style="border-color:#55575f">${API.home?'Back home':'Back to the street'}</button>`;
  wi.classList.add('on')}
function enter(){const r=API.book();if(!r||!r.ok){toast((r&&r.why)||'Could not enter');return}
  ST=API.week2()||ST;setHud();try{refreshBcn()}catch(e){}if(!r.opp){toast('Entered. The Circuit has your draw.');API.menus();return}walkIn(r.opp)}
function goDoor(id){const p=PLACES[id];if(Math.hypot(player.position.x-p.trig.x,player.position.z-p.trig.z)>2){player.position.set(p.trig.x,0,p.trig.z);camPos.set(p.trig.x+camOff.x,camOff.y,p.trig.z+camOff.z);path=[]}navEnd=null;G.near=id;G.dismissed=id}
ROOT.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close'){if(G.inside&&G.inside!=='walk'){leave()}else{G.dismissed=G.near;hideSheet()}}
  else if(a==='tonight'){if(!HOT){API.menus();return}goDoor(HV);doorCard(HV)}
  else if(a==='enter')enter();
  else if(a==='circuit')API.menus();
  else if(a==='skip'){if(path.length){const e=path[path.length-1];player.position.set(e.x,0,e.z);camPos.set(e.x+camOff.x,camOff.y,e.z+camOff.z);path=[];navEnd=null}}
  else if(a==='oche'){b.disabled=true;API.play()}
  else if(a==='hpan'){const e=$('hHero');homePan(e&&e.dataset.at==='t'?'b':'t')}
  else if(a==='hpractice')API.practice();
  else if(a==='movein')moveIn(b.dataset.h);
  else if(a==='hgo')API.reopen('flat');
  else if(a==='fit'){const c=b.dataset.c,r=API.T.fit(c);if(!r.ok){toast(r.why);return}toast(`${r.item} · ${money(r.price)}`);ST=API.week2()||ST;setHud();if(c==='car')API.reopen('flat');else home()}
  else if(a==='bets')bets();
  else if(a==='stake'){G.stake=+b.dataset.s;bets()}
  else if(a==='pick'){G.pick=b.dataset.m;bets()}
  else if(a==='bet'&&TABNEW()){const r=API.T.placeBet([G.pick],G.stake);if(!r.ok){toast(r.why);return}toast(`$${r.bet.stake} placed. Pays ${money(r.bet.pays)} if it lands.`);ST=API.week2()||ST;setHud();refreshBcn();doorCard('tab')}
  else if(a==='bet'){const r=API.T.placeBet(G.stake);if(!r.ok){toast(r.why);return}toast(`$${r.bet.stake} on yourself. Pays $${r.bet.pays} if you beat ${r.bet.opp}.`);ST=API.week2()||ST;setHud();refreshBcn();doorCard('tab')}
  else if(a==='form')formGuide();
  else if(a==='honours')honours();
  else if(a==='back')doorCard(G.near);
  else if(a==='feed')toast(FEED[feedN++%FEED.length]);
  else if(a==='pie')toast(PIES[feedN++%PIES.length]);
  else if(a==='sponsor')API.sponsor();
  else if(a==='sponsorinfo'){const sp=API.T.sponsorState();toast(sp&&sp.cur?`Anika: “${sp.cur.brand} are happy. Keep winning.”`:sp&&sp.next?`Anika: “${sp.next.brand} back ${sp.next.lvl} players. Get there and we’ll talk.”`:'Anika: “Nothing on the table yet.”')}
  else if(a==='walkback'&&API.home){API.home();}
  else if(a==='walkback'){$('walkin').classList.remove('on');G.inside=null;G.dismissed=G.near;hideSheet();ST=API.week2()||ST;setHud()}});
function leave(){G.inside=null;fade.classList.remove('on');G.dismissed=G.near;hideSheet()}
let toastT=0;function toast(t){const el=$('toast');el.firstChild.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2400)}
let hintOn=API.first&&HOT&&!API.back;function hideHint(){}
if(!hintOn)$('hint').style.opacity=0;else{$('hint').innerHTML=`<b>Start here</b>${esc(ST.tonight.t)}<span class="tm">Now</span><small>${VN[HV]} · tap to walk</small><i></i>`;$('hint').setAttribute('aria-label',`Start here: walk to ${VN[HV]}`)}
$('title').addEventListener('click',()=>toast(ST.need?`${ST.pts} of ${ST.need} pts to ${ST.nextName||'the next level'}`:`${ST.pts} pts · ${ST.levelName}`));
$('hint').addEventListener('click',e=>{e.stopPropagation();const p=PLACES[HV];setGoal([...(p.via||[]),p.trig],HV)});
"""

HOME_UI = r"""/* ---------- the home ladder (slice 3): your place, the next place, what's inside. Career's tc/home.js (via API.T) does every rule and
   price; Director's home art: the interior of the home you live in (board + TV, pan to the trophies), the exterior of the next one, the
   upgrade props. Looks only: nothing here touches a throw. Moving in, or a new car in the drive, rebuilds the street (the facade is baked). */
const HSHORT={shack:'Shack',flat:'Flat',villa:'Villa',bungalow:'Bung.',lifestyle:'Block',beach:'Beach',mansion:'Mansion'};
const CATN={board:'Board',lighting:'Lighting',cabinet:'Trophies',car:'In the drive'};
const kmoney=n=>n>=1000?'$'+(n%1000?(n/1000).toFixed(1):n/1000)+'k':'$'+n;
function propImg(id,sz){const p=HART.props[id];if(!p)return '';const[x,y,w,h]=p.px,A=HART.atlas;return `<span class="pp" style="width:${sz}px;height:${sz}px"><i style="background-image:url(${AU('art/home/home_props.webp')});width:${Math.round(sz*Math.min(1,p.aspect))}px;height:${Math.round(sz/Math.max(1,p.aspect))}px;background-size:${A[0]/w*100}% ${A[1]/h*100}%;background-position:${x/(A[0]-w)*100}% ${y/(A[1]-h)*100}%"></i></span>`}
function homeHero(v){const t=HART.tiers[v.tier],H=340,iw=Math.round(H*t.int.size[0]/t.int.size[1]),cups=Math.min(v.trophies,v.card.display);
  // the player's real titles on the painted shelves, as many as the cabinet holds, bottom shelf first
  const R=t.int.trophy_rects.slice().sort((a,b)=>b[1]-a[1]),per=Math.max(1,Math.ceil(cups/Math.max(1,R.length)));let k=0,cu='';
  for(const r of R){for(let j=0;j<per&&k<cups;j++,k++){cu+=`<span class="cup" style="left:${(r[0]+r[2]*(j+.5)/per)*100}%;top:${(r[1]+r[3])*100}%">${ICON['trophy']}</span>`}}
  return `<div class="hint2" id="hHero" data-iw="${iw}" data-fb="${t.int.focus.board_tv}" data-ft="${t.int.focus.trophies}"><div class="hin" style="width:${iw}px;background-image:url(${AU('art/home/home_int_'+v.home.id+'.webp')})">${cu}</div>
    <span class="ch g">Home</span><span class="nm">${esc(v.home.n)}</span>
    <button class="pan" data-a="hpan" aria-label="Look at the trophies">${ICON['trophy']}<span>${v.trophies?v.trophies+(v.trophies>cups?' · room for '+cups:''):'Trophies'}</span></button></div>`}
function homePan(to){const e=$('hHero');if(!e)return;const iw=+e.dataset.iw,vw=e.clientWidth||360,f=+(to==='t'?e.dataset.ft:e.dataset.fb);const x=Math.max(0,Math.min(iw-vw,f*iw-vw/2));e.firstElementChild.style.transform=`translateX(${-x}px)`;e.dataset.at=to}
function home(res){const v=API.T.homeView();if(!v){doorCard('dairy');return}G.near='flat';const nx=v.homes.find(h=>h.state==='next');
  const lad=v.homes.map((h,i)=>`<div class="hl ${h.state}"><b>${i+1}</b><span>${HSHORT[h.id]||esc(h.n)}</span><small>${h.state==='home'?'Home':h.state==='owned'?'✓':h.price?kmoney(h.price):'Free'}</small></div>`).join('');
  const sv=nx&&nx.price?Math.max(0,Math.min(1,v.spendable/nx.price)):0;
  const nxH=nx?`<div class="lbl"><span>Saving for</span><span>${esc(nx.n)} · ${money(nx.price)}</span></div>
    <div class="hnx"><div class="hext" style="background-image:url(${AU('art/home/home_ext_'+nx.id+'.webp')})"></div><div><p class="vl">${esc(nx.s)}.</p>
    <div class="sav"><i style="width:${Math.round(sv*100)}%"></i></div>${nx.canBuy?`<small class="svl">${money(v.bank)} in the bank · ${money(v.bank-nx.price)} after · ${money(v.reserve)} kept for your next two events</small>`:/more/.test(nx.why||'')?`<b class="svb">${money(Math.max(0,nx.price-v.spendable))} more to move in</b><small class="svl">${money(v.reserve)} kept for your next two events</small>`:`<b class="svb">${esc(nx.why||'')}</b>`}</div></div>
    ${nx.canBuy?`<div class="foot"><button class="btn2" data-a="movein" data-h="${nx.id}">Move in · ${money(nx.price)}<small>${money(v.bank)} → ${money(v.bank-nx.price)} · looks only, every dart throws the same</small></button></div>`:''}`
    :`<p class="vl">The top of the ladder. Nowhere bigger to go.</p>`;
  const ups=v.items.map(it=>{const n=it.next;return `<div class="up"><span class="upi">${propImg(it.prop,44)}</span><span class="upt"><small>${CATN[it.cat]||it.cat}</small><b>${esc(it.now)}</b>${n?`<span class="upn">Next: ${esc(n.n)}</span>`:'<span class="upn">The best there is</span>'}</span>
    ${n?(n.canBuy?`<button class="fit" data-a="fit" data-c="${it.cat}">${money(n.price)}</button>`:`<span class="nb">${v.homes.findIndex(h=>h.n===n.needsHome)>v.tier?'Needs the '+esc(HSHORT[(v.homes.find(h=>h.n===n.needsHome)||{}).id]||n.needsHome):!n.price?'With the house':money(n.price)}</span>`):''}</div>`}).join('');
  show(`${homeHero(v)}<div class="vb">${res?`<div class="res">${esc(res)}</div>`:''}
    <div class="acts">${act('hpractice','board','Practice','The board · your drills')}${act('form','people','Form guide','The TV · your numbers')}</div>
    <div class="hlad">${lad}</div>${nxH}
    <div class="hsec"><h4>Inside your home</h4><small>Cosmetic upgrades move with you</small></div><div class="ups">${ups}</div>
    <div class="note">${ICON['info']}Money from the Circuit. Your tour money (${money(v.reserve)}, two trips) always stays in the bank.</div><button class="gh" data-a="close">Back to the street</button></div>`,'door:flat');
  requestAnimationFrame(()=>homePan('b'))}
/* the move-in moment: the whole house in a gold frame, your face and the key; then the street is rebuilt with your new place on it */
function moveIn(id){const r=API.T.moveIn(id);if(!r.ok){toast(r.why);return}ST=API.week2()||ST;setHud();const t=HART.tiers.find(x=>x.id===id),me=API.me();
  show(`<div class="movein"><div class="mif" style="background-image:url(${AU('art/home/home_ext_'+id+'.webp')})"></div>
    <div class="mik">${me?`<img alt="" src="${me}">`:''}<span class="key">${ICON['home']}</span></div><p class="mit">Welcome home</p><h3>${esc(r.home)}</h3>
    <p class="vl">${money(r.price)} paid. ${money(r.bank)} left in the bank.</p><div class="foot"><button class="btn2" data-a="hgo">Go inside<small>See your new home</small></button></div></div>`,'movein')}
"""

# Director doc 91 s2 massing presets: low (shack, flat) / pitched (villa, bungalow) / wide and low (lifestyle) / tall and articulated
# (beach, mansion). Height and depth scale per tier (MZ); a pitched roof or an upper storey joins the same merged lit mesh (no draw call).
MASS = r"""if(o.id==='flat'&&ART){const hid=HOMES[HTIER-1].id;
  if(hid==='villa'||hid==='bungalow'){const r=d/1.732;let g=new T.CylinderGeometry(r,r,w+.12,3,1);g.rotateX(-PI/2);g.rotateY(PI/2);g.scale(1,.42,1);g=g.toNonIndexed();g.computeVertexNormals();put(LIT,g,o.roof||0x7a6a5a,L(0,h+.5*r*.42,0))}
  else if(hid==='beach'||hid==='mansion'){put(LIT,rbox(w*.56,h*.46,d*.72,.2),o.wall,L(-w*.16,h+h*.23,-d*.08));put(LIT,rbox(w*.6,.12,d*.78,.05),o.roof||0x555555,L(-w*.16,h+h*.46+.06,-d*.08))}
  else if(hid==='lifestyle'){const r=d*.36/1.732;let g=new T.CylinderGeometry(r,r,w*.42,3,1);g.rotateX(-PI/2);g.rotateY(PI/2);g.scale(1,.55,1);g=g.toNonIndexed();g.computeVertexNormals();put(LIT,rbox(w*.42,h*.9,d*.36,.15),o.roof||0x8a3a2a,L(w*.24,h*.45,-d*.62));put(LIT,g,0x5a5048,L(w*.24,h*.9+.5*r*.55,-d*.62))}}"""

HOME_CSS = r"""
.hint2{position:relative;height:340px;flex:none;overflow:hidden;background:#101114}
.hint2 .hin{position:absolute;left:0;top:0;bottom:0;background-size:100% 100%;transition:transform .5s ease}
.hint2::after{content:"";position:absolute;inset:auto 0 0 0;height:90px;background:linear-gradient(rgba(16,17,20,0),rgba(16,17,20,.92));pointer-events:none}
.hint2 .cup{position:absolute;width:18px;height:18px;margin:-18px 0 0 -9px;color:#e9c46a;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}.hint2 .cup svg{width:100%;height:100%}
.hint2 .ch{position:absolute;left:12px;top:12px;z-index:2;font:800 11px/1 var(--hb);letter-spacing:.9px;text-transform:uppercase;padding:6px 8px;border-radius:6px;background:rgba(10,10,12,.7);color:#fff}
.hint2 .nm{position:absolute;left:16px;right:128px;bottom:12px;z-index:2;font:italic 800 28px/.95 var(--hd);text-transform:uppercase;color:#fff}
.hint2 .pan{position:absolute;right:10px;bottom:12px;z-index:2;display:flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border-radius:20px;border:1px solid rgba(255,255,255,.25);background:rgba(10,10,12,.72);color:#f4f1ea;font:700 12px/1 var(--hb);cursor:pointer}.hint2 .pan svg{width:16px;height:16px;color:#e9c46a}
.hlad{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.hl{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 2px 6px;border-radius:10px;background:#1e2026;border:1.5px solid transparent;min-width:0}
.hl b{font:800 15px/1 var(--hd);color:#92929c}.hl span{font:700 9.5px/1.1 var(--hb);letter-spacing:-.2px;color:#cfcdc8;text-align:center;white-space:nowrap}.hl small{font:700 10.5px/1 var(--hb);color:#92929c;white-space:nowrap}
.hl.home{border-color:#f4f1ea;background:#2a2c33}.hl.home b,.hl.home small{color:#fff}.hl.owned b{color:#7fd69a}.hl.next{border-color:var(--gold)}.hl.next small{color:var(--gold)}.hl.locked span{color:#92929c}.hl.home span{color:#fff}.hl.owned span,.hl.owned small{color:#7fd69a}
.hnx{display:grid;grid-template-columns:120px 1fr;gap:12px;align-items:center}.hnx .vl{margin:0 0 8px;font-size:13px}
.hext{height:80px;border-radius:10px;background:#1e2026 center/contain no-repeat}
.sav{height:8px;border-radius:4px;background:#2a2c33;overflow:hidden}.sav i{display:block;height:100%;background:var(--gold);border-radius:4px}
.svl{display:block;margin-top:4px;font:600 12px/1.3 var(--hb);color:#a9a7a2}.svb{display:block;margin-top:8px;font:800 14px/1.2 var(--hb);color:#f4f1ea}
.hsec{margin-top:14px;display:flex;flex-direction:column;gap:3px}.hsec h4{margin:0;font:800 22px/1 var(--hd);text-transform:uppercase;letter-spacing:.3px}.hsec small{font:600 12px/1.2 var(--hb);color:#a9a7a2}
.ups{display:flex;flex-direction:column;gap:8px}
.up{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:14px;background:#1e2026}
.upi{width:52px;height:52px;border-radius:10px;background:#2a2c33;display:grid;place-items:center}
.pp{display:grid;place-items:center}.pp i{display:block;background-repeat:no-repeat}
.upt{display:flex;flex-direction:column;gap:2px;min-width:0}.upt small{font:800 10px/1 var(--hb);letter-spacing:.9px;text-transform:uppercase;color:#a9a7a2}.upt b{font:800 16px/1.05 var(--hd);text-transform:uppercase}.upn{font:600 12px/1.25 var(--hb);color:#a9a7a2}
.fit{min-height:40px;padding:0 12px;border-radius:12px;border:1.5px solid var(--gold);background:none;color:var(--gold);font:800 15px/1 var(--hd);cursor:pointer;white-space:nowrap}
.nb{font:700 11px/1.2 var(--hb);color:#a9a7a2;text-align:right;max-width:96px}
.movein{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:6px 4px 4px}
.mif{width:100%;height:190px;border-radius:14px;border:3px solid var(--gold);box-shadow:0 0 0 4px rgba(242,193,78,.18),0 10px 30px rgba(0,0,0,.5);background:#1b1c20 center/contain no-repeat}
.mik{position:relative;margin-top:-34px;display:flex;align-items:flex-end}.mik img{width:64px;height:64px;border-radius:50%;border:3px solid var(--gold);background:#2a2c33;object-fit:cover}
.mik .key{width:30px;height:30px;margin-left:-14px;border-radius:50%;background:var(--gold);color:#14151a;display:grid;place-items:center}.mik .key svg{width:18px;height:18px}
.mit{margin:4px 0 0;font:800 12px/1 var(--hb);letter-spacing:1.4px;text-transform:uppercase;color:var(--gold)}.movein h3{margin:0;font:italic 800 32px/1 var(--hd);text-transform:uppercase}.movein .foot{width:100%}
"""

TAB_CSS = r"""
.mkts{display:flex;flex-direction:column;gap:6px}.mk.off{opacity:.5}.mkic{width:40px;height:40px;border-radius:50%;background:#2a2c33;display:grid;place-items:center}.mkic svg{width:22px;height:22px}
.slip{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 12px;border-radius:14px;background:#1e2026}.slip>div{display:flex;flex-direction:column;gap:3px}.slip span{font:700 11px/1 var(--hb);letter-spacing:.8px;text-transform:uppercase;color:#a9a7a2}.slip b{font:800 24px/1 var(--hd)}.mkts .od,.slip b{font-variant-numeric:tabular-nums}.mine small{display:block;font:600 11px/1.2 var(--hb);color:#a9a7a2;margin-top:2px}.mine b small{display:block;text-align:right;font:700 9.5px/1 var(--hb);letter-spacing:.6px;text-transform:uppercase;margin:0 0 2px}
#card.v .vb:has(.foot){padding-bottom:24px}.slip p{grid-column:1/-1;margin:0;font:600 13px/1.35 var(--hb);color:#f2c14e}
"""

BCN = r"""function bcnHtml(id){if(isTonight(id))return `<button class="bcn hot" data-b="${id}" aria-label="${esc(ST.tonight.t)} tonight at ${VN[id]}"><span class="pill"><span class="ic">${ICON['dart']}</span><span><b>${esc(ST.tonight.t)}</b><small>${ST.tonight.state==='live'?'You’re in':'On tonight'}</small></span></span></button>`;
  if(id==='tab'&&(ST.venues.tab||{}).open===false){}
  else if(id==='tab'&&TABNEW()){const q=API.T.betQuote();if(q&&q.markets&&q.markets.some(m=>!m.taken)&&q.stake.can)return `<button class="bcn new" data-b="tab" aria-label="TAB: back yourself tonight"><span class="o">${ICON['ticket']}</span><span class="t">Bet</span></button>`}
  else   if(id==='tab'){const q=API.T.betQuote();if(q&&!q.open&&q.max>=1)return `<button class="bcn new" data-b="tab" aria-label="TAB: back yourself tonight"><span class="o">${ICON['ticket']}</span><span class="t">Bet</span></button>`}
  if(id==='flat'){let mv=null;try{const v=API.T.homeView&&API.T.homeView();mv=v&&v.homes.find(h=>h.state==='next'&&h.canBuy)}catch(e){}
    return mv?`<button class="bcn new" data-b="flat" aria-label="Your place: you can move to the ${esc(mv.n)}"><span class="o">${ICON['home']}</span><span class="t">Move in</span></button>`:`<button class="bcn home" data-b="flat" aria-label="Your place"><span class="o">${ICON['home']}</span><span class="t">Home</span></button>`}
  const lk=!(ST.venues[id]||{open:true}).open,ic={pub:'people',rsa:'board',tab:'ticket',chip:'food',arena:'star'}[id]||'lock';
  return `<button class="bcn ${lk?'lock':''}" data-b="${id}" aria-label="${VN[id]}${lk?' (locked)':''}"><span class="o">${ICON[lk?'lock':ic]}</span><span class="t">${SHORT[id]}</span></button>`}"""

MKCAR = r"""function mkCar(c){const g=new T.Group(),B=[];
  put(B,rbox(1.75,.72,4.0,.3),c,M(0,.78,0));put(B,rbox(1.62,.66,2.2,.3),c,M(0,1.36,-.15));put(B,rbox(1.66,.48,2.0,.18),0x2a3440,M(0,1.42,-.15));
  for(const a of[-1,1])for(const b of[-1.25,1.25])put(B,cyl(.38,.38,.3,12).rotateZ(Math.PI/2),0x1c1d21,M(a*.82,.38,b));
  for(const a of[-.55,.55]){put(B,new T.PlaneGeometry(.35,.16),0xfff2c8,M(a,.9,2.01));put(B,new T.PlaneGeometry(.3,.14).rotateY(Math.PI),0xd0202a,M(a,.9,-2.01))}
  /* one draw call: the lamps share the body's material and glow through emissive vertex colour (the street is lit warm anyway) */
  g.add(new T.Mesh(merge(B,false),new T.MeshPhongMaterial({vertexColors:true,shininess:30,specular:0x222222,transparent:true,emissive:0x111111})));
  g.scale.set(.64,.92,.82);scene.add(g);return g}"""

TAIL = r"""
// after a match: back at the door you left, with how it went
if(API.back&&PLACES[API.back.v]){const v=API.back.v,p=PLACES[v];player.position.set(p.trig.x,0,p.trig.z);player.rotation.y=PI;camPos.copy(player.position).add(camOff);cam.position.copy(camPos);G.near=v;G.dismissed=null;doorCard(v,[API.back.line,API.back.bet].filter(Boolean).join(' '))}
let RAF=requestAnimationFrame(frame);
function close(){ALIVE=false;cancelAnimationFrame(RAF);removeEventListener('resize',resize);clearTimeout(toastT);
  const seen=new Set(),tex=v=>{if(v&&v.isTexture&&!seen.has(v)){seen.add(v);v.dispose()}};
  scene.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose()}
    for(const m of(o.material?(Array.isArray(o.material)?o.material:[o.material]):[])){if(seen.has(m))continue;seen.add(m);for(const k in m)tex(m[k]);m.dispose()}});
  tex(GT);if(R.renderLists)R.renderLists.dispose();R.dispose();try{R.forceContextLoss()}catch(e){}R.domElement.width=R.domElement.height=1;
  if(window.TOWN&&window.TOWN.R===R){window.TOWN=null;window.TOWN_NAV=null}}
return{close,info:()=>({calls:R.info.render.calls,tris:R.info.render.triangles,geos:R.info.memory.geometries,texs:R.info.memory.textures})};
"""


def make(h, assets):
    def R(src, a, b, n=1, what=''):
        c = src.count(a)
        if c != n: raise SystemExit(f'patch_engine: {what or a[:70]!r}: anchor count {c} != {n}')
        return src.replace(a, b)

    # ---- split the page: the town's own <style> (the last), its body markup, its script ----
    se = h.rindex('</style>'); ss = h.rindex('<style>', 0, se)
    css = h[ss + 7:se]
    bs = h.index('<body>', se) + 6
    sc = h.index('<script', bs)
    body = h[bs:sc]
    k = h.index("<script>\n(function(){", sc); ke = h.index('</script>', k)
    js = h[k + 8:ke]

    # ---- CSS: the page's root and body become the shadow host ----
    css = R(css, 'html,body{', ':host{', what='html,body')
    n = css.count(':root{')
    if n != 3: raise SystemExit(f'patch_engine: expected 3 :root rules in the town css, found {n}')
    css = css.replace(':root{', ':host{')
    css = (':host{all:initial;position:fixed;inset:0;z-index:60;display:block;contain:strict}\n' + css +
           '\n#tod,#todlab{display:none!important}'
           '\n:host>canvas{opacity:0;transition:opacity .45s}:host(.ready)>canvas{opacity:1}'
           '\n@media (min-width:720px){#dock{left:50%;right:auto;width:560px;margin-left:-280px}}'
           '\n@media (min-width:900px){#sheet .card{max-width:540px;font-size:16px}#sheet .card .vl{font-size:16px}}'
           '\n.res{background:#1e2026;border-left:3px solid var(--gold);border-radius:10px;padding:9px 12px;margin:0 0 10px;font:700 14px/1.3 var(--hb);color:#f4f1ea}'
           '\n.vs .ph{display:block;width:64px;height:64px;margin:0 auto 6px;border-radius:50%;background:#2a2c33}' + HOME_CSS + TAB_CSS)

    # ---- body: the prototype's after-match and move-in screens go (the real match has its own; the home ladder is slice 3) ----
    body = re.sub(r'<div id="go">.*?</div></div>\n', '', body, count=1, flags=re.S)
    if 'id="go"' in body: raise SystemExit('patch_engine: #go still in the body')
    body = R(body, '<button class="sq hb" data-a="circuit" aria-label="Full Circuit menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Circuit</button>',
             '<button class="sq hb" data-a="circuit" aria-label="The Circuit: every event this week"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h3M13 14h3M8 17.5h3"/></svg>Circuit</button>', what='dock circuit icon')
    body = re.sub(r'<div id="movein">.*?</div></div>\n', '', body, count=1, flags=re.S)
    if 'id="movein"' in body: raise SystemExit('patch_engine: #movein still in the body')

    # the game page is in quirks mode (it starts with a script, no doctype) and a shadow root takes the page's mode: there,
    # ids and classes match without case, so the prototype's #walkin and #walkIn were the same element to the CSS. Rename, and
    # stop the build on any other pair that differs only in case.
    body = R(body, 'id="walkIn"', 'id="walkBox"')
    js = R(js, "$('walkIn')", "$('walkBox')", js.count("$('walkIn')"))
    from collections import defaultdict
    seen = defaultdict(set)
    for i in re.findall(r'id="([^"]+)"', body) + re.findall(r"\$\('([^']+)'\)", js) + re.findall(r"\$\('([^']+)'\)", ENGINE_A): seen[i.lower()].add(i)
    clash = {k: v for k, v in seen.items() if len(v) > 1}
    if clash: raise SystemExit(f'patch_engine: ids that differ only in case (quirks mode makes them one): {clash}')

    # ---- script ----
    # Director's home art data (doc 91): interiors (focus stops, painted trophy shelves), the props atlas; baked in, it's small
    ha = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'art', 'home', 'home_art.json')))
    HART = json.dumps({'tiers': [{'id': t['id'], 'int': {k: t['int'][k] for k in ('size', 'focus', 'trophy_rects')}} for t in ha['tiers']],
                       'props': {k: {'px': v['px'], 'aspect': v['aspect']} for k, v in ha['props'].items()}, 'atlas': ha['props_atlas']['size']}, separators=(',', ':'))
    js = R(js, "(function(){\n'use strict';\n",
           "function mount(ROOT,API){\n'use strict';\nROOT.innerHTML='<style>'+CSS+'</style>'+HTML;\n"
           "let ALIVE=true;const W={};const QS=(API.qs||'').replace(/(^|[?&])(week|back|home|car)=[^&]*/g,'');\n"
           "const AU=u=>API.asset('s3/town/'+u);\n"
           "const MZ={shack:[.85,1],flat:[.9,1],villa:[1,1],bungalow:[.95,1],lifestyle:[.82,1.3],beach:[1.15,1],mansion:[1.2,1.1]};\n"
           "const HART=" + HART + ";\n"
           "const AGL=API.week.level>=2?1:.55;   /* the Arena glows less until it's your level: the far goal, not tonight's door */\n", what='iife head')
    js = R(js, 'const T=THREE,V3=T.Vector3,PI=Math.PI;\n',
           'const T=THREE,V3=T.Vector3,PI=Math.PI;\n'
           '/* the street fades in once its art is in (the HUD shows straight away); the glue shows it anyway after a few seconds */\n'
           "const LM=new T.LoadingManager();LM.onLoad=()=>{if(ALIVE){ROOT.host.classList.add('ready');API.ready&&API.ready()}};LM.onError=u=>API.log&&API.log('town_art_err',{u:String(u).slice(-40)});\n"
           'const TL0=new T.TextureLoader(LM),TL={load:(u,a,b,c)=>TL0.load(AU(u),a,b,c)};\n')
    js = R(js, 'const TL=new T.TextureLoader();\n', '')
    js = R(js, "new T.TextureLoader().load('art/", "TL.load('art/")
    js = R(js, "gi.src='art/town_ground.webp'", "LM.itemStart('gi');gi.onerror=()=>LM.itemEnd('gi');gi.src=AU('art/town_ground.webp')")
    js = R(js, "si.src='art/town_sky.webp'", "LM.itemStart('si');si.onerror=()=>LM.itemEnd('si');si.src=AU('art/town_sky.webp')")
    js = R(js, 'const gi=new Image();gi.onload=()=>{', 'const gi=new Image();gi.onload=()=>{LM.itemEnd(\'gi\');if(!ALIVE)return;')
    js = R(js, 'const si=new Image();si.onload=()=>{', 'const si=new Image();si.onload=()=>{LM.itemEnd(\'si\');if(!ALIVE)return;')
    if re.search(r"[^(]'art/", js.replace("TL.load('art/", '').replace("AU('art/", '')): raise SystemExit("patch_engine: an art/ path not routed through AU")
    js = R(js, 'const $=id=>document.getElementById(id);', 'const $=id=>ROOT.getElementById(id);')
    js = R(js, 'let HTIER=+((location.search.match(/home=(\\d)/)||[])[1]||2);if(!(HTIER>=1&&HTIER<=7))HTIER=2;',
           'let HTIER=+API.week.home||1;if(!(HTIER>=1&&HTIER<=7))HTIER=1;', what='HTIER')
    js = R(js, 'document.body.prepend(R.domElement);', 'ROOT.prepend(R.domElement);')
    js = R(js, "getComputedStyle(document.documentElement)", "getComputedStyle(ROOT.host)")
    js = R(js, "document.querySelectorAll('.bcn')", "ROOT.querySelectorAll('.bcn')", 2)
    js = R(js, "document.getElementById(id)", "ROOT.getElementById(id)")       # declutter's HUD boxes
    js = R(js, "$('tod').addEventListener('click',()=>{tod=TODK[(TODK.indexOf(tod)+1)%4];applyTod(true)});", '')

    # the Experience block: state, cards, click handler, hint -> Engine's real-data version
    a0 = js.index('const T0=performance.now();')
    b1 = js.index('/* beacons:')
    js = js[:a0] + ENGINE_A + js[b1:]
    js = R(js, "/* the TAB's back-yourself sheet", HOME_UI + "/* the TAB's back-yourself sheet", what='home ui')          # buildHome (prototype boxes) goes too: Director's per-tier facade is the house
    js = re.sub(r'function bcnHtml\(id\)\{.*?\n  return `<button class="bcn \$\{lk\?\'lock\':\'\'\}"[^\n]*\n', BCN + '\n', js, count=1, flags=re.S)
    if 'ST.rival' in js or 'nextHome' in js: raise SystemExit('patch_engine: prototype bcnHtml still there')
    js = R(js, "{const p=PLACES[ST.tonight.v];ring.position.set(p.trig.x,.06,p.trig.z)}scene.add(ring);",
           "{const p=PLACES[HV];ring.position.set(p.trig.x,.06,p.trig.z)}ring.visible=HOT;scene.add(ring);")
    js = re.sub(r'const CHAT=\[[^\]]*\];',
                "const CHAT=[\"Mal's throwing angry tonight.\",\"Shazza's hit three tons already.\",\"Board's free, bro.\",\"Heard the RSA lot are watching.\",\"Tūī's loud this arvo.\",\"Mind the step at the Arms.\"];", js, count=1)
    js = R(js, "$('title').addEventListener('click',()=>{showFps=!showFps;fpsEl.hidden=!showFps});", '')
    # draw-call budget: the tap marker is drawn only while it shows
    js = R(js, "ART_M.arenaGlowM.opacity=(.12+.88*t.glow)*(tod==='golden'?.72:1);", "ART_M.arenaGlowM.opacity=(.12+.88*t.glow)*(tod==='golden'?.72:1)*AGL;")
    js = R(js, 'arenaGlow.material.opacity=.45+.12*Math.sin(tAll*1.3);', 'arenaGlow.material.opacity=(.45+.12*Math.sin(tAll*1.3))*AGL;')
    js = R(js, 'if(marker.material.opacity>0){', 'marker.visible=marker.material.opacity>0;if(marker.visible){')
    # coach mark: follows tonight's venue, and is only shown until you get there once
    js = R(js, 'if(hintOn&&PLACES.pub&&Math.hypot(player.position.x-PLACES.pub.trig.x,player.position.z-PLACES.pub.trig.z)<1.6)',
           'if(hintOn&&PLACES[HV]&&Math.hypot(player.position.x-PLACES[HV].trig.x,player.position.z-PLACES[HV].trig.z)<1.6)')
    js = R(js, 'if(hintOn&&PLACES.pub){const d=PLACES.pub.door;', 'if(hintOn&&PLACES[HV]){const d=PLACES[HV].door||PLACES[HV].trig;/* Q&D: the Arena bus stop has a trigger, no door (levels 2+) */')
    js = R(js, "hintOn=false;$('hint').style.opacity=0;", "hintOn=false;API.seen();$('hint').style.opacity=0;")
    # Experience's moving car (walking fix): 11 meshes -> 1 draw call (vertex colours), same shapes and fade
    m = re.search(r'function mkCar\(c\)\{.*?scene\.add\(g\);return g\}', js, re.S)
    if not m: raise SystemExit('patch_engine: no mkCar')
    js = js[:m.start()] + MKCAR + js[m.end():]
    # leaks onto window become locals (TOWN_NAV stays: the walk test drives it; close() clears it)
    js = re.sub(r'window\.(__\w+|TOWN_(?!NAV\b)\w+)', r'W.\1', js)
    js = R(js, 'location.search', 'QS', js.count('location.search'))
    js = R(js, "ART_M.homeM.color.setHex(t.fac)", "ART_M.homeM.color.setHex(t.fac).multiplyScalar(.9)", what='home dim')
    # the car in the drive comes from the save (Career's home upgrades), not the query string
    js = R(js, "cq=(QS.match(/car=(\\w+)/)||[])[1]||DEFCAR[tid]", "cq=API.week.car||DEFCAR[tid]", what='car')
    # Director doc 91 section 2 (ChatGPT P2): the box behind the facade changes shape with the tier, inside the one merged draw call
    js = R(js, "o.para=.01}", "o.para=.01}if(o.id==='flat'&&ART){const mz=MZ[HOMES[HTIER-1].id];if(mz){o.h*=mz[0];o.d*=mz[1]}}", what='massing size')
    js = R(js, "put(LIT,rbox(w+.18,.38,d+.18,.14),o.base||0x5d5149,L(0,.19,0));",
           "put(LIT,rbox(w+.18,.38,d+.18,.14),o.base||0x5d5149,L(0,.19,0));" + MASS, what='massing')
    if 'document.body' in js or 'document.getElementById' in js or 'document.addEventListener' in js:
        raise SystemExit('patch_engine: the town still reaches the page outside its root')
    # frame loop stops on close; the tail adds the after-match door, the first frame and close()
    # wide screens: the street is drawn for a phone; a tighter lens keeps the unfinished outskirts out of a desktop window
    js = R(js, 'cam.fov=cam.aspect<.75?62:44', 'cam.fov=cam.aspect<.75?62:cam.aspect>1.3?34:44')
    js = R(js, 'function frame(now){requestAnimationFrame(frame);', 'function frame(now){if(!ALIVE)return;RAF=requestAnimationFrame(frame);')
    js = R(js, "addEventListener('resize',resize);resize();\nrequestAnimationFrame(frame);\n", "addEventListener('resize',resize);resize();\n")
    js = R(js, '\n})();', '\n' + TAIL + '}', what='iife tail')
    if 'WEEK' in js or 'BACK' in js or "G.bank" in js: raise SystemExit('patch_engine: prototype story state left in the script')

    # ---- card images: data URIs -> files ----
    m = re.search(r'const IMG=(\{[^}]*\}),ICON=', js)
    if not m: raise SystemExit('patch_engine: no IMG table')
    img = json.loads(m.group(1))
    used = sorted({'pub', 'pubwalk', 'h_me', 'v_club', 'v_tab', 'v_chip', 'v_flat', 'v_arena'})
    files, urls = {}, {}
    for key in used:
        d = img.get(key) or assets.get(key)
        mm = re.match(r'data:image/(webp|png|jpeg);base64,(.*)$', d or '', re.S)
        if not mm: raise SystemExit(f'patch_engine: card image {key} is not a data URI')
        ext = {'jpeg': 'jpg'}.get(mm.group(1), mm.group(1))
        rel = f'card/{key}.{ext}'   # not img/: that's the game's own folder (asset-refs reads 'img/...' as a site path)
        files[rel] = base64.b64decode(mm.group(2)); urls[key] = rel
    js = js[:m.start()] + 'const IMG=Object.fromEntries(Object.entries(' + json.dumps(urls) + ').map(([k,v])=>[k,AU(v)])),ICON=' + js[m.end():]

    head = ('// Tūī Downs: the street (S4, behind ?s4=1). GENERATED by tools/town/build.py from Director\'s town art and\n'
            '// Experience\'s town layer: edit those sources (or tools/town/patch_engine.py), not this file.\n')
    glue = open(__file__.replace('patch_engine.py', 'glue.js'), encoding='utf-8').read()
    out = (head + '(function(){if(!(window.TOPS_LAUNCH?TOPS_LAUNCH.s4:window.TOPS_S4FLAG||(function(){try{const q=new URLSearchParams(location.search).get("s4");'
           'return q==="1"||(q!=="0"&&localStorage.getItem("tops_s4")==="1")}catch(e){return false}})()))return;\n'
           'const CSS=' + json.dumps(css, ensure_ascii=False) + ';\nconst HTML=' + json.dumps(body.strip(), ensure_ascii=False) + ';\n'
           + js + '\nwindow.TOPS_TOWN_SCENE={mount};\n})();\n' + glue)
    return out, files
