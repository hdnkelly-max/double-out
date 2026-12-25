// Launch landing (Producer 1 Dec 09:51, Hayden's new career opened on the street): with Season 4 live, a fresh career lands on the house hub
// and the street is hidden for everyone, with no preview flag, with ?s4=1, and with a tester's stale tops_town='1' (which is dropped).
// ?town=1 still opens the street for that page load only (QA) and is not kept. usage: node tests/s5-launch-landing.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const PAGE5 = require(path.join(dir, 'tools/launch/season5.js')).built(dir, true);   // the Season 5 page, whichever way the switch in build.js is
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; if (u === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE5); } fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.js$/.test(u) ? 'text/javascript' : /\.html$/.test(u) ? 'text/html' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const run = async (name, qs, stale) => { const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(stale => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); if (stale) localStorage.setItem('tops_town', '1'); } catch (e) {} }, stale);
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(2500);
    const o = out[name] = await p.evaluate(() => ({ launch: !!(window.TOPS_LAUNCH && TOPS_LAUNCH.s4), townOn: !!(window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.on), street: !!document.getElementById('s4Town'), btn: !!document.getElementById('s4TownBtn'), house: !!document.querySelector('#rbApp .s4hh'), kept: localStorage.getItem('tops_town') }));
    o.pe = pe.slice(0, 2); await ctx.close(); return o; };
  for (const [n, qs, st] of [['noflag', '', false], ['s4on', '?s4=1', false], ['stale', '', true]]) { const o = await run(n, qs, st);
    if (!o.launch || o.townOn || o.street || o.btn || !o.house || o.kept !== null || o.pe.length) fail.push(n + ' ' + JSON.stringify(o)); }
  { const o = await run('qa', '?town=1', false); if (!o.townOn || o.kept !== null) fail.push('qa ' + JSON.stringify(o)); }
  console.log(JSON.stringify(out)); console.log(fail.length ? 's5-launch-landing FAIL\n - ' + fail.join('\n - ') : 'PASS s5-launch-landing'); await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
