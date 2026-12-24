// CZ2 rug items ru_geo/ru_silk: Director's real sprites now draw them (the tint rectangle is gone); kept in the shop, nothing written by a try-on. History: CZ2 tint-only rug items (ru_geo, ru_silk): kept in the shop with the renderer on, drawn as a clean tint inside the true rug quad (no rectangle), nothing written by a try-on.  usage: node tests/cz2-tint.js [dir]   (SHOTS=<folder> saves screenshots at 390x844 and 390x600)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS, fail = [], out = {};
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1&look=0&homenew=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); persist(); $('login').hidden = true; showHub(); });
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3000);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw'); await p.waitForTimeout(800);
    const tag = `${W}x${H}`, Q = () => p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), q = st && st.querySelector('svg.s4fx-q > path'); const sp = [...(st ? st.querySelectorAll('.s4cz2-i') : [])].map(i => i.dataset.sp); let bb = null; if (q) { const b = q.getBBox(); bb = [b.x, b.y, b.x + b.width, b.y + b.height].map(v => +(v / 100).toFixed(3)); } return { q: !!q, bb, sp, eq: JSON.stringify(career().home.equipped), own: career().home.owned.join(), bank: career().bank }; });
    await p.click('.s4hs-sh [data-gp="room"]'); await p.waitForTimeout(250); await p.click('.s4hs-sh [data-sl="rug"]'); await p.waitForTimeout(500);
    const ids = await p.evaluate(() => [...document.querySelectorAll('.s4hs-sh .rw [data-it]')].map(e => e.dataset.it)); out[tag + 'tiles'] = ids;
    if (!ids.includes('ru_geo') || !ids.includes('ru_silk')) fail.push(tag + ' the shop keeps ru_geo and ru_silk ' + ids);
    for (const it of ['ru_geo', 'ru_silk']) {
      await p.click(`.s4hs-sh .rw [data-it="${it}"]`); await p.waitForTimeout(1200); const a = out[tag + it] = await Q(); if (SH) await p.screenshot({ path: `${SH}/tint_${tag}_${it}.png` });
      if (a.q || a.sp.join() !== it) fail.push(tag + ' ' + it + ' draws its own rug sprite (Director art), no tint rectangle ' + JSON.stringify(a));
      if (a.eq !== '{}' || a.own !== '' || a.bank !== 60000) fail.push(tag + ' ' + it + ' try-on writes nothing ' + JSON.stringify(a)); }
    await p.click('.s4hs-sh .rw [data-it="ru_tour"]'); await p.waitForTimeout(1200); const t = await Q(); if (t.q || t.sp.join() !== 'rug_pub_runner') fail.push(tag + ' a sprite item replaces the tint ' + JSON.stringify(t));
    await p.click('.s4hs-sh .rw [data-it="ru_geo"]'); await p.waitForTimeout(900); await p.click('.s4hs-sh [data-buy]'); await p.waitForTimeout(1200); const b2 = out[tag + 'buy'] = await Q();
    if (!/"rug":"ru_geo"/.test(b2.eq) || b2.own !== 'ru_geo' || b2.q || b2.sp.join() !== 'ru_geo') fail.push(tag + ' buy and equip, tint stays ' + JSON.stringify(b2));
    await p.keyboard.press('Escape'); await p.waitForTimeout(1200); const c2 = await Q(); if (c2.q || c2.sp.join() !== 'ru_geo') fail.push(tag + ' equipped tint draws after close ' + JSON.stringify(c2));
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 700));
  if (fail.length) { console.log('cz2-tint: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('cz2-tint: PASS');
})();
