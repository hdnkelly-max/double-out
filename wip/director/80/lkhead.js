// Locker headroom check: the gap between the card's top edge and the highest pixel of the figure (hair, cap, bun), in CSS px, at 390 and 360.
// Measured from the screen: the card shot with the figure shown vs hidden; the topmost changed row is the figure's top. node lkhead.js <dir> <out> <looks.txt>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const { PNG } = (() => { try { return require('pngjs'); } catch (e) { return {}; } })();
const dir = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true }); const LOOKS = fs.readFileSync(process.argv[4], 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const res = [];
  for (const W of [360, 390]) { const ctx = await b.newContext({ viewport: { width: W, height: W === 360 ? 780 : 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} });
    const p = await ctx.newPage(); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&v3=1`, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.TOPS_S3UI && window.TOPS_RB && typeof V !== 'undefined' && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(2500);
    for (const L of LOOKS) {
      await p.evaluate(L => { const l = Object.assign({}, L); delete l.id; save.name = 'Hayden'; save.lessonDone = true; if (!career()) newCareer(); save.vlook = Object.assign({ v: 1, at: Date.now() }, l); save.look = Object.assign({}, save.look || {}, { s3: l }); save.v3NewLook = 1; persist();
        try { V.setPlayerLook(save.look, save.flight, save.name, 0); } catch (e) {} $('login').hidden = true; save.authSeen = true; try { $('title').hidden = true; } catch (e) {} TOPS_RB.open('locker'); }, L);
      const ok = await p.waitForFunction(() => { const fe = document.getElementById('rbLkFig'), fi = fe && fe.querySelector('img'); return !!(fi && fi.complete && fi.naturalWidth > 0 && !fe.hidden); }, null, { timeout: 60000 }).then(() => true, () => false);
      await p.waitForTimeout(1500);
      const card = await p.evaluate(() => { const e = document.getElementById('rbLkHero'); const c = e && e.closest('.rb-hero'); if (!c) return null; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      if (!ok || !card) { res.push({ id: L.id, W, err: 'no figure' }); continue; }
      await p.waitForTimeout(400); const r2 = await p.evaluate(() => { const r = document.getElementById('rbLkHero').closest('.rb-hero').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      const clip = { x: r2.x, y: r2.y, width: r2.w, height: r2.h };
      const a = await p.screenshot({ clip }); fs.writeFileSync(path.join(out, `${L.id}-${W}.png`), a);
      await p.evaluate(() => { document.getElementById('rbLkFig').style.visibility = 'hidden'; }); await p.waitForTimeout(300);
      const bb = await p.screenshot({ clip }); await p.evaluate(() => { document.getElementById('rbLkFig').style.visibility = ''; });
      const top = await p.evaluate(async ([a, bb]) => { const ld = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
        const A = await ld(a), Bm = await ld(bb); const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const g = c.getContext('2d'); g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, A.width, A.height).data; g.drawImage(Bm, 0, 0); const db = g.getImageData(0, 0, A.width, A.height).data;
        for (let y = 0; y < A.height; y++) { let n = 0; for (let x = 0; x < A.width; x++) { const i = (y * A.width + x) * 4; if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 40) n++; } if (n >= 3) return y; } return -1; }, [a.toString('base64'), bb.toString('base64')]);
      res.push({ id: L.id, W, cardH: Math.round(r2.h), headroomPx: top < 0 ? null : +(top / 2).toFixed(1) }); console.log(JSON.stringify(res[res.length - 1])); }
    await ctx.close(); }
  fs.writeFileSync(path.join(out, 'headroom.json'), JSON.stringify(res, null, 1)); await b.close(); srv.close(); })();
