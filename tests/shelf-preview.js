// SHELF PREVIEW interim: trying a shelf style on draws NOTHING on the wall (Hayden, v5.87: the ghost block sat over the dartboard); the sheet's capacity card carries the 3 -> 4 story; writes nothing. usage: node tests/shelf-preview.js [dir]   (SHOTS=<folder> saves screenshots at 390x844 and 390x600)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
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
    await p.click('.s4hs-sh [data-gp="display"]'); await p.waitForTimeout(400); await p.click('.s4hs-sh [data-sl="tro_style"]'); await p.waitForTimeout(900);
    const ST = () => p.evaluate(() => ({ eq: JSON.stringify(career().home.equipped), own: career().home.owned.join(), bank: career().bank, card: ((document.querySelector('.s4hs-sh .bx') || {}).textContent || '') }));
    const L = () => p.evaluate(() => { const l = document.querySelector('#rbApp .s4sx-l'); return l ? { slots: l.querySelectorAll('.s4sx-s').length, nw: l.querySelectorAll('.s4sx-s.nw').length, withTrophy: l.querySelectorAll('.s4sx-s img').length, tag: (l.querySelector('.s4sx-t') || {}).textContent, eq: JSON.stringify(career().home.equipped), own: career().home.owned.join(), bank: career().bank } : null; });
    const tag = `${W}x${Hh}`; global.__dbg = async () => p.evaluate(() => { const l = document.querySelector("#rbApp .s4sx-l"); const st = l && l.parentElement; const r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(","); }; return l ? { stage: st.className + " " + r(st), l: r(l), p: r(l.querySelector(".s4sx-p")), s: [...l.querySelectorAll(".s4sx-s")].map(r), t: r(l.querySelector(".s4sx-t")) } : null; }); if (SH) await p.screenshot({ path: `${SH}/shelf_${tag}_0_before.png` });
    out[tag + 'none'] = await L(); if (out[tag + 'none']) fail.push(tag + ' no preview layer before a pick');
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(2)'); await p.waitForTimeout(1200); const a = out[tag + 'a'] = await L();
    if (SH) await p.screenshot({ path: `${SH}/shelf_${tag}_1_glass_3to4.png` }); if (process.env.DBG) console.log(tag, JSON.stringify(await global.__dbg()));
    { const t = await ST(); if (a) fail.push(tag + ' no ghost block on the wall ' + JSON.stringify(a)); if (!/3\s*(→|->|to)\s*5/.test(t.card) || t.eq !== '{}' || t.own !== '' || t.bank !== 60000) fail.push(tag + ' 3 to 4 card and nothing written ' + JSON.stringify(t).slice(0, 300)); }
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(1)'); await p.waitForTimeout(900); if (await L()) fail.push(tag + ' the room’s own tile clears the preview');
    // own the first style: the next one shows 5 to 7 (two rows)
    await p.evaluate(() => { const c = career(); c.home.owned.push('ts_glassf'); persist(); }); await p.click('.s4hs-sh [data-sl="tro_light"]'); await p.waitForTimeout(500); await p.click('.s4hs-sh [data-sl="tro_style"]'); await p.waitForTimeout(700);
    await p.click('.s4hs-sh .rw .hs-tl:nth-child(3)'); await p.waitForTimeout(1200); const c2 = out[tag + 'c'] = await L();
    if (SH) await p.screenshot({ path: `${SH}/shelf_${tag}_2_next_4to7.png` });
    { const t = await ST(); if (c2) fail.push(tag + ' no ghost block, 5 to 7 ' + JSON.stringify(c2)); if (!/5\s*(→|->|to)\s*7/.test(t.card)) fail.push(tag + ' 5 to 7 card ' + t.card.slice(0, 120)); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(900); if (await L()) fail.push(tag + ' closing the sheet clears the preview');
    if (pe.length) fail.push(tag + ' page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 900));
  if (fail.length) { console.log('shelf-preview: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('shelf-preview: PASS');
})();
