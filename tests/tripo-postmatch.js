// Gene, David and Lee finish a career match and get the full post-match flow (6 Dec, Hayden): result recap, then level-ups/cards, same as a normal player. usage: node tests/tripo-postmatch.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' }; const fail = [];
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] });
  const who = process.env.WHO ? process.env.WHO.split(',') : ['Gene', 'David', 'Lee', 'Sam'];
  for (const name of who) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message)); p.on('console', m => { if (m.type() === 'error' && process.env.DBG) console.log('console.error', m.text().slice(0, 200)); });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.addInitScript((L) => { window.__LOSS = L; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }, !!process.env.LOSS);
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.evaluate(n => { save.authSeen = true; save.lessonDone = true; save.name = n; persist(); $('login') && ($('login').hidden = true); newCareer(); persist(); }, name); await p.reload({ timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.evaluate(() => { $('login') && ($('login').hidden = true); beginMatch({ mode: 'career', tier: 0, p0: save.name, oppName: 'Big Mal', oppAvg: 40, legs: 1, purse: 20 }); });
    await p.waitForTimeout(4000);
    const r = await p.evaluate(async () => { const out = { err: null }; try { const h = S.p.findIndex(q => !q.ai); const L = window.__LOSS; S.p[h].legs = L ? 0 : 1; S.p[1 - h].legs = L ? 1 : 0; endMatch(); } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); } await new Promise(r => setTimeout(r, 2500)); const vis = id => { const e = document.getElementById(id); return !!(e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 50); }; out.result = vis('result'); out.title = (document.getElementById('resTitle') || {}).textContent; out.tab = [...document.querySelectorAll('.screen,[id].show')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 200).map(e => e.id).slice(0, 5); return out; });
    if (process.env.DBG) console.log(name, JSON.stringify(r));
    if (r.err) fail.push(`${name}: endMatch threw ${r.err}`); else if (!r.result) fail.push(`${name}: result recap not shown (screens: ${r.tab})`); else if (!(process.env.LOSS ? /wins/i : /win/i).test(r.title || '')) fail.push(`${name}: recap title "${r.title}"`);
    if (pe.length) fail.push(`${name}: page errors ${pe.join(' | ').slice(0, 300)}`); await ctx.close();
  }
  await b.close(); srv.close(); if (fail.length) { console.log('FAIL:\n' + fail.join('\n')); process.exit(1); } console.log('PASS: recap shows after a finished match for ' + who.join(', '));
})();
