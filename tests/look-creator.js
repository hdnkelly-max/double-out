// Choose your player, the second screen a new player sees. usage: node tests/look-creator.js [dir]   (after node build.js)
//  for a plain name and for a mate's name typed first ('Lee' used to fetch Lee's own figure): tap each of the six; the name, the picture on the stand, the row and the save follow at once,
//  and That's me is ready again within 5 s (a slow test machine). Then That's me makes the career with that figure.
const fs = require('fs'), path = require('path'), http = require('http'), dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), f = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) f.push(m); };
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/double-out-standalone.html'; fs.readFile(path.join(dir, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }); await new Promise(r => srv.listen(0, r));
  const { chromium } = require('playwright'), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  for (const typed of ['Ruby', 'Lee']) {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => typeof showCreator === 'function' && showCreator.__lkc && window.TOPS_TRME && document.getElementById('loading').classList.contains('gone'), null, { timeout: 120000 });
    await p.evaluate(() => { save.authSeen = true; persist(); document.getElementById('login').hidden = true; showCreator(false); }); await p.waitForSelector('#lkcRow [data-k="hayden"]', { state: 'visible', timeout: 20000 });
    await p.fill('#cName', typed); const K = await p.evaluate(() => [...document.querySelectorAll('#lkcRow [data-k]')].map(e => e.dataset.k)); ok(K.length === 6, typed + ': six players in the row');
    for (const k of [...K.slice(1), K[0]]) { const t0 = Date.now(); await p.tap(`#lkcRow [data-k="${k}"]`);
      const shown = await p.waitForFunction(k => { const c = document.getElementById('lkc'), pl = [...c.querySelectorAll('.pl i')].pop(), a = (pl && pl.style.backgroundImage) || '', i = (c.querySelector('.fg img:not(.sh)') || {}).src || ''; return a.includes('pick_' + k) || (a.includes('pick_empty') && (i.includes('cast/' + k + '_') || /^blob:|^data:/.test(i))); }, k, { timeout: 8000 }).then(() => Date.now() - t0, () => 0);
      const s = await p.evaluate(k => ({ save: save.vlook && save.vlook.me, me: TOPS_TRME(), on: document.querySelector(`#lkcRow [data-k="${k}"]`).getAttribute('aria-pressed'), nm: document.querySelector('#lkc .nm').textContent }), k);
      const ready = await p.waitForFunction(() => !document.getElementById('btnCreate').disabled, null, { timeout: 20000 }).then(() => Date.now() - t0, () => 0);
      ok(shown && s.save === k && s.me === k && s.on === 'true' && s.nm, `${typed}: ${k} on the stand after ${shown} ms ${JSON.stringify(s)}`); ok(ready && ready < 5000, `${typed}: That's me ready after ${ready} ms`); }
    await p.tap('#lkcRow [data-k="taroha"]'); await p.waitForFunction(() => !document.getElementById('btnCreate').disabled, null, { timeout: 20000 }).catch(() => {}); await p.tap('#btnCreate'); await p.waitForTimeout(1500);
    const e = await p.evaluate(() => ({ c: !!career(), me: save.vlook.me, n: save.name, up: !document.getElementById('creator').hidden })); ok(e.c && e.me === 'taroha' && e.n === typed && !e.up, typed + ': the career starts as Aroha ' + JSON.stringify(e)); ok(!errs.length, typed + ': no page errors ' + errs.slice(0, 2)); await cx.close(); }
  await b.close(); srv.close(); console.log(f.length ? 'look-creator: FAIL ' + f.length : 'look-creator: PASS'); process.exit(f.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
