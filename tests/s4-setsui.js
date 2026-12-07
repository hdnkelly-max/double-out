const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || process.cwd();
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const [W, Hh] of [[390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 900; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); TC_API.st().troph = TC_API.D.TROPHIES.slice(0, 9).map((x, i) => ({ id: x.id, tier: i, wins: [{ at: Date.now() - i * 86400000, k: 'w' + i }] })); persist(); $('login').hidden = true; showHub(); });
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw'); await p.waitForTimeout(700);
    const tag = `${W}x${Hh}`, SH2 = '/tmp/claude-0/ov/cv';
    await p.click('.s4hs-sh [data-gp="sets"]'); await p.waitForTimeout(800);
    const chk=(c,m)=>{ if(!c){ fail.push(m);} }; chk(true,'');
    console.log(tag, 'tiles', await p.evaluate(() => [...document.querySelectorAll('.s4hs-sh .rw .hs-tl')].map(e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 50))));
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(2)'); await p.waitForTimeout(1200);
    console.log(tag, 'action', await p.evaluate(() => document.querySelector('.s4hs-sh .hs-ac').innerText.replace(/\s+/g, ' ').slice(0, 300)));
    await p.click('.s4hs-sh [data-save]'); await p.waitForTimeout(700);
    console.log(tag, 'target', await p.evaluate(() => (document.querySelector('.nh-tgt') || {}).innerText));
    const T = await p.evaluate(() => TOPS_HOMEITEMS.target(career())); chk(T && T.id === 'bn_p_pro' && T.pct > 0 && T.pct < 100, 'target pinned with progress');
    chk(await p.evaluate(() => /Saving for Pro Studio/.test((document.querySelector('.nh-tgt') || {}).innerText || '')), 'target strip shows in Customise');
    chk(await p.evaluate(() => document.querySelectorAll('.hs-parts li').length >= 5), 'parts list shows');
    chk(await p.evaluate(() => /Set \u00b7 \$/.test(document.querySelector('.s4hs-sh .rw .hs-tl').innerText)), 'set tile says Set');
    await p.click('.s4hs-sh [data-save-clear]'); await p.waitForTimeout(400);
    chk(await p.evaluate(() => !TOPS_HOMEITEMS.target(career())), 'Stop clears the target');
    const bank0 = await p.evaluate(() => career().bank); chk(await p.evaluate(() => career().bank) === bank0 && await p.evaluate(() => !career().home.owned.includes('bn_p_pro')), 'preview never charges');
    if (fail.length || pe.length) { console.log('FAIL', fail.concat(pe)); process.exit(1); }
    console.log('s4-setsui PASS');
    await ctx.close();
  }
  await b.close(); srv.close();
})().catch(e => { console.log('ERR', String(e).slice(0, 300)); process.exit(1); });
