// First 30 s (Builder, 11 Dec): two flags, both ON by default.  usage: node tests/s4-first30.js [dir]
//  ?gboot (DEFAULT ON, ?gboot=0 kills it, sticky for the tab)  no session + no OAuth hash + no authSeen: straight on as a guest (no login splash); a 4 s race on the sign-in library; a stored session / hash / authSeen keep the normal path
//  ?fastintro (DEFAULT ON, ?fastintro=0 kills it)  match 1 only (new player, tier 0): intro card hidden at ~1.25 s (fade .25 s), start at ~1.5 s (was 3.0 s and 3.4 s)
// Nothing here contacts supabase.co: every supabase.co request is aborted and the sign-in library is a local mock (or held back, for the hang case).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = "window.supabase={createClient:function(){return{auth:{getSession:async function(){return{data:window.__SESS?{session:window.__SESS}:{}}},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(){return{select:function(){return{eq:function(){return{maybeSingle:async function(){return{data:null}}}}}},upsert:async function(){return{}}}},rpc:async function(){return{data:{}}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.json$/.test(u) ? 'application/json' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const launch = () => chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }); let b = await launch(); const fail = [], out = {}; let sbHits = 0;
  const ok = (c, m, d) => { if (!c) fail.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 300) : '')); };
  // mode: 'mock' (library answers at once), 'hang' (library request is held), 'down'
  const open = async (qs, o = {}) => {
    if (!b.isConnected()) b = await launch();   /* a shared box can lose the browser; start another */
    const ctx = await b.newContext({ viewport: o.vp || { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p._libAt = 0;
    p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) p._pe.push(e.message); });
    p.on('requestfinished', rq => { if (/supabase\.co/.test(rq.url())) sbHits++; });
    await p.addInitScript(([init, sess]) => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); if (init) for (const k in init) localStorage.setItem(k, init[k]); if (sess) window.__SESS = sess; } catch (e) {} }, [o.ls || null, o.sess || null]);
    await p.route(/supabase\.co/, r => r.abort());
    await p.route(/jsdelivr/, async r => { if (!/supabase/.test(r.request().url())) return r.abort(); p._libAt = Date.now(); if (o.mode === 'hang') { await new Promise(x => setTimeout(x, 25000)); return r.abort().catch(() => {}); } if (o.mode === 'down') return r.abort(); r.fulfill({ contentType: 'text/javascript', body: MOCK }); });
    await p.route(/googleapis|gstatic|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' }); return { p, ctx };
  };
  const state = p => p.evaluate(() => { const v = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none'; const t = document.getElementById('title'), hub = document.getElementById('hub'), app = document.getElementById('rbApp'); return { end: window.TOPS_BOOTEND || 0, gb: window.TOPS_GBOOT === true, used: window.TOPS_GBOOT_USED || null, gms: window.TOPS_GBOOT_MS || 0, login: v(document.getElementById('login')), title: v(t), hub: v(hub), app: !!app && !app.hidden, authSeen: typeof save !== 'undefined' && !!save.authSeen, fi: window.TOPS_FASTINTRO === true }; });
  const booted = (p, ms) => p.waitForFunction(() => window.TOPS_BOOTEND, null, { timeout: ms || 60000 }).catch(() => {});
  const ONLY = process.env.ONLY || '';   /* ONLY=b runs the timing part alone */
  if (ONLY !== 'b') {
  // ---- flag off: the login splash shows, nothing new runs
  { const { p, ctx } = await open('?gboot=0&fastintro=0', { mode: 'mock' }); await booted(p); await p.waitForTimeout(600); const s = out.off = await state(p);
    ok(!s.gb && !s.fi && !s.used, 'kill switches: ?gboot=0&fastintro=0 turn both off', s); ok(s.login && !s.title, 'kill switch: login splash shows on a first open with no session', s); ok(!s.authSeen, 'off: authSeen not set behind the player', s); await p.reload({ waitUntil: 'commit' }); await booted(p); await p.waitForTimeout(600); const s2 = await state(p); ok(!s2.gb && !s2.fi && s2.login, 'kill switch is sticky for the tab (reload without the param stays off)', s2); ok(!p._pe.length, 'off: page errors', p._pe.slice(0, 2)); await ctx.close(); }
  // ---- A on, no session, library answers: guest, no splash
  { const { p, ctx } = await open('', { mode: 'mock' }); await booted(p); await p.waitForTimeout(600); const s = out.aNo = await state(p);
    ok(s.gb && s.used === 'nosession', 'A: no session goes on as a guest', s); ok(!s.login, 'A: no login splash', s); ok(s.title || s.hub || s.app, 'A: a title/hub is showing', s); ok(s.authSeen, 'A: guest path saved authSeen (as Guest does)', s);
    // sign in stays reachable: the login card still opens on request
    const si = await p.evaluate(() => { try { (window.TOPS_USERNAV || (f => f()))(() => showLogin()); const l = document.getElementById('login'); return { open: !!l && !l.hidden, google: !!document.getElementById('btnGoogle') }; } catch (e) { return { err: String(e) }; } }); ok(si.open && si.google, 'A: Sign in is still reachable (login card opens, Google button there)', si);
    ok(!p._pe.length, 'A: page errors', p._pe.slice(0, 2)); await ctx.close(); }
  // ---- A on, a stored session: the normal path (no auto guest)
  { const { p, ctx } = await open('', { mode: 'mock', ls: { 'sb-test-auth-token': '{"x":1}' }, sess: { user: { id: 'u1', email: 'a@b.c', user_metadata: { name: 'Test' } } } }); await booted(p); await p.waitForTimeout(800); const s = out.aSess = await state(p);
    ok(s.gb && !s.used, 'A+session: no auto guest', s); const u = await p.evaluate(() => window.NET && NET.user && NET.user.id); ok(u === 'u1', 'A+session: signed in through the normal path', u); await ctx.close(); }
  // ---- A on, stored session key but the library hangs: still no auto guest (never guest over a stored session)
  { const { p, ctx } = await open('', { mode: 'down', ls: { 'sb-test-auth-token': '{"x":1}' } }); await booted(p); await p.waitForTimeout(600); const s = out.aSessDown = await state(p);
    ok(s.gb && !s.used, 'A+stored session, library down: no auto guest', s); ok(s.login, 'A+stored session, library down: the normal offline login shows', s); await ctx.close(); }
  // ---- A on, OAuth hash: the normal path
  { const { p, ctx } = await open('#access_token=abc&refresh_token=def', { mode: 'mock' }); await booted(p); await p.waitForTimeout(600); const s = out.aHash = await state(p);
    ok(s.gb && !s.used, 'A+hash: no auto guest', s); ok(s.login, 'A+hash: normal path (no session answered, so the login shows)', s); await ctx.close(); }
  // ---- A on, authSeen already saved: the normal path
  { const { p, ctx } = await open('', { mode: 'mock' }); await p.waitForFunction(() => typeof save !== 'undefined' && typeof persist === 'function', null, { timeout: 120000 }); await p.evaluate(() => { save.authSeen = true; persist(); }); await p.reload({ waitUntil: 'commit' }); await booted(p); await p.waitForTimeout(600); const s = out.aSeen = await state(p);
    ok(s.gb && !s.used && s.login, 'A+authSeen: normal path (login shows)', s); await ctx.close(); }
  // ---- A on, sign-in library held back: the title inside about 5 s of the request
  { const { p, ctx } = await open('', { mode: 'hang' }); for (let i = 0; i < 240 && !p._libAt; i++) await p.waitForTimeout(500); await booted(p, 90000); await p.waitForTimeout(500); const s = out.aHang = await state(p); const dt = s.gms; out.aHangMs = dt;
    ok(!s.used, 'A hang: no auto guest (a hung library is not proof of no session)', s); ok(s.login && !s.title, 'A hang: login screen shows, no guest title', s); const f = await p.evaluate(() => window.TOPS_GBOOT_FALL || null); ok(f === 'hung', 'A hang: race timed out and fell through', f); const lt = await p.evaluate(() => { const l = document.getElementById('loginStatus'); return l ? l.textContent : ''; }); ok(/reach the server/i.test(lt), 'A hang: Can\u2019t reach the server shown', lt); await ctx.close(); }
  // ---- A on, no session, library down (load error): no auto guest, login with Can't reach the server
  { const { p, ctx } = await open('', { mode: 'down' }); await booted(p); await p.waitForTimeout(600); const s = out.aErr = await state(p);
    ok(s.gb && !s.used, 'A err: no auto guest', s); ok(s.login && !s.title, 'A err: login screen shows, no guest title', s); const lt = await p.evaluate(() => { const l = document.getElementById('loginStatus'); return l ? l.textContent : ''; }); ok(/reach the server/i.test(lt), 'A err: Can\u2019t reach the server shown', lt); await ctx.close(); }
  }

  // ---- C: a returning player boots identically with the flags on (default) and off (?gboot=0&fastintro=0)
  if (ONLY !== 'b') {
    const seq = async (qs, prog, authSeen) => {
      const { p, ctx } = await open(qs, { mode: 'mock' });
      await p.waitForFunction(() => typeof save !== 'undefined' && typeof persist === 'function', null, { timeout: 120000 });
      await p.evaluate(([pr, a]) => { save.name = 'Hayden'; save.totThrows = pr; save.matches = 3; save.darts = pr; if (a) save.authSeen = true; else delete save.authSeen; /* the first boot of this page (flag on, empty save) may already have set it: seed the exact save */ persist(); }, [prog, authSeen]);
      await p.addInitScript(() => { window.__seq = []; const f = () => { const v = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none'; const k = ['login', 'title', 'hub'].map(i => v(document.getElementById(i)) ? i[0] : '-').join(''); const q = window.__seq; if (q[q.length - 1] !== k) q.push(k); }; setInterval(f, 40); });
      await p.reload({ waitUntil: 'commit' }); await booted(p); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => ({ seq: window.__seq, used: window.TOPS_GBOOT_USED || null, fall: window.TOPS_GBOOT_FALL || null, authSeen: !!save.authSeen, name: save.name, totThrows: save.totThrows })); r.pe = p._pe.slice(0, 2); await ctx.close(); return r; };
    for (const [label, a] of [['returning guest (authSeen)', true], ['legacy save with progress, no authSeen', false]]) {
      const on = await seq('', 40, a), off = await seq('?gboot=0&fastintro=0', 40, a); out['ret_' + a] = { on, off };
      ok(JSON.stringify(on.seq) === JSON.stringify(off.seq), label + ': boot screen sequence identical flags on vs off', { on: on.seq, off: off.seq });
      ok(!on.used && !on.fall, label + ': gboot never touched it', on); ok(on.authSeen === a, label + ': authSeen not changed by boot', on); ok(on.name === 'Hayden' && on.totThrows === 40, label + ': save untouched', on); ok(!on.pe.length, label + ': page errors', on.pe);
    }
  }
  console.log('boot checks done', fail.length ? fail : 'ok');
  // ---- B: match 1 timings (flag on), match 2 normal, flag off normal
  const timing = async (qs, totThrows) => { for (let k = 0; ; k++) { try { return await timing1(qs, totThrows); } catch (e) { if (k >= 4) throw e; try { await b.close(); } catch (_) {} b = await launch(); console.log('retry after', String(e.message).split('\n')[0]); } } };
  const timing1 = async (qs, totThrows) => {
    const { p, ctx } = await open(qs, { mode: 'mock', ls: { tops_s3_welcome: '1' } });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 150000 }); await p.waitForTimeout(1200);
    await p.evaluate(n => { window.__T = { show: 0, hide: 0, start: 0, opAtStart: -1, delays: [] }; { const bm = beginMatch, st = window.setTimeout; beginMatch = function () { const rec = []; window.setTimeout = function (f, d) { rec.push(d); return st.apply(this, arguments); }; try { return bm.apply(this, arguments); } finally { window.setTimeout = st; __T.delays = rec; } }; } const el = document.getElementById('intro'); new MutationObserver(() => { const on = el.classList.contains('show'); const t = performance.now(); if (on && !__T.show) __T.show = t; else if (!on && __T.show && !__T.hide) __T.hide = t; }).observe(el, { attributes: true, attributeFilter: ['class'] });
      const poll = () => { if (!__T.start && typeof S !== 'undefined' && S && !S.done && S.bull && !S.busy) { __T.start = performance.now(); __T.opAtStart = +getComputedStyle(el).opacity; } if (!__T.start) requestAnimationFrame(poll); }; requestAnimationFrame(poll);
      save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = n; persist(); document.getElementById('login').hidden = true; playNext(); }, totThrows);
    for (let i = 0; i < 120 && !(await p.evaluate(() => __T.start)); i++) await p.waitForTimeout(250);
    const T = await p.evaluate(() => ({ delays: __T.delays.filter(d => d >= 1000), introMs: Math.round(__T.hide - __T.show), startMs: Math.round(__T.start - __T.show), opAtStart: __T.opAtStart, fi: !!(S && S.fastIntro), tier: S && S.opts && S.opts.tier, intro: !!(S && S.intro), model: (window.TOPS_RIGS && 1) || 0 }));
    T.pe = p._pe.slice(0, 2); await ctx.close(); return T; };
  out.bOn1 = await timing('?s4=1', 0);
  /* the delays asked for inside beginMatch are exact; wall-clock times below are logged only (the CI box is loaded, so frames stall) */
  const has = (T, d) => T.delays.includes(d);
  ok(out.bOn1.fi && out.bOn1.tier === 0, 'B: match 1 flagged fast', out.bOn1); ok(has(out.bOn1, 1250) && has(out.bOn1, 1500) && !has(out.bOn1, 3000) && !has(out.bOn1, 3400), 'B: match 1 asks for a 1.25 s card and a 1.5 s start (no 3 s / 3.4 s)', out.bOn1.delays);
  ok(out.bOn1.introMs <= out.bOn1.startMs, 'B: card is hidden before or as the first aim appears', out.bOn1); ok(!out.bOn1.pe.length, 'B: page errors', out.bOn1.pe);
  out.bOn2 = await timing('?s4=1', 3);
  ok(!out.bOn2.fi && has(out.bOn2, 3000) && has(out.bOn2, 3400) && !has(out.bOn2, 1250), 'B: match 2 keeps normal timings (3 s card, 3.4 s start)', out.bOn2.delays);
  out.bOff1 = await timing('?s4=1&fastintro=0', 0);
  ok(!out.bOff1.fi && has(out.bOff1, 3000) && has(out.bOff1, 3400) && !has(out.bOff1, 1250), 'B off: match 1 keeps normal timings', out.bOff1.delays);
  ok(sbHits === 0, 'no request reached supabase.co (routes abort them; counted at the request event)', sbHits);
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n- ' + fail.join('\n- ')); process.exit(1); } console.log('PASS s4-first30'); })();
