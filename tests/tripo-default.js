// Tripo models on by default (6 Dec, Hayden). usage: node tests/tripo-default.js [dir]
// No ?tripo in the URL: TOPS_TRIPO is on and hayden.glb is fetched (200, a real GLB, no page error). ?tripo=0 opts out: flag off, no tripo file fetched, and it sticks without the parameter.
// The three files the wiring names (hayden, tdavid, tlee) must exist as assets/chars and assets/m/chars (their paths are built at run time, asset-refs cannot see them).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const fail = []; for (const k of ['hayden', 'tdavid', 'tlee', 'tgene']) for (const d of ['assets/chars', 'assets/m/chars']) { let s = 0; try { const b = fs.readFileSync(path.join(dir, d, k + '.glb')); s = b.length; if (b.slice(0, 4).toString() !== 'glTF') fail.push(`${d}/${k}.glb is not a GLB`); } catch (e) {} if (s < 500000) fail.push(`${d}/${k}.glb missing or tiny (${s})`); }
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] });
  const run = async (url, ctx) => { const p = await ctx.newPage(); const pe = [], got = []; p.on('pageerror', e => pe.push(e.message)); p.on('response', r => { const m = /\/chars\/(hayden|tdavid|tlee)\.glb/.exec(r.url()); if (m) got.push(m[1] + ':' + r.status()); });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.waitForTimeout(6000); const on = await p.evaluate(() => !!window.TOPS_TRIPO); await p.close(); return { on, got, pe }; };
  try {
    const mk = () => b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const c1 = await mk(); const a = await run(base + '?s3=1&s4=1', c1); await c1.close();
    if (!a.on) fail.push('default: TOPS_TRIPO is off'); if (!a.got.some(x => x === 'hayden:200')) fail.push('default: hayden.glb not fetched with 200: ' + JSON.stringify(a.got)); if (a.pe.length) fail.push('default page errors: ' + a.pe.join(' | ').slice(0, 300));
    const c2 = await mk(); const o = await run(base + '?s3=1&s4=1&tripo=0', c2); const s = await run(base + '?s3=1&s4=1', c2); await c2.close();
    if (o.on || o.got.length) fail.push('?tripo=0: flag on or tripo files fetched ' + JSON.stringify(o)); if (s.on || s.got.length) fail.push('?tripo=0 did not stick ' + JSON.stringify(s));
  } catch (e) { fail.push('threw: ' + e.message.slice(0, 300)); }
  await b.close(); srv.close();
  if (fail.length) { console.log('FAIL:\n' + fail.join('\n')); process.exit(1); } console.log('PASS: Tripo on by default (hayden.glb 200, three files present in both folders, no page errors); ?tripo=0 opts out and sticks');
})();
