// New homes: every trophy lies inside its display (doc 101, Hayden 5 Dec). usage: node tests/s4-home-new-trophies.js [dir]   (SHOTS=<folder> saves a screenshot per home and size with 7 and 20 trophies)
//  shed, penthouse, lodge x 390x844, 1280x800 x 1, 7, 12 and 20 trophies: each trophy's box lies inside the display's inner box or its wall-shelf box (from home_new.json), never across a shelf line;
//  up to the slot count they all show; beyond it a '+K more' chip sits inside the display and no trophy spills out.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
const DATA = JSON.parse(fs.readFileSync(path.join(dir, 's3/town/art/home/home_new.json'), 'utf8')).homes;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {}; if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const [tag, vp, mob] of [['m390', { width: 390, height: 844 }, true], ['d1280', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: mob, isMobile: mob }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    try {
      await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500);
      await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 3000; persist(); $('login').hidden = true; showHub();
        const D = TC_API.D, base = D.TROPHIES.slice(0, 7); window.__tr7 = base; D.TROPHIES.length = 0; for (let i = 0; i < 20; i++) D.TROPHIES.push(Object.assign({}, base[i % base.length], { id: 'tt' + i })); }); await p.waitForTimeout(800);
      for (const id of ['shed', 'penthouse', 'lodge']) for (const n of [1, 7, 12, 20]) {
        await p.evaluate(([id, n]) => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TC_API.st().troph = TC_API.D.TROPHIES.slice(0, n).map(x => ({ id: x.id })); TOPS_HOME.setAlt(career(), id); TOPS_RB.open('home'); }, [id, n]);
        await p.waitForFunction(([id]) => { const h = document.querySelector('#rbApp .s4hh'); const pl = document.querySelector('#rbApp .s4hh-pl'); return h && h.dataset.home === id && pl && pl.complete && pl.naturalWidth; }, [id], { timeout: 30000 }); await p.waitForTimeout(1600);
        const T = DATA[id].trophy, slots = T.slots.length;
        const r = await p.evaluate(() => { const P = document.querySelector('#rbApp .s4hh-pl').getBoundingClientRect(); const f = e => { const q = e.getBoundingClientRect(); return [(q.left - P.left) / P.width, (q.top - P.top) / P.height, (q.right - P.left) / P.width, (q.bottom - P.top) / P.height]; };
          return { tr: [...document.querySelectorAll('.s4hh-tz .tr')].map(f), chip: (() => { const c = document.querySelector('.s4hh-tz .more'); return c ? { box: f(c), text: c.textContent } : null; })() }; });
        const inside = (q, B, e) => q[0] >= B[0] - e && q[2] <= B[2] + e && q[1] >= B[1] - e && q[3] <= B[3] + e; const e = 1.5 / 600;   // 1.5 px at a 600 px plate
        const boxes = [T.boxes.inner].concat(T.boxes.wall.map(w => [w.x[0], w.top, w.x[1], w.base]));
        const want = Math.min(n, slots), tag2 = `${tag} ${id} x${n}`;
        if (r.tr.length !== want) fail.push(`${tag2}: ${r.tr.length} trophies drawn, expected ${want}`);
        r.tr.forEach((q, i) => { if (!boxes.some(B => inside(q, B, e))) fail.push(`${tag2}: trophy ${i} spills out of the display ${JSON.stringify(q.map(v => +v.toFixed(3)))}`); });
        // no trophy crosses a shelf line inside the display
        const lines = T.boxes.rows.map(rw => rw.base); r.tr.forEach((q, i) => { const cx = (q[0] + q[2]) / 2; if (cx > T.boxes.inner[0] && cx < T.boxes.inner[2] && q[1] > T.boxes.inner[1] - e) lines.forEach(L => { if (q[1] + e < L && q[3] - e > L + .006) fail.push(`${tag2}: trophy ${i} crosses a shelf line`); }); });
        if (n > slots) { if (!r.chip || r.chip.text !== '+' + (n - slots) + ' more' || !inside(r.chip.box, T.boxes.inner, e)) fail.push(`${tag2}: '+${n - slots} more' chip inside the display ${JSON.stringify(r.chip)}`); } else if (r.chip) fail.push(`${tag2}: no chip while everything fits`);
        out[tag2] = r.tr.length;
        if (SH && (n === 7 || n === 20)) await p.screenshot({ path: path.join(SH, `open_${tag}_${id}_${n}tr.png`) });
      }
    } catch (e) { fail.push(tag + ' threw: ' + (e && e.message || e).slice(0, 300)); }
    if (pe.length) fail.push(tag + ' page errors ' + JSON.stringify(pe.slice(0, 3))); await ctx.close();
  }
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: new homes: every trophy sits inside its display (shed, penthouse, lodge; 390 and 1280; 1, 7, 12, 20 trophies); the overflow is a chip inside the display');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
