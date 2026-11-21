// doc 78: the player portrait in its real spots (hub, Circuit, result) on r8c, per look and width. node cap78.js <dir> <outdir> <lookjson> <w>
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const dir = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), LOOK = JSON.parse(process.argv[4]), W = +(process.argv[5] || 390), QS = process.env.QS || '?s3=1&v3=1', TAG = LOOK.id || LOOK.base;
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } const t = /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.png$/.test(u) ? 'image/png' : /\.jpe?g$/.test(u) ? 'image/jpeg' : /\.svg$/.test(u) ? 'image/svg+xml' : 'application/octet-stream'; r.writeHead(200, { 'content-type': t }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext(W === 390 ? { ...devices['iPhone 13'], deviceScaleFactor: 2 } : { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent }); const p = await ctx.newPage();
  const pe = []; p.on('pageerror', e => pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_v3', '1'); } catch (e) {} });
  const rep = []; let n = 0;
  const state = () => p.evaluate(() => { const vis = e => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
    const imgs = [...document.querySelectorAll('img')].filter(vis).map(i => (i.currentSrc || i.src || '').split('/').slice(-2).join('/').slice(0, 80)).filter(s => !/^data:/.test(s));
    const bgs = [...document.querySelectorAll('#rbApp *, .tc-sheet *, #title *, #s3Cre *')].filter(vis).map(e => getComputedStyle(e).backgroundImage).filter(s => s && s !== 'none' && /url\(/.test(s) && !/data:/.test(s)).map(s => s.replace(/^.*\//, '').replace(/["')]+$/, '').slice(0, 60));
    let fig = null; try { const f = V._qa.meFig(); if (f) fig = { vis: f.visible, v3: !!(f.userData.s3v2 && f.userData.B && f.userData.B.Head && (f.userData.s3look || {}).base), base: (f.userData.s3look || {}).base || null, ck: f.userData.ck, s3fig: !!f.userData.s3fig }; } catch (e) {}
    const cv = [...document.querySelectorAll('canvas')].filter(vis).map(c => c.id || c.className || 'canvas').slice(0, 6);
    return { imgs: [...new Set(imgs)].slice(0, 14), bgs: [...new Set(bgs)].slice(0, 10), fig, canvases: cv, v3flag: !!window.TOPS_V3FLAG }; }).catch(e => ({ err: e.message }));
  const shot = async (name, note) => { n++; const f = TAG + '-' + W + '-' + name + '.png'; for (let tr = 0; tr < 3; tr++) { try { await p.screenshot({ path: path.join(OUT, f), timeout: 60000 }); break; } catch (e) { rep.push({ shotErr: f + ' ' + e.message.slice(0, 80) }); } } rep.push({ f, name, note: note || '', st: await state() }); console.log('shot', f); };
  const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.offsetParent !== null; }, sel).catch(() => false);
  const tap = async sel => { if (!(await vis(sel))) return false; try { await p.locator(sel).first().tap({ timeout: 6000 }); return true; } catch (e) { try { await p.evaluate(s => document.querySelector(s).click(), sel); return true; } catch (e2) { return false; } } };
  const clean = () => p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }).catch(() => {});
  const pts = () => p.evaluate(() => { const out = []; document.querySelectorAll('*').forEach(e => { if (!e.getBoundingClientRect) return; const r = e.getBoundingClientRect(); if (r.width < 8) return; const vis = e.offsetParent !== null || e.tagName === 'BODY';
      const src = e.tagName === 'IMG' ? (e.currentSrc || e.src || '') : ''; const bg = getComputedStyle(e).backgroundImage || '';
      if ((/^data:image|blob:/.test(src)) || /url\("?(data:image|blob:)/.test(bg)) { const cx = r.x + r.width / 2, cy = r.y + r.height / 2; let top = null; if (cy >= 0 && cy < innerHeight) { const t = document.elementFromPoint(cx, cy); top = t === e || (t && e.contains(t)); } out.push({ top, inRb: !!e.closest('#rbApp'), tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), vis, len: (src || bg).length }); } }); return out; }).catch(e => [{ err: e.message }]);
  const step = async (name, fn) => { if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) return; try { await fn(); } catch (e) { rep.push({ name, err: e.message.slice(0, 200) }); console.log('ERR', name, e.message.slice(0, 160)); } };


  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html${QS}`, { timeout: 180000 });
  await p.waitForFunction(() => window.TC_API && window.C3 && window.TOPS_S3 && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  await p.evaluate(L => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; const l = Object.assign({}, L); delete l.id; save.look = Object.assign({}, save.look || {}, { s3: l }); save.vlook = l; newCareer(); save.tcWelSeen = 1; save.tcIntro = Date.now(); persist(); try { V.loadAnims(); } catch (e) {} }, LOOK);
  await p.evaluate(() => { try { V.setPlayerLook(save.look, save.flight, save.name, 0); } catch (e) {} }); await p.waitForTimeout(3000);
  await step('title', async () => { await p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} showTitle(); }); await p.waitForTimeout(5000); await shot('title', 'title'); });
  await step('hub', async () => { await p.evaluate(() => { $('login').hidden = true; showHub('play'); }); await p.waitForTimeout(2500); await clean(); await p.waitForTimeout(1500); await shot('hub', 'hub: Tonight'); rep.push({ ptsHub: await pts() });
    const tabs = await p.evaluate(() => [...document.querySelectorAll('#rbTabs button')].map(b => b.dataset.t + ':' + b.textContent.trim())); rep.push({ tabs });
    for (const t of tabs) { const k = t.split(':')[0]; if ((process.env.ALLTABS || /locker/i.test(t)) && !/circ/i.test(t)) { await p.evaluate(k => { const b = document.querySelector(`#rbTabs button[data-t="${k}"]`); b && b.click(); }, k); await p.waitForTimeout(2000); await clean(); await shot('tab_' + k, k); rep.push({ ['pts_' + k]: await pts() }); } if (/circ/i.test(t)) { await p.evaluate(k => { const b = document.querySelector(`#rbTabs button[data-t="${k}"]`); b && b.click(); }, k); await p.waitForTimeout(2500); await clean(); await shot('circuit', 'Circuit tab'); rep.push({ ptsCirc: await pts() }); } } });
  await step('match', async () => { await p.evaluate(() => { showHub('play'); const x = document.querySelector('#rbTabs button'); x && x.click(); }); await p.waitForTimeout(1500); await clean();
    if (await vis('#rbApp [data-s3book]')) await tap('#rbApp [data-s3book]'); await p.waitForTimeout(1500);
    for (let i = 0; i < 20 && !(await p.evaluate(() => typeof S !== 'undefined' && !!S && !S.done).catch(() => false)); i++) { await tap('#s3Go'); await tap('#s3FnGo'); await tap('#rbGo'); await p.waitForTimeout(500); }
    for (let i = 0; i < 1500; i++) { const s = await p.evaluate(() => { try { if (typeof S === 'undefined' || !S || S.done) return 'done'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'play'; }
        if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { const me = S.p[0]; S.busy = true; if (me.score > 200) land(0, -103); else if (me.score - 20 >= 40) land(0, -60); else { me.score = 40; land(0, -166); } }
        const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); const w = document.getElementById('tcWalk'); if (w && !w.hidden) w.click(); return S.cur === 1 ? 'opp' : 'play'; } catch (e) { return 'ERR ' + e.message; } }).catch(() => 'nav');
      if (s !== 'play' && s !== 'opp') break; await p.waitForTimeout(120); }
    for (let i = 0; i < 40 && !(await vis('#rbApp.rb-resmode #rbRGo')); i++) await p.waitForTimeout(250); await p.waitForTimeout(2500); await shot('result', 'match result'); rep.push({ ptsRes: await pts() });
    await p.evaluate(() => { const e = document.querySelector('#rbRUnl') || document.querySelector('#rbApp .rbw-lv'); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(1500); await shot('result_reward', 'result: level-up reward'); });
  fs.writeFileSync(path.join(OUT, TAG + '-' + W + '-report.json'), JSON.stringify({ look: LOOK, w: W, qs: QS, rep, pe: pe.slice(0, 10) }, null, 1));
  console.log('done', TAG, W, rep.length, 'page errors', pe.length); await b.close(); srv.close(); })();
