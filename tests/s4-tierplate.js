// Debrief venue plate follows the tier the match was played in (S.opts.tier), not the event level. Flag off: no data-vt, no --vp.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9, MAP cdn.jsdelivr.net 127.0.0.1:9, MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9'] }); const fail = [], out = {};
  // One page per flag state; the 3D venue and figures are stubbed (the plate choice is DOM logic), debrief is forced after each beginMatch.
  const page = async qs => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [];
    p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_S3V = Object.assign({}, window.TOPS_S3V); for (let i = 0; i < 7; i++) window.TOPS_S3V['s3/assets/venue/dbr_t' + i + '.webp'] = 'abcd123' + i; /* dev index.html has no build hash map: the shipped page does */ try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto(base + qs, { timeout: 420000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3 && window.TOPS_S3, null, { timeout: 400000 });
    await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; ['buildVenue', 'walkOn', 'setOpponentLook', 'setPlayerLook', 'clearDarts'].forEach(k => { try { V[k] = () => {}; } catch (e) {} }); });
    return { p, pe, ctx };
  };
  const debrief = (p, tier, s3id) => p.evaluate(async ([tier, s3id]) => {
    const old = document.getElementById('s4deb'); if (old) old.remove(); $('result').hidden = true; await new Promise(r => setTimeout(r, 100));
    beginMatch({ mode: 'career', tier, p0: 'Hayden', oppName: 'Cal Tester', oppAvg: 60, legs: 3, purse: 100 });
    if (s3id) S.s3 = { id: s3id, level: 0 };
    const ev = s3id && window.TOPS_CIRCUIT && TOPS_CIRCUIT.eventOf ? TOPS_CIRCUIT.eventOf(s3id) : null;
    S.p[0].legs = 2; S.p[1].legs = 0; S.done = true; $('result').hidden = false;
    await new Promise(r => setTimeout(r, 700));
    const d = document.getElementById('s4deb');
    return { has: !!d, vt: d ? d.dataset.vt : null, vp: d ? d.style.getPropertyValue('--vp') : null, evLevel: ev ? ev.level : null, scene: document.documentElement.classList.contains('s4scene'), hash: true };
  }, [tier, s3id]);
  // The renderer can run out of memory on a shared box: a crashed page is retried once on a fresh page.
  const withPage = async (qs, fn) => { for (let k = 0; ; k++) { const h = await page(qs); try { const v = await fn(h); h.pe.length && (out.pe = (out.pe || []).concat(h.pe)); await h.ctx.close(); return v; } catch (e) { out.retry = (out.retry || 0) + 1; try { await h.ctx.close(); } catch (e2) {} if (k) throw e; } } };
  out.on = {}; let r;
  await withPage('?s3=1&s4=1&town=1&scene=1', async ({ p }) => {
    r = out.on.pt_floor = await debrief(p, 5, 'pt_floor');
    if (!r.has || r.vt !== '5' || !/dbr_t5\.webp\?v=abcd1235\)$/.test(r.vp)) fail.push('pt_floor: expected dbr_t5 with ?v hash ' + JSON.stringify(r));
    if (r.evLevel !== 6) fail.push('pt_floor event level expected 6, got ' + r.evLevel);
    r = out.on.t3 = await debrief(p, 3, null);
    if (!r.has || r.vt !== '3' || !/dbr_t3\.webp\?v=abcd1233\)$/.test(r.vp)) fail.push('non-circuit t3: ' + JSON.stringify(r));
    r = out.on.t6 = await debrief(p, 6, null); if (r.vt !== '6') fail.push('tier 6: ' + JSON.stringify(r));
    r = out.on.t0 = await debrief(p, 0, null); if (r.vt !== '0') fail.push('tier 0: ' + JSON.stringify(r));
  });
  await withPage('?s3=1&s4=1&town=1&scene=0', async ({ p }) => {
    r = out.off = await debrief(p, 5, 'pt_floor');
    if (r.has || r.scene || r.vt != null || r.vp) fail.push('flag off: no scene debrief, no data-vt/--vp: ' + JSON.stringify(r));
  });
  if (out.pe) fail.push('pageerrors ' + out.pe.slice(0, 2));
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-tierplate');
})();
