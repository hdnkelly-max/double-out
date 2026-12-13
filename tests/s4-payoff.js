// S4 payoff (backlog 12 the 180 celebration, backlog 13 the winning double; tc/s4payoff.js). node tests/s4-payoff.js [dir]   (SHOTS=prefix for pngs)
//  390x844, a real career match, default flags (no ?payoff= param = ON), fired through the game's own visit hook achVisit, plus one real winning dart through land():
//  - your 180: the tail (ribbon with the caller's line) lives 2.2 to 2.7 s on the animation clock and is gone by ~4 s of wall time; it takes no taps, sits under the header
//    and clear of the HR chip and the camera frame; a rival's 180 gets none; an achievement that unlocks with it waits until it has gone, then shows
//  - your winning double: the 3D view punches (#scene.py-punch, then gone), a DOUBLE n stamp for ~1.25 s (THE MATCH on a match win); a 100+ out already has s4max's moment, so it gets the punch and no second banner
//  - REAL FLOW (land() from a live leg): the leg is counted before achVisit runs, so a first-leg out in a best of 3 is NOT a match win; the leg ends no more than 1 s after the winning dart
//  - ?payoff=0: nothing is installed and nothing draws; no page errors
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [];
  const boot = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SH ? 2 : 1 }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} navigator.vibrate = x => true; });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden Kelly'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 500; persist(); $('login').hidden = true;
      try { TOPS_TOWNVIEW.close('t'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
      const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p.length >= 2, null, { timeout: 60000 }); await p.waitForTimeout(3500);
    await p.evaluate(() => { const i = document.getElementById('s4Intro'); if (i) i.remove(); document.body.classList.remove('s4in'); document.querySelectorAll('.ach-pop,.achpop').forEach(e => e.remove()); }); await p.waitForTimeout(600);
    return { ctx, p }; };
  const R = `const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
    const hrEl = () => [...document.querySelectorAll('body *')].find(e => /^\\s*HR\\s*\\d/.test(e.textContent || '') && e.getBoundingClientRect().width > 60 && e.getBoundingClientRect().width < 260 && e.getBoundingClientRect().top > 100);`;
  const hit = (a, b) => a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const clean = p => p.evaluate(async () => { window.__s4maxHold = 0; window.__pyHold = 0; document.querySelectorAll('.s4max,.s4py,.ach-t,#coCard').forEach(e => e.remove()); document.body.classList.remove('s4maxon', 's4sup'); await new Promise(r => setTimeout(r, 700)); });
  { const { ctx, p } = await boot('?s3=1&s4=1&rebrand=1&homenew=1&cz2=1'); const out = {};
    out.on = await p.evaluate(() => ({ on: !!(window.TOPS_PAYOFF && TOPS_PAYOFF.on), tail: window.TOPS_PAYOFF && TOPS_PAYOFF.TAIL }));
    if (!out.on.on) fail.push('default (no ?payoff=) is not ON ' + JSON.stringify(out.on));
    // ---- 180 (yours)
    await p.evaluate(`window.__t180 = performance.now(); document.querySelectorAll('.ach-t').forEach(e => e.remove()); try { save.ach = {}; } catch (e) {} S.cur = 0; achVisit(0, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 0); try { achUnlock('bouncefin'); } catch (e) {} 0`);
    out.m180 = await p.evaluate(`(() => { ${R} const d = document.querySelector('.s4py.py-180'); if (!d) return null; const an = d.getAnimations({ subtree: true }); const ends = an.map(a => a.effect.getComputedTiming().endTime);
      const rib = d.querySelector('.py-rib'); const hr = hrEl(); const mxTop = (window.TOPS_S4MAX && TOPS_S4MAX.geo) ? TOPS_S4MAX.geo().top : 48;
      return { txt: rib && rib.textContent, maxEnd: Math.max(...ends), n: an.length, ptr: getComputedStyle(d).pointerEvents, rib: R(rib), hr: R(hr), pad: R(document.getElementById('pullPad')), top: mxTop, toastNow: document.querySelectorAll('.ach-t').length }; })()`);
    if (!out.m180) fail.push('your 180 drew no tail');
    else { if (!/ONE HUNDRED AND EIGHTY/.test(out.m180.txt || '')) fail.push('180 tail text ' + out.m180.txt); if (out.m180.maxEnd < 2200 || out.m180.maxEnd > 2700) fail.push('180 tail is ' + Math.round(out.m180.maxEnd) + ' ms on the animation clock (want 2.2 to 2.7 s)');
      if (out.m180.ptr !== 'none') fail.push('180 tail takes taps: ' + out.m180.ptr); if (out.m180.rib && out.m180.rib[1] < out.m180.top) fail.push('180 ribbon sits over the header ' + JSON.stringify([out.m180.rib, out.m180.top]));
      if (hit(out.m180.rib, out.m180.hr)) fail.push('180 ribbon overlaps the HR chip'); if (hit(out.m180.rib, out.m180.pad)) fail.push('180 ribbon overlaps the camera frame');
      if (out.m180.toastNow) fail.push('an achievement toast drew while the 180 tail was up'); }
    if (SH) { await p.evaluate(() => { window.__pyHold = 1; window.__s4maxHold = 1; document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 1300; } catch (e) {} }); }); await p.waitForTimeout(200); await p.screenshot({ path: SH + '_180.png' }); await p.evaluate(() => { window.__pyHold = 0; window.__s4maxHold = 0; document.getAnimations().forEach(a => { try { a.play(); } catch (e) {} }); }); }
    out.gone180 = await p.evaluate(`new Promise(res => { const t0 = window.__t180; const iv = setInterval(() => { if (!document.querySelector('.s4py')) { clearInterval(iv); res(Math.round(performance.now() - t0)); } else if (performance.now() - t0 > 7000) { clearInterval(iv); res(-1); } }, 50); })`);
    if (out.gone180 < 2300 || out.gone180 > 4500) fail.push('180 tail removed after ' + out.gone180 + ' ms (want 2.3 to 4.5 s wall)');
    out.toast = await p.evaluate(`new Promise(res => { const t0 = performance.now(); const iv = setInterval(() => { if (document.querySelector('.ach-t')) { clearInterval(iv); res({ at: Math.round(performance.now() - t0), py: !!document.querySelector('.s4py') }); } else if (performance.now() - t0 > 9000) { clearInterval(iv); res(null); } }, 50); })`);
    if (!out.toast) fail.push('the achievement held behind the 180 never showed'); else if (out.toast.py) fail.push('the held achievement showed while the tail was still up');
    await clean(p);
    // ---- a rival's 180: nothing
    out.rival = await p.evaluate(`(() => { const o = S.p[1].ai; S.p[1].ai = true; achVisit(1, { tot: 180, bust: false, labels: ['T20', 'T20', 'T20'] }, 0); S.p[1].ai = o; return !!document.querySelector('.s4py'); })()`);
    if (out.rival) fail.push("a rival's 180 drew your tail"); await clean(p);
    // ---- winning double (not match, under 100)
    out.w40 = await p.evaluate(`(async () => { ${R} S.p[0].legs = 1; S.bestOf = 5; const sc = document.getElementById('scene'); achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40);
      const d = document.querySelector('.s4py.py-win'); const o = { punch: !!sc && sc.classList.contains('py-punch'), txt: d && (d.querySelector('.py-dbl') || {}).textContent, ptr: d && getComputedStyle(d).pointerEvents, box: R(d && d.querySelector('.py-dbl')), hr: R(hrEl()), pad: R(document.getElementById('pullPad')), ends: d ? Math.max(...d.getAnimations({ subtree: true }).map(a => a.effect.getComputedTiming().endTime)) : 0 };
      await new Promise(r => setTimeout(r, 420)); o.punchGone = !sc.classList.contains('py-punch'); return o; })()`);
    if (!out.w40.punch || !out.w40.punchGone) fail.push('winning double: pane punch ' + JSON.stringify([out.w40.punch, out.w40.punchGone])); if (!/GAME SHOT\s*DOUBLE 20/.test(out.w40.txt || '')) fail.push('winning double stamp text ' + out.w40.txt);
    if (out.w40.ends < 1000 || out.w40.ends > 1500) fail.push('stamp length ' + Math.round(out.w40.ends)); if (out.w40.ptr !== 'none') fail.push('stamp takes taps'); if (hit(out.w40.box, out.w40.hr) || hit(out.w40.box, out.w40.pad)) fail.push('stamp overlaps the HR chip or the camera frame');
    if (SH) { await p.evaluate(() => { window.__pyHold = 1; document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 500; } catch (e) {} }); }); await p.waitForTimeout(200); await p.screenshot({ path: SH + '_out.png' }); await p.evaluate(() => { window.__pyHold = 0; document.getAnimations().forEach(a => { try { a.play(); } catch (e) {} }); }); }
    await clean(p);
    // ---- 100+ out: s4max's moment, plus the punch only
    out.w121 = await p.evaluate(`(() => { S.p[0].legs = 1; S.bestOf = 5; const sc = document.getElementById('scene'); achVisit(0, { tot: 121, bust: false, won: true, labels: ['T20', 'T11', 'D14'] }, 121); return { co: !!document.querySelector('.s4max.s4co'), stamp: !!document.querySelector('.py-dbl'), punch: sc.classList.contains('py-punch') }; })()`);
    if (!out.w121.co) fail.push('100+ out (leg 2 of a best of 5): no s4max checkout moment'); if (out.w121.stamp) fail.push('100+ out got a second banner'); if (!out.w121.punch) fail.push('100+ out got no punch'); await clean(p);
    // ---- match win
    out.wm = await p.evaluate(`(() => { S.p[0].legs = 3; S.bestOf = 5; achVisit(0, { tot: 32, bust: false, won: true, labels: ['D16'] }, 32); const d = document.querySelector('.py-dbl'); return d && d.textContent; })()`);
    if (!/THE MATCH\s*DOUBLE 16/.test(out.wm || '')) fail.push('match win stamp ' + out.wm); await clean(p);
    // ---- REAL FLOW: a live leg, the winning dart through land()
    { const t0 = Date.now(); for (;;) { const st = await p.evaluate(() => { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'bull'; } return (S.cur === 0 && !S.busy && S.dart === 1 && !S.pulling && !S.done) ? 'ready' : 'wait'; }); if (st === 'ready') break; if (Date.now() - t0 > 150000) { fail.push('real flow: the match never reached your turn'); break; } await p.waitForTimeout(200); } }
    await p.waitForTimeout(1200);
    out.real = await p.evaluate(`new Promise(res => { const o = { legsBefore: S.p[0].legs, bo: S.bestOf }; const e0 = endLeg; let tEnd = 0; endLeg = function () { tEnd = performance.now(); return e0.apply(this, arguments); };
      S.p[0].legs = 0; S.p[1].legs = 0; S.bestOf = 3; o.legsBefore = 0; o.bo = 3; S.boNext = false; S.p[0].score = 40; S.visitStart = 40; S.visit = []; S.busy = true; const t0 = performance.now(); land(0, -166);
      o.legsAfter = S.p[0].legs; o.stamp = (document.querySelector('.py-dbl') || {}).textContent || null; o.punch = document.getElementById('scene').classList.contains('py-punch');
      const iv = setInterval(() => { if (tEnd || performance.now() - t0 > 6000) { clearInterval(iv); o.endAt = tEnd ? Math.round(tEnd - t0) : -1; endLeg = e0; setTimeout(() => { o.left = !!document.querySelector('.s4py'); res(o); }, 600); } }, 10); })`);
    if (out.real.legsAfter !== out.real.legsBefore + 1) fail.push('real flow: the winning dart did not win the leg ' + JSON.stringify(out.real));
    else { if (!/GAME SHOT\s*DOUBLE 20/.test(out.real.stamp || '')) fail.push('real flow: stamp ' + out.real.stamp + ' (a first-leg out in a best of ' + out.real.bo + ' is not the match)'); if (!out.real.punch) fail.push('real flow: no punch');
      if (out.real.endAt < 0 || out.real.endAt > 1100) fail.push('real flow: the leg ended ' + out.real.endAt + ' ms after the winning dart (want at most about 1000)'); if (out.real.left) fail.push('real flow: payoff layer still up after the leg ended'); }
    await p.waitForTimeout(500);
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2)); console.log(JSON.stringify(out)); await ctx.close(); }
  // ---- kill switch
  { const { ctx, p } = await boot('?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&payoff=0'); const off = await p.evaluate(`(async () => { const sc = document.getElementById('scene'); S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20', 'T20', 'T20'] }, 0); S.p[0].legs = 0; achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40);
      await new Promise(r => setTimeout(r, 400)); return { on: window.TOPS_PAYOFF && TOPS_PAYOFF.on, el: !!document.querySelector('.s4py'), punch: sc.classList.contains('py-punch'), max: !!document.querySelector('.s4max') }; })()`);
    if (off.on || off.el || off.punch) fail.push('?payoff=0: still drew ' + JSON.stringify(off)); if (!off.max) fail.push('?payoff=0 broke the existing s4max moment'); if (p._pe.length) fail.push('page errors (payoff=0) ' + p._pe.slice(0, 2)); console.log(JSON.stringify(off)); await ctx.close(); }
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-payoff (180 tail 2.2 to 2.7 s with the caller line, no taps, clear of the HR chip and camera frame, toasts wait; winning double punch + DOUBLE n stamp, 100+ out punch only, match win; real flow: leg ends within 1 s; ?payoff=0 draws nothing)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
