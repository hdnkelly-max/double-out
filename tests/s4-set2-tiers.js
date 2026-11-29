// S4 older screens set 2 (Engine, behind ?s4=1): Achievement tiers. usage: node tests/s4-set2-tiers.js [dir]
//  360x740: TC_API.tiersView opens the reshaped sheet: 8 cards from TC_DATA.TIERS, totals that match the card state, the earned pips lit in
//  their metal, the next requirement and n / target from the same data, medal art grey with no progress; nothing wider than the screen;
//  the game's close button still closes it. ?s4=0: the game's own list.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async qs => { const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; newCareer(); persist(); $('login').hidden = true; const t = TC_API.st(); t.stats = Object.assign(t.stats || {}, { max: 7, wins: 12 }); t.tiers = Object.assign(t.tiers || {}, { tier180: 1, tierwin: 3 }); TC_API.tiersView(); });
    await p.waitForTimeout(600); return { p, ctx }; };
  { const { p, ctx } = await page('?s4=1');
    const o = out.on = await p.evaluate(() => { const sh = document.querySelector('.tc-sheet.tc-tiers'); if (!sh) return null; const c = [...sh.querySelectorAll('.s4tr-c')];
      const card = n => c.find(x => x.querySelector('b').textContent.trim() === n);
      const pip = (cd, i) => getComputedStyle(cd.querySelectorAll('.s4tr-pips i')[i]).backgroundColor;
      const mx = card('Maximums'), wn = card('Winner'), bf = card('Bull Finisher');
      return { s4tr: sh.classList.contains('s4tr'), cards: c.length, tot: [...sh.querySelectorAll('.s4tr-sum b')].map(x => +x.textContent),
        mx: { next: mx.querySelector('small').textContent, ct: mx.querySelector('.s4tr-ct span').textContent, pip0: pip(mx, 0) },
        wn: { next: wn.querySelector('small').textContent, done: wn.classList.contains('done'), pip2: pip(wn, 2) },
        bfOff: bf.querySelector('.s4tr-em').classList.contains('off'), mxOff: mx.querySelector('.s4tr-em').classList.contains('off'),
        wide: [...sh.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length }; });
    if (!o) fail.push('on: no tiers sheet'); else {
      if (!o.s4tr || o.cards !== 8) fail.push('on: not reshaped ' + JSON.stringify(o));
      if (o.tot.join() !== '2,1,1') fail.push('on: totals ' + o.tot.join());
      if (!/^Silver · Throw 25 180s$/.test(o.mx.next) || !/^7\s*\/\s*25$/.test(o.mx.ct.trim()) || o.mx.pip0 !== 'rgb(192, 133, 82)') fail.push('on: Maximums ' + JSON.stringify(o.mx));
      if (!o.wn.done || !/All three/.test(o.wn.next) || o.wn.pip2 !== 'rgb(233, 196, 106)') fail.push('on: Winner ' + JSON.stringify(o.wn));
      if (!o.bfOff || o.mxOff) fail.push('on: medal art grey state ' + JSON.stringify([o.bfOff, o.mxOff])); if (o.wide) fail.push('on: wider than the screen'); }
    await p.evaluate(() => document.querySelector('.tc-tiers .tc-x').click()); await p.waitForTimeout(500); out.closed = await p.evaluate(() => !document.querySelector('.tc-tiers'));
    if (!out.closed) fail.push('on: close did not close'); if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page('?s4=0'); out.off = await p.evaluate(() => ({ s4tr: !!document.querySelector('.s4tr'), rows: document.querySelectorAll('.tc-tiers .tc-trow').length })); if (out.off.s4tr || out.off.rows !== 8) fail.push('off: ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-set2-tiers'); })();
