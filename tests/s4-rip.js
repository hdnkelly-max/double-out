// S4 pack rip (Experience, tc/s4rip.js, ?s4=1). usage: node tests/s4-rip.js [dir]   (~40 s)
//  A. Card picks arrive sealed: the TOPS pack with the count, the game's cards hidden behind it.  B. A tap rips it: gone within ~1.2 s, the
//  cards dealt and visible.  C. The game's own pick still works after (a tap picks a card).  D. Open later while sealed closes the screen.
//  E. Reduced motion: no pack.  F. ?s4=0: off.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.(mp3|ogg|m4a)$/.test(u) ? 'audio/mpeg' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, rm) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TC_API && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.tcIntro = Date.now(); $('login').hidden = true; document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); });
    return { ctx, p }; };
  const pack = p => p.evaluate(() => { TC_API.award('s4rip:' + Date.now(), 'tier', 'Test pick'); TC_API.award('s4rip2:' + Date.now(), 'tier', 'Test pick 2'); TC_API.openPack(TC_API.openPicks(), null); });
  const st = p => p.evaluate(() => { const o = document.querySelector('.tcpk'), r = document.querySelector('.s4rip'); return { ov: !!o, seal: !!r, wait: !!o && o.classList.contains('s4rip-wait'), ct: r ? r.querySelector('.ct').textContent : null,
    rowVis: !!o && getComputedStyle(o.querySelector('.tcpk__row')).visibility, cards: o ? [...o.querySelectorAll('.tcpk__row .tc')].filter(c => !c.classList.contains('is-dealing')).length : 0 }; });
  { const { ctx, p } = await open('1');
    await pack(p); await p.waitForSelector('.tcpk', { timeout: 8000 }); await p.waitForTimeout(400); let s = out.A = await st(p);
    if (!s.seal || !s.wait || s.rowVis !== 'hidden' || !(+s.ct >= 2)) fail.push('A sealed pack with the count, cards hidden ' + JSON.stringify(s));
    await p.click('.s4rip'); await p.waitForTimeout(1300); s = out.B = await st(p);
    if (s.seal || s.wait || s.rowVis !== 'visible' || s.cards !== 3) fail.push('B ripped: pack gone, three cards dealt ' + JSON.stringify(s));
    await p.click('.tcpk__row .tc'); await p.waitForTimeout(500); out.C = await p.evaluate(() => !!document.querySelector('.tcpk__row .tc.is-hero')); if (!out.C) fail.push('C the game\'s own pick after the rip');
    await p.evaluate(() => { const o = document.querySelector('.tcpk'); if (o) o.remove(); }); await p.waitForTimeout(300);
    await pack(p); await p.waitForSelector('.s4rip', { timeout: 8000 }); await p.click('.tcpk__later'); await p.waitForTimeout(600); out.D = await st(p);
    if (out.D.ov || out.D.seal) fail.push('D Open later while sealed closes it ' + JSON.stringify(out.D));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await open('1', true); await pack(p); await p.waitForSelector('.tcpk', { timeout: 8000 }); await p.waitForTimeout(400); out.E = await st(p);
    if (out.E.seal || out.E.wait) fail.push('E reduced motion: no pack ' + JSON.stringify(out.E)); await ctx.close(); }
  { const { ctx, p } = await open('0'); if (await p.evaluate(() => !!window.TOPS_S4RIP)) fail.push('F ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-rip FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out)); process.exit(1); }
  console.log('s4-rip PASS ' + JSON.stringify(out));
})();
