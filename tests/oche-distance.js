// OCHE DISTANCE + FLOOR PLANE (Hayden 7 Dec: "oche too close to the wall again", floor previews were a flat band). usage: node tests/oche-distance.js [dir]  (SHOTS=<folder>)
//  A real oche is ~2.37 m from the board, so it sits 55-75% of the way down the floor (wall line fj to the front edge). This pins that for every Penthouse oche item (sprite y read off the drawn
//  image, at 390x844 and 390x600), pins the legacy oche line of all three homes to 55-95% down, and checks a floor preview is a perspective image of the floor (not an svg band): it starts
//  at the wall line, runs to the bottom, and keeps the rug/oche sprites above it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS || '';
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/double-out.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/double-out.html?s4=1&look=0&homenew=1&cz2=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const FJ = .703, lo = FJ + .55 * (1 - FJ), hi = FJ + .75 * (1 - FJ);
  for (const [W, Hh] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); persist(); $('login').hidden = true; showHub(); });
    await p.waitForTimeout(800); await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForSelector('#rbApp .s4hh-pl', { timeout: 30000 }); await p.waitForTimeout(1800);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw', { timeout: 10000 }); await p.waitForTimeout(900);
    const tag = `${W}x${Hh}`;
    await p.click('.s4hs-sh [data-gp="room"]'); await p.waitForTimeout(250); await p.click('.s4hs-sh [data-sl="oche"]'); await p.waitForTimeout(500);
    const probe = () => p.evaluate(() => { const i = document.querySelector('#rbApp .s4hh-stage .s4cz2-l img.s4cz2-i'); if (!i) return null; const t = parseFloat(i.style.top) / 100, h = i.naturalHeight / i.naturalWidth * parseFloat(i.style.width) / 100 * 1280 / 853, l = parseFloat(i.style.left) / 100, w = parseFloat(i.style.width) / 100; return { sp: i.dataset.sp, top: t, h, bottom: t + h, centre: t + h / 2, left: l, right: l + w }; });
    for (const [it, kind] of [['oc_led', 'bar'], ['oc_alu', 'bar'], ['oc_paint', 'bar'], ['oc_inlay', 'platform']]) {
      await p.click(`.s4hs-sh .rw [data-it="${it}"]`); await p.waitForTimeout(1300); const r = out[tag + it] = await probe(); if (SH) await p.screenshot({ path: `${SH}/od_${tag}_${it}.png` });
      if (!r) { fail.push(`${tag} ${it} draws a sprite`); continue; }
      /* judged by the centre of the drawn box (the LED bar sits mid-box, inside a tall glow) */
      const yy = r.sp === 'bar_led_toe' ? r.centre : (kind === 'bar' ? r.top + r.h / 2 : r.centre);
      if (yy < lo || yy > hi) fail.push(`${tag} ${it} (${r.sp}) sits at y ${yy.toFixed(3)}; a real oche is 55-75% down the floor = ${lo.toFixed(3)}-${hi.toFixed(3)}`);
      if (r.bottom > (r.sp === 'bar_led_toe' ? 1.05 : 1.02)) fail.push(`${tag} ${it} runs off the front of the plate (${r.bottom.toFixed(3)})`);
    }
    // the floor preview is a perspective image of the floor, from the wall line down, under the sprites
    await p.click('.s4hs-sh [data-sl="floor"]'); await p.waitForTimeout(500);
    for (const it of ['fl_concrete', 'fl_oakp', 'fl_herring', 'fl_marble', 'fl_black']) {
      await p.click(`.s4hs-sh .rw [data-it="${it}"]`); await p.waitForTimeout(1500);
      const r = out[tag + it] = await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), f = st.querySelector('img.s4fx-fl'), band = [...st.querySelectorAll('svg.s4fx-t:not(.s4fx-q)')].filter(s => /^fl_/.test(s.dataset.fx || '')).length; if (!f) return { img: false, band }; const t = parseFloat(f.style.top), h = parseFloat(f.style.height); return { img: true, top: t, bottom: t + h, w: f.naturalWidth, h: f.naturalHeight, band, own: JSON.stringify(career().home.equipped) }; });
      if (SH) await p.screenshot({ path: `${SH}/od_${tag}_${it}.png` });
      if (!r.img || r.band || Math.abs(r.top - 70.1) > .6 || Math.abs(r.bottom - 100) > .6 || r.w < 800) fail.push(`${tag} ${it} draws as a floor-plane image from the wall line to the front edge, no svg band: ${JSON.stringify(r)}`);
      if (r.own && r.own !== '{}') fail.push(`${tag} a floor try-on writes nothing: ${r.own}`);
    }
    if (pe.length) fail.push(`${tag} page errors ${pe.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  // legacy oche lines (Lodge, Shed, and the Penthouse with the flag off)
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/double-out.html?s4=1&look=0&homenew=1`, { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_S4FX, null, { timeout: 120000 }).catch(() => {});
  const leg = await p.evaluate(() => { const src = [...document.scripts].map(s => s.textContent).join('\n'), m = src.match(/\/\*FX-DATA\*\/ const FX = (\{.*?\});/s); return m ? JSON.parse(m[1]) : null; });
  if (!leg) fail.push('could not read the FX table'); else Object.keys(leg).forEach(k => { const v = leg[k], pc = (v.oche[1] - v.fj) / (1 - v.fj); out['legacy_' + k] = +pc.toFixed(2); if (pc < .55 || pc > .95) fail.push(`${k} legacy oche line is ${(pc * 100).toFixed(0)}% down the floor, must be 55-95%`); });
  await ctx.close(); await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 700));
  if (fail.length) { console.log('oche-distance: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('oche-distance: PASS');
})();
