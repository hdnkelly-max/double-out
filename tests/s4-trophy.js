// S4 trophy detail + promotion moment (Experience, tc/s4trophy.js, ?trophy=1). usage: node tests/s4-trophy.js [dir]   (~1 min)
//  A. flag off: nothing of it is present, a won trophy opens the game's own detail, no storage key is written.
//  B. flag on: a won trophy opens the picture-first detail with ONLY stored fields (a backfilled win shows the date and nothing invented;
//     a real final shows opponent and score); text >= 12px, taps >= 44px; Close works.
//  C. flag on: a promotion shows the moment once (venue name, level plate, auto-dismiss, tap dismiss); a reload does not replay it.
// Never contacts supabase.co (routed to abort). Set TOPS_ASSETS=<dir with assets/> to see the art (stills); the test does not need it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'), AS = process.env.TOPS_ASSETS || '';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = AS && /^\/assets\//.test(u) ? path.join(AS, u) : path.join(dir, u);
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }); const fail = [], out = {}, hits = [];
  const ready = p => p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }).then(() => p.waitForTimeout(1200));
  const open = async (W, H, qs, pre) => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(pre => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); if (pre && !sessionStorage.getItem('pre')) { sessionStorage.setItem('pre', '1'); for (const k in pre) localStorage.setItem(k, pre[k]); } } catch (e) {} }, pre || null);
    await p.route(/./, r => { const u = r.request().url(); if (/supabase\.co/.test(u)) { hits.push(u); return r.abort(); } if (/jsdelivr|googleapis|gstatic|youtube|cdnjs/.test(u)) return r.abort(); return r.continue(); });
    await p.goto(base + qs, { timeout: 240000, waitUntil: "domcontentloaded" }); await ready(p); return { ctx, p }; };
  const career = (p, o = {}) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden'; if (!o.keep) newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); c.bank = 60; if (o.level != null) { const k = c.circuit; c.tier = o.level; k.level = o.level; k.week = 1; k.grants = { [o.level]: 1 }; k.card = false; }
    if (o.troph) { const t = TC_API.st(); t.troph = o.troph.map(x => ({ id: x[0], tier: 0, wins: [x[1]] })); } persist(); $('login').hidden = true; showHub('play'); }, o)
    .then(() => p.waitForTimeout(1600)).then(() => p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Sheet').forEach(e => e.remove()); }));
  const REAL = ['club_night', { at: 1765000000000, opp: 'Pete the Plumber', score: '3–1', venue: '', avg: 61.2 }], FILLED = ['club_champs', { at: 1765100000000, opp: '', score: 'RSA club night', venue: 'RSA club night', k: 'ev:club_night:x' }];
  const cab = p => p.evaluate(() => { TC_API.cabinet2D(); }).then(() => p.waitForTimeout(900));
  const det = p => p.evaluate(() => { const d = document.getElementById('s4twDetail'); if (!d) return null; const t = e => (e || {}).textContent || '';
    const small = [...d.querySelectorAll('*')].filter(e => e.children.length === 0 && t(e).trim() && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.tagName), x = d.querySelector('.s4tw-x').getBoundingClientRect();
    return { h: t(d.querySelector('h2')), rows: [...d.querySelectorAll('dl div')].map(r => t(r.querySelector('dt')) + '=' + t(r.querySelector('dd'))), small, xh: Math.round(x.height), xw: Math.round(x.width), img: (d.querySelector('img') || {}).src || '' }; });
  const tapTro = (p, name) => p.evaluate(name => { const b = [...document.querySelectorAll('.tc-sheet.tc-cab .tc-tro')].find(x => (x.querySelector('img') || {}).alt === name); if (!b) return false; b.click(); return true; }, name).then(x => p.waitForTimeout(400).then(() => x));
  // A: flag off
  { const { p, ctx } = await open(390, 844, '?s3=1&s4=1&cab2d=1'); await career(p, { level: 1, troph: [REAL] }); await cab(p);
    const o = out.A = await p.evaluate(() => ({ api: !!window.TOPS_S4TROPHY, css: [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => /s4tw-/.test(r.cssText)); } catch (e) { return false; } }), key: localStorage.getItem('tops_trophy_lv'), flag: localStorage.getItem('tops_trophy') }));
    if (o.api || o.key !== null || o.flag !== null) fail.push('A flag off must leave no trace ' + JSON.stringify(o));
    const hit = await tapTro(p, 'Kauri Arms Pub League'); o.det = await p.evaluate(() => ({ mine: !!document.getElementById('s4twDetail'), game: ((document.getElementById('tcCabDet') || {}).textContent || '').slice(0, 60) }));
    if (!hit || o.det.mine || !/Pete the Plumber/.test(o.det.game)) fail.push('A the game\'s own detail should open ' + JSON.stringify(o.det));
    await p.evaluate(() => { try { TC_API.promo; } catch (e) {} }); await ctx.close(); }
  // B and C share one flag-on page (the game is heavy; one load, the viewport switched), C ends with one reload
  { const { p, ctx } = await open(390, 844, '?s3=1&s4=1&cab2d=1&trophy=1', { tops_trophy_lv: '0' }); await career(p, { level: 0, troph: [REAL, FILLED] });
    const st = () => p.evaluate(() => { const e = document.getElementById('s4twPromo'); return e ? { name: (e.querySelector('h2') || {}).textContent, k: (e.querySelector('.s4tw-pk') || {}).textContent, bg: (e.querySelector('.s4tw-bg') || {}).style.backgroundImage, fs: Math.min(...[...e.querySelectorAll('h2,p,.s4tw-pk,small')].map(x => parseFloat(getComputedStyle(x).fontSize))) } : null; });
    const shot = (n) => process.env.STILLS ? p.screenshot({ path: path.join(process.env.STILLS, n) }) : Promise.resolve();
    for (const [W, H] of [[390, 844], [360, 640]].filter(v => !process.env.VP || +process.env.VP === v[0])) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(500);
      await p.evaluate(() => document.querySelectorAll('.tc-sheet').forEach(e => e.remove())); await cab(p);
      let hit = await tapTro(p, 'Kauri Arms Pub League'), d = out['B' + W + 'a'] = await det(p);
      if (!hit || !d) fail.push(W + ' B real final: detail did not open'); else {
        const need = ['Date=', 'Final against=Pete the Plumber', 'Final score=3–1']; if (d.rows.length !== 3 || need.some((n, i) => d.rows[i].indexOf(n) !== 0 || (i === 0 && d.rows[0].length < 8))) fail.push(W + ' B real final rows ' + JSON.stringify(d.rows));
        if (d.rows.some(r => /61|Avg|avg/.test(r))) fail.push('B shows a field it was not asked for'); if (d.small.length) fail.push(W + ' B text under 12px ' + d.small); if (d.xh < 44 || d.xw < 44) fail.push(W + ' B Close under 44px ' + d.xh + 'x' + d.xw); if (!/tr_club_night\.webp/.test(d.img)) fail.push('B art ' + d.img); }
      await shot(`detail-real-${W}x${H}.png`);
      await p.evaluate(() => document.querySelector('.s4tw-x').click()); await p.waitForTimeout(200); if (await p.evaluate(() => !!document.getElementById('s4twDetail'))) fail.push(W + ' B Close did not close');
      hit = await tapTro(p, 'RSA Club Singles'); d = out['B' + W + 'b'] = await det(p);
      if (!hit || !d) fail.push(W + ' B backfilled: detail did not open'); else { if (!(d.rows.length === 1 && /^Date=/.test(d.rows[0]) || d.rows.length === 2 && d.rows[1] === 'Venue=RSA club night')) fail.push(W + ' B backfilled win shows the date (and a venue if stored) only ' + JSON.stringify(d.rows)); if (d.rows.some(r => /Final/.test(r))) fail.push('B backfilled win invented an opponent or score ' + JSON.stringify(d.rows)); }
      await shot(`detail-backfilled-${W}x${H}.png`); await p.evaluate(() => { document.querySelector('.s4tw-x').click(); document.querySelectorAll('.tc-sheet').forEach(e => e.remove()); }); }
    // C: the promotion moment, once per promotion
    let lvl = 0; const up = async () => { lvl++; await p.evaluate(l => { const k = career().circuit; k.level = l; career().tier = l; persist(); }, lvl); await p.waitForTimeout(1500); };
    await p.waitForTimeout(1200); if (await st()) fail.push('C a moment with nothing new');
    for (const [W, H] of [[390, 844], [360, 640]].filter(v => !process.env.VP || +process.env.VP === v[0])) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(400); await up(); const s = out['C' + W] = await st();
      if (!s || s.name !== ['', 'Club', 'Regional Opens', 'DPNZ Tour'][lvl] || !new RegExp('s3/img/v' + lvl + '\\.jpg').test(s.bg) || s.k.indexOf('Level ' + (lvl + 1) + ' of 7') < 0 || s.fs < 12) fail.push(W + ' C the moment ' + JSON.stringify(s));
      await p.waitForTimeout(400); await shot(`promo-${W}x${H}.png`);
      await p.waitForTimeout(2700); if (await st()) fail.push(W + ' C the moment did not end by itself'); await p.waitForTimeout(2000); if (await st()) fail.push(W + ' C the moment came back');
      if (await p.evaluate(() => localStorage.getItem('tops_trophy_lv')) !== String(lvl)) fail.push('C level seen not recorded'); }
    await up(); if (!await st()) fail.push('C a third promotion did not show'); await p.mouse.click(180, 300); await p.waitForTimeout(450); if (await st()) fail.push('C a tap did not dismiss');
    await p.reload({ timeout: 240000, waitUntil: 'domcontentloaded' }); await ready(p); const lv = await p.evaluate(() => { try { return career().circuit.level; } catch (e) { return -1; } }); if (lv !== lvl) await p.evaluate(l => { career().circuit.level = l; career().tier = l; }, lvl);
    await p.waitForTimeout(3000); if (await st()) fail.push('C a reload replayed the moment'); out.reloadLevel = lv;
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  out.supabaseAborted = hits.length;   /* the game tries; the route aborts every one, nothing leaves the box */
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-trophy FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out)); process.exit(1); }
  console.log('s4-trophy PASS ' + JSON.stringify(out));
})();
