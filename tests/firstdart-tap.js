// FIRSTDART, the Play tonight tap vs the hub's late re-render (deterministic, no timing luck).  usage: node tests/firstdart-tap.js [dir]
// tc/s4homeslots.js asks TOPS_RB.render() to run again when house_slots.json (the house kit) finishes loading. render() rebuilds #rbMain, so the Play button
// node is replaced. Here the kit fetch is HELD by the test: the hub shows, a finger goes DOWN on Play tonight, only then is the fetch released (the post-load render
// path runs while the finger is down), then the finger lifts. Expected with the fix (default ON): the same button node survives the hold and Play fires exactly once.
// With ?firstdart=0 (stock): TOPS_RENDER_LATE is not defined, the render runs at once, the node is replaced under the finger (recorded; the tap is lost).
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
  const one = async (qs, tag) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const r = out[tag] = {}; const held = [];
    await p.route(/supabase\.co|googleapis|gstatic|youtube/, x => x.abort());
    await p.route(/jsdelivr/, x => { if (/supabase/.test(x.request().url())) return x.fulfill({ contentType: 'text/javascript', body: MOCK }); x.abort(); });
    await p.route(/house_slots\.json|\.slots\.json/, x => { held.push(x); });   // the loaders' fetches wait here until the test lets them go
    r.reqs = []; p.on('request', q => { if (r.t1 && !/\.(png|webp|jpg|mp3|ogg|woff2?)(\?|$)/.test(q.url())) r.reqs.push(((Date.now() - r.t1) | 0) + ' ' + q.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 90)); });
    await p.addInitScript(() => { window.__rl = []; try { const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); Object.defineProperty(Element.prototype, 'innerHTML', { get: d.get, set: function (v) { if (this.id === 'rbMain') window.__rl.push({ t: Math.round(performance.now()), st: (new Error().stack || '').split('\n').slice(5, 16).map(x => x.replace(/^\s*at /, '').replace(/https?:\/\/[^/]+\//, '').slice(0, 80)) }); return d.set.call(this, v); }, configurable: true }); } catch (e) {} });
    const T0 = Date.now(); await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' });
    let phase = 0; while (Date.now() - T0 < 120000) {
      const s = await p.evaluate(() => { const v = e => !!e && !e.hidden && e.getBoundingClientRect().width > 0; const ld = document.getElementById('loading'); return { title: v(document.getElementById('title')) && !!ld && ld.classList.contains('gone'), creator: v(document.getElementById('creator')) }; }).catch(() => ({}));
      if (phase === 0 && s.title) { if (await tap(p, '#btnNewCareer')) { phase = 1; r.t1 = Date.now(); } }
      else if (phase === 1 && s.creator) await tap(p, '#btnCreate');
      else if (phase === 1 && await centre(p, '.s4hh-go')) { phase = 2; break; }
      await p.waitForTimeout(80); }
    ok(phase === 2, tag + ': the hub with Play tonight never showed', r);
    if (phase !== 2) { await ctx.close(); return; }
    for (let i = 0; i < 100 && !held.length; i++) await p.waitForTimeout(100);
    await p.waitForTimeout(4000); r.renders = await p.evaluate(() => window.__rl).catch(() => null); r.rt = Date.now() - r.t1;
    r.held = held.length; ok(held.length > 0, tag + ': the hub never asked for the house kit (nothing to hold, the test proves nothing)', r);
    await p.evaluate(() => { window.__fdN = { clicks: 0 }; window.__fdBtn = document.querySelector('.s4hh-go'); document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-hh="book"],[data-hh="play"]'); if (b) { window.__fdN.clicks++; try { localStorage.setItem('fdclicks', String((+localStorage.getItem('fdclicks') || 0) + 1)); } catch (x) {} } }, true); });
    const c = await centre(p, '.s4hh-go'); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await p.waitForTimeout(150);
    for (const x of held.splice(0)) await x.continue().catch(() => {});   // the post-load render path runs now, with the finger down
    await p.waitForTimeout(1200);   // long enough for any immediate render (stock) or a deferred one (fix; it waits for the finger)
    r.during = await p.evaluate(() => ({ same: document.querySelector('.s4hh-go') === window.__fdBtn, connected: window.__fdBtn.isConnected, late: typeof window.TOPS_RENDER_LATE }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(1500);
    for (let i = 0; i < 20 && !r.after; i++) { r.after = await p.evaluate(() => ({ clicks: +localStorage.getItem('fdclicks') || 0, career: !!(window.career && career()), live: (() => { try { const v = TOPS_S3.view(); return !!(v && v.live); } catch (e) { return null; } })() })).catch(() => null); if (!r.after) await p.waitForTimeout(500); }   // the page may reload into the match; localStorage keeps the click count
    await ctx.close(); };
  await one('', 'on'); await one('?firstdart=0', 'off');
  const on = out.on || {}, off = out.off || {};
  ok(on.during && on.during.same && on.during.connected && on.during.late === 'function', 'ON: the Play button node survives the post-load render while a finger is down', on.during);
  ok(on.after && on.after.clicks === 1 && on.after.live === true, 'ON: Play tonight fires exactly once and the event is booked', on.after);
  ok(off.during && off.during.late === 'undefined', 'OFF (?firstdart=0): stock behaviour, the late-render hook is not installed', off.during);
  ok(off.during && off.during.same === false, 'OFF (?firstdart=0): stock behaviour, the render swaps the button under the finger (what the fix removes)', off.during);
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS firstdart-tap');
})();
