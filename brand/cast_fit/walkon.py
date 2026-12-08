from playwright.sync_api import sync_playwright
FD='file:///home/claude/brand/node_modules/@fontsource/'
ff=f"@font-face{{font-family:Anton;src:url({FD}anton/files/anton-latin-400-normal.woff)}}@font-face{{font-family:BC;font-weight:800;src:url({FD}barlow-condensed/files/barlow-condensed-latin-800-normal.woff)}}@font-face{{font-family:BC;font-weight:600;src:url({FD}barlow-condensed/files/barlow-condensed-latin-600-normal.woff)}}"
html=f"""<html><style>{ff}*{{box-sizing:border-box;margin:0}}
body{{width:390px;height:844px;background:#0E1413;position:relative;overflow:hidden;font-family:BC,sans-serif;color:#F4E6C8}}
.bg{{position:absolute;inset:0;background:url(file:///home/claude/brand/pub.jpg) center/cover}}
.vig{{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(0,0,0,0) 35%,rgba(0,0,0,.55) 100%),linear-gradient(180deg,rgba(0,0,0,.35) 0,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 55%,rgba(8,12,11,.88) 100%)}}
.shadow{{position:absolute;left:118px;top:612px;width:200px;height:34px;background:radial-gradient(ellipse,rgba(0,0,0,.65),rgba(0,0,0,0) 70%)}}
.ch{{position:absolute;left:134px;top:300px;height:350px;filter:brightness(.80) contrast(1.06) sepia(.30) saturate(1.15) drop-shadow(-4px 0 5px rgba(232,160,74,.30))}}
.top{{position:absolute;left:16px;right:16px;top:44px;display:flex;justify-content:space-between;font:800 12px BC;letter-spacing:.16em;text-transform:uppercase}}
.top span{{background:rgba(14,20,19,.72);padding:6px 10px;border-left:3px solid #E02A2A}}
.top b{{font-weight:600;opacity:.75}}
.lt{{position:absolute;left:0;right:0;top:662px;padding:0 16px}}
.next{{font:800 12px BC;letter-spacing:.2em;color:#E02A2A;margin-bottom:6px}}
.plate{{position:relative;background:#16201e;border:1px solid #2c3a37;padding:12px 16px 12px 24px;clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)}}
.plate:before{{content:"";position:absolute;left:0;top:0;bottom:0;width:8px;background:#E02A2A}}
.nm{{font:400 52px/1 Anton;letter-spacing:.03em;text-transform:uppercase}}
.sub{{font:600 15px BC;letter-spacing:.14em;text-transform:uppercase;opacity:.7;margin-top:4px}}
.q{{font:800 20px BC;letter-spacing:.04em;margin-top:8px;color:#fff;font-style:italic}}
.meta{{display:flex;gap:18px;margin-top:10px;font:600 13px BC;letter-spacing:.12em;text-transform:uppercase;opacity:.8}}.meta i{{font-style:normal;color:#E02A2A;font-weight:800}}
</style><body><div class=bg></div><div class=vig></div>
<div class=top><span>Tui Shed Pub <b>· Leg 1 of 5</b></span><span>501 · Double out</span></div>
<div class=shadow></div><img class=ch src="file:///home/claude/brand/walk_aroha_crop.png">
<div class=lt><div class=next>NEXT UP</div><div class=plate><div class=nm>Aroha</div><div class=sub>Pub-league queen · 42</div><div class=q>&ldquo;Not today, love.&rdquo;</div><div class=meta><span><i>3-DART</i> 61.2</span><span><i>CHECKOUT</i> 38%</span><span><i>HIGH</i> 140</span></div></div></div>
</body></html>"""
open('walkon.html','w').write(html)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.goto('file:///home/claude/brand/walkon.html');pg.wait_for_timeout(900);pg.screenshot(path='walkon_390x844.png');b.close()
