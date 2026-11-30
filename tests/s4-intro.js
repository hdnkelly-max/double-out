// S4 match intro + walk-on fixes (Experience, tc/s4intro.js + tc/core.js walk-on, ?s4=1). usage: node tests/s4-intro.js [dir]   (~2-3 min)
//  A. Pub (no walk-on): the card comes up once the loading card has gone, with the event, both names, the format and 'Tap to start';
//     the old #intro card is hidden; it holds with no tap (no auto-close at 3 s, still up at 6 s) and no dart is thrown meanwhile; a tap in
//     the first 1.2 s is swallowed (no close, no dart); a tap after closes it and doesn't become a throw.
//  B. Regional Opens with the walk-on: the card is never on screen while the 3D walk-out or the TV walk-on panel is, and comes up after.
//     The walk-out banner names the player as the match does, never 'YOU', even with no profile name (save.name empty).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async () => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3 && window.TOPS_S4INTRO, null, { timeout: 240000 }); await p.waitForTimeout(600); return { ctx, p }; };
  const start = (p, LV, noName) => p.evaluate(([LV, noName]) => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now();
    const c = career(), k = c.circuit; k.level = LV; c.tier = LV; k.week = 10; c.bank = 50000; k.grants = { [LV]: 1 }; save.walkon = 'venue'; persist(); $('login').hidden = true;
    try { TOPS_TOWNVIEW.close('t'); } catch (e) {} try { delete TC_API.st().welPend } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
    try { sessionStorage.removeItem('tcWalkSeen'); } catch (e) {}
    const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist();
    // a player whose profile name is empty: the match still knows them by name
    if (noName) { const _bm = beginMatch; beginMatch = function (o) { save.name = ''; const r = _bm.apply(this, arguments); beginMatch = _bm; return r; }; }
    new MutationObserver((m, ob) => { if (document.getElementById('s4Intro')) { ob.disconnect(); window.__early = performance.now(); window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } }).observe(document.body, { childList: true });
    window.__w = []; const iv = setInterval(() => { const ci = document.querySelector('#s4Intro.on'); const walk = document.body.classList.contains('tc-walking') || !!document.querySelector('#s4Ent.on:not(.s4-out)'); const ban = document.querySelector('#tcWalk .tc-wk-ban b');
      __w.push({ t: Math.round(performance.now()), ci: !!ci, walk, ban: ban ? ban.textContent : null, darts: S && S.log ? S.log.length : 0 }); if (__w.length > 2000) clearInterval(iv); }, 100);
    TOPS_S3._playNow(); }, [LV, !!noName]);
  const st = p => p.evaluate(() => ({ on: !!document.querySelector('#s4Intro.on'), txt: (document.querySelector('#s4Intro') || {}).innerText || '', old: (() => { const e = document.getElementById('intro'); return e ? getComputedStyle(e).display : 'none'; })(), darts: S && S.log ? S.log.length : -1, p0: S && S.p && S.p[0] && (S.p[0].disp || S.p[0].name) }));
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(150); } return false; };

  // A
  { const { ctx, p } = await open(); await start(p, 0);
    if (!await until(p, () => !!document.querySelector('#s4Intro.on'), 60000)) fail.push('A the intro never came up');
    let s = out.A0 = await st(p);
    if (!/TAP TO START/i.test(s.txt) || !/FIRST TO/i.test(s.txt) || !/V/.test(s.txt)) fail.push('A card content ' + JSON.stringify(s.txt));
    if (s.old !== 'none') fail.push('A the old #intro card should be hidden, display=' + s.old);
    await p.waitForTimeout(400); s = await st(p); if (!s.on || !(await p.evaluate(() => !!window.__early))) fail.push('A a tap in the first 1.2 s must not close it');
    await p.evaluate(() => { window.__t6 = performance.now(); }); await p.waitForTimeout(6000); s = out.A6 = await st(p);
    if (!s.on) fail.push('A it should hold until a tap (gone before 6 s) ' + JSON.stringify(await p.evaluate(() => { try { const e = TOPS_LOG.events; return (typeof e === 'function' ? e() : e).filter(x => /s4_intro/.test(x.k)).map(x => x.k + ' ' + JSON.stringify(x.d)); } catch (x) { return String(x); } }))); if (s.darts !== 0) fail.push('A a dart was thrown under the card: ' + s.darts);
    await p.mouse.click(195, 700); await p.waitForTimeout(700); s = out.A1 = await st(p);
    if (s.on || await p.evaluate(() => !!document.getElementById('s4Intro'))) fail.push('A a tap after 1.2 s should close it');
    if (s.darts !== 0) fail.push('A the closing tap became a throw');
    if (p._pe.length) fail.push('A page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // B
  if (process.env.ONLY !== 'A') { const { ctx, p } = await open(); await start(p, 2, true);
    const up = await until(p, () => !!document.querySelector('#s4Intro.on'), 90000); const w = await p.evaluate(() => __w);
    const both = w.filter(x => x.ci && x.walk), ban = (w.find(x => x.ban) || {}).ban, s = await st(p); out.B = { up, both: both.length, ban, p0: s.p0, walkSeen: w.some(x => x.walk) };
    if (!up) fail.push('B the intro never came up after the walk-on');
    if (!out.B.walkSeen) fail.push('B no walk-on ran (the test needs one)');
    if (both.length) fail.push('B the intro and the walk-on were on screen together ' + both.length + ' times');
    if (ban != null && (/^you$/i.test(ban) || (s.p0 && ban !== s.p0))) fail.push('B the walk-out banner should name the player as the match does ' + JSON.stringify(out.B));
    if (p._pe.length) fail.push('B page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('s4-intro FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1500)); process.exit(1); }
  console.log('s4-intro PASS ' + JSON.stringify(out.B));
})();
