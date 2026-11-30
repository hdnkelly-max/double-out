// S4 cheeky moments (Experience, tc/s4cheeky.js, ?s4=1). usage: node tests/s4-cheeky.js [dir]   (~2 min)
//  Director's art is stood in by a tiny PNG (routed), so the code is tested before the files land; a run with the art 404ing checks that
//  a missing file means the piece doesn't play.
//  A. Your 180 with the Locker's 180 slot empty: the Helicopter plays inside your camera pane (never over the board), with the level's crowd
//     line, and is gone within ~3.2 s (2.9 s play); a tap skips it at once and no dart is thrown.
//  B. Another 180 celebration equipped: no Helicopter. Cheeky mode off: no Helicopter. The opponent's 180: no Helicopter.
//  C. House moments: a Home visit (forced roll) shows one postcard with one of the six lines and its button; a tap closes it; the same day
//     no second one; Cheeky mode off: none. Nothing in the career changes (bank, stats).
//  D. The ☰ menu has 'Cheeky mode: On'; a tap turns it off and it's kept in the save.
//  E. Art missing (404): a house moment uses a Boys' Trip card (its art, name, line); the Helicopter plays its stand-in (your own render swinging, the flight, the CENSORED tape; Producer 20:53: it's
//     THE default 180, it can't wait for art); a house moment doesn't play; no page errors.  G. Engine's 'tops:180' hook plays it once.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (art) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_S4INTRO_OFF = 1; });   /* the match intro card (s4intro) holds taps until it's dismissed; in a real match it's gone before a 180 */
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.route(/assets\/s4\/cheeky\//, r => art ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.fulfill({ status: 404, body: '' }));
    await p.goto(base + '?s3=1&s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3 && window.TOPS_S4CHEEKY, null, { timeout: 240000 }); await p.waitForTimeout(600); return { ctx, p }; };
  const seat = (p, week) => p.evaluate(week => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now();
    const c = career(), k = c.circuit; k.level = 0; c.tier = 0; k.week = week; c.bank = 500; save.walkon = 'venue'; save.look = save.look || {}; save.look.cel = {}; persist(); $('login').hidden = true; try { TOPS_TOWNVIEW.close('t'); } catch (e) {} }, week);
  const match = p => p.evaluate(() => { try { delete TC_API.st().welPend } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove());
    const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(100); } return false; };
  const fire = async (p, tc) => { for (let i = 0; i < 100 && await p.evaluate(() => !!document.querySelector('#bsCut.on')).catch(() => false); i++) await p.waitForTimeout(100);   /* no 180 lands during Big Stage's walk-on cut */
    return p.evaluate(tc => { if (!window.__keepMatch) TOPS_S4CHEEKY._newMatch(); const R = { tot: 180, bust: false, won: false, labels: ['T20', 'T20', 'T20'] }; achVisit(tc, R, 501); }, tc); };
  const heli = p => p.evaluate(() => { const e = document.getElementById('s4Heli'); if (!e) return null; const r = e.getBoundingClientRect(), st = getComputedStyle(document.documentElement), py = parseFloat(st.getPropertyValue('--lk-py')) || 0; return { top: Math.round(r.top), py: Math.round(py), txt: e.innerText.trim() }; });

  { const { ctx, p } = await open(true); await seat(p, 3); await match(p);
    await until(p, () => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('lk-match') && !document.querySelector('#s4Intro.on'), 90000); await p.waitForTimeout(1200);
    // A
    const d0 = await p.evaluate(() => (S.log || []).length);
    await fire(p, 0); const up = await until(p, () => !!document.querySelector('#s4Heli.on'), 3000); const h = out.A = await heli(p);
    if (!up || !h) fail.push('A the Helicopter should play on your 180');
    else { if (h.top < h.py - 1) fail.push('A it must sit in the camera pane, not over the board ' + JSON.stringify(h)); if (!/PUT IT AWAY, MATE!|nan|towel|Tuesday|RSA committee|Back Page/i.test(h.txt)) fail.push('A a crowd line (the Pub one or an any-level one) ' + JSON.stringify(h.txt)); }
    const gone = await until(p, () => !document.getElementById('s4Heli'), 3400); if (!gone) fail.push('A it should be gone within ~3.2 s');
    await fire(p, 0); await until(p, () => !!document.querySelector('#s4Heli.on'), 3000); await p.evaluate(() => document.getElementById('s4Heli').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
    const skip = await until(p, () => { const e = document.getElementById('s4Heli'); return !e || e.classList.contains('out'); }, 600); if (!skip) fail.push('A a tap should skip it');
    if ((await p.evaluate(() => (S.log || []).length)) !== d0) fail.push('A a dart was thrown');
    // A2 (ChatGPT P1): the first 180 of a match only
    await until(p, () => !document.getElementById('s4Heli'), 3000); await p.evaluate(() => { window.__keepMatch = 1; }); await fire(p, 0); await p.waitForTimeout(900); out.A2 = !!(await heli(p)); if (out.A2) fail.push('A2 a second 180 in the same match: no Helicopter'); await p.evaluate(() => { window.__keepMatch = 0; });
    // B
    await p.evaluate(() => { save.look.cel = { max: 'cel_pyro' }; }); await fire(p, 0); await p.waitForTimeout(700); if (await heli(p)) fail.push('B another 180 celebration equipped: no Helicopter');
    await p.evaluate(() => { save.look.cel = {}; TOPS_S4CHEEKY.set(false); }); await fire(p, 0); await p.waitForTimeout(700); if (await heli(p)) fail.push('B Cheeky mode off: no Helicopter');
    await p.evaluate(() => TOPS_S4CHEEKY.set(true)); await fire(p, 1); await p.waitForTimeout(700); if (await heli(p)) fail.push("B the opponent's 180: no Helicopter");
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  { const { ctx, p } = await open(true); await seat(p, 3); await p.waitForTimeout(500);
    // C (a fresh page in the hub: no match, so no between-match reload)
    await p.evaluate(() => { TOPS_S4CHEEKY._roll(() => true); delete save.s4cheeky.hmDay; try { TOPS_LIVING.markFirst && TOPS_LIVING.markFirst(); } catch (e) {} document.querySelectorAll('.s4l-first').forEach(e => e.remove()); const k = career().circuit; k.week = 3; k.history = [{}]; }).catch(() => {});
    const bank0 = await p.evaluate(() => career().bank);
    await p.evaluate(() => { TOPS_RB.open('circuit'); }); await p.waitForTimeout(400); await p.evaluate(() => { TOPS_RB.open('home'); });
    const hm = await until(p, () => !!document.querySelector('#s4Hm.on'), 4000); const hmTxt = out.C = await p.evaluate(() => (document.getElementById('s4Hm') || {}).innerText || '');
    if (!hm) fail.push('C a house moment should show on a Home visit (forced roll)');
    else { const ok = await p.evaluate(t => TOPS_S4CHEEKY.MOMENTS.some(m => t.includes(m.t) && t.toUpperCase().includes(m.b.toUpperCase())), hmTxt); if (!ok) fail.push('C one of the six lines and its button ' + JSON.stringify(hmTxt));
      await p.click('#s4Hm .go'); if (!await until(p, () => !document.getElementById('s4Hm'), 1000)) fail.push('C a tap should close it'); }
    await p.evaluate(() => { TOPS_RB.open('circuit'); }); await p.waitForTimeout(400); await p.evaluate(() => { TOPS_RB.open('home'); }); await p.waitForTimeout(1600);
    if (await p.evaluate(() => !!document.getElementById('s4Hm'))) fail.push('C at most one a day');
    await p.evaluate(() => { delete save.s4cheeky.hmDay; TOPS_S4CHEEKY.set(false); TOPS_RB.open('circuit'); }); await p.waitForTimeout(400); await p.evaluate(() => TOPS_RB.open('home')); await p.waitForTimeout(1600);
    if (await p.evaluate(() => !!document.getElementById('s4Hm'))) fail.push('C Cheeky mode off: no house moment');
    if ((await p.evaluate(() => career().bank)) !== bank0) fail.push('C a house moment must not change the bank');
    // D
    await p.evaluate(() => TOPS_S4CHEEKY.set(true)); await p.click('#rbMenu'); await p.waitForTimeout(300);
    await p.waitForTimeout(400); const t1 = await p.evaluate(() => { const b2 = document.querySelector('#rbMenuSheet [data-cheeky]'); return b2 ? (b2.getAttribute('aria-label') || b2.textContent) : ''; }); out.D = t1;
    if (!/Cheeky mode: On/.test(t1) || !(await p.evaluate(() => !!document.querySelector('#rbMenuSheet .s4r-sw [data-cheeky]')) || !(await p.evaluate(() => { const r = document.querySelector('#rbMenuSheet [data-cheeky]').getBoundingClientRect(); return r.bottom <= innerHeight && r.height > 20; })))) fail.push('D the menu should have Cheeky mode: On, got ' + JSON.stringify(t1));
    else { await p.click('#rbMenuSheet [data-cheeky]'); const s2 = await p.evaluate(() => ({ on: TOPS_S4CHEEKY.on(), saved: save.s4cheeky.on, txt: document.querySelector('#rbMenuSheet [data-cheeky]').getAttribute('aria-label') || document.querySelector('#rbMenuSheet [data-cheeky]').textContent })); if (s2.on || s2.saved !== false || !/Off/.test(s2.txt)) fail.push('D the switch should turn it off and keep it ' + JSON.stringify(s2)); }
    if (p._pe.length) fail.push('C/D page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  // E
  { const { ctx, p } = await open(false); await seat(p, 3); await match(p); await until(p, () => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('lk-match'), 90000); await p.waitForTimeout(1000);
    await fire(p, 0); await until(p, () => !!document.querySelector('#s4Heli.on'), 3000); out.E = await p.evaluate(() => { const e = document.getElementById('s4Heli'); return e ? { sb: !!e.querySelector('.fig.sb .hero'), tape: (e.querySelector('.tape2') || {}).textContent || '', fl: !!e.querySelector('.rotor .bl'), big: Math.round(((e.querySelector('.rx .nan svg') || { getBoundingClientRect: () => ({ width: 0 }) }).getBoundingClientRect().width / e.getBoundingClientRect().width) * 100), ti: (e.querySelector('.cr .ti') || {}).textContent || '' } : null; });
    if (!out.E || !out.E.sb || !/censored/i.test(out.E.tape) || !out.E.fl || out.E.big < 25 || !/the helicopter/i.test(out.E.ti)) fail.push('E art missing: the stand-in Helicopter (rotor behind the bar, nan big, THE HELICOPTER caption) ' + JSON.stringify(out.E));
    await p.waitForTimeout(2600);
    // G: Engine's hook: one Helicopter, not two
    await p.evaluate(() => { window.__hc = 0; const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.id === 's4Heli') window.__hc++; }))); mo.observe(document.body, { childList: true }); });
    await fire(p, 0); await p.waitForTimeout(150); await p.evaluate(() => window.dispatchEvent(new CustomEvent('tops:180', { detail: { seat: 0 } }))); await p.waitForTimeout(2000);
    out.G = await p.evaluate(() => window.__hc); if (out.G !== 1) fail.push('G Engine hook + our own detection: exactly one Helicopter, got ' + out.G);
    await p.evaluate(() => { const m = document.getElementById('s4Hm'); if (m) m.remove(); TOPS_RB.open('home'); }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => TOPS_S4CHEEKY.houseMoment('crew')).catch(() => false); await p.waitForTimeout(300);
    out.E2 = await p.evaluate(() => { const m = document.getElementById('s4Hm'); return m ? { k: m.querySelector('.k').textContent, t: m.querySelector('p').textContent, img: (m.querySelector('img') || {}).src || '' } : null; });
    if (!r || !out.E2 || !/Boys' Trip/i.test(out.E2.k) || !/cards\/art\/tn2_|cards\/art\/[a-z0-9_]+\.webp/.test(out.E2.img)) fail.push('E art missing: the Boys\' Trip crew (a real card) turn up instead ' + JSON.stringify(out.E2));
    await p.evaluate(() => { const m = document.getElementById('s4Hm'); if (m) m.remove(); const st = save.s4cheeky || {}; delete st.hmDay; });
    const r3 = await p.evaluate(() => TOPS_S4CHEEKY.houseMoment('gag')).catch(() => false); await p.waitForTimeout(300);
    out.E3 = await p.evaluate(() => { const m = document.getElementById('s4Hm'); return m ? { k: m.querySelector('.k').textContent, t: m.querySelector('p').textContent, ic: !!m.querySelector('.ph.ic span') } : null; });
    if (!r3 || !out.E3 || !out.E3.ic || !/one of the boys/i.test(out.E3.k)) fail.push('E art missing: a written gag with its cartoon icon ' + JSON.stringify(out.E3));
    if (p._pe.length) fail.push('E page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-cheeky FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1200)); process.exit(1); }
  console.log('s4-cheeky PASS ' + JSON.stringify(out).slice(0, 400));
})();
