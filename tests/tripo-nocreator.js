// Logins with their own Tripo model skip the creator (6 Dec, Hayden): Gene, David, Lee go straight to the game on "Start your career"; a normal new player still gets the creator;
// an existing career opens to the hub with no creator on later opens. usage: node tests/tripo-nocreator.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' }; const fail = [];
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] });
  const seen = () => { const c = document.getElementById('creator'); return !!(c && !c.hidden && getComputedStyle(c).display !== 'none' && c.getBoundingClientRect().height > 50); };
  for (const [name, wantCreator] of [['Gene', false], ['David', false], ['Lee', false], ['Sam', true]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.evaluate(n => { save.authSeen = true; save.lessonDone = true; save.name = n; persist(); $('login') && ($('login').hidden = true); }, name); await p.reload({ timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.evaluate(() => { $('login') && ($('login').hidden = true); }); await p.evaluate(() => $('btnNewCareer').click()); await p.waitForTimeout(2500);
    const sc = await p.evaluate(seen); if (sc !== wantCreator) fail.push(`${name}: creator ${sc ? 'shown' : 'not shown'} (want ${wantCreator ? 'shown' : 'skipped'})`);
    if (!wantCreator) { const r = await p.evaluate(() => { let c = null; try { c = career(); } catch (e) {} return { career: !!c, name: save.name }; }); if (!r.career) fail.push(`${name}: no career started after skipping the creator`); if (r.name !== name) fail.push(`${name}: name changed to ${r.name}`);
      const kept = await p.evaluate(() => { career().wins = 7; persist(); showCreator(false); return { wins: career().wins }; }); if (kept.wins !== 7) fail.push(`${name}: an existing career was overwritten by Start a new career`);
      await p.reload({ timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(2500); if (await p.evaluate(seen)) fail.push(`${name}: creator shown again on the next open`); }
    if (pe.length) fail.push(`${name}: page errors ${pe.join(' | ').slice(0, 200)}`); await ctx.close();
  }
  await b.close(); srv.close(); if (fail.length) { console.log('FAIL:\n' + fail.join('\n')); process.exit(1); } console.log('PASS: Gene, David and Lee skip the creator and start a career, no re-ask on the next open; a normal new player still gets the creator');
})();
