// House hub markers on Director's 7 interiors (s4/house/spots.json -> home_int_<id>.hot.json). node tests/s4-house-marks.js [dir]
//  For every stage at 360x640, 390x844 and 430x932: four markers, each 44 px target inside the room, no two targets overlap,
//  no marker's ring sits on the middle of its object (beside it, not over it), the object glows are behind the markers and take no touch,
//  the plate is the stage's own. Shots: SHOTS=dir
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'); const SH = process.env.SHOTS;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const IDS = ['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach', 'mansion'];
  for (const [W, H] of [[360, 640], [390, 844], [430, 932]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3 && window.TOPS_HOME, null, { timeout: 240000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1200);
    await p.evaluate(() => document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()));
    for (let i = 0; i < 7; i++) {
      await p.evaluate(i => { const c = career(); c.home = c.home || {}; c.home.tier = i; persist(); TOPS_RB.open('home'); }, i); await p.waitForTimeout(1300);
      const r = await p.evaluate(() => { const room = document.querySelector('#rbApp .s4hh-room'), R = room.getBoundingClientRect(), st = document.querySelector('#rbApp .s4hh-stage').getBoundingClientRect(), h = document.querySelector('#rbApp .s4hh');
        const id = h.dataset.home, sp = {}; const pl = document.querySelector('.s4hh-pl').getAttribute('src') || '';
        const ms = [...document.querySelectorAll('#rbApp .s4hh-mk')].map(m => { const k = m.dataset.hh, a = m.getBoundingClientRect(), g = m.querySelector('.rg').getBoundingClientRect(); return { k, a: [a.left, a.top, a.right, a.bottom].map(Math.round), g: [(g.left + g.right) / 2, (g.top + g.bottom) / 2] }; });
        const glows = [...document.querySelectorAll('#rbApp .s4hh-glow')].map(e => ({ z: +getComputedStyle(e).zIndex, pe: getComputedStyle(e).pointerEvents }));
        // the objects' boxes in screen px, from the sidecar the hub used
        let boxes = {}; try { const HOTS = window.__s4hhHot && window.__s4hhHot(id); for (const k in HOTS) if (HOTS[k].box) { const b = HOTS[k].box; boxes[k] = [st.left + b[0] * st.width, st.top + b[1] * st.height, st.left + b[2] * st.width, st.top + b[3] * st.height]; } } catch (e) {}
        return { id, pl, R: [R.left, R.top, R.right, R.bottom].map(Math.round), ms, glows, boxes }; });
      const k = `${W}_${i + 1}_${r.id}`; out[k] = r.ms.map(m => m.k + '@' + m.a.join(','));
      const bad = [];
      if (r.id !== IDS[i] || !(r.pl.indexOf('home_int_' + IDS[i]) >= 0 || r.pl.indexOf('home_bare_' + IDS[i]) >= 0)) bad.push('plate ' + r.id + ' ' + r.pl);   /* the stage's baked plate, or its bare plate under Director's kit */
      if (r.ms.length !== 4) bad.push('markers ' + r.ms.length);
      r.ms.forEach(m => { if (m.a[2] - m.a[0] < 44 || m.a[3] - m.a[1] < 44) bad.push(m.k + ' target < 44'); if (m.a[0] < r.R[0] || m.a[1] < r.R[1] || m.a[2] > r.R[2] || m.a[3] > r.R[3]) bad.push(m.k + ' outside the room');
        const bx = r.boxes[m.k]; if (bx) { const cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2, hw = (bx[2] - bx[0]) * .3, hh = (bx[3] - bx[1]) * .3; if (Math.abs(m.g[0] - cx) < hw && Math.abs(m.g[1] - cy) < hh) bad.push(m.k + ' marker over the middle of its object'); } });
      for (let x = 0; x < r.ms.length; x++) for (let y = x + 1; y < r.ms.length; y++) { const A = r.ms[x].a, B = r.ms[y].a; if (A[0] < B[2] && B[0] < A[2] && A[1] < B[3] && B[1] < A[3]) bad.push(`${r.ms[x].k} and ${r.ms[y].k} targets overlap`); }
      if (r.glows.length !== 4 || r.glows.some(g => g.pe !== 'none' || g.z >= 3)) bad.push('glows ' + JSON.stringify(r.glows));
      if (!Object.keys(r.boxes).length) bad.push('no object boxes from the sidecar');
      if (bad.length) fail.push(k + ': ' + bad.join('; '));
      if (SH) await p.screenshot({ path: path.join(SH, `marks_${W}_${i + 1}.png`) });
    }
    if (pe.length) fail.push(W + ' page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close();
  }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house-marks'); })();
