// Friends season leaderboard, client side (doc 125, 6 Dec): the leaderboard write carries n9 (darts into a nine-darter, kept by v10.js), season_avg, title, and the new trophies count and newest three trophy ids,
// and still sends the old fields. usage: node tests/friends-board.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' }; const fail = [];
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.route(/jsdelivr|googleapis|gstatic/, r => r.abort());
  const posts = []; await p.route(/supabase\.co/, r => { try { if (/rpc\/tops_upsert/.test(r.request().url())) posts.push(JSON.parse(r.request().postData() || '{}')); } catch (e) {} r.abort(); });
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
  /* the row lbPost sends */
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Gene'; persist(); newCareer(); const c = career(); save.n9 = 5; c.wins = 3; c.losses = 1; c.darts = 90; c.pts = 1800; persist(); });
  await p.evaluate(() => lbPost()); await p.waitForTimeout(1200);
  const row = (posts[posts.length - 1] || {}).p;
  if (!row) fail.push('lbPost sent nothing'); else {
    if (row.n9 !== 5) fail.push('n9 not sent: ' + JSON.stringify({ n9: row.n9 }));
    if (typeof row.title !== 'string' || row.season_avg == null) fail.push('title/season_avg missing: ' + JSON.stringify({ t: row.title, s: row.season_avg }));
    if (!(row.matches === 4 && row.wins === 3 && row.avg > 0 && row.name && row.token)) fail.push('old fields changed: ' + JSON.stringify(row).slice(0, 200));
    if ('trophies' in row && !(Number.isInteger(row.trophies) && Array.isArray(row.trophy_ids) && row.trophy_ids.length <= 3 && row.trophy_ids.length <= row.trophies)) fail.push('trophy fields malformed: ' + JSON.stringify({ t: row.trophies, ids: row.trophy_ids }));
    if (!('trophies' in row)) fail.push('trophies not sent (the trophy view was not available)');
  }
  if (pe.length) fail.push('page errors ' + pe.join(' | ').slice(0, 200));
  await b.close(); srv.close(); if (fail.length) { console.log('FAIL:\n' + fail.join('\n')); process.exit(1); } console.log('PASS: the write carries n9, season_avg, title, trophies and the newest three trophy ids, old fields unchanged');
})();
