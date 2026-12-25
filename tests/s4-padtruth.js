// padtruth (default ON, ?padtruth=0 off): the pull pad never lies. Label is Getting ready while the walk-on window, a noPullUntil window or busy blocks a pull; the timing label after a throw is styled apart from ready; a press in a short (<=450 ms) noPullUntil window is held and starts the pull when it ends (no double-fire, none after pointercancel); longer blocks drop the press. Flag off: nothing changes. No backend: supabase.co is blocked. usage: node tests/s4-padtruth.js [dir]
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, s) => { const fp = path.join(dir, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); let b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] });
  const open = async (qs, vw, tt) => { const ctx = await b.newContext({ viewport: vw || { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${port}/index.html${qs}`, { timeout: 480000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 480000 }); await p.waitForTimeout(1000);
    await p.evaluate(tt => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = tt; persist(); $('login').hidden = true; playNext(); }, tt == null ? 40 : tt);
    await p.waitForFunction(() => typeof S !== 'undefined' && S && S.p && document.getElementById('pullPad'), null, { timeout: 120000 }); return { ctx, p, errs }; };
  const closeIntro = async p => { await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); await p.evaluate(() => { const e = document.getElementById('s4Intro'); if (e) { window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' })); } }); await p.waitForFunction(() => !document.getElementById('s4Intro'), null, { timeout: 8000 }).catch(() => f.push('intro did not close')); await p.waitForFunction(() => S && !S.busy && S.bull !== undefined, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500); };
  // shared in-page helpers
  const H = `window.__w = ms => new Promise(r => setTimeout(r, ms)); window.__pad = document.getElementById('pullPad'); window.__lab = document.getElementById('paLabel'); window.__pa = document.getElementById('pullArea');
    window.__down = (id, type) => __pad.dispatchEvent(new PointerEvent('pointerdown', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true })); window.__up = id => __pad.dispatchEvent(new PointerEvent('pointerup', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true })); window.__cancel = id => __pad.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true }));
    window.__starts = 0; if (!window.__sp) { window.__sp = startPull; startPull = function () { const was = S && S.pulling; const r = window.__sp.apply(this, arguments); if (S && S.pulling && !was) window.__starts++; return r; }; }
    window.__ends = []; for (const k of ['cancelPull', 'release']) { const f0 = window[k]; window[k] = function () { if (S && S.pulling) __ends.push(k + ' at ' + Math.round(performance.now() - S.pullStart) + ' ms ' + String(new Error().stack).split('\\n').slice(2, 5).map(x => x.trim().slice(0, 90)).join(' < ')); return f0.apply(this, arguments); }; }
    window.__reset = async () => { if (S.bull) { S.bull = null; S.cur = 0; startTurn(); await __w(300); } S.noPullUntil = 0; S.busy = false; if (S.pulling) cancelPull(); PADQ.off(); await __w(150); };`;
  const run = async (qs, vw, tt) => { for (let a = 0; ; a++) { try { return await run1(qs, vw, tt); } catch (e) { if (a >= 8 || !/crashed|closed|context/.test(String(e.message))) throw e; console.log('renderer crashed (machine overloaded), retry ' + (a + 1)); try { await b.close(); } catch (x) {} b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }); } } };
  const run1 = async (qs, vw, tt) => {
    const { ctx, p, errs } = await open(qs, vw, tt); await closeIntro(p); await p.evaluate(H);
    const scen = on => p.evaluate(async (on) => { const o = {}; const w = __w, down = __down, up = __up, lab = __lab, pa = __pa;
      o.dflt = !!window.TOPS_PADTRUTH; window.TOPS_PADTRUTH = on; o.flag = !!window.TOPS_PADTRUTH; await __reset();
      // the box is loaded: every window is set and read in one synchronous turn, the pad tick is called by hand, waits poll for a condition
      const tick = (d) => feelPadTick(performance.now() + (d || 0)); const until = async (c, ms) => { const t = performance.now(); while (!c() && performance.now() - t < ms) await w(20); return c(); }; const pastNp = async () => { await until(() => !(S.noPullUntil > performance.now()), 8000); await w(150); };
      tick(); o.readyLabel = lab.textContent; o.readyCls = pa.className;
      // walk-on window
      const vw = V.walking; V.walking = () => true; tick(); o.walkLabel = lab.textContent; o.walkCls = pa.className; let s0 = __starts; down(31); o.walkPulled = !!S.pulling || __starts !== s0; up(31); V.walking = vw; tick(); o.afterWalk = lab.textContent;
      // long noPullUntil (2200 ms block): label not ready, press dropped
      await __reset(); S.noPullUntil = performance.now() + 2200; tick(); o.longLabel = lab.textContent; o.longCls = pa.className; s0 = __starts; down(32); o.longQ = !!PADQ.q; up(32); await pastNp(); o.longStarts = __starts - s0; S.noPullUntil = 0; tick(); o.afterLong = lab.textContent;
      // 450 ms window: press queued, pull starts when it ends, once
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 450; const npEnd = S.noPullUntil; tick(); o.shortLabel = lab.textContent; down(33); o.shortQ = !!PADQ.q; tick(); o.shortLabelHeld = lab.textContent; o.shortEarly = !!S.pulling; down(34); o.second = !S.pulling && __starts === s0;
      await until(() => S.pulling, 6000); o.shortPulling = !!S.pulling; o.shortAfterEnd = S.pullStart >= npEnd - 2; o.shortSrc = S.pullSrc; o.shortOwner = S.padPtr; o.shortLag = S.pressLag; /* both fingers lift in the same turn the pull is seen: a slow machine turned a 300 ms wait into more than the 1.5 s after which the game rightly lets go by itself */ up(34); o.secondUpIgnored = !!S.pulling; o.shortEnds = window.__ends.slice(); const tm0 = S.throwsMade; up(33); o.shortReleased = !S.pulling; o.shortThrew = S.throwsMade - tm0; await w(300); o.shortStarts = __starts - s0;
      await until(() => !S.busy, 15000); await pastNp(); tick(); o.afterShort = lab.textContent; o.afterShortCls = pa.className;
      // 600 ms window (> 450): press dropped, not queued
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 600; down(35); o.midQ = !!PADQ.q; o.midPulled = !!S.pulling; up(35); await pastNp(); await w(300); o.midPulled = o.midPulled || !!S.pulling || __starts !== s0;
      // release before the window ends: nothing starts
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 400; down(36); up(36); await pastNp(); await w(300); o.upFirst = !S.pulling && !PADQ.q && __starts === s0;
      // pointercancel while queued: nothing starts
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 400; down(37); __cancel(37); await pastNp(); await w(300); o.cancelQ = !S.pulling && !PADQ.q && __starts === s0;
      // pointercancel during a queued pull: pull dropped, no throw
      await __reset(); S.noPullUntil = performance.now() + 300; down(38); await until(() => S.pulling, 6000); o.cancelPulling = !!S.pulling; const tm1 = S.throwsMade; __cancel(38); up(38); await w(300); o.cancelAfter = !S.pulling && S.throwsMade === tm1 && !S.busy;
      // window ends while busy: queue dropped, no late pull
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 300; down(41); S.busy = true; await pastNp(); o.busyDropQ = !PADQ.q; S.busy = false; await w(300); o.busyDrop = !S.pulling && __starts === s0; up(41);
      // another pull owns the pad when the queue fires: queue dropped, padPtr untouched
      await __reset(); S.noPullUntil = performance.now() + 300; down(42); S.pulling = true; S.pullSrc = 'key'; S.padPtr = 999; await pastNp(); o.ownQ = !PADQ.q; o.ownPtr = S.padPtr; S.pulling = false; S.pullSrc = null; up(42);
      // turn changes while queued: dropped
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 300; down(43); const cur0 = S.cur; S.cur = 1 - cur0; await pastNp(); await until(() => !PADQ.q, 5000);   /* the pad's own timer drops it: on a loaded box that beat can come later than the window, so the turn stays changed until the queue is gone (or 5 s, and then it fails) */ S.cur = cur0; await w(200); o.turnDrop = !S.pulling && !PADQ.q && __starts === s0; up(43);
      // same player gets the next turn (solo: S.cur does not move, S.turnN does): dropped
      await __reset(); s0 = __starts; S.noPullUntil = performance.now() + 300; down(44); S.turnN = (S.turnN || 0) + 1; await pastNp(); await w(200); o.turnNDrop = !S.pulling && !PADQ.q && __starts === s0; up(44);
      // opponent turn: not queued
      await __reset(); S.noPullUntil = performance.now() + 300; S.cur = 1; S.p[1].ai = true; down(39); o.aiQ = !!PADQ.q || !!S.pulling; S.p[1].ai = false; S.cur = 0; PADQ.off();
      // real throw: label while busy
      await __reset(); down(40); await until(() => S.pulling, 6000); await w(660); up(40); await w(20); tick(); o.busyLabel0 = lab.textContent; o.busyCls0 = pa.className; o.busy0 = !!S.busy; o.timing = S.lastTiming; if (S.busy) { tick(1500); o.busyLabel1 = lab.textContent; o.busyCls1 = pa.className; o.busy1 = !!S.busy; }
      await until(() => !S.busy && !(S.noPullUntil > performance.now()), 30000); await w(400); tick(); o.endLabel = lab.textContent; o.endCls = pa.className;
      return o; }, on);
    return { scen, errs, ctx, p }; };
  const ready = /Hold here to throw/, gr = /Getting ready/;
  // ---- A: flag on ----
  const pg = await run('?s3=1&s4=1'); const rOff = await pg.scen(false); const rOn = await pg.scen(true); const errsAll = pg.errs; await pg.ctx.close();
  if (!rOff.dflt) f.push('flag must default ON (?padtruth=0 is the kill switch)');
  { const k = await run('?s3=1&s4=1&padtruth=0'); const kv = await k.p.evaluate(() => ({ flag: !!window.TOPS_PADTRUTH, pt: document.querySelectorAll('.pa.pt,.pa.ptim').length })); await k.ctx.close(); if (kv.flag || kv.pt) f.push('?padtruth=0 must switch the flag off: ' + JSON.stringify(kv)); }
  { const r = rOn, errs = errsAll, ctx = { close: async () => {} };
    if (!r.flag) f.push('flag not on');
    if (!ready.test(r.readyLabel) || !/ready/.test(r.readyCls)) f.push('ready baseline: ' + r.readyLabel + ' / ' + r.readyCls);
    if (!gr.test(r.walkLabel) || !/off/.test(r.walkCls)) f.push('walk window label ' + r.walkLabel + ' / ' + r.walkCls); if (r.walkPulled) f.push('press in walk window pulled'); if (!ready.test(r.afterWalk)) f.push('ready not back after walk ' + r.afterWalk);
    if (!gr.test(r.longLabel) || !/off/.test(r.longCls)) f.push('2200 ms noPullUntil label ' + r.longLabel + ' / ' + r.longCls); if (r.longQ) f.push('press in 2200 ms window was queued'); if (r.longStarts) f.push('press in 2200 ms window started a pull ' + r.longStarts); if (!ready.test(r.afterLong)) f.push('ready not back after long window ' + r.afterLong);
    if (!gr.test(r.shortLabel)) f.push('450 ms window label ' + r.shortLabel); if (!r.shortQ || !/Keep holding/.test(r.shortLabelHeld)) f.push('press in 450 ms window not queued ' + r.shortQ + ' / ' + r.shortLabelHeld); if (r.shortEarly) f.push('queued press pulled before the window ended'); if (!r.second) f.push('second finger started a pull');
    if (!r.shortPulling || r.shortSrc !== 'pad' || r.shortOwner !== 33) f.push('queued press did not start the pull ' + JSON.stringify([r.shortPulling, r.shortSrc, r.shortOwner])); if (!r.shortAfterEnd) f.push('queued pull started before the window ended'); if (!(r.shortLag < 60)) f.push('queued pull should time from its start, lag ' + r.shortLag);
    if (r.shortStarts !== 1) f.push('double-fire: ' + r.shortStarts + ' pulls started'); if (r.secondUpIgnored !== true) f.push('second finger release ended the pull: ' + JSON.stringify((r.shortEnds || []).slice(-3))); if (!r.shortReleased || r.shortThrew !== 1) f.push('release of queued pull ' + JSON.stringify([r.shortReleased, r.shortThrew])); if (!ready.test(r.afterShort)) f.push('ready not back after queued throw ' + r.afterShort);
    if (r.midQ || r.midPulled) f.push('press in a 600 ms window should drop ' + JSON.stringify([r.midQ, r.midPulled])); if (!r.upFirst) f.push('release before window end still started a pull'); if (!r.cancelQ) f.push('pointercancel while queued still pulled');
    if (!r.cancelPulling) f.push('queued pull did not start for cancel test'); if (!r.cancelAfter) f.push('throw or busy after pointercancel'); if (r.aiQ) f.push('opponent turn press was queued'); if (!r.busyDropQ || !r.busyDrop) f.push('queue should drop when busy at window end ' + JSON.stringify([r.busyDropQ, r.busyDrop])); if (!r.ownQ || r.ownPtr !== 999) f.push('queue overwrote another pull ' + JSON.stringify([r.ownQ, r.ownPtr])); if (!r.turnDrop) f.push('turn change did not drop the queue'); if (!r.turnNDrop) f.push('next turn for the same player did not drop the queue');
    if (!r.busy0 || ready.test(r.busyLabel0) || /(^| )ready( |$)/.test(r.busyCls0)) f.push('busy label looks ready ' + r.busyLabel0 + ' / ' + r.busyCls0);
    if (r.busy0 && !(r.busyLabel0 === r.timing && /ptim/.test(r.busyCls0))) f.push('timing feedback not shown distinct ' + r.busyLabel0 + ' / ' + r.timing + ' / ' + r.busyCls0); if (r.busy1 && (!gr.test(r.busyLabel1) || /ptim/.test(r.busyCls1))) f.push('stale timing still on busy pad ' + r.busyLabel1 + ' / ' + r.busyCls1);
    if (!ready.test(r.endLabel) || /ptim/.test(r.endCls) || !/ready/.test(r.endCls)) f.push('ready not back after throw ' + r.endLabel + ' / ' + r.endCls);
    if (errs.length) f.push('page errors ' + errs.slice(0, 2)); await ctx.close(); }
  // ---- B: flag off: nothing changes ----
  { const r = rOff, errs = [], ctx = { close: async () => {} };
    if (r.flag) f.push('flag should be off'); if (!ready.test(r.readyLabel)) f.push('off: ready baseline ' + r.readyLabel);
    if (!ready.test(r.walkLabel) || !/ready/.test(r.walkCls)) f.push('off: walk window label should stay as src ' + r.walkLabel + ' / ' + r.walkCls);
    if (!ready.test(r.longLabel) || r.longQ || r.longStarts) f.push('off: 2200 ms window as src ' + JSON.stringify([r.longLabel, r.longQ, r.longStarts]));
    if (!ready.test(r.shortLabel) || r.shortQ) f.push('off: 450 ms window press must drop as src ' + JSON.stringify([r.shortLabel, r.shortQ])); if (r.shortStarts !== 1 && r.shortStarts !== 0) f.push('off: odd starts ' + r.shortStarts);
    if (r.midQ) f.push('off: queued in 600 ms window'); if (r.aiQ) f.push('off: AI turn queued');
    if (r.busy0 && r.busyLabel0 !== r.timing) f.push('off: busy label should be the timing as src ' + r.busyLabel0 + ' / ' + r.timing); if (/ptim/.test(r.busyCls0 + r.busyCls1)) f.push('off: ptim class present'); if (r.busy1 && r.busyLabel1 !== r.timing) f.push('off: stale timing should persist as src ' + r.busyLabel1);
    if (errs.length) f.push('off: page errors ' + errs.slice(0, 2)); await ctx.close(); }

  // ---- C: label geometry, both save.totThrows cases, two phones: visible, in the viewport, not under another element, clear of the coach chip ----
  const shotDir = process.env.PT_SHOTS || ''; if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  for (const vw of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) for (const tt of [0, 12]) {
    const tag = `${vw.width}x${vw.height} totThrows=${tt}`; const g = await run('?s3=1&s4=1', vw, tt);
    for (const state of ['getting', 'keep', 'timing']) {
      const o = await g.p.evaluate(async (state) => { const w = ms => new Promise(r => setTimeout(r, ms)); /* the Big Stage walk-on cut (#bsCut) is an opaque layer over the player pane and is removed when the walk-on ends: measure the label after it, not under it */ for (let i = 0; i < 400 && document.getElementById('bsCut'); i++) await w(50); await __reset(); window.TOPS_PADTRUTH = true; const lab = __lab, pa = __pa; const tick = () => feelPadTick(performance.now());
        if (state === 'getting') { S.noPullUntil = performance.now() + 60000; tick(); }
        if (state === 'keep') { S.noPullUntil = performance.now() + 60000; tick(); PADQ.q = { id: 1, t: performance.now() + 60000, np: 1 }; tick(); }
        if (state === 'timing') { S.busy = true; S.lastTiming = 'Flush'; S.throwsMade = (S.throwsMade | 0) + 1; padTT.n = S.throwsMade; padTT.t = performance.now(); tick(); }
        await w(400); const cs = getComputedStyle(lab), r = lab.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; const pe = lab.style.pointerEvents; lab.style.pointerEvents = 'auto'; const top = document.elementFromPoint(cx, cy); const leftTop = document.elementFromPoint(r.left + 3, cy), rightTop = document.elementFromPoint(r.right - 3, cy); lab.style.pointerEvents = pe;
        const chip = document.querySelector('#s4Ft .pk'), cr = chip && chip.className !== undefined && getComputedStyle(chip).display !== 'none' && document.getElementById('s4Ft').classList.contains('on') ? chip.getBoundingClientRect() : null;
        const o = { text: lab.textContent, cls: pa.className, display: cs.display, vis: cs.visibility, op: +cs.opacity, rect: [r.left, r.top, r.right, r.bottom].map(Math.round), vw: innerWidth, vh: innerHeight, seen: document.body.classList.contains('s4m-seen'), ft: document.body.classList.contains('s4ft-on'), chip: cr ? [cr.left, cr.top, cr.right, cr.bottom].map(Math.round) : null,
          topOk: !!top && (top === lab || lab.contains(top)), edgesOk: [leftTop, rightTop].every(e => e && (e === lab || lab.contains(e))), topTag: top ? (top.id || top.className || top.tagName) : null };
        S.noPullUntil = 0; S.busy = false; S.lastTiming = null; PADQ.off(); return o; }, state);
      const want = { getting: /Getting ready/, keep: /Keep holding/, timing: /Flush/ }[state]; const where = `${tag} ${state}`;
      if (!want.test(o.text)) f.push(`${where}: label text ${o.text}`);
      if (o.display === 'none' || o.vis !== 'visible' || !(o.op >= 0.5)) f.push(`${where}: label hidden ${o.display}/${o.vis}/${o.op} seen=${o.seen} ft=${o.ft}`);
      if (!(o.rect[0] >= 0 && o.rect[1] >= 0 && o.rect[2] <= o.vw && o.rect[3] <= o.vh && o.rect[2] - o.rect[0] > 20)) f.push(`${where}: label outside viewport ${o.rect}`);
      if (!o.topOk || !o.edgesOk) f.push(`${where}: label covered by ${o.topTag}`);
      if (o.chip && !(o.rect[2] < o.chip[0] || o.rect[0] > o.chip[2] || o.rect[3] < o.chip[1] || o.rect[1] > o.chip[3])) f.push(`${where}: label overlaps the coach chip ${o.rect} vs ${o.chip}`);
      console.log(where, JSON.stringify(o)); if (shotDir && state !== 'timing') { await g.p.evaluate(async state => { S.noPullUntil = performance.now() + 60000; feelPadTick(performance.now()); if (state === 'keep') { PADQ.q = { id: 1, t: performance.now() + 60000, np: 1 }; feelPadTick(performance.now()); } await new Promise(r => setTimeout(r, 300)); }, state); await g.p.screenshot({ path: path.join(shotDir, `padtruth-${vw.width}x${vw.height}-t${tt}-${state}.png`) }); await g.p.evaluate(() => { S.noPullUntil = 0; PADQ.off(); }); }
    }
    if (g.errs.length) f.push(`${tag}: page errors ${g.errs.slice(0, 2)}`); await g.ctx.close();
  }
  console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS s4-padtruth (walk and noPullUntil windows say Getting ready, 450 ms press queued and starts once at the end, 600 ms and 2200 ms presses drop, release/cancel/AI never start a pull, timing label distinct while busy then Getting ready then ready, flag off as src)'); await b.close(); srv.close(); process.exit(f.length ? 1 : 0);
})();
