// Cold phone first-throw check (proxy for a real iPhone, doc 153 order 5): fresh profile, phone viewport + touch, CPU throttled, real touch events
// (CDP Input.dispatchTouchEvent) hold on the pull pad then release. Reports load-to-ready, new-career-to-pad, release-to-landing, long frames.
// usage: node tests/cold-phone-first-throw.js [dir] [cpuSlowdown=4]
const path = require('path'); const http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SLOW = +(process.argv[3] || 4); const f = [], out = {};
(async () => {
  const { chromium } = require('playwright');
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': u.endsWith('.html') ? 'text/html' : u.endsWith('.js') ? 'text/javascript' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : u.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) errs.push(e.message); });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW }); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} window.__long = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); } catch (e) {} });
  const t0 = Date.now(); await p.goto(base + '?s3=1&s4=1', { timeout: 240000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 300000 }); out.loadToReadyMs = Date.now() - t0; await p.waitForTimeout(1500);
  const t1 = Date.now(); await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 0; persist(); $('login').hidden = true; playNext(); });
  await p.waitForFunction(() => S && !S.bull ? true : (S && S.bull ? (S.bull = null, S.cur = 0, S.legStarter = 0, startTurn(), true) : false), null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => { const it = document.getElementById('intro'); if (it) it.classList.remove('show'); }); 
  await p.waitForFunction(() => { const a = document.getElementById('pullPad'); return S && !S.busy && !S.done && a && a.offsetParent !== null && a.getBoundingClientRect().width > 20; }, null, { timeout: 120000 }).catch(() => f.push('pull pad never became usable'));
  out.newCareerToPadMs = Date.now() - t1;
  const r = await p.evaluate(() => { const a = document.getElementById('pullPad').getBoundingClientRect(); return { x: a.x + a.width / 2, y: a.y + a.height / 2, thr0: S.throwsMade | 0, log0: (S.log || []).length }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }); await p.waitForTimeout(650);
  const held = await p.evaluate(() => !!(S && S.pulling)); if (!held) f.push('touch on the pad did not start a pull');
  const tr = Date.now(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const landed = await p.waitForFunction(l => (S.log || []).length > l, r.log0, { timeout: 8000 }).then(() => true).catch(() => false); out.releaseToLandingMs = Date.now() - tr; if (!landed) f.push('no dart landed after release');
  const fin = await p.evaluate(() => ({ thr: S.throwsMade | 0, hit: (S.log || []).slice(-1)[0] || null, long: window.__long.slice(), timing: S.lastTiming || null })); out.final = fin; if (fin.thr <= r.thr0) f.push('throw not counted');
  out.longTasks = { n: fin.long.length, over200: fin.long.filter(x => x > 200).length, max: Math.max(0, ...fin.long) }; out.cpuSlowdown = SLOW;
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(JSON.stringify(out)); console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS cold-phone-first-throw (cpu x' + SLOW + ')'); await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})();
