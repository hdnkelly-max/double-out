// first-throw delay under a throttled slow phone profile (CPU 4x, 1.6 Mbps down). usage: node tests/s4-padwarm-measure.js [dir] [runs]. Measurement only, no pass/fail.
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, s) => { const fp = path.join(dir, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${port}/index.html${qs}`, { timeout: 240000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 0; persist(); $('login').hidden = true; playNext(); });
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && document.getElementById('pullPad'), null, { timeout: 120000 }); return { ctx, p, errs }; };
  const closeIntro = async p => { await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); await p.evaluate(() => { const e = document.getElementById('s4Intro'); if (e) { window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); } }); await p.waitForFunction(() => !document.getElementById('s4Intro'), null, { timeout: 8000 }).catch(() => f.push('intro did not close')); await p.waitForFunction(() => S && !S.busy && S.bull !== undefined, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500); };
  const N = +process.argv[3] || 4; const res = { off: [], on: [] };
  for (let r = 0; r < N; r++) for (const on of [0, 1]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, rt => rt.abort());
    await p.goto(`http://127.0.0.1:${port}/index.html?s3=1&s4=1${on ? '&padwarm=1' : ''}`, { timeout: 240000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 0; persist(); $('login').hidden = true; });
    await p.evaluate(() => { window.__m = { t0: performance.now(), ready: -1, flash: 0, last: 0, press: null }; const lab = document.getElementById('paLabel'); const tick = () => { const n = performance.now(); if (window.__m.last) { if (/Getting ready/.test(lab.textContent)) window.__m.flash += n - window.__m.last; } window.__m.last = n; if (window.__m.ready < 0 && typeof S !== 'undefined' && S && S.p && !document.getElementById('s4Intro') && padCanPull()) window.__m.ready = Math.round(n - window.__m.t0); requestAnimationFrame(tick); }; requestAnimationFrame(tick); playNext(); });
    await p.waitForFunction(() => window.__m.ready >= 0, null, { timeout: 120000 }).catch(() => {});
    const m = await p.evaluate(() => ({ ready: window.__m.ready, flash: Math.round(window.__m.flash), warm: window.TOPS_PADWARM_DONE || 0 }));
    // press at the earliest moment the intro card is gone: how long until the pull actually starts
    const pr = await p.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); } S.noPullUntil = 0; S.busy = true; await w(30); const pad = document.getElementById('pullPad'); const t = performance.now(); pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 41, pointerType: 'touch', bubbles: true, cancelable: true })); S.busy = false; let d = -1; for (let i = 0; i < 200; i++) { if (S.pulling) { d = Math.round(performance.now() - t); break; } await w(5); } try { pad.dispatchEvent(new PointerEvent('pointerup', { pointerId: 41, pointerType: 'touch', bubbles: true, cancelable: true })); cancelPull(); } catch (e) {} return d; });
    res[on ? 'on' : 'off'].push({ ...m, pullStartMs: pr }); await ctx.close(); console.log(on ? 'on ' : 'off', JSON.stringify(res[on ? 'on' : 'off'].slice(-1)[0]));
  }
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  for (const k of ['off', 'on']) console.log(k, 'median ready', med(res[k].map(x => x.ready)), 'ms; median label shown', med(res[k].map(x => x.flash)), 'ms; median pull start after a press', med(res[k].map(x => x.pullStartMs)), 'ms; runs', res[k].length);
  await b.close(); srv.close();
})();
