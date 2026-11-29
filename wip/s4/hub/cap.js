// headless capture of Engine's town slice 1 hub (menus) at 390x844. usage: node cap.js <builtdir> <outdir>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3] || '.');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : /\.css$/.test(u)?'text/css':'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const pe = [];
  p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(base + '?s3=1&s4=1', { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true;
    try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('circuit'); });
  for (let i = 0; i < 40 && !(await p.evaluate(() => !!(window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.isOpen()))); i++) await p.waitForTimeout(300);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/before_town.png' });
  await p.evaluate(() => document.getElementById('s4Town').shadowRoot.querySelector('[data-a="circuit"]').click());
  await p.waitForTimeout(1500);
  const shot = async n => { await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/before_' + n + '.png' }); };
  await shot('circuit');
  // full scroll height of circuit
  const tabs = ['money', 'shop', 'locker', 'practice'];
  // results toggle
  const res = await p.evaluate(() => { const e = [...document.querySelectorAll('#rbApp button, #rbApp [role=tab], #rbApp .seg *')].find(x => /^Results$/i.test(x.textContent.trim())); if (e) { e.click(); return true } return false });
  if (res) { await shot('circuit_results'); await p.evaluate(() => { const e = [...document.querySelectorAll('#rbApp button, #rbApp .seg *')].find(x => /^This week$/i.test(x.textContent.trim())); e && e.click() }); }
  for (const t of tabs) { await p.evaluate(t => document.querySelector(`#rbTabs button[data-t="${t}"]`).click(), t); await shot(t); }
  // dump DOM text of each tab for data
  const dump = {};
  for (const t of ['circuit', ...tabs]) { await p.evaluate(t => document.querySelector(`#rbTabs button[data-t="${t}"]`).click(), t); await p.waitForTimeout(500); dump[t] = await p.evaluate(() => document.getElementById('rbApp').innerText); }
  fs.writeFileSync(OUT + '/before_text.json', JSON.stringify(dump, null, 1));
  console.log('errors', JSON.stringify(pe.slice(0, 3)), 'results', res);
  await b.close(); srv.close();
})();
