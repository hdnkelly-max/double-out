#!/usr/bin/env python3
"""Town HUD restyle (Experience, S4). Drop-in for s4/town/ref/town-art.html (and the engine town page).
usage: python3 patch_hud.py <in.html> <out.html>
Keeps every id the town script already uses (#hud #title #chip #tod #fps #hint #toast), so no logic changes beyond:
  - applyTod() shows a sky icon instead of a word
  - the first-time hint becomes a coach mark pinned to the Kauri Arms door (projected each frame) and goes after the first walk
  - fps debug box moves bottom-left so it never meets the HUD
"""
import sys, re
src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()

def R(a, b, n=1):
    global h
    c = h.count(a)
    if c != n: raise SystemExit(f'patch anchor count {c} != {n}: {a[:70]!r}')
    h = h.replace(a, b)

CSS = r'''
/* ===== TOPS Broadcast town HUD (Experience S4) ===== */
:root{--hudg:rgba(14,15,19,.84);--hudl:rgba(255,255,255,.09);--hd:"Barlow Condensed","Arial Narrow",Impact,sans-serif;--hb:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#hud{position:fixed;top:0;left:0;right:0;z-index:3;pointer-events:none;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;
  padding:calc(env(safe-area-inset-top,0px) + 8px) max(10px,env(safe-area-inset-right,0px)) 0 max(10px,env(safe-area-inset-left,0px))}
#hud:before{content:"";position:fixed;left:0;right:0;top:0;height:calc(env(safe-area-inset-top,0px) + 70px);background:linear-gradient(180deg,rgba(8,9,12,.55),rgba(8,9,12,0));pointer-events:none;z-index:-1}
.hb{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 40%),var(--hudg);border:1px solid var(--hudl);border-radius:14px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 6px 18px rgba(0,0,0,.35);color:#f4f1ea}
#title{pointer-events:auto;display:flex;align-items:center;gap:8px;height:50px;padding:0 12px 0 6px;cursor:pointer;font:inherit;letter-spacing:0}
#title .lv{position:relative;width:38px;height:38px;flex:none;display:grid;place-items:center}
#title .lv svg{position:absolute;inset:0;transform:rotate(-90deg)}
#title .lv b{position:relative;font:800 17px/.85 var(--hd);color:#fff;display:flex;flex-direction:column;align-items:center}#title .lv b em{font:800 7px/1 var(--hb);font-style:normal;letter-spacing:.6px;color:#c9c5bc;margin-top:2px}
#title span{margin:0;color:inherit;font-weight:inherit;letter-spacing:0}
#title .tt{display:flex;flex-direction:column;gap:2px}
#title .wm{font:italic 800 21px/.9 var(--hd);letter-spacing:.3px;color:#fff;position:relative;padding-right:2px}
#title .wm:after{content:"";display:block;height:3px;width:24px;background:#e1262d;border-radius:2px;margin-top:2px}
#title small{font:700 10px/1 var(--hb);letter-spacing:1px;color:#b9b6ae;text-transform:uppercase}
#hud .rt{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
#chip{display:flex;align-items:center;gap:7px;height:50px;padding:0 13px 0 10px;font:inherit;text-align:left}
#chip svg{width:20px;height:20px;flex:none}
#chip b{font:800 22px/1 var(--hd);letter-spacing:.2px;color:#fff;font-variant-numeric:tabular-nums}
#tod{position:static;pointer-events:auto;width:34px;height:34px;padding:0;display:grid;place-items:center;border-radius:50%;cursor:pointer;font:inherit}
#tod svg{width:22px;height:22px}
#tod{position:relative;top:auto;right:auto;width:38px;height:38px}#tod:after{content:"";position:absolute;inset:-6px}
#todlab{position:fixed;right:max(56px,calc(env(safe-area-inset-right,0px) + 56px));top:calc(env(safe-area-inset-top,0px) + 70px);z-index:3;pointer-events:none;opacity:0;transition:opacity .35s;padding:7px 10px;font:800 14px/1 var(--hd);letter-spacing:.4px;text-transform:uppercase}
#todlab.on{opacity:1}
#fps{left:max(10px,env(safe-area-inset-left,0px));top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);z-index:4}
/* first-time coach mark: pinned to the Kauri Arms door, gone after the first walk */
#hint{position:fixed;left:0;top:0;z-index:2;pointer-events:auto;cursor:pointer;transform:translate(-50%,-100%);transition:opacity .5s;white-space:normal;width:max-content;max-width:150px;
  background:#f4f1ea;color:#15161a;border:0;border-radius:12px;padding:8px 11px;font:700 13px/1.25 var(--hb);box-shadow:0 8px 22px rgba(0,0,0,.45);text-align:center}
#hint small{display:block;font:600 11px/1.2 var(--hb);color:#6b665c;margin-top:2px}
#hint b{display:block;font:800 16px/1 var(--hd);text-transform:uppercase;letter-spacing:.3px;margin-bottom:2px}
#hint:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-top-color:#f4f1ea;border-bottom:0}
#hint i{position:absolute;left:50%;top:calc(100% + 8px);width:34px;height:12px;margin-left:-17px;border:2px solid #e1262d;border-radius:50%;animation:hudpulse 1.4s ease-out infinite}
@keyframes hudpulse{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.6);opacity:0}}
@media (prefers-reduced-motion:reduce){#hint i{animation:none}}
#toast{top:calc(env(safe-area-inset-top,0px) + 92px)}
'''
i = h.rindex('</style>'); h = h[:i] + CSS + h[i:]   # the town's own style block (last one)
i = h.rindex('<head>') + 6; h = h[:i] + '\n<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,800;1,800&family=Inter:wght@600;700;800&display=swap" rel="stylesheet">' + h[i:]

RING = ('<svg viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="16" fill="#1d1f26" stroke="#33363f" stroke-width="3.5"/>'
        '<circle id="hudRing" cx="19" cy="19" r="16" fill="none" stroke="#f2c14e" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="100.5" stroke-dashoffset="84.4"/></svg>')
COIN = ('<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#d9ae4c"/><circle cx="10" cy="10" r="6" fill="none" stroke="#a37c2c" stroke-width="1.4"/>'
        '<path d="M10 6.3v7.4M12.2 7.8c-.5-.6-1.3-.9-2.2-.9-1.2 0-2 .6-2 1.4 0 1.9 4.3 1 4.3 3 0 .9-.9 1.5-2.2 1.5-1 0-1.9-.4-2.4-1" fill="none" stroke="#7a5814" stroke-width="1.3" stroke-linecap="round"/></svg>')
R('''  <div id="title" class="pill" role="button" aria-label="TOPS, tap for fps"><b>TOPS</b><span>The Town</span></div>
  <div id="chip" class="pill">Pub league · <i>$60</i><small>12 pts · Week 3</small></div>
</div>
<div id="fps" hidden></div><button id="tod" class="pill" aria-label="Change time of day">Golden hour</button>
<div id="hint" class="pill">Tap the street to walk. Start at the Kauri Arms.</div>''',
f'''  <div id="title" class="hb" role="button" aria-label="12 of 75 points to Club level. Pub league, week 3"><span class="lv">{RING}<b>12<em>PTS</em></b></span><span class="tt"><span class="wm">TOPS</span><small>Pub · Wk 3</small></span></div>
  <div class="rt"><div id="chip" class="hb" aria-label="Bank 60 dollars">{COIN}<b>$60</b></div><button id="tod" class="hb" aria-label="Golden hour. Tap to change the time of day"></button></div>
</div>
<div id="fps" hidden></div><div id="todlab" class="hb"></div>
<div id="hint" role="button" aria-label="Start here: walk to the Kauri Arms"><b>Start here</b>Kauri Arms<small>Tap to walk here</small><i></i></div>''')

SKY = r'''const SKY={morning:'<svg viewBox="0 0 24 24"><path d="M3 17h18" stroke="#f4f1ea" stroke-width="1.8" stroke-linecap="round"/><path d="M7 17a5 5 0 0 1 10 0" fill="#ffb36b"/><path d="M12 6v2.5M5.6 9.6l1.7 1.7M18.4 9.6l-1.7 1.7" stroke="#ffb36b" stroke-width="1.8" stroke-linecap="round"/></svg>',
  day:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.3" fill="#ffd25a"/><g stroke="#ffd25a" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></g></svg>',
  golden:'<svg viewBox="0 0 24 24"><path d="M3 15.5h18M6 19h12" stroke="#f4f1ea" stroke-width="1.8" stroke-linecap="round"/><path d="M6.5 15.5a5.5 5.5 0 0 1 11 0" fill="#ff8a4c"/></svg>',
  night:'<svg viewBox="0 0 24 24"><path d="M15.5 3.5a8 8 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z" fill="#c9cff5"/><circle cx="6" cy="6" r="1" fill="#c9cff5"/><circle cx="9.5" cy="3.5" r=".8" fill="#c9cff5"/></svg>'};
let _tlT=0;function applyTod(show){const t=TODS[tod];$('tod').innerHTML=SKY[tod];$('tod').setAttribute('aria-label',t.label+'. Tap to change the time of day');
  if(show===true){const l=$('todlab');l.textContent=t.label;l.classList.add('on');clearTimeout(_tlT);_tlT=setTimeout(()=>l.classList.remove('on'),1400)}'''
R("function applyTod(){const t=TODS[tod];$('tod').textContent=t.label;", SKY)
R("$('tod').addEventListener('click',()=>{tod=TODK[(TODK.indexOf(tod)+1)%4];applyTod()});","$('tod').addEventListener('click',()=>{tod=TODK[(TODK.indexOf(tod)+1)%4];applyTod(true)});")

# coach mark pinned over the pub door, drawn each frame until the first walk
R('  R.render(scene,cam);', '''  if(hintOn&&PLACES.pub&&Math.hypot(player.position.x-PLACES.pub.trig.x,player.position.z-PLACES.pub.trig.z)<1.6){hintOn=false;$('hint').style.opacity=0;$('hint').style.pointerEvents='none'}
  if(hintOn&&PLACES.pub){const d=PLACES.pub.door;_hv.set(d.x+.9,2.6,d.z+.6).project(cam);const hx=(_hv.x*.5+.5)*innerWidth,hy=(-_hv.y*.5+.5)*innerHeight;
    const el=$('hint');el.style.opacity=_hv.z<1?1:0;el.style.transform=`translate(${Math.max(84,Math.min(innerWidth-84,hx))}px,${Math.max(150,hy)}px) translate(-50%,-100%)`}
  R.render(scene,cam);''')
R('function frame(now){', 'const _hv=new V3();\nfunction frame(now){')
# the hint now stays until you reach the pub (not on any walk) and walks you there when tapped
R("let hintOn=true;function hideHint(){if(hintOn){hintOn=false;$('hint').style.opacity=0}}","let hintOn=true;function hideHint(){}\n$('hint').addEventListener('click',e=>{e.stopPropagation();const p=PLACES.pub;setGoal([...(p.via||[]),p.trig],'pub')});")
open(dst, 'w', encoding='utf-8').write(h)
print('patched', dst)
