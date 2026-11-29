/* ---------- town layer: data ---------- */
const G={bank:60,pts:12,inside:null,near:null,dismissed:null,sel:'kev',money:false};
const P={
  kev:{n:"Kev",full:"Kev 'The Plumber' Marsh",a:52,f:'WWLW',h:'h_kev',l:"Deano's big brother"},
  shazza:{n:"Shazza",full:"Shazza 'Lady Luck' Pearce",a:49,f:'WLWW',h:'h_shazza',l:'Three tons tonight'},
  bigmal:{n:"Big Mal",full:"Big Mal 'The Fridge' Tuilagi",a:46,f:'LLWL',h:'h_bigmal',l:"Here every Friday since '98"},
  deano:{n:"Deano",h:'h_deano'},anika:{n:'Anika',h:'h_anika'},
  tama:{n:"Tama",full:"Tama 'Wi' Rewiri",a:64,f:'WWWL',h:'h_tama',l:'Club captain'},
  jonno:{n:"Jonno",full:"Jonno 'Ding Dong' Bell",a:63,f:'LWLW',h:'h_jonno',l:'Rings the bell on a 180'},
  phil:{n:"Phil",full:"Phil 'The Post' Hona",a:66,f:'WWWW',h:'h_phil',l:'Never smiles at the oche'},
  pete:{n:"Pete",h:'h_pete'}};
const WHO={pub:['kev','shazza','bigmal'],rsa:['phil','tama','jonno'],chip:['jonno','tama'],tab:['pete']};
const WEEK=[{d:'Tonight',t:'League night',v:'pub',on:1},{d:'Thu',t:'Kauri Cup',v:'pub'},{d:'Fri',t:'Club night',v:'rsa',lock:1},{d:'Sat',t:'Money matches',v:'pub'}];const STRIP=3;
const VN={pub:'Kauri Arms',rsa:'Tūī Downs RSA',tab:'TAB',chip:'Golden Fry',flat:'Your flat',arena:'The Arena road',dairy:'The dairy'};
const ART={pub:'pub',rsa:'v_rsa',tab:'v_tab',chip:'v_chip',flat:'v_flat',arena:'v_arena'};
const card=$('card'),sheet=$('sheet'),fade=$('fade'),dock=$('dock'),walk=$('walk');
const im=k=>IMG[k]||'';
const form=f=>`<span class="f wl">${[...f].map(c=>`<i class="${c==='W'?'w':''}">${c}</i>`).join('')}</span>`;
const heads=ids=>`<div class="heads">${ids.map(id=>`<span class="hd"><img alt="" src="${im(P[id].h)}"><span>${P[id].n}</span>${P[id].a?`<b>${P[id].a}</b>`:''}</span>`).join('')}</div>`;

/* ---------- this week strip ---------- */
$('week').innerHTML=WEEK.slice(0,STRIP).map((w,i)=>`<button class="wk pill${w.on?' on':''}" data-a="circuit"><i></i><span><small>${w.d}</small>${w.t}${w.lock?' 🔒':''}</span></button>`).join('')+`<button class="wk pill" data-a="circuit" aria-label="All this week"><span><small>+${WEEK.length-STRIP}</small>All ›</span></button>`;

/* ---------- sheets ---------- */
function show(html,state){card.innerHTML='<button class="x" data-a="close" aria-label="Close">×</button>'+html;sheet.classList.add('on');sheet.dataset.state=state;card.scrollTop=0;dock.classList.add('off')}
function hideSheet(){sheet.classList.remove('on');sheet.dataset.state='';dock.classList.remove('off')}
const art=(k,chip,cls)=>`<div class="art" style="background-image:url(${im(ART[k])})">${chip?`<span class="chip ${cls||''}">${chip}</span>`:''}<span class="nm">${VN[k]}</span></div>`;
function doorCard(id){G.near=id;let h='';
  if(id==='pub')h=`${art('pub','Tonight 7pm')}<div class="body"><div class="line">League night. Best of 3, double out.</div><div class="lbl"><span>At the board</span><span>avg</span></div>${heads(WHO.pub)}<button class="btn" data-a="enter">Go in</button></div>`;
  else if(id==='rsa')h=`${art('rsa','Club · locked','lock')}<div class="body"><div class="line">Club night, Fridays. Reach Club level to play.</div><div><div class="lbl" style="margin-bottom:7px"><span>To Club level</span><span>12 of 75 pts</span></div><div class="prog"><i style="width:16%"></i></div></div><div class="lbl"><span>Regulars</span><span>avg</span></div>${heads(WHO.rsa)}<button class="ghost" data-a="enter">Meet the regulars</button></div>`;
  else if(id==='tab')h=`${art('tab','Form guide','grey')}<div class="body"><div class="line">Form guide only. No bets, and odds never change your matches.</div><div class="lbl"><span>League night</span><span>last 4, newest right · odds</span></div>
    <div class="odds"><span>Kev</span>${form('WWLW')}<b>7/4</b><span>Shazza</span>${form('WLWW')}<b>2/1</b><span class="me">You</span>${form('WL')}<b class="me">9/2</b><span>Big Mal</span>${form('LLWL')}<b>6/1</b></div>
    <div class="quote"><img alt="" src="${im('h_pete')}"><p>“Kev’s been backed in from 3/1.”<small>Pete, the board man</small></p></div><button class="ghost" data-a="close">Back to the street</button></div>`;
  else if(id==='chip')h=`${art('chip','Open till 9','grey')}<div class="body">
    <div class="quote"><img alt="" src="${im('h_tama')}"><p>“Phil’s averaging 66 at club night.”<small>Tama, in the queue</small></p></div>
    <div class="quote" style="border-left:3px solid var(--gold)"><img alt="" src="${im('h_anika')}"><p>Top the league after night 8: $40 a week for 8 weeks and Golden Fry on your sleeve.<small>Sponsor offer · you sign at the counter once you’ve won it</small></p></div>
    <button class="ghost" data-a="feed">Grab a feed · $8 <small style="display:block;font-size:11px;color:var(--mut);margin-top:3px">Just for fun. No effect on your darts.</small></button></div>`;
  else if(id==='flat')h=`${art('flat','Home','grey')}<div class="body"><div class="lbl"><span>Your cabinet</span><span>1 title</span></div>
    <div class="shelf">${['t_kauri_league','t_kauri_cup','t_rsa_shield','t_waitakere_open','t_dpnz','t_sid_waddell'].map((t,i)=>`<img alt="" class="${i?'lock':''}" src="${im(t)}" style="height:${[46,40,48,40,58,74][i]}px">`).join('')}</div>
    <div class="line">League night · week 3. Best leg 17 darts.</div><button class="ghost" data-a="locker">Your Locker</button></div>`;
  else if(id==='arena')h=`${art('arena','Road closed','lock')}<div class="body"><div class="line">Reach the Regional Opens and the road opens. The Arena hosts the Auckland Open.</div>
    <div class="steps"><b>Pub</b><i class="on"></i><span>Club</span><i></i><span>Opens</span><i></i><span>Arena</span></div><button class="ghost" data-a="close">OK</button></div>`;
  else h=`<div class="body" style="padding-top:18px"><div class="lbl"><span>The dairy</span></div><div class="line">Pies, Lotto, cold Coke. Back in 5.</div><button class="ghost" data-a="close">OK</button></div>`;
  show(h,'door:'+id)}
function inside(id){G.inside=id;fade.classList.add('on');
  if(id==='pub'){const o=P[G.sel];
    show(`${art('pub','League night')}<div class="body"><div class="lbl"><span>Pick your opponent</span><span>avg · form</span></div>
      <div class="opps">${WHO.pub.map(k=>{const p=P[k];return `<button class="opp${k===G.sel?' sel':''}" data-a="sel" data-k="${k}"><img alt="" src="${im(p.h)}"><b>${p.n}</b><span class="av">${p.a}<em>avg</em></span>${form(p.f)}<small>${p.l}</small></button>`}).join('')}</div>
      <div class="quote" style="border-left:3px solid #7a2a33"><img alt="" src="${im('h_deano')}"><p>“You the new one? Don’t get comfy.”<small>Deano, your rival, at the bar</small></p></div>
      <div class="two"><button class="btn" data-a="play">Play ${o.n}<small>501 · best of 3 legs</small></button><button class="ghost" data-a="money">Money match · $20 on one leg</button></div></div>`,'in:pub')}
  else if(id==='rsa'){show(`${art('rsa','Members only','lock')}<div class="body"><div class="lbl"><span>Club night regulars</span><span>avg · form</span></div>
      <div class="opps">${WHO.rsa.map(k=>{const p=P[k];return `<div class="opp"><img alt="" src="${im(p.h)}"><b>${p.n}</b><span class="av">${p.a}<em>avg</em></span>${form(p.f)}<small>${p.l}</small></div>`}).join('')}</div>
      <div class="quote" style="border-left:3px solid var(--gold)"><img alt="" src="${im('h_anika')}"><p>“Win the Kauri Cup and my name goes on your shirt.”<small>Anika, Shah Electrical</small></p></div>
      <button class="ghost" data-a="leave">Back to the street</button></div>`,'in:rsa')}
  else{fade.classList.remove('on');G.inside=null;hideSheet()}}
function moneyCard(){const o=P[G.sel];show(`${art('pub','Money match','grey')}<div class="body"><div class="line">${o.n} fancies it. One leg of 501, winner takes $40.</div>
  <div class="odds" style="grid-template-columns:1fr auto"><span>Your bank now</span><b>$${G.bank}</b><span>While it’s on</span><b>$${G.bank-20}</b><span>If you win</span><b style="color:var(--good)">$${G.bank+20}</b></div>
  <div class="two"><button class="btn" data-a="shake">Shake on it</button><button class="ghost" data-a="back">Not tonight</button></div></div>`,'money')}
function circuitSheet(){show(`<div class="body" style="padding-top:18px"><div class="lbl"><span>This week</span><span>Week 3 · Pub</span></div>
  ${WEEK.map(w=>`<div class="ev"><span class="th" style="background-image:url(${im(ART[w.v])})"></span><span><span class="day">${w.d}</span><b>${w.t}</b><small>${VN[w.v]}${w.lock?' · from 75 pts':''}</small></span>${w.on?'<button class="st play" data-a="next">Play</button>':w.lock?'<span class="st lk">Locked</span>':'<button class="st" data-a="book">Book</button>'}</div>`).join('')}
  <button class="ghost" data-a="full">Open the full Circuit</button></div>`,'circuit')}
function walkIn(money){const o=P[G.sel];hideSheet();fade.classList.remove('on');
  walk.style.backgroundImage=`url(${im('pubwalk')})`;
  $('walkIn').innerHTML=`<div class="chalk"><div class="k">Kauri Arms · ${money?'money match':'league night · round 1'}</div>
    <div class="vs"><div><img alt="" src="${im('h_me')}"><b>You</b><small>Lv 1 · debut</small></div><span class="v">v</span><div><img alt="" src="${im(o.h)}"><b>${o.n}</b><small>${o.a} avg</small></div></div></div>
    <div class="fmt"><span>501</span><span>${money?'1 leg':'Best of 3 legs'}</span><span>Double out</span><span>${o.n} throws first</span>${money?'<span>$20 on it</span>':''}</div>
    <button class="btn" data-a="oche">Step up to the oche</button><button class="ghost" data-a="walkback" style="border-color:#55575f">Back to the street</button>`;
  walk.classList.add('on');dock.classList.add('off')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close'){if(G.inside)leave();else{G.dismissed=G.near;hideSheet()}}
  else if(a==='enter')inside(G.near);
  else if(a==='leave')leave();
  else if(a==='sel'){G.sel=b.dataset.k;inside('pub')}
  else if(a==='play')walkIn(false);
  else if(a==='money')moneyCard();
  else if(a==='shake')walkIn(true);
  else if(a==='back')inside('pub');
  else if(a==='next'){G.near='pub';inside('pub')}
  else if(a==='circuit')circuitSheet();
  else if(a==='book')toast('Booked: Kauri Cup, Thursday · $10');
  else if(a==='full')toast('Opens the full Circuit screen (today’s menu)');
  else if(a==='feed')toast('Hot chips. +1 to your mood, −$8');
  else if(a==='locker')toast('Opens the Locker');
  else if(a==='oche')toast('Here the game hands over to the match');
  else if(a==='walkback'){walk.classList.remove('on');G.inside=null;G.dismissed=G.near;hideSheet();here()}});
function here(){marker.position.x=player.position.x;marker.position.z=player.position.z;marker.material.opacity=.95;marker.scale.setScalar(1.6)}
function leave(){G.inside=null;fade.classList.remove('on');G.dismissed=G.near;hideSheet();here()}
let toastT=0;function toast(t){const el=$('toast');el.firstChild.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2400)}
let hintOn=true;function hideHint(){if(hintOn){hintOn=false;$('hint').style.opacity=0}}

/* ---------- door tags: who's in, projected over each door ---------- */
const TAGS=[['pub',4.9,'hot','On tonight','3 at the board',1],['rsa',4.7,'','Locked','12 of 75 pts'],['tab',4.5,'','Form guide','League odds'],['chip',4.4,'gold','Sponsor offer','Ask Anika'],['flat',3.2,'','Home','1 title'],['arena',2.2,'','Road closed','Reach the Opens']];
$('tags').innerHTML=TAGS.map(([id,,cls,tl,dt,hd])=>`<button class="tag ${cls}" data-tag="${id}"><span class="tl">${cls==='hot'?'<i class="dot"></i>':''}${tl}</span><b>${VN[id].replace('The Arena road','Arena road').replace('Tūī Downs RSA','RSA')}</b><span class="dt">${hd?`<span class="st">${WHO[id].map(k=>`<img alt="" src="${im(P[k].h)}">`).join('')}</span>`:''}${dt}</span></button>`).join('');
$('tags').addEventListener('click',e=>{const t=e.target.closest('[data-tag]');if(!t||G.inside)return;const p=PLACES[t.dataset.tag];setGoal([...(p.via||[]),p.trig],t.dataset.tag)});
const tagEls=[...document.querySelectorAll('.tag')],tv=new V3(),boxes=[];
(function tagLoop(){requestAnimationFrame(tagLoop);boxes.length=0;
  TAGS.forEach(([id,y],i)=>{const p=PLACES[id],el=tagEls[i];if(!p)return;tv.set(p.trig.x*(id==='flat'||id==='arena'?1:1.25),y,p.trig.z);tv.project(cam);
    const sx=(tv.x*.5+.5)*innerWidth,sy=(-tv.y*.5+.5)*innerHeight,d=Math.hypot(player.position.x-p.trig.x,player.position.z-p.trig.z);
    const vis=tv.z<1&&sy>150&&sy<innerHeight-110&&sx>20&&sx<innerWidth-20&&d<26&&!G.inside&&G.near!==id;
    const xp=vis&&(TAGS[i][2]==='hot'||d<10),w=xp?130:80,h=xp?52:26,bx={l:sx-w/2,r:sx+w/2,t:sy-h,b:sy};const hit=vis&&boxes.some(o=>bx.l<o.r&&bx.r>o.l&&bx.t<o.b&&bx.b>o.t);if(vis&&!hit)boxes.push(bx);el.classList.toggle('far',!vis||hit);el.classList.toggle('xp',xp);if(vis&&!hit)el.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-100%)`})})();
