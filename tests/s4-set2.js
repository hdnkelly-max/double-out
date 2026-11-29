// S4 older screens set 2 (Engine, behind ?s4=1): the Match result. usage: node tests/s4-set2.js [dir]
//  W  390, a won Circuit quarter-final with a level-up: the hub bar and tabs are hidden; WON; the legs table has two rows, the winner's
//     row marked (arrow + white cell) and the right legs; three stat cells, two reward cells; the unlock card carries the game's render;
//     CONTINUE says what's next (the next round); nothing is wider than the screen; CONTINUE still does the game's own Next.
//  L  360, a lost one (event over): LOST, the opponent's row marked, a Circuit points cell, 'Event over' on the button, no overflow.
//  O  ?s4=0: nothing of set 2 is there.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async (W, qs) => { const ctx = await b.newContext({ viewport: { width: W, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200); return { p, ctx }; };
  const play = async (p, lose) => {
    await p.evaluate(lose => { localStorage.removeItem('tops_s3_seen'); save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; if (!lose) { const v = C3.V3(); v.xp = C3.lvNeed(v.lv) - 20; } persist(); $('login').hidden = true; showHub('play'); }, lose);
    await p.waitForTimeout(1500); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)); i++) await p.waitForTimeout(250);
    // win: T20, S20, S1 a visit and D20 from 40; lose: S1, S5, a miss, and the opponent is left on 40
    let k = 0;
    for (let i = 0; i < 5000; i++) { const s = await p.evaluate(([lose, k]) => { try { if (!S || S.done) return 'done'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
        if (lose && S.cur === 1 && S.p[1].score > 40) S.p[1].score = 40;
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.busy = true; const m = k % 3; if (lose) { if (m === 0) land(40, -124); else if (m === 1) land(-40, -124); else land(0, -320); } else if (m === 0 && S.p[0].score <= 100) { S.p[0].score = 40; land(0, -166); } else if (m === 0) land(0, -103); else if (m === 1) land(0, -130); else land(40, -124); }
        const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } }, [lose, k++]);
      if (s !== 'play') break; await p.waitForTimeout(80); }
    for (let i = 0; i < 80 && !(await p.evaluate(() => !!document.querySelector('#rbApp.rb-resmode.s4rs #rbRGo')).catch(() => false)); i++) await p.waitForTimeout(250);
    await p.waitForTimeout(1500);
    return p.evaluate(() => { const app = document.querySelector('#rbApp.rb-resmode'), sc = app && app.querySelector('.rb-scr'); if (!sc) return null; const W = innerWidth;
      const shown = e => !!(e && e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden');
      const rows = [...sc.querySelectorAll('.s4rs-r')].map(r => ({ w: r.classList.contains('w'), arrow: !!r.querySelector('.s4rs-mk i'), n: +r.querySelector('.s4rs-n').textContent, cell: getComputedStyle(r.querySelector('.s4rs-n')).backgroundColor }));
      const wide = [...sc.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1) && !e.closest('.rbw-hero'); }).map(e => e.className || e.tagName).slice(0, 4);
      const go = sc.querySelector('#rbRGo'), gr = go.getBoundingClientRect();
      return { s4rs: app.classList.contains('s4rs'), hd: shown(app.querySelector('.rb-hd')), tabs: shown(app.querySelector('.rb-tabs')), res: sc.querySelector('.rbw-res').textContent, rows, legs: [S.p[0].legs, S.p[1].legs], won: S.won,
        tiles: sc.querySelectorAll('.rbw-t').length, none: sc.querySelectorAll('.rbw-t.s4rs-none').length, cells: sc.querySelectorAll('.rbw-rw > div').length, pts: !!sc.querySelector('.s4rs-pts'), unl: !!sc.querySelector('.s4rs-unl.s4rs-has .s4rs-ic img'),
        goTxt: go.textContent, goSmall: (go.querySelector('small') || {}).textContent || '', goIn: gr.bottom <= innerHeight + 1 && gr.top >= 0, rowHidden: !shown(sc.querySelector('.rbw-row')) , wide }; }); };
  const cont = p => p.evaluate(() => { const g = document.getElementById('rbRGo'); g.click(); }).then(() => p.waitForTimeout(1500)).then(() => p.evaluate(() => ({ res: !!document.querySelector('#rbApp.rb-resmode'), on: document.body.classList.contains('s4rs-on') })));

  { const { p, ctx } = await page(390, '?s4=1&s4cer=0'); const r = out.W = await play(p, false);
    if (!r) fail.push('W: no result screen'); else {
      if (!r.s4rs) fail.push('W: not reshaped'); if (r.hd || r.tabs) fail.push('W: hub bar or tabs showing'); if (r.res !== 'WON') fail.push('W: hero says ' + r.res);
      if (r.rows.length !== 2 || !r.rows[0].w || !r.rows[0].arrow || r.rows[1].w || r.rows[1].arrow) fail.push('W: legs rows ' + JSON.stringify(r.rows));
      if (r.rows.length === 2 && (r.rows[0].n !== r.legs[0] || r.rows[1].n !== r.legs[1])) fail.push('W: legs numbers ' + JSON.stringify([r.rows, r.legs]));
      if (r.rows[0] && r.rows[0].cell !== 'rgb(242, 242, 242)') fail.push('W: winner cell not white ' + r.rows[0].cell);
      if (r.tiles !== 3 || r.cells !== 2) fail.push(`W: ${r.tiles} stat cells, ${r.cells} reward cells`); if (!r.unl) fail.push('W: unlock card has no render');
      if (!/^Continue/i.test(r.goTxt) || !/next/i.test(r.goSmall)) fail.push('W: button ' + JSON.stringify([r.goTxt, r.goSmall])); if (!r.goIn) fail.push('W: CONTINUE off screen');
      if (!r.rowHidden) fail.push('W: round row still showing'); if (r.wide.length) fail.push('W: wider than the screen ' + r.wide.join(','));
      const c = out.Wc = await cont(p); if (c.res || c.on) fail.push('W: CONTINUE did not close the result ' + JSON.stringify(c)); }
    if (p._pe.length) fail.push('W: page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page(360, '?s4=1&s4cer=0'); const r = out.L = await play(p, true);
    if (!r) fail.push('L: no result screen'); else {
      if (r.res !== 'LOST') fail.push('L: hero says ' + r.res); if (r.rows.length !== 2 || r.rows[0].w || !r.rows[1].w) fail.push('L: legs rows ' + JSON.stringify(r.rows));
      if (!r.pts || r.cells !== 3) fail.push('L: no Circuit points cell'); if (!/Event over/.test(r.goSmall)) fail.push('L: button line ' + r.goSmall);
      if (r.none < 1) fail.push('L: no NONE cell for the missing checkout'); if (r.wide.length) fail.push('L: wider than the screen ' + r.wide.join(',')); if (!r.goIn) fail.push('L: CONTINUE off screen'); }
    if (p._pe.length) fail.push('L: page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page(390, '?s4=0'); out.O = await p.evaluate(() => ({ api: !!window.TOPS_S4SET2, bug: !!document.querySelector('.s4rs-bug') })); if (out.O.api || out.O.bug) fail.push('O: set 2 is on with ?s4=0'); await ctx.close(); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-set2'); })();
