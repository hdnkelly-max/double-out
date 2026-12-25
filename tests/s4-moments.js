// S4 dopamine moments (Engine, tc/s4max.js): #1 the 180, #5 the 100+ checkout, #10 '9-darter on'. node tests/s4-moments.js [dir]   (SHOTS=prefix for pngs)
//  390x844, a real career match (intro dismissed), fired through the game's own visit hook achVisit:
//  - your 180: the overlay plays with no painted background (a global .big rule turned it red in 4.67), the number sits in the board area
//    and clear of the HR chip and the camera frame, the frame is lit after the slam, the celebrate hook (TOPS_S4MAX.onCelebrate and the
//    'tops:s4celebrate' event) fires once, a routine 180 lasts 850 ms, a first-ever one 1.6 s; the game's small 180 callout steps aside
//  - a rival's 180: a slim banner under the header that touches neither the HR chip, the camera frame nor the board centre; no haptic
//  - a 100+ checkout (not match-winning): number + the three darts as chips, laid out like the 180; a match-winning one is left to Big Stage
//  - '9-darter on' after two 180s from 501 (141 in 3): follows the second 180, then a pill under the header counts the third visit down
//    and leaves when the leg can't be finished in 9; the 3-dart/2-dart/1-dart checkout table knows the bogeys
//  - achievement toasts that unlock with a moment wait for it (then show); the HR chip hides while a moment plays; your 180's beat punches
//    the face cam (V.lookReact 1000) and fires 'tops:180'
//  - everything is removed afterwards; ?s4=0 draws nothing; no page errors
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const boot = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SH ? 2 : 1 }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} navigator.vibrate = x => { (window.__vib = window.__vib || []).push(JSON.stringify(x)); return true; }; });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden Kelly'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 500; persist(); $('login').hidden = true;
      try { TOPS_TOWNVIEW.close('t'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
      const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p.length >= 2, null, { timeout: 60000 }); await p.waitForTimeout(3500);
    await p.evaluate(() => { const i = document.getElementById('s4Intro'); if (i) i.remove(); document.body.classList.remove('s4in'); document.querySelectorAll('.ach-pop,.achpop').forEach(e => e.remove()); }); await p.waitForTimeout(600);
    return { ctx, p }; };
  // freeze the moment at t ms and measure it against the HUD
  const at = (p, t) => p.evaluate(t => { window.__s4maxHold = 1; const m = document.querySelector('.s4max'); if (!m) return null; m.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = t; });
    const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
    const hr = [...document.querySelectorAll('body *')].find(e => /^\s*HR\s*\d/.test(e.textContent || '') && e.getBoundingClientRect().width > 60 && e.getBoundingClientRect().width < 260 && e.getBoundingClientRect().top > 100);
    const nm = m.querySelector('.mx-nm b, .nb .mo-dg'), bn = m.querySelector('.mx-bn'), pf = m.querySelector('.mx-pf');
    return { bg: getComputedStyle(m).backgroundColor, bgi: getComputedStyle(m).backgroundImage, nm: R(nm), lab: R(m.querySelector('.mx-nm small, .tg')), ch: R(m.querySelector('.mx-ch, .tg')), bn: R(bn), pf: R(pf), pfOp: pf ? +getComputedStyle(pf).opacity : null,
      hr: R(hr), pad: R(document.getElementById('pullPad')), callout: getComputedStyle(document.getElementById('callout') || document.body).visibility, cls: m.className }; }, t);
  const rel = p => p.evaluate(() => { window.__s4maxHold = 0; const m = document.querySelector('.s4max'); if (m) m.remove(); document.body.classList.remove('s4maxon'); });
  const hit = (a, b) => a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const clear = (lab, g, keys) => keys.forEach(k => { const box = g[k]; if (!box) return; if (hit(box, g.hr)) fail.push(`${lab}: ${k} overlaps the HR chip ${JSON.stringify([box, g.hr])}`); if (hit(box, g.pad)) fail.push(`${lab}: ${k} overlaps the camera frame ${JSON.stringify([box, g.pad])}`); });
  { const { ctx, p } = await boot('?s4=1');
    await p.evaluate(() => { window.__cel = []; TOPS_S4MAX.onCelebrate = d => __cel.push(d.kind + (d.mine ? ':me' : '')); addEventListener('tops:s4celebrate', e => __cel.push('ev:' + e.detail.kind)); addEventListener('tops:180', e => __cel.push('180ev')); const lr = V.lookReact; V.lookReact = ms => { __cel.push('punch:' + ms); return lr && lr.call(V, ms); }; document.querySelectorAll('.ach-t').forEach(e => e.remove()); });
    // your first ever 180 through the game's own hook
    out.first = await p.evaluate(() => { window.__s4maxHold = 1;/* r5: hold the moment from the first frame; on a loaded runner its own 2.4 s timer could run out before at() paused it (CI shard 11: g was null) */ achVisit(0, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 501); const m = document.querySelector('.s4max'); return { el: !!m, big: !!(m && m.classList.contains('mx-big')) }; });
    if (!out.first.el || !out.first.big) fail.push('first 180 did not play the full moment ' + JSON.stringify(out.first));
    out.during = await p.evaluate(() => ({ toasts: document.querySelectorAll('.ach-t').length, hr: [...document.querySelectorAll('.mx-hide')].length }));
    if (out.during.toasts) fail.push('an achievement toast shows during the 180'); if (!out.during.hr) fail.push('HR chip not hidden during the 180');
    /* 24 Dec look: the number lands at 350 ms after the freeze and the push in (critique/DIRECTION.md), so it is measured once it stands, not mid-slam */
    let g = out.me = await at(p, 900); if (SH) await p.screenshot({ path: SH + '_180_slam.png' });
    if (!g) throw new Error('180 moment gone before it could be measured (runner too slow even with the hold)');
    if (!g || !/rgba\(0, 0, 0, 0\)|transparent/.test(g.bg) || g.bgi !== 'none') fail.push('180 overlay has a painted background ' + JSON.stringify(g && [g.bg, g.bgi]));
    clear('your 180', g, ['nm', 'lab']); /* the look's dock has no HR chip and lights the room itself (.m-room) where the old page lit a frame round the camera; its straps stand on the line between board and camera (tc/look/40hud.css) */
    const LK = out.look = await p.evaluate(() => document.documentElement.classList.contains('look')); if ((!LK && g.hr == null) || g.pad == null) fail.push('HUD not found ' + JSON.stringify([g.hr, g.pad]));
    if (g.callout !== 'hidden') fail.push('the game\'s 180 callout still shows');
    g = out.meBeat = await at(p, 800); if (SH) await p.screenshot({ path: SH + '_180_beat.png' }); if (LK) { const rm = await p.evaluate(() => { const e = document.querySelector('.s4max .m-room'); return e ? +getComputedStyle(e).opacity : null; }); if (!(rm > .15)) fail.push('the room is not lit for the beat ' + rm); } else if (!(g.pfOp > .9)) fail.push('camera frame not lit for the beat ' + g.pfOp);
    await p.evaluate(() => { window.__s4maxHold = 0; const m = document.querySelector('.s4max'); m && m.getAnimations({ subtree: true }).forEach(a => a.play()); }); await p.waitForTimeout(2200);
    out.cel = await p.evaluate(() => __cel.slice()); if (out.cel.join() !== 'punch:1000,180ev,180:me,ev:180') fail.push('celebrate hook ' + JSON.stringify(out.cel));
    out.after = await p.evaluate(async () => { const t0 = performance.now(); while (!document.querySelector('.ach-t') && performance.now() - t0 < 3000) await new Promise(r => setTimeout(r, 50)); return { toast: !!document.querySelector('.ach-t'), hr: document.querySelectorAll('.mx-hide').length }; });
    if (!out.after.toast || out.after.hr) fail.push('after the 180: the queued toast / HR chip did not come back ' + JSON.stringify(out.after));
    out.gone = await p.evaluate(() => !document.querySelector('.s4max') && !document.body.classList.contains('s4maxon')); if (!out.gone) fail.push('180 overlay not removed');
    out.dur = await p.evaluate(async () => { const r = {}; for (const [k, f] of [['routine', () => TOPS_S4MAX.play(true, 'x', false)], ['big', () => TOPS_S4MAX.play(true, 'x', true)]]) { f(); r[k] = Math.round(Math.max(...document.querySelector('.s4max').getAnimations({ subtree: true }).map(a => a.effect.getComputedTiming().endTime))); const t0 = performance.now(); while (document.querySelector('.s4max') && performance.now() - t0 < 4000) await new Promise(x => setTimeout(x, 50)); } return r; });
    /* 24 Dec look: one length for every 180 of yours, 100 + 250 + 300 + 900 + 300 ms (was 850 routine, 1600 first or back to back). It is the third dart of the visit, so nothing waits for it */
    if (out.dur.routine !== 1850 || out.dur.big !== 1850) fail.push('durations ' + JSON.stringify(out.dur));
    // the rival's 180: a banner in its own space
    await p.evaluate(() => { window.__vib = []; achVisit(1, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 501); });
    g = out.opp = await at(p, 500); if (SH) await p.screenshot({ path: SH + '_180_rival.png' });
    if (!g || !g.bn || g.nm) fail.push('rival 180 is not a banner ' + JSON.stringify(g)); else { clear('rival 180', g, ['bn']); const cy = (g.bn[1] + g.bn[3]) / 2; if (LK ? g.bn[3] > g.pad[1] + 2 : cy > (g.pad[1] + 0) * .45) fail.push('rival banner sits too low ' + JSON.stringify(g.bn)); }
    if ((await p.evaluate(() => (window.__vib || []).length))) fail.push('rival 180 vibrated');
    await rel(p);
    // a 100+ checkout, not match-winning
    out.co = await p.evaluate(() => { S.p[0].legs = 0; S.bestOf = 3; achVisit(0, { tot: 121, bust: false, won: true, labels: ['T20', 'T11', 'D14'] }, 121); const m = document.querySelector('.s4max.s4co'); return { el: !!m, txt: m && m.textContent }; });
    if (!out.co.el || !/CHECKOUT\s*121\s*T20\s*T11\s*D14/.test(out.co.txt)) fail.push('checkout ' + JSON.stringify(out.co));
    g = out.coG = await at(p, 900); if (SH) await p.screenshot({ path: SH + '_checkout.png' }); clear('checkout', g, ['nm', 'lab', 'ch']); await rel(p);
    out.mw = await p.evaluate(() => { S.p[0].legs = 2; S.bestOf = 3;/* payoff-r1: achVisit runs after the winning leg is counted, so the match-winning leg is legs 2 of 3 */ achVisit(0, { tot: 100, bust: false, won: true, labels: ['T20', 'D20'] }, 100); return !!document.querySelector('.s4co'); });
    if (out.mw) fail.push('a match-winning checkout played over Big Stage');
    // #10 '9-darter on': two 180s from 501 (the second is back-to-back, so its own moment plays first), then the moment, then the pill
    out.nine = await p.evaluate(() => { document.querySelectorAll('.ach-t').forEach(e => e.remove()); const me = S.p[0]; S.start = 501; me.score = 141; me.legDarts = 6; S.ach = S.ach || {}; S.ach.last180 = true; achVisit(0, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 321); return { first: (document.querySelector('.s4max') || {}).className }; });
    out.nine.moment = await p.evaluate(async () => { const t0 = performance.now(); while (!document.querySelector('.s4max.s4n9') && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 40)); const m = document.querySelector('.s4max.s4n9'); return m && m.textContent; });
    g = out.nineG = await at(p, 500); if (SH) await p.screenshot({ path: SH + '_nine.png' }); if (g) clear('9-darter on', g, ['nm', 'lab']); await rel(p);
    out.nine.pill = await p.evaluate(async () => { const t0 = performance.now(); while (!document.querySelector('.s4nine') && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 50)); const e = document.querySelector('.s4nine'); return e && e.textContent; });
    if (!/^s4max mx-big/.test(out.nine.first || '') || !/9-DARTER ON\s*141 in 3/.test(out.nine.moment || '') || !/9-DARTER ON\s*141/.test(out.nine.pill || '')) fail.push('9-darter on ' + JSON.stringify(out.nine));
    out.nine.pillBox = await p.evaluate(() => { const r = document.querySelector('.s4nine').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
    if (hit(out.nine.pillBox, out.me.hr) || hit(out.nine.pillBox, out.me.pad)) fail.push('9-darter pill overlaps the HUD ' + JSON.stringify(out.nine.pillBox));
    if (SH) await p.screenshot({ path: SH + '_nine_pill.png' });
    out.nine.toastWithPill = await p.evaluate(() => document.querySelectorAll('.ach-t').length);   /* 'Back to back' unlocked with that 180: it waits for the pill */
    if (out.nine.toastWithPill) fail.push('an achievement toast shows while the 9-darter pill is up ' + await p.evaluate(() => [...document.querySelectorAll('.ach-t')].map(e => e.textContent.slice(0, 40)).join(' | ')));
    // dart 7 lands T20: 81 left in 2 counts down; dart 8 a single 1: 80 left in 1 can't be finished, the pill goes
    out.nine.d7 = await p.evaluate(async () => { const me = S.p[0]; me.score = 81; me.legDarts = 7; await new Promise(r => setTimeout(r, 400)); return (document.querySelector('.s4nine') || {}).textContent; });
    out.nine.d8 = await p.evaluate(async () => { const me = S.p[0]; me.score = 80; me.legDarts = 8; const t0 = performance.now(); while (document.querySelector('.s4nine') && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 100)); return !!document.querySelector('.s4nine'); });
    if (!/81/.test(out.nine.d7 || '') || out.nine.d8) fail.push('9-darter pill follow ' + JSON.stringify(out.nine));
    out.nine.toastAfter = await p.evaluate(async () => { const t0 = performance.now(); while (!document.querySelector('.ach-t') && performance.now() - t0 < 3000) await new Promise(r => setTimeout(r, 50)); return !!document.querySelector('.ach-t'); });
    if (!out.nine.toastAfter) fail.push('the queued toast never showed after the pill ' + await p.evaluate(() => JSON.stringify({ b2b: typeof achHas === 'function' && achHas('b2b') })));
    out.nine.bogey = await p.evaluate(() => [TOPS_S4MAX.canOut(141, 3), TOPS_S4MAX.canOut(169, 3), TOPS_S4MAX.canOut(110, 2), TOPS_S4MAX.canOut(109, 2), TOPS_S4MAX.canOut(50, 1), TOPS_S4MAX.canOut(41, 1)].join());
    if (out.nine.bogey !== 'true,false,true,false,true,false') fail.push('checkout table ' + out.nine.bogey);
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await boot('?s4=0'); out.off = await p.evaluate(() => { try { achVisit(0, { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }, 501); } catch (e) {} return { el: !!document.querySelector('.s4max'), api: !!window.TOPS_S4MAX }; });
    if (out.off.el || out.off.api) fail.push('?s4=0 plays a moment ' + JSON.stringify(out.off)); if (p._pe.length) fail.push('?s4=0 page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-moments');
})();
