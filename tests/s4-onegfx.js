// (header from the cheeky test) S4 cheeky moments (Experience, tc/s4cheeky.js, ?s4=1). usage: node tests/s4-cheeky.js [dir]   (~2 min)
//  Director's art is stood in by a tiny PNG (routed), so the code is tested before the files land; a run with the art 404ing checks that
//  a missing file means the piece doesn't play.
//  A. Your 180 with the Locker's 180 slot empty: the Helicopter plays inside your camera pane (never over the board), with the level's crowd
//     line, and is gone within 2.4 s; a tap skips it at once and no dart is thrown.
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


  // S4 one graphic per event (Experience, Producer 10:05). usage: node tests/s4-onegfx.js [dir]
  //  A. your 180: the game's old text callout ('180', #callout) and core's maximum text stay hidden while the new moment plays AND for the ~2 s after (a short moment used to let them back in).
  //  B. a ton-plus checkout: the old CHECKOUT card (#coCard) is hidden the whole time; the one graphic is the new moment.
  //  C. a checkout under 100: no new moment, so the old card is the one graphic and it shows.
  //  D. the leg after a ton-plus checkout: moment and card gone before the between-legs card.
  { const { ctx, p } = await open(false); await seat(p, 3); await match(p);
    await until(p, () => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('lk-match') && !document.querySelector('#s4Intro.on'), 90000); await p.waitForTimeout(1200);
    const vis = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].some(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.1; }), sel);
    const warns = []; p.on('console', m => { if (/warn|error/.test(m.type())) warns.push(m.text().slice(0, 160)); });
    const mine = () => p.waitForFunction(() => S && !S.done && S.cur === 0 && !S.busy && !document.getElementById('intro').classList.contains('show'), null, { timeout: 90000, polling: 100 }).catch(() => {});
    // A
    await mine(); await p.evaluate(() => { S.bestOf = 9; }); await fire(p, 0); await p.evaluate(() => { setTimeout(() => { flash('180', 'gold', null); const e = document.createElement('div'); e.className = 'tc-maxtxt'; e.innerHTML = '<b>180</b>'; document.body.appendChild(e); setTimeout(() => e.remove(), 1300); }, 500); });
    let sawMoment = false, oldSeen = []; const dbg = [];
    for (let i = 0; i < 14; i++) { await p.waitForTimeout(150); dbg.push(await p.evaluate(() => [Math.round(performance.now()), /s4sup/.test(document.body.className) ? 'sup' : '-', /s4maxon/.test(document.body.className) ? 'on' : '-', document.querySelectorAll('.s4max').length, getComputedStyle(document.getElementById('callout')).display].join(' '))); if (await vis('.s4max')) sawMoment = true; if (await vis('#callout.show')) oldSeen.push('callout@' + i + ':' + (await p.evaluate(() => document.getElementById('callout').innerText))); if (await vis('.tc-maxtxt')) oldSeen.push('maxtxt@' + i); }
    out.A = { sawMoment, oldSeen, dbg }; if (!sawMoment) fail.push('A the 180 moment should play'); if (oldSeen.length) fail.push('A the old 180 text showed beside/after the moment ' + oldSeen.join(','));
    await p.waitForTimeout(1500);
    // B / D: a 170 checkout (leg, not the match)
    const co = (vs, sc) => p.evaluate(([vs, sc]) => { S.bestOf = 9; S.p[0].score = sc; S.p[0].opened = true; S.dart = 3; S.visit = vs >= 100 ? [{ label: 'T20', v: 60, bust: false }, { label: 'T20', v: 60, bust: false }] : []; S.visitStart = vs; S.busy = true; S.cur = 0; const _sa = scoreAt; scoreAt = () => ({ v: sc, m: 2, n: sc / 2, label: 'D' + sc / 2, dbl: true }); land(0, 0, false); scoreAt = _sa; }, [vs, sc]);
    await mine(); await co(120, 40); await p.waitForTimeout(1500); await mine(); await p.evaluate(() => { const c = document.getElementById('intro'); if (c.classList.contains('show')) document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }); await p.waitForTimeout(2500); await mine(); await co(170, 40); const seenB = { moment: false, card: false, callout: false };
    for (let i = 0; i < 4; i++) { await p.waitForTimeout(120); if (await vis('.s4max')) seenB.moment = true; if (await vis('#coCard')) seenB.card = true; if (await vis('#callout.show')) seenB.callout = true; }
    out.B = seenB; out.warns = warns.slice(-6); out.Bdbg = await p.evaluate(() => ({ cls: document.body.className.slice(0, 120), cur: S.cur, busy: S.busy, dart: S.dart, legs: S.p.map(x => x.legs), score: S.p[0].score, rec: S.lastRec && { won: S.lastRec.won, tot: S.lastRec.tot } })); if (!seenB.moment) fail.push('B the checkout moment should play'); if (seenB.card || seenB.callout) fail.push('B the old checkout card/callout showed with the moment ' + JSON.stringify(seenB));
    const leg = await until(p, () => document.getElementById('intro').classList.contains('show'), 4000); const atCard = await p.evaluate(() => ({ moment: !!document.querySelector('.s4max:not(.mx-out)'), card: !!document.getElementById('coCard') }));
    out.D = { leg, atCard }; if (!leg) fail.push('D the between-legs card should show'); if (atCard.moment || atCard.card) fail.push('D a moment or the old card is still up at the between-legs card ' + JSON.stringify(atCard));
    await p.evaluate(() => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await until(p, () => !document.getElementById('intro').classList.contains('show'), 3000); await p.waitForTimeout(1500);
    // C: a 60 checkout (no new moment)
    await p.evaluate(() => { const c = document.getElementById('intro'); c.classList.remove('show'); S.busy = false; }); await mine(); await co(60, 20);
    let cc = false; for (let i = 0; i < 4; i++) { await p.waitForTimeout(120); if (await vis('#coCard')) cc = true; } out.C = { card: cc }; if (!cc) fail.push('C a small checkout keeps the old card (no new moment)');
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  await b.close(); srv.close(); console.log(fail.length ? 's4-onegfx FAIL\n - ' + fail.join('\n - ') + '\n' + JSON.stringify(out) : 's4-onegfx PASS ' + JSON.stringify(out)); process.exit(fail.length ? 1 : 0);
})();
