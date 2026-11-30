// S4 Big Stage perf (Producer 14:00): under an opaque Big Stage cut the engine scissors out the player-pane rows the cut hides (game4.js paneCover).
//  usage: [DPR=3] node tests/s4-pane-cover.js [dir]. One career match at 390x844 DPR 2 (or DPR) with ?s4=1, a cut forced over the player pane:
//   - no cut: the player pane's scissor is its full height
//   - cut up (full opacity): scissor height = pane - covered + 1 px safety, never 0 (the faceCam pass always runs), the visible strip below the
//     cut is still drawn: same pixels (within the crowd's idle motion) as with the skip off (TOPS_PANECOVER=0, same page)
//   - cut closing (class 'out'): full height again on the next frame
//   - ?s4=0: the skip is off (full height) even if a #bsCut appears
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const boot = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: +(process.env.DPR || 2) }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; save.walkon = 'off'; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(() => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[0]; beginMatch({ mode: 'career', tier: 0, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Big Mal', oppAvg: T.avg, legs: T.legs, start: 501 }); });
    const t0 = Date.now(); while (Date.now() - t0 < 90000) { const st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } return S.cur === 0 && !S.busy ? 'my' : 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const st = getComputedStyle(document.documentElement); window.__paneH = parseFloat(st.getPropertyValue('--lk-ph')) || 0; });
    return { ctx, p }; };
  // the player pane's scissor: the one whose bottom-up y is the pane's bottom edge (canvas height - (py + ph))
  const paneSc = async (p, ms) => { await p.evaluate(() => { window.__all = []; const R = window.TOPS_R; if (!R.__spy2) { const ss = R.setScissor; R.setScissor = function (x, y, w, h) { window.__all.push([y, h]); return ss.apply(this, arguments); }; R.__spy2 = 1; } }); await p.waitForTimeout(ms);
    return p.evaluate(() => { const st = getComputedStyle(document.documentElement), ph = window.__paneH, Hh = window.TOPS_R.domElement.clientHeight, y0 = Hh - (parseFloat(st.getPropertyValue('--lk-py')) + ph), a = window.__all.filter(v => Math.abs(v[0] - y0) < 2 && v[1] > 0 && v[1] <= ph + 1); return a.length ? a.slice(-6).map(v => v[1]) : null; }); };
  { const { ctx, p } = await boot('?s4=1'); const pane = await p.evaluate(() => { const st = getComputedStyle(document.documentElement); return ['--lk-px', '--lk-py', '--lk-pw', '--lk-ph'].map(v => parseFloat(st.getPropertyValue(v))); }); out.pane = pane;
    out.none = await paneSc(p, 600); if (!out.none || out.none.some(h => Math.abs(h - pane[3]) > 1)) fail.push('no cut: scissor not the full pane ' + JSON.stringify(out.none));
    // Experience's Big Stage when it's in the build (exp-s4-bigstage); otherwise a stand-in with the same contract (#bsCut, opaque, class 'on', over
    //  the pane, cropped above the score bug), which is all the engine reads
    out.real = await p.evaluate(() => !!window.TOPS_BIGSTAGE);
    const ok = await p.evaluate(() => { if (window.TOPS_BIGSTAGE) return TOPS_BIGSTAGE.load(['crowd_pub']).then(() => { TOPS_BIGSTAGE.cut({ shot: 'crowd', crowd: 'pub', seed: 7, who: 'Caller', line: 'Big Mal to throw', ms: 9000 }); return true; });
      const st = getComputedStyle(document.documentElement), v = k => st.getPropertyValue(k), e = document.createElement('div'); e.id = 'bsCut';
      Object.assign(e.style, { position: 'fixed', left: v('--lk-px'), top: v('--lk-py'), width: v('--lk-pw'), height: (parseFloat(v('--lk-ph')) - 32) + 'px', background: '#0a0b0e', zIndex: 31, opacity: 0, transition: 'opacity .14s linear' });
      document.body.appendChild(e); requestAnimationFrame(() => requestAnimationFrame(() => { e.classList.add('on'); e.style.opacity = 1; })); return true; }).catch(() => false);
    await p.waitForTimeout(900); await p.waitForFunction(() => { const e = document.querySelector('#bsCut.on'); return e && +getComputedStyle(e).opacity > .999; }, null, { timeout: 5000 }).catch(() => {}); out.cut = await p.evaluate(() => { const e = document.querySelector('#bsCut'); const r = e && e.getBoundingClientRect(); return r ? [r.top, r.height, getComputedStyle(e).opacity] : null; });
    out.ok = ok; if (!ok || !out.cut) fail.push('no cut drawn'); else {
      out.under = await paneSc(p, 600); const want = Math.max(1, pane[3] - (Math.floor(out.cut[0] + out.cut[1] - pane[1]) - 1));
      if (!out.under || out.under.some(h => Math.abs(h - want) > 1)) fail.push(`cut up: scissor ${JSON.stringify(out.under)}, want ${want} (pane ${pane[3]})`);
      if (out.under && out.under.some(h => h < 1)) fail.push('faceCam pass skipped');
      // the strip under the cut: same with the skip off, same page
      const clip = { x: 0, y: out.cut[0] + out.cut[1] + 1, width: 390, height: Math.max(4, pane[1] + pane[3] - (out.cut[0] + out.cut[1]) - 2) };
      const A = await p.screenshot({ clip }); await p.evaluate(() => { window.TOPS_PANECOVER = 0; }); out.off = await paneSc(p, 700); const Bs = await p.screenshot({ clip }); await p.evaluate(() => { delete window.TOPS_PANECOVER; });
      if (!out.off || out.off.some(h => Math.abs(h - pane[3]) > 1)) fail.push('TOPS_PANECOVER=0: scissor not full ' + JSON.stringify(out.off));
      out.stripDiff = await p.evaluate(async ([a, c]) => { const ld = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + u; });   /* decode both in the page: no PNG lib needed */
        const [ia, ic] = await Promise.all([ld(a), ld(c)]), px = i => { const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
        const A = px(ia), C = px(ic); let d = 0; for (let i = 0; i < A.length; i += 4) d += Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2]); return +(d / (A.length / 4 * 3)).toFixed(2); }, [A.toString('base64'), Bs.toString('base64')]);
      if (out.stripDiff > 4) fail.push('visible strip differs with the skip on: ' + out.stripDiff);
      await p.evaluate(() => { if (window.TOPS_BIGSTAGE) TOPS_BIGSTAGE.close('test'); else { const e = document.getElementById('bsCut'); e.classList.remove('on'); e.classList.add('out'); e.style.opacity = 0; } }); out.closed = await paneSc(p, 300); if (!out.closed || out.closed.some(h => Math.abs(h - pane[3]) > 1)) fail.push('cut closing: scissor not back to full ' + JSON.stringify(out.closed)); }
    if (p._pe.length) fail.push('page errors: ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await boot('?s4=0'); const ph = await p.evaluate(() => window.__paneH);
    await p.evaluate(() => { const e = document.createElement('div'); e.id = 'bsCut'; e.className = 'on'; const st = getComputedStyle(document.documentElement); Object.assign(e.style, { position: 'fixed', left: '0', top: st.getPropertyValue('--lk-py'), width: '100vw', height: '200px', background: '#000', zIndex: 31 }); document.body.appendChild(e); });
    out.s4off = await paneSc(p, 500); if (ph && out.s4off && out.s4off.some(h => Math.abs(h - ph) > 1)) fail.push('?s4=0: skip active ' + JSON.stringify(out.s4off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-pane-cover');
})();
