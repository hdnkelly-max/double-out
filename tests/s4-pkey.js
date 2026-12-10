// opponent portrait builds in one match start: logs each headshot() key, cache hit or miss, at CPU 4x. Needs window.TOPS_PKLOG hook (debug only). usage: node tests/s4-pkey.js [dir] [qs]
const path = require('path'), http = require('http'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const qs = process.argv[3] || '';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, s) => { const fp = path.join(dir, decodeURIComponent(q.url.split('?')[0] === '/' ? '/index.html' : q.url.split('?')[0])); fs.readFile(fp, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': T[path.extname(fp)] || 'application/octet-stream' }); s.end(d); }); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.TOPS_PKLOG = 1; if (/pcache=1/.test(location.search)) window.TOPS_PCACHE = 1; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.goto(`http://127.0.0.1:${port}/index.html?s3=1&s4=1${qs}`, { timeout: 240000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.totThrows = 0; persist(); $('login').hidden = true; window.__t0 = performance.now(); window.__pk = []; playNext(); });
  await p.waitForFunction(() => document.getElementById('s4Intro'), null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(2500); if (process.env.LATE) { await p.waitForTimeout(+process.env.LATE); }
  const rg = await p.evaluate(() => { try { return { imgc: TOPS_IMGC && TOPS_IMGC() }; } catch (e) { return String(e); } }); console.log('rigs', JSON.stringify(rg)); await p.screenshot({ path: (process.env.SHOTS || '/tmp') + '/pk-' + (/pcache=1/.test(qs) ? 'on' : 'off') + '.png' });
  const r = await p.evaluate(() => ({ pk: window.__pk.map(x => Object.assign({}, x, { t: x.t - Math.round(window.__t0) })), cache: window.TOPS_IMGC && TOPS_IMGC() })); r.pk.forEach(x => console.log(JSON.stringify(x))); console.log('cache', JSON.stringify(r.cache)); if (errs.length) console.log('errors', errs.slice(0, 2).join('|'));
  await b.close(); srv.close();
})();
