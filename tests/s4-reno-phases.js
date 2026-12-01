// House progression in three phases (Hayden 7:43pm): Repairs > Renovate > Furnish. node tests/s4-reno-phases.js [dir]
//  The Upgrade sheet has tabs rp,rv,cz,rn; Renovate is locked (with its reason) while repairs are open; with the inside jobs done it opens, but
//  without a plate variant a step says 'Coming soon'; with a variant (injected here: Director's manifest gives stages[i].reno[n-1]) steps buy in
//  order for Career's price, the plate and the slot boxes change, the save is career().home.reno[stage] = n; a save without reno = 0 (backfill).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const boot = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SH ? 2 : 1 }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 400; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(1800); return { ctx, p }; };
  const { ctx, p } = await boot('?s4=1'); const S = () => p.evaluate(() => { const Sh = document.querySelector('.s4hs-sh'), c = career(); return { open: !!Sh, tabs: Sh ? [...Sh.querySelectorAll('[data-tb]')].map(x => x.dataset.tb) : null, tab: Sh && (Sh.querySelector('[data-tb][aria-selected="true"]') || {}).dataset.tb, txt: Sh ? Sh.querySelector('.bd').textContent.replace(/\s+/g, ' ') : '', bank: c.bank, reno: (c.home || {}).reno, ok: Sh && Sh.querySelector('.hs-ac .ok') ? { t: Sh.querySelector('.hs-ac .ok').textContent.trim(), dis: Sh.querySelector('.hs-ac .ok').disabled } : null, plate: (document.querySelector('#rbApp .s4hh-pl') || { dataset: {} }).dataset.want || '', steps: Sh ? [...Sh.querySelectorAll('[data-rvp]')].map(x => x.className.replace(/hs-tl hs-rv|sel/g, '').trim()) : null }; });
  const click = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
  let s; try {
    await p.evaluate(() => document.querySelector('.s4hh-strip .rn').click()); await p.waitForTimeout(700); s = out.open = await S();
    if (s.tabs.join() !== 'rp,rv,cz,rn') fail.push('tabs ' + JSON.stringify(s.tabs));
    await click('.s4hs-sh [data-tb="rv"]'); await p.waitForTimeout(300); s = out.locked = await S();
    if (s.tab !== 'rv' || !/repair/i.test(s.txt) || !/Go to Repairs|unlock/i.test(s.txt) || (s.ok && !s.ok.dis)) fail.push('locked renovate ' + JSON.stringify(s));
    if (SH) await p.screenshot({ path: SH + '_locked.png' });
    await click('.s4hs-sh [data-tb="rp"]'); await p.waitForTimeout(200);
    await p.evaluate(() => { career().bank = 5000; persist(); TOPS_HOME.repairs(career(), { view: 'int' }).forEach(j => { if (!j.done) TOPS_HOME.repair(career(), j.id); }); persist(); TOPS_RB.render(); });
    await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('.s4hh-strip .rn').click()); await p.waitForTimeout(600); await click('.s4hs-sh [data-tb="rv"]'); await p.waitForTimeout(300); s = out.open2 = await S();
    if (/🔒/.test(s.tabs && s.txt.slice(0, 40)) || !/Coming soon/i.test(s.txt)) fail.push('no plate: coming soon ' + JSON.stringify(s));
    if (SH) await p.screenshot({ path: SH + '_soon.png' });
    // inject Director-style variants on the Shack: a wider room moves the board
    const inj = await p.evaluate(() => { const K = TOPS_HSLOT.kit(), st = K.stages[0]; const b0 = JSON.stringify(TOPS_HSLOT.boxes(0)); const base = st.board; st.reno = [1, 2, 3].map(n => Object.assign({}, st, { reno: undefined, board: Object.assign({}, st.board, { x: (st.board.x || .5) - .02 * n }) })); return { b0, has: !!st.reno }; });
    await click('.s4hs-sh [data-tb="cz"]'); await click('.s4hs-sh [data-tb="rv"]'); await p.waitForTimeout(400); s = out.v1 = await S();
    if (/Coming soon/i.test(s.txt) || !s.ok || s.ok.dis) fail.push('step 1 buyable ' + JSON.stringify(s));
    const price1 = await p.evaluate(() => TOPS_HSLOT.reno.price(TOPS_HSLOT.reno.base().id, 1)); const b1 = s.bank;
    const R = n => p.evaluate(n => TOPS_HSLOT.reno.buy(n), n);
    const bad = await R(2); if (bad.ok) fail.push('step 2 before 1 bought');
    await click('.s4hs-sh .hs-ac .ok'); await p.waitForTimeout(800); s = out.bought1 = await S();
    if (s.reno.shack !== 1 || s.bank !== b1 - price1) fail.push('buy 1 ' + JSON.stringify([s.reno, s.bank, b1, price1]));
    const bx = await p.evaluate(() => JSON.stringify(TOPS_HSLOT.boxes(0))); if (bx === inj.b0) fail.push('slot boxes did not move with the plate');
    for (const n of [2, 3]) { const r = await R(n); if (!r.ok) fail.push('buy ' + n + ' ' + JSON.stringify(r)); }
    s = out.all = await S(); if (s.reno.shack !== 3) fail.push('3 steps ' + JSON.stringify(s.reno)); if ((await R(3)).ok) fail.push('step 4 exists');
    if (SH) { await p.waitForTimeout(500); await p.screenshot({ path: SH + '_done.png' }); }
    // backfill: no home.reno = step 0, repairs stay done
    const bf = await p.evaluate(() => { const h = career().home; delete h.reno; persist(); return { r: TOPS_HSLOT.reno.n(TOPS_HSLOT.reno.base().id), rd: TOPS_HSLOT.reno.repairsDone() }; });
    if (bf.r !== 0 || !bf.rd) fail.push('backfill ' + JSON.stringify(bf));
  } catch (e) { fail.push('threw ' + e.message); }
  if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(out).slice(0, 1800)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-reno-phases');
})();
