// Move-in repairs, the hub's side (Hayden via Producer 18:58; Career's tc/home.js v2c repairs API, Director's dm_* ids). node tests/s4-house-repairs-ui.js [dir]
//  390x844, a new career at the Shack (5 inside jobs + Career's 6 outside ones): the open inside jobs draw Director's damage art above the
//  plate and below every kit item; the strip counts the whole house ('Rundown 0/11'); Upgrade opens on a Repairs tab (first) with the
//  inside meter and the 5 inside jobs cheapest first (dm_rubbish first; prices are read from Career, re-balanced in 4.76); tapping a
//  job frames its area; Fix charges that job once (reserve + tonight kept), its art wipes off (dm_floor also swaps the floor band), the
//  meter and the strip follow; a double tap charges once; paint while the walls are open offers Fix + buy as one charge; the Renovation
//  card shows the next stage's move-in work; all 5 inside jobs make the inside tab 'Done up 5/5' (the house waits on the outside);
//  nothing changes tonight's entry (Play stays). ?s4=0: no repairs drawn.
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
  { const { ctx, p } = await boot('?s4=1');
    const st = () => p.evaluate(() => { const c = career(), cd = TOPS_HOME.condition(c), S = document.querySelector('.s4hs-sh'), ok = S && S.querySelector('.hs-ac .ok');
      return { bank: c.bank, cd: cd.line, dmg: [...new Set([...document.querySelectorAll('#rbApp .s4hs-dmg[data-job]:not(.wipe)')].map(e => e.dataset.job))], plate: document.querySelector('#rbApp .s4hh-pl') ? document.querySelector('#rbApp .s4hh-pl').dataset.want || '' : '', strip: (document.querySelector('#rbApp .s4hh-strip .cond') || {}).textContent || '',
        tab: S && (S.querySelector('[data-tb][aria-selected="true"]') || {}).dataset ? S.querySelector('[data-tb][aria-selected="true"]').dataset.tb : null, tabs: S ? [...S.querySelectorAll('[data-tb]')].map(x => x.dataset.tb) : null,
        jobs: S ? [...S.querySelectorAll('[data-job]')].map(x => x.dataset.job + (x.classList.contains('hs-done') ? ':done' : '')) : null, ok: ok ? (ok.querySelector('b') || ok).textContent.trim() : null, meter: S && S.querySelector('.hs-cond') ? S.querySelector('.hs-cond').textContent.replace(/\s+/g, ' ').trim() : null,
        play: !!document.querySelector('#rbApp .s4hh-go') }; });
    let s = out.hub = await st();
    if (s.dmg.join() !== 'dm_rubbish,dm_window,dm_floor' || !/Rundown 0\/11/.test(s.strip) || !/^shack\|\|L1/.test(s.plate)) fail.push('rundown shack ' + JSON.stringify(s));
    out.z = await p.evaluate(() => { const d = [...document.querySelectorAll('#rbApp .s4hs-dmg')].map(e => +getComputedStyle(e).zIndex), k = [...document.querySelectorAll('#rbApp .s4hs-k')].map(e => +getComputedStyle(e).zIndex); return { dmax: Math.max(...d), kmin: Math.min(...k) }; });
    if (!(out.z.dmax < out.z.kmin)) fail.push('damage above an item ' + JSON.stringify(out.z));
    if (SH) await p.screenshot({ path: SH + '_hub.png' });
    await p.evaluate(() => document.querySelector('.s4hh-strip .rn').click()); await p.waitForTimeout(800); s = out.open = await st();
    if (s.tab !== 'rp' || s.tabs.join() !== 'rp,rv,cz,rn' || s.jobs.length !== 5 || s.jobs[0] !== 'dm_rubbish' || !/Rundown/.test(s.meter) || s.ok !== 'Fix · $10') fail.push('repairs tab ' + JSON.stringify(s));
    if (SH) await p.screenshot({ path: SH + '_tab.png' });
    // the floor job frames the floor; fix it with a double tap: one charge, its overlay wipes
    await p.evaluate(() => document.querySelector('.s4hs-sh [data-job="dm_floor"]').click()); await p.waitForTimeout(600);
    out.frame = await p.evaluate(() => { const st = TOPS_HSLOT.kit().stages[0], pl = document.querySelector('#rbApp .s4hh-pl').getBoundingClientRect(), bx = document.querySelector('.s4hs-sh .bx').getBoundingClientRect(), R = document.querySelector('#rbApp .s4hh-room').getBoundingClientRect(); const y = pl.top + st.rug.y * pl.height; return { y: Math.round(y), win: [Math.round(R.top), Math.round(Math.min(R.bottom, bx.top))] }; });
    if (out.frame.y < out.frame.win[0] || out.frame.y > out.frame.win[1]) fail.push('floor job not framed ' + JSON.stringify(out.frame));
    const b0 = await p.evaluate(() => career().bank), P = await p.evaluate(() => Object.fromEntries(TOPS_HOME.repairs(career(), { view: 'int' }).map(x => [x.id, x.price])));   /* Career's prices (re-balanced 4.76), not hardcoded */
    await p.evaluate(() => { const f = document.querySelector('.s4hs-sh [data-fix]'); f.click(); f.click(); }); await p.waitForTimeout(400);
    out.wiping = await p.evaluate(() => !!document.querySelector('#rbApp .s4hs-dmg.wipe[data-job="dm_floor"]')); await p.waitForTimeout(900); s = out.fixed = await st();
    if (b0 - s.bank !== P.dm_floor || s.dmg.includes('dm_floor') || s.dmg.length !== 2 || !/1\/11/.test(s.strip) || !/1\/5/.test(s.meter) || !s.jobs.includes('dm_floor:done') || !/dm_floor/.test(s.plate)) fail.push('fix once, wipe ' + JSON.stringify(Object.assign({ charged: b0 - s.bank, wiping: out.wiping }, s)));
    // Fix + buy: paint waits on the walls
    out.gate = await p.evaluate(async () => { const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-tb="cz"]').click(); await new Promise(r => setTimeout(r, 200)); S.querySelector('[data-gp="decor"]').click(); const x = S.querySelector('.sl [data-sl="paint"]'); x && x.click(); await new Promise(r => setTimeout(r, 200));
      const t = [...S.querySelectorAll('.hs-tl[data-it]')].find(e => e.dataset.it); t.click(); await new Promise(r => setTimeout(r, 300)); const ok = S.querySelector('.hs-ac .ok'); const txt = ok.textContent.replace(/\s+/g, ' ').trim(), b0 = career().bank, it = TOPS_HSLOT.catalogue().find(i => i.id === t.dataset.it);
      ok.click(); ok.click(); const ok2 = S.querySelector('.hs-ac .ok'); if (ok2 && ok2 !== ok) ok2.click(); await new Promise(r => setTimeout(r, 900));   /* a fast double tap: one repair charge, one item charge */ return { txt, charged: b0 - career().bank, price: it.price, walls: TOPS_HOME.repairs(career()).find(j => j.id === 'dm_line').done, eq: career().home.equipped.paint === it.id }; });
    if (!/^Fix \+ buy/.test(out.gate.txt) || out.gate.charged !== out.gate.price + P.dm_line || !out.gate.walls || !out.gate.eq) fail.push('fix + buy ' + JSON.stringify(out.gate));
    // the save is committed before the wipe plays: fix a job and reload straight away (mid-wipe)
    out.reload = await p.evaluate(async () => { const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-tb="rp"]').click(); await new Promise(r => setTimeout(r, 300)); const f = S.querySelector('[data-fix]'); const id = f.dataset.fix, b0 = career().bank; f.click(); return { id, b0, b1: career().bank }; });
    await p.waitForTimeout(150); await p.reload(); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_RB && window.TOPS_HSLOT, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { $('login').hidden = true; showHub(); document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(1800);
    out.after = await p.evaluate(id => ({ bank: career().bank, done: TOPS_HOME.repairs(career()).find(j => j.id === id).done, drawn: !!document.querySelector(`#rbApp .s4hs-dmg[data-job="${id}"]`), cd: TOPS_HOME.condition(career()).line }), out.reload.id);
    if (out.after.bank !== out.reload.b1 || !out.after.done || out.after.drawn) fail.push('reload mid-wipe ' + JSON.stringify([out.reload, out.after]));
    await p.evaluate(() => document.querySelector('.s4hh-strip .rn').click()); await p.waitForTimeout(700);
    // the renovation card shows the next stage's move-in work
    out.reno = await p.evaluate(async () => { const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-tb="rn"]').click(); await new Promise(r => setTimeout(r, 300)); return S.querySelector('.bd').textContent.replace(/\s+/g, ' '); });
    if (!/Move-in work\s*\d+ jobs, \$[\d,]+/.test(out.reno)) fail.push('renovation card move-in work ' + out.reno.slice(0, 200));
    // the rest: the last one stamps Done up; tonight's Play still there
    out.rest = await p.evaluate(async () => { career().bank = 9000; persist(); const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-tb="rp"]').click(); await new Promise(r => setTimeout(r, 300)); let stamp = false;
      for (let i = 0; i < 6; i++) { const f = S.querySelector('[data-fix]'); if (!f) break; f.click(); await new Promise(r => setTimeout(r, 900)); if (document.querySelector('#rbApp .s4hs-stamp')) stamp = true; }
      return { stamp, cd: TOPS_HOME.condition(career()).line, dmg: document.querySelectorAll('#rbApp .s4hs-dmg[data-job]:not(.wipe)').length, body: S.querySelector('.bd').textContent.replace(/\s+/g, ' ').slice(0, 80) }; });
    /* the inside tab is done up; the whole house (and its stamp) waits on Career's outside jobs (shack 5 inside + 6 outside) */
    if (!/Done up\s*5\/5/.test(out.rest.body) || !/5\/11/.test(out.rest.cd) || out.rest.dmg) fail.push('inside done up ' + JSON.stringify(out.rest));
    await p.keyboard.press('Escape'); await p.waitForTimeout(500); out.play = (await st()).play; if (!out.play) fail.push('tonight’s Play gone');
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await boot('?s4=0'); out.off = await p.evaluate(() => document.querySelectorAll('.s4hs-dmg').length); if (out.off) fail.push('?s4=0 draws damage'); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house-repairs-ui');
})();
