// doc 82: the Locker hero card (Loadout) under ?v3=1, per look and width. node lk82.js <dir> <out> <tag>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const LOOKS = [['hayden', { base: 'ray', body: 'heavy', face: 'clean', faceC: '#8f6326', hairC: '#c9c4bc', shirt: '#2a2b33', acc: ['glasses', 'band', 'cap'], accSet: true }], ['ray', { base: 'ray' }], ['kai', { base: 'kai' }], ['tama', { base: 'tama' }], ['dazza', { base: 'dazza' }], ['mia', { base: 'mia' }]];
(async () => { const dir = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), TAG = process.argv[4]; fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const t = /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.png$/.test(u) ? 'image/png' : /\.jpe?g$/.test(u) ? 'image/jpeg' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream'; r.writeHead(200, { 'content-type': t }); r.end(d); }); }).listen(0); await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const pe = []; const rep = [];
  for (const W of [390, 360]) { const p = await b.newPage({ viewport: { width: W, height: W === 390 ? 844 : 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_v3', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.route(/three\.min\.js/, r => r.fulfill({ path: dir + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&v3=1`, { timeout: 180000 });
    await p.waitForFunction(() => window.TC_API && window.C3 && window.TOPS_S3 && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(2500);
    for (const [id, L] of LOOKS) {
      await p.evaluate(L => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.look = Object.assign({}, save.look || {}, { s3: Object.assign({}, L) }); save.vlook = Object.assign({}, L); newCareer(); save.tcWelSeen = 1; save.tcIntro = Date.now(); save.v3nlSeen = 1; persist(); try { $('login').hidden = true; } catch (e) {} try { V.setPlayerLook(save.look, save.flight, save.name, 0); } catch (e) {} }, L);
      await p.waitForTimeout(2500);
      await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#v3nl').forEach(e => e.remove()); try { showHub('play'); } catch (e) {} }); await p.waitForTimeout(1500);
      await p.evaluate(() => { const t = document.querySelector('#rbTabs button[data-t="locker"]'); t && t.click(); }); await p.waitForTimeout(9000);
      const box = await p.evaluate(() => { const c = document.querySelector('#rbApp [class*=lk-hero], #rbApp .s3-lkhero, #rbApp [class*=hero]'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cls: c.className }; });
      await p.screenshot({ path: path.join(OUT, `${TAG}-${id}-${W}.png`) }); rep.push({ id, W, box }); console.log(id, W, JSON.stringify(box)); }
    await p.close(); }
  fs.writeFileSync(path.join(OUT, TAG + '.json'), JSON.stringify({ rep, pe: pe.slice(0, 5) }, null, 1)); console.log('pe', pe.length); await b.close(); srv.close(); process.exit(0); })();
