// doc 79: the player's own 2D images straight from the game (V.portrait = title avatar / hub; V.heroShot = Locker hero (doc 74), New look card,
// level-up, title hero) for each look, on the given build. node shots79.js <dir> <outdir> <looks.txt> [flags json]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true });
const LOOKS = fs.readFileSync(process.argv[4], 'utf8').split('\n').filter(Boolean).map(JSON.parse); const FL = JSON.parse(process.argv[5] || '{}');
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.addInitScript(f => { Object.assign(window, f); try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_v3', '1'); } catch (e) {} }, FL);
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?s3=1&v3=1`, { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && V.portrait && V.heroShot, null, { timeout: 240000 });
  await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; newCareer(); try { V.loadAnims(); } catch (e) {} }); await p.waitForTimeout(3000); const log = [];
  for (const L of LOOKS) { const r = await p.evaluate(async L => { const l = Object.assign({}, L); delete l.id; save.look = Object.assign({}, save.look || {}, { s3: l }); save.vlook = l; try { V.setPlayerLook(save.look, save.flight, save.name, 0); } catch (e) {}
      const nm = 'Hayden' + L.id; let pt = '', hs = ''; for (let i = 0; i < 60 && (!pt || !hs); i++) { try { if (!pt) pt = V.portrait(save.look, nm, 0, 0) || ''; if (!hs) hs = V.heroShot(save.look, nm, 0, save.flight) || ''; } catch (e) {} if (!pt || !hs) await new Promise(r => setTimeout(r, 500)); }
      return { pt, hs }; }, L);
    for (const [k, u] of [['portrait', r.pt], ['hero', r.hs]]) if (u && u.startsWith('data:')) fs.writeFileSync(path.join(out, `${L.id}-${k}.png`), Buffer.from(u.split(',')[1], 'base64')); log.push([L.id, !!r.pt, !!r.hs]); }
  console.log(JSON.stringify({ log, pe: pe.slice(0, 3) })); await b.close(); srv.close(); })();
