// FULL-SESSION ACCEPTANCE + PERFORMANCE BUDGET (backlog 74 and 75). One realistic guest session per phone size, 390x844 and 360x640:
//   cold start (real clock, real rendering) > first-run flow (title, creator, welcome, new career) > hub > match 1 played to the result > recap, level-up, cards >
//   back on the hub (the game's between-match fresh start reloads the page here, as on a phone) > match 2 to the result > hub > Shop tab > Locker tab > hub.
// The page is served over http from <dir>; every request that is not the local server is blocked (supabase.co, the sign-in library, fonts, CDNs), the browser also
// runs behind a dead proxy, so the test cannot reach the live project whatever a route does.
//
// ASSERTED (generous ceilings, so a slow shared box does not fail it; every ceiling can be moved with an ACC_* variable, see CEIL below):
//   1 time to first interactive: the loading cover is gone AND a button is on screen and hit-testable. Ceiling ACC_TTI_S (default 100 s; CI measures about 30 to 36 s). The boot must also end by
//     itself (the loader's 45 s offline cover, TOPS_BOOT_COVERED, must not be what lifted it).
//   2 no uncaught page error, no page crash, no console.error (blocked outside hosts are not counted).
//   3 no failed local request: no response >= 400 and no request that failed for a reason other than a navigation cancelling it.
//   4 memory bounded: the JS heap (after a forced GC), DOM nodes and event listeners are sampled at every stage. Per page lifetime (the fresh start between matches
//     resets the page, so growth is judged inside one page) the last sample may not exceed the first by more than ACC_HEAP_GROW_MB / ACC_NODES_GROW / ACC_LIS_GROW,
//     and the highest heap seen may not pass ACC_HEAP_PEAK_MB.
//   5 layout: no sideways page scroll on any screen; on the main screens (hub, match play, Shop, Locker) no visible control past a side edge or cut off at the bottom.
//   6 the session itself: each match starts, reaches its result, the player gets the recap and the way back to the hub, Shop and Locker tabs open.
// PRINTED ONLY (too machine-dependent to assert): every time (first paint, cover lift, rig ready, hub, first aim, match length, reset load), long tasks, bytes and
//   requests per phase, GPU geometries and textures, the layout offenders on overlay screens (result, level-up, cards). Lines starting NUM are for trend graphs.
// Harness limits, stated on purpose: after the cold start the game's own setTimeout runs at 0.2x (as tests/journey-*.js and tests/_reset-core.js do), so match, first-aim and
//   result-screen times are a floor, not a phone number. Drawing stays on (SwiftShader, a CPU renderer); ACC_NODRAW=1 makes the draw call a no-op for a faster, GPU-free run.
// The cold start (up to first interactive and the hub) runs at the real clock. The first-run lesson is skipped (save.lessonDone), as in the journey tests.
// usage: node tests/acceptance-session.js [dir]
//   ACC_VIEWS=390x844,360x640   sizes to run (default 390x844; tests/acceptance-session-360.js runs 360x640: one size per file, so each fits a shard and the two run side by side)          ACC_NORESET=1  turn the fresh start between matches off (worst case for memory: both matches on one page)
//   ACC_REALTIME=1              no speed-up at all (slow)   ACC_NODRAW=1  no drawing after the cold start      ACC_ALLOW=regex  extra local URLs allowed to 404 (prints them)       ACC_STILLS=dir  a still per checkpoint
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const ENVN = (k, d) => (process.env[k] != null && process.env[k] !== '' && !isNaN(+process.env[k])) ? +process.env[k] : d;
const CEIL = { ttiS: ENVN('ACC_TTI_S', 100), heapGrowMB: ENVN('ACC_HEAP_GROW_MB', 100), heapPeakMB: ENVN('ACC_HEAP_PEAK_MB', 300), nodesGrow: ENVN('ACC_NODES_GROW', 5000), lisGrow: ENVN('ACC_LIS_GROW', 500), rssPeakMB: ENVN('ACC_RSS_PEAK_MB', 3500), rssGrowMB: ENVN('ACC_RSS_GROW_MB', 1200), totalS: ENVN('ACC_TOTAL_S', 540) };
const VIEWS = (process.env.ACC_VIEWS || '390x844').split(',').map(s => s.split('x').map(Number));
const NORESET = !!process.env.ACC_NORESET, REALTIME = !!process.env.ACC_REALTIME, NODRAW = !!process.env.ACC_NODRAW, STILLS = process.env.ACC_STILLS || '';
const ALLOW = process.env.ACC_ALLOW ? new RegExp(process.env.ACC_ALLOW) : null;
if (STILLS) fs.mkdirSync(STILLS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
/* the sign-in library, answered locally and at once with no session (the same mock tests/s4-first30.js uses): the cold start is then the one a new player gets, straight on as a guest.
   With the library blocked instead the boot ends on the login screen, which is the offline start, not the first-time start. Nothing here touches supabase.co. */
const MOCK = "window.supabase={createClient:function(){return{auth:{getSession:async function(){var m=window.__SMODE;if(m==='err')return{data:{session:null},error:{message:'boom'}};if(m==='null')return{data:{session:window.__SESS||null}};return{data:window.__SESS?{session:window.__SESS}:{}}},onAuthStateChange:function(){return{data:{subscription:{unsubscribe:function(){}}}}},signInWithOAuth:async function(){return{}},signOut:async function(){return{}}},from:function(){return{select:function(){return{eq:function(){return{maybeSingle:async function(){return{data:window.__CLOUD?{data:window.__CLOUD,sv:5,updated_at:'x'}:null}}}}}},upsert:async function(r){window.__PUSHED=(window.__PUSHED||0)+1;window.__PUSHROW=r;return{}}}},rpc:async function(){return{data:{}}},channel:function(){return{on:function(){return this},subscribe:function(){return this}}},removeChannel:function(){}}}};";
const OUT = []; { const cl = console.log.bind(console); console.log = (...a) => { OUT.push(a.join(' ')); cl(...a); }; }   /* the whole report is also written to result/ for CI (the run step prints it: a passing test shows only its last line otherwise) */
const flush = () => { try { const od = process.env.GITHUB_ACTIONS ? path.resolve('result') : path.resolve(__dirname, 'out'); fs.mkdirSync(od, { recursive: true }); fs.writeFileSync(path.join(od, 'acceptance-' + (process.env.ACC_VIEWS || '390x844').replace(/,/g, '_') + '.report.txt'), OUT.join('\n') + '\n'); } catch (e) {} };
process.on('SIGTERM', () => { console.log('SIGTERM: the runner stopped the test (its 600 s cap); the progress above is all there is'); flush(); process.exit(143); });
const T00 = Date.now(); const log = (...a) => console.log(String(Math.round((Date.now() - T00) / 1000)).padStart(4) + 's', ...a);
const over = () => Date.now() - T00 > CEIL.totalS * 1000;   /* the whole file must end before the runner's 600 s cap: past this every loop gives up and says so */
let phase = 'boot'; const NET = {};   /* local server accounting per phase: requests and bytes */
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
  fs.readFile(f, (e, d) => { const k = NET[phase] || (NET[phase] = { n: 0, bytes: 0, miss: 0 }); k.n++; if (e) { k.miss++; r.writeHead(404); r.end(); return; } k.bytes += d.length; r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');

/* ---- in the page, before any of the game's own code: the first-interactive watcher, long tasks, and (after the cold start) the speed-up ---- */
const INIT = ([realtime, noreset, nodraw]) => {
  try { if (!sessionStorage.getItem('__i')) { sessionStorage.setItem('__i', '1'); localStorage.setItem('tops_rebrand', '1'); localStorage.setItem('tops_q20_app', noreset ? 'nowalk,noreset' : 'nowalk'); } } catch (e) {}
  const A = window.__acc = { tti: null, cover: null, rig: null, ctl: '', long: [] };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) A.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  const real = window.setInterval, st0 = window.setTimeout; window.__st0 = st0;
  real(() => { try {
    const l = document.getElementById('loading'), gone = (l || document.readyState !== 'loading') && (!l || l.classList.contains('gone') || !l.getClientRects().length);   /* before the page has parsed the loader there is no cover to be gone */ if (gone && A.cover == null) A.cover = performance.now();
    try { if (A.rig == null && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady()) A.rig = performance.now(); } catch (e) {}   /* V is a top-level const: window.V is undefined */
    { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }, J = window.__jseen = window.__jseen || {};   /* the post-match screens can be up for less than a poll: a 40 ms watcher, as tests/_journey-core.js */
      if (v('#rbApp.rb-resmode') || v('#result:not([hidden])')) J.recap = 1; if (v('#s4Lvl') || v('#lvFirst')) J.level = 1; if (v('.tcpk') || v('.tc-sheet')) J.cards = 1; }
    if (gone && A.tti == null) for (const b of document.querySelectorAll('button:not([disabled]),[role=button]')) {
      const r = b.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const cs = getComputedStyle(b); if (cs.visibility === 'hidden' || cs.display === 'none') continue; if (!(b.textContent || '').trim() && !b.getAttribute('aria-label')) continue; const e = document.elementFromPoint(x, y);   /* a button with a name: the player can tell what it does */
      if (e && (b === e || b.contains(e))) { A.tti = performance.now(); A.ctl = (b.id ? '#' + b.id : b.className || b.tagName) + ' "' + (b.textContent || '').trim().slice(0, 20) + '"'; break; } } } catch (e) {} }, 40);
  /* the speed-up, switched on by the test (sessionStorage) once the cold start is measured, and again on the page the fresh start loads */
  const fast = () => { try { return !realtime && sessionStorage.getItem('__acc_fast') === '1'; } catch (e) { return false; } };
  window.setTimeout = (f, ms, ...a) => st0(f, fast() ? Math.max(0, (ms || 0) * 0.2) : ms, ...a);
  const iv = real(() => { try { if (nodraw && fast() && typeof V !== 'undefined' && V._qa && V._qa.renderer) { V._qa.renderer.render = function () {}; clearInterval(iv); } } catch (e) {} }, 50);   /* ACC_NODRAW=1 only (note: tests/journey-*.js and _reset-core.js test window.V, which is undefined, so their no-draw speed-up never ran) */
};

/* ---- the layout check: the smallphone gate's control rules without the safe-area part (tests/smallphone.js covers insets) ---- */
const CHECK = ([W, H]) => {
  const bad = [], seen = new Set();
  const vis = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false; if (e.hidden) return false; } return true; };
  const label = el => { const id = el.id ? '#' + el.id : ''; const c = (typeof el.className === 'string' && el.className.trim()) ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return el.tagName.toLowerCase() + id + c + (id ? '' : ' "' + (el.textContent || '').trim().slice(0, 20) + '"'); };
  const scrollable = (el, axis) => { for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); const o = axis === 'y' ? cs.overflowY : cs.overflowX; if (/(auto|scroll)/.test(o) && (axis === 'y' ? e.scrollHeight > e.clientHeight + 2 : e.scrollWidth > e.clientWidth + 2)) return true; } return false; };
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth); const hscroll = sw > W + 1 ? sw : 0;
  for (const el of document.querySelectorAll('button,a[href],[role=button],input,select,textarea,[onclick]')) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || (r.width > W * .95 && r.height > H * .8)) continue;
    if (getComputedStyle(el).pointerEvents === 'none') continue; const id = label(el); if (seen.has(id)) continue;
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue; seen.add(id);
    if ((r.left < -1 || r.right > W + 1) && !scrollable(el, 'x')) bad.push(id + ': past the side edge l=' + Math.round(r.left) + ' r=' + Math.round(r.right));
    else if (r.bottom > H + 1 && !scrollable(el, 'y')) bad.push(id + ': cut off at the bottom, bottom=' + Math.round(r.bottom)); }
  return { bad, hscroll, n: seen.size };
};
const HUBSTATE = () => { const a = document.getElementById('rbApp'), l = document.getElementById('loading'); const hubUp = !!(a && !a.hidden && a.getClientRects().length && !a.classList.contains('rb-resmode')); const cover = !l || l.classList.contains('gone') || !l.getClientRects().length;
  const live = typeof S !== 'undefined' && !!S && !S.done; const o = document.querySelector('#result:not([hidden]),#perk:not([hidden]),#msg:not([hidden]),#lvFirst,#s4Lvl,.tcpk,.tc-sheet,#c3rw:not([hidden]),#rbMenuSheet,#rbApp.rb-resmode');
  return { hub: hubUp && cover && !live && !o, hubUp, cover, live, over: o ? (o.id || String(o.className).slice(0, 24)) : '' }; };
const NEXT = ['#s4Lvl .lv-go', '#rbRGo', '#rbRKeep', '#lvFirst', '#tcWelLater', '#btnResultNext', '#c3rwGo', '#c3rwKeep', '#btnPerkLater', '#tcPLater', '.tcpk__later', '.tcpk__go', '.tcpk__open', '#msgReplies button', '.tc-sheet [data-close]', '.tc-sheet .tc-x'];
/* resident memory of the browser (all its processes under this one), MB; Linux only. The JS heap number leaves out ArrayBuffers, decoded images and GPU buffers, this does not */
const rssMB = () => { try { const kids = {}; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync('/proc/' + d + '/stat', 'utf8'); const pp = +st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; (kids[pp] = kids[pp] || []).push(+d); } catch (e) {} }
  let tot = 0; const walk = pid => { for (const k of kids[pid] || []) { try { tot += +fs.readFileSync('/proc/' + k + '/statm', 'utf8').split(' ')[1] * 4096; } catch (e) {} walk(k); } }; walk(process.pid); return tot ? Math.round(tot / 1048576) : null; } catch (e) { return null; } };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, r1 = x => Math.round(x * 10) / 10;

async function session(b, W, H) {
  const view = `${W}x${H}`, R = { view, fails: [], mem: [], t: {}, layout: [], net: {}, notes: [] }; const S0 = Date.now();
  const fail = m => { R.fails.push(m); log('FAIL', view, m); }; const note = (k, v) => { R.t[k] = v; log(view, k, v); };
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: devices['iPhone 13'].userAgent });
  const ext = {}; let extN = 0;
  await ctx.route(u => !/^(https?:\/\/(127\.0\.0\.1|localhost)[:/])/.test(u.href) && !/^(data|blob|about):/.test(u.href), r => {   /* nothing but the local server: three.js comes from node_modules, everything else (supabase, fonts, CDNs) is refused */
    const u = r.request().url(), THREE = path.resolve(__dirname, '..', 'node_modules/three/build/three.min.js');
    if (/cdnjs\.cloudflare\.com.*three/.test(u) && fs.existsSync(THREE)) return r.fulfill({ path: THREE, contentType: 'application/javascript' });
    extN++; const h = (u.match(/^https?:\/\/([^/]+)/) || [0, u.slice(0, 30)])[1]; ext[h] = (ext[h] || 0) + 1; return r.abort(); });
  const p = await ctx.newPage(); const pe = [], ce = [], bad = [], rf = []; let loads = 0, ignoredAbort = 0, crashed = false, warnN = 0; const warns = {};
  const local = u => /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u);
  p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) pe.push(e.message.slice(0, 200)); });
  p.on('console', m => { if (m.type() === 'warning' && warnN < 400) { warnN++; const t = m.text().slice(0, 140); warns[t] = (warns[t] || 0) + 1; } if (m.type() !== 'error') return; const u = (m.location() || {}).url || '', t = m.text(); if (u && !local(u)) return; if (/Failed to load resource/.test(t)) return; /* a local one is counted below from its response, with the URL */ ce.push(t.slice(0, 200)); });
  p.on('response', r => { const u = r.url(); if (local(u) && r.status() >= 400) bad.push(r.status() + ' ' + u.replace(/^https?:\/\/[^/]+/, '').slice(0, 100)); });
  p.on('requestfailed', q => { const u = q.url(); if (!local(u)) return; const e = (q.failure() || {}).errorText || ''; if (/ERR_ABORTED/.test(e)) { ignoredAbort++; return; } rf.push(e + ' ' + u.replace(/^https?:\/\/[^/]+/, '').slice(0, 100)); });
  p.on('crash', () => { crashed = true; }); p.on('load', () => loads++);
  await p.addInitScript(m => { try { (0, eval)(m); } catch (e) {} }, MOCK); await p.addInitScript(INIT, [REALTIME, NORESET, NODRAW]);
  const cdp = await ctx.newCDPSession(p);
  const vis = sel => p.evaluate(sel => { const e = document.querySelector(sel); return !!(e && e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden'); }, sel).catch(() => false);
  const tap = async sel => { if (!(await vis(sel))) return false; try { await p.locator(sel).first().tap({ timeout: 8000 }); return true; } catch (e) { return false; } };
  const clean = () => p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }).catch(() => {});
  const sleep = ms => p.waitForTimeout(ms);
  const checkpoint = async (name, main) => {
    let a; try { a = await p.evaluate(CHECK, [W, H]); } catch (e) { R.notes.push(name + ': layout check skipped (' + e.message.split('\n')[0].slice(0, 60) + ')'); return; }
    R.layout.push({ name, main, n: a.n, hscroll: a.hscroll, bad: a.bad }); log(view, 'layout', name, main ? '(main)' : '(info)', a.hscroll ? 'SIDEWAYS SCROLL ' + a.hscroll : 'no sideways scroll', a.bad.length ? a.bad.length + ' offender(s): ' + a.bad.slice(0, 4).join(' | ') : 'ok', a.n + ' controls');
    if (a.hscroll) fail(`layout ${name}: the page scrolls sideways (scrollWidth ${a.hscroll} > ${W})`); if (main && a.bad.length) fail(`layout ${name}: ${a.bad.length} control(s) out of reach: ${a.bad.slice(0, 4).join(' | ')}`);
    if (STILLS) await p.screenshot({ path: path.join(STILLS, `${view}_${name}.png`), timeout: 60000 }).catch(() => {}); };
  const sample = async tag => {
    try { await sleep(250); await cdp.send('HeapProfiler.collectGarbage'); const hu = await cdp.send('Runtime.getHeapUsage'), dc = await cdp.send('Memory.getDOMCounters');
      const g = await p.evaluate(() => { try { const i = V._qa.renderer.info; return { geo: i.memory.geometries, tex: i.memory.textures }; } catch (e) { return {}; } }).catch(() => ({}));
      const row = Object.assign({ tag, gen: loads, heapMB: r1(hu.usedSize / 1048576), rssMB: rssMB(), nodes: dc.nodes, lis: dc.jsEventListeners }, g); R.mem.push(row); log(view, 'mem', JSON.stringify(row));
    } catch (e) { R.notes.push('memory sample ' + tag + ' skipped: ' + e.message.split('\n')[0].slice(0, 60)); } };
  const rigDiag = () => p.evaluate(() => { try { return JSON.stringify({ rigReady: V._qa.rigReady(), noGL: !!window.__noGL, rigs: typeof TOPS_RIGS === 'function' ? TOPS_RIGS() : null }).slice(0, 400); } catch (e) { return 'diag failed: ' + e.message; } }).catch(() => '?');
  const waitReady = (ms = 40000) => p.waitForFunction(() => window.TC_API && typeof showHub === 'function' && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: ms, polling: 250 }).then(() => true, () => false);

  /* ===== 1 COLD START: real clock, real drawing, nothing else running ===== */
  phase = view + ':cold'; const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`, { timeout: 180000 }).catch(e => fail('the page did not load: ' + e.message.split('\n')[0]));
  const tti = await p.waitForFunction(() => window.__acc && window.__acc.tti != null, null, { timeout: Math.max(30000, CEIL.ttiS * 1000 * 1.6), polling: 100 }).then(() => true, () => false);
  const cold = await p.evaluate(() => { const A = window.__acc || {}, n = performance.getEntriesByType('navigation')[0] || {}, fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime;
    const lt = (A.long || []).filter(x => A.tti == null || x[0] < A.tti); return { tti: A.tti, cover: A.cover, rig: A.rig, ctl: A.ctl, fcp: fcp && Math.round(fcp), dcl: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0), boot: window.TOPS_BOOT_MS, covered: !!window.TOPS_BOOT_COVERED, longN: lt.length, longMax: Math.max(0, ...lt.map(x => x[1])), longSum: lt.reduce((s, x) => s + x[1], 0),
      screens: [...document.querySelectorAll('.screen,#rbApp,#login,#title,#hub')].filter(e => !e.hidden && e.getClientRects().length).map(e => e.id).filter(Boolean).slice(0, 5).join(',') }; }).catch(() => ({}));
  R.cold = cold; R.t.coldNet = NET[phase];
  log(view, 'COLD', JSON.stringify(cold), 'net', JSON.stringify(NET[phase])); await sample('cold');
  if (!tti || cold.tti == null) { fail(`never became interactive (no tappable button after the loading cover lifted within ${Math.round(CEIL.ttiS * 1.6)} s)`); await finish(); return R; }
  if (cold.tti > CEIL.ttiS * 1000) fail(`time to first interactive ${r1(cold.tti / 1000)} s is over the ${CEIL.ttiS} s ceiling`);
  if (cold.covered) fail('the boot did not end by itself: the loader\'s 45 s offline cover lifted it (TOPS_BOOT_COVERED)');
  await p.evaluate(() => { try { sessionStorage.setItem('__acc_fast', '1'); } catch (e) {} });   /* from here the harness speed-up applies (new setTimeout scale, no-op draw) */
  if (NODRAW && !REALTIME) await p.evaluate(() => { try { if (typeof V !== 'undefined' && V._qa && V._qa.renderer) V._qa.renderer.render = function () {}; } catch (e) {} });
  await checkpoint('first_screen', false);

  /* ===== 2 FIRST-RUN FLOW to the house hub ===== */
  phase = view + ':firstrun'; const F0 = Date.now(); let hub = false; const flow = [];
  for (let i = 0; i < 400 && !hub && !over() && Date.now() - F0 < 100000; i++) {
    const s = await p.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); };
      return { creator: v('#creator:not([hidden])'), hub: v('#rbApp .s4hh-go'), wel: v('#s3WelGo'), nc: v('#btnNewCareer'), cont: v('#btnContinue'), guest: v('#btnGuest'), login: v('#login:not([hidden])'), lesson: v('#lesson:not([hidden])') }; }).catch(() => ({}));
    const k = Object.keys(s).filter(x => s[x]).join('+'); if (flow[flow.length - 1] !== k) { flow.push(k); if (s.creator) await checkpoint('creator', false); if (s.wel) await checkpoint('welcome', false); }
    if (s.creator) { await tap('#btnCreate'); await sleep(500); continue; }
    if (s.hub) { hub = true; break; }
    if (s.lesson) { await p.evaluate(() => { try { save.lessonDone = true; persist(); document.getElementById('lesson').hidden = true; } catch (e) {} }); continue; }
    if (s.wel) { await tap('#s3WelGo'); await sleep(700); continue; }
    if (s.nc) { await tap('#btnNewCareer'); await sleep(700); continue; }
    if (s.login && s.guest) { await tap('#btnGuest'); await sleep(700); continue; }
    if (i > 40 && s.cont) { await tap('#btnContinue'); await sleep(700); continue; }
    await sleep(400); }
  log(view, 'first-run flow', flow.join(' > ')); R.flow = flow.join(' > ');
  if (!hub) { fail('the first-run flow never reached the house hub: ' + flow.join(' > ') + ' (visible buttons: ' + await p.evaluate(() => [...document.querySelectorAll('button')].filter(e => e.getClientRects().length).slice(0, 10).map(e => (e.id ? '#' + e.id : e.className) + ':' + (e.textContent || '').trim().slice(0, 18)).join(' | ')).catch(() => '?') + ')'); await finish(); return R; }
  note('hubMs', Date.now() - t0); note('firstRunMs', Date.now() - F0);
  const ready = await waitReady(); if (!ready) fail('the player figure and rig were not ready 40 s after the hub: ' + await rigDiag());
  await clean(); await tap('#tcWelLater'); await sleep(600); await clean();
  await sample('hub1'); await checkpoint('hub_home', true);

  /* ===== match, played through to the result and back to the hub ===== */
  const playMatch = async n => {
    phase = `${view}:match${n}`; await clean(); let walked = false; const P0 = Date.now(); for (let k = 0; k < 5 && !walked; k++) { { const t0 = Date.now(); let cd = null; try { cd = await ctx.newCDPSession(p); await cd.send('Profiler.enable'); await cd.send('Profiler.setSamplingInterval', { interval: 5000 }); await cd.send('Profiler.start'); } catch (e) {}
        await p.evaluate(() => { window.__dl = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => __dl.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask' }); } catch (e) {} window.__t0 = performance.now(); addEventListener('click', () => __dl.push(['click', Math.round(performance.now())]), true); }).catch(() => {});
        walked = await tap('#rbApp .s4hh-go'); const st = () => p.evaluate(() => ({ t: Math.round(performance.now() - window.__t0), S: typeof S !== 'undefined' && S ? { done: S.done, view: S.view, bull: !!S.bull, busy: S.busy } : null, cls: document.body.className.slice(0, 160), intro: !!document.getElementById('s4Intro'), up: ['title', 'login', 'hub', 'rbApp', 'creator', 'loading', 'prS', 'result'].filter(i => { const e = document.getElementById(i); return e && !e.hidden && e.getClientRects().length; }).join('+'), at: (e => e && (e.id || e.className || e.tagName) + '')(document.elementFromPoint(195, 600)), long: window.__dl })).catch(e => e.message);
        console.log('DIAG tap', k, walked, Date.now() - t0, 'ms', JSON.stringify(await st())); if (cd) try { const { profile } = await cd.send('Profiler.stop'), by = {}, up = {}, self = {}, tot = {}; profile.nodes.forEach(n => { by[n.id] = n; (n.children || []).forEach(c => { up[c] = n.id; }); }); const nm = n => (n.callFrame.functionName || '(anon)') + ' ' + n.callFrame.url.split('/').pop().slice(0, 26) + ':' + (n.callFrame.lineNumber + 1) + ':' + n.callFrame.columnNumber;
          profile.samples.forEach((id, i) => { const ms = (profile.timeDeltas[i] || 0) / 1000; self[id] = (self[id] || 0) + ms; }); Object.keys(self).map(id => [+id, self[id]]).filter(x => !/^\((idle|root|program)\)/.test(by[x[0]].callFrame.functionName)).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([id, ms]) => { const st = []; let q = id; while (q && st.length < 8) { st.push(nm(by[q])); q = up[q]; } console.log('DIAG ' + Math.round(ms) + ' ms ' + st.join(' < ')); }); } catch (e) { console.log('DIAG prof', e.message); }
        if (!walked) { await sleep(4000); console.log('DIAG +4 s', JSON.stringify(await st())); } } if (!walked) await sleep(1500); }
    if (!walked) { fail(`match ${n}: Play tonight could not be tapped (hub controls: ${await p.evaluate(() => [...document.querySelectorAll('#rbApp button')].filter(e => e.getClientRects().length).slice(0, 8).map(e => (e.id ? '#' + e.id : e.className) + ':' + (e.textContent || '').trim().slice(0, 16)).join(' | ')).catch(() => '?')})`); return false; }
    let live = false; for (let i = 0; i < 200 && !live; i++) { live = await p.evaluate(() => typeof S !== 'undefined' && !!S && !S.done).catch(() => false); if (!live) await sleep(250); }
    if (!live) { fail(`match ${n}: tapping Play tonight did not start a match`); return false; }
    note(`m${n}StartMs`, Date.now() - P0); let end = 'timeout', ready = false, firstAim = null, introT = 0; const M0 = Date.now();
    for (let i = 0; i < 2400 && !over(); i++) {
      const s = await p.evaluate(go => { try { if (!S || S.done) return 'done'; const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click();
          if (document.getElementById('s4Intro')) { const n = Date.now(); if (!window.__introT || n - window.__introT > 2500) { window.__introT = n; window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); } return 'intro'; }
          if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
          if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { if (!go) return 'ready'; S.busy = true; S.p[0].score = 40; land(0, -166); return 'threw'; }
          return 'play'; } catch (e) { return 'ERR ' + e.message; } }, ready).catch(() => 'nav');
      if (s === 'ready' && !ready) { ready = true; firstAim = Date.now() - P0; note(`m${n}FirstAimMs`, firstAim); await sample(`match${n}_live`); await checkpoint('match_play', true); continue; }
      if (s === 'done') { end = s; break; } if (s.startsWith('ERR')) { end = s; break; } await sleep(120); }
    const won = await p.evaluate(() => !!(S && S.won)).catch(() => null); note(`m${n}PlayMs`, Date.now() - M0); log(view, `match ${n} end`, end, 'won=' + won);
    if (end !== 'done') { fail(`match ${n} did not finish: ${end}`); return false; } if (!won) fail(`match ${n}: the forced winning checkout did not register as a win (won=${won})`);
    return true; };
  /* after the last dart: the recap, level-up and cards as a player taps through them, then the hub; the fresh start may reload the page, and the hub must come back after it */
  const afterMatch = async n => {
    phase = `${view}:after${n}`; await p.evaluate(() => { window.__jseen = {}; }).catch(() => {}); const l0 = loads, A0 = Date.now(); const seen = []; let hubSince = 0, reloaded = false, shot = {};
    for (let i = 0; i < 1500 && !over() && Date.now() - A0 < 170000; i++) {
      if (loads > l0) { reloaded = true; break; }
      const st = await p.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }; const J = window.__jseen || {};
        return { recap: v('#rbApp.rb-resmode') || v('#result:not([hidden])') || !!J.recap, level: v('#s4Lvl') || v('#lvFirst') || !!J.level, cards: v('.tcpk') || v('.tc-sheet') || !!J.cards }; }).catch(() => ({}));
      for (const k of ['recap', 'level', 'cards']) if (st[k]) { if (!seen.includes(k)) seen.push(k); if (!shot[k]) { shot[k] = 1; await sleep(500); await checkpoint(`${k}_m${n}`, false); } }
      const hs = await p.evaluate(HUBSTATE).catch(() => ({}));
      if (hs.hub && seen.length) { if (!hubSince) hubSince = Date.now(); if (Date.now() - hubSince > 14000) break; } else hubSince = 0;
      let t = false; for (const s of NEXT) { if (loads > l0) break; if (await tap(s)) { t = true; break; } } await sleep(t ? 350 : 250); }
    if (loads > l0) reloaded = true; note(`m${n}AfterMs`, Date.now() - A0); log(view, `after match ${n}: saw ${seen.join(' > ') || 'nothing'}; ${reloaded ? 'the page reloaded (fresh start)' : 'no reload'}`);
    if (!seen.includes('recap') && !(reloaded && !seen.length)) fail(`after match ${n} the player never saw the result recap (saw ${seen.join(', ') || 'nothing'})`);
    if (reloaded) {   /* the fresh start: the new page must land on the hub (not title or login) and be playable */
      const R0 = Date.now(); phase = `${view}:reset${n}`; let ok = false;
      for (let i = 0; i < 700 && !over() && Date.now() - R0 < 170000; i++) { const hs = await p.evaluate(HUBSTATE).catch(() => ({})); if (hs.hub) { ok = true; break; } await sleep(250); }
      const info = await p.evaluate(() => ({ tti: window.__acc && __acc.tti, ms: window.TOPS_RESET_MS, title: !document.getElementById('title').hidden, login: !document.getElementById('login').hidden })).catch(() => ({}));
      note(`reset${n}Ms`, Date.now() - R0); note(`reset${n}Tti`, info.tti && Math.round(info.tti)); R.t[`reset${n}GameMs`] = info.ms;
      if (!ok) { fail(`the fresh start after match ${n} never landed on the hub (title=${info.title} login=${info.login})`); return false; }
      if (info.title || info.login) fail(`the fresh start after match ${n} showed ${info.title ? 'the title' : 'login'}`);
      if (!(await waitReady(40000))) R.notes.push(`rig not ready 40 s after the fresh start ${n}: ` + await rigDiag()); await clean(); await tap('#tcWelLater'); await sleep(500); await clean(); return true; }
    const hs = await p.evaluate(HUBSTATE).catch(() => ({})); if (!hs.hub) { fail(`after match ${n} the player never got back to the hub (over=${hs.over || '-'} hubUp=${hs.hubUp} cover=${hs.cover} live=${hs.live}; saw ${seen.join(', ') || 'nothing'})`); return false; }
    return true; };
  const tab = async key => {   /* the hub can redraw under a tap (settling after the fresh start), so each try finds the tab again; up to 3 tries */
    let sel = null, why = '';
    for (let k = 0; k < 3; k++) {
      const f = await p.evaluate(key => { document.querySelectorAll('[data-acc]').forEach(e => e.removeAttribute('data-acc')); const bs = [...document.querySelectorAll('#rbTabs button')]; const b = bs.find(x => x.dataset.t === key) || bs.find(x => (x.textContent || '').trim().toLowerCase() === key); if (!b) return null; b.setAttribute('data-acc', 'tab'); return b.dataset.t; }, key).catch(() => null);
      if (!f) { why = 'tab not in the bar (tabs: ' + await p.evaluate(() => [...document.querySelectorAll('#rbTabs button')].map(x => x.dataset.t).join(',') || 'none').catch(() => '?') + ')'; await clean(); await sleep(1500); continue; }
      const ok = await tap('[data-acc="tab"]'); await sleep(1800); await clean(); await sleep(300);
      sel = await p.evaluate(() => { const e = document.querySelector('#rbTabs [aria-selected="true"]'); return e ? e.dataset.t : null; }).catch(() => null);
      if (ok && sel === f) { if (k) R.notes.push(`the ${key} tab needed ${k + 1} tries (${why})`); await checkpoint('hub_' + key, true); return true; }
      why = `tapped=${ok} selected=${sel}`; await sleep(1500); }
    fail(`the ${key} tab did not open after 3 tries (${why})`); return false; };

  if (await playMatch(1)) {
    if (await afterMatch(1)) {
      await sample('hub_after1'); await checkpoint('hub_return_1', true);
      if (await playMatch(2)) {
        if (await afterMatch(2)) { await sample('hub_after2'); await checkpoint('hub_return_2', true); phase = view + ':tabs'; for (const k of ['shop', 'locker']) { await tab(k); await sample('tab_' + k); } if (await tab('home')) await sample('hub_end'); }
      } } }
  await finish(); return R;

  async function finish() {
    phase = view + ':end'; R.t.sessionMs = Date.now() - S0;
    /* verdicts from what the page did over the whole session */
    if (pe.length) fail('uncaught page errors (' + pe.length + '): ' + [...new Set(pe)].slice(0, 3).join(' | '));
    if (crashed) fail('the page crashed'); if (ce.length) fail('console errors (' + ce.length + '): ' + [...new Set(ce)].slice(0, 3).join(' | '));
    const miss = [...new Set(bad)].filter(x => !(ALLOW && ALLOW.test(x)) && !/\/favicon\.ico$/.test(x)); if (miss.length) fail('local requests that failed (' + miss.length + '): ' + miss.slice(0, 6).join(' | '));
    if (rf.length) fail('local requests that errored: ' + [...new Set(rf)].slice(0, 4).join(' | '));
    { const w = Object.entries(warns).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => v + 'x ' + k); if (w.length) R.notes.push('console warnings (info): ' + w.join(' || ')); }
    R.errs = { pageErrors: pe.length, consoleErrors: ce.length, failedLocal: miss.length, requestFailed: rf.length, abortedByNavigation: ignoredAbort, externalBlocked: extN, externalHosts: ext, allowed: [...new Set(bad)].filter(x => !miss.includes(x)) };
    /* memory: judged inside one page lifetime (the fresh start resets the page); the peak over the whole session */
    const gens = {}; R.mem.forEach(m => (gens[m.gen] = gens[m.gen] || []).push(m)); R.growth = [];
    for (const g of Object.keys(gens)) { const a = gens[g]; if (a.length < 2) continue; const f = a[0], z = a[a.length - 1]; const row = { gen: +g, from: f.tag, to: z.tag, rssMB: (z.rssMB != null && f.rssMB != null) ? z.rssMB - f.rssMB : null, heapMB: r1(z.heapMB - f.heapMB), nodes: z.nodes - f.nodes, lis: z.lis - f.lis, geo: (z.geo != null && f.geo != null) ? z.geo - f.geo : null, tex: (z.tex != null && f.tex != null) ? z.tex - f.tex : null }; R.growth.push(row);
      if (row.heapMB > CEIL.heapGrowMB) fail(`memory: the JS heap grew ${row.heapMB} MB inside one page (${row.from} to ${row.to}), ceiling ${CEIL.heapGrowMB} MB`);
      if (row.rssMB != null && row.rssMB > CEIL.rssGrowMB) fail(`memory: the browser's resident memory grew ${row.rssMB} MB inside one page (${row.from} to ${row.to}), ceiling ${CEIL.rssGrowMB} MB`);
      if (row.nodes > CEIL.nodesGrow) fail(`memory: DOM nodes grew by ${row.nodes} inside one page (${row.from} to ${row.to}), ceiling ${CEIL.nodesGrow}`);
      if (row.lis > CEIL.lisGrow) fail(`memory: event listeners grew by ${row.lis} inside one page (${row.from} to ${row.to}), ceiling ${CEIL.lisGrow}`); }
    R.peakRssMB = Math.max(0, ...R.mem.map(m => m.rssMB || 0)) || null; if (R.peakRssMB > CEIL.rssPeakMB) fail(`memory: the browser's resident memory peaked at ${R.peakRssMB} MB, ceiling ${CEIL.rssPeakMB} MB`);
    R.peakMB = Math.max(0, ...R.mem.map(m => m.heapMB)); if (R.peakMB > CEIL.heapPeakMB) fail(`memory: the JS heap peaked at ${R.peakMB} MB, ceiling ${CEIL.heapPeakMB} MB`);
    R.net = Object.fromEntries(Object.entries(NET).filter(([k]) => k.startsWith(view + ':')).map(([k, v]) => [k.slice(view.length + 1), { req: v.n, MB: r1(v.bytes / 1048576), miss: v.miss }]));
    await ctx.close().catch(() => {}); }
}

(async () => {
  await new Promise(r => srv.on('listening', r)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--proxy-server=http://127.0.0.1:9'] });   /* a dead proxy: only the loopback server (never proxied) is reachable, so no request can leave the box even if a route is missed */
  const all = []; for (const [W, H] of VIEWS) { if (over()) { all.push({ view: `${W}x${H}`, fails: ['not run: the ' + CEIL.totalS + ' s time budget for the whole file was used up by the earlier size'], mem: [], t: {}, layout: [], net: {}, notes: [] }); continue; }
    try { all.push(await session(b, W, H)); } catch (e) { log('CRASH', `${W}x${H}`, e.message); all.push({ view: `${W}x${H}`, fails: ['harness crash: ' + e.message.split('\n')[0]], mem: [], t: {}, layout: [], net: {}, notes: [] }); } }
  await b.close().catch(() => {}); srv.close();
  /* ---- the report: every number, then the verdict ---- */
  console.log('\n=== ACCEPTANCE REPORT (ceilings: ' + JSON.stringify(CEIL) + (NORESET ? ', fresh start OFF' : '') + (REALTIME ? ', realtime' : ', timers 0.2x after the cold start') + (NODRAW ? ', no draw' : '') + ') ===');
  for (const R of all) {
    const c = R.cold || {}; const s = x => x == null ? '-' : r1(x / 1000) + 's';
    console.log(`\n[${R.view}] cold: first paint ${s(c.fcp)}, cover lifted ${s(c.cover)}, FIRST INTERACTIVE ${s(c.tti)} (${c.ctl || '-'}), rig ready ${s(c.rig)}, game boot ${s(c.boot)}, DCL ${s(c.dcl)}, load ${s(c.load)}; long tasks before it: ${c.longN || 0} (max ${c.longMax || 0} ms, sum ${c.longSum || 0} ms); first screen ${c.screens || '-'}`);
    console.log(`[${R.view}] session: hub ${s(R.t.hubMs)} after navigation, first-run flow ${s(R.t.firstRunMs)}, match 1 start ${s(R.t.m1StartMs)} first aim ${s(R.t.m1FirstAimMs)} play ${s(R.t.m1PlayMs)} after ${s(R.t.m1AfterMs)}, fresh start: the game's own reset ${s(R.t.reset1GameMs)}, new page interactive after ${s(R.t.reset1Tti)}, match 2 start ${s(R.t.m2StartMs)} first aim ${s(R.t.m2FirstAimMs)} play ${s(R.t.m2PlayMs)} after ${s(R.t.m2AfterMs)}, total ${s(R.t.sessionMs)}`);
    console.log(`[${R.view}] heap/nodes/listeners/geo/tex after GC (gen = page load number):`); for (const m of R.mem) console.log(`   gen ${m.gen} ${m.tag.padEnd(14)} heap ${String(m.heapMB).padStart(6)} MB  rss ${String(m.rssMB == null ? '-' : m.rssMB).padStart(5)} MB  nodes ${String(m.nodes).padStart(6)}  listeners ${String(m.lis).padStart(5)}  geo ${m.geo == null ? '-' : m.geo}  tex ${m.tex == null ? '-' : m.tex}`);
    for (const g of R.growth || []) console.log(`   growth in page ${g.gen} (${g.from} -> ${g.to}): heap ${g.heapMB >= 0 ? '+' : ''}${g.heapMB} MB, browser rss ${g.rssMB == null ? '-' : (g.rssMB >= 0 ? '+' : '') + g.rssMB} MB, nodes ${g.nodes >= 0 ? '+' : ''}${g.nodes}, listeners ${g.lis >= 0 ? '+' : ''}${g.lis}, geometries ${g.geo}, textures ${g.tex}; peak heap ${R.peakMB} MB, peak browser rss ${R.peakRssMB} MB`);
    console.log(`[${R.view}] network (local server, per phase): ` + Object.entries(R.net || {}).map(([k, v]) => `${k} ${v.req} req ${v.MB} MB${v.miss ? ' MISS ' + v.miss : ''}`).join(' | '));
    if (R.errs) console.log(`[${R.view}] errors: ${JSON.stringify(Object.assign({}, R.errs, { allowed: R.errs.allowed.length ? R.errs.allowed : undefined }))}`);
    for (const l of R.layout || []) console.log(`[${R.view}] layout ${l.name.padEnd(16)} ${l.main ? 'MAIN' : 'info'} ${l.hscroll ? 'SIDEWAYS ' : ''}${l.bad.length ? l.bad.length + ' offender(s)' : 'ok'} (${l.n} controls)${l.bad.length ? ': ' + l.bad.slice(0, 3).join(' | ') : ''}`);
    for (const n of R.notes || []) console.log(`[${R.view}] note: ${n}`);
    console.log(`NUM ${R.view} tti_ms=${c.tti != null ? Math.round(c.tti) : ''} cover_ms=${c.cover != null ? Math.round(c.cover) : ''} rig_ms=${c.rig != null ? Math.round(c.rig) : ''} hub_ms=${R.t.hubMs || ''} m1_first_aim_ms=${R.t.m1FirstAimMs || ''} reset_game_ms=${R.t.reset1GameMs || ''} reset_page_tti_ms=${R.t.reset1Tti || ''} peak_heap_mb=${R.peakMB != null ? R.peakMB : ''} peak_rss_mb=${R.peakRssMB || ''} ` + (R.growth || []).map(g => `g${g.gen}_heap_mb=${g.heapMB} g${g.gen}_nodes=${g.nodes} g${g.gen}_lis=${g.lis} g${g.gen}_rss_mb=${g.rssMB}`).join(' ') + ` long_max_ms=${c.longMax || ''}`);
  }
  const fails = all.flatMap(R => R.fails.map(f => `[${R.view}] ${f}`));
  flush();
  try { const out = { when: new Date().toISOString(), ceilings: CEIL, results: all }; const od = process.env.GITHUB_ACTIONS ? path.resolve('result') : path.resolve(__dirname, 'out'); fs.mkdirSync(od, { recursive: true }); fs.writeFileSync(path.join(od, 'acceptance-' + (process.env.ACC_VIEWS || '390x844').replace(/,/g, '_') + '.json'), JSON.stringify(out, null, 1)); } catch (e) {}
  try { if (process.env.GITHUB_STEP_SUMMARY) { const L = ['### Full-session acceptance (backlog 74/75)', '', '| size | first interactive | hub | first aim m1 | fresh start page | peak memory | heap growth | nodes growth | verdict |', '|---|---|---|---|---|---|---|---|---|'];
    for (const R of all) { const c = R.cold || {}, g = (R.growth || []).slice(-1)[0] || {}, s = x => x == null || x === '' ? '-' : r1(x / 1000) + ' s'; L.push(`| ${R.view} | ${s(c.tti)} | ${s(R.t.hubMs)} | ${s(R.t.m1FirstAimMs)} | ${s(R.t.reset1Tti)} | ${R.peakMB != null ? R.peakMB + ' MB heap, ' + (R.peakRssMB || '-') + ' MB rss' : '-'} | ${g.heapMB != null ? g.heapMB + ' MB' : '-'} | ${g.nodes != null ? g.nodes : '-'} | ${R.fails.length ? 'FAIL ' + R.fails.length : 'ok'} |`); }
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, L.join('\n') + '\n\n'); } } catch (e) {}
  const brief = all.map(R => `${R.view} tti ${R.cold && R.cold.tti != null ? r1(R.cold.tti / 1000) + 's' : '-'} heap ${R.peakMB != null ? Math.round(R.peakMB) : '-'} rss ${R.peakRssMB || '-'}MB`).join(', ');
  if (fails.length) { console.log('\nACCEPTANCE FAIL:\n- ' + fails.join('\n- ')); console.log(`FAIL acceptance-session ${fails.length} problem(s): ${brief}`); process.exit(1); }
  console.log(`PASS acceptance-session: ${brief}, ${Math.round((Date.now() - T00) / 1000)}s`); process.exit(0);
})().catch(e => { console.log('ACCEPTANCE CRASH', e && e.message); process.exit(2); });
