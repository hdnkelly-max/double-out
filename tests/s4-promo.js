// S4 promotion polish (Experience, tc/s4promo.js, ?s4=1). usage: node tests/s4-promo.js [dir]   (~40 s)
//  A. Promoted Pub -> Club: held back, then the PROMOTED bar, the rungs light up, the slam with the crest (LEVEL 2), confetti, the grant
//  counts up; the game's own button still closes it.  B. A tap skips to the end.  C. ?s4=0: off.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (W, H, qs = '?s3=1&s4=1') => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200); return { ctx, p }; };
  const career = (p, o = {}) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); c.bank = o.bank; if (o.level != null) { const k = c.circuit; c.tier = o.level; k.level = o.level; k.week = o.week || 1; k.grants = { [o.level]: 1 }; k.bank = o.bank; k.card = false; } persist(); $('login').hidden = true; showHub('play'); }, o)
    .then(() => p.waitForTimeout(1600)).then(() => p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Sheet').forEach(e => e.remove()); }));
  const promo = async (p, lvl, from) => { await career(p, { bank: 60, level: lvl, week: 3 }); await p.evaluate(([lvl, from]) => { const c = career().circuit; localStorage.setItem('tops_s3_seen', JSON.stringify({ h: (c.history || []).length, lv: from, r: -1, id: '', g: 0 })); TOPS_RB.open('circuit'); }, [lvl, from]); };
  const st = p => p.evaluate(() => { const d = document.getElementById('s3Sheet'); if (!d) return null; return { pm: d.classList.contains('s4pm'), slam: d.classList.contains('s4pm-slam'), end: d.classList.contains('s4pm-end'), crest: (d.querySelector('.s4pm-crest b') || {}).textContent || null,
    off: d.querySelectorAll('.lad .s4pm-off').length, h1: d.querySelector('h1') ? +getComputedStyle(d.querySelector('h1')).opacity : null, grant: (d.querySelector('.cells .gold b') || {}).textContent || '', cf: !!d.querySelector('.s4pm-cf') }; });
  { const { p, ctx } = await open(390, 844);
    // A: promoted Pub -> Club: the bar, rungs dark then lit, the slam with the crest, the grant counted up, the game's button still closes it
    await promo(p, 1, 0); await p.waitForSelector('#s3Sheet.s5promo', { timeout: 8000 }); await p.waitForTimeout(150); let s = out.A0 = await st(p);
    if (!s || !s.pm || s.slam || s.h1 > .05) fail.push('A0 held back before the slam ' + JSON.stringify(s));
    await p.waitForTimeout(1300); s = out.A1 = await st(p); if (!s.slam || s.crest !== '2' || s.off || !s.cf) fail.push('A1 the slam: crest LEVEL 2, ladder lit, confetti ' + JSON.stringify(s));
    await p.waitForTimeout(1500); s = out.A2 = await st(p); if (!s.end || !/^\+\$[\d,]+$/.test(s.grant) || /^\+\$0$/.test(s.grant)) fail.push('A2 the end, the grant counted up ' + JSON.stringify(s));
    await p.evaluate(() => document.getElementById('s3Ok').click()); await p.waitForTimeout(500); if (await p.evaluate(() => !!document.getElementById('s3Sheet'))) fail.push('A the game\'s See what\'s on closes it');
    // B: a tap skips to the end
    await promo(p, 2, 1); await p.waitForSelector('#s3Sheet.s5promo', { timeout: 8000 }); await p.waitForTimeout(200); await p.mouse.click(200, 300); await p.waitForTimeout(100); s = out.B = await st(p);
    if (!s.end || s.off || s.h1 < .9) fail.push('B a tap shows the end ' + JSON.stringify(s));
    await p.evaluate(() => document.getElementById('s3Ok').click()); await p.waitForTimeout(400);
    if (p._pe && p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await open(390, 844, '?s3=1&s4=0'); if (await p.evaluate(() => !!window.TOPS_S4PROMO)) fail.push('C ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-promo FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out)); process.exit(1); }
  console.log('s4-promo PASS ' + JSON.stringify(out));
})();
