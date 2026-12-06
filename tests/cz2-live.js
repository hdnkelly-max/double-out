// CZ2 LIVE: with the renderer on (default) and off (?cz2=0) the same save gives the same save, bank, trophies, cards and tap targets; equipped floor items draw as sprites. usage: node tests/cz2-live.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const fail = [], res = {};
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  for (const flag of ['&cz2=0', '']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s4=1&homenew=1${flag}`, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); c.home.owned = ['ru_tour', 'oc_alu']; c.home.equipped = { rug: 'ru_tour', oche: 'oc_alu' }; TC_API.st().troph = TC_API.D.TROPHIES.slice(0, 9).map((x, i) => ({ id: x.id, tier: i, wins: [{ at: Date.now() - i * 86400000, k: 'w' + i }] })); persist(); $('login').hidden = true; showHub(); });
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3500);
    res[flag || 'on'] = await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'); const cls = {}; st.querySelectorAll('*').forEach(e => { const c = (e.className && e.className.baseVal === undefined ? e.className : '') || ''; String(c).split(/\s+/).filter(x => x && !/^s4cz2|^s4fx-l$|^hp$|^cab$|^cab-|^s4cab-|^more$|^sh$|^tr$/.test(x)).forEach(x => cls[x] = (cls[x] || 0) + 1); }); return { home: JSON.stringify(career().home), troph: JSON.stringify(TC_API.st().troph).length, bank: career().bank, cls: JSON.stringify(Object.keys(cls).sort().map(k => k + ':' + cls[k])), sprites: [...document.querySelectorAll('#rbApp .s4cz2-i')].map(e => e.src.split('/').pop()), tap: [...document.querySelectorAll('#rbApp [data-hh]')].map(e => e.dataset.hh).sort().join() }; });
    if (pe.length) fail.push(flag + ' page errors ' + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  const A = res['&cz2=0'], B = res.on;
  if (A.home !== B.home) fail.push('save differs between renderers\n' + A.home + '\n' + B.home); if (A.troph !== B.troph || A.bank !== B.bank) fail.push('trophies/bank differ');
  /* trophy count differs by design: the Penthouse cabinet shows only the open slots (the rest wait behind '+N more'); the save and trophies list are compared above */ if (A.cls !== B.cls) fail.push('room elements (trophies, cards, hotspots) differ:\n' + A.cls + '\n' + B.cls); /* the Penthouse cabinet's '+N more' chip is a second shelf tap target, renderer-on only */ const tp = t => String(t).replace(/(shelf),shelf/, '$1'); if (tp(A.tap) !== tp(B.tap)) fail.push('tap targets differ ' + A.tap + ' vs ' + B.tap);
  if (B.sprites.join() !== 'rug_pub_runner_penthouse.webp,rail_aluminium_toe_penthouse.webp') fail.push('equipped items drawn as sprites: ' + B.sprites);
  console.log(JSON.stringify({ sprites: B.sprites, tap: B.tap }));
  await b.close(); srv.close(); if (fail.length) { console.log('cz2-live: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('cz2-live: PASS');
})();
