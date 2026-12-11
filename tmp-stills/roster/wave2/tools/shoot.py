import sys,asyncio,subprocess,time
from playwright.sync_api import sync_playwright
keys=sys.argv[1:]
srv=subprocess.Popen(["python3","-m","http.server","8765","--directory","/home/claude/wave2"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for k in keys:
        pg=b.new_page(viewport={"width":400,"height":600})
        pg.goto(f"http://localhost:8765/render/r.html?f=/{k}_rig.glb")
        pg.wait_for_function("window.DONE",timeout=60000)
        print(k,pg.evaluate("window.DONE"))
        pg.locator("canvas").screenshot(path=f"/home/claude/wave2/render/{k}_3d.png")
        pg.close()
    b.close()
finally:
  srv.terminate()
