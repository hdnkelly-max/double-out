// in-app browser repro: Messenger UA, 390x844, the supabase script (jsdelivr) never answers. usage: node tests/s4-iab-repro.js [dir] [qs]
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const qs = process.argv[3] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, s) => { const fp = path.join(dir, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/450.0.0;FBBV/1;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/17.5;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5]';
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: ua }); const p = await ctx.newPage();
  await p.route(/jsdelivr/, () => {}); /* never answers */ await p.route(/googleapis|gstatic|supabase\.co/, r => r.abort());
  const t0 = Date.now(); await p.goto(`http://127.0.0.1:${port}/index.html${qs}`, { waitUntil: 'commit', timeout: 120000 });
  const snap = async tag => { const o = await p.evaluate(() => { const q = id => document.getElementById(id), vis = e => !!(e && !e.hidden && e.getClientRects().length); const ld = q('loading'); return { loading: ld && !ld.classList.contains('gone') ? (ld.innerText || '').replace(/\s+/g, ' ').slice(0, 90) : 'gone', login: vis(q('login')), iab: !!document.querySelector('.s4p-iab'), status: (q('loginStatus') || {}).textContent, google: q('btnGoogle') ? q('btnGoogle').textContent : null, retry: vis(q('btnRetry')) }; }).catch(e => ({ err: e.message })); console.log(tag, Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(o)); await p.screenshot({ path: process.env.SHOTS + '/iab-' + tag + '.png' }).catch(() => {}); };
  for (const [tag, at] of [['a20', 20], ['b50', 50]]) { await p.waitForTimeout(Math.max(0, at * 1000 - (Date.now() - t0))); await snap(tag); }
  await p.evaluate(() => { const g = document.getElementById('btnGoogle'); if (g && g.getClientRects().length) g.click(); }).catch(() => {}); await p.waitForTimeout(3000); await snap('c_google3');
  await p.evaluate(() => { const r = document.getElementById('btnRetry'); if (r && !r.hidden) r.click(); }).catch(() => {}); await p.waitForTimeout(3000); await snap('d_retry3'); await p.waitForTimeout(30000); await snap('e_retry33');
  await b.close(); srv.close();
})();
