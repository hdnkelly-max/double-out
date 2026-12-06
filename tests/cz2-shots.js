// CZ2 screenshots: node tests/cz2-shots.js <outdir>   each floor object tried on, at 390x844 and 390x600
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..'), out = process.argv[2];
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1&homenew=1&cz2=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); persist(); $('login').hidden = true; showHub(); });
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw'); await p.waitForTimeout(800);
    const shot = n => p.screenshot({ path: `${out}/cz2_${W}x${H}_${n}.png` });
    await shot('0_bare');
    await p.click('.s4hs-sh [data-gp="room"]'); await p.waitForTimeout(250);
    for (const [sl, it] of [['rug', 'ru_tour'], ['rug', 'ru_slim'], ['rug', 'ru_oche'], ['oche', 'oc_inlay'], ['oche', 'oc_alu'], ['oche', 'oc_led'], ['oche', 'oc_paint']]) {
      await p.click(`.s4hs-sh [data-sl="${sl}"]`); await p.waitForTimeout(500); await p.click(`.s4hs-sh .rw [data-it="${it}"]`); await p.waitForTimeout(1300); await shot(it);
    }
    await ctx.close();
  }
  await b.close(); srv.close();
})();
