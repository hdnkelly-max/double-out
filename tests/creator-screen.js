// creator v2 (10 Dec, doc 152): the six player picks, live hero, single screen on first run, tabs kept in edit mode, vlook.me written.
// Serves the build over http (the GLB loader cannot fetch from file://); Tripo models are optional: without them the hero is checked as held/fallback.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.');
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); });
const { chromium } = require('playwright');
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [];
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.goto(base + '?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&tripo=1'); await p.waitForTimeout(7000);
    await p.evaluate(() => { try { newCareer(); } catch (e) {} save.name = ''; showCreator(false); }); await p.waitForTimeout(1500);
    const o = await p.evaluate(() => { const cr = document.getElementById('creator'), pk = [...document.querySelectorAll('#s4c2 .s4c2-p')], go = document.getElementById('btnCreate').getBoundingClientRect(), row = document.querySelector('#s4c2 .s4c2-row').getBoundingClientRect();
      return { cls: cr.className, n: pk.length, names: pk.map(x => x.textContent.trim()), sel: pk.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.k), tabs: getComputedStyle(document.getElementById('cxSteps')).display, goH: Math.round(go.height), gap: Math.round(go.top - row.bottom), minTap: Math.min(...pk.map(x => Math.round(x.getBoundingClientRect().height))), oldRows: [...document.querySelectorAll('#creator .cx-sec[data-s="look"] > .field')].filter(f => getComputedStyle(f).display !== 'none').length, s3: getComputedStyle(document.getElementById('s3Cre')).display }; });
    if (!/s4cr2/.test(o.cls)) fail.push(w + ': not v2 ' + o.cls); if (o.n !== 6) fail.push(w + ': picks ' + o.n); if (o.sel.join() !== 'hayden') fail.push(w + ': default pick ' + o.sel);
    if (o.tabs !== 'none') fail.push(w + ': tabs shown on first run'); if (o.goH < 56) fail.push(w + ': CTA ' + o.goH); if (o.gap < 16) fail.push(w + ': gap ' + o.gap); if (o.minTap < 44) fail.push(w + ': tap ' + o.minTap); if (o.oldRows) fail.push(w + ': old rows visible ' + o.oldRows); if (o.s3 !== 'none') fail.push(w + ': s3 creator visible');
    await p.evaluate(() => document.querySelector('.s4c2-p[data-k="tpriya"]').click()); await p.waitForTimeout(400);
    const q = await p.evaluate(() => ({ me: save.vlook && save.vlook.me, trme: window.TOPS_TRME && TOPS_TRME(), sel: [...document.querySelectorAll('#s4c2 .s4c2-p[aria-pressed="true"]')].map(x => x.dataset.k), base: save.vlook && save.vlook.base }));
    if (q.me !== 'tpriya' || q.trme !== 'tpriya' || q.sel.join() !== 'tpriya') fail.push(w + ': pick not applied ' + JSON.stringify(q));
    console.log(w + 'x' + h, JSON.stringify(o), JSON.stringify(q)); if (pe.length) fail.push(w + ': page errors ' + pe.join('|').slice(0, 200)); await ctx.close();
  }
  // edit mode keeps the tabs
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(base + '?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&tripo=1'); await p.waitForTimeout(7000); await p.evaluate(() => { try { newCareer(); } catch (e) {} save.name = 'Hayden'; showCreator(true); }); await p.waitForTimeout(1500);
  const e = await p.evaluate(() => ({ cls: document.getElementById('creator').className, tabs: getComputedStyle(document.getElementById('cxSteps')).display, n: document.querySelectorAll('#s4c2 .s4c2-p').length }));
  if (/s4c2-first/.test(e.cls) || e.tabs === 'none' || e.n !== 6) fail.push('edit mode ' + JSON.stringify(e)); console.log('edit', JSON.stringify(e));
  // a friend login keeps its own model and the old screen
  await p.evaluate(() => { save.name = 'David'; showCreator(true); }); await p.waitForTimeout(1500);
  const f = await p.evaluate(() => ({ v2: document.getElementById('creator').classList.contains('s4cr2'), trme: window.TOPS_TRME && TOPS_TRME() })); if (f.v2 || f.trme !== 'tdavid') fail.push('friend ' + JSON.stringify(f)); console.log('friend', JSON.stringify(f));
  // flag off: nothing drawn
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await c2.newPage(); await p2.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p2.goto(base + '?s3=1&s4=0&tripo=1'); await p2.waitForTimeout(6000); await p2.evaluate(() => { try { newCareer(); } catch (e) {} showCreator(false); }); await p2.waitForTimeout(1500);
  const off = await p2.evaluate(() => ({ box: !!document.getElementById('s4c2'), v2: document.getElementById('creator').classList.contains('s4cr2') })); if (off.box || off.v2) fail.push('flag off ' + JSON.stringify(off)); console.log('off', JSON.stringify(off));
  await b.close(); srv.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'creator-screen PASS'); process.exit(fail.length ? 1 : 0);
})();
