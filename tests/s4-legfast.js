// S4 leg-end to next-leg-ready (Experience, launch fix). usage: TAPAT=<ms after the leg card shows> node tests/s4-legfast.js <dir> '<query>'
//  prints the event times; with ?s4=1 the leg card takes a tap at once and carries on by itself within ~1.5 s (S3 baseline: taps ignored for 700 ms, then up to 6 s).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2], flag = process.argv[3] || 's4=1';
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.png$/.test(u) ? 'image/png' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { window.TOPS_S4INTRO_OFF = 1; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  await p.goto(base + '?' + flag, { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(800);
  const started = await p.evaluate(() => { try { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); c.bank = 500; save.look = save.look || {}; save.look.cel = {}; persist(); $('login').hidden = true;
    if (window.TOPS_S3 && TOPS_S3.view && TOPS_S3.book) { try { TOPS_TOWNVIEW.close('t'); } catch (e) {} const k = c.circuit; k.level = 0; c.tier = 0; k.week = 3; const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); return 's3'; }
    return 'none'; } catch (e) { return 'err ' + e.message; } });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('lk-match'), null, { timeout: 120000 }); await p.waitForTimeout(1500);
  // instrument
  await p.evaluate(() => { window.__t = []; const T = (n) => __t.push([n, Math.round(performance.now())]);
    const _st = startTurn; startTurn = function () { T('startTurn cur=' + S.cur + ' legs=' + S.p.map(x => x.legs)); return _st.apply(this, arguments); };
    const _el = endLeg; endLeg = function () { T('endLeg'); return _el.apply(this, arguments); };
    new MutationObserver(() => { const i = document.getElementById('intro'); T('intro ' + (i.classList.contains('show') ? 'SHOW' : 'hide')); }).observe(document.getElementById('intro'), { attributes: true, attributeFilter: ['class'] });
    new MutationObserver((ms) => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.id) T('+#' + n.id); })); }).observe(document.body, { childList: true });
    const ov = () => [...document.querySelectorAll('body > *')].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.id && r.width > 200 && r.height > 200 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && /^(s4|bs|tc|ach|toast|intro|result|cut)/i.test(e.id); }).map(e => e.id); window.__ov = ov; });
  // win a leg: you're on a double, force D1 (score 2)
  const res = [];
  for (let leg = 1; leg <= 3; leg++) {
    await p.waitForFunction(() => S && !S.busy && S.cur === 0 && S.dart === 1 || (S && S.cur === 0 && !S.busy), null, { timeout: 60000 }).catch(() => {});
    const r = await p.evaluate(() => { window.__t.length = 0; S.p[0].score = 2; S.p[0].opened = true; S.dart = 1; S.visit = []; S.visitStart = 2; S.busy = true; const _sa = scoreAt; scoreAt = () => ({ v: 2, m: 2, n: 1, label: 'D1', dbl: true }); const t0 = performance.now(); window.__t0 = t0; land(0, 0, false); scoreAt = _sa; return t0; });
    await p.waitForFunction(() => document.getElementById('intro').classList.contains('show') && document.getElementById('intro').classList.contains('leg'), null, { timeout: 20000, polling: 30 }).catch(() => {});
    await p.waitForTimeout(+process.env.TAPAT || 1200);
    await p.evaluate(() => { window.__tap = Math.round(performance.now()); window.__t.push(['TAP', window.__tap]); document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
    await p.waitForFunction(() => window.__t.some(x => x[0].startsWith('startTurn')), null, { timeout: 15000, polling: 20 }).catch(() => {});
    await p.waitForTimeout(1500);
    const t = true;
    const log = await p.evaluate(() => ({ t0: window.__t0, ev: window.__t.map(x => [x[0], x[1] - Math.round(window.__t0)]), ov: window.__ov(), busy: S.busy, cur: S.cur, legs: S.p.map(x => x.legs) }));
    res.push({ leg, ok: t, ...log });
    // if the intro card still shows tap it
    await p.evaluate(() => { const i = document.getElementById('intro'); if (i.classList.contains('show')) document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await p.waitForTimeout(1500);
  }
  console.log(flag, started, JSON.stringify(res, null, 0)); if (pe.length) console.log('PAGEERR', pe.slice(0, 3));
  await b.close(); srv.close();
})();
