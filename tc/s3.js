/* S3 · Season 3 Circuit career wiring (Career). Loaded after every career script, so its wrappers are outermost.
   Off unless TOPS_S3FLAG (?s3=1 or the Menu switch). Frozen data shape (07:58, add-only): TOPS_S3 / TOPS_HISTORY / TOPS_BESTLEG.
   The engine (tc/circuit.js) holds the Circuit state in save.career.circuit; save.career.bank stays the one bank (shop and kit spend it),
   copied into the engine around every engine call. save.career.tier follows the Circuit level, so venue, crowd, nerves and the
   CAR-TOP throw table (THROW_TUNE.stage, one row per level) all follow the player up the Circuit. Opponents are static by level and round. */
(function(){
  'use strict';
  const on=()=>!!window.TOPS_S3FLAG&&!!window.TOPS_CIRCUIT;
  const C=()=>window.TOPS_CIRCUIT;
  const L=(k,d)=>{try{window.TOPS_LOG&&TOPS_LOG.log(k,d);}catch(e){}};
  const START_BANK=60;
  const SS=()=>(typeof S!=='undefined'&&S)||null;/* S is a top-level let in game4, not a window property */
  const S5=!!(window.TOPS_LAUNCH&&TOPS_LAUNCH.season>=5),SNO=S5?TOPS_LAUNCH.season:3;/* the season a result belongs to (tc/s5/launch.js); Season 4 stamped 3, and the live saves are full of it */
  function circ(){const c=career();if(!c||c.run)return null;if(!c.circuit){c.circuit=C().newCareer({bank:c.bank||START_BANK});c.bank=c.circuit.bank;c.tier=0;}return c.circuit;}
  // the game's bank is the one bank: copy in before an engine call, back out after
  function sync(fn){const c=career(),k=circ();if(!k)return null;k.bank=c.bank||0;try{/* sponsor retainers (doc 153, ?spret=1): the engine reads who is signed from here; derived each call, never saved as truth */if(C().retOn&&C().retOn())k.ret=save&&save.sponsor?{id:String(save.sponsor)}:null;}catch(e){}const r=fn(k);c.bank=k.bank;c.tier=k.level;return r;}
  /* S5 FIELD BY EVENT: a floor or European Tour night at the Palace draws from the Pro Tour and the Palace (it was the same seven men 136 times in one career); Q-School is Pro Tour hopefuls;
     the Invitational is world champions only; Brisbane is Australians until the semi-finals (you are playing for New Zealand). */
  const uniq=a=>[...new Set(a)];
  function fieldFor(k){const lv=k.live,TF=window.TOPS_FIELD;if(!lv||!TF)return TF?TF(k.level):null;const e=C().eventOf(lv.id)||{},w=window.TOPS_FIELD_CHAMPS||[];
    if(e.needChamp&&w.length>=6)return w.slice();if(e.card)return TF(5);if(e.level===6&&e.tier===5)return uniq(TF(5).concat(TF(6)));
    if(e.id==='tt_bne'){const A=window.TOPS_FIELD_AUS||[];if((lv.round|0)<2&&A.length>=4)return A.slice();return uniq(TF(4));}
    return TF(k.level);}
  const oppName=(k)=>{const lv=k.live;const F=fieldFor(k);
    if(!F||!F.length){const pool=(typeof AINAMES!=='undefined'&&AINAMES[Math.min(AINAMES.length-1,k.level)])||['Opponent'];const h=String(lv.id)+'|'+k.week+'|'+lv.round+'|'+(lv.results||[]).length;let x=0;for(let i=0;i<h.length;i++)x=(x*31+h.charCodeAt(i))>>>0;return pool[x%pool.length];}
    /* FIELD: one new face per round from a seeded shuffle of the level's field (same on a reload), never the player or the group stage's three, and a model not yet seen this event where there is one.
       OPPFIX (Hayden 11 Dec: "Kayden Milne has been my only opponent"): an event booked from now on (live.rot) also keeps out anyone met in the last four matches (newest first, shrinking by a round each round) from the head-to-head log before the event was booked, so the same face does not come back match after match. Nothing new is saved. */
    const me=(typeof save!=='undefined'&&save&&save.name)||'',grp=(lv.grp&&lv.grp.players)||[];
    const skip=[me].concat(grp),ex=lv.rot?prevOpps(k):[],nameAt=r=>fieldPick(k,F,String(lv.id),k.week,r,skip,ex),def=nameAt(lv.round|0);
    /* S5 THE RIVAL IS IN THE DRAW (tc/s4rivalgrow.js nameFor was written, tested and never called: nobody ever met their rival except by luck). A name only; the Circuit has already set this round's average.
       And whoever it was that mattered is on the other side of a Worlds final. */
    try{const G=window.TOPS_S4RIVALG,P=window.TOPS_SPINE,rd=lv.rounds[lv.round|0];if(rd==='G'||/^pl_/.test(String(lv.id)))return def;
      const fin=lv.id==='worlds'&&P&&P.finalist?P.finalist():null;if(fin){if(rd==='F')return fin;if(def===fin)return nameAt(lv.rounds.length-1);}
      if(!fin&&G&&G.nameFor&&!G.off){const others=lv.rounds.map((x,i)=>i).filter(i=>i!==(lv.round|0)&&lv.rounds[i]!=='G').map(nameAt);return G.nameFor({id:String(lv.id),week:k.week,level:k.level,round:lv.round|0,rounds:lv.rounds,def,others:others.concat(grp)})||def;}}catch(e){}
    return def;};
  const M=n=>{try{return typeof V!=='undefined'&&V.oppModel?V.oppModel(n):'';}catch(e){return '';}};
  function fieldPick(k,F,id,week,round,skip,ex){let pool=F.filter(n=>skip.indexOf(n)<0);if(!pool.length)pool=F.slice();
    const sd=id+'|'+week;let x=2166136261>>>0;for(let i=0;i<sd.length;i++)x=Math.imul(x^sd.charCodeAt(i),16777619)>>>0;const rnd=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));const t=pool[i];pool[i]=pool[j];pool[j]=t;}
    const seen=new Set(),um=new Set();let pick=pool[0];
    for(let r=0;r<=Math.max(0,round|0);r++){const ok=n=>!seen.has(n)&&!(ex.indexOf(n)>=0&&ex.indexOf(n)<=3-r);let c=pool.find(n=>ok(n)&&!um.has(M(n)));if(!c)c=pool.find(ok);if(!c)c=pool.find(n=>!seen.has(n));if(!c){seen.clear();um.clear();c=pool[0];}seen.add(c);um.add(M(c));pick=c;}
    return pick;}
  // the last four opponents you met before this event was booked, newest first, from the head-to-head log the game already keeps (c.h2h[name].res[].when). Rows from the event itself
  // (when >= live.rot), side matches played during it, and future-dated rows (clock changes) are ignored, so the draw depends on the history before the event only and never moves mid-event.
  function prevOpps(k){try{const c=typeof career==='function'?career():null,H=c&&c.h2h,rows=[];if(!H)return [];const now=Date.now(),rot=+(k.live&&k.live.rot)>1e11?+k.live.rot:now;
      Object.keys(H).forEach(n=>((H[n]&&H[n].res)||[]).forEach(r=>{const w=+r.when||0;if(w>0&&w<rot&&w<=now)rows.push([w,n]);}));
      rows.sort((x,y)=>y[0]-x[0]);return rows.slice(0,4).map(x=>x[1]);}catch(x){return [];}}

  // ---- a brand new Season 3 career: the Pub, the starter bank, the Circuit state (full reset, Hayden 07:45)
  if(typeof newCareer==='function'){const _nc=newCareer;newCareer=function(){const r=_nc.apply(this,arguments);try{if(on()){const c=career();if(c&&!c.run){c.circuit=C().newCareer({bank:START_BANK});c.bank=START_BANK;c.tier=0;c.stage='circuit';c.s3=1;persist();L('s3_new_career',{bank:START_BANK});}}}catch(e){}return r;};}

  // CAR-OPP note (a): the average you actually play against (the Circuit band shift, Circuit matches only), not the raw engine figure
  const plays=(a,lv)=>{try{return window.TOPS_OPP_SHIFT?TOPS_OPP_SHIFT(a,lv,true):a;}catch(e){return a;}};
  function view(){const k=circ();if(!k)return null;/* CAR-XP: matches played before the XP fix get their base XP once */try{const cu=window.C3&&C3.s3CatchUp?C3.s3CatchUp():null;if(cu&&cu.xp){L('s3_xp_catchup',{xp:cu.xp,w:cu.w,l:cu.l,lv:C3.V3().lv});persist();}}catch(e){}const c=career();k.bank=c.bank||0;const E=C(),Lv=E.LEVELS[k.level];
    const played=k.history.filter(h=>h.level===k.level).length;
    const cal=E.calendar(k).map(e=>{const prizes={},points={};E.FIN.forEach(f=>{prizes[f]=E.prizeFor(e,f);points[f]=E.pointsFor(e,f);});return {id:e.id,n:e.n,where:e.where,kind:e.kind,size:e.size,entry:e.entry,travel:e.travel,cost:e.cost,funded:!!e.funded,purse:e.purse,pts:e.pts,every:e.every,jump:!!e.jump,canAfford:e.canAfford,invite:!!e.invite,card:!!e.card,prizes,points};});
    let live=null;if(k.live){const e=E.eventOf(k.live.id),o=E.nextOpp(k);live={id:e.id,n:e.n,where:e.where,round:k.live.round,roundName:E.FIN_NAME[o.round]||o.round,rounds:k.live.rounds.slice(),results:(k.live.results||[]).slice(),group:k.live.g?{w:k.live.g.w,p:k.live.g.p}:null,opp:{name:oppName(k),avg:plays(o.avg,o.tier!=null?o.tier:k.level),raw:o.avg,legs:o.legs}};}
    const costs=Lv.events.map(E.cost);const avgCost=costs.reduce((s,x)=>s+x,0)/Math.max(1,costs.length);
    return {level:{i:k.level,id:Lv.id,n:Lv.n,s:Lv.s,avg:Lv.avg,legs:Lv.legs,up:Lv.up,need:Lv.need,pts:k.pts[Lv.id]||0,minEv:Lv.minEv,played},
      ladder:E.LEVELS.map((x,i)=>({i,id:x.id,n:x.n,avg:x.avg,state:i<k.level?'done':i===k.level?'current':i===k.level+1?'next':'locked'})),
      week:k.week,bank:c.bank||0,debt:k.debt||0,runway:Math.floor((c.bank||0)/Math.max(1,avgCost)),calendar:cal,live,
      oom:Lv.id==='dpnz'?E.dpnzTable(k).map(r=>({n:r.n,pts:r.pts,you:!!r.you})):null,
      history:k.history.slice().reverse().map(h=>Object.assign({finName:E.FIN_NAME[h.fin]||h.fin},h)),card:!!k.card,qsOffer:!!k.qsOffer,
      /* CAR-DEADWK: rest = nothing on at your level this week (next = the week the next event is on); recover = broke with an event on */
      rest:E.restNeeded(k)?(E.restPlan?E.restPlan(k):{next:E.nextEventWeek(k)}):null,recover:k.live?null:E.recoveryOffer(Object.assign({},k,{bank:c.bank||0}))};}
  function book(id){if(!on())return {ok:false,why:'Season 3 is off'};const k=circ();if(!k)return {ok:false,why:'No career'};if(k.live)return {ok:false,why:'Finish the event you are in first'};
    const e=C().eventOf(id);if(!e||(e.level!==k.level&&!e.card)||/* S4 (c): Q-School is offered below its level, the calendar is the gate */!C().calendar(Object.assign({},k,{bank:career().bank||0})).some(x=>x.id===id))return {ok:false,why:'Not on this week'};
    const r=sync(k=>{const x=C().book(k,id);if(x&&x.ok&&k.live)k.live.rot=Date.now();/* OPPFIX marker: when this event was booked (truthy) */return x;});const k0=career()&&career().circuit,k0paid=()=>k0&&k0.live&&k0.live.paid!=null?k0.live.paid:C().cost(e),k0funded=()=>!!(k0&&k0.live&&k0.live.funded);if(r&&r.ok){persist();L('s3_book',{id,cost:k0paid(),funded:k0funded(),bank:career().bank});}return r&&r.ok?{ok:true}:{ok:false,why:(r&&r.why)||'Could not book'};}
  // play(): the screens' Play button. It goes through playNext so ENG-RESET gives a fresh page between matches (its launcher replays playNext on the new page)
  function play(){if(!on())return false;const k=circ();if(!k||!k.live)return false;try{window.playNext();}catch(e){return false;}return true;}
  function playNow(){if(!on())return false;const k=circ();if(!k||!k.live)return false;const o=C().nextOpp(k),e=C().eventOf(k.live.id),nm=oppName(k);
    beginMatch({mode:'career',tier:o.tier!=null?o.tier:k.level,p0:save.name||'You',oppKey:nm,oppName:nm,oppAvg:o.avg,legs:o.legs,purse:0,fee:0,circuit:true});
    if(SS()){S.s3={id:e.id,round:o.round,level:k.level,recovery:k.live&&k.live.recovery?1:0,rot:k.live&&k.live.rot||null};}L('s3_match',{id:e.id,round:o.round,opp:o.avg,legs:o.legs});return true;}
  /* INTERRUPTED MATCH (25 Dec): which event and round a kept match belongs to, checked against the career as it is now. The same booking (rot), event, round and level, or nothing. A match kept by 7.11 carries no s3: it is
     taken only when the live event was booked before it was kept and its opponent is the next one there. */
  function liveOf(rec){if(!on()||!rec||!rec.opts)return null;const k=circ();if(!k||!k.live)return null;const o=C().nextOpp(k);if(!o||rec.opts.oppName!==oppName(k))return null;const t=rec.s3,now={id:k.live.id,round:o.round,level:k.level,recovery:k.live.recovery?1:0,rot:k.live.rot||null};
    if(t)return t.id===now.id&&t.round===now.round&&t.level===now.level&&(t.rot||null)===now.rot?now:null;/* no s3: this event must have been booked before the match was kept; one booked later on another phone is not it */return now.rot&&rec.t>=now.rot?now:null;}
  function retag(rec){const x=liveOf(rec);if(!x||!SS())return false;S.s3=x;L('s3_match',{id:x.id,round:x.round,opp:rec.opts.oppAvg,legs:rec.opts.legs,resume:1});return true;}
  function restWeek(){if(!on())return {ok:false,why:'Season 3 is off'};const k=circ();if(!k)return {ok:false,why:'No career'};const r=sync(k=>C().restWeek(k));if(r&&r.ok){persist();L('s3_rest',Object.assign({from:r.from,to:r.to,level:k.level},r.fallback?{fallback:1,fromLevel:r.fromLevel}:{}));}else if(r&&r.error)L('s3_rest_none',{week:k.week,level:k.level});return r;}
  function recover(id){if(!on())return {ok:false,why:'Season 3 is off'};const k=circ();if(!k)return {ok:false,why:'No career'};const r=sync(k=>C().recoveryEntry(k,id));if(r&&r.ok){persist();L('s3_recover',{id:r.id,cost:r.cost,debt:r.debt,level:k.level});}return r;}
  function advance(){if(!on())return {ok:false,why:'Season 3 is off'};const r=sync(k=>C().advance(k));if(r&&r.ok){persist();L('s3_advance',{amt:r.amt});}return r;}

  // ---- the hub's old "Play" goes to the Circuit: the next round of your event, or (until the Circuit screen books for you) the first
  //      event on this week you can afford; broke = the hardship advance. Never the Season 2 league.
  if(typeof playNext==='function'){const _pn=playNext;playNext=function(){if(!on())return _pn.apply(this,arguments);const c=career();if(!c||c.run)return _pn.apply(this,arguments);
    const k=circ();if(!k.live){let v=view();if(v.rest){restWeek();v=view();}/* CAR-DEADWK: a rest week jumps to the next event */const best=v=>{const c=v.calendar.filter(x=>x.canAfford),id=C().recommend?C().recommend(Object.assign({},k,{bank:career().bank||0})):null;return c.find(x=>x.id===id)||c.find(x=>!x.invite);};let e=best(v);if(!e){const a=advance();if(a&&a.ok)e=best(view());}/* S4 (c): Play never books Q-School for you */
      if(!e&&view().recover){const rr=recover();if(rr&&rr.ok){playNow();return;}}
      if(!e){try{showMsg({from:'Tour budget',lines:['Nothing on this week you can afford.','Money matches pay. Come back with the cash.'],replies:[['OK','ok']]},()=>showHub());}catch(x){}return;}book(e.id);}
    playNow();};}

  // ---- money in Season 3: a round pays nothing until the event ends (Circuit prize only). The only old payout left on this path was the
  //      feat bonus ($8 each at the Pub; a first match unlocks ~15 of them = +$120), so feats still unlock but pay no cash in Season 3.
  if(typeof checkFeats==='function'){const _cf=checkFeats;checkFeats=function(){if(!on()||!SS())return _cf.apply(this,arguments);const c=career();if(!c||!c.circuit)return _cf.apply(this,arguments);
    const b=c.bank,e=S.earned||0;const r=_cf.apply(this,arguments);const paid=(c.bank||0)-b;if(paid){c.bank=b;S.earned=e;L('s3_feat_cash_off',{n:(r||[]).length,paid});}return r;};}

  // ---- after a Circuit match: the career's own bookkeeping (XP, bests, leaderboard), then the engine decides the event
  if(typeof careerAfterMatch==='function'){const _cam=careerAfterMatch;careerAfterMatch=function(){
    if(!on()||!SS()||!S.s3||S.practice)return _cam.apply(this,arguments);
    const c=career();if(!c||!c.circuit)return _cam.apply(this,arguments);
    try{matchXP();}catch(e){}
    const me=S.p[0];c.pts=(c.pts||0)+me.pts;c.darts=(c.darts||0)+me.darts;c.history=(c.history||[]).concat(S.won?'W':'L').slice(-8);
    if(S.won){c.wins=(c.wins||0)+1;c.tierWins=(c.tierWins||0)+1;}else c.losses=(c.losses||0)+1;c.tierPlayed=(c.tierPlayed||0)+1;
    try{recordBests();}catch(e){}try{checkFeats();}catch(e){}
    const was=c.circuit.level;const r=sync(k=>C().result(k,!!S.won))||{};
    if(r.done){/* trophy records from day one (Overseer 08:12, for the trophy cabinet later): every finished event keeps its date; wins and finals also go in titles */
      try{const k=c.circuit,h=k.history[k.history.length-1];if(h){h.date=new Date().toISOString();h.season=SNO;}if(r.fin==='W'||r.fin==='F'){const e=C().eventOf(S.s3.id);(k.titles=k.titles||[]).push({ev:e.id,n:e.n,level:e.level,season:SNO,finish:r.fin,prize:r.prize||0,date:new Date().toISOString()});}}catch(e){}
      if(r.ret){try{const d={amount:r.ret,sponsor:r.retBy,week:c.circuit.week-1,level:was,total:c.circuit.retTotal|0};/* through TOPS_EVENTS so it is also in recent()/last() for a UI that mounts late (Quality, 10 Dec); the bare window event only when the events module is absent */if(window.TOPS_EVENTS&&TOPS_EVENTS._emit)TOPS_EVENTS._emit('tops-retainer-paid',d);else window.dispatchEvent(new CustomEvent('tops-retainer-paid',{detail:d}));}catch(e){}}
      S.earned=r.prize||0;if(r.up&&r.up.to>was)S.after='promo';if(r.up&&r.up.champion)S.after='champion';}
    try{S.s3xp=(window.C3&&C3.s3MatchXP)?C3.s3MatchXP():null;}catch(e){S.s3xp=null;}/* CAR-XP: player XP + levels, no cash (career3.js) */
    S.s3res=r;persist();setTimeout(()=>{try{lbPost();}catch(e){}},1500);
    const me0=S.p[0],op0=S.p[1],lv=id=>{try{return window.TOPS_LofT?Math.round(TOPS_LofT(id)*75+20):null;}catch(e){return null;}};
    L('s3_result',{xp:S.s3xp?S.s3xp.xp:null,lv:S.s3xp?S.s3xp.after.lv:null,tw:S.tune?S.tune.win:null,tr:S.tune?+S.tune.ramp.toFixed(1):null,tsrc:S.tune?S.tune.src:null,tat:S.tune?S.tune.at:null,avg:me0&&me0.darts?+(me0.pts/me0.darts*3).toFixed(1):null,oavg:op0&&op0.darts?+(op0.pts/op0.darts*3).toFixed(1):null,rh:lv('rh'),ct:lv('ct'),sc:lv('sc'),id:S.s3.id,round:S.s3.round,won:S.won?1:0,done:r.done?1:0,fin:r.fin||null,prize:r.prize||0,pts:r.pts||0,up:r.up?(r.up.to!=null?r.up.to:'champ'):null,bank:c.bank,level:c.circuit.level,debt:c.circuit.debt||0,rec:c.circuit.recovered||0,recm:S.s3.recovery?1:0});
    try{window.dispatchEvent(new CustomEvent('tops:s3',{detail:r}));}catch(e){}
  };}

  // ---- Best Leg, Season 3: the board's best_leg (fewest darts in a won leg) lives in tops_players_s3; the view tops_bestleg_s3 ranks it
  const rest=async(path)=>{const r=await fetch(LB.url+'/rest/v1/'+path,{headers:{'apikey':LB.key,'Authorization':'Bearer '+LB.key}});if(!r.ok)throw new Error(path+' '+r.status);return r.json();};
  let recCache=null;
  const BLV=(window.TOPS_SAVE_NS&&TOPS_SAVE_NS.bestleg)||'tops_bestleg_s3';/* this season's own table, from Season 5 on */
  const BESTLEG={async table(){const me=(save.lb&&save.lb.id)||null;const rows=await rest(BLV+'?select=name,darts,at&order=darts.asc,at.asc&limit=50');const myName=(typeof lbName==='function'?lbName():save.name)||'';return rows.map(r=>({name:r.name,you:r.name===myName,darts:r.darts,at:r.at}));},
    async record(){const rows=await rest(BLV+'?select=name,darts,at&order=darts.asc,at.asc&limit=1');recCache=rows[0]||null;return recCache;}};
  // fetch the record at match start; when a won 501 leg beats or equals it, tell the screens (Experience draws the moment)
  if(typeof beginMatch==='function'){const _bm=beginMatch;beginMatch=function(o){const r=_bm.apply(this,arguments);try{if(on()&&o&&o.mode==='career')BESTLEG.record().catch(()=>{});}catch(e){}return r;};}
  if(typeof endLeg==='function'){const _el=endLeg;endLeg=function(){try{if(on()&&SS()&&!S.practice&&!S.drill&&(S.start||501)===501&&(typeof ui!=='undefined'&&ui.mode==='career')&&S.lastLegWinner&&S.lastLegWinner!==S._s3leg){const me=S.p[0],w=S.lastLegWinner;S._s3leg=w;
      if(w.name===(me.disp||me.name)&&w.darts>=9){const d=w.darts;L('leg_won',{darts:d,start:501,mode:'career',tier:S.tier?TIERS.indexOf(S.tier):null,s3:1});
        const prev=recCache?recCache.darts:null;if(prev==null||d<=prev){const kind=prev==null||d<prev?'new':'equal';if(kind==='new')recCache={name:(typeof lbName==='function'?lbName():save.name),darts:d,at:new Date().toISOString()};
          try{window.dispatchEvent(new CustomEvent('tops:bestleg',{detail:{darts:d,prev,kind,name:(typeof lbName==='function'?lbName():save.name)}}));}catch(e){}L('bestleg_moment',{darts:d,prev,kind});}}}}catch(e){}return _el.apply(this,arguments);};}

  // ---- Season 1 and 2 history between the mates (view tops_history); null = "no data"
  const HISTORY={async rows(){const rows=await rest('tops_history?select=who,season,tier,title,best_avg,best_leg');const me=(typeof lbName==='function'?lbName():save.name)||'';const by={};
    rows.forEach(r=>{const p=by[r.who]=by[r.who]||Object.assign({name:r.who,you:r.who===me},Object.fromEntries(Array.from({length:S5?SNO-1:2},(_,i)=>['s'+(i+1),null])));const lv=r.tier==null?null:{level:r.tier,n:r.title||(typeof TIERS!=='undefined'&&TIERS[r.tier]?TIERS[r.tier].n:'Tier '+(r.tier+1))};
      p['s'+r.season]={furthest:lv,bestAvg:r.best_avg!=null?+r.best_avg:null,bestLeg:r.best_leg!=null?+r.best_leg:null};});
    const top=(p,k)=>Math.max(-1,...Object.keys(p).filter(x=>/^s\d+$/.test(x)).map(x=>{const v=p[x]&&p[x][k];return v==null?-1:k==='furthest'?v.level:+v;}));/* a player's best over every finished season */
    if(!S5)return Object.values(by).sort((a,b)=>((b.s2&&b.s2.furthest?b.s2.furthest.level:-1)-(a.s2&&a.s2.furthest?a.s2.furthest.level:-1))||((b.s2&&b.s2.bestAvg||0)-(a.s2&&a.s2.bestAvg||0)));
    return Object.values(by).filter(p=>p.name).sort((a,b)=>(top(b,'furthest')-top(a,'furthest'))||(top(b,'bestAvg')-top(a,'bestAvg')));}};

  // the match result's main button: in Season 3 it carries on the Circuit (next round of this event, or back to the Circuit screen),
  // never the Season 2 league's "Next fixture · Week n of 8". Experience restyles it; this keeps the flow right until then.
  window.addEventListener('tops:s3',ev=>{const r=ev.detail||{};let n=0;const t=setInterval(()=>{const b=document.getElementById('btnResAction');if(!b&&++n<50)return;clearInterval(t);if(!b)return;
    const k=circ(),v=k&&k.live?view():null;b.innerHTML=v&&v.live?`To the next round<small>${v.live.n} · ${v.live.roundName}</small>`:`Back to the Circuit<small>${r.done?(r.finName+(r.prize?' · '+money(r.prize):'')):''}</small>`;
    /* its click still goes through btnResultNext -> afterResult -> the hub (ENG-RESET may reload between matches); the Circuit screen plays the next round */},100);});
  /* CAR-OPP: v11's save migration re-shifts a queued opponent while the page loads, before this engine (and its Season 3 FIELD_CEN) is
     on the page, so it used the Season 2 centre. Re-derive it once now from its raw rating, the same rule as v11 (never the player). */
  try{const c=typeof career==='function'?career():null,n=c&&c.next;if(on()&&c&&c.circuit&&!c.run&&n&&n.oppRaw!=null&&!n.intro&&window.TOPS_OPP_SHIFT){const a=TOPS_OPP_SHIFT(n.oppRaw,c.tier)+(n.routeAdj||0);if(a!==n.oppAvg){n.oppAvg=a;persist();}}}catch(e){}
  window.TOPS_S3={on,view,plays,_field:fieldFor,book,play,advance,rest:restWeek,recover,withdraw(){return {ok:false,why:'Not yet'};},_circ:circ,_playNow:playNow,_retag:retag,_liveOk:rec=>!on()||!!liveOf(rec),_oppName:oppName};
  // ---- CAR-TUNE (Overseer 19:45, Hayden): per-tier perfect-window scale and near-miss ramp width, the same for every player at a tier.
  // Read once at game load from tops_tune (players can read it, only the Overseer's service role can write it); the values below are
  // the baked fallback. beginMatch freezes the values for that match, so a late read or a change applies from the next match.
  // win_scale is the one difficulty lever per tier: it scales the perfect window and the near-miss ramp together (the whole forgiving
  // zone), so a 10% step moves results about as much as Hayden expects. ramp_ms sets the shape (Hayden 19:42: gentle past the window). Baked from the sim (mid-skill profile, entry->exit win %, target 50->65-70):
  // ramp 0 (3.54) Pub 46->60, Club 38->48, DPNZ 44->70; ramp 40 Pub 67->85, Club 63->76, DPNZ 75->91; ramp 20 Pub 59->71. So 20 ms up to the
  // Pro Tour, and 40 at the Palace, where it gives the ~100 average Hayden wants (97->103). The table moves any tier without a release.
  // Each value is checked on its own (win_scale .5-1.5, ramp_ms 0-120, tier 0-6); anything else keeps the baked value.
  const TUNE_BAKED=Object.freeze({win:Object.freeze([1,1,1,1,1,1,1]),ramp:Object.freeze([20,20,20,20,20,20,40])});
  /* S4 Slice 2 (behind ?s4=1, Producer 29 Nov: enter ~50%, leave 65-70%, the Pub first night a likely win, the Worlds ~50% at a 100 average).
     Kit adds no stat points in S4 (v09), and the window is narrower from the Club up. Fitted with tests/sim-player.js (S4=1 CIRC=1 SWAY=1) on the
     Season 3 darts (tops_darts since 18 Nov: David at Pub/Club/Opens/DPNZ/Palace, a second mate at Pub/Club), levels minus kit, the Circuit field:
     Pub first night 65-88% (four timing profiles at starter levels), Club 53% (mid, entering) / 71% (David), DPNZ 68% (David), Palace 53% at 99.5
     average (with the field at 100). Opens stays above target for David (~88% at x0.45): narrower than ~8 ms is the "darts fly off" feel David
     complained about, so the floor is held there (wip/s4/window-retune.md). tops_tune rows are Season 3's live values, so S4 ignores them. */
  /* Round 2 (ChatGPT 7.5, P1: don't cut forgiveness twice): the near-miss ramp has its own scale (rs) and never goes under .7, so a slightly late
     release costs a little, not a lot; Tour Card .6 like the Palace (it was a wall at .5: a mid player 28-31%). Entry/exit grid, 3 timing skills
     x 7 levels: wip/s4/window-retune.md. */
  const TUNE_S4=Object.freeze({win:Object.freeze([1,.7,.45,.45,.5,.6,.6]),rs:Object.freeze([1,.7,.7,.7,.7,.7,.7]),ramp:TUNE_BAKED.ramp});
  const S4=!!window.TOPS_S4FLAG,TB=S4?TUNE_S4:TUNE_BAKED;
  const TUNE={win:TB.win.slice(),ramp:TB.ramp.slice(),rs:S4&&TUNE_S4.rs?TUNE_S4.rs.slice():null,src:S4?'s4':'baked',at:null,rows:0};
  /* ChatGPT P2-1: only real numbers (or numeric strings, as PostgREST sends numeric) count; null, '', booleans and duplicate tiers are refused */
  const num=v=>(typeof v==='number')?v:(typeof v==='string'&&v.trim()!==''&&!isNaN(v))?Number(v):NaN;
  const okW=v=>Number.isFinite(v)&&v>=.5&&v<=1.5,okR=v=>Number.isFinite(v)&&v>=0&&v<=120;
  /* ChatGPT P2-2: the read gives up after 6 s (baked values stay); every match records which values it used (s3_result tw/tr/tsrc/tat) */
  const TUNE_TIMEOUT=6000;
  const restT=async(path)=>{const ac=typeof AbortController==='function'?new AbortController():null;const tm=setTimeout(()=>{try{ac&&ac.abort();}catch(e){}},TUNE_TIMEOUT);
    try{const r=await fetch(LB.url+'/rest/v1/'+path,{headers:{'apikey':LB.key,'Authorization':'Bearer '+LB.key},signal:ac?ac.signal:undefined});if(!r.ok)throw new Error(path.split('?')[0]+' '+r.status);return await r.json();}finally{clearTimeout(tm);}};
  async function tuneLoad(){try{const rows=await restT('tops_tune?select=tier,win_scale,ramp_ms,updated_at&order=tier.asc');if(!Array.isArray(rows))throw new Error('not a list');
      const w=TUNE_BAKED.win.slice(),r=TUNE_BAKED.ramp.slice();let n=0,last=null;const seen=new Set();
      for(const x of rows){if(!x||typeof x!=='object')continue;const t=num(x.tier);if(!Number.isInteger(t)||t<0||t>6||seen.has(t))continue;seen.add(t);const ws=num(x.win_scale),rm=num(x.ramp_ms);if(okW(ws))w[t]=ws;if(okR(rm))r[t]=rm;n++;if(typeof x.updated_at==='string'&&(!last||x.updated_at>last))last=x.updated_at;}
      if(!n)throw new Error('no rows');TUNE.win=w;TUNE.ramp=r;TUNE.src='db';TUNE.at=last;TUNE.rows=n;L('tune_load',{win:w,ramp:r,at:last});
    }catch(e){L('tune_fail',{m:String(e&&e.message||e).slice(0,80)});}}
  const tierIx=t=>{t=Number(t);return Number.isInteger(t)&&t>=0&&t<=6?t:0;};
  window.TOPS_TUNE={snap(t){t=tierIx(t);return Object.freeze({tier:t,win:TUNE.win[t],ramp:TUNE.ramp[t]*(TUNE.rs?TUNE.rs[t]:TUNE.win[t]),src:TUNE.src,at:TUNE.at});},state:()=>JSON.parse(JSON.stringify(TUNE)),baked:TUNE_BAKED,load:tuneLoad};
  if(on()&&!S4)tuneLoad();
  /* ChatGPT P1-1: the snapshot is taken before the game builds the match (from the match's own tier), then attached as soon as S exists;
     throw parameters are first computed at the first press (startPull), after this. Every career entry (Circuit, hub, money match) passes mode 'career'. */
  if(typeof beginMatch==='function'){const _bmt=beginMatch;beginMatch=function(o){let snap=null;try{if(on()&&o&&o.mode==='career'){const t=Number.isInteger(o.tier)?o.tier:((career()&&career().tier)|0);snap=TOPS_TUNE.snap(t);}}catch(e){}
    const r=_bmt.apply(this,arguments);try{const s=SS();if(s)s.tune=snap;}catch(e){}return r;};}
  window.TOPS_BESTLEG=BESTLEG;window.TOPS_HISTORY=HISTORY;
})();
