// Renders the home stills of the Tripo player (transparent webp + png) with three.js in Playwright (swiftshader, deviceScaleFactor 2 equivalent: the canvas is drawn at 2x).
// usage (repo root, after tests/setup.sh): HC_GLB_DIR=/path/with/hayden.glb node tools/town/home_char/render.js [rawDir=tools/town/home_char/out] [pose=relaxed|point|all]
// The Tripo glbs are not on main yet (assets/chars is gitignored), so HC_GLB_DIR points at the checkout that has them. The result is a static still: no glb at runtime.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../..'), glbDir = process.env.HC_GLB_DIR || path.join(root, 'assets/chars'), out = path.resolve(process.argv[2] || path.join(root, 'tools/town/home_char/out')), which = process.argv[3] || 'all';
const POSES = { relaxed: 'pose=rest&yaw=-0.2', point: 'pose=point&yaw=-0.2&p=' + (process.env.HC_PT || '0,0,-1.35,-0.3,0,0,0,0,0') };
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(root, u); const m = u.match(/^\/assets\/chars\/([a-z]+\.glb)$/); if (m && fs.existsSync(path.join(glbDir, m[1]))) f = path.join(glbDir, m[1]);
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/tools/town/home_char/render.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); fs.mkdirSync(out, { recursive: true });
  for (const [k, qs] of Object.entries(POSES)) { if (which !== 'all' && which !== k) continue;
    const p = await b.newPage({ viewport: { width: 560, height: 1100 }, deviceScaleFactor: 2 }); const pe = []; p.on('pageerror', e => pe.push(e.message)); p.on('console', x => { if (x.type() === 'error') pe.push(x.text()); });
    await p.goto(base + '?' + qs + '&w=560&h=1100&' + (process.env.HC_QS || ''));
    await p.waitForFunction(() => window.DONE, null, { timeout: 120000 }).catch(() => console.log('timeout', pe.slice(0, 3)));
    console.log(JSON.stringify(await p.evaluate(() => { const i = Object.assign({}, window.INFO); delete i.url; return i; }))); const url = await p.evaluate(() => window.INFO && window.INFO.url); if (!url) { console.log('no image', k, pe.slice(0, 3)); continue; }
    fs.writeFileSync(path.join(out, `home_char_${k}_raw.png`), Buffer.from(url.split(',')[1], 'base64')); console.log('raw', k, pe.slice(0, 2)); await p.close(); }
  await b.close(); srv.close();
})();
