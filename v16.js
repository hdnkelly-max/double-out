<script>
/* ENG-RESET (Hayden 14:14 / 14:19, Overseer 14:16 / 14:20): a fresh page between matches, on every device.
   Match 1 is always smooth on Hayden's iPhone and match 2 isn't (47 matches), so after each match, once its result is saved locally and in the
   cloud, the game reloads the page behind a loading screen and opens straight on the hub: every match runs on a fresh page, like match 1.
   - When: the player is back on the hub after a match (finished or quit) and nothing is open over it (reward card, card pack, perk, message,
     Menu). Never during a match. Never after an online match (the room would drop). A new match started first cancels it.
   - Saves first: the save is written locally, then pushed to the cloud and confirmed (NET.cloudAt), pending tops_darts rows are flushed, and
     every in-flight request to the game's server (perf rows, recorder) has to finish without an error, all within 5 s. If anything fails or
     times out, there is no reset: the hub stays as it is today.
   - After the reload: title, splash and login are skipped; the hub opens on the same career/Run slot and tab. The loading bar follows the
     real boot steps. reset_ms (reset start -> hub ready) and how many resets this session go in the next perf rows (dev.t20.reset_ms/reset_n).
   - Test switch: hub Menu "Test: no fresh start between matches" (q20 'noreset') turns it off. */
(function(){
const FK='tops_reset_go',NK='tops_reset_n';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ld=()=>document.getElementById('loading');
/* Experience's loading screen (exp-load, Hayden approved 14:36): TOPS_LOAD.set(p,label), .next({k,t,s}), .done(). Before the reload the
   screen has already finished once (boot), so the old page paints the bar itself while it saves. */
const paintOld=(p,tip)=>{const l=ld();if(!l)return;l.classList.remove('gone','ld-done');const b=document.getElementById('ldBar'),pc=document.getElementById('ldPct'),t=document.getElementById('ldTip');const v=Math.max(0,Math.min(1,p));
 if(b)b.style.width=(v*100).toFixed(1)+'%';if(pc)pc.textContent=Math.round(v*100)+'%';if(t&&tip)t.textContent=tip;l.setAttribute('aria-valuenow',String(Math.round(v*100)));};
const bar=(p,tip)=>{if(window.TOPS_RESETTING&&window.TOPS_LOAD)TOPS_LOAD.set(p,tip);else paintOld(p,tip);};
/* requests to the game's server, so a reset waits for them and knows if one failed */
const NQ={n:0,fail:0};
if(window.fetch&&!window.fetch.__rs){const F=window.fetch;window.fetch=function(u){let url='';try{url=String((u&&u.url)||u);}catch(e){}if(!/supabase\.co/.test(url)||/\/tops_log\b/.test(url))return F.apply(this,arguments);/* the recorder's own rows answer 409 when one was already kept: that is no reason to stay on a used page (26 Dec, Hayden's semi-final) */NQ.n++;
  return F.apply(this,arguments).then(r=>{NQ.n--;if(!r.ok)NQ.fail++;return r;},e=>{NQ.n--;NQ.fail++;throw e;});};window.fetch.__rs=1;}
const off=()=>{try{return !!(window.TOPS_q20has&&TOPS_q20has('noreset'));}catch(e){return false;}};
const live=()=>typeof S!=='undefined'&&S&&!S.done;
/* QUIET FRESH START (24 Dec, look-perf; ?quietreset=0 off, remembered): the reload used to cover the hub with a loading screen 2.5 s after the player got back to it, in the middle of
   whatever he was reading. Every match still starts on a fresh page, but the reload now waits for the next start (ENG-RESET-ALL below), where a loading screen with the next opponent
   on it belongs anyway. Same saves-first rules, same fallback. */
const QUIET=(()=>{try{const v=new URLSearchParams(location.search).get('quietreset');if(v==='0'||v==='1')localStorage.setItem('tops_quietreset',v);return localStorage.getItem('tops_quietreset')!=='0';}catch(e){return true;}})();
let played=false,lastOnline=false,busy=false,watchT=null,glLost=false;
/* THE PHONE DROPPED THE GRAPHICS (26 Dec: Hayden's semi-final had black players and darts; the iPhone threw the WebGL context away at the end of the quarter-final and three.js could not put every picture back).
   Nothing on this page can be trusted to look right again, so a fresh page comes at the first safe moment: from the hub without waiting for the next start, or, in a Circuit match that is kept (sgLive), at once: the
   hub then offers to resume it. Never online. One mid-match reload in three minutes, so a phone that keeps losing it is not sent round in circles. */
const LK='tops_gl_reload';
function onLost(){glLost=true;try{if(live())setTimeout(midMatch,1200);}catch(e){}}
function midMatch(){try{if(document.visibilityState!=='visible'){document.addEventListener('visibilitychange',()=>setTimeout(midMatch,600),{once:true});return;}
 if(!live()||busy||off()||lastOnline||S.online||window.__noGL||(window.NET&&NET.room)||!S.s3)return;if(Date.now()-(+sessionStorage.getItem(LK)||0)<180000)return;
 const rec=typeof sgLiveRead==='function'&&sgLiveRead();if(!rec||!rec.s3||!(window.TOPS_S3&&TOPS_S3._liveOk&&TOPS_S3._liveOk(rec)))return;
 /* one uninterrupted step: nothing can land between the checks above, the save and the reload, so a winning dart is either settled before it (then live() is false) or thrown again from the kept turn. The save has to
    read back from this phone at its own number, or the page stays. Nothing is earned inside a match, and a push the reload cuts off is sent again by the next page from this same save (sv decides). */
 persist();const back=JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)||'null');if(!back||(back.sv||0)!==(save.sv||0)){window.TOPS_LOG&&TOPS_LOG.log('gl_reload',{at:'match',no:'save'});return;}
 sessionStorage.setItem(LK,String(Date.now()));busy=true;try{window.TOPS_LOG&&TOPS_LOG.log('gl_reload',{at:'match'});}catch(e){}location.reload();}catch(e){busy=false;console.warn('gl reload',e);}}
setTimeout(()=>{try{const cv=V&&V._qa&&V._qa.canvas?V._qa.canvas():document.querySelector('canvas');if(cv)cv.addEventListener('webglcontextlost',onLost);}catch(e){try{const cv=document.querySelector('canvas');if(cv)cv.addEventListener('webglcontextlost',onLost);}catch(x){}}},0);
const RS=window.TOPS_RESET={state:()=>({played:played&&(!QUIET||busy),/* what the hub's own pop-ups wait on: no reload is coming while the player is on it */owed:played,quiet:QUIET,busy,off:off(),pending:!!watchT}),progress:(p,t)=>bar(p,t),last:null};

/* ---- after a match: wait for a clear hub, then save and reload ---- */
/* the watch starts with the match and acts once it's over: the hub is often shown under the result screen at the match's end, and the
   reward card, level reveal, card pack and messages then close over it without calling showHub again */
const bm=beginMatch;beginMatch=function(o){if(watchT){clearInterval(watchT);watchT=null;}const r=bm.apply(this,arguments);try{played=true;lastOnline=!!((o&&o.online)||(typeof S!=='undefined'&&S&&S.online));watch();}catch(e){}return r;};
/* the hub must stay clear for 2.5 s: the reward card opens ~0.85 s after the result screen and the card welcome 0.7 s after the hub, and a
   reward card still to show (C3.pending) blocks it outright, since its achievement payout runs when the card opens */
function watch(){if(watchT)clearInterval(watchT);const t0=Date.now();let clearSince=0;watchT=setInterval(()=>{try{if(busy)return;if(live()){clearSince=0;return;}/* cheap while a match is live */
  /* Gene's phone (6 Dec): the hub counted as clear for 2.5 s before a slow result screen had drawn, so the reload came first and the recap, level-up and cards never showed. While the finished match is still the current one (the result Continue hands it on), wait for it: Continue, Quit and every other way out hand it on (S = null), and nothing reloads while a recap is still due. */
  if(typeof S!=='undefined'&&S&&S.done&&!S.online){clearSince=0;return;}
  if(Date.now()-t0>3600000||!played){clearInterval(watchT);watchT=null;return;}
  if(hubClear()&&!(window.C3&&C3.pending&&C3.pending())){if(!clearSince)clearSince=Date.now();if(Date.now()-clearSince>=2500){clearInterval(watchT);watchT=null;if(QUIET&&!glLost){try{window.TOPS_LOG&&TOPS_LOG.log('reset_held',{});}catch(e){}}else go('match');}}else clearSince=0;}catch(e){}},300);}
const hubClear=()=>{try{if(document.visibilityState!=='visible')return false;const rbOn=!!document.getElementById('rbApp')&&!document.getElementById('rbApp').hidden;if(!rbOn&&$('hub').hidden)return false;
  if(document.getElementById('rbMenuSheet'))return false;if(document.querySelector('#result:not([hidden]),#perk:not([hidden]),#msg:not([hidden]),#lvFirst,.tcpk,.tc-sheet,#c3rw:not([hidden]),#rbApp.rb-resmode'))return false;/* the reward card, and the rebrand's Result screen drawn inside #rbApp over it */const hp=document.getElementById('hubPop');if(hp&&!hp.hidden&&hp.getClientRects().length)return false;
  const W=innerWidth,H=innerHeight;return [[W/2,H/2],[W/2,H*.25],[W/2,H*.8]].every(([x,y])=>{const e=document.elementFromPoint(x,y);return !!(e&&(e.closest('#rbApp')||e.closest('#hub')));});}catch(e){return false;}};
async function go(why,launch){const here=()=>{if(launch)runLaunch(launch);};/* ENG-RESET-ALL: a start that can't take the fresh start still starts, here */
 if(busy)return;if(off()||lastOnline||window.__noGL||(window.NET&&NET.room)){played=false;here();return;}/* never online or in a room: the reload would drop it */if(live())return;
 busy=true;const t0=Date.now();const log=(k,d)=>{try{window.TOPS_LOG&&TOPS_LOG.log(k,d);}catch(e){}};
 bar(.08,'Saving your match');
 let ok=true,why2='';
 try{
  try{persist();}catch(e){ok=false;why2='local';}
  const signed=!!(window.NET&&NET.user&&NET.sb);NQ.fail=0;
  /* ChatGPT P1: the cloud ack must be for this exact save. The game's debounced push is cancelled and this page sends the save itself, and
     only the server's ok for this call counts (the server refuses an older sv, so a slower earlier push can't overwrite it) */
  if(ok&&signed){let snap='';try{clearTimeout(NET.pushT);snap=JSON.stringify(save);}catch(e){ok=false;why2='push';}
   const sv=save.sv||0;let pok=null;try{(window.TOPS_S4SAVE&&TOPS_S4SAVE.active()?TOPS_S4SAVE.pushNow().then(r=>({data:r})):NET.sb.rpc(TOPS_SAVE_NS.rpc,{p_data:save})).then(r=>{pok=!!(r&&!r.error&&r.data&&r.data.ok);if(pok)NET.cloudAt=Date.now();},()=>{pok=false;});}catch(e){pok=false;}
   const dl=window.TOPS_DARTS_FLUSH?TOPS_DARTS_FLUSH():Promise.resolve(true);
   const until=Date.now()+5000;let dok=null;dl.then(v=>{dok=v!==false;},()=>{dok=false;});
   while(ok&&Date.now()<until){if(pok!==null&&dok!==null&&NQ.n===0)break;if(pok===false)break;await sleep(60);bar(.08+.2*Math.min(1,(Date.now()-t0)/2500));}
   if(ok&&pok!==true){ok=false;why2='cloud';}else if(ok&&dok!==true){ok=false;why2='darts';}else if(ok&&NQ.n!==0){ok=false;why2='pending';}else if(ok&&NQ.fail){ok=false;why2='server';}
   else{try{if(JSON.stringify(save)!==snap){ok=false;why2='changed';}}catch(e){ok=false;why2='changed';}}
   RS.sv=sv;}
  else if(ok){/* guest: the save is local; perf rows wait in local storage; let any request in flight finish */const until=Date.now()+3000;while(NQ.n>0&&Date.now()<until)await sleep(60);}
 }catch(e){ok=false;why2='error';}
 if(!ok||live()){log('reset_skip',{why:why2||'live',ms:Date.now()-t0,start:launch?launch.fn:null});RS.last={skipped:why2||'live'};const l=ld();if(l)l.classList.add('gone');busy=false;played=false;here();return;}
 const n=(+sessionStorage.getItem(NK)||0)+1;
 try{sessionStorage.setItem(NK,String(n));sessionStorage.setItem(FK,JSON.stringify({t:t0,saveMs:Date.now()-t0,run:!!(window.isRun&&isRun()),tab:(window.hubTab&&hubTab.cur)||null,why,sv:save.sv||0,launch:launch||null}));}catch(e){busy=false;played=false;here();return;}
 /* the Next up card on the new page's loading screen, from its first frame (exp-load reads sessionStorage 'tops_reset') */
 /* Q&D 30 Nov hotfix: on the Circuit (Season 3/4) the next opponent is the Circuit's, not the old ladder's nextOpponent() (it said
    'vs Old Trev' before a semi-final against Shazza). Circuit on + an event live: its opponent, event and round; Circuit on + nothing
    live: no card (better none than a wrong one); the old ladder (the Run) as before. */
 try{const c=career();let card=null;const S3o=window.TOPS_S3&&TOPS_S3.on&&TOPS_S3.on()&&!(window.isRun&&isRun());
  if(S3o){const v=TOPS_S3.view(),lv=v&&v.live;if(lv&&lv.opp&&lv.opp.name)card={k:'Next up',t:'vs '+lv.opp.name,s:[lv.n,lv.roundName].filter(Boolean).join(' · ')};}
  else if(c&&window.nextOpponent&&!(window.isRun&&isRun()&&c.lives===0)){const no=nextOpponent();const T=TIERS[c.tier]||{};if(no&&no.oppName)card={k:'Next up',t:'vs '+no.oppName,s:T.name||''};}
  if(card)sessionStorage.setItem('tops_reset',JSON.stringify(card));else sessionStorage.removeItem('tops_reset');}catch(e){try{sessionStorage.removeItem('tops_reset');}catch(e2){}}
 log('reset_go',{n,save_ms:Date.now()-t0,start:launch?launch.fn:null});bar(.3,'Setting up the oche…');
 setTimeout(()=>{try{location.reload();}catch(e){}},30);}
RS.go=go;

/* ---- ENG-RESET-ALL (Overseer 18:55, 18 Nov): every match starts on a fresh page ----
   The hub-idle trigger above misses any path that starts the next match without 2.5 s on the hub (result -> message -> Drill, a quick tap on
   the Practice tab). So each way of starting a match is gated too: if this page has already played a match, the start is held, the saves are
   confirmed exactly as above, and the page reloads with that start in the flag; the new page opens the hub and makes the same start, so the
   launcher's own work (fees, the next fixture, a new Run) happens once, on the fresh page. The launcher's mode flags (S_money, S_adv,
   S_lightXP, S_hard: set by the caller just before) travel with it. Online and room matches never reset (as above). A start that comes in any
   other way plays on this page and is logged (reset_untagged) so it can be added. If the saves can't be confirmed, the start runs here. */
const LAUNCHERS=['playNext','playPractice','startDrill','playLocal','moneyMatch','playRevenge'];const ORIG={};let launching=false;
const flagsNow=()=>{const f={};try{f.S_money=S_money;f.S_adv=S_adv;f.S_lightXP=S_lightXP;}catch(e){}try{f.S_hard=S_hard;}catch(e){}return f;};
const flagsSet=f=>{if(!f)return;try{if('S_money' in f)S_money=f.S_money;if('S_adv' in f)S_adv=f.S_adv;if('S_lightXP' in f)S_lightXP=f.S_lightXP;}catch(e){}try{if('S_hard' in f)S_hard=f.S_hard;}catch(e){}};
const needFresh=()=>played&&!live()&&!busy&&!lastOnline&&!off()&&!window.__noGL&&!(window.NET&&NET.room)&&!(window.C3&&C3.pending&&C3.pending());/* a reward card still to show keeps its payout in memory: never reload over it */
function runLaunch(L){try{flagsSet(L.flags);launching=true;if(L.bm){beginMatch(L.bm);}else{const f=ORIG[L.fn]||window[L.fn];if(typeof f==='function')f.apply(window,L.args||[]);}}catch(e){try{console.warn('reset_start_fail',L&&L.fn,String(e&&e.message||e));window.TOPS_LOG&&TOPS_LOG.log('reset_start_fail',{fn:L&&L.fn,e:String(e&&e.message||e).slice(0,80)});}catch(x){}}finally{launching=false;}}
const jsonOk=a=>{try{return JSON.stringify(a)!==undefined&&JSON.parse(JSON.stringify(a))!=null;}catch(e){return false;}};
LAUNCHERS.forEach(n=>{try{const f=window[n];if(typeof f!=='function')return;ORIG[n]=f;const w=function(){const args=[].slice.call(arguments);
  if(!launching&&busy)return;/* ChatGPT P1: a fresh start is already under way: this tap is dropped (the first one starts its match on the new page, or here if the saves fail) */
  if(!launching&&needFresh()&&jsonOk(args)){go('start',{fn:n,args,flags:flagsNow()});return;}launching=true;try{return f.apply(this,arguments);}finally{launching=false;}};w.__rsw=f;window[n]=w;}catch(e){}});
/* buttons bound to a launcher itself before this file ran (btn.onclick = playNext) are pointed at the gated one */
try{document.querySelectorAll('button,[onclick],a,div').forEach(el=>{const h=el.onclick;if(typeof h==='function'){for(const n of LAUNCHERS){if(ORIG[n]&&h===ORIG[n]){el.onclick=window[n];break;}}}});}catch(e){}
/* the exhibition invite starts its match directly (tc/core.js): its options are plain data and nothing runs before them, so the start itself
   travels; any other direct start is logged */
{const bm2=beginMatch;beginMatch=function(o){if(!launching&&busy&&!(o&&o.online))return;if(!launching&&needFresh()&&!(o&&o.online)){if(o&&o.tcExh&&jsonOk(o)){go('start',{fn:'beginMatch',bm:o,flags:flagsNow()});return;}
  let who='';try{const st=String(new Error().stack||'');const m=st.match(/at ([A-Za-z_$][\w$]*)/g)||st.match(/^([A-Za-z_$][\w$]*)@/mg)||[];who=m.slice(1,4).join(' ').slice(0,80);}catch(e){}try{window.TOPS_LOG&&TOPS_LOG.log('reset_untagged',{mode:o&&o.mode,practice:!!(o&&o.practice),who});}catch(e){}}
 return bm2.apply(this,arguments);};}

/* ---- the cover (Overseer 16:44): the page starts with the loading screen on top and everything else hidden ('tops-pre', built into the
   head); it lifts only when the screen the boot lands on is up, two frames after, so the old title / splash never paint ---- */
const lift=()=>{const d=document.documentElement;window.TOPS_LDHOLD=false;window.TOPS_BOOTHOLD=false;const go=()=>{/* the page's own pre-paint hold (Experience's TOPS_PRE, released once the new look is installed) is left to its owner */if(!window.TOPS_PRE)d.classList.remove('tops-pre');/* the game's own way out (#loading.gone): the loader fills its bar and fades on that (Experience's observer) */try{const l=ld();if(l)l.classList.add('gone');}catch(e){}};
 try{requestAnimationFrame(()=>requestAnimationFrame(go));setTimeout(()=>{if(d.classList.contains('tops-pre'))go();},300);/* hidden tab: no frames */}catch(e){go();}};
/* ENG-CHARCACHE: ask for the player's and the next opponent's character files now and after every match, so the next match builds the
   real figures (BUG-AVATAR: the default player; BUG-BEARD: a figure rebuilt around a late file) */
const preload=()=>{try{if(!window.TOPS_PRELOAD)return;/* the hair library after the character files, so it doesn't hold them up */{/* 24 Dec: the clips (2.7 MB) start once the loading screen is gone, not beside the files the first screen needs */const q=()=>{const l=ld();if(l&&!l.classList.contains('gone'))return setTimeout(q,500);setTimeout(()=>{try{window.TOPS_LOADANIMS&&TOPS_LOADANIMS();}catch(e){}},1200);};q();}/* walk clips: fetched in the hub, never at walk-on start (iPhone cold page showed an empty walkway) */setTimeout(()=>{try{window.TOPS_LOADHAIR&&TOPS_LOADHAIR();}catch(e){}},2500);const L=[];try{L.push([save.look||null,save.name||'You']);}catch(e){}try{const c=career();const n=c&&(c.next||(window.nextOpponent&&nextOpponent()));if(n&&n.oppName){let lk=null;try{lk=window.oppLookFor?oppLookFor(n):(window.lookFor?lookFor(n.oppName):null);}catch(e){}L.push([lk,n.oppName]);}}catch(e){}TOPS_PRELOAD(L);}catch(e){}};
setTimeout(preload,0);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(preload,500);});
/* ENG-CHARCACHE (Q&D P1 on 3.51): the held start used to run 60 ms after the hub opened, before the character files were parsed, so both
   figures were the stand-in for the whole match. It now waits for the player's file and the opponent's when the start names it (practice, drill,
   next fixture, revenge, exhibition), at most 6 s; the hair library comes after them and isn't waited for (a dead network still starts). An opponent the launcher picks itself
   is swapped in when its file lands (V.swapOppStand). */
const figsThen=(L,go)=>{let keys=[],done=false,meK=null;const t0=Date.now();
 try{const lookOf=n=>{try{return window.oppLookFor?oppLookFor(n):(window.lookFor?lookFor(n.oppName):null);}catch(e){return null;}};
  const CK=window.TOPS_CHARKEY;if(!CK)throw new Error('no charKey');keys.push(CK(save.look||null,save.name||'You'));meK=[keys[0]];try{const tk=window.TOPS_TRME&&TOPS_TRME();if(tk){keys.push(tk);meK.push(tk);}}catch(e){}
  const bm=L.bm;let n=null;if(bm&&bm.oppName)n=bm;else if(L.fn==='playNext'){const c=career();n=c&&(c.next||(window.nextOpponent&&nextOpponent()));}
  else if(L.fn==='playPractice')n={oppName:'Practice'};else if(L.fn==='startDrill')n={oppName:'Drill'};else if(L.fn==='playRevenge'){try{const v=window.V3?V3():null,R=v&&v.rev;if(R&&R.name)n={oppName:R.name};}catch(e){}}
  if(n&&n.oppName){const lk=(L.bm&&L.bm.oppLook)||(L.fn==='playNext'?lookOf(n):(window.lookFor?lookFor(n.oppName):null));keys.push(window.TOPS_OPPKEY?TOPS_OPPKEY(lk,n.oppName):CK(lk,n.oppName));}}catch(e){console.warn('reset_figs keys',e&&e.message);}
 keys=keys.filter((k,i,a)=>k&&k!=='remy'&&a.indexOf(k)===i);try{keys.forEach(k=>{const r=TOPS_RIGS();if(!r.ids.includes(k)&&!r.waitIds.includes(k)&&window.TOPS_LOADCHAR)TOPS_LOADCHAR(k);});}catch(e){}
 try{window.TOPS_LOADANIMS&&TOPS_LOADANIMS();}catch(e){}/* the walk clips are part of 'ready' (6 s cap like the opponent): without them the walk-on holds on an empty shot */
 const noWalk=L.fn==='playPractice'||L.fn==='startDrill'||L.fn==='moneyMatch';/* practice, drills and money matches never walk on (walkOnStart returns for them): they do not wait for the clip file */ const animsOk=()=>{try{return noWalk||!window.TOPS_ANIMSREADY||TOPS_ANIMSREADY();}catch(e){return true;}};
 const ready=()=>{try{const r=TOPS_RIGS();return animsOk()&&keys.every(k=>r.ids.includes(k)||!r.waitIds.includes(k));}catch(e){return true;}};
 const meReady=()=>{try{const r=TOPS_RIGS();return (meK||[]).every(k=>!keys.includes(k)||r.ids.includes(k)||!r.waitIds.includes(k));}catch(e){return true;}};
 /* DQ 6 Dec: the player's own figure is never swapped in mid-match (only the opponent is, V.swapOppStand), so on a slow phone a player
    file that misses 6 s means the whole match on the stand-in. The opponent keeps the 6 s cap; the player's own files (the rig and, with Tripo, their own model) get up to 12 s.
    Only waits while that file is still loading: a failed or dead load drops out of waitIds and starts at once, as before. */
 const step=()=>{if(done)return;const ok=ready(),ms=Date.now()-t0;if(ok||(ms>=6000&&meReady())||ms>=12000){done=true;try{const d={ms,ok,me:meReady(),keys:keys.join(',')};window.TOPS_LOG&&TOPS_LOG.log('reset_figs',d);console.info('reset_figs '+JSON.stringify(d));}catch(e){}go();return;}setTimeout(step,50);};
 setTimeout(step,60);};
/* ---- the fresh page: straight to the hub ---- */
let flag=null;try{flag=JSON.parse(sessionStorage.getItem(FK)||'null');sessionStorage.removeItem(FK);}catch(e){flag=null;}
if(flag&&Date.now()-flag.t<120000){
 window.TOPS_RESETTING=flag;bar(.35,'Setting up the oche…');
 /* the game hides the loading screen when the rig is in (and at 9 s): hold that until the hub is ready (on this element only), so the bar
    keeps following the real steps instead of jumping to 100 % */
 let done=false;window.TOPS_LDHOLD=true;/* game4 skips its own #loading.gone while this is set (rig in, 9 s fallback) */
 const finish=(why)=>{if(done)return;done=true;window.TOPS_LDHOLD=false;const ms=Date.now()-flag.t;window.TOPS_RESET_MS=ms;window.TOPS_RESET_N=+sessionStorage.getItem(NK)||1;
  /* ENG-RIGCACHE: where the reset's time goes, as ms after the old page asked for the reload: the new page's start, its scripts all read
     (DOMContentLoaded), the player model in, the hub open, done (also in the perf row as reset_parts) */
  let parts=null;try{const t0=Math.round(performance.timeOrigin||(Date.now()-performance.now()));const nv=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
   parts={nav:t0-flag.t,dcl:nv?Math.round(t0+nv.domContentLoadedEventEnd-flag.t):null,rig:rigAt?rigAt-flag.t:null,hub:hubAt?hubAt-flag.t:null,done:ms,src:window.TOPS_RIGSRC||null};}catch(e){}
  window.TOPS_RESET_PARTS=parts;RS.last={ms,why,saveMs:flag.saveMs,parts};
  try{window.TOPS_LOG&&TOPS_LOG.log('reset_done',{ms,save_ms:flag.saveMs,why,start:flag.launch?flag.launch.fn:null});}catch(e){}/* a held start (Walk on / Play): the loading screen stays until that match is on (or 12 s), so the hub never flashes between them (CI saw it on a slow runner) */if(flag.launch&&hubAt){const S0=typeof S!=='undefined'?S:null,tl=Date.now(),iv=setInterval(()=>{let on=false;try{on=typeof S!=='undefined'&&!!S&&S!==S0&&!S.done;}catch(e){}if(on||Date.now()-tl>12000){clearInterval(iv);lift();}},100);}else lift();
  /* ENG-RESET-ALL: the start the old page held, made here once the hub is up */if(flag.launch&&hubAt){const L=flag.launch;figsThen(L,()=>runLaunch(L));}};
 let hubAt=0,rigAt=0;const toHub=()=>{if(hubAt)return true;hubAt=Date.now();try{const lg=$('login');if(lg)lg.hidden=true;if(flag.run){if(!isRun())switchSlot('run');}else if(isRun())switchSlot('career');}catch(e){}
  try{showHub();}catch(e){}try{if(flag.tab&&window.hubTab)hubTab(flag.tab);}catch(e){}bar(.8,'Opening the hub…');return true;};
 /* the hub opens as soon as the rig is in: the local save is the one just confirmed in the cloud, so nothing waits for the network. The
    boot's own end (showTitle after the cloud pull when signed in, showLogin when the network or the session isn't there) is turned into a
    hub refresh for the next 30 s, so the player stays on the hub; a signed-in boot still adopts the cloud copy (the same save) as usual. */
 const tb=Date.now();/* BUG-MENU (David, Android, 17 Nov): this guard turned the PLAYER's own "Main menu" into a hub refresh for 30 s after every
     between-match reset, so Main menu did nothing right after a match. It is for the boot's own calls only; a menu the player taps says so with
     TOPS_USERNAV(fn) (explicit, ChatGPT P1: never "any tap in the last second"), and that call goes through. */
  let userNav=0,userDone=0;window.TOPS_USERNAV=fn=>{userNav++;userDone=1;try{return fn();}finally{userNav--;}};
  /* once the player has picked a screen himself, the guard is over: a late boot call must not pull him back to the hub */
  const boot=()=>Date.now()-tb<30000&&!userNav&&!userDone;
  const st=showTitle;showTitle=function(){if(boot()){if(!hubAt)return toHub();try{showHub();if(flag.tab&&window.hubTab)hubTab(flag.tab);}catch(e){}return;}return st.apply(this,arguments);};
 const sl=showLogin;showLogin=function(){if(boot()){if(!hubAt)toHub();try{const lg=$('login');if(lg)lg.hidden=true;}catch(e){}return;}return sl.apply(this,arguments);};
 /* bar: rig in, hub shown, character files and venue settled; capped so a slow file can't hold the screen */
 const t1=Date.now();const tick=setInterval(()=>{try{let p=.35;const rig=V&&V._qa&&V._qa.rigReady&&V._qa.rigReady();if(rig){p=.6;if(!rigAt)rigAt=Date.now();if(!hubAt)toHub();}if(hubAt)p=.8;let settled=false;try{const r=TOPS_RIGS();settled=!((r.wait&&r.wait.length)||r.loading);}catch(e){settled=true;}
   if(hubAt&&rig){clearInterval(tick);finish(settled?'ready':'hub');return;}/* ENG-RIGCACHE: the hub draws no 3D, so the opponents' character files keep loading behind it instead of holding the loader (up to 1.5 s more) *//* a character file still loading lands on the hub as usual */bar(p);
   /* Q&D P1 (Experience fix): a held start (Continue event, Walk on, Play) is never dropped on a slow phone. Before, if the player model
      wasn't in by 9 s the page gave up ('nohub'): no hub, so the start the player tapped was thrown away and their next tap went to whatever
      showed up (the Cards are here sheet). Now, with a start held, the hub opens at the cap whether the model is in or not, and finish()
      makes the start (the match itself waits for the model as on any page). Without a held start: as before */
   if(Date.now()-t1>9000&&flag.launch&&!hubAt){try{toHub();}catch(e){}}
   if(Date.now()-t1>9000){clearInterval(tick);if(!hubAt){/* the boot never reached title or login (e.g. a join link): let it carry on */}finish(hubAt?'cap':'nohub');if(!hubAt){try{st.call(window);}catch(e){}/* never leave an unusable screen: the normal title */}}}catch(e){}},150);
 /* ChatGPT P1: on this page the save just confirmed in the cloud is the floor. A cloud copy older than it (a stale read, a slow replica) is
    never adopted over it for the first 60 s; the local one is pushed again instead. A newer copy (another device) is adopted as before. */
 if(typeof netAdopt==='function'){const na=netAdopt;netAdopt=function(cloud){try{if(Date.now()-tb<60000&&cloud&&(cloud.sv||0)<(flag.sv||0)){try{window.TOPS_LOG&&TOPS_LOG.log('reset_keep_local',{cloud:cloud.sv||0,local:flag.sv||0});}catch(e){}RS.keptLocal=(RS.keptLocal|0)+1;try{cloudPush(true);}catch(e){}return;}}catch(e){}return na.apply(this,arguments);};}
 /* sound: the reload drops the audio unlock; the first tap on the hub brings it back, as Continue on the title does */
 const un=()=>{try{audioInit();}catch(e){}['pointerup','touchend','keydown'].forEach(t=>document.removeEventListener(t,un,true));};['pointerup','touchend','keydown'].forEach(t=>document.addEventListener(t,un,true));
}else if(window.TOPS_PRE?TOPS_PRE.on():document.documentElement.classList.contains('tops-pre')){
 window.TOPS_LDHOLD=true;window.TOPS_BOOTHOLD=true;/* game4 skips its own #loading.gone (rig in, 9 s) while this is set */
 /* a launch (cold, or a normal reload): the boot ends on login (no session / no network) or on the title after the cloud pull (signed in).
    Hold the loading screen until that call has run and the rig is in (the game's own rule), so the player never sees the title drawn
    before the cloud save landed or the old layout under the new one. 9 s without the rig still lifts on the boot's end (as the game's own
    fallback did). Never lifted onto an unfinished boot: see below. */
 const t0=Date.now()-Math.round(performance.now());/* page start */let end=0;/* the boot's end is marked by netBoot itself (TOPS_BOOTEND), which may come before this script is parsed */
 /* the bar on a launch is the loader's own (Experience); Engine only holds and lifts it */
 let slow=0,iabN=0;
 const tick=setInterval(()=>{try{if(!end&&window.TOPS_BOOTEND)end=TOPS_BOOTEND;const rig=V&&V._qa&&V._qa.rigReady&&V._qa.rigReady();
   /* ENG-RIGCACHE (Overseer 19:32): the loader never lifts onto a screen the boot hasn't finished. Past 15 s with the boot unfinished (a session
      or cloud read that hasn't answered) it stays and says so; it lifts when the boot ends, or at 45 s onto the complete offline login screen
      (the same screen as no network). If the cloud answers later, the boot's own showTitle replaces it with the up-to-date title. */
   const el=Date.now()-t0;
   /* in-app browsers (Messenger, Facebook, Instagram, WhatsApp, Gmail...): past 5 s on the loading screen, say plainly how to get out (AUTHGUARD, 11 Dec) */
   if(!end&&el>5000&&!iabN){iabN=1;try{const UA=navigator.userAgent||'',IOS=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1);
    const inApp=/[?&]inapp=1/.test(location.search)||/FBAN|FBAV|FB_IAB|Instagram|Messenger|WhatsApp|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Twitter|Pinterest|GSA\/|; wv\)/.test(UA)||(IOS&&!/Safari\//.test(UA)&&!navigator.standalone&&!/CriOS|FxiOS|EdgiOS/.test(UA));
    const ld=document.getElementById('loading');if(inApp&&ld&&(!/[?&]authguard=0(&|$)/.test(location.search)&&window.TOPS_AUTHGUARD!==0)){const b=/Android/.test(UA)?'Chrome':'Safari',n=document.createElement('div');n.id='ldIab';n.setAttribute('role','status');
     n.style.cssText='position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 110px);z-index:6;box-sizing:border-box;padding:12px 14px;border-radius:10px;background:#101819;border:1px solid rgba(255,255,255,.18);color:#eef3f2;font:600 14px/1.4 system-ui,sans-serif;text-align:center';
     n.innerHTML='This app’s browser may block Google sign-in.<br>Tap ••• or the share icon, then <b>Open in '+b+'</b>.';ld.appendChild(n);}}catch(e){}}
   if(end&&iabN){try{const nb=document.getElementById('ldIab');if(nb)nb.remove();}catch(e){}}/* the boot finished: the note goes with it */
   if(!end&&el>15000&&!slow){slow=1;try{TOPS_LOAD.set(0,'Slow connection · still loading…');}catch(e){}try{window.TOPS_LOG&&TOPS_LOG.log('boot_slow',{ms:el,rig:!!rig});}catch(e){}}
   if(!end&&el>45000){clearInterval(tick);try{const nb=document.getElementById('ldIab');if(nb)nb.remove();}catch(e){}/* the cover lifts: the in-app note goes with it */window.TOPS_BOOT_MS=el;try{window.TOPS_LOG&&TOPS_LOG.log('boot_cover',{ms:el,cap:'offline'});}catch(e){}
    window.TOPS_BOOT_COVERED=1;/* 5 Dec (doc 105): the boot is NOT cancelled any more (it used to bump NET.bootGen here, which dropped a late session and the sign-in listener); netBoot itself ignores a late answer once the player has moved on */
    try{showLogin();const st=$('loginStatus');if(st)st.textContent='Can’t reach the server. Check your connection and try again.';window.TOPS_LOGIN_RETRY&&TOPS_LOGIN_RETRY(true);}catch(e){}lift();return;}
   if(end&&(rig||Date.now()-t0>9000||(window.TOPS_S3FLAG&&Date.now()-end>700&&document.readyState!=='loading'))){/* 24 Dec: the title and sign-in are 2D now, so they no longer wait for the player model (up to 9 s on a slow phone); portraits fill in when it lands */clearInterval(tick);window.TOPS_BOOT_MS=Date.now()-t0;try{window.TOPS_LOG&&TOPS_LOG.log('boot_cover',{ms:TOPS_BOOT_MS,rig:!!rig});}catch(e){}lift();}}catch(e){}},100);
}
})();

/* time to first throw (Engine, 9 Dec): how long a player takes from opening the game, and from the match going live, to their first dart. Telemetry only (TOPS_LOG
   ttft_match / ttft). open_s counts from the first page of this tab session (it survives the fresh-page reloads between matches); match_s from the match going live. */
;(function(){try{
 const t0=Math.round(performance.timeOrigin||0)||Date.now();let tab=0;try{tab=+sessionStorage.getItem('tops_open_t')||0;if(!tab){tab=t0;sessionStorage.setItem('tops_open_t',''+tab);}}catch(e){tab=t0;}/* from the navigation start (a slow load ran 40+ s before this script did, and open_s read short by that) */
 const L=(k,d)=>{try{window.TOPS_LOG&&TOPS_LOG.log(k,d);}catch(e){}};const r1=ms=>Math.round(ms/100)/10;
 let mAt=0,d0=0,nM=0;const list=[];window.TOPS_TTFT={list,last:()=>list[list.length-1]||null};
 setInterval(()=>{try{
  if(typeof S==='undefined'||!S||typeof save==='undefined'||!save)return;
  const now=Date.now();
  if(S.done){mAt=0;return;}
  const mode=S.drill?'drill':S.practice?'practice':(S.opts&&S.opts.mode)||'match',tier=S.opts?S.opts.tier:null;
  if(!mAt){mAt=now;d0=save.darts|0;nM++;L('ttft_match',{open_s:r1(now-tab),page_s:r1(performance.now()),mode,tier,n:nM});return;}
  if((save.darts|0)>d0){const e={open_s:r1(now-tab),match_s:r1(now-mAt),page_s:r1(performance.now()),mode,tier,n:nM,first:nM===1};list.push(e);L('ttft',e);mAt=-1;d0=1e12;}
 }catch(e){}},250);
}catch(e){}})();
</script>
