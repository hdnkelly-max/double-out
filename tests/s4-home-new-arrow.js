// New homes: the Card Room arrow sits on or just above the left door (measured door box in home_new.json) and never overlaps the player's still or any hotspot marker.
// usage: node tests/s4-home-new-arrow.js [dir]   (SHOTS=<folder> saves a screenshot per home and size)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
const DATA = JSON.parse(fs.readFileSync(path.join(dir, 's3/town/art/home/home_new.json'), 'utf8')).homes;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] }); const fail = []; if (SH) fs.mkdirSync(SH, { recursive: true });
  const hit = (a, c, m) => a.left < c.right + m && a.right > c.left - m && a.top < c.bottom + m && a.bottom > c.top - m;
  for (const [tag, vp, mob] of [['m390', { width: 390, height: 844 }, true], ['d1280', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: mob, isMobile: mob }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    try {
      await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500);
      await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 3000; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
      for (const id of ['shed', 'penthouse', 'lodge']) {
        await p.evaluate(id => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_HOME.setAlt(career(), id); TOPS_RB.open('home'); }, id);
        await p.waitForFunction(id => { const h = document.querySelector('#rbApp .s4hh'); const pl = document.querySelector('#rbApp .s4hh-pl'); const me = document.querySelector('#rbApp .s4hh-me'); return h && h.dataset.home === id && pl && pl.complete && pl.naturalWidth && me && me.getBoundingClientRect().height > 20; }, id, { timeout: 60000 }); await p.waitForTimeout(3500);
        const r = await p.evaluate(() => { const rc = e => { const q = e.getBoundingClientRect(); return { left: q.left, top: q.top, right: q.right, bottom: q.bottom, w: q.width, h: q.height }; };
          const P = rc(document.querySelector('#rbApp .s4hh-pl')), R = rc(document.querySelector('#rbApp .s4hh-room')), ar = document.querySelector('#rbApp .s4hh-cr'), me = document.querySelector('#rbApp .s4hh-me');
          return { P, R, A: rc(ar), me: rc(me), mk: [...document.querySelectorAll('#rbApp .s4hh-mk')].filter(m => m.offsetParent).map(m => ({ n: m.dataset.hh, b: rc(m) })) }; });
        const door = DATA[id].cardroom.door, t = `${tag} ${id}`; const cy = r.A.top + r.A.h / 2, dTop = r.P.top + door[1] * r.P.h, dBot = r.P.top + door[3] * r.P.h;
        if (r.A.w < 44 || r.A.h < 44) fail.push(`${t}: arrow smaller than 44px ${r.A.w}x${r.A.h}`);
        if (r.A.left < r.R.left || r.A.right > r.R.right || r.A.top < r.R.top || r.A.bottom > r.R.bottom) fail.push(`${t}: arrow leaves the room`);
        if (cy > dBot - (dBot - dTop) * .5) fail.push(`${t}: arrow is not on or above the door (centre y ${cy.toFixed(0)} door ${dTop.toFixed(0)}-${dBot.toFixed(0)})`);
        const pq = DATA[id].anchors.board.plaque, pqR = { left: r.P.left + pq[0] * r.P.w, right: r.P.left + pq[2] * r.P.w, top: r.P.top + pq[1] * r.P.h, bottom: r.P.top + pq[3] * r.P.h };
        const ov = Math.max(0, Math.min(r.me.right, pqR.right, r.R.right) - Math.max(r.me.left, pqR.left, r.R.left)) * Math.max(0, Math.min(r.me.bottom, pqR.bottom) - Math.max(r.me.top, pqR.top)) / ((pqR.right - pqR.left) * (pqR.bottom - pqR.top));
        console.log(t, 'still covers', (ov * 100).toFixed(0) + '% of the board (image box, transparent corners included)');
        if (ov > .3) fail.push(`${t}: the player still covers ${(ov * 100).toFixed(0)}% of the dartboard`);
        if (hit(r.A, pqR, 0)) fail.push(`${t}: arrow covers the dartboard`);
        if (hit(r.A, r.me, 2)) fail.push(`${t}: arrow overlaps the player still`);
        r.mk.forEach(m => { if (hit(r.A, m.b, 0)) fail.push(`${t}: arrow overlaps the ${m.n} hotspot A ${JSON.stringify([r.A.left, r.A.top, r.A.right, r.A.bottom].map(Math.round))} M ${JSON.stringify([m.b.left, m.b.top, m.b.right, m.b.bottom].map(Math.round))}`); });
        if (SH) await p.screenshot({ path: path.join(SH, `arrow_${tag}_${id}.png`) });
      }
    } catch (e) { fail.push(tag + ' threw: ' + (e && e.message || e).slice(0, 300)); }
    if (pe.length) fail.push(tag + ' page errors ' + JSON.stringify(pe.slice(0, 3))); await ctx.close();
  }
  console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: Card Room arrow on or above the door, clear of the player still and every hotspot (shed, penthouse, lodge; 390 and 1280)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
