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
import re, json, base64

ENGINE_A = r"""
/* ---------- town experience (Experience S4 design) on the real Circuit (Engine, slice 1) ---------- */
const T0=performance.now();
let ST=API.week;                         // TOPS_TOWN.week(): level, points, week, bank, tonight, venues
const HV=ST.tonight.v,HOT=ST.tonight.state!=='circuit';
const G={inside:null,near:null,dismissed:null,opp:null};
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
function doorCard(id,res){G.near=id;const t=ST.tonight,vn=ST.venues[id]||{open:true};let h='';
  const resH=res?`<div class="res">${esc(res)}</div>`:'';
  if(isTonight(id)){const live=t.state==='live';
    h=`${art(id,live?'You’re in':'On tonight')}<div class="vb">${resH}${res?'':`<p class="vl">${live?`${esc(t.t)}. ${esc(t.round||'Next round')} is up.`:`${esc(t.t)} is on. Entry ${money(t.cost)}.`}</p>`}<div class="acts">
      ${act('enter','dart',live?esc(t.round||'Next round'):`Enter · ${money(t.cost)}`,live?'Walk on · you’re entered':`${esc(t.t)} · bank ${money(ST.bank)} · play now`,'main')}${act('circuit','list','The Circuit','Every event this week')}</div></div>`}
  else if(!vn.open){h=`${art(id,'Locked',true)}<div class="vb">${resH}<p class="vl">${esc(vn.why)}</p>
    ${id==='arena'?`<div class="steps">${LADDER.map((s,i)=>`${i?`<i class="${Math.min(ST.level,3)>=i?'on':''}"></i>`:''}<span class="${i===Math.min(ST.level,3)?'you':''}">${s}</span>`).join('')}</div>`:''}<button class="gh" data-a="close">OK</button></div>`}
  else{const L={pub:ST.level>0?`Your nights are at ${VN[HV]} now. The locals still play here.`:'Locals at the board most nights.',
      rsa:ST.level>1?`Your nights are at ${VN[HV]} now. The club still remembers you.`:'Club night. Members at the board.',
      arena:'The big nights.',tab:'Racing on the telly. Nobody’s winning.',chip:'Scoops and a lemonade. Best chips in Tūī Downs.',
      flat:'Home. The shack, for now.',dairy:'The dairy. Pies, Lotto, cold Coke.'}[id]||'';
    h=`${VART[id]?art(id,id==='flat'?'Home':'Open',true):''}<div class="vb"${VART[id]?'':' style="padding-top:18px"'}>${resH}<p class="vl">${L}</p><button class="gh" data-a="close">OK</button></div>`}
  show(h,'door:'+id)}
const SLEDGE=['Hope you brought a cushion for the landing.','I’ll be nice. For one leg.','Twenty bucks says you bottle it.','Mind the step, bro.','Every ton I hit, you’re buying.','Don’t blink.'];
function walkIn(o){hideSheet();dock.classList.add('off');G.inside='walk';G.opp=o;const t=ST.tonight;
  const wi=$('walkin');wi.style.backgroundImage=`url(${im(HV==='pub'?'pubwalk':VART[HV])})`;
  let hs=0;for(const c of o.f)hs=(hs*31+c.charCodeAt(0))>>>0;const me=API.me();
  $('walkBox').innerHTML=`<div class="sledge">${SLEDGE[hs%SLEDGE.length]}<small>${esc(o.f)}</small></div><div class="chalk"><div class="k"><span>${VN[HV]} · ${esc(t.t)}</span><span>${esc(o.round||('Wk '+ST.week))}</span></div>
    <div class="vs"><div>${me?`<img alt="" src="${me}">`:`<img alt="" src="${im('h_me')}">`}<b>${esc(API.name)}</b><small>${esc(ST.levelShort)}</small></div><span class="v">v</span><div>${o.img?`<img alt="" src="${o.img}">`:'<span class="ph"></span>'}<b>${esc(o.n)}</b><small>${o.a} avg</small></div></div></div>
    <button class="btn2" data-a="oche">Step up to the oche<small>${esc(o.fmt)}</small></button><button class="gh" data-a="walkback" style="border-color:#55575f">Back to the street</button>`;
  wi.classList.add('on')}
function enter(){const r=API.book();if(!r||!r.ok){toast((r&&r.why)||'Could not enter');return}
  ST=API.week2()||ST;setHud();if(!r.opp){toast('Entered. The Circuit has your draw.');API.menus();return}walkIn(r.opp)}
function goDoor(id){const p=PLACES[id];if(Math.hypot(player.position.x-p.trig.x,player.position.z-p.trig.z)>2){player.position.set(p.trig.x,0,p.trig.z);camPos.set(p.trig.x+camOff.x,camOff.y,p.trig.z+camOff.z);path=[]}navEnd=null;G.near=id;G.dismissed=id}
ROOT.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close'){if(G.inside&&G.inside!=='walk'){leave()}else{G.dismissed=G.near;hideSheet()}}
  else if(a==='tonight'){if(!HOT){API.menus();return}goDoor(HV);doorCard(HV)}
  else if(a==='enter')enter();
  else if(a==='circuit')API.menus();
  else if(a==='skip'){if(path.length){const e=path[path.length-1];player.position.set(e.x,0,e.z);camPos.set(e.x+camOff.x,camOff.y,e.z+camOff.z);path=[];navEnd=null}}
  else if(a==='oche'){b.disabled=true;API.play()}
  else if(a==='walkback'){$('walkin').classList.remove('on');G.inside=null;G.dismissed=G.near;hideSheet();ST=API.week2()||ST;setHud()}});
function leave(){G.inside=null;fade.classList.remove('on');G.dismissed=G.near;hideSheet()}
let toastT=0;function toast(t){const el=$('toast');el.firstChild.textContent=t;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2400)}
let hintOn=API.first&&HOT&&!API.back;function hideHint(){}
if(!hintOn)$('hint').style.opacity=0;else{$('hint').innerHTML=`<b>Start here</b>${esc(ST.tonight.t)}<span class="tm">Now</span><small>${VN[HV]} · tap to walk</small><i></i>`;$('hint').setAttribute('aria-label',`Start here: walk to ${VN[HV]}`)}
$('title').addEventListener('click',()=>toast(ST.need?`${ST.pts} of ${ST.need} pts to ${ST.nextName||'the next level'}`:`${ST.pts} pts · ${ST.levelName}`));
$('hint').addEventListener('click',e=>{e.stopPropagation();const p=PLACES[HV];setGoal([...(p.via||[]),p.trig],HV)});
"""

BCN = r"""function bcnHtml(id){if(isTonight(id))return `<button class="bcn hot" data-b="${id}" aria-label="${esc(ST.tonight.t)} tonight at ${VN[id]}"><span class="pill"><span class="ic">${ICON['dart']}</span><span><b>${esc(ST.tonight.t)}</b><small>${ST.tonight.state==='live'?'You’re in':'On tonight'}</small></span></span></button>`;
  if(id==='flat')return `<button class="bcn home" data-b="flat" aria-label="Your place"><span class="o">${ICON['home']}</span><span class="t">Home</span></button>`;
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
if(API.back&&PLACES[API.back.v]){const v=API.back.v,p=PLACES[v];player.position.set(p.trig.x,0,p.trig.z);player.rotation.y=PI;camPos.copy(player.position).add(camOff);cam.position.copy(camPos);G.near=v;G.dismissed=null;doorCard(v,API.back.line||'')}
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
           '\n.vs .ph{display:block;width:64px;height:64px;margin:0 auto 6px;border-radius:50%;background:#2a2c33}')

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
    js = R(js, "(function(){\n'use strict';\n",
           "function mount(ROOT,API){\n'use strict';\nROOT.innerHTML='<style>'+CSS+'</style>'+HTML;\n"
           "let ALIVE=true;const W={};const QS=(API.qs||'').replace(/(^|[?&])(week|back|home|car)=[^&]*/g,'');\n"
           "const AU=u=>API.asset('s3/town/'+u);\n"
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
    js = js[:a0] + ENGINE_A + js[b1:]          # buildHome (prototype boxes) goes too: Director's per-tier facade is the house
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
    js = R(js, 'if(hintOn&&PLACES.pub){const d=PLACES.pub.door;', 'if(hintOn&&PLACES[HV]){const d=PLACES[HV].door;')
    js = R(js, "hintOn=false;$('hint').style.opacity=0;", "hintOn=false;API.seen();$('hint').style.opacity=0;")
    # Experience's moving car (walking fix): 11 meshes -> 1 draw call (vertex colours), same shapes and fade
    m = re.search(r'function mkCar\(c\)\{.*?scene\.add\(g\);return g\}', js, re.S)
    if not m: raise SystemExit('patch_engine: no mkCar')
    js = js[:m.start()] + MKCAR + js[m.end():]
    # leaks onto window become locals (TOWN_NAV stays: the walk test drives it; close() clears it)
    js = re.sub(r'window\.(__\w+|TOWN_(?!NAV\b)\w+)', r'W.\1', js)
    js = R(js, 'location.search', 'QS', js.count('location.search'))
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
    out = (head + '(function(){if(!(window.TOPS_S4FLAG||(function(){try{const q=new URLSearchParams(location.search).get("s4");'
           'return q==="1"||(q!=="0"&&localStorage.getItem("tops_s4")==="1")}catch(e){return false}})()))return;\n'
           'const CSS=' + json.dumps(css, ensure_ascii=False) + ';\nconst HTML=' + json.dumps(body.strip(), ensure_ascii=False) + ';\n'
           + js + '\nwindow.TOPS_TOWN_SCENE={mount};\n})();\n' + glue)
    return out, files
