// FIRSTDART, the Play tonight tap vs the hub's portrait redraws (deterministic, no timing luck).  usage: node tests/firstdart-tap.js [dir]
// On a cold hub the avatar queue fires 'tops-avatars' after each portrait and the game redraws the hub (showHub rebuilds #rbMain: every node, Play tonight
// included, is replaced). Here the test puts a finger DOWN on Play tonight, fires 'tops-avatars' itself while the finger is down, then lifts.
// Default ON: the redraw waits for the finger, the same Play button node is still there and Play fires exactly once.
// ?firstdart=0 (stock): the redraw runs at once and the button is swapped under the finger (recorded: this is what the fix removes).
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
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const r = out[tag] = {};
    await p.route(/supabase\.co|googleapis|gstatic|youtube/, x => x.abort());
    await p.route(/jsdelivr/, x => { if (/supabase/.test(x.request().url())) return x.fulfill({ contentType: 'text/javascript', body: MOCK }); x.abort(); });
    const T0 = Date.now(); await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' });
    let phase = 0; while (Date.now() - T0 < 120000) {
      const s = await p.evaluate(() => { const v = e => !!e && !e.hidden && e.getBoundingClientRect().width > 0; const ld = document.getElementById('loading'); return { title: v(document.getElementById('title')) && !!ld && ld.classList.contains('gone'), creator: v(document.getElementById('creator')) }; }).catch(() => ({}));
      if (phase === 0 && s.title) { if (await tap(p, '#btnNewCareer')) phase = 1; }
      else if (phase === 1 && s.creator) await tap(p, '#btnCreate');
      else if (phase === 1 && await centre(p, '.s4hh-go')) { phase = 2; break; }
      await p.waitForTimeout(80); }
    ok(phase === 2, tag + ': the hub with Play tonight never showed', r);
    if (phase !== 2) { await ctx.close(); return; }
    // let the hub's own portrait redraws finish first, so only the one fired below can happen under the finger
    r.samples = await p.evaluate(async () => { const o = []; let last = ''; const t0 = performance.now(); for (let i = 0; i < 80; i++) { const q = s => { const n = document.querySelector(s); if (!n) return null; const r = n.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }; const row = JSON.stringify({ go: q('#rbApp .s4hh-go'), ch: q('#rbApp .s4hh-ch'), prep: q('#rbApp .hs-prep'), tn: q('#rbApp .s4hh-tn'), strip: q('#rbApp .s4hh-strip'), hd: q('#rbApp .rb-hd'), tnKids: (document.querySelector('#rbApp .s4hh-tn') || { children: [] }).children.length, tnHtml: (document.querySelector('#rbApp .s4hh-tn') || { innerHTML: '' }).innerHTML.length }); if (row !== last) { o.push([Math.round(performance.now() - t0), row]); last = row; } await new Promise(r => setTimeout(r, 100)); } return o; });
    await p.evaluate(() => { window.__fdBtn = document.querySelector('.s4hh-go'); document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-hh="book"],[data-hh="play"]'); if (b) { try { localStorage.setItem('fdclicks', String((+localStorage.getItem('fdclicks') || 0) + 1)); } catch (x) {} } }, true); });
    const c = await centre(p, '.s4hh-go'); const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await p.waitForTimeout(150);
    await p.evaluate(() => document.dispatchEvent(new Event('tops-avatars')));   // the redraw, with the finger down
    await p.waitForTimeout(600);
    r.during = await p.evaluate(() => ({ same: document.querySelector('.s4hh-go') === window.__fdBtn, connected: window.__fdBtn.isConnected }));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(1200);
    for (let i = 0; i < 20 && !r.after; i++) { r.after = await p.evaluate(() => ({ clicks: +localStorage.getItem('fdclicks') || 0, career: !!(window.career && career()), live: (() => { try { const v = TOPS_S3.view(); return !!(v && v.live); } catch (e) { return null; } })() })).catch(() => null); if (!r.after) await p.waitForTimeout(500); }   // the page may reload into the match; localStorage keeps the click count
    await ctx.close(); };
  await one('', 'on'); await one('?firstdart=0', 'off');
  const on = out.on || {}, off = out.off || {};
  ok(on.during && on.during.same && on.during.connected, 'ON: the Play button node survives a portrait redraw fired while a finger is down', on.during);
  ok(on.after && on.after.clicks === 1 && on.after.live === true, 'ON: Play tonight fires exactly once and the event is booked', on.after);
  ok(off.during && off.during.same === false, 'OFF (?firstdart=0): stock behaviour, the redraw swaps the button under the finger (what the fix removes)', off.during);
  ok(false, 'DIAG ONLY: failing on purpose so the log shows'); console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS firstdart-tap ' + JSON.stringify({ on: out.on && out.on.during, onAfter: out.on && out.on.after, offStockSwapped: out.off && out.off.during && out.off.during.same === false }));
})();
