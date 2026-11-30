// Big Stage frame cost (Producer 14:00: a match-engine performance pass with Experience). node tests/s4-bigstage-perf.js [dir]
//  iPhone 13 profile (390x844, touch) on headless Chromium + SwiftShader. SwiftShader draws on the CPU, so absolute fps is NOT a phone's; the
//  signal is the ratio between modes on the same build, and the CPU time spent inside renderer.render (three's per-frame submit cost).
//  Env: CUTS=1 (force Big Stage cuts in the opponent's window)  LEVELS=0,6 (Pub, Palace)  MODES='?s4=1&bs=0,?s4=1' (first = baseline, last = compared; '&pc=0' turns Engine's covered-rows skip off)
//       DSF=1 (device pixel ratio)  CPU=4 (CDP CPU slow-down; 1 = none). One career match per level and mode:
//   aim   : my turn, 4 s idle aim + 3 s dragging the aim (the throw's own frames: nothing new may cost here)
//   their : 8 s of the opponent's visits (where Big Stage cuts and calls happen); cut-frames = frames with #bsCut on screen
//  Per window: frames, mean / p50 / p95 / p99 frame ms, frames over 50 ms, render ms (mean/p95), draw calls per render, JS heap MB.
//  FAILS only if the aim window's p95 in the last mode is more than 15% (and 2 ms) worse than the first at the same level: rule zero, the throw.
//  Prints the table either way.
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const LEVELS = (process.env.LEVELS || '0,6').split(',').map(Number), DSF = +(process.env.DSF || 1), CPU = +(process.env.CPU || 4), MODES = (process.env.MODES || '?s4=0,?s4=1').split(',');
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const rows = [], fail = [];
  // per window: rAF intervals, plus the CPU time inside renderer.render (three's submit cost: the part a phone's CPU pays per frame), how many
  //  frames a Big Stage cut covered (#bsCut.on), and draw calls per render
  const frames = (p, ms) => p.evaluate(ms => new Promise(res => { const t = [], rt = []; let last = performance.now(), acc = 0, cov = 0; const R = window.TOPS_R; let calls = 0, n = 0; const t0 = performance.now();
    const o = R && R.render; if (o) R.render = function () { const a = performance.now(); try { return o.apply(this, arguments); } finally { acc += performance.now() - a; try { calls += R.info.render.calls; n++; } catch (e) {} } };
    const f = now => { t.push(now - last); last = now; rt.push(acc); acc = 0; if (document.querySelector('#bsCut.on')) cov++; if (now - t0 < ms) requestAnimationFrame(f); else { if (o) R.render = o; res({ t: t.slice(1), rt: rt.slice(1), cov, calls: n ? calls / n : null, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }); } };
    requestAnimationFrame(f); }), ms);
  const stat = r => { const t = r.t.slice().sort((a, c) => a - c), q = k => t[Math.min(t.length - 1, Math.floor(k * t.length))] || 0, mean = t.reduce((a, c) => a + c, 0) / Math.max(1, t.length);
    return { n: t.length, mean: +mean.toFixed(1), p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), p99: +q(.99).toFixed(1), over50: t.filter(x => x > 50).length, rmean: r.rt ? +(r.rt.reduce((a, c) => a + c, 0) / Math.max(1, r.rt.length)).toFixed(2) : null, rp95: r.rt ? +r.rt.slice().sort((a, c) => a - c)[Math.floor(.95 * r.rt.length)].toFixed(2) : null, cov: r.cov, calls: r.calls != null ? Math.round(r.calls) : null, heap: r.heap }; };
  for (const lv of LEVELS) for (const md of MODES) { const on = md;
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: DSF }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    if (/pc=0/.test(md)) await p.addInitScript(() => { window.TOPS_PANECOVER = 0; });   /* engine's covered-rows skip off, for the before/after */
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + md, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; save.walkon = 'off'; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(t => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[t]; beginMatch({ mode: 'career', tier: t, p0: 'Hayden', oppKey: n.oppKey, oppName: t >= 6 ? 'Phil Hona' : 'Big Mal', oppAvg: T.avg, legs: T.legs, start: 501 }); if (t >= 6) S.s3 = { id: 'worlds', round: 'F', level: 6 }; }, lv);
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 120000) { st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    await p.waitForTimeout(1500);
    const idle = await frames(p, 4000);
    const dragP = frames(p, 3000); await p.mouse.move(195, 200); await p.mouse.down(); for (let i = 0; i < 28; i++) { await p.mouse.move(150 + (i % 7) * 12, 170 + (i % 5) * 9); await p.waitForTimeout(100); } await p.mouse.up(); const drag = await dragP;
    // throw three darts quickly, then measure the opponent's visit(s)
    for (let i = 0; i < 3; i++) { await p.evaluate(() => { if (S && S.cur === 0 && !S.busy) { S.busy = true; land(gauss() * 15, -160 + gauss() * 15); } }); await p.waitForTimeout(900); }
    // CUTS=1: Big Stage cuts on demand through the opponent's window (crowd / stage shots back to back), so the cost of a cut being up is measured
    //  even when the match itself doesn't call one in 8 s (the Pub rarely does)
    if (process.env.CUTS === '1' && /s4=1/.test(md) && !/bs=0/.test(md)) await p.evaluate(async lv => { const B = window.TOPS_BIGSTAGE; if (!B) return; const room = lv >= 6 ? 'palace' : 'pub', ART = { pub: ['pub'], palace: ['palace', 'tour'] }[room]; try { await Promise.race([B.load(ART.map(a => 'crowd_' + a)), new Promise(r => setTimeout(r, 8000))]); } catch (e) {} const shots = ['crowd', 'crowd', 'crowd', 'crowd']; let i = 0;
      const go = () => { if (i >= shots.length) return; B.cut({ shot: shots[i], crowd: room, seed: 7 + i++, who: 'Caller', line: 'Big Mal to throw', ms: 1900 }).then(go, go); }; go(); }, lv);
    const their = await frames(p, 8000);
    const aim = stat({ t: idle.t.concat(drag.t), rt: idle.rt.concat(drag.rt), cov: idle.cov + drag.cov, calls: (idle.calls + drag.calls) / 2, heap: drag.heap });
    rows.push({ level: lv, s4: md, aim, their: stat(their), pe: pe.slice(0, 2) }); await ctx.close();
    console.log(JSON.stringify(rows[rows.length - 1]));
  }
  for (const lv of LEVELS) { const a = rows.find(r => r.level === lv && r.s4 === MODES[0]), c = rows.find(r => r.level === lv && r.s4 === MODES[MODES.length - 1]); if (!a || !c) continue;
    const d = c.aim.p95 - a.aim.p95; if (d > 2 && c.aim.p95 > a.aim.p95 * 1.15) fail.push(`level ${lv}: aim p95 ${a.aim.p95} -> ${c.aim.p95} ms with ${MODES[MODES.length - 1]}`); }
  console.log('\nlevel mode             | aim: frames mean p95 >50ms render-ms(mean/p95) calls | their: frames mean p95 >50ms render-ms(mean/p95) calls cut-frames');
  rows.forEach(r => console.log(`${r.level}     ${r.s4.padEnd(16)} | ${r.aim.n} ${r.aim.mean} ${r.aim.p95} ${r.aim.over50} ${r.aim.rmean}/${r.aim.rp95} ${r.aim.calls} | ${r.their.n} ${r.their.mean} ${r.their.p95} ${r.their.over50} ${r.their.rmean}/${r.their.rp95} ${r.their.calls} ${r.their.cov}`));
  await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-bigstage-perf');
})();
