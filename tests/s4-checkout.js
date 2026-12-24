// S4 checkout + bed tag (backlog 41 checkout assistance, backlog 40 scoring bed clarity; tc/s4checkout.js). node tests/s4-checkout.js [dir]
//  390x844 and 360x640, a real career match, default flags (no ?checkout= param = ON). Headless, offline (supabase/jsdelivr/googleapis aborted):
//  - the pill #s4ck names the aimed bed (TREBLE 20, DOUBLE 16, SINGLE 5, BULL, OUTER BULL, OFF THE BOARD) and, with 170 or less left, what that dart does (LEAVES n, FINISHES, BUST)
//  - no LEAVES half above 170; hidden while the dart is in flight (S.busy), while a .s4py moment is up, when the menu is open
//  - it takes no taps, stays inside the viewport and clear of #routes, the HR chip, the camera frame (pullPad)
//  - read only: S.aim, the score and the turn are unchanged by the pill
//  - ?checkout=0: nothing installed, no element, no page errors
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [];
  const boot = async (qs, rm, W0, H0) => { const ctx = await b.newContext({ viewport: { width: W0 || 390, height: H0 || 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SH ? 2 : 1, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} navigator.vibrate = x => true; });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden Kelly'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 500; persist(); $('login').hidden = true;
      try { TOPS_TOWNVIEW.close('t'); } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
      const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && S.p.length >= 2, null, { timeout: 60000 }); await p.waitForTimeout(3500);
    await p.evaluate(() => { const i = document.getElementById('s4Intro'); if (i) i.remove(); document.body.classList.remove('s4in'); document.querySelectorAll('.ach-pop,.achpop').forEach(e => e.remove()); }); await p.waitForTimeout(600);
    return { ctx, p }; };
  const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const readyTurn = async p => { const t0 = Date.now(); for (;;) { const st = await p.evaluate(() => { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'bull'; } return (S.cur === 0 && !S.busy && S.dart === 1 && !S.pulling && !S.done) ? 'ready' : 'wait'; }); if (st === 'ready') return true; if (Date.now() - t0 > 150000) return false; await p.waitForTimeout(200); } };
  const probe = async (p, score, lbl, want) => { await p.evaluate(([sc, l]) => { S.p[0].score = sc; const t = l === '25' ? { x: 0, y: -(R.bull + R.obull) / 2 } : targetPoint(l); S.aim = { x: t.x, y: t.y }; }, [score, lbl]); await p.waitForTimeout(450); if (want) await p.waitForFunction(w => { const e = document.getElementById('s4ck'); return !!e && e.classList.contains('ck-on') && e.textContent === w; }, want, { timeout: 4000 }).catch(() => {});   /* a slow runner gets up to 4 s: the last words then decide */
    return p.evaluate(() => { const e = document.getElementById('s4ck'); return e && e.classList.contains('ck-on') ? e.textContent : null; }); };
  const rects = p => p.evaluate(() => { const g = id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null; };
    const hr = [...document.querySelectorAll('body *')].find(e => /^\s*HR\s*\d/.test(e.textContent || '') && e.getBoundingClientRect().width > 60 && e.getBoundingClientRect().width < 260 && e.getBoundingClientRect().top > 60);
    const h = hr ? hr.getBoundingClientRect() : null; return { ck: g('s4ck'), routes: document.getElementById('routes') && !document.getElementById('routes').hidden ? g('routes') : null, pad: g('pullPad'), hr: h ? [Math.round(h.left), Math.round(h.top), Math.round(h.right), Math.round(h.bottom)] : null,
      ptr: getComputedStyle(document.getElementById('s4ck')).pointerEvents, W: innerWidth, H: innerHeight }; });
  const hit = (a, b) => a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  for (const [W, H] of [[390, 844], [360, 640]]) {
    const { ctx, p } = await boot('?s3=1&s4=1&rebrand=1&homenew=1&cz2=1', false, W, H); const tag = W + 'x' + H;
    if (!(await p.evaluate(() => !!(window.TOPS_CHECKOUT && TOPS_CHECKOUT.on)))) fail.push(tag + ': default (no ?checkout=) is not ON');
    if (!(await readyTurn(p))) { fail.push(tag + ': never reached your turn'); await ctx.close(); continue; }
    const before = await p.evaluate(() => ({ cur: S.cur, dart: S.dart, sc: S.p[1].score, legs: S.p[0].legs }));
    const cases = [[100, 'T20', 'TREBLE 20 \u00b7 LEAVES 40'], [40, 'D20', 'DOUBLE 20 \u00b7 FINISHES'], [41, 'D20', 'DOUBLE 20 \u00b7 BUST'], [32, 'D16', 'DOUBLE 16 \u00b7 FINISHES'], [60, 'S5', 'SINGLE 5 \u00b7 LEAVES 55'], [501, 'T20', 'TREBLE 20'], [100, 'BULL', 'BULL \u00b7 LEAVES 50'], [100, '25', 'OUTER BULL \u00b7 LEAVES 75']];
    for (const [sc, l, want] of cases) { const got = await probe(p, sc, l, want); if (got !== want) fail.push(tag + ': score ' + sc + ' aim ' + l + ' pill ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
    { const got = await probe(p, 100, 'T20'); const r = await rects(p);
      if (!r.ck) fail.push(tag + ': pill has no box'); else { if (r.ptr !== 'none') fail.push(tag + ': pill takes taps ' + r.ptr); if (r.ck[0] < 0 || r.ck[2] > r.W || r.ck[1] < 0 || r.ck[3] > r.H) fail.push(tag + ': pill outside viewport ' + JSON.stringify(r.ck));
        if (hit(r.ck, r.routes)) fail.push(tag + ': pill overlaps the routes rail ' + JSON.stringify([r.ck, r.routes])); if (hit(r.ck, r.hr)) fail.push(tag + ': pill overlaps the HR chip ' + JSON.stringify([r.ck, r.hr])); if (hit(r.ck, r.pad)) fail.push(tag + ': pill overlaps the camera frame ' + JSON.stringify([r.ck, r.pad, r.routes, r.hr])); } }
    // hidden while busy, while a payoff overlay is up, and with the menu open
    await p.evaluate(() => { S.busy = true; updateUI(); }); /* the game redraws when a dart lands or a turn moves: the words must be gone in that same redraw, no waiting */ if (await p.evaluate(() => document.getElementById('s4ck').classList.contains('ck-on'))) fail.push(tag + ': pill shown while a dart is in flight'); await p.evaluate(() => { S.busy = false; updateUI(); });
    { const g = await p.evaluate(() => { const e = document.getElementById('s4ck'), a = e.classList.contains('ck-on'); window.dispatchEvent(new CustomEvent('tops:feel', { detail: { kind: 'throw' } })); return [a, e.classList.contains('ck-on')]; }); if (!g[0] || g[1]) fail.push(tag + ': the words must go as the dart leaves the hand ' + g); }
    await p.evaluate(() => { const d = document.createElement('div'); d.className = 's4py'; d.id = '__pyt'; document.body.appendChild(d); }); await p.waitForFunction(() => !document.getElementById('s4ck').classList.contains('ck-on'), null, { timeout: 4000 }).catch(() => {}); /* it looks 7 times a second; a slow runner gets up to 4 s */ if (await p.evaluate(() => document.getElementById('s4ck').classList.contains('ck-on'))) fail.push(tag + ': pill shown under a payoff overlay'); await p.evaluate(() => document.getElementById('__pyt').remove());
    await p.evaluate(() => document.getElementById('hudTr').classList.add('open')); await p.waitForFunction(() => !document.getElementById('s4ck').classList.contains('ck-on'), null, { timeout: 4000 }).catch(() => {}); if (await p.evaluate(() => document.getElementById('s4ck').classList.contains('ck-on'))) fail.push(tag + ': pill shown with the menu open'); await p.evaluate(() => document.getElementById('hudTr').classList.remove('open'));
    const after = await p.evaluate(() => ({ cur: S.cur, dart: S.dart, sc: S.p[1].score, legs: S.p[0].legs })); if (JSON.stringify(before) !== JSON.stringify(after)) fail.push(tag + ': the pill changed game state ' + JSON.stringify([before, after]));
    if (p._pe.length) fail.push(tag + ': page errors ' + p._pe.slice(0, 2).join(' | '));
    await ctx.close(); }
  { const { ctx, p } = await boot('?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&checkout=0', false, 390, 844);
    const o = await p.evaluate(() => ({ on: window.TOPS_CHECKOUT && TOPS_CHECKOUT.on, el: !!document.getElementById('s4ck') })); await readyTurn(p); await p.evaluate(() => { const t = targetPoint('T20'); S.aim = { x: t.x, y: t.y }; }); await p.waitForTimeout(450);
    const el2 = await p.evaluate(() => !!document.getElementById('s4ck')); if (o.on !== false || o.el || el2) fail.push('?checkout=0 still installs: ' + JSON.stringify([o, el2])); if (p._pe.length) fail.push('?checkout=0 page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-checkout (bed word, leaves / finishes / bust, hidden when busy or under a payoff or menu, clear of routes, HR chip, camera frame at 390x844 and 360x640, read only, ?checkout=0 off)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
