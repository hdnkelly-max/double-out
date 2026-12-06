// CZ2 sheet fit: a picked tile is fully inside the shop row, and on a 600 px phone the sheet leaves the room 24 px+ more than before (top of the sheet at or below y 262). usage: node tests/cz2-ux.js [dir]   (SHOTS=<folder> saves 390x844 and 390x600)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1&homenew=1&cz2=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const home of ['penthouse']) for (const [W, H] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(h => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, h); persist(); $('login').hidden = true; showHub(); }, home);
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw'); await p.waitForTimeout(800);
    await p.click('.s4hs-sh [data-gp="room"]'); await p.click('.s4hs-sh [data-sl="oche"]'); await p.waitForTimeout(500);
    const ids = await p.evaluate(() => [...document.querySelectorAll('.s4hs-sh .rw [data-it]')].map(e => e.dataset.it));
    for (const id of [ids[ids.length - 1], ids[2], ids[ids.length - 1]]) {
      await p.click(`.s4hs-sh .rw [data-it="${id}"]`); await p.waitForTimeout(900);
      const r = await p.evaluate(id => { const rw = document.querySelector('.s4hs-sh .rw'), t = rw.querySelector(`[data-it="${id}"]`), a = rw.getBoundingClientRect(), b = t.getBoundingClientRect(); return { sl: Math.round(rw.scrollLeft), sw: rw.scrollWidth, ol: t.offsetLeft, rol: rw.offsetLeft, ow: t.offsetWidth, l: Math.round(b.left - a.left), r: Math.round(a.right - b.right), w: Math.round(a.width), top: Math.round(document.querySelector('.s4hs-sh .bx').getBoundingClientRect().top) }; }, id);
      out[W + 'x' + H + id] = r; if (r.l < 0 || r.r < 8) fail.push(W + 'x' + H + ' tile ' + id + ' not fully in view ' + JSON.stringify(r));
      if (H === 600 && r.top > 0 && r.top < 262) fail.push('600 px sheet top too high ' + JSON.stringify(r));
      if (SH) await p.screenshot({ path: `${SH}/ux_${W}x${H}_${id}.png` });
    }
    if (pe.length) fail.push(home + ' page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out));
  if (fail.length) { console.log('cz2-ux: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('cz2-ux: PASS');
})();
