// Creator data layer (Experience, 10 Dec): the player's model comes from save.vlook.me; unset or unknown means hayden (existing saves unchanged);
// friend names (David, Lee, Gene) still win; a custom skin/build/hair never changes the model; the old base tap keeps me and kit. No visible change.
// usage: node tests/creator-data.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [];
  try { const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(base + '?s3=1&s4=1&tripo=1', { timeout: 180000 }); await p.waitForFunction(() => window.TOPS_PLAYERS && window.TOPS_DBG, null, { timeout: 240000 });
    const r = await p.evaluate(() => { const k = () => window.TOPS_TRME(), o = {}; save.name = 'Zed Tester'; save.vlook = null; o.none = k();
      save.vlook = { v: 1, base: 'mia', skin: '#6a4330', hair: 'bald', body: 'heavy', acc: [] }; o.custom = k();
      save.vlook.me = 'tpriya'; o.pick = k(); save.vlook.me = 'nobody'; o.bad = k(); save.vlook.me = 'tmatt'; save.name = 'David'; o.friend = k(); save.name = 'Zed Tester';
      save.vlook.kit = '#2f5fa8'; const cr = document.createElement('div'); o.list = window.TOPS_PLAYERS.join(','); return o; });
    if (r.none !== 'hayden') fail.push('no vlook: ' + r.none); if (r.custom !== 'hayden') fail.push('custom skin/build/hair must not change the model: ' + r.custom);
    if (r.pick !== 'tpriya') fail.push('vlook.me picks the model: ' + r.pick); if (r.bad !== 'hayden') fail.push('unknown me falls back: ' + r.bad); if (r.friend !== 'tdavid') fail.push('friend name wins: ' + r.friend);
    if (r.list !== 'hayden,tmatt,taroha,tgraham,ttane,tpriya') fail.push('player list: ' + r.list);
    if (pe.length) fail.push('page errors: ' + pe.slice(0, 2).join(' | ')); } catch (e) { fail.push('crash ' + e.message); }
  await b.close(); srv.close(); console.log(fail.length ? 'creator-data FAIL\n- ' + fail.join('\n- ') : 'creator-data PASS'); process.exit(fail.length ? 1 : 0);
})();
