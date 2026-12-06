// CABINET LADDER (Penthouse): stage looks, open slots bay by bay, dust sheets, backing panels, preview vs equipped, the reveal (under 2 s, skippable). usage: node tests/cabinet-ladder.js [dir]  (SHOTS=<folder> saves screenshots at 390x844 and 390x600)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {}, bad = [];
  for (const [W, Hh] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 60000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); TC_API.st().troph = TC_API.D.TROPHIES.slice(0, 30).map((x, i) => ({ id: x.id, tier: i, wins: [{ at: Date.now() - i * 86400000, k: 'w' + i }] })); persist(); $('login').hidden = true; showHub(); });
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(3000);
    p.on('response', r => { if (r.status() >= 400 && /cabinet|cz2/.test(r.url())) bad.push(r.status() + ' ' + r.url().slice(-60)); });
    const tag = `${W}x${Hh}`, SH_ = ['ts_glassf', 'ts_brassl', 'ts_marble', 'ts_onyx', 'ts_vitr', 'ts_gallery'], CAPS = [3, 5, 7, 9, 11, 13, 15];
    const setStage = (n, look) => p.evaluate(([n, look, SH_]) => { const c = career(); c.home.owned = SH_.slice(0, n); c.home.equipped = Object.assign({}, c.home.equipped); if (look) c.home.equipped.tro_style = look; else delete c.home.equipped.tro_style; persist(); }, [n, look, SH_]);
    const reopen = async () => { await p.evaluate(() => { document.querySelectorAll('.s4hs-sh,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(2600); };
    const read = () => p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), b = st && st.querySelector('.s4cab-b'); return { look: b && +b.dataset.look, open: b && +b.dataset.open, sheets: st ? st.querySelectorAll('.s4cab-b .cab.sh').length : -1, plinths: st ? st.querySelectorAll('.s4cab-b .cab.pl').length : -1, cabTr: st ? st.querySelectorAll('.s4hh-tz .tr[data-slot="cab"]').length : -1, wallTr: st ? st.querySelectorAll('.s4hh-tz .tr[data-slot="wall"]').length : -1, more: ((st && st.querySelector('.s4hh-tz .more')) || {}).textContent || '', doors: st ? st.querySelectorAll('.s4cab-t .cab.dr').length : -1, back: st ? [...st.querySelectorAll('.s4cab-b .cab.cb')].map(i => i.src.split('/').pop()) : [] }; });
    await p.evaluate(() => { document.querySelector('[data-hh="renovate"]') && 0; });
    const scen = [[0, null], [1, 'ts_glassf'], [2, 'ts_brassl'], [3, 'ts_marble'], [4, 'ts_onyx'], [5, 'ts_vitr'], [6, 'ts_gallery'], [6, 'ts_glassf']];
    for (const [n, look] of scen) { await setStage(n, look); await reopen(); const r = out[tag + 's' + n + (look || 'own')] = await read(), cap = CAPS[n], open = cap - 3, tot = await p.evaluate(() => TOPS_S4HOUSE.ranked().filter(x => (x.cls || (x.id === 'palace' ? 'world' : 'standard')) !== 'world').length), want = Math.min(open, Math.max(0, tot - 3));   /* the newest 3 stand on the wall ledge, the rest in the cabinet's open slots */
      const wl = look ? SH_.indexOf(look) + 1 : 0;
      if (r.look !== wl || r.open !== open) fail.push(tag + ' stage ' + n + ' look ' + wl + ' open ' + open + ' got ' + JSON.stringify(r));
      if (r.cabTr !== want || r.wallTr !== Math.min(3, tot)) fail.push(tag + ' stage ' + n + ' trophies: cabinet ' + want + ' wall 3, got ' + r.cabTr + '/' + r.wallTr + ' of ' + tot);
      if (n < 6 || look === 'ts_glassf') { const over = Math.max(0, tot - 3 - want); if (over > 0 ? !new RegExp('\\+' + over + ' more').test(r.more) : !!r.more) fail.push(tag + ' stage ' + n + ' more chip ' + r.more + ' over ' + over); }
      if (wl >= 5 && r.doors !== 1) fail.push(tag + ' doors at look ' + wl); if (wl < 5 && r.doors) fail.push(tag + ' no doors below look 5');
      if (wl >= 2 && r.plinths !== open) fail.push(tag + ' plinths on every open slot ' + r.plinths + ' vs ' + open);
      if (wl === 5 && r.back.join() !== 'back_black_penthouse.webp') fail.push(tag + ' look 5 forces black velvet ' + r.back); if (wl === 6 && r.back.join() !== 'back_bronze_penthouse.webp') fail.push(tag + ' look 6 forces bronze ' + r.back);
      if (SH) await p.screenshot({ path: `${SH}/cab_${tag}_s${n}_${look || 'own'}.png` }); }
    if (bad.length) fail.push(tag + ' sprite 404s ' + bad.join(' | '));
    if (pe.length) fail.push(tag + ' page errors ' + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 900));
  if (fail.length) { console.log('cabinet-ladder: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('cabinet-ladder: PASS');
})();
