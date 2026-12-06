// CABINET LADDER, Customise + reveal: previews are separate from equipped and write nothing; the backdrop shows on open bays; a real upgrade plays a reveal under 2 s that a tap skips. usage: node tests/cabinet-reveal.js [dir]  (SHOTS=<folder>)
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
    const tag = `${W}x${Hh}`, SH_ = ['ts_glassf', 'ts_brassl', 'ts_marble', 'ts_onyx', 'ts_vitr', 'ts_gallery'];
    await p.evaluate(([SH_]) => { const c = career(); c.home.owned = SH_.slice(0, 2); c.home.equipped = Object.assign({}, c.home.equipped, { tro_style: 'ts_brassl' }); persist(); window.__ev = []; window.addEventListener('tops:shelf-upgrade', e => window.__ev.push(e.detail)); }, [SH_]);
    await p.evaluate(() => { document.querySelectorAll('.s4hs-sh,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(2600);
    await p.evaluate(() => document.querySelector('[data-hh="renovate"]').click()); await p.waitForSelector('.s4hs-sh .rw'); await p.waitForTimeout(600);
    await p.click('.s4hs-sh [data-gp="display"]'); await p.waitForTimeout(500); await p.click('.s4hs-sh [data-sl="tro_style"]'); await p.waitForTimeout(900);
    const S = () => p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), b = st && st.querySelector('.s4cab-b'); return { look: b && +b.dataset.look, open: b && +b.dataset.open, sheets: st ? st.querySelectorAll('.s4cab-b .cab.sh:not(.gh)').length : -1, ghosts: st ? st.querySelectorAll('.cab.gh').length : -1, chip: !!(st && st.querySelector('.cab-chip')), skip: !!(st && st.querySelector('.cab-skip')), rv: st ? st.querySelectorAll('.rv').length : -1, back: st ? [...st.querySelectorAll('.s4cab-b .cab.cb')].map(i => i.src.split('/').pop()) : [], cabTr: st ? st.querySelectorAll('.s4hh-tz .tr[data-slot="cab"]').length : -1, eq: JSON.stringify(career().home.equipped), own: career().home.owned.join(), bank: career().bank, line: ((document.querySelector('.s4hs-sh .pvl') || {}).textContent || '') }; });
    const b0 = await S(); out[tag + 'base'] = b0; if (b0.look !== 2 || b0.open !== 4) fail.push(tag + ' start at look 2 open 4 ' + JSON.stringify(base));
    await p.click('.s4hs-sh .rw [data-it="ts_marble"]'); await p.waitForTimeout(1300); const a = out[tag + 'next'] = await S(); if (SH) await p.screenshot({ path: `${SH}/rv_${tag}_preview_next.png` });
    if (a.look !== 3 || a.open !== 6 || a.eq !== b0.eq || a.own !== b0.own || a.bank !== b0.bank) fail.push(tag + ' preview of the next stage: look 3, 6 open, nothing written ' + JSON.stringify(a));
    await p.click('.s4hs-sh .rw [data-it="ts_vitr"]'); await p.waitForTimeout(1300); const w = out[tag + 'wait'] = await S(); if (SH) await p.screenshot({ path: `${SH}/rv_${tag}_preview_wait.png` });
    if (w.look !== 5 || w.open !== 12 || w.eq !== b0.eq || !/buy the stage before first/.test(w.line)) fail.push(tag + ' a stage two steps ahead shows the whole cabinet and says so ' + JSON.stringify(w));
    await p.click('.s4hs-sh [data-sl="tro_back"]'); await p.waitForTimeout(800); await p.click('.s4hs-sh .rw [data-it="tb_navy"]'); await p.waitForTimeout(1300); const bk = out[tag + 'back'] = await S(); if (SH) await p.screenshot({ path: `${SH}/rv_${tag}_preview_back.png` });
    if (bk.back.join() !== 'back_navy_penthouse.webp' || bk.open !== 12 || bk.eq !== b0.eq) fail.push(tag + ' backdrop previews a real panel on open bays ' + JSON.stringify(bk));
    await p.click('.s4hs-sh [data-sl="tro_style"]'); await p.waitForTimeout(800); const back0 = await S(); if (back0.look !== 2 || back0.back.length) fail.push(tag + ' leaving a preview restores the equipped look ' + JSON.stringify(back0));
    await p.click('.s4hs-sh .rw [data-it="ts_marble"]'); await p.waitForTimeout(900); await p.click('.s4hs-sh [data-buy]');
    const t0 = Date.now(), ev = []; for (const ms of [120, 700, 1500]) { await p.waitForTimeout(Math.max(0, ms - (Date.now() - t0))); const r = await S(); ev.push([ms, r.ghosts, r.chip, r.skip, r.rv]); if (SH) await p.screenshot({ path: `${SH}/rv_${tag}_reveal_${ms}.png` }); }
    out[tag + 'rv'] = ev; if (!ev[0][1] || !ev[0][3]) fail.push(tag + ' the sheet lifts and a tap-to-skip layer is there at 0.1 s ' + JSON.stringify(ev)); if (!ev[2][2]) fail.push(tag + ' the chip shows at 1.5 s ' + JSON.stringify(ev));
    await p.waitForTimeout(Math.max(0, 2300 - (Date.now() - t0))); const done = await S(); if (done.chip || done.skip || done.rv || done.ghosts) fail.push(tag + ' the reveal is gone by 2.3 s ' + JSON.stringify(done));
    const d1 = await p.evaluate(() => ({ ev: window.__ev.length, gained: (window.__ev[0] || {}).gained, text: (window.__ev[0] || {}).text })); out[tag + 'event'] = d1; if (d1.ev !== 1 || d1.gained !== 2 || !/9/.test(d1.text)) fail.push(tag + ' one upgrade event, +2 slots ' + JSON.stringify(d1));
    if (done.look !== 3 || done.open !== 6) fail.push(tag + ' after buying: look 3, 6 open ' + JSON.stringify(done));
    /* skip: buy the next stage and tap the layer */
    await p.click('.s4hs-sh .rw [data-it="ts_onyx"]'); await p.waitForTimeout(900); await p.click('.s4hs-sh [data-buy]'); await p.waitForTimeout(450); const sk = await S(); if (!sk.skip) fail.push(tag + ' skip layer present mid reveal ' + JSON.stringify(sk));
    await p.evaluate(() => document.querySelector('.cab-skip').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))); await p.waitForTimeout(150); const sk2 = await S(); if (sk2.chip || sk2.skip || sk2.rv || sk2.ghosts) fail.push(tag + ' a tap ends the reveal ' + JSON.stringify(sk2));
    if (pe.length) fail.push(tag + ' page errors ' + pe.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 900));
  if (fail.length) { console.log('cabinet-reveal: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('cabinet-reveal: PASS');
})();
