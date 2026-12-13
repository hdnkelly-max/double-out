// Throw input latency: real touch (CDP Input.dispatchTouchEvent) on the pull pad -> first pull state / first frame. Local file server only; supabase and CDNs aborted.
// Reports, per press: queue = handler start - OS event timeStamp, sync = pad handler duration (startPull included), pulling = S.pulling true after the handler,
// raf1 = first animation frame after the press (the frame that draws the pull), raf2 = the frame after. All ms from the event timeStamp.
// Also a synthetic pointerdown made at the start of an animation frame: sync = pad handler, poseFrameStart = press to the moment V.frame (the 3D pose draw) reads the pull, poseFrameEnd = V.frame returned.
// usage: node tests/input-latency.js [dir] [cpuSlowdown=1] [presses=6] [query]   Gate: the synthetic path (handler under 16 ms, pull shown by the pad in the same frame, press to the pose draw under BUDGET, default 100 ms). Real-touch numbers are informational: headless software GL frames are 100-300 ms.
// ?inputlat=0 is the kill switch for the behaviour change; pass it as [query] to compare.
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SLOW = +(process.argv[3] || 1), N = +(process.argv[4] || 6), QS = process.argv[5] || ''; const BUDGET = +(process.env.BUDGET || 100); const f = [], out = {};
(async () => {
  const { chromium } = require('playwright');
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': u.endsWith('.html') ? 'text/html' : u.endsWith('.js') ? 'text/javascript' : u.endsWith('.json') ? 'application/json' : u.endsWith('.webp') ? 'image/webp' : u.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/setPointerCapture/.test(e.message)) errs.push(e.message); });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => { if (/supabase/.test(r.request().url())) out.supabaseBlocked = (out.supabaseBlocked || 0) + 1; r.abort(); });
  const cdp = await ctx.newCDPSession(p); if (SLOW > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} window.__m = []; window.__long = []; window.__pend = null; window.__fr = []; { const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => o(t => { if (window.__pend) { const f = window.__pend; window.__pend = null; f(); } const s = performance.now(); try { cb(t); } finally { window.__fr.push(performance.now() - s); if (window.__fr.length > 400) window.__fr.shift(); } }); } try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); } catch (e) {} });
  await p.goto(base + '?s3=1&s4=1' + (QS ? '&' + QS.replace(/^[?&]/, '') : ''), { timeout: 240000, waitUntil: 'commit' });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 0; persist(); $('login').hidden = true; playNext(); });
  await p.waitForFunction(() => S && S.bull && !S.busy, null, { timeout: 120000 }).catch(() => {}); await p.waitForFunction(() => { const it = document.getElementById('intro'); return !it || !it.classList.contains('show'); }, null, { timeout: 20000 }).catch(() => f.push('intro card never closed'));
  await p.evaluate(() => { const pad = document.getElementById('pullPad'); window.__cur = null;
    pad.addEventListener('pointerdown', e => { const h0 = window.__h0; const m = { ts: e.timeStamp, h0, after: performance.now(), pulling: !!S.pulling, pulledAt: S.pulling ? performance.now() : -1, trusted: e.isTrusted, gate: { busy: S.busy, np: S.noPullUntil ? Math.round(S.noPullUntil - performance.now()) : 0, walk: !!V.walking(), q: !!(typeof PADQ !== 'undefined' && PADQ.q), can: padCanPull(), bull: !!S.bull } }; window.__cur = m; requestAnimationFrame(t1 => { m.raf1 = performance.now(); m.raf1cb = t1; m.padCls = document.getElementById('pullPad').className; requestAnimationFrame(() => { m.raf2 = performance.now(); }); }); window.__m.push(m); }, false);
    addEventListener('pointerdown', e => { window.__h0 = performance.now(); }, true); });
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; }; const mx = a => a.length ? +Math.max(...a).toFixed(1) : null;
  // SYNTHETIC: a pointerdown made at the very start of an animation frame (before the game's own frame callback), so the number is the code path itself:
  // sync = pad handler incl. startPull; frame = the same frame's callbacks until the pad shows the pull; done = press to end of that frame's callbacks.
  const syn = [];
  for (let i = 0, tries = 0; i < N && tries < N + 4; i++, tries++) {
    await p.waitForFunction(() => { const a = document.getElementById('pullPad'); return S && !S.busy && !S.done && !S.pulling && padCanPull() && !(S.noPullUntil && performance.now() < S.noPullUntil) && a && a.offsetParent !== null; }, null, { timeout: 60000 }).catch(() => f.push('pad not ready for synthetic press ' + i)); await p.waitForTimeout(700);
    const m = await p.evaluate(() => new Promise(res => { const pad = document.getElementById('pullPad'); const r = {}; const vf = V.frame, fpt = feelPadTick; let ok = true; V.frame = function () { if (ok && S.pulling && r.t0 && !r.vf0) { r.vf0 = performance.now() - r.t0; r.pad0 = PA.className; } const a = performance.now(); const x = vf.apply(this, arguments); if (r.vf0 && !r.vf1) r.vf1 = performance.now() - r.t0; return x; }; window.__pend = () => { r.t0 = performance.now(); pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, pointerType: 'touch', bubbles: true, cancelable: true, clientX: 195, clientY: 700 })); r.sync = performance.now() - r.t0; r.pulling = !!S.pulling; r.gate = { busy: S.busy, np: S.noPullUntil ? Math.round(S.noPullUntil - performance.now()) : 0, can: padCanPull(), q: !!PADQ.q, bull: !!S.bull }; setTimeout(() => { r.done = performance.now() - r.t0; r.padCls = PA.className; r.stillPulling = !!S.pulling; setTimeout(() => { V.frame = vf; pad.dispatchEvent(new PointerEvent('pointerup', { pointerId: 77, pointerType: 'touch', bubbles: true, cancelable: true })); res(r); }, 250); }, 0); }; }));
    if (!m.pulling && m.gate && (m.gate.np > 0 || m.gate.busy)) { i--; continue; } /* the intro card's 450 ms hold-off was still running: not a sample */ if (!m.pulling) f.push('synthetic press ' + i + ' did not start a pull synchronously ' + JSON.stringify(m)); else syn.push(m);
    await p.waitForFunction(() => S && !S.busy || S.done, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(300);
  }
  out.syn = { n: syn.length, sync: { med: med(syn.map(x => x.sync)), max: mx(syn.map(x => x.sync)) }, done: { med: med(syn.map(x => x.done)), max: mx(syn.map(x => x.done)) }, poseFrameStart: { med: med(syn.map(x => x.vf0)), max: mx(syn.map(x => x.vf0)) }, poseFrameEnd: { med: med(syn.map(x => x.vf1)), max: mx(syn.map(x => x.vf1)) } };
  out.padShownSameFrame = syn.filter(x => /pulling/.test(x.padCls || '')).length; if (syn.length && !out.padShownSameFrame) f.push('pad never showed the pull in the press frame: ' + syn.map(x => x.padCls).join(' | ')); if (!syn.length) f.push('no synthetic press started a pull');
  out.frameCb = await p.evaluate(() => { const a = window.__fr.slice().sort((x, y) => x - y); return a.length ? { med: +a[a.length >> 1].toFixed(1), p90: +a[Math.floor(a.length * .9)].toFixed(1), n: a.length } : null; });
  const meas = [];
  for (let i = 0; i < N; i++) {
    await p.waitForFunction(() => { const a = document.getElementById('pullPad'); return S && !S.busy && !S.done && !S.pulling && padCanPull() && !(S.noPullUntil && performance.now() < S.noPullUntil) && a && a.offsetParent !== null; }, null, { timeout: 60000 }).catch(() => f.push('pad not ready for press ' + i)); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const a = document.getElementById('pullPad').getBoundingClientRect(); return { x: a.x + a.width / 2, y: a.y + a.height / 2, thr0: S.throwsMade | 0 }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }); await p.waitForTimeout(300);
    const m = await p.evaluate(() => { const m = window.__cur; return m && { queue: m.h0 - m.ts, sync: m.after - m.h0, pulling: m.pulling, raf1: m.raf1 - m.ts, raf2: m.raf2 - m.ts, pad: m.padCls, gate: m.gate, nowPulling: !!S.pulling }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(100);
    if (m && m.pulling) meas.push(m);
    await p.waitForFunction(t => (S.throwsMade | 0) > t, r.thr0, { timeout: 8000 }).catch(() => {});
    await p.waitForFunction(() => S && !S.busy || S.done, null, { timeout: 30000 }).catch(() => {});
  }
  out.cpu = SLOW; out.qs = QS; out.n = meas.length; out.first = meas[0] && Object.fromEntries(Object.entries(meas[0]).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(1) : v]));
  for (const k of ['queue', 'sync', 'raf1', 'raf2']) { out[k] = { med: med(meas.map(x => x[k])), max: mx(meas.map(x => x[k])) }; }
  out.longTasks = await p.evaluate(() => window.__long.slice(-8));
  if (!meas.length) f.push('no real touch press started a pull');
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  if (out.syn.sync.med > 16) f.push(`pad handler median ${out.syn.sync.med} ms (over 16)`); if (out.syn.poseFrameStart.med > BUDGET) f.push(`press to the frame that draws the pull starts ${out.syn.poseFrameStart.med} ms (over ${BUDGET})`);
  console.log(JSON.stringify(out)); console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS input-latency (cpu x' + SLOW + ')'); await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})();
