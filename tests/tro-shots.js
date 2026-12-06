// Trophies preview screenshots: node tests/tro-shots.js <outdir>  (backdrop picks and the shelf pick at 390x844 and 390x600)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..'), SH = process.argv[2];
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const [W, Hh] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); TC_API.st().troph = TC_API.D.TROPHIES.slice(0, 9).map((x, i) => ({ id: x.id, tier: i, wins: [{ at: Date.now() - i * 86400000, k: 'w' + i }] })); persist(); $('login').hidden = true; showHub(); });
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw'); await p.waitForTimeout(700);
    await p.click('.s4hs-sh [data-gp="display"]'); await p.waitForTimeout(400);
    const tag = `${W}x${Hh}`;
    await p.click('.s4hs-sh [data-sl="tro_back"]'); await p.waitForTimeout(700);
    const n = await p.evaluate(() => document.querySelectorAll('.s4hs-sh .rw .hs-tl').length);
    for (const i of [2, 3, Math.min(5, n)]) { await p.click(`.s4hs-sh .rw .hs-tl:nth-child(${i})`); await p.waitForTimeout(1100); await p.screenshot({ path: `${SH}/back_${tag}_${i}.png` }); }
    await p.click('.s4hs-sh [data-sl="tro_style"]'); await p.waitForTimeout(700); await p.click('.s4hs-sh .rw .hs-tl:nth-child(2)'); await p.waitForTimeout(1200); await p.screenshot({ path: `${SH}/shelf_${tag}.png` });
    console.log(tag, 'tiles', n, 'pe', JSON.stringify(pe)); await ctx.close();
  }
  await b.close(); srv.close();
})();
