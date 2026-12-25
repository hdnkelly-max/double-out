const fs=require('fs');
const eng=fs.readFileSync('engine.js','utf8');let g4=fs.readFileSync('game4.js','utf8');
/* S4 LAUNCH (Career): the launch's three-line change to game4.js (protected) is applied here ONLY for test/staging builds (TOPS_GAME4_LAUNCH=1);
   for real it's Hayden's edit (wip/s4/game4_launch.patch). Once applied in game4.js, this is a no-op. */
/* the maintenance build (TOPS_MAINT=1) carries the same edit: it plays the archive on its own slot */
if(process.env.TOPS_GAME4_LAUNCH==='1'||process.env.TOPS_MAINT==='1')g4=require('./tools/launch/game4_launch.js').apply(g4);
const g=g4.replace('ENGINE',()=>eng);
const head0=fs.readFileSync('head3.html','utf8'),body=fs.readFileSync('body4.html','utf8');
/* S4 first open (Experience): the flag and the Season 4 loader/hold go in before the loader markup, so the first frame is already Season 4 */
/* THE SEASON 5 SWITCH is the next line, SEASON5_ON. ON for the release Hayden ordered (25 Dec: the season goes out with the look). ONE-LINE OFF: make it false and release.
   ON: the page carries Season 4's launch and save files and Season 5's, and tc/s5/pick.js picks one pair: Season 4, as today, until the server says Season 5 is open. So a release can go
   live before, during or after the launch steps (docs/look/SEASON5.md). OFF: Season 4's two files only, byte for byte.
   For tests: TOPS_SEASON5=1 a page that is always Season 5, 0 the OFF page, auto the ON page. */
const SEASON5_ON=true;
const S5M=process.env.TOPS_SEASON5||(SEASON5_ON?'auto':'0'),SEASON5=S5M!=='0';
const s4boot=fs.existsSync('tc/s4boot.html')?fs.readFileSync('tc/s4boot.html','utf8').replace('"__SEASON__"',SEASON5?'var(--ssn,"Season 4")':'"Season 4"').replace('__S4LOGO__',fs.existsSync('assets/ui/logo_tops.webp')?'data:image/webp;base64,'+fs.readFileSync('assets/ui/logo_tops.webp').toString('base64'):'assets/ui/logo_tops.webp'):'';
const BUILD=String(Date.now());
// ENG-RIGCACHE (Engine 19:40 + Experience): the update check used to re-download the whole page (6.5 MB, no-store) on every load and every
// between-match reset. It now reads version.json (a few bytes, written by this build, so it always matches TOPS_BUILD), 3 s after the page
// has loaded (never competing with the player model download), never on a between-match reset page (v16 sets TOPS_RESETTING), never mid-match,
// once per build per session; offline or missing = silent.
const upd=`<script>window.TOPS_BUILD="${BUILD}";(function(){try{if(location.protocol==='file:')return;function chk(){try{if(window.TOPS_RESETTING)return;var q=new URLSearchParams(location.search);var base=location.pathname.replace(/[^/]*$/,'');fetch(base+'version.json?cb='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(j){var v=j&&String(j.build||'');if(!/^\\d+$/.test(v)||v===window.TOPS_BUILD||+v<+window.TOPS_BUILD)return;if(document.body&&document.body.classList.contains('lk-match'))return;var k='tops-upd-'+v;if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1');q.set('v',v);location.replace(location.pathname+'?'+q.toString());}).catch(function(){});}catch(e){}}if(document.readyState==='complete')setTimeout(chk,3000);else addEventListener('load',function(){setTimeout(chk,3000);});}catch(e){}})();</script>\n`;
const NM='node_modules/three/examples/js/';
const exr=fs.readFileSync(NM+'libs/fflate.min.js','utf8')+';\n'+fs.readFileSync(NM+'loaders/EXRLoader.js','utf8');
const envB64=n=>fs.readFileSync('env/'+n+'.exr.js','utf8').split('base64,')[1].split("'")[0];
const mo=fs.readFileSync(NM+'libs/meshopt_decoder.js','utf8');
const envs=`<script>${exr}</script>\n<script>${mo}\n;(function(){const G=THREE.GLTFLoader;if(!G)return;THREE.GLTFLoader=function(m){const l=new G(m);if(window.MeshoptDecoder)l.setMeshoptDecoder(MeshoptDecoder);return l;};THREE.GLTFLoader.prototype=G.prototype;})();window.TOPS_ASSETS=(Math.min(screen.width,screen.height)<700)?'assets/m/':'assets/';</script>\n<script>window.TOPS_ENV=${JSON.stringify({pub:envB64('apartment'),club:envB64('lobby'),stage:envB64('hall')})};</script>\n`;
/* @when (tools/split/split.js): in the split page these modules are fetched, in their place, only when the expression is true: the street, and the bench proof, are hidden behind their flags */
const when=(expr,code)=>`<script>/*@when ${expr}*/\n${code}</script>\n`;const BENCH="/[?&](bench|scene)=1/.test(location.search)||localStorage.tops_bench==='1'||localStorage.tops_scene==='1'";
const c3=fs.readFileSync('career3.js','utf8');
const v3=fs.existsSync('v03.js')?fs.readFileSync('v03.js','utf8'):'';
const v4=fs.existsSync('v04.js')?fs.readFileSync('v04.js','utf8'):'';
const v41=fs.existsSync('v041.js')?fs.readFileSync('v041.js','utf8'):'';
const v5=fs.existsSync('v05.js')?fs.readFileSync('v05.js','utf8'):'';
const v51=fs.existsSync('v051.js')?fs.readFileSync('v051.js','utf8'):'';
const v6=fs.existsSync('v06.js')?fs.readFileSync('v06.js','utf8'):'';
const v7=fs.existsSync('v07.js')?fs.readFileSync('v07.js','utf8'):'';
const v8=fs.existsSync('v08.js')?fs.readFileSync('v08.js','utf8'):'';
const v9=fs.existsSync('v09.js')?fs.readFileSync('v09.js','utf8'):'';
const v10=fs.existsSync('v10.js')?fs.readFileSync('v10.js','utf8'):'';
const v11=fs.existsSync('v11.js')?fs.readFileSync('v11.js','utf8'):'';
const v12=fs.existsSync('v12.js')?fs.readFileSync('v12.js','utf8'):'';
const v13=fs.existsSync('v13.js')?fs.readFileSync('v13.js','utf8'):'';
const v14=fs.existsSync('v14.js')?fs.readFileSync('v14.js','utf8'):'';
const v15=fs.existsSync('v15.js')?fs.readFileSync('v15.js','utf8'):'';/* CAR-S career backup + confirm */
const v16=fs.existsSync('v16.js')?fs.readFileSync('v16.js','utf8'):'';/* ENG-RESET fresh page between matches */
const s3c=fs.existsSync('tc/s3.js')?`<script>${fs.readFileSync('tc/circuit.js','utf8')}\n${fs.readFileSync('tc/s3.js','utf8')}</script>\n`:'';
/* S4 HOME LADDER (Career): pure functions over career().home; window.TOPS_HOME only with ?s4=1, inert without it */
const s4h=(fs.existsSync('tc/home.js')?`<script>${fs.readFileSync('tc/home.js','utf8')}</script>\n`:'')+(fs.existsSync('tc/homecat2.js')?`<script>${fs.readFileSync('tc/homecat2.js','utf8')}</script>\n`:'')+(fs.existsSync('tc/homeitems.js')?`<script>${fs.readFileSync('tc/homeitems.js','utf8')}</script>\n`:'');/* S3 Circuit career (Career): engine + wiring, off unless the s3 flag is on */
/* S4 EVERY FORMAT (Career, Producer 29 Nov: in the branch, Q&D releases it): the match-rules engine, pure functions; it only sets window.TOPS_FORMATS when ?s4=1 is on, so without the flag it is inert */
/* S4 FACES (Director, docs 99/100/102): the face-kit recipes for the 50 S4 cast and the 16 pros; sets TOPS_FACEKIT only with ?s4=1 */
const s4h2=fs.existsSync('tc/s4h2h.js')?`<script>${fs.readFileSync('tc/s4h2h.js','utf8')}</script>\n`:'';
const s4mst=fs.existsSync('tc/s4masters.js')?`<script>${fs.readFileSync('tc/s4masters.js','utf8')}</script>\n`:'';
const s4fk=fs.existsSync('tc/s4faces.js')?`<script>${fs.readFileSync('tc/s4faces.js','utf8')}</script>\n`:'';
const s4ib=fs.existsSync('tc/s4inbox.js')?`<script>${fs.readFileSync('tc/s4inbox.js','utf8')}</script>\n`:'';
const s4ret=fs.existsSync('tc/s4return.js')?`<script>${fs.readFileSync('tc/s4return.js','utf8')}</script>\n`:'';
const s4rt=fs.existsSync('tc/s4rwtiers.js')?`<script>${fs.readFileSync('tc/s4rwtiers.js','utf8')}</script>\n`:'';
const s4rd=fs.existsSync('tc/s4rwdir.js')?`<script>${fs.readFileSync('tc/s4rwdir.js','utf8')}</script>\n`:'';
const s4ob=fs.existsSync('tc/s4onboard.js')?`<script>${fs.readFileSync('tc/s4onboard.js','utf8')}</script>\n`:'';
const s4sn=fs.existsSync('tc/s4savenudge.js')?`<script>${fs.readFileSync('tc/s4savenudge.js','utf8')}</script>\n`:'';
const s4cast=fs.existsSync('tc/s4cast.js')?`<script>${fs.readFileSync('tc/s4cast.js','utf8')}</script>\n`:'';   /* S4 cast pins (default on, ?faces=0 off): a pinned, sex-matched Tripo model per opponent name; Tripo-only stand-in */
const s4nt=fs.existsSync('tc/s4notoy.js')?`<script>${fs.readFileSync('tc/s4notoy.js','utf8')}</script>\n`:'';   /* S4 no toy art (?oldart=1 restores it; default ON): one flag the exposure sites read */
const s4pc=fs.existsSync('tc/s4pace.js')?`<script>${fs.readFileSync('tc/s4pace.js','utf8')}</script>\n`:'';   /* S4 first-session reward pacing (?pace=1, off unless set): loser catch-up floor + net-of-entry result line */
const s4q=fs.existsSync('tc/s4queue.js')?`<script>${fs.readFileSync('tc/s4queue.js','utf8')}</script>\n`:'';   /* S4 notice queue (backlog 60): one corner notice at a time, held behind full-screen moments. DEFAULT ON, ?queue=0 off */
const s4hbs=fs.existsSync('tc/s4hubsettle.js')?`<style>${fs.readFileSync('tc/s4hubsettle.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4hubsettle.js','utf8')}</script>\n`:'';   /* backlog 47 + 53: hub first, night settlement. DEFAULT ON, ?hubsettle=0 off. After s4pace (wraps the same result call) */
const s4rn=fs.existsSync('tc/s4ring.js')?`<script>${fs.readFileSync('tc/s4ring.js','utf8')}</script>\n`:'';   /* S4 timing ring comprehension (default on, ?ring=0 off): honest pull line, lime in the window, 2-dart hint */
const s4tp=fs.existsSync('tc/s4tips.js')?`<script>${fs.readFileSync('tc/s4tips.js','utf8')}</script>\n`:'';   /* S4 tips (DEFAULT ON for new careers, OFF for experienced saves; Settings toggle + ?tips=0/1): hides first-time coaching only, never live game info */
const s4dc=fs.existsSync('tc/s4decider.js')?`<script>${fs.readFileSync('tc/s4decider.js','utf8')}</script>\n`:'';   /* S4 decider (backlog 42, DEFAULT ON, ?decider=0 off): gold rim + DECIDING LEG banner in the last leg; presentation only */
const s4ta=fs.existsSync('tc/s4throwanim.js')?`<script>${fs.readFileSync('tc/s4throwanim.js','utf8')}</script>\n`:'';   /* S4 throwanim (backlog 34, DEFAULT ON, ?throwanim=0 off): the player's Tripo figure releases, opens the hand, follows through and recovers like the opponent; presentation only */
const s4cl=fs.existsSync('tc/s4circlink.js')?`<script>${fs.readFileSync('tc/s4circlink.js','utf8')}</script>\n`:'';
const s4f=fs.existsSync('tc/formats.js')?`<script>${fs.readFileSync('tc/formats.js','utf8')}\n${fs.existsSync('tc/s4match.js')?fs.readFileSync('tc/s4match.js','utf8'):''}\n${['tc/boards.js','tc/s4boards.js'].filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n')}\n${['tc/living.js','tc/s4groups.js','tc/s4league.js','tc/tab.js','tc/towncareer.js','tc/introcard.js','tc/levelrewards.js'].filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n')}</script>\n`:'';   /* + tc/s4match.js: the formats in the real match, also ?s4=1 only *//* S3 Circuit career (Career): engine + wiring, off unless the s3 flag is on */
const dg=fs.existsSync('dartgeo.json')?`<script>window.TOPS_DG_RAW=${fs.readFileSync('dartgeo.json','utf8')}</script>\n`:'';
// collectibles (cards, packs, cabinet, exhibitions): tc/
const tcf=n=>fs.existsSync('tc/'+n)?fs.readFileSync('tc/'+n,'utf8'):'';
const tc=tcf('core.js')?`<style>${tcf('cards.css')}\n${tcf('tc.css')}</style>\n<script>${tcf('cards.js')}\n${tcf('data.js')}\n${tcf('cards4.js')}\n${tcf('fx.js')}\n${tcf('core.js')}\n${tcf('venue.js')}\n${tcf('pubfx.js')}\n${tcf('cab3d.js')}</script>\n`:'';
// rebrand (EXP-REBRAND): new menu set behind ?rebrand=1; installs nothing when off
// EXP-S3C Season 3 (Experience): rb/s3.js goes before rb.js (rb.js reads TOPS_S3UI)
// every file under s3/ is a Vinyl redo of the repo path after 's3/' (Director's rule: same name and size); the build lists them so the page
// knows which old paths have a redo (the release copies s3/ to the site alongside assets/)
const s3walk=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?s3walk(d+'/'+e.name):[d+'/'+e.name]):[];
// assets/ is gitignored here (it lives on main), so the list of redone paths is also kept in s3/have.json (Director/Experience add to it with each batch)
const s3man=[...new Set(s3walk('s3').filter(f=>/\.(jpe?g|png|webp)$/i.test(f)&&!/^s3\/town\//.test(f))/* s3/town is the S4 town's own art, not redos */.map(f=>f.slice(3)).concat(fs.existsSync('s3/have.json')?JSON.parse(fs.readFileSync('s3/have.json','utf8')):[]))].sort();
const s3=fs.existsSync('rb/s3.js')?`<style>${fs.existsSync('rb/s3.css')?fs.readFileSync('rb/s3.css','utf8'):''}</style>\n<script>window.TOPS_S3_HAVE=${JSON.stringify(s3man)};\n${fs.readFileSync('rb/s3.js','utf8')}</script>\n`:'';
const rb=s3+(fs.existsSync('rb/rb.js')?`<style>${fs.existsSync('rb/rb-lime.css')?fs.readFileSync('rb/rb-lime.css','utf8'):''}${fs.readFileSync('rb/rb.css','utf8')}</style>\n<script>${fs.readFileSync('rb/rb.js','utf8')}</script>\n`:'');
/* S4 LEGENDS (Engine, Slice 1): finals ceremonies; on for everyone, own switch tops_s4cer (?s4cer=0 turns it off). Last, so its wrappers sit outside everyone's */
const s4=fs.existsSync('tc/s4.js')?`<script>${fs.readFileSync('tc/s4.js','utf8')}</script>\n`:'';
/* Music (Engine): the six venue tracks on the menus, for everyone; own switch tops_music (?music=0 = Lee's old two-track loop) */
const mu=fs.existsSync('tc/music.js')?`<script>${fs.readFileSync('tc/music.js','utf8')}</script>\n`:'';
/* S4 hub redesign (Experience wip/s4/hub, built in by Engine): reshapes the menus behind ?s4=1 (tops_s4); installs nothing when off */
/* S4 match screen (Engine): the TV score bug, behind ?s4=1 (tops_s4); last, so it wraps updateUI/renderRoutes after every other layer */
const s4c2=fs.existsSync('tc/s4cr2.js')?`<style>${fs.readFileSync('tc/s4cr2.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4cr2.js','utf8')}</script>\n`:'';
const s4pk=fs.existsSync('tc/s4pick.js')?`<style>${fs.readFileSync('tc/s4pick.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4pick.js','utf8')}</script>\n`:'';
const s4bg0=fs.existsSync('tc/s4bug.js')?`<style>${fs.readFileSync('tc/s4bug.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4bug.js','utf8')}</script>\n`:'';
const s4lp=fs.existsSync('tc/s4loop.js')?`<style>${fs.existsSync('tc/s4tok.css')?fs.readFileSync('tc/s4tok.css','utf8'):''}${fs.readFileSync('tc/s4loop.css','utf8')}</style>\n${when(BENCH,fs.readFileSync('tc/s4loop.js','utf8'))}`:'';
const s4mom=fs.existsSync('tc/s4mom.js')?`<style>${fs.readFileSync('tc/s4mom.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4mom.js','utf8')}</script>\n`:'';
const s4fd=fs.existsSync('tc/s4feed.js')?`<script>${fs.readFileSync('tc/s4feed.js','utf8')}</script>\n`:'';
const s4ui=fs.existsSync('tc/s4ui.js')?`<script>${fs.readFileSync('tc/s4ui.js','utf8')}</script>\n`:'';
const s4pl=fs.existsSync('tc/s4play.css')?`<style>${fs.readFileSync('tc/s4play.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4play.js','utf8')}</script>\n`:'';
const s4obj=fs.existsSync('tc/s4objective.js')?`<script>${fs.readFileSync('tc/s4objective.js','utf8')}</script>\n`:'';   /* S4 career objective line on the debrief (Builder), ?objective=1 only */
const s4oh=fs.existsSync('tc/s4objhub.js')?`<script>${fs.readFileSync('tc/s4objhub.js','utf8')}</script>\n`:'';   /* backlog 17 and 48: next-objective line and calendar on the Home hub, ON by default, ?objective=0 kills (Builder, 14 Dec). Loads before the house so its UI.wire runs first */
/* S4 loop fix (Experience/Engine, backlog 8 and 47): ?loop=1 only (LOOP_DEFAULT_ON in the file is the release switch) */
const s4lf=fs.existsSync('tc/s4loopfix.js')?`<style>${fs.readFileSync('tc/s4loopfix.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4loopfix.js','utf8')}</script>\n`:'';
/* same rule as the page0 list (see MODULE LIST RULE below): one module per line, load order */
const s4bgMods=[
  s4bg0,
  s4pk,
  s4c2,
  s4lp,
  s4fd,
  s4mom,
  s4ui,
  s4pl,
  s4obj,
  s4lf
];
const s4bg=s4bgMods.join('');
const s4hb=fs.existsSync('rb/s4hub.js')?`<style>${fs.readFileSync('rb/s4hub.css','utf8')}</style>\n<script>${fs.readFileSync('rb/s4hub.js','utf8')}</script>\n`:'';
/* S4 Palace season screen (Career; Experience wip/s4/palace-season): after the hub, behind ?s4=1 */
const s4pal=fs.existsSync('rb/s4palace.js')?`<style>${fs.readFileSync('rb/s4palace.css','utf8')}</style>\n<script>${fs.readFileSync('rb/s4palace.js','utf8')}</script>\n`:'';
/* S4 living circuit screens (Career; Experience wip/s4/living-circuit): Back Page, Rivals, Hall of Fame, first night back, walk-on v a rival; behind ?s4=1 */
const s4liv=fs.existsSync('rb/s4living.js')?`<style>${fs.readFileSync('rb/s4living.css','utf8')}</style>\n<script>${fs.readFileSync('rb/s4living.js','utf8')}</script>\n`:'';
/* S4 town (Engine, slice 1): Tūī Downs, the street as the landing, behind ?s4=1 (tops_s4). GENERATED: tools/town/build.py */
const tn=fs.existsSync('tc/town.js')?(()=>{const t=fs.readFileSync('tc/town.js','utf8'),m='window.TOPS_TOWN_SCENE={mount};\n})();\n',i=t.indexOf(m);if(i<0)throw new Error('build: tc/town.js has no scene end');return when("/[?&]town=1(&|$)/.test(location.search)||(!window.TOPS_LAUNCH&&localStorage.tops_town==='1')",t.slice(0,i+m.length))+`<script>${t.slice(i+m.length)}</script>\n`;})():'';
/* S4 LAUNCH (Career): tc/launch.js decides the season and the save slot before game4.js runs (inert until its LAUNCH_ON); tc/rollover.js is the
   Season 4 save layer (rollover, compare-and-set saves, conflicts, pause), inert unless the launch is on */
let launchSrc=fs.existsSync('tc/launch.js')?fs.readFileSync('tc/launch.js','utf8'):'';
/* the maintenance and launch builds can't be made without their safety layers (ChatGPT maint r1 P1) */
if(process.env.TOPS_MAINT==='1'&&(!launchSrc.trim()||!fs.existsSync('tc/rollover.js')||!fs.readFileSync('tc/rollover.js','utf8').trim()))throw new Error('build: the maintenance build needs tc/launch.js and tc/rollover.js');
if(/const LAUNCH_ON = true;/.test(launchSrc)&&(!fs.existsSync('tc/rollover.js')||!fs.readFileSync('tc/rollover.js','utf8').trim()))throw new Error('build: the launch needs tc/rollover.js');
/* fail closed (ChatGPT impl r1 P1-6): tools/launch/game4_launch.js gate() */
if(launchSrc)launchSrc=require('./tools/launch/game4_launch.js').gate(launchSrc,g4,process.env.TOPS_GAME4_LAUNCH==='1',process.env.TOPS_MAINT==='1');
/* Season 5's pair beside Season 4's, each through the same gate */
const s5two=(five,four)=>SEASON5?`if(window.TOPS_GO5){\n${five}\n}else{\n${four}\n}`:four;
const s5launch=SEASON5?require('./tools/launch/game4_launch.js').gate(fs.readFileSync('tc/s5/launch.js','utf8'),g4,process.env.TOPS_GAME4_LAUNCH==='1',process.env.TOPS_MAINT==='1'):'';
const s5pick=SEASON5?(()=>{const m=g4.match(/const LB=\{url:'([^']+)',key:'([^']+)'/);if(!m)throw new Error('build: no server address for tc/s5/pick.js');return `<script>${fs.readFileSync('tc/s5/pick.js','utf8').replace('__LBURL__',()=>m[1]).replace('__LBKEY__',()=>m[2]).replace('var FORCE = null;',()=>S5M==='1'?'var FORCE = true;':'var FORCE = null;')}</script>\n`;})():'';
const s4lh=launchSrc?s5pick+`<script>${s5two(s5launch,launchSrc)}</script>\n`:'';
const s4l=fs.existsSync('tc/rollover.js')?`<script>${s5two(SEASON5?fs.readFileSync('tc/s5/rollover.js','utf8'):'',fs.readFileSync('tc/rollover.js','utf8'))}</script>\n`:'';
/* S4 older screens, set 1 (Engine; Experience wip/s4/redesign/set1): Title, Login, Play online, Menu, behind ?s4=1; last, so it wraps showTitle/showLogin/openMultiplayer after every other layer */
const s4s1=fs.existsSync('tc/s4set1.js')?`<style>${fs.readFileSync('tc/s4set1.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4set1.js','utf8')}</script>\n`:'';
const s4ev=fs.existsSync('tc/s4events.js')?`<script>${fs.readFileSync('tc/s4events.js','utf8')}</script>\n`:'';
const s4tk=fs.existsSync('tc/s4hubtk.css')?`<style>${fs.readFileSync('tc/s4hubtk.css','utf8')}</style>\n<script>try{if(new URLSearchParams(location.search).get('hubtk')!=='0')document.body.classList.add('hubtk')}catch(e){document.body.classList.add('hubtk')}</script>\n`:'';   /* backlog 46: hub design tokens, every rule under body.hubtk, on by default, ?hubtk=0 forces off (rel4) */
const s4zb=fs.existsSync('tc/s4zbtn.css')?`<style>${fs.readFileSync('tc/s4zbtn.css','utf8')}</style>\n`:'';
/* S4 friend match flow (Experience, backlog 59): one-tap invite, a series score for the rematch, a You tag; ?friend=1 only (FRIEND_DEFAULT_ON at the top of tc/s4friend.js is the release switch). The css goes to the script as a string and is only used when the flag is on. */
const s4fnd=fs.existsSync('tc/s4friend.js')?`<script>window.TOPS_S4FRIEND_CSS=${JSON.stringify(fs.existsSync('tc/s4friend.css')?fs.readFileSync('tc/s4friend.css','utf8'):'')};\n${fs.readFileSync('tc/s4friend.js','utf8')}</script>\n`:'';
const s4s3=fs.existsSync('tc/s4set3.js')?`<style>${fs.readFileSync('tc/s4set3.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4set3.js','utf8')}</script>\n`:'';
const s4s4=fs.existsSync('tc/s4set4.js')?`<style>${fs.readFileSync('tc/s4set4.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4set4.js','utf8')}</script>\n`:'';
const s4ftp=fs.existsSync('tc/s4ftp.js')?`<script>${fs.readFileSync('tc/s4ftp.js','utf8')}</script>\n`:'';
const s4s2=fs.existsSync('tc/s4set2.js')?`<style>${fs.readFileSync('tc/s4set2.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4set2.js','utf8')}</script>\n`:'';
/* S4 walk-ons (Engine): real walk-on songs (YouTube) on an entrance screen, style-track fallback; nothing unless ?s4=1 (tops_s4). After music.js */
const wo=fs.existsSync('tc/walkon.js')?`<script>${fs.readFileSync('tc/walkon.js','utf8')}</script>\n`:'';
/* S4 set 5 (Experience builds, exp-s4-polish): money match offer, dart compare, promotion card, posters, exhibition; behind ?s4=1 */
const s4s5=fs.existsSync('tc/s4set5.js')?`<style>${fs.readFileSync('tc/s4set5.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4set5.js','utf8')}</script>\n`:'';
/* S4 polish (Experience builds, exp-s4-polish): punch-list fixes on top of Engine's screens, behind ?s4=1; last of all */
const s4p=fs.existsSync('tc/s4polish.js')?(fs.existsSync('tc/s4polish.css')?`<style>${fs.readFileSync('tc/s4polish.css','utf8')}</style>\n`:'')+`<script>${fs.readFileSync('tc/s4polish.js','utf8').replace('__S4P_DAIRY__',fs.existsSync('tc/polish/v_dairy.jpg')?'data:image/jpeg;base64,'+fs.readFileSync('tc/polish/v_dairy.jpg').toString('base64'):'')}</script>\n`:'';
const s4fr=fs.existsSync('tc/s4first.js')?`<style>${fs.readFileSync('tc/s4first.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4first.js','utf8')}</script>\n`:'';
const s4fdt=fs.existsSync('tc/s4firstdart.js')?`<script>${fs.readFileSync('tc/s4firstdart.js','utf8')}</script>\n`:'';   /* FIRSTDART (default on, ?firstdart=0 off): a new player's New career skips the creator; the creator comes back as a chip after match one */
const s4kp=fs.existsSync('tc/s4keep.js')?`<style>${fs.readFileSync('tc/s4keep.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4keep.js','utf8')}</script>\n`:'';
const s4sl=fs.existsSync('tc/s4homeslots.js')?`<style>${fs.readFileSync('tc/s4homeslots.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4homeslots.js','utf8')}</script>\n`:'';
const s4out=fs.existsSync('tc/s4outside.js')?`<style>${fs.readFileSync('tc/s4outside.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4outside.js','utf8')}</script>\n`:'';   // Career: the outside view (repairs + picture)
const s4hs=(fs.existsSync('tc/s4homecz.js')?`<script>${fs.readFileSync('tc/s4homecz.js','utf8')}</script>\n`:'')+(fs.existsSync('tc/s4homefx.js')?`<script>${fs.readFileSync('tc/s4homefx.js','utf8')}</script>\n`:'')+(fs.existsSync('tc/s4house.js')?`<style>${fs.readFileSync('tc/s4house.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4house.js','utf8')}</script>\n`:'')+(fs.existsSync('tc/s4cardroom.js')?`<script>${fs.readFileSync('tc/s4cardroom.js','utf8')}</script>\n`:'');
/* the house hub, first run, slots and stage (Engine) go before the polish pass, which is last of all */
const s4fm=fs.existsSync('tc/s4form.js')?`<style>${fs.readFileSync('tc/s4form.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4form.js','utf8')}</script>\n`:'';   /* S4 Form / Level up screen (Experience), ?s4=1 only */
const s4in=fs.existsSync('tc/s4intro.js')?`<style>${fs.readFileSync('tc/s4intro.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4intro.js','utf8')}</script>\n`:'';   /* S4 match intro (Experience), ?s4=1 only */
const s4oi=fs.existsSync('tc/s4oppidentity.js')?`<script>${fs.readFileSync('tc/s4oppidentity.js','utf8')}</script>\n`:'';   /* backlog 22: opponent identity line on the match intro and tonight cards. DEFAULT ON, ?opp22=0 off. Presentation only */
const s4ph=fs.existsSync('tc/s4phone.js')?`<style>${fs.readFileSync('tc/s4phone.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4phone.js','utf8')}</script>\n`:'';   /* S4 Phone tab (Experience), ?s4=1 only */
/* S4 Big Stage (Experience builds, exp-s4-bigstage): crowd by level, caller by level, MC, camera cuts at the walk-on and the match-winning dart; behind ?s4=1; after everything that wraps callVisit/introCard */
const s4bs=fs.existsSync('tc/bigstage.js')?`<style>${fs.readFileSync('tc/bigstage.css','utf8')}</style>\n<script>${fs.readFileSync('tc/bigstage.js','utf8').replace('__BS_ART__',()=>fs.readFileSync('s4/stage/art/crowd_art.json','utf8')).replace('__BS_STAGE__',()=>fs.readFileSync('s4/stage/art/stage_art.json','utf8'))}</script>\n`:'';
/* S4 big-score payoff (Engine 11 Dec): edge flash + ring + 180 kick on 100/140/180 and big checkouts; behind ?bsp=1; wraps flash() so it loads after everything that does */
const s4bp=fs.existsSync('tc/bigpay.js')?`<script>${fs.readFileSync('tc/bigpay.js','utf8')}</script>\n`:'';
/* S4 bust cue and missed match dart beat (Engine 11 Dec, backlog 37/38); behind ?bust=1; wraps flash() and land(), so it loads after everything that does */
const s4bu=fs.existsSync('tc/s4bust.js')?`<script>${fs.readFileSync('tc/s4bust.js','utf8')}</script>\n`:'';
const s4bl=fs.existsSync('tc/s4bustleg.js')?`<script>${fs.readFileSync('tc/s4bustleg.js','utf8')}</script>\n`:'';   /* bust restore chips + first-bust coaching and the deciding-leg atmosphere (Feel and Juice, backlog 37 + 42): DEFAULT ON, ?bustleg=0 off; presentation only, reads S, called by tc/s4bust.js */
const s4il=fs.existsSync('tc/s4introlen.js')?`<script>${fs.readFileSync('tc/s4introlen.js','utf8')}</script>\n`:'';   /* match intro length (Polish, backlog 23): routine matches get the short start and a self-closing card, big ones keep the full walk-on; DEFAULT ON, ?intro23=0 off; wraps beginMatch and fastIntroOK, after tc/s4intro.js */
const s4lv=fs.existsSync('tc/s4lvup.js')?`<style>${fs.readFileSync('tc/s4lvup.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4lvup.js','utf8')}</script>\n`:'';   /* S4 level up (Experience), ?s4=1 only */
const s4mx=fs.existsSync('tc/s4max.js')?`<style>${fs.readFileSync('tc/s4max.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4max.js','utf8')}</script>\n`:'';   /* S4 the 180 moment (Engine), ?s4=1 only; after tc/core.js (it wraps achVisit too) */
const s4tt=fs.existsSync('tc/s4toast.js')?`<style>${fs.readFileSync('tc/s4toast.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4toast.js','utf8')}</script>\n`:'';   /* S4 micro toast (Experience), ?s4=1 only; after s4max */
const s4py=fs.existsSync('tc/s4payoff.js')?`<style>${fs.readFileSync('tc/s4payoff.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4payoff.js','utf8')}</script>\n`:'';   /* S4 payoff (Engine, backlog 12 + 13): the 180 tail (ribbon, crowd lift, 2.6 s) and the winning-double impact beat; DEFAULT ON, ?payoff=0 off; wraps achVisit, achToast and endLeg, so it loads after tc/s4max.js */
const s4co=fs.existsSync('tc/s4checkout.js')?`<style>${fs.readFileSync('tc/s4checkout.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4checkout.js','utf8')}</script>\n`:'';   /* S4 checkout + bed tag (Engine, backlog 40 + 41): a pill naming the aimed bed and what that dart does to the score; DEFAULT ON, ?checkout=0 off; reads only, loads after tc/s4payoff.js */
const s4pr=fs.existsSync('tc/s4pressure.js')?`<script>${fs.readFileSync('tc/s4pressure.js','utf8')}</script>\n`:'';   /* checkout pressure (Feel and Juice, backlog 20): corner vignette + low heartbeat on a finish, by stakes; DEFAULT ON, ?pressure=0 off; presentation only; after s4co */
const s4xh=fs.existsSync('tc/s4xphist.js')?`<script>${fs.readFileSync('tc/s4xphist.js','utf8')}</script>\n`:'';   /* backlog 30 + 51: next XP reward line (Locker Loadout, Home hub when it fits) and the personal bests sheet (Locker Stats); read only, ON by default, ?xphist=0 per tab kills; loads late so its UI.wire paints after the hub and Locker are drawn */
const s4tw=fs.existsSync('tc/s4trophyown.js')?`<script>${fs.readFileSync('tc/s4trophyown.js','utf8')}</script>\n`:'';   /* backlog 44: tap a trophy in Locker > Trophies for the win sheet (event, week, date, opponent and score when the save kept them, what it earned); read only, ON by default, ?trophy=0 per tab kills; loads after s4xphist so its UI.wire paints after the Locker is drawn */
const s4ca=fs.existsSync('tc/s4cash.js')?`<style>${fs.readFileSync('tc/s4cash.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4cash.js','utf8')}</script>\n`:'';   /* S4 prize money count-up (Experience), ?s4=1 only */
const s4be=fs.existsSync('tc/s4best.js')?`<style>${fs.readFileSync('tc/s4best.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4best.js','utf8')}</script>\n`:'';   /* S4 NEW BEST stamps (Experience), ?s4=1 only */
const s4rp=fs.existsSync('tc/s4rip.js')?`<style>${fs.readFileSync('tc/s4rip.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4rip.js','utf8')}</script>\n`:'';   /* S4 pack rip (Experience), ?s4=1 only */
const s4rv=fs.existsSync('tc/s4rival.js')?`<style>${fs.readFileSync('tc/s4rival.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4rival.js','utf8')}</script>\n`:'';   /* S4 rival beaten (Experience), ?s4=1 only */
const s4pm=fs.existsSync('tc/s4promo.js')?`<style>${fs.readFileSync('tc/s4promo.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4promo.js','utf8')}</script>\n`:'';   /* S4 promotion polish (Experience), ?s4=1 only */
const s4p45=fs.existsSync('tc/s4promo45.js')?`<style>${fs.readFileSync('tc/s4promo45.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4promo45.js','utf8')}</script>\n`:'';   /* backlog 45: promotion ceremony venue preview + milestone record, DEFAULT ON, ?promo45=0 off for that tab */
const s4ck=fs.existsSync('tc/s4cheeky.js')?`<style>${fs.readFileSync('tc/s4cheeky.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4cheeky.js','utf8')}</script>\n`:'';   /* S4 cheeky moments (Experience), ?s4=1 only */
const s4hw=fs.existsSync('tc/s4housewow.js')?`<style>${fs.readFileSync('tc/s4housewow.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4housewow.js','utf8')}</script>\n`:'';   /* S4 house payoff (Experience), ?s4=1 only */
const s4hp=fs.existsSync('tc/s4haptic.js')?`<script>${fs.readFileSync('tc/s4haptic.js','utf8')}</script>\n`:'';   /* S4 haptics on iPhone (Experience), ?s4=1 only */
const s4tr=fs.existsSync('tc/s4troph.js')?`<script>${fs.readFileSync('tc/s4troph.js','utf8')}</script>\n`:'';   /* S4 trophy cabinet counts Circuit wins and promotions (Career), ?s4=1 only */
const s4tv=fs.existsSync('tc/s4tview.js')?`<script>${fs.readFileSync('tc/s4tview.js','utf8')}</script>\n`:'';   /* S4 trophy data model (Career): one trophy per event, read-only view of the save, ?s4=1 only */
const s4sp=fs.existsSync('tc/s4spons.js')?`<style>${fs.readFileSync('tc/s4spons.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4spons.js','utf8')}</script>\n`:'';   /* S4 sponsor rebuild (Career) */
/* S4 LAUNCH (Career): tc/launch.js goes in the HEAD, before src's s4boot (the first-open Season 4 dress), so the dress follows the launch's
   one decision (TOPS_LAUNCH) instead of reading ?s4 / tops_s4 on its own; without a loader in head3.html it stays first in the body as before */
const headHasLoader=s4boot&&head0.indexOf('<div id="loading"')>0;
const head=headHasLoader?head0.replace('<div id="loading"',s4lh+s4boot+'<div id="loading"'):head0;
const s4rg=fs.existsSync('tc/s4rivalgrow.js')?`<script>${fs.readFileSync('tc/s4rivalgrow.js','utf8')}</script>\n`:'';   /* S4 rival who grows with you (Career), ?s4=1 only */
const s5sp=fs.existsSync('tc/spine.js')?`<script>${fs.readFileSync('tc/spine.js','utf8')}</script>\n`:'';   /* SEASON 5 career spine (Career): goal, road, unlocks, the list, champion's year, season wrap, recap. After s4rivalgrow and s4events: it reads what they wrote */
const s5cb=fs.existsSync('tc/club.js')?`<script>${fs.readFileSync('tc/club.js','utf8')}</script>\n`:'';   /* SEASON 5 Your Place (Career): the clubhouse's rooms, prices, gates, bar, visitors, yard night. Screen: branch look-home */
const s4rc=fs.existsSync('tc/s4rivalcard.js')?`<style>${fs.readFileSync('tc/s4rivalcard.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4rivalcard.js','utf8')}</script>\n`:'';   /* S4 rival card (Career), flag off */
const s4mo=fs.existsSync('tc/s4moveoffer.js')?`<script>${fs.readFileSync('tc/s4moveoffer.js','utf8')}</script>\n`:'';   /* S4 sponsor move-out offer rules (Career): when it fires, pure */
/* AUDIO FIX (Engine 11 Dec, backlog 73/19/36): first-tap unlock, silent-switch session, mute on every path, bull and winning-double impact; ?audiofix=1 (AUDIOFIX_DEFAULT_ON in the file is the release flip); last, after every wrapper it wraps */
const s4af=fs.existsSync('tc/s4audiofix.js')?`<script>${fs.readFileSync('tc/s4audiofix.js','utf8')}</script>\n`:'';
/* HUD readability (backlog 72/41): ?hud=1 only; the stylesheet rides inside the script and is added to the page only with the flag, last so it wins ties */
const s4ts=fs.existsSync('tc/s4throwsame.js')?`<script>${fs.readFileSync('tc/s4throwsame.js','utf8')}</script>\n`:'';   /* S4 THROWSAME (default on, ?throwsame=0 off): the player's pane figure takes the same poseDarts path as the cast opponents (Kayden); needs s4throwanim */
const s4tpose=fs.existsSync('tc/s4tripopose.js')?`<script>${fs.readFileSync('tc/s4tripopose.js','utf8')}</script>\n`:'';   /* S4 TRIPOPOSE (default on, ?tripopose=0 off): every Tripo figure takes Hayden's finger curl (as an angle about X, not his absolute quaternion) and the pull lift */
const s4cc=fs.existsSync('tc/s4charcons.js')?`<script>${fs.readFileSync('tc/s4charcons.js','utf8')}</script>\n`:'';   /* S4 CHARCONS (default on, ?charcons=0 off): per-character shirt colour, hand size, surface roughness and emissive lift for the 28 Tripo models, as data (tc/s4charcons.js) */
const s4df=fs.existsSync('tc/s4davidfix.js')?`<script>${fs.readFileSync('tc/s4davidfix.js','utf8')}</script>\n`:'';   /* S4 DAVIDFIX (default on, ?davidfix=0 off): David's head scale and head carriage match Hayden's (tc/s4davidfix.js) */
const s4wf=fs.existsSync('tc/walkfix.js')?`<script>${fs.readFileSync('tc/walkfix.js','utf8')}</script>\n`:'';   /* WALKFIX (default on, ?walkfix=0 off): the walk-on clips retargeted onto the Tripo figure (body twist, dart by the head) */
const s4hud=fs.existsSync('tc/s4hud.js')?`<script>${fs.readFileSync('tc/s4hud.js','utf8').replace('__HUD_CSS__',()=>JSON.stringify(fs.readFileSync('tc/s4hud.css','utf8')).slice(1,-1).replace(/<\/(style|script)/gi,'<\\/$1'))}</script>\n`:'';
const s4fb=fs.existsSync('tc/s4fallback.js')?`<script>${fs.readFileSync('tc/s4fallback.js','utf8')}</script>\n`:'';   /* S4 FALLBACK (default on, ?fallback=0 off): a late or failed model file (friends included) is drawn as a same-sex Tripo stand-in; last */
const s4off=fs.existsSync('tc/s4offline.js')?`<script>${fs.readFileSync('tc/s4offline.js','utf8')}</script>\n`:'';   /* backlog 49: offline and reconnect. DEFAULT ON, ?offline=0 off. Reads the save layer, writes nothing */
const s4ld=fs.existsSync('tc/s4loadout.js')?`<script>${fs.readFileSync('tc/s4loadout.js','utf8')}</script>\n`:'';   /* backlog 18: loadout station (Kit rack) on the Home hub. DEFAULT ON, ?load18=0 off. Reads the save, writes nothing */
const s4dbf=fs.existsSync('tc/s4debrief.js')?`<style>${fs.readFileSync('tc/s4debrief.css','utf8')}</style>\n<script>${fs.readFileSync('tc/s4debrief.js','utf8')}</script>\n`:'';   /* backlog 25 + 26: debrief leads with what happened, money with a purpose. DEFAULT ON, ?debrief=0 off */
/* MODULE LIST RULE: one module per line, in load order (order matters: later modules wrap earlier ones). Add a module by inserting ONE line
   (name plus trailing comma) next to the module it loads after, and its `const s4xx=...` definition on its own line above this list, next to a
   neighbour's definition rather than at the end of the definitions. Never put two modules on one line: git merges two branches that add
   different modules cleanly only then. Entries are joined with '' (same as +), so every entry must be a string. tests/build-order.js checks this. */
const s4smp=fs.existsSync('tc/s4smallphone.css')?`<script>try{if(new URLSearchParams(location.search).get('smallphone')!=='0')document.documentElement.classList.add('sp')}catch(e){document.documentElement.classList.add('sp')}</script>\n<style>${fs.readFileSync('tc/s4smallphone.css','utf8')}</style>\n`:'';   /* SMALLPHONE (backlog 61/62): small-phone layout + iPhone safe-area rules, all gated by html.sp. DEFAULT ON, ?smallphone=0 off. CSS only; last so it wins ties */
/* S5 LOOK (24 Dec, Hayden: fix the look of everything): tc/look/00flag.js sets window.TOPS_LOOK (default ON, ?look=0 off for that page load), then every tc/look/*.css and tc/look/*.js
   in name order, last, so they sit on top of everything before them. A look branch adds files here and never edits this list. */
const lookF=x=>fs.existsSync('tc/look')?fs.readdirSync('tc/look').filter(f=>f.endsWith(x)).sort():[];
/* every file under s4/look is listed for the page (window.TOPS_LOOK_FILES), so a screen shows a picture only when it has landed: no 404s, no broken frames */
const lookArt=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?lookArt(d+'/'+e.name):[d+'/'+e.name]):[];
const s5files=`<script>window.TOPS_LOOK_FILES=${JSON.stringify(lookArt('s4/look').filter(f=>/\.(webp|jpe?g|png|svg)$/i.test(f)).map(f=>f.slice(8)).sort())};</script>\n`;
const s5look=s5files+lookF('.css').map(f=>`<style data-look="${f}">${fs.readFileSync('tc/look/'+f,'utf8')}</style>\n`).concat(lookF('.js').map(f=>`<script>${fs.readFileSync('tc/look/'+f,'utf8')}</script>\n`)).join('');
const am=fs.existsSync('tc/assetman.js')?`<script>${fs.readFileSync('tc/assetman.js','utf8')}</script>\n`:'';   /* ASSET MANAGER (look-perf): one download queue, the room-light and dart-shape files; before game4, which asks it for them */
const page0Mods=[
  upd,
  head,
  envs,
  dg,
  body,
  am,
  s4nt,
  (headHasLoader?'':s4lh),
  g,
  c3,
  v3,
  v4,
  v41,
  v5,
  v51,
  v6,
  v7,
  v8,
  v9,
  v10,
  v11,
  v12,
  v13,
  v14,
  v15,
  s3c,
  s4pc,
  s4q,
  s4hbs,
  s4rn,
  s4dc,
  s4bu,
  s4bl,
  s4fk,
  s4mst,
  s4h2,
  s4ib,
  s4cl,
  s4ob,
  s4sn,
  s4rt,
  s4ret,
  s4rd,
  s4f,
  s4h,
  tc,
  rb,
  s4hb,
  s4pal,
  s4liv,
  v16,
  s4l,
  s4,
  mu,
  wo,
  tn,
  s4bg,
  s4s1,
  s4s2,
  s4s3,
  s4s4,
  s4ftp,
  s4s5,
  s4fr,
  s4fdt,
  s4kp,
  s4sl,
  s4oh,
  s4hs,
  s4out,
  s4p,
  s4fm,
  s4in,
  s4il,
  s4oi,
  s4ph,
  s4bs,
  s4bp,
  s4lv,
  s4ca,
  s4be,
  s4mx,
  s4tt,
  s4py,
  s4co,
  s4pr,
  s4xh,
  s4tw,
  s4rp,
  s4rv,
  s4rg,
  s4rc,
  s5sp,
  s5cb,
  s4mo,
  s4pm,
  s4p45,
  s4ck,
  s4hw,
  s4hp,
  s4tr,
  s4tv,
  s4sp,
  s4ev,
  s4zb,
  s4tk,
  s4fnd,
  s4af,
  s4hud,
  s4cast,
  s4tp,
  s4ta,
  s4wf,
  s4ts,
  s4tpose,
  s4cc,
  s4df,
  s4fb,
  s4dbf,
  s4off,
  s4ld,
  s4smp,
  s5look
];
const page0=page0Mods.join('');
// ENG-FLASH real progress (Experience, Overseer 17:58) + Q&D 18:23: every shipped file is parsed top to bottom, so how far the parser has got IS the
// load progress. After the loader, a tiny TOPS_LOAD.part('parse', f) goes in after the first </script> past every 10 % of THAT file (always top
// level: the HTML parser ends a script at </script>), f = the real fraction at that point; weighted in TOPS_LOAD.part with the page parsed (8 %) and
// the player model (32 %); the game's own #loading.gone → 100 %. Q&D 18:23: the standalone file (what ships) had its 3.2 MB player model BEFORE the
// loader (first paint 15 s on iOS). The model now goes at <!--TOPS_RIG-->, right after the loader, in ten chunks, so the bar moves while it loads.
const RIGMARK=/<!--TOPS_RIG:[^>]*-->/;
const finish=(p0,rig)=>{let p=p0.replace(RIGMARK,()=>rig||'');const L=p.indexOf('id="loading"');if(L<0)throw new Error('build: no loader');let out='',from=0,last=0;
  for(let k=1;k<=12;k++){const at=Math.max(L,Math.floor(p.length*k/13));const e=p.indexOf('</script>',at);if(e<0||e<from)continue;const cut=e+9,f=+(cut/p.length).toFixed(2);if(f<=last)continue;last=f;
    out+=p.slice(from,cut)+`<script>window.TOPS_LOAD&&TOPS_LOAD.part('parse',${f})</script>`;from=cut;}
  out+=p.slice(from);
  // ChatGPT P2: markers after the loader, in order, each value once; the loader comes before the model and before any external CSS/JS
  const ks=[...out.matchAll(/TOPS_LOAD\.part\('parse',([0-9.]+)\)<\/script>/g)].map(m=>[m.index,+m[1]]);
  if(ks.length<3||ks.some((m,i)=>m[0]<L||(i&&m[1]<=ks[i-1][1])))throw new Error('build: load-progress markers out of order '+JSON.stringify(ks.map(m=>m[1])));
  const ld=out.indexOf('id="loading"');for(const s of ['RIG_URL=','RIG_P','<script src=','fonts.googleapis.com/css2'])if(out.indexOf(s)>=0&&out.indexOf(s)<ld)throw new Error('build: '+s+' before the loader');
  return out;};
const page=finish(page0,'');
/* SPLIT (24 Dec, look-perf; tools/split/split.js explains it): the shipped page and the dev index.html are a small shell plus hashed files in assets/ui. double-out.html stays the one-file page.
   TOPS_SPLIT=0 builds everything as one file, as before 24 Dec. A group starts at the module named here and runs to the next one; keep them few and in page order. */
const SP=process.env.TOPS_SPLIT==='0'?null:require('./tools/split/split.js');
const CHUNK=new Map([[head,'lib'],[g,'game'],[c3,'career'],[s3c,'rules'],[tc,'cards'],[rb,'menus'],[v16,'season'],[s4bg,'screens'],[s4fr,'home'],[s4p,'moments'],[s4xh,'extras'],[s5look,'look']]);
if(SP&&!SP.ready()){const m='build: terser is not installed (npm i): this build is one file';if(process.env.GITHUB_ACTIONS)throw new Error(m);console.warn(m);}
const splitPage=rigTag=>{if(!SP||!SP.ready())return null;const marked=page0Mods.map(m=>m&&CHUNK.has(m)?`<!--@chunk:${CHUNK.get(m)}-->${m}`:m).join('').replace(RIGMARK,()=>rigTag||'');
  const r=SP.split(marked,{ver:(v51.match(/TOPS_VER='([^']+)'/)||[])[1],/* release.yml greps the shell for it */css:{look:'look'},swap:artSwap});SP.write(r.files);return r;};
/* the pictures named in the styles go to their Season 3 copy here, at build time (rb/s3.js does it on the phone for styles inside the page); same rule, read from that file so the two cannot drift */
const artSwap=css=>{const src=fs.existsSync('rb/s3.js')?fs.readFileSync('rb/s3.js','utf8'):'';const pick=n=>{const m=src.match(new RegExp('\\n  const '+n+' = (.*);?\\n'));if(!m)throw new Error('build: rb/s3.js has no '+n);return m[1].replace(/;(\s*\/\*.*)?$/,'');};
  const have={};s3man.forEach(k=>{have[k]=1;});const swap=new Function('window','HAVE','encodeURIComponent',`const PH=${pick('PH')};const PEOPLE=${pick('PEOPLE')};const PATH=${pick('PATH')};const s3u=${pick('s3u')};const one=${pick('one')};return ${pick('swap')};`)({TOPS_V3FLAG:true,TOPS_S3V:S3V},have,encodeURIComponent);return swap(css);};
const devSplit=()=>splitPage('');
fs.writeFileSync('index.html',page.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','node_modules/three/build/three.min.js'));
fs.writeFileSync('double-out.html','<meta charset="utf-8">\n'+finish(page0,'<script>window.RIG_B64_URL="remy.b64.txt"</script>'));
// ENG-RIGCACHE: the player model is its own file, named by its contents (rig/remy-<sha8>.glb), so the browser and Engine's Cache Storage keep it
// across loads and between-match resets; a new model = a new name. The shipped page only carries its name and size, at <!--TOPS_RIG--> (after the loader).
const crypto=require('crypto');const glb=Buffer.from(fs.readFileSync('remy.b64.txt','utf8').trim(),'base64');const sha=crypto.createHash('sha256').update(glb).digest('hex').slice(0,8);
fs.mkdirSync('rig',{recursive:true});   /* older remy-*.glb are never deleted here (ChatGPT P1): a page still cached on a phone may name one; release keeps them on the site too */
const RIGF=`rig/remy-${sha}.glb`;fs.writeFileSync(RIGF,glb);
/* S3 images (Delivery QA 09:12): a repainted plate keeps its file name, and phones kept the old one (Cache Storage + HTTP cache, both by URL).
   The shipped page carries an 8-char content hash per s3/ file; TOPS_S3IMG asks for <file>?v=<hash>, so new art = a new URL on every phone. */
const S3V={};(function walk(d){if(!fs.existsSync(d))return;for(const n of fs.readdirSync(d)){const f=d+'/'+n;const st=fs.lstatSync(f);if(st.isSymbolicLink())continue;if(st.isDirectory())walk(f);else if(/\.(webp|png|jpe?g|json|mp3)$/i.test(n))S3V[f]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,8);}})('s3');
/* models live on main (the site), not in src: hashes come from whichever copy is next to this build (tests/setup.sh puts one in assets/, the release job has the site at ../site); none = no list */
const AV={};{const at=['assets/m/chars','../site/assets/m/chars'].find(d=>fs.existsSync(d));if(at){const base=at.replace(/assets\/m\/chars$/,'');(function walk(d){for(const n of fs.readdirSync(base+d).sort()){const f=d+'/'+n,st=fs.lstatSync(base+f);if(st.isDirectory())walk(f);else if(st.isFile()&&/\.glb$/i.test(n))AV[f]=crypto.createHash('sha256').update(fs.readFileSync(base+f)).digest('hex').slice(0,8);}})('assets');}}
{(function walk(d){if(!fs.existsSync(d))return;for(const n of fs.readdirSync(d).sort()){const f=d+'/'+n,st=fs.lstatSync(f);if(st.isDirectory())walk(f);else if(st.isFile()&&/\.glb$/i.test(n))AV[f]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,8);}})('s4');}
/* portraits kept on the phone (game4.js PSTORE) are redrawn when any file that draws a figure changes */
const SHOTSIG=(()=>{const h=crypto.createHash('sha256');['game4.js','tc/s4cast.js','tc/s4faces.js','tc/s4charcons.js','tc/s4davidfix.js','tc/s4fallback.js','tc/s4tripopose.js'].concat(fs.existsSync('tc/look')?fs.readdirSync('tc/look').filter(f=>/\.js$/.test(f)&&/PCam|pScene|headshot|TOPS_LKCTX|trLit/.test(fs.readFileSync('tc/look/'+f,'utf8'))).sort().map(f=>'tc/look/'+f):[]).forEach(f=>{if(fs.existsSync(f))h.update(fs.readFileSync(f));});return h.digest('hex').slice(0,8);})();
/* new art (s4/look): content hashes, so TOPS_AM.art() keeps a picture until it is repainted */
const LV={};(function walk(d){if(!fs.existsSync(d))return;for(const n of fs.readdirSync(d).sort()){const f=d+'/'+n,st=fs.lstatSync(f);if(st.isDirectory())walk(f);else if(/\.(webp|png|jpe?g|glb|json)$/i.test(n))LV[f]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0,8);}})('s4/look');
const rig=`<script>window.RIG_URL="${RIGF}";window.RIG_BYTES=${glb.length}</script>\n<script>window.TOPS_S3V=${JSON.stringify(S3V)};window.TOPS_AV=${JSON.stringify(AV)};window.TOPS_SHOTSIG="${SHOTSIG}";window.TOPS_LV=${JSON.stringify(LV)};Object.assign(window.TOPS_S3V,window.TOPS_LV)</script>\n`;
const ship1=finish(page0,rig);const shipS=splitPage(rig),ship=shipS?shipS.html:ship1;
if(SP&&SP.ready()){const dv=devSplit();fs.writeFileSync('index.html',dv.html);}
// build guards: no inline model left in the page, the model file it names exists with that size, version.json matches the page
if(/data:model\/gltf-binary|RIG_P\b/.test(ship))throw new Error('build: the shipped page still inlines the player model');
const nm=ship.match(/window\.RIG_URL="([^"]+)";window\.RIG_BYTES=(\d+)/);if(!nm||!fs.existsSync(nm[1])||fs.statSync(nm[1]).size!==+nm[2])throw new Error('build: RIG_URL/RIG_BYTES do not match a model file');
fs.writeFileSync('double-out-standalone.html','<meta charset="utf-8">\n'+ship);
// version.json is also read by v09's in-game update gate ({v}); keep its field and add ours, so release can copy this file as is
const VER=((fs.readFileSync('v051.js','utf8').match(/TOPS_VER='([^']+)'/)||[])[1])||'';if(!VER)throw new Error('build: no TOPS_VER in v051.js');
fs.writeFileSync('version.json',JSON.stringify({v:VER,build:BUILD,rig:RIGF})+'\n');
console.log('built',page.length);
