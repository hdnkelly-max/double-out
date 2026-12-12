// S4 cold-phone fixes: pad says "Getting ready" while busy, an early press is held up to 1.5 s, the intro card never swallows a held pull's release. usage: node tests/s4-padq.js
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
  // ---- A: S4 on ----
  { const { ctx, p, errs } = await open('?s3=1&s4=1');
    // intro card up: a held pull's release must pass through
    await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 60000 }).catch(() => f.push('no s4 intro card to test'));
    const rel = await p.evaluate(() => { const o = {}; const was = S.pulling; S.pulling = true; let seen = 0; const h = () => seen++; document.addEventListener('pointerup', h); const ev = new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'touch' }); document.dispatchEvent(ev); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true })); o.reached = seen; o.prevented = ev.defaultPrevented; document.removeEventListener('pointerup', h); S.pulling = was; return o; });
    if (!rel.reached || rel.prevented) f.push('intro card swallowed a held pull release ' + JSON.stringify(rel));
    const wait = await p.evaluate(async () => { const o = {}; S.pulling = true; await new Promise(r => setTimeout(r, 400)); o.during = !!document.getElementById('s4Intro'); S.pulling = false; return o; });
    await closeIntro(p);
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const o = {}; const pad = document.getElementById('pullPad'), pa = document.getElementById('pullArea'), lab = document.getElementById('paLabel');
      const down = id => pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true })); const up = id => pad.dispatchEvent(new PointerEvent('pointerup', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true }));
      if (S.bull) { S.bull = null; S.cur = 0; startTurn(); await w(300); } S.noPullUntil = 0; S.busy = true; await w(250); o.label = lab.textContent; o.cls = pa.className;
      down(11); await w(300); o.labelQ = lab.textContent; o.pullingEarly = !!S.pulling; S.busy = false; await w(200); o.queued = !!S.pulling; o.src = S.pullSrc; o.lag = S.pressLag; up(11); await w(100); o.released = !S.pulling;
      for (let i = 0; i < 30 && S.busy; i++) await w(100); S.busy = false; await w(300); if (S.pulling) { try { cancelPull(); } catch (e) {} }
      S.busy = true; await w(100); down(12); await w(1800); S.busy = false; await w(200); o.expired = !S.pulling; S.busy = true; await w(100);
      down(13); up(13); await w(100); S.busy = false; await w(200); o.upFirst = !S.pulling; S.busy = true; await w(100);
      S.cur = 1; S.p[1].ai = true; down(14); await w(100); S.busy = false; await w(200); o.aiTurn = !S.pulling; S.cur = 0; S.p[1].ai = false; S.busy = true; await w(100);
      down(15); await w(100); down(16); S.busy = false; await w(200); o.owner = S.padPtr; up(16); await w(100); o.secondIgnored = !!S.pulling; up(15); await w(100); o.ownerReleased = !S.pulling;
      S.busy = true; await w(100); down(17); window.dispatchEvent(new Event('blur')); S.busy = false; await w(200); o.blurDrop = !S.pulling; S.busy = false; return o; });
    if (!/Getting ready/.test(r.label) || !/off/.test(r.cls)) f.push('busy pad should say Getting ready and be dim: ' + r.label + ' / ' + r.cls); if (!/Keep holding/.test(r.labelQ)) f.push('queued press label ' + r.labelQ);
    if (r.pullingEarly) f.push('a press while busy started a pull at once'); if (!r.queued || r.src !== 'pad') f.push('queued press did not start when ready ' + JSON.stringify([r.queued, r.src])); if (!(r.lag < 60)) f.push('queued pull should time from the start, press lag ' + r.lag); if (!r.released) f.push('release after a queued pull did nothing');
    if (!r.expired) f.push('a press older than 1.5 s still started a pull'); if (!r.upFirst) f.push('a press released before ready still started a pull'); if (r.owner !== 15 || !r.secondIgnored || !r.ownerReleased) f.push('single pointer ownership ' + JSON.stringify([r.owner, r.secondIgnored, r.ownerReleased])); if (!r.blurDrop) f.push('window blur should drop a queued press'); if (!r.aiTurn) f.push('a press during the opponent turn was queued');
    if (errs.length) f.push('page errors ' + errs.slice(0, 2)); await ctx.close(); }
  // ---- B: S4 off and ?padtruth=0 (the legacy pad): nothing changes ----
  { const { ctx, p } = await open('?s3=1&s4=0&padtruth=0');
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const pad = document.getElementById('pullPad'), lab = document.getElementById('paLabel'); S.bull = null; S.noPullUntil = 0; S.busy = true; await w(300); const o = { label: lab.textContent };
      pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 21, pointerType: 'touch', bubbles: true, cancelable: true })); S.busy = false; await w(300); o.pulled = !!S.pulling; return o; });
    if (/Getting ready/.test(r.label) || r.pulled) f.push('S4 off must not change the pad: ' + JSON.stringify(r)); await ctx.close(); }
  // ---- B2: S4 off, padtruth default (ON): the truthful label shows while busy, a press is not queued (queueing is S4 only) ----
  { const { ctx, p } = await open('?s3=1&s4=0');
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const pad = document.getElementById('pullPad'), lab = document.getElementById('paLabel'); S.bull = null; S.noPullUntil = 0; S.busy = true; await w(300); const o = { label: lab.textContent, flag: !!window.TOPS_PADTRUTH };
      pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 22, pointerType: 'touch', bubbles: true, cancelable: true })); S.busy = false; await w(300); o.pulled = !!S.pulling; return o; });
    if (!r.flag || !/Getting ready/.test(r.label) || r.pulled) f.push('S4 off with the default padtruth: label should read Getting ready and no press queued: ' + JSON.stringify(r)); await ctx.close(); }
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-padq (Getting ready while busy, early press held 1.5 s then pulls from that start, expiry and early release drop it, AI turn not queued, intro card waits and never swallows a held release, S4 off unchanged)'); await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})();
