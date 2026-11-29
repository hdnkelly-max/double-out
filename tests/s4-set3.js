// S4 older screens set 3 (Engine, behind ?s4=1): Locker Cards, Binder, Locker Trophies, Cabinet. usage: node tests/s4-set3.js [dir]
//  360x740, Pub won and Club this season, 5 cards, 2 picks: Locker > Cards has the pack panel with the game's own Open (it opens the picks),
//  Binder / Loadout tiles (the game's buttons), six unlock slots (one opens the game's loadout and that slot's picker); the binder has the meter
//  (3 set bars) and a 3-column grid; Locker > Trophies has 7 rows (Pub won, Club this season) and a row opens the cabinet; the cabinet has the
//  7 trophies (1 won, Club next), the best cards on the stand, and a won trophy shows the game's own detail. A new player: Nothing to open and
//  Play your next match goes to the Circuit tab. Nothing wider than the screen. ?s4=0: none of it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async (qs, st) => { const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(st => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const t = TC_API.st(), D = TC_API.D;
      if (st === 'prog') { const cs = D.CARDS.filter(c => !c.exclusive); [0, 5, 17, 30, 40].forEach(i => { if (cs[i]) t.own[cs[i].id] = 1; }); t.picks = (t.picks || []).concat([{ src: 'test' }, { src: 'test' }]); t.troph = [{ id: 'club_night', wins: [{ opp: 'Pete the Plumber', score: '3–1', at: Date.now() }] }]; career().tier = 1; }
      persist(); $('login').hidden = true; showHub('play'); }, st);
    await p.waitForTimeout(2200); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('locker'); });
    await p.waitForTimeout(600); return { p, ctx }; };
  const tab = (p, k) => p.evaluate(k => document.querySelector(`#rbApp [data-lk="${k}"]`).click(), k).then(() => p.waitForTimeout(700));
  const wide = (p, root) => p.evaluate(root => [...document.querySelectorAll(root + ' *')].filter(e => { const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).position === 'fixed') return false; let l = q.left, r = q.right; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).overflowX !== 'visible') { const k = a.getBoundingClientRect(); l = Math.max(l, k.left); r = Math.min(r, k.right); } } return r > l && (r > innerWidth + 1 || l < -1); }).map(e => e.className || e.tagName).slice(0, 3), root);
  { const { p, ctx } = await page('?s4=1', 'prog'); const o = out.prog = {};
    await tab(p, 'cards');
    o.cards = await p.evaluate(() => ({ s4: !!document.querySelector('.s4c3'), open: (document.querySelector('.s4c3-pack #rbOpen') || {}).textContent || '', tiles: !!document.querySelector('.s4c3-tiles #rbBinder') && !!document.querySelector('.s4c3-tiles #rbLoad'), slots: document.querySelectorAll('.s4c3-slot').length, grid: !!document.querySelector('.s4c3 > .rb-grid:not(.s4c3-gone)'), note: /never change how you throw/.test((document.querySelector('.s4c3-note') || {}).textContent || '') }));
    o.cards.wide = await wide(p, '#rbMain');
    if (!o.cards.s4 || !/Open 2 picks/i.test(o.cards.open) || !o.cards.tiles || o.cards.slots !== 6 || o.cards.grid || !o.cards.note || o.cards.wide.length) fail.push('cards ' + JSON.stringify(o.cards));
    await p.evaluate(() => document.querySelector('.s4c3-slot[data-s4slot="hat"]').click()); await p.waitForTimeout(900);
    o.slot = await p.evaluate(() => ({ load: !!document.querySelector('.tc-load'), sheets: document.querySelectorAll('.tc-sheet, [class*="tc-bs"]').length }));
    if (!o.slot.load || o.slot.sheets < 2) fail.push('slot did not open the loadout picker ' + JSON.stringify(o.slot));
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,[class*="tc-bs"]').forEach(e => e.remove()); document.body.classList.remove('tc-preview'); TOPS_RB.open('locker'); }); await p.waitForTimeout(500); await tab(p, 'cards');
    await p.evaluate(() => { window.__op = 0; const f = TC_API.openPack; TC_API.openPack = function (L) { window.__op = (L || []).length; }; document.getElementById('rbOpen').click(); TC_API.openPack = f; }); await p.waitForTimeout(300); o.pack = await p.evaluate(() => window.__op === 2);   /* the game's own Open, with both picks */
    if (!o.pack) fail.push('Open did not open the picks');
    await p.evaluate(() => { document.querySelectorAll('.tcpk,.tc-sheet,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('locker'); }); await p.waitForTimeout(500); await tab(p, 'cards');
    await p.evaluate(() => document.getElementById('rbBinder').click()); await p.waitForTimeout(900);
    o.binder = await p.evaluate(() => { const s = document.querySelector('.tc-binder'); if (!s) return null; return { s4: s.classList.contains('s4b3'), bars: s.querySelectorAll('.s4b3-sets > div').length, n: (s.querySelector('.s4b3-mt b') || {}).textContent, cols: new Set([...s.querySelectorAll('.tc-grid .tc')].slice(0, 6).map(k => Math.round(k.getBoundingClientRect().left))).size, what: !!s.querySelector('.s4b3-meter #tcWhat') }; });
    o.binder && (o.binder.wide = await wide(p, '.tc-binder'));
    if (!o.binder || !o.binder.s4 || o.binder.bars !== 3 || o.binder.n !== '5' || o.binder.cols !== 3 || !o.binder.what || o.binder.wide.length) fail.push('binder ' + JSON.stringify(o.binder));
    await p.evaluate(() => { const x = document.querySelector('.tc-binder .tc-x'); if (x) x.click(); }); await p.waitForTimeout(500);
    await tab(p, 'troph');
    o.troph = await p.evaluate(() => { const r = [...document.querySelectorAll('.s4t3-row')]; return { n: r.length, won: r.findIndex(x => x.classList.contains('won')), cur: r.findIndex(x => x.classList.contains('cur')), h: (document.querySelector('.s4t3-h') || {}).textContent }; });
    o.troph.wide = await wide(p, '#rbMain');
    if (o.troph.n !== 7 || o.troph.won !== 0 || o.troph.cur !== 1 || !/1 of 7/i.test(o.troph.h || '') || o.troph.wide.length) fail.push('trophies ' + JSON.stringify(o.troph));
    await p.evaluate(() => document.querySelectorAll('.s4t3-row')[2].click()); await p.waitForTimeout(1200);
    o.cabs = await p.evaluate(() => [...document.querySelectorAll('.tc-sheet.tc-cab')].map(x => x.className + (x.querySelector('.tc-cablayer') ? ' L' : '')));
    o.cab = await p.evaluate(() => { const s = document.querySelector('.tc-sheet.tc-cab'); if (!s) return null; const t = [...s.querySelectorAll('.s4k3-t')]; return { s4: s.classList.contains('s4k3'), n: t.length, won: t.filter(x => x.classList.contains('won')).length, next: t.findIndex(x => x.classList.contains('next')), stand: s.querySelectorAll('.s4k3-cards .tc').length }; });
    if (o.cab) { await p.evaluate(() => document.querySelector('.s4k3-t.won').click()); await p.waitForTimeout(400); o.cab.det = await p.evaluate(() => ((document.querySelector('#tcCabDet') || {}).textContent || '').slice(0, 40)); o.cab.wide = await wide(p, '.tc-sheet.tc-cab'); }
    if (!o.cab || o.cabs.length !== 1 || !o.cab.s4 || o.cab.n !== 7 || o.cab.won !== 1 || o.cab.next !== 1 || o.cab.stand < 1 || !/Kauri Arms Pub League/.test(o.cab.det || '') || o.cab.wide.length) fail.push('cabinet ' + JSON.stringify([o.cabs, o.cab]));
    if (p._pe.length) fail.push('prog page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page('?s4=1', 'new'); const o = out.fresh = {}; await tab(p, 'cards');
    o.nothing = await p.evaluate(() => ({ txt: (document.querySelector('.s4c3-px > b') || {}).textContent, play: !!document.getElementById('s4c3Play') }));
    await p.evaluate(() => document.getElementById('s4c3Play').click()); await p.waitForTimeout(700);
    o.tab = await p.evaluate(() => (document.querySelector('#rbTabs [aria-selected="true"]') || {}).dataset ? document.querySelector('#rbTabs [aria-selected="true"]').dataset.t : null);
    if (!/Nothing to open/i.test(o.nothing.txt || '') || !o.nothing.play || o.tab !== 'circuit') fail.push('new player ' + JSON.stringify(o));
    if (p._pe.length) fail.push('new page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page('?s4=0', 'prog'); await tab(p, 'cards'); out.off = await p.evaluate(() => ({ s4: !!document.querySelector('.s4c3, .s4t3'), grid: !!document.querySelector('#rbMain .rb-grid') })); if (out.off.s4 || !out.off.grid) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-set3'); })();
