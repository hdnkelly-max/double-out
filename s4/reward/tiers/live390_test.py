from playwright.sync_api import sync_playwright
import json
FD='file:///home/claude/brand/node_modules/@fontsource/'
ff=f"@font-face{{font-family:Anton;src:url({FD}anton/files/anton-latin-400-normal.woff)}}@font-face{{font-family:BC;font-weight:800;src:url({FD}barlow-condensed/files/barlow-condensed-latin-800-normal.woff)}}@font-face{{font-family:BC;font-weight:600;src:url({FD}barlow-condensed/files/barlow-condensed-latin-600-normal.woff)}}"
T1='file:///home/claude/brand/tiers/';T2='file:///home/claude/brand/tiers2/'
html=f"""<html><style>{ff}
*{{box-sizing:border-box}}body{{margin:0;width:390px;height:844px;background:#0E1413;color:#F4E6C8;font-family:BC,sans-serif;position:relative;overflow:hidden}}
.lab{{font:600 11px BC;letter-spacing:.14em;opacity:.45;margin:14px 16px 6px}}
.toast{{position:relative;width:320px;height:64px;margin:0 0 8px 54px}}.toast img{{position:absolute;inset:0}}
.toast .t{{position:absolute;left:24px;right:16px;top:9px;font:800 18px/1 BC;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:clip}}
.toast .s{{position:absolute;left:24px;right:16px;top:32px;font:600 14px/1 BC;letter-spacing:.06em;opacity:.7;text-transform:uppercase;white-space:nowrap}}
.ban{{position:relative;width:358px;height:128px;margin:0 16px 6px}}.ban img{{width:358px;position:absolute;inset:0}}
.ban .tt{{position:absolute;left:0;right:0;text-align:center;font:400 44px/1 Anton;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap}}
.ban .ss{{position:absolute;left:0;right:0;text-align:center;font:600 13px/1 BC;letter-spacing:.14em;text-transform:uppercase;opacity:.85;white-space:nowrap}}
</style><body>
<div class=lab>MICRO · 320x64 plate, 18 px title, 14 px sub</div>
<div class=toast><img src="{T1}micro_toast.svg"><div class=t data-fit=270>100+ VISIT</div><div class=s>Visit of 134</div></div>
<div class=toast><img src="{T1}micro_toast.svg"><div class=t data-fit=270>Streak of 3</div><div class=s>3 legs on the bounce</div></div>
<div class=toast><img src="{T2}micro_toast_green.svg"><div class=t data-fit=270>Cue rack unlocked</div><div class=s>Owned · Bach Bar</div></div>
<div class=toast><img src="{T1}micro_toast.svg"><div class=t data-fit=270>Ton checkout 124 on the double sixteen</div><div class=s>Ton badge</div></div>
<div class=lab>MAJOR · 358 px wide (banner scaled .64)</div>
<div class=ban><img src="{T1}../tiers2/major_banner_v2.svg"><div class=tt data-fit=262 style="top:27px">PROMOTED</div><div class=ss style="top:76px">Club to County</div></div>
<div class=ban><img src="{T1}../tiers2/major_banner_v2.svg"><div class=tt data-fit=262 style="top:27px">World Champion</div><div class=ss style="top:76px">Final won 7-5 at the Ally Pally</div></div>
<div class=ban><img src="{T1}../tiers2/major_banner_v2.svg"><div class=tt data-fit=262 style="top:27px">Open Champion</div><div class=ss style="top:76px">Cup lands in your cabinet</div></div>
</body></html>"""
open('live390.html','w').write(html)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.goto('file:///home/claude/brand/live390.html');pg.wait_for_timeout(800)
    res=pg.evaluate("""()=>[...document.querySelectorAll('[data-fit]')].map(e=>{const max=+e.dataset.fit;const base=parseFloat(getComputedStyle(e).fontSize);
      const sp=document.createElement('span');sp.textContent=e.textContent;sp.style.cssText=getComputedStyle(e).cssText;sp.style.position='absolute';sp.style.left='-9999px';sp.style.width='max-content';sp.style.font=getComputedStyle(e).font;sp.style.letterSpacing=getComputedStyle(e).letterSpacing;sp.style.textTransform=getComputedStyle(e).textTransform;document.body.appendChild(sp);
      const w=sp.getBoundingClientRect().width;sp.remove();const fit=Math.min(base,Math.floor(base*max/w*10)/10);
      e.style.fontSize=fit+'px';e.style.left='0';e.style.right='0';
      if(e.classList.contains('t')){e.style.right='16px';e.style.left='24px';e.style.textAlign='left'}
      return {text:e.textContent,base,naturalW:+w.toFixed(0),max,fitPx:fit,floorOk:e.classList.contains('t')?fit>=14:fit>=30}})""")
    print(json.dumps(res))
    pg.screenshot(path='live390.png');b.close()
