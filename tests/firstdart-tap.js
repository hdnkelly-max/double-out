// FIRSTDART, the Play tonight tap vs the hub's portrait redraws (deterministic, no timing luck).  usage: node tests/firstdart-tap.js [dir]
// On a cold hub the avatar queue fires 'tops-avatars' after each portrait and the game redraws the hub (showHub rebuilds #rbMain: every node, Play tonight
// included, is replaced). Scenarios (360x640, fired by the test itself):
//  on-finger   a finger goes DOWN on Play tonight, 'tops-avatars' fires while it is down: the redraw is held (the same node stays, the listeners do not see it), then
//              it IS delivered after the finger lifts (within 3 s), and Play fired exactly once.
//  on-hold     'tops-avatars' fires and a tap lands inside the 900 ms coalescing hold: Play still fires, once.
//  on-creator  with the Look/creator editor open the event reaches the game's listeners at once (same tick), not held: tc/s4cr2.js and tc/s4set2.js wait for it.
//  off-finger  ?firstdart=0: CANARY for stock behaviour. The redraw swaps the button under the finger, which is the bug the fix removes. If src ever fixes it
//              itself this assertion should be deleted, not worked around.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = "window.supabase={createClient:function(){return{auth:{getSession:async function(){var m=window.__SMODE;if(m==='err')return{data:{session:null},error:{message:'boom'}};if(m==='null')return{data:{session:window.__SESS||null}};return{data:window.__SESS?{session:window.__SESS}:{}}},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(){return{select:function(){return{eq:function(){return{maybeSingle:async function(){return{data:window.__CLOUD?{data:window.__CLOUD,sv:5,updated_at:'x'}:null}}}}}},upsert:async function(r){window.__PUSHED=(window.__PUSHED||0)+1;window.__PUSHROW=r;return{}}}},rpc:async function(){return{data:{}}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.json$/.test(u) ? 'application/json' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--proxy-server=http://127.0.0.1:9'] }); const fail = [], out = {};
  const ok = (c, m, d) => { if (!c) fail.push(m + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 400) : '')); };
  const centre = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0 && r.bottom <= innerHeight && r.top >= 0)) return null; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && (t === e || e.contains(t)) ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, sel).catch(() => null);
  const tap = async (p, sel) => { const c = await centre(p, sel); if (!c) return false; await p.touchscreen.tap(c[0], c[1]); return true; };
  const one = async (qs, tag, scen) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const r = out[tag] = {};
    await p.route(/supabase\.co|googleapis|gstatic|youtube/, x => x.abort());
    await p.route(/jsdelivr/, x => { if (/supabase/.test(x.request().url())) return x.fulfill({ contentType: 'text/javascript', body: MOCK }); x.abort(); });
    const T0 = Date.now(); await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' });
    let phase = 0; while (Date.now() - T0 < 60000) {
      const s = await p.evaluate(() => { const v = e => !!e && !e.hidden && e.getBoundingClientRect().width > 0; const ld = document.getElementById('loading'); return { title: v(document.getElementById('title')) && !!ld && ld.classList.contains('gone'), creator: v(document.getElementById('creator')) }; }).catch(() => ({}));
      if (phase === 0 && s.title) { if (await tap(p, '#btnNewCareer')) phase = 1; }
      else if (phase === 1 && s.creator) await tap(p, '#btnCreate');
      else if (phase === 1 && await centre(p, '.s4hh-go')) { phase = 2; break; }
      await p.waitForTimeout(80); }
    ok(phase === 2, tag + ': the hub with Play tonight never showed', r);
    if (phase !== 2) { await ctx.close(); return; }
    // the hub's own portrait redraws settle first (they are held and coalesced in ON: 900 ms quiet, 5 s at most), so only the one fired below can happen under the finger
    await p.waitForFunction(() => { const g = document.querySelector('#rbApp .s4hh-go'); if (!g) return false; const k = JSON.stringify(g.getBoundingClientRect()); const w = window.__fdStab || (window.__fdStab = { k: '', at: performance.now() }); if (w.k !== k) { w.k = k; w.at = performance.now(); } return performance.now() - w.at > 900; }, null, { timeout: 10000, polling: 100 }).catch(() => {});
    await p.evaluate(() => { const bump = k => { try { localStorage.setItem(k, String((+localStorage.getItem(k) || 0) + 1)); } catch (x) {} };
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-hh="book"],[data-hh="play"]')) bump('fdclicks'); }, true);
      document.addEventListener('tops-avatars', () => { bump('fdav'); window.__fdAvAt = performance.now(); });   // a bubble listener on document, like the game's own: sees the event only if it is not held
      window.__fdLs = k => +localStorage.getItem(k) || 0; });
    /* the hub never moves after it is drawn: right after a redraw, before the next frame, the stakes and preparation rows are in and Play is where it will stay (tc/s4hubsettle.js) */
    if (scen === 'finger' && tag === 'on') r.shift = await p.evaluate(async () => { const y = () => Math.round(document.querySelector('#rbApp .s4hh-go').getBoundingClientRect().top); TOPS_RB.open('home'); await Promise.resolve(); await Promise.resolve(); const a = y(), prep = !!document.querySelector('#rbApp .hs-prep'); await new Promise(z => setTimeout(z, 500)); return { prep, a, b: y() }; });
    const mark = () => p.evaluate(() => { const e = document.querySelector('.s4hh-go'); window.__fdBtn = e; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const fire = () => p.evaluate(() => { const n0 = __fdLs('fdav'); document.dispatchEvent(new Event('tops-avatars')); return __fdLs('fdav') - n0; });   // how many listeners-calls the same tick saw
    const after = async () => { for (let i = 0; i < 20 && !r.after; i++) { r.after = await p.evaluate(() => ({ clicks: +localStorage.getItem('fdclicks') || 0, av: +localStorage.getItem('fdav') || 0, career: !!(window.career && career()), live: (() => { try { const v = TOPS_S3.view(); return !!(v && v.live); } catch (e) { return null; } })() })).catch(() => null); if (!r.after) await p.waitForTimeout(500); } };   // the page may reload into the match; localStorage keeps the counts
    if (scen === 'creator') {
      await p.evaluate(() => { try { showCreator(true); } catch (e) {} }); await p.waitForFunction(() => { const c = document.getElementById('creator'); return c && !c.hidden && c.getBoundingClientRect().width > 0; }, null, { timeout: 8000 }).catch(() => {});
      r.creatorUp = await p.evaluate(() => { const c = document.getElementById('creator'); return !!c && !c.hidden && c.getBoundingClientRect().width > 0; });
      r.sameTick = await fire(); await ctx.close(); return; }
    if (scen === 'hold') {
      const c = await mark(); r.heldSameTick = await fire();   // ON: 0 (held), OFF: not run
      await p.touchscreen.tap(c[0], c[1]); await p.waitForTimeout(800); await after(); await ctx.close(); return; }
    const c = await mark(); const cdp = await ctx.newCDPSession(p); r.av0 = await p.evaluate(() => __fdLs('fdav'));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await p.waitForTimeout(150);
    r.heldSameTick = await fire();   // the redraw, with the finger down
    await p.waitForTimeout(600);
    r.during = await p.evaluate(() => ({ same: document.querySelector('.s4hh-go') === window.__fdBtn, connected: window.__fdBtn.isConnected, av: __fdLs('fdav') }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    for (let i = 0; i < 30 && !((await p.evaluate(() => __fdLs('fdav')).catch(() => r.av0 + 1)) > r.av0); i++) await p.waitForTimeout(100);   // the held redraw arrives once the finger is up (350 ms) and 900 ms of quiet
    await after(); await ctx.close(); };
  await one('', 'on', 'finger'); await one('', 'onHold', 'hold'); await one('', 'onCreator', 'creator'); await one('?firstdart=0', 'off', 'finger');
  const on = out.on || {}, off = out.off || {}, hold = out.onHold || {}, cr = out.onCreator || {};
  ok(on.during && on.during.same && on.during.connected && on.during.av === on.av0 && on.heldSameTick === 0, 'ON: a redraw fired while a finger is down is held: the Play button node survives and the listeners have not seen it', [on.during, on.heldSameTick]);
  ok(on.shift && on.shift.prep && Math.abs(on.shift.a - on.shift.b) <= 1, 'ON: Play does not move after the hub is drawn', on.shift);
  ok(on.after && on.after.av > on.av0, 'ON: the held redraw IS delivered after the finger lifts (within 3 s)', on.after);
  ok(on.after && on.after.clicks === 1 && on.after.live === true, 'ON: Play tonight fires exactly once and the event is booked', on.after);
  ok(hold.heldSameTick === 0 && hold.after && hold.after.clicks === 1 && hold.after.live === true, 'ON: a tap inside the 900 ms coalescing hold still lands on Play, once', [hold.heldSameTick, hold.after]);
  ok(cr.creatorUp === true && cr.sameTick >= 1, 'ON: with the creator / Look editor open the event reaches the game\'s listeners in the same tick (no hold)', cr);
  // CANARY for stock behaviour (see the header): ?firstdart=0, the redraw swaps the button under the finger
  ok(off.during && off.during.same === false, 'OFF (?firstdart=0) canary: the stock redraw swaps the button under the finger (what the fix removes)', off.during);
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS firstdart-tap ' + JSON.stringify({ onDuring: out.on && out.on.during, onAfter: out.on && out.on.after, holdAfter: out.onHold && out.onHold.after, creatorSameTick: out.onCreator && out.onCreator.sameTick, offStockSwapped: out.off && out.off.during && out.off.during.same === false }));
})();
