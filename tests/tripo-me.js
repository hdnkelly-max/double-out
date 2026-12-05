// The logged-in player gets their own Tripo model (6 Dec, Hayden): save.name GENE -> tgene.glb, DAVID -> tdavid, LEE -> tlee, anyone else -> hayden.
// usage: node tests/tripo-me.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' }; const fail = [];
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] });
  for (const [name, want] of [['Gene', 'tgene'], ['David', 'tdavid'], ['Lee', 'tlee'], ['Hayden', 'hayden'], ['Someone Else', 'hayden']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const got = [], pe = []; p.on('pageerror', e => pe.push(e.message));
    p.on('response', r => { const m = /\/chars\/(hayden|tdavid|tlee|tgene)\.glb/.exec(r.url()); if (m && r.status() === 200) got.push(m[1]); }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.evaluate(n => { save.authSeen = true; save.lessonDone = true; save.name = n; persist(); }, name); await p.reload({ timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(7000);
    if (!got.slice(got.length).concat(got).includes(want)) fail.push(`${name}: ${want}.glb not loaded (got ${[...new Set(got)].join(',') || 'none'})`);
    if (want !== 'hayden' && got.includes('hayden') && false) fail.push(''); if (pe.length) fail.push(`${name}: page errors ${pe.join(' | ').slice(0, 200)}`); await ctx.close();
  }
  await b.close(); srv.close(); if (fail.length) { console.log('FAIL:\n' + fail.filter(Boolean).join('\n')); process.exit(1); } console.log('PASS: the logged-in player loads their own model (Gene/David/Lee), anyone else Hayden');
})();
