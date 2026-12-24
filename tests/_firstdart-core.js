// SHARED CORE for tests/firstdart.js (parts A, B) and tests/firstdart-chip.js (parts C, D). FIRSTDART (Builder, 13 Dec, backlog item 2): a new player throws a dart within 30 s of opening the game.  usage: node tests/firstdart.js [dir]
// A COLD guest (nothing stored, no pre-seeded welcome / first-night flags), real touches (CDP touch events for the pull), counted from the page opening to the
// dart leaving the hand, at 390x844 and 360x640. Default ON; ?firstdart=0 is the kill switch and must give the old path (creator screen, one more tap).
//  A  default: New career -> hub (the creator never opens) -> Play tonight -> the versus card closes itself -> hold the pad and release.  2 taps before the pull, a dart lands.
//  (A also checks the crowd cut that sits over the pad never shows in match one: its first press would only skip it.)
//  B  ?firstdart=0: New career -> creator (That's me) -> hub -> Play tonight -> Tap to start on the versus card.  4 taps (this is what the test fails on without the change).
//  C  the creator is deferred, not lost: after match one the hub shows a 'Name your player' chip once; it opens the creator's edit mode; x retires it for good; a named player never sees it.
//  D  a player with a career, a played match or a thrown dart is not 'new': New career keeps the creator for them.
// Time: "to first dart" is page open -> release. The load screen (the game's own 9 s cap, not touched here) is shown separately as "title tappable", because it
// depends on the box. The 30 s budget is asserted when the title was tappable inside 15 s (a slow box can't say anything about the claim); the in-game part
// (title tappable -> release) always has its own limit. Nothing here contacts supabase.co: requests are aborted and Chromium uses a dead proxy.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = "window.supabase={createClient:function(){return{auth:{getSession:async function(){var m=window.__SMODE;if(m==='err')return{data:{session:null},error:{message:'boom'}};if(m==='null')return{data:{session:window.__SESS||null}};return{data:window.__SESS?{session:window.__SESS}:{}}},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(){return{select:function(){return{eq:function(){return{maybeSingle:async function(){return{data:window.__CLOUD?{data:window.__CLOUD,sv:5,updated_at:'x'}:null}}}}}},upsert:async function(r){window.__PUSHED=(window.__PUSHED||0)+1;window.__PUSHROW=r;return{}}}},rpc:async function(){return{data:{}}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
module.exports = async PART => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.json$/.test(u) ? 'application/json' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  let b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--proxy-server=http://127.0.0.1:9'] }); const fail = [], out = {};
  const ok = (c, m, d) => { if (!c) fail.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 300) : '')); };
  const VPS = [{ name: '390x844', w: 390, h: 844 }, { name: '360x640', w: 360, h: 640 }];
  const open = async (vp, qs) => {
    if (!b.isConnected()) b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--proxy-server=http://127.0.0.1:9'] });
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = [];
    p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) p._pe.push(e.message); });
    await p.route(/supabase\.co|googleapis|gstatic|youtube/, r => r.abort());
    await p.route(/jsdelivr/, r => { if (/supabase/.test(r.request().url())) return r.fulfill({ contentType: 'text/javascript', body: MOCK }); r.abort(); });
    p._t0 = Date.now(); await p.goto(base + qs, { timeout: 90000, waitUntil: 'commit' }); return { p, ctx };
  };
  const snap = p => p.evaluate(() => { const vis = e => { if (!e || e.hidden || e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
    const ld = document.getElementById('loading'), it = document.getElementById('intro'), pad = document.getElementById('pullPad');
    return { ld: !!ld && !ld.classList.contains('gone'), title: vis(document.getElementById('title')), creator: vis(document.getElementById('creator')), hub: vis(document.getElementById('hub')) && vis(document.getElementById('rbApp')), intro: !!it && it.classList.contains('show'),
      cut: (() => { const e = document.getElementById('bsCut'); return !!e && getComputedStyle(e).display !== 'none'; })(), s4i: (() => { const e = document.getElementById('s4Intro'); return e ? e.className : null; })(), busy: typeof S !== 'undefined' && S ? !!S.busy : null, can: typeof padCanPull === 'function' && typeof S !== 'undefined' && S ? (padCanPull() && !(S.noPullUntil && performance.now() < S.noPullUntil + 80)) : false, pad: pad && vis(pad) ? pad.textContent.trim() : null, darts: typeof S !== 'undefined' && S ? (S.throwsMade | 0) + ((S.log || []).length) : 0 }; }).catch(() => ({}));
  // a real touch tap on the element's centre, only when that element is what the finger would land on
  const tapSel = async (p, sel) => { const c = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return null; if (r.bottom > innerHeight || r.right > innerWidth || r.top < 0 || r.left < 0) return null;
      const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && (t === e || e.contains(t)) ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, sel).catch(() => null); if (!c) return false; await p.touchscreen.tap(c[0], c[1]); return true; };
  // the whole cold path. mode: 'run' counts taps until the dart leaves the hand
  const dump = p => p.evaluate(() => { const g = o => { try { return o(); } catch (e) { return 'ERR ' + e.message; } }; const b = document.querySelector('.s4hh-go'), W = window.__fd || {};
    const ev = g(() => { const e = typeof TOPS_LOG.events === 'function' ? TOPS_LOG.events() : TOPS_LOG.events; return (e || []).slice(-40).map(x => x.k || x.n || x.name || JSON.stringify(x).slice(0, 40)); });
    return { ev, clicks: W.clicks, btn: b ? { dis: b.disabled, same: b === W.btn, txt: b.textContent.trim().slice(0, 30), hh: b.dataset.hh } : null, btn0: W.btn0, s3live: g(() => { const v = TOPS_S3.view(); return v && !!v.live; }), career: g(() => !!career()), carLive: g(() => !!(career().circuit && career().circuit.live)), S: g(() => !!S), msgVis: g(() => !document.getElementById('msg').hidden), hubVis: g(() => !document.getElementById('hub').hidden), rb: g(() => getComputedStyle(document.getElementById('rbApp')).display), toast: g(() => (document.querySelector('#s4Toasts, .s4toast, #toast') || {}).textContent), nextOpp: g(() => !!career().next), t: Math.round(performance.now()) }; }).catch(e => 'dumpfail ' + e.message);
  const run = async (vp, qs) => {
    const { p, ctx } = await open(vp, qs); const r = { taps: [], creatorShown: false, tTitle: 0, tRelease: 0, landed: false }; const T = () => Date.now() - p._t0; let phase = 0, cdp = null;
    while (T() < 100000) {
      const s = await snap(p); if (phase === 2 && !r.d1 && s.hub && T() - r.tPlay > 4000) r.d1 = await dump(p);   // the Play tap did nothing 4 s on: what the page looked like (only when it happens)
      if (s.creator) r.creatorShown = true; if (s.cut) r.cutSeen = true;
      /* the OLD path only (?firstdart=0): the hub's portrait redraw can swallow the Play tap there (the very fault this feature removes; the d1 dump shows a replaced button and a click on nothing), so it is tapped
         again as a player would, at most 3 times, and noted, not counted as a step of the path. With the feature on a lost tap still fails the test. */
      if (phase === 2 && s.hub && !s.s4i && /firstdart=0/.test(qs) && T() - r.tPlay > 5000 && (r.retap | 0) < 3 && await p.evaluate(() => typeof S === 'undefined' || !S).catch(() => false)) { if (await tapSel(p, '.s4hh-go')) { r.retap = (r.retap | 0) + 1; r.tPlay = T(); } }
      if (phase === 0 && s.title && !s.ld) { if (await tapSel(p, '#btnNewCareer')) { r.tTitle = T(); r.taps.push('New career'); phase = 1; } }
      else if (phase === 1 && s.creator) { if (await tapSel(p, '#btnCreate')) r.taps.push("That's me"); }
      else if (phase === 1 && s.hub) { await p.evaluate(() => { window.__fd = { clicks: [] }; const b = document.querySelector('.s4hh-go'); window.__fd.btn = b; window.__fd.btn0 = b ? { dis: b.disabled, hh: b.dataset.hh } : null; document.addEventListener('click', e => { const t = e.target; window.__fd.clicks.push({ cls: String(t.className).slice(0, 30), hh: t.closest && t.closest('[data-hh]') ? t.closest('[data-hh]').dataset.hh : null, at: Math.round(performance.now()) }); }, true); }).catch(() => {}); if (await tapSel(p, '.s4hh-go')) { r.taps.push('Play tonight'); r.tPlay = T(); phase = 2; } }
      else if (phase === 2 && s.s4i) { r.cardSeen = r.cardSeen || T(); if (/ready/.test(s.s4i) && !/out/.test(s.s4i) && !r.cardTapped && /firstdart=0/.test(qs)) { if (await tapSel(p, '#s4Intro .go')) { r.taps.push('Tap to start'); r.cardTapped = true; } } else if (T() - r.cardSeen > 9000) { r.cardStuck = true; break; } }
      else if (phase === 2 && s.pad && /aim|hold here/i.test(s.pad) && !/ready|keep/i.test(s.pad) && s.busy === false && s.can && !s.intro && !s.s4i && !s.cut) {
        cdp = await ctx.newCDPSession(p); const pc = await p.evaluate(() => { const a = document.getElementById('pullPad').getBoundingClientRect(); return [a.x + a.width / 2, a.y + a.height / 2]; });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pc[0], y: pc[1] }] }); const tp0 = Date.now(); r.pulling = await p.waitForFunction(() => !!(S && S.pulling), null, { timeout: 6000 }).then(() => true).catch(() => false); r.pullStartMs = Date.now() - tp0; await p.waitForTimeout(450);   /* the pad may queue a press that lands in its short no-pull window (padtruth / PADQ), so the finger stays down until the pull starts */
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); r.tRelease = T(); phase = 3; r.padSeen = s.pad;
        r.landed = await p.waitForFunction(() => (S.throwsMade | 0) > 0 || (S.log || []).length > 0, null, { timeout: 15000 }).then(() => true).catch(() => false); break; }
      await p.waitForTimeout(60);
    }
    if (!r.landed) { r.diag = await snap(p).catch(() => null); r.d3 = await dump(p); }   // where the cold path stood when it gave up (a slow box vs a stuck pull)
    r.errs = p._pe.slice(0, 3); r.career = await p.evaluate(() => { try { return !!career(); } catch (e) { return null; } }); r.name = await p.evaluate(() => { try { return save.name; } catch (e) { return null; } });
    r.fd = await p.evaluate(() => window.TOPS_FIRSTDART); r.nudge = await p.evaluate(() => localStorage.getItem('tops_fd_nudge')); await ctx.close(); return r;
  };

  const ONLY = process.env.ONLY || PART;   // 'ab' = the cold path (A, B); 'c' = the chip and the keep-creator cases (C, D): two test files so each stays well inside CI's time cap
  if (ONLY === 'ab') for (const vp of VPS) {
    // B first (the old path): the kill switch
    const off = out['off_' + vp.name] = await run(vp, '?firstdart=0');
    ok(off.fd === false, vp.name + ' B: ?firstdart=0 turns the flag off', off.fd);
    ok(off.creatorShown, vp.name + ' B: kill switch: the creator screen is back', off);
    ok(off.taps.join('>') === "New career>That's me>Play tonight>Tap to start", vp.name + ' B: kill switch: the old 4 taps (the versus card needs its tap again)', off.taps);
    ok(off.landed && !off.errs.length, vp.name + ' B: a dart lands on the old path, no page errors', off);
    // A: default on
    const on = out['on_' + vp.name] = await run(vp, '');
    ok(on.fd === true, vp.name + ' A: default ON (no parameter)', on.fd);
    ok(!on.creatorShown, vp.name + ' A: the creator never opens for a new player', on);
    ok(on.taps.join('>') === 'New career>Play tonight', vp.name + ' A: 2 taps before the pull (New career, Play tonight), the versus card closes itself', on.taps);
    ok(!on.cardStuck, vp.name + ' A: the versus card did not wait for a tap', on);
    ok(!on.cutSeen, vp.name + ' A: no crowd cut over the pull pad in match one', on);
    ok(on.taps.length < off.taps.length, vp.name + ' A: fewer taps than ?firstdart=0', [on.taps.length, off.taps.length]);
    ok(on.career === true && on.name === 'You', vp.name + ' A: the career exists with the creator defaults (name You)', { career: on.career, name: on.name });
    ok(on.landed, vp.name + ' A: the pull started and a dart landed', on);   /* S.pulling itself can lag on a slow CI box while the press is queued by the pad; the dart landing is the proof */
    ok(!on.errs.length, vp.name + ' A: no page errors', on.errs);
    ok(on.nudge === '1', vp.name + ' A: the deferred-creator chip is due after match one', on.nudge);
    const inGame = on.tRelease - on.tTitle; on.inGameS = +(inGame / 1000).toFixed(1); on.openToDartS = +(on.tRelease / 1000).toFixed(1); on.titleTappableS = +(on.tTitle / 1000).toFixed(1); off.openToDartS = +(off.tRelease / 1000).toFixed(1); off.titleTappableS = +(off.tTitle / 1000).toFixed(1); off.inGameS = +((off.tRelease - off.tTitle) / 1000).toFixed(1);
    if (on.tTitle <= 15000) ok(inGame <= 20000, vp.name + ' A: title tappable -> dart leaves the hand within 20 s', on.inGameS); else ok(inGame <= 45000, vp.name + ' A: slow box (title tappable after 15 s): title tappable -> dart within 45 s', on.inGameS);
    if (on.tTitle <= 15000) ok(on.tRelease <= 30000, vp.name + ' A: page open -> first dart within 30 s', on.openToDartS); else out['skip30_' + vp.name] = 'title tappable at ' + on.titleTappableS + ' s (slow box): 30 s not asserted';
  }

  // C the deferred creator, D the fresh() matrix (390 wide: the chip's place is the same at 360, checked on the rects)
  const doD = ONLY === 'd';   // 'd' = the fresh() fail-closed matrix, the partial-skip cases and the account-save check (390 only); 'c' = the chip
  if (ONLY !== 'ab') for (const vp of (doD ? [VPS[0]] : VPS)) {
    const { p, ctx } = await open(vp, ''); const c = out['chip_' + vp.name] = {};
    await p.waitForFunction(() => { const t = document.getElementById('title'), l = document.getElementById('loading'); return t && !t.hidden && l && l.classList.contains('gone'); }, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500);
    await p.waitForFunction(() => window.TOPS_FIRSTDART_API && window.TOPS_S4SAVE && window.NET, null, { timeout: 30000 }).catch(() => {});
    c.coldNew = await p.evaluate(() => window.TOPS_FIRSTDART_API ? TOPS_FIRSTDART_API.fresh() : null); ok(c.coldNew === true, vp.name + ' D: a cold guest counts as new', c.coldNew);
    if (doD && vp.w === 390) { c.cloud = await p.evaluate(() => { const f = () => TOPS_FIRSTDART_API.fresh(), o = { guest: f() }; const sv = { user: NET.user, late: NET.pullLate, fail: NET.pullFailed };
        NET.pullLate = 1; o.pullLate = f(); NET.pullLate = sv.late; NET.pullFailed = 1; o.pullFailed = f(); NET.pullFailed = sv.fail;
        NET.user = { id: '11111111-1111-1111-1111-111111111111' }; o.signedInNotReady = f(); NET.user = sv.user;
        localStorage.setItem('sb-test-auth-token', '{"x":1}'); o.storedSession = f(); o.authPending = f(); localStorage.removeItem('sb-test-auth-token'); o.after = f();
        // fail closed: no NET, no save layer, a stale account uid or a slot that is not the guest's, an archive / broken stand-in
        const nn = window.NET; window.NET = undefined; try { o.netMissing = f(); } finally { window.NET = nn; }
        const ss = window.TOPS_S4SAVE, mk = ov => ({ state: () => Object.assign({}, ss.state(), ov), ready: ss.ready, active: ss.active });
        window.TOPS_S4SAVE = undefined; try { o.saveMissing = f(); } finally { window.TOPS_S4SAVE = ss; }
        window.TOPS_S4SAVE = mk({ uid: '99999999-9999-9999-9999-999999999999' }); try { o.staleUid = f(); } finally { window.TOPS_S4SAVE = ss; }
        window.TOPS_S4SAVE = mk({ who: '99999999-9999-9999-9999-999999999999' }); try { o.notGuestSlot = f(); } finally { window.TOPS_S4SAVE = ss; }
        window.TOPS_S4SAVE = mk({ archive: true }); try { o.archive = f(); } finally { window.TOPS_S4SAVE = ss; }
        window.TOPS_S4SAVE = { state: () => ({ broken: true }), active: () => false }; try { o.broken = f(); } finally { window.TOPS_S4SAVE = ss; }
        // only a true guest skips: a signed-in user never does, ready and uid-matching included, nor does a stale uid under a signed-in user, nor an OAuth return in the URL
        const U = '22222222-2222-2222-2222-222222222222', un = window.NET.user;
        const sg = (uid, who) => ({ state: () => Object.assign({}, ss.state(), { uid, who }), ready: () => true, active: () => true });
        window.NET.user = { id: U }; window.TOPS_S4SAVE = sg(U, U); try { o.signedInReadyMatching = f(); } finally { window.TOPS_S4SAVE = ss; }
        window.TOPS_S4SAVE = sg('99999999-9999-9999-9999-999999999999', U); try { o.signedInStaleUid = f(); } finally { window.TOPS_S4SAVE = ss; window.NET.user = un; }
        const h0 = location.hash; try { for (const h of ['#access_token=abc&token_type=bearer', '#refresh_token=r', '#error=access_denied']) { history.replaceState(null, '', location.pathname + location.search + h); (o.oauth = o.oauth || []).push(f()); } } finally { history.replaceState(null, '', location.pathname + location.search + h0); }
        o.restored = f(); return o; });
      ok(c.cloud.signedInReadyMatching === false && c.cloud.signedInStaleUid === false && c.cloud.oauth.length === 3 && c.cloud.oauth.every(v => v === false), vp.name + ' D: a signed-in user never skips (ready and uid-matching included; stale uid too), nor does an OAuth return in the URL', c.cloud);
      ok(c.cloud.netMissing === false && c.cloud.saveMissing === false && c.cloud.staleUid === false && c.cloud.notGuestSlot === false && c.cloud.archive === false && c.cloud.broken === false && c.cloud.authPending === false && c.cloud.restored === true, vp.name + ' D: fresh() fails closed: NET missing, save layer missing, stale account uid, a slot that is not the guest\'s, archive or broken save layer, pending auth', c.cloud);
      ok(c.cloud.guest === true && c.cloud.after === true && c.cloud.pullLate === false && c.cloud.pullFailed === false && c.cloud.signedInNotReady === false && c.cloud.storedSession === false, vp.name + ' D: signed in and not ready, a late or failed cloud read, or an unresolved stored session is never treated as brand-new; guests are', c.cloud);
      // and the click itself: with a late read the creator opens (nothing is skipped, no career is made)
      await p.evaluate(() => { NET.pullLate = 1; }); for (let i = 0; i < 20 && !(await tapSel(p, '#btnNewCareer')); i++) await p.waitForTimeout(300); await p.waitForTimeout(1500);
      c.lateTap = await p.evaluate(() => ({ creator: !document.getElementById('creator').hidden, career: !!career() })); ok(c.lateTap.creator && !c.lateTap.career, vp.name + ' D: New career with a late cloud read opens the creator and makes no career', c.lateTap);
      await p.evaluate(() => { NET.pullLate = 0; });
      // skipCreator and a half-made career, and the click being synchronous (so no cloud response can interleave between the click and the career existing)
      const reset = async () => { await p.waitForTimeout(1800); await p.evaluate(() => { save.career = null; save.matches = 0; save.totThrows = 0; save.darts = 0; localStorage.removeItem('tops_fd_nudge'); localStorage.removeItem('tops_fd_nudge_for'); showTitle(); }); await p.waitForTimeout(600); };
      const clickNew = () => p.evaluate(() => { window.__fdSC = 0; if (!window.__fdSCw) { const o = window.showCreator; window.showCreator = function () { window.__fdSC++; return o.apply(this, arguments); }; window.__fdSCw = o; }
        document.getElementById('btnNewCareer').click(); return { career: !!career(), sc: window.__fdSC, creator: !document.getElementById('creator').hidden }; });
      c.syncSkip = await clickNew(); ok(c.syncSkip.career && c.syncSkip.sc === 0, vp.name + ' D: New career creates the career synchronously inside the click (nothing can interleave), no creator', c.syncSkip); await reset();
      await p.evaluate(() => { const o = window.newCareer; window.__ncO = o; window.newCareer = function () { o.apply(this, arguments); throw new Error('after'); }; });
      c.ncThrow = await clickNew(); await p.evaluate(() => { window.newCareer = window.__ncO; });
      ok(c.ncThrow.career && c.ncThrow.sc === 0 && !c.ncThrow.creator, vp.name + ' D: newCareer() throwing after the career exists leaves it, and opens no creator over it', c.ncThrow); await reset();
      await p.evaluate(() => { const o = window.showMsg; window.__smO = o; window.showMsg = function () { throw new Error('msg'); }; });
      c.smThrow = await clickNew(); await p.evaluate(() => { window.showMsg = window.__smO; });
      ok(c.smThrow.career && c.smThrow.sc === 0 && !c.smThrow.creator, vp.name + ' D: showMsg() throwing after persist() leaves the career, and opens no creator over it', c.smThrow); await reset();
      await p.evaluate(() => { const o = window.newCareer; window.__ncO = o; window.newCareer = function () { throw new Error('before'); }; });
      c.ncBefore = await clickNew(); await p.evaluate(() => { window.newCareer = window.__ncO; });
      ok(!c.ncBefore.career && c.ncBefore.sc === 1, vp.name + ' D: newCareer() throwing before any career exists falls back to the creator', c.ncBefore); await reset();
      // the intro auto-close stops once the match is abandoned (Quit clears S), finished, or the card is gone
      c.live = await p.evaluate(() => { const e = document.createElement('div'); document.body.appendChild(e); const L = TOPS_FIRSTDART_API._introLive, s0 = S, o = {}; try { S = { fastIntro: 1, done: false }; o.live = L(e); { const I = window.TOPS_INTROLEN, sh = I && I.shortened; if (I) { I.shortened = () => true; try { o.routine = L(e); } finally { I.shortened = sh; } } else o.routine = false; } S = { fastIntro: 1, done: true }; o.done = L(e); S = null; o.quit = L(e); S = { fastIntro: 1, done: false }; e.remove(); o.gone = L(e); } finally { S = s0; e.remove(); } return o; });
      ok(c.live.live === true && c.live.routine === false && c.live.done === false && c.live.quit === false && c.live.gone === false, vp.name + ' D: the card auto-close stops after Quit (S cleared), after the match is done, and when the card is gone', c.live);
      await p.evaluate(() => { localStorage.setItem('doubleout_s4:11111111-1111-1111-1111-111111111111', 'ACCOUNT-SAVE-SEED'); showTitle(); }); await p.waitForTimeout(800); }
    c.model0 = await p.evaluate(() => ({ me: window.TOPS_TRME && TOPS_TRME(), model: save.look && save.look.model || null }));
    for (let i = 0; i < 20 && !(await tapSel(p, '#btnNewCareer')); i++) await p.waitForTimeout(300);
    await p.waitForFunction(() => { const h = document.getElementById('hub'); return h && !h.hidden && typeof career === 'function' && career(); }, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1500);
    if (doD) { c.acct = await p.evaluate(() => ({ seed: localStorage.getItem('doubleout_s4:11111111-1111-1111-1111-111111111111'), career: !!career(), who: TOPS_S4SAVE.state().who, nw: localStorage.getItem('tops_fd_nudge_for'), nk: localStorage.getItem('tops_fd_nudge') }));
      ok(c.acct.seed === 'ACCOUNT-SAVE-SEED' && c.acct.career && c.acct.who === 'guest' && c.acct.nw === 'guest' && c.acct.nk === '1', vp.name + ' D: skipping the creator leaves an account save untouched, the career is the guest\'s, and the chip is made for that owner', c.acct);
      // a late cloud response after the click: with the career made, fresh() is false for good (a second New career can never skip over it)
      c.late = await p.evaluate(() => { const o = {}; NET.pullLate = 1; o.late = TOPS_FIRSTDART_API.fresh(); NET.pullLate = 0; o.career = TOPS_FIRSTDART_API.fresh(); return o; }); ok(c.late.late === false && c.late.career === false, vp.name + ' D: after the skip, a late cloud response or the existing career never counts as new', c.late); }
    if (doD) { ok(!p._pe.length, vp.name + ' D: no page errors', p._pe.slice(0, 2)); await ctx.close(); continue; }
    c.before = await p.evaluate(() => !!document.getElementById('fdNudge') && document.getElementById('fdNudge').classList.contains('on')); ok(!c.before, vp.name + ' C: no chip before match one', c);
    await p.evaluate(() => { save.matches = 1; persist(); });   // match one is done (the real match's own save does this; played for real in A)
    await p.waitForTimeout(2200);   // two chip checks (700 ms each); the game may put its own card sheet over the hub after a match
    c.sheet = await p.evaluate(() => !!document.getElementById('tcWelLater')); if (c.sheet) { await p.waitForFunction(() => { const e = document.getElementById('fdNudge'); return !e || !e.classList.contains('on'); }, null, { timeout: 8000 }).catch(() => {}); c.onUnderSheet = await p.evaluate(() => document.getElementById('fdNudge') && document.getElementById('fdNudge').classList.contains('on')); ok(!c.onUnderSheet, vp.name + ' C: the chip stays away while the game\'s own card sheet is over the hub', c.onUnderSheet); ok(await tapSel(p, '#tcWelLater'), vp.name + ' C: the card sheet\'s Later is tappable'); }
    /* on a slow box the card sheet (or a late notice) opens after the look above and rightly keeps the chip away: put it off when it comes, as a player would, for up to 45 s */
    for (let i = 0; i < 90; i++) { const s = await p.evaluate(() => { const e = document.getElementById('fdNudge'); return e && e.classList.contains('on') ? 'on' : document.getElementById('tcWelLater') ? 'sheet' : ''; }); if (s === 'on') break; if (s === 'sheet') { c.lateSheet = true; await tapSel(p, '#tcWelLater'); } await p.waitForTimeout(500); }
    if (!(await p.evaluate(() => !!document.getElementById('fdNudge')))) { ok(false, vp.name + ' C: the chip was never built', await p.evaluate(() => ({ due: localStorage.getItem('tops_fd_nudge'), m: save.matches, name: save.name, hub: !document.getElementById('hub').hidden, app: !document.getElementById('rbApp').hidden, hold: !!window.__pyHold, over: [...document.querySelectorAll('.s4py, #s4Toasts > *, #achToasts > *, #s4Moment, .tc-sheet, .tc-poster, .tcpk, .tc-scrim')].map(e => e.id + '.' + e.className).slice(0, 6), S: !!S }))); await ctx.close(); continue; }
    c.rect = await p.evaluate(() => { const e = document.getElementById('fdNudge'); if (!e || !e.classList.contains('on')) return null; const r = e.getBoundingClientRect(), g = e.querySelector('.go').getBoundingClientRect(), x = e.querySelector('.x').getBoundingClientRect(); const hd = document.querySelector('#rbApp .rb-hd'); const hb = hd ? hd.getBoundingClientRect().bottom : 0; return { l: r.left, t: r.top, r: r.right, b: r.bottom, goH: g.height, xW: x.width, xH: x.height, hdBottom: hb, vw: innerWidth, label: e.textContent.trim() }; });
    ok(c.rect && c.rect.label.startsWith('Name your player'), vp.name + ' C: the chip shows on the hub after match one', c.rect);
    if (!c.rect) c.layout = await p.evaluate(() => { const o = {}; ['#rbApp .rb-hd', '#rbApp .s4hh-tn', '#rbApp .s4hh-go', '#rbApp .hs-prep', '#rbApp .s4hh-strip', '#rbApp [data-hh=renovate]', '.s4hh-pl', '#fdNudge'].forEach(s => { const n = document.querySelector(s); if (n) { const r = n.getBoundingClientRect(); o[s] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; } }); o.vh = innerHeight; const e = document.getElementById('fdNudge'); if (e) { const r = e.getBoundingClientRect(); o.under = [[.5, .5], [.04, .12], [.96, .12], [.04, .88], [.96, .88]].map(([fx, fy]) => document.elementsFromPoint(r.left + r.width * fx, r.top + r.height * fy).filter(n => !e.contains(n)).slice(0, 2).map(n => n.tagName + '.' + String(n.className).slice(0, 18))); } return o; });
    c.over = await p.evaluate(() => { const e = document.getElementById('fdNudge'); if (!e) return null; const a = e.getBoundingClientRect(), hit = {}; ['#rbApp .s4hh-tn', '#rbApp .s4hh-go', '#rbApp .hs-prep', '#rbApp [data-hh="renovate"]', '#rbApp .s4hh-strip', '#rbApp .s4ld', '#rbApp .s4oh'].forEach(s => { const n = document.querySelector(s); if (!n) return; const r = n.getBoundingClientRect(); if (r.width > 0 && !(a.right <= r.left || a.left >= r.right || a.bottom <= r.top || a.top >= r.bottom)) hit[s] = [Math.round(r.top), Math.round(r.bottom)]; }); return { hit, chip: [Math.round(a.top), Math.round(a.bottom)] }; });
    ok(c.over && !Object.keys(c.over.hit).length, vp.name + ' C: the chip overlaps no part of the Play tonight card, the Play button or the strips under it', c.over);
    c.geo = await p.evaluate(() => { const e = document.getElementById('fdNudge'); if (!e) return null; const a = e.getBoundingClientRect(); return { left: Math.round(a.left), right: Math.round(a.right), vw: innerWidth, pl: (() => { const i = document.querySelector('.s4hh-pl'); return i ? Math.round(i.getBoundingClientRect().left) : null; })() }; });
    ok(c.geo && c.geo.left >= c.geo.vw * .4 && c.geo.right <= c.geo.vw - 8, vp.name + ' C: the chip sits bottom-right, clear of the player (who stands bottom-left)', c.geo);
    c.sfx = await p.evaluate(() => !!(window.sfxClap && window.sfxClap.__fd)); ok(c.sfx, vp.name + ' C: the crowd-cut sound guard is installed', c.sfx);
    // the payoff moment and the toast queue go first: with one up the chip steps aside, and it comes back after
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'fdTestToast'; d.className = 's4py'; d.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px'; document.body.appendChild(d); }); await p.waitForTimeout(1600);
    c.duringPayoff = await p.evaluate(() => document.getElementById('fdNudge').classList.contains('on')); ok(!c.duringPayoff, vp.name + ' C: the chip steps aside while a payoff moment is up', c.duringPayoff);
    await p.evaluate(() => document.getElementById('fdTestToast').remove()); await p.waitForFunction(() => document.getElementById('fdNudge').classList.contains('on'), null, { timeout: 8000 }).catch(() => {});
    c.afterPayoff = await p.evaluate(() => document.getElementById('fdNudge').classList.contains('on')); ok(c.afterPayoff, vp.name + ' C: the chip comes back after it', c.afterPayoff);
    if (c.rect) { ok(c.rect.l >= 0 && c.rect.r <= c.rect.vw, vp.name + ' C: the chip is inside the screen', c.rect); ok(c.rect.goH >= 44 && c.rect.xW >= 44 && c.rect.xH >= 44, vp.name + ' C: tap targets are 44 px or more', c.rect); ok(c.rect.t >= c.rect.hdBottom - 1, vp.name + ' C: the chip sits below the hub header', c.rect); }
    if (vp.w === 390) {
      ok(await tapSel(p, '#fdNudge .go'), vp.name + ' C: the chip is tappable');
      await p.waitForFunction(() => { const e = document.getElementById('creator'); return e && !e.hidden; }, null, { timeout: 8000 }).catch(() => {});
      c.edit = await p.evaluate(() => ({ creator: !document.getElementById('creator').hidden, back: !document.getElementById('btnCreatorBack').hidden, title: document.getElementById('cxTitle').textContent, nudge: localStorage.getItem('tops_fd_nudge'), chip: !!document.getElementById('fdNudge') && document.getElementById('fdNudge').classList.contains('on'), has: !!document.getElementById('fdNudge') }));
      ok(c.edit.creator && c.edit.back && /Edit your look/.test(c.edit.title), vp.name + ' C: the chip opens the creator in edit mode', c.edit); ok(c.edit.nudge === '0' && !c.edit.chip, vp.name + ' C: opening it retires the chip', c.edit);
      await p.evaluate(() => { document.getElementById('cName').value = 'Hayden'; document.getElementById('btnCreate').click(); }); await p.waitForTimeout(1200);
      c.after = await p.evaluate(() => ({ name: save.name, career: !!career(), hub: !document.getElementById('hub').hidden, chip: !!document.getElementById('fdNudge') && document.getElementById('fdNudge').classList.contains('on') }));
      c.model1 = await p.evaluate(() => ({ me: window.TOPS_TRME && TOPS_TRME(), model: save.look && save.look.model || null, vme: save.vlook && save.vlook.me || null })); ok(c.model1.me === c.model0.me && c.model1.model === c.model0.model, vp.name + ' C: renaming through the chip never changes the player model', [c.model0, c.model1]);
      ok(c.after.name === 'Hayden' && c.after.career && c.after.hub && !c.after.chip, vp.name + ' C: Save keeps the career, names the player and returns to the hub', c.after);
      await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => window.TOPS_BOOTEND, null, { timeout: 40000 }).catch(() => {}); await p.waitForTimeout(2500);
      c.reload = await p.evaluate(() => ({ nudge: localStorage.getItem('tops_fd_nudge'), chip: !!document.getElementById('fdNudge') && document.getElementById('fdNudge').classList.contains('on') })); ok(c.reload.nudge === '0' && !c.reload.chip, vp.name + ' C: retired for good after a reload', c.reload);
      // D a player with a career, a played match or a thrown dart keeps the creator (each condition on its own, on a save with the career taken out)
      await p.waitForFunction(() => window.TOPS_FIRSTDART_API && window.save, null, { timeout: 30000 }).catch(() => {});
      c.keep = await p.evaluate(() => { const f = () => TOPS_FIRSTDART_API.fresh(), keep = { career: save.career, matches: save.matches, totThrows: save.totThrows, darts: save.darts }, o = {}; o.withCareer = f(); save.career = null; save.matches = 0; save.totThrows = 0; save.darts = 0; o.clean = f();
        save.totThrows = 3; o.thrown = f(); save.totThrows = 0; save.matches = 2; o.played = f(); save.matches = 0; save.darts = 5; o.darts = f(); save.darts = 0; Object.assign(save, keep); return o; });
      ok(c.keep.withCareer === false && c.keep.clean === true && c.keep.thrown === false && c.keep.played === false && c.keep.darts === false, vp.name + ' D: a career, a played match or a thrown dart means the creator stays', c.keep);
      c.nc = await p.evaluate(() => { localStorage.setItem('tops_fd_nudge', '1'); try { newCareer(); } catch (e) {} return localStorage.getItem('tops_fd_nudge'); }); ok(c.nc === '0', vp.name + ' D: another career starting (the game\'s own newCareer) retires the chip made for the old one', c.nc);
    } else {
      ok(await tapSel(p, '#fdNudge .x'), vp.name + ' C: the x is tappable'); await p.waitForTimeout(300);
      c.x = await p.evaluate(() => ({ nudge: localStorage.getItem('tops_fd_nudge'), chip: !!document.getElementById('fdNudge') && document.getElementById('fdNudge').classList.contains('on'), has: !!document.getElementById('fdNudge'), hubVis: !document.getElementById('hub').hidden, cr: !document.getElementById('creator').hidden, load: performance.now() | 0 })); ok(c.x.nudge === '0' && !c.x.chip, vp.name + ' C: x retires the chip', c.x);
    }
    ok(!p._pe.length, vp.name + ' C: no page errors', p._pe.slice(0, 2)); await ctx.close();
  }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS firstdart');
};
