// FIRSTDART regression (r4): after match one in a fresh career the result sheet appears and can be dismissed, with the new player's help on (default: the versus
// card closes itself) and off (?firstdart=0: the card stays until tapped or its 30 s safety). Real route, as a cold guest at 390x844: New career, Play tonight, win with
// 40 checkouts on D20 (as tests/s3-match.js), then the result sheet must show its text (not just its class: the win cut holds the text for about a second), say the match was
// won and what is next, and the after-match screens must lead back to the house hub with the next round. usage: node tests/firstdart-result.js [dir]
// Nothing here contacts supabase.co: requests are aborted and Chromium uses a dead proxy.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--proxy-server=http://127.0.0.1:9'] }); const fail = [], out = {};
  const MOCK = "window.supabase={createClient:function(){return{auth:{getSession:async function(){return{data:{}}},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(){return{select:function(){return{eq:function(){return{maybeSingle:async function(){return{data:null}}}}}},upsert:async function(){return{}}}},rpc:async function(){return{data:{}}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
  const one = async (qs, tag) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) pe.push(e.message); }); let loads = 0; p.on('load', () => loads++);
    await p.route(/supabase\.co|googleapis|gstatic|youtube/, r => r.abort()); await p.route(/jsdelivr/, r => /supabase/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: MOCK }) : r.abort());
    const vis = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length || e.disabled || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && (t === e || e.contains(t)) ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, sel).catch(() => null);
    const tap = async sel => { const c = await vis(sel); if (!c) return false; await p.touchscreen.tap(c[0], c[1]); return true; };
    const o = out[tag] = {}; await p.goto(base + qs, { timeout: 180000, waitUntil: 'commit' });
    for (let i = 0; i < 600 && !(await tap('#btnNewCareer')); i++) await p.waitForTimeout(250);
    for (let i = 0; i < 120 && !(await tap('#rbApp .s4hh-go')); i++) await p.waitForTimeout(250);
    for (let i = 0; i < 120; i++) { if (await p.evaluate(() => typeof S !== 'undefined' && S && !S.done).catch(() => false)) break; await p.waitForTimeout(250); }
    o.fd = await p.evaluate(() => window.TOPS_FIRSTDART);
    for (let i = 0; i < 1500; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { S.p[0].score = 40; S.busy = true; land(0, -166); } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'play'; } catch (e) { return 'ERR ' + e.message; } }).catch(() => 'nav');
      if (s !== 'play') { o.end = s; break; } await p.waitForTimeout(120); }
    o.won = await p.evaluate(() => !!(S && S.won)).catch(() => null); if (!o.won) fail.push(tag + ': the match did not end in a win ' + JSON.stringify(o));
    const t0 = Date.now(); let txt = ''; for (let i = 0; i < 240 && !txt.trim(); i++) { txt = await p.evaluate(() => (document.querySelector('#rbApp.rb-resmode') || {}).innerText || '').catch(() => ''); if (!txt.trim()) await p.waitForTimeout(250); }
    o.resultAfterMs = Date.now() - t0; o.text = txt.replace(/\n/g, ' | ').slice(0, 160);
    if (!/won/i.test(txt) || !/semi-final next/i.test(txt)) fail.push(tag + ': the result sheet never showed its text (won, semi-final next) ' + JSON.stringify(o));
    const NEXT = ['#rbRGo', '#rbRKeep', '#lvFirst', '#s4Lvl .lv-go', '#tcWelLater', '#btnResultNext', '#c3rwGo', '#c3rwKeep', '#btnPerkLater', '#tcPLater', '.tcpk__later', '#msgReplies button', '.tc-sheet [data-close]', '.tc-sheet .tc-x'];
    const l0 = loads; for (let i = 0; i < 300 && loads === l0; i++) { for (const s of NEXT) { if (loads > l0) break; if (await tap(s)) { await p.waitForTimeout(300); break; } } await p.waitForTimeout(250); }
    o.reloaded = loads > l0; if (!o.reloaded) fail.push(tag + ': the after-match screens did not lead on (no reset) ' + JSON.stringify(o));
    for (let i = 0; i < 160 && !(await vis('#rbApp .s4hh-go')); i++) { await p.evaluate(() => { try { document.getElementById('login').hidden = true; showHub(); } catch (e) {} }).catch(() => {}); await p.waitForTimeout(500); }
    o.hub = await p.evaluate(() => { const g = document.querySelector('#rbApp .s4hh-go'); return g ? g.textContent.replace(/\s+/g, ' ').trim() : null; }).catch(() => null); if (!o.hub) fail.push(tag + ': the house hub did not come back after match one ' + JSON.stringify(o));
    if (pe.length) fail.push(tag + ': page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close();
  };
  await one('', 'on'); await one('?firstdart=0', 'off');
  if (out.on && out.on.fd !== true) fail.push('default run did not have firstdart on'); if (out.off && out.off.fd !== false) fail.push('?firstdart=0 run did not have it off');
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS firstdart-result');
})();
