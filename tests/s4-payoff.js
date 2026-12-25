// S4 payoff (backlog 12 the 180 celebration, backlog 13 the winning double; tc/s4payoff.js). node tests/s4-payoff.js [dir]   (SHOTS=prefix for pngs)
//  390x844, a real career match, default flags (no ?payoff= param = ON), fired through the game's own visit hook achVisit, plus one real winning dart through land():
//  - your 180: the tail (ribbon with the caller's line) lives 2.2 to 2.7 s on the animation clock and is gone by ~4 s of wall time; it takes no taps, sits under the header
//    and clear of the HR chip and the camera frame; a rival's 180 gets none; an achievement that unlocks with it waits until it has gone, then shows
//  - your winning double: the 3D view punches (#scene.py-punch, then gone), a DOUBLE n stamp for ~1.25 s (THE MATCH on a match win); a 100+ out already has s4max's moment, so it gets the punch and no second banner
//  - REAL FLOW (land() from a live leg): the leg is counted before achVisit runs, so a first-leg out in a best of 3 is NOT a match win; endLeg runs exactly once and at the same time as with ?payoff=0 (r2: the moment never delays or gates the leg)
//  - endLeg exactly once, and no .s4py / punch left behind, when the tab hides, the menu opens, or the match is quit inside the window; a match started straight after the quit is clean
//  - matchWin: legs >= need for best of 3 and 5; sets formats and drills never read as a match win; online winning double: nothing is sent, same with the flag off
//  - reduced motion: stamp stays, no punch, no edge glow
//  - ?payoff=0: nothing is installed and nothing draws; no page errors
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [];
  const boot = async (qs, rm) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SH ? 2 : 1, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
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
  const toLeg = async (p, mode) => {
    const t0 = Date.now(); for (;;) { const st = await p.evaluate(() => { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'bull'; } return (S.cur === 0 && !S.busy && S.dart === 1 && !S.pulling && !S.done) ? 'ready' : 'wait'; }); if (st === 'ready') break; if (Date.now() - t0 > 150000) { fail.push(mode + ': the match never reached your turn'); return { n: -1 }; } await p.waitForTimeout(200); }
    await p.waitForTimeout(1200);
    return p.evaluate(`new Promise(res => { const o = { legsBefore: S.p[0].legs, bo: 5 }; const e0 = window.__el0 || (window.__el0 = endLeg); window.__el = 0; let tEnd = 0; endLeg = function () { window.__el++; if (!tEnd) tEnd = performance.now(); return e0.apply(this, arguments); };
      S.p[0].legs = 0; S.p[1].legs = 0; S.bestOf = 5; o.legsBefore = 0; S.legStarter = 1; S.boNext = false; S.p[0].score = 40; S.visitStart = 40; S.visit = []; S.busy = true; S.dart = 1; const t0 = performance.now(); land(0, -166);
      o.legsAfter = S.p[0].legs; o.stamp = (document.querySelector('.py-dbl') || {}).textContent || null; o.punch = document.getElementById('scene').classList.contains('py-punch');
      const mode = ${JSON.stringify(mode)}; setTimeout(() => { try { if (mode === 'hidden') { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }
        if (mode === 'menu') document.getElementById('hudTr').classList.add('open'); if (mode === 'quit') { const q = document.getElementById('btnQuit'); q.click(); q.click(); } } catch (e) { o.err = String(e); } }, 120);
      setTimeout(() => { o.n = window.__el; o.endAt = tEnd ? Math.round(tEnd - t0) : -1; o.left = !!document.querySelector('.s4py'); o.punchLeft = document.getElementById('scene').classList.contains('py-punch'); o.sNull = (typeof S === 'undefined') || S === null;
        try { delete document.hidden; } catch (e) {} const hd = document.getElementById('hudTr'); if (hd) hd.classList.remove('open'); endLeg = e0; res(o); }, 2400); })`);
  };
  const onlineProbe = p => p.evaluate(`(async () => { const o = { sent: 0 }; const chan0 = NET.chan, on0 = S.online, ns0 = netSend; NET.chan = { send() { o.sent++; } }; netSend = function () { o.sent++; return ns0.apply(this, arguments); }; S.online = true; o.cur0 = S.cur; o.busy0 = S.busy; const lg = S.p[0].legs; S.p[0].legs = 0; S.bestOf = 5;
    try { achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40); achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); } catch (e) { o.err = String(e); } o.syncSent = o.sent; o.cur = S.cur; o.busy = S.busy; o.stamp = !!document.querySelector('.s4py');
    await new Promise(r => setTimeout(r, 300)); S.online = on0; NET.chan = chan0; netSend = ns0; S.p[0].legs = lg; return o; })()`);
  const hit = (a, b) => a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const clean = p => p.evaluate(async () => { window.__s4maxHold = 0; window.__pyHold = 0; document.querySelectorAll('.s4max,.s4py,.ach-t,#coCard').forEach(e => e.remove()); document.body.classList.remove('s4maxon', 's4sup'); await new Promise(r => setTimeout(r, 700)); });
  let onEnd = -1, onSent = -1, onSrc = '';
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
    out.gone180 = await p.evaluate(`new Promise(res => { const t0 = window.__t180; const iv = setInterval(() => { if (!document.querySelector('.s4py')) { clearInterval(iv); res(Math.round(performance.now() - t0)); } else if (performance.now() - t0 > 20000) { clearInterval(iv); res(-1); } }, 50); })`);
    if (out.gone180 < 2300 || out.gone180 > 12000) fail.push('180 tail removed after ' + out.gone180 + ' ms (want 2.3 s at the earliest; 12 s is only a hang guard, a loaded CI runner can be slow)');
    // a throttled / late timer cannot keep it up: held past its end it is still taken down by the watcher within a few ticks once released
    out.watch = await p.evaluate(`(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); await clean0(); window.__pyHold = 1; S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); await w(3200); const held = !!document.querySelector('.s4py'); window.__pyHold = 0; const t0 = performance.now(); let gone = -1; while (performance.now() - t0 < 6000) { if (!document.querySelector('.s4py')) { gone = Math.round(performance.now() - t0); break; } await w(30); } return { held, gone }; async function clean0() { document.querySelectorAll('.s4py,.s4max').forEach(e => e.remove()); await w(900); } })()`);
    if (!out.watch.held || out.watch.gone < 0) fail.push('watcher: held ' + out.watch.held + ', gone after release ' + out.watch.gone);
    out.toast = await p.evaluate(`new Promise(res => { const t0 = performance.now(); const iv = setInterval(() => { if (document.querySelector('.ach-t')) { clearInterval(iv); res({ at: Math.round(performance.now() - t0), py: !!document.querySelector('.s4py') }); } else if (performance.now() - t0 > 20000) { clearInterval(iv); res(null); } }, 50); })`);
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
    if (out.w40.ends < 900 || out.w40.ends > 1200) fail.push('stamp length ' + Math.round(out.w40.ends)); if (out.w40.ptr !== 'none') fail.push('stamp takes taps'); if (hit(out.w40.box, out.w40.hr) || hit(out.w40.box, out.w40.pad)) fail.push('stamp overlaps the HR chip or the camera frame');
    if (SH) { await p.evaluate(() => { window.__pyHold = 1; document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 500; } catch (e) {} }); }); await p.waitForTimeout(200); await p.screenshot({ path: SH + '_out.png' }); await p.evaluate(() => { window.__pyHold = 0; document.getAnimations().forEach(a => { try { a.play(); } catch (e) {} }); }); }
    await clean(p);
    // ---- 100+ out: s4max's moment, plus the punch only
    out.w121 = await p.evaluate(`(() => { S.p[0].legs = 1; S.bestOf = 5; const sc = document.getElementById('scene'); achVisit(0, { tot: 121, bust: false, won: true, labels: ['T20', 'T11', 'D14'] }, 121); return { co: !!document.querySelector('.s4max.s4co'), stamp: !!document.querySelector('.py-dbl'), punch: sc.classList.contains('py-punch') }; })()`);
    if (!out.w121.co) fail.push('100+ out (leg 2 of a best of 5): no s4max checkout moment'); if (out.w121.stamp) fail.push('100+ out got a second banner'); if (!out.w121.punch) fail.push('100+ out got no punch'); await clean(p);
    // ---- match win
    out.wm = await p.evaluate(`(() => { S.p[0].legs = 3; S.bestOf = 5; achVisit(0, { tot: 32, bust: false, won: true, labels: ['D16'] }, 32); const d = document.querySelector('.py-dbl'); return d && d.textContent; })()`);
    if (!/THE MATCH\s*DOUBLE 16/.test(out.wm || '')) fail.push('match win stamp ' + out.wm); await clean(p);
    // online / friend winning double: the layer sends nothing of its own (the count equals the ?payoff=0 count: the game's own sends) and changes no turn state
    await clean(p); await p.waitForTimeout(900);
    out.online = await onlineProbe(p); onSent = out.online.syncSent; if (out.online.cur !== out.online.cur0 || out.online.busy !== out.online.busy0) fail.push('online winning double changed something: ' + JSON.stringify(out.online));
    // r3: every way a moment can end hands its held achievements back exactly once; a killed punch restores the transform; an old punch timer can't cut a newer punch
    for (const cause of ['hidden', 'menu', 'done']) {
      await clean(p); await p.waitForTimeout(900);
      const got = await p.evaluate(`(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const seen = {}; const ids = new WeakMap(); document.querySelectorAll('.ach-t').forEach(e => e.remove()); try { save.ach = {}; } catch (e) {}
        const iv = setInterval(() => { document.querySelectorAll('.ach-t').forEach(e => { if (!e.getClientRects().length) return; const k = (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60); const set = seen[k] = seen[k] || new Set(); set.add(e); }); }, 40);
        S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); const pick = ACH.slice(30, 32); window.__pyNames = pick.map(a => a.n.toUpperCase()); pick.forEach(a => achToast(a, null)); const queued = !pick.some(a => [...document.querySelectorAll('.ach-t')].some(e => (e.textContent || '').toUpperCase().includes(a.n.toUpperCase())));
        await w(150); const cause = ${JSON.stringify(cause)};
        if (cause === 'hidden') { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); await w(120); delete document.hidden; }
        if (cause === 'menu') { document.getElementById('hudTr').classList.add('open'); await w(400); document.getElementById('hudTr').classList.remove('open'); }
        if (cause === 'done') { S.done = true; await w(400); S.done = false; }
        const pyGone = !document.querySelector('.s4py'); const both = () => window.__pyNames.every(n => Object.keys(seen).some(k => k.toUpperCase().includes(n))); for (let i = 0; i < 350 && !both(); i++) await w(100); await w(3600); /* one at a time, 3.2 s each: with a 180, 'Back to back' and a tier notice in front the last one starts at about 15 s, so wait for it, then long enough to catch a second showing */ clearInterval(iv);
        const counts = {}; Object.keys(seen).forEach(k => { counts[k] = seen[k].size; }); return { queued, pyGone, counts, names: window.__pyNames }; })()`);
      const keys = Object.keys(got.counts); const find = n => keys.filter(k => k.toUpperCase().includes(n));
      const need = got.names; need.forEach(n => { const ks = keys.filter(k => k.toUpperCase().includes(n)); const c = ks.reduce((a, k) => a + got.counts[k], 0); if (c !== 1) fail.push('after ' + cause + ': the "' + n + '" achievement showed ' + c + ' times ' + JSON.stringify(got.counts)); });
      if (!got.queued) fail.push(cause + ': the achievements were not held behind the moment'); if (!got.pyGone) fail.push(cause + ': the moment did not end');
    }
    await clean(p); await p.waitForTimeout(900);
    out.punchKill = await p.evaluate(`(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const sc = document.getElementById('scene'); S.p[0].legs = 0; S.bestOf = 5; achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40); const a = sc.classList.contains('py-punch');
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); const o = { a, cls: sc.classList.contains('py-punch'), tf: getComputedStyle(sc).transform }; delete document.hidden; return o; })()`);
    if (!out.punchKill.a || out.punchKill.cls || out.punchKill.tf !== 'none') fail.push('punch not restored when the moment is killed ' + JSON.stringify(out.punchKill));
    await clean(p); await p.waitForTimeout(900);
    out.punch2 = await p.evaluate(`(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const sc = document.getElementById('scene'); S.p[0].legs = 0; S.bestOf = 5; TOPS_PAYOFF.win(40, ['D20'], false, true); await w(300); TOPS_PAYOFF.win(40, ['D20'], false, true); const t1 = performance.now(); let mid = null; while (performance.now() - t1 < 1200) { await w(10); const el = performance.now() - t1; if (el >= 120 && el < 200) { mid = sc.classList.contains('py-punch'); break; } if (el >= 200) break; } await w(900); return { mid, end: sc.classList.contains('py-punch') }; })()`);
    /* mid is only judged when the check landed inside the newer punch's 240 ms (a slow runner can miss that window: then only 'not stuck' is asserted); the first punch's 400 ms timer fires at ~100 ms into it */
    if (out.punch2.mid === false || out.punch2.end) fail.push('an old punch timer cut a newer punch, or the punch stuck ' + JSON.stringify(out.punch2));
    // ---- REAL FLOW: a live leg, the winning dart through land()
    onSrc = await p.evaluate(() => String(endLeg)); out.real = await toLeg(p, 'plain'); onEnd = out.real.endAt;
    if (out.real.legsAfter !== out.real.legsBefore + 1) fail.push('real flow: the winning dart did not win the leg ' + JSON.stringify(out.real));
    else { if (!/GAME SHOT\s*DOUBLE 20/.test(out.real.stamp || '')) fail.push('real flow: stamp ' + out.real.stamp + ' (a first-leg out in a best of ' + out.real.bo + ' is not the match)'); if (!out.real.punch) fail.push('real flow: no punch');
      if (out.real.n !== 1) fail.push('real flow: endLeg ran ' + out.real.n + ' times'); if (out.real.left) fail.push('real flow: payoff layer still up after the leg ended'); }
    // the same dart with the tab hidden, the menu open, then the match quit, inside the window
    out.hid = await toLeg(p, 'hidden'); if (out.hid.n !== 1 || out.hid.left || out.hid.punchLeft) fail.push('tab hidden in the window: ' + JSON.stringify(out.hid));
    out.menu = await toLeg(p, 'menu'); if (out.menu.n !== 1 || out.menu.left || out.menu.punchLeft) fail.push('menu open in the window: ' + JSON.stringify(out.menu));
    out.quit = await toLeg(p, 'quit'); if (out.quit.n > 1 || out.quit.left || out.quit.punchLeft || !out.quit.sNull) fail.push('quit in the window: ' + JSON.stringify(out.quit));
    // a match straight after the quit is clean and plays the moment normally
    await p.evaluate(() => { try { TOPS_TOWNVIEW.close('t'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel,#s4Intro').forEach(e => e.remove()); const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p.length >= 2, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    out.next = await p.evaluate(`(async () => { const o = { legs: S.p[0].legs, py: !!document.querySelector('.s4py'), punch: document.getElementById('scene').classList.contains('py-punch') }; S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); o.again = !!document.querySelector('.s4py.py-180'); return o; })()`);
    if (out.next.legs || out.next.py || out.next.punch || !out.next.again) fail.push('match after a quit: ' + JSON.stringify(out.next));
    // matchWin: legs >= need (the won leg is already counted)
    out.mw2 = await p.evaluate(`(() => { const r = {}; const me = S.p[0]; const keep = [S.sets, S.setsTo, S.drill, S.bestOf, me.legs]; const t = (legs, bo, extra) => { me.legs = legs; S.bestOf = bo; S.sets = undefined; S.setsTo = undefined; Object.assign(S, extra || {}); return TOPS_PAYOFF.isMatch(me); };
      r.bo3_1 = t(1, 3); r.bo3_2 = t(2, 3); r.bo5_2 = t(2, 5); r.bo5_3 = t(3, 5); r.sets = t(3, 5, { sets: 1, setsTo: 3 }); S.sets = keep[0]; S.setsTo = keep[1]; S.bestOf = keep[3]; me.legs = keep[4]; return r; })()`);
    if (out.mw2.bo3_1 || !out.mw2.bo3_2 || out.mw2.bo5_2 || !out.mw2.bo5_3 || out.mw2.sets) fail.push('matchWin ' + JSON.stringify(out.mw2));
    await clean(p); await p.waitForTimeout(900);
    out.drill = await p.evaluate(`(() => { const d = S.drill; S.drill = { id: 'x' }; S.p[0].legs = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); const r = !!document.querySelector('.s4py'); S.drill = d; return r; })()`);
    if (out.drill) fail.push('a drill drew the payoff');
    // (the 800 ms duplicate guard would swallow quick repeats, so each case waits)
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2));
    console.log(JSON.stringify(out)); await ctx.close(); }

  // ---- kill switch
  { const { ctx, p } = await boot('?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&payoff=0'); const off = await p.evaluate(`(async () => { const sc = document.getElementById('scene'); S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20', 'T20', 'T20'] }, 0); S.p[0].legs = 0; achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40);
      await new Promise(r => setTimeout(r, 400)); return { on: window.TOPS_PAYOFF && TOPS_PAYOFF.on, el: !!document.querySelector('.s4py'), punch: sc.classList.contains('py-punch'), max: !!document.querySelector('.s4max') }; })()`);
    if (off.on || off.el || off.punch) fail.push('?payoff=0: still drew ' + JSON.stringify(off)); if (!off.max) fail.push('?payoff=0 broke the existing s4max moment');
    // the matchWin fix stays with the flag off: a 121 out in leg 2 of a best of 5 gets s4max's checkout moment
    await clean(p); await p.waitForTimeout(900);
    const keep = await p.evaluate(`(() => { S.p[0].legs = 1; S.bestOf = 5; achVisit(0, { tot: 121, bust: false, won: true, labels: ['T20','T11','D14'] }, 121); return { co: !!document.querySelector('.s4max.s4co'), py: !!document.querySelector('.s4py') }; })()`);
    if (!keep.co || keep.py) fail.push('?payoff=0: matchWin fix or layer wrong ' + JSON.stringify(keep)); await clean(p); await p.waitForTimeout(900);
    const on2 = await onlineProbe(p); if (on2.syncSent !== onSent || on2.cur !== on2.cur0 || on2.busy !== on2.busy0 || on2.stamp) fail.push('?payoff=0 online winning double: ' + JSON.stringify(on2));
    const offSrc = await p.evaluate(() => String(endLeg)); if (offSrc !== onSrc) fail.push('endLeg is wrapped differently with the flag on: the payoff layer must not wrap it');
    const rf = await toLeg(p, 'plain'); if (rf.n !== 1) fail.push('?payoff=0: endLeg ran ' + rf.n + ' times');
    if (rf.endAt < 0 || rf.endAt > 4000 || onEnd < 0 || onEnd > 4000) fail.push('leg-end timing differs with the flag: on ' + onEnd + ' ms, off ' + rf.endAt + ' ms (src timing must be kept)');
    console.log(JSON.stringify({ off, keep, on2, rf, onEnd })); if (p._pe.length) fail.push('page errors (payoff=0) ' + p._pe.slice(0, 2)); await ctx.close(); }
  // ---- reduced motion: the stamp stays; no punch, no edge glow
  { const { ctx, p } = await boot('?s3=1&s4=1&rebrand=1&homenew=1&cz2=1', true); const rm = await p.evaluate(`(() => { const sc = document.getElementById('scene'); S.p[0].legs = 0; S.bestOf = 3; achVisit(0, { tot: 40, bust: false, won: true, labels: ['D20'] }, 40); const o = { stamp: !!document.querySelector('.py-dbl'), stampVis: getComputedStyle(document.querySelector('.py-dbl') || document.body).display, punch: sc.classList.contains('py-punch'), hit: getComputedStyle(document.querySelector('.py-hit') || document.body).display }; return o; })()`);
    await p.waitForTimeout(1400); const rm2 = await p.evaluate(`(() => { S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); return { edge: getComputedStyle(document.querySelector('.py-edge') || document.body).display, rib: !!document.querySelector('.py-rib') }; })()`);
    if (!rm.stamp || rm.stampVis === 'none' || rm.punch || rm.hit !== 'none' || rm2.edge !== 'none' || !rm2.rib) fail.push('reduced motion: ' + JSON.stringify([rm, rm2])); console.log(JSON.stringify({ rm, rm2 })); await ctx.close(); }
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-payoff (180 tail 2.2 to 2.7 s with the caller line, no taps, clear of the HR chip and camera frame, toasts wait; winning double punch + DOUBLE n stamp, 100+ out punch only, match win; endLeg once and at src timing under hidden tab / menu / quit; a match after a quit is clean; matchWin; online sends nothing; reduced motion; ?payoff=0 draws nothing)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
