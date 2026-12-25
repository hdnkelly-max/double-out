// The title's safety net (tc/look/61title.js) opens the title when a player is left looking at a bare board. A match that has just ended also leaves a bare board, for 0.95 s in The Run, until its result is up:
// the net must wait for it (it threw players out of their run and gave the next card to the career), and must still catch a page that is really left bare
// usage: node tests/look-bare-title.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), f = []; let n = 0; const ok = (c, m, d) => { n++; if (!c) f.push(m + (d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 400))); };
(async () => {
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await ctx.newPage(), pe = []; p.on('pageerror', e => pe.push(e.message)); p.setDefaultTimeout(30000);
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const up = async () => { await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_S3 && window.TOPS_CLUB && typeof V !== 'undefined' && V._qa, null, { timeout: 240000 }); await p.evaluate(() => { try { V._qa.renderer.render = () => {}; } catch (e) {} }); await p.waitForTimeout(800); };
  try {
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s4=1`, { timeout: 180000 }); await up(); await p.waitForFunction(() => !!window.TOPS_BOOTEND && !!window.TOPS_RUN, null, { timeout: 60000 });
    await p.evaluate(() => { save.authSeen = save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; persist(); showTitle(); $('login').hidden = true; document.getElementById('btnRun').click(); }); await p.waitForSelector('#runS [data-go=new]'); await p.evaluate(() => document.querySelector('#runS [data-go=new]').click());
    await p.waitForSelector('#runS .rn-card'); await p.evaluate(() => document.querySelector('#runS .rn-card').click()); await p.waitForSelector('#runS .rn-opp');
    const st = () => p.evaluate(() => ({ slot: save.slot || 'career', run: !!(career() && career().run), title: !$('title').hidden, at: (document.elementFromPoint(innerWidth / 2, innerHeight / 2) || {}).id || '' }));
    // the last dart has landed, no screen is up yet
    await p.evaluate(() => { S = { done: true, p: [], practice: false }; document.getElementById('runS').hidden = true; ['title', 'hub', 'result', 'msg', 'intro', 'loading'].forEach(i => { const e = $(i); if (e && i !== 'loading') e.hidden = true; }); const a = document.getElementById('rbApp'); if (a) a.hidden = true; });
    let bad = null; for (let i = 0; i < 12 && !bad; i++) { await p.waitForTimeout(300); const s = await st(); if (s.title || s.slot !== 'run' || !s.run) bad = s; } ok(!bad, 'a match has just ended: the title opened over it, or the run was put away', bad);
    // no match at all, nothing up: the net opens the title
    await p.evaluate(() => { S = null; }); ok(await p.waitForFunction(() => !$('title').hidden, null, { timeout: 15000 }).then(() => 1, () => 0), 'a page left bare: the title did not open', await st());
    ok(!pe.length, 'page errors', pe);
  } catch (e) { f.push('crash ' + (e && e.stack || e)); }
  console.log(f.length ? 'look-bare-title FAIL\n - ' + f.join('\n - ') : 'PASS look-bare-title (' + n + ' checks)'); await Promise.race([b.close(), new Promise(r => setTimeout(r, 8000))]); process.exit(f.length ? 1 : 0);
})();
