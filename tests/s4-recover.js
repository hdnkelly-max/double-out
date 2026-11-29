// S4 pacesim dead end, end to end on the page (ChatGPT P1-1, Producer 29 Nov): the fix to broke() and the recovery offer ships to everyone,
// so the real flow is checked with S4 OFF (Season 3 rules, Q-School week 52) and ON (Q-School week 26):
//   broke on the DPNZ Tour with an earned, free Q-School place on the calendar -> view().recover offers a Tour stop (on 4.35: null, a dead end
//   for Play) -> TOPS_S3.recover() books it on debt -> reload mid-event: still booked, debt and the Q-School place kept -> the event finishes,
//   half of the prize repays the debt -> the Q-School place is still there to take (and still free)
// usage: node tests/s4-recover.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  for (const s4 of [0, 1]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    const ready = async () => { await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TOPS_CIRCUIT, null, { timeout: 120000 }); await p.waitForTimeout(1000); };
    await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1&s4=' + s4); await ready();
    const W = s4 ? 26 : 52, k = 's4=' + s4;
    await p.evaluate(W => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
      newCareer(); const c = career(), k = c.circuit; c.bank = 20; Object.assign(k, { level: 3, week: W, pts: { dpnz: 120 }, res: { dpnz: [120] }, dpnzEv: 2, qsOffer: true, grants: { 1: 1, 2: 1, 3: 1 } }); c.tier = 3; persist(); }, W);
    const v0 = await p.evaluate(() => { const v = TOPS_S3.view(); return { recover: v.recover, qs: v.calendar.filter(e => e.id === 'qschool').map(e => ({ cost: e.cost, can: e.canAfford })) }; });
    const r = await p.evaluate(() => TOPS_S3.recover());
    const s1 = await p.evaluate(() => { const c = career(), k = c.circuit; return { live: k.live && k.live.id, rec: !!(k.live && k.live.recovery), debt: k.debt, bank: c.bank, qs: !!k.qsOffer }; });
    await p.reload(); await ready();
    const s2 = await p.evaluate(() => { const c = career(), k = c.circuit; return { live: k.live && k.live.id, rec: !!(k.live && k.live.recovery), debt: k.debt, bank: c.bank, qs: !!k.qsOffer }; });
    const s3 = await p.evaluate(() => { const c = career(), k = c.circuit; let r; for (let i = 0; i < 8; i++) { k.bank = c.bank; r = TOPS_CIRCUIT.result(k, i < 2); c.bank = k.bank; persist(); if (r && r.done) break; }
      const v = TOPS_S3.view(); return { fin: r && r.fin, prize: r && r.prize, debt: k.debt || 0, bank: c.bank, qs: !!k.qsOffer, week: k.week, lv: k.level, qsNext: TOPS_CIRCUIT.qsNext(k) }; });
    out[k] = { v0, r, s1, s2, s3 }; await ctx.close();
    if (!v0.recover || v0.recover.id === 'qschool' || !v0.qs.length || v0.qs[0].cost !== 0) f.push(k + ' broke with a free Q-School place: a Tour stop recovery is offered ' + JSON.stringify(v0));
    if (!r || !r.ok || !s1.live || s1.live === 'qschool' || !s1.rec || !(s1.debt > 0) || !s1.qs) f.push(k + ' recovery books on debt, Q-School place kept ' + JSON.stringify({ r, s1 }));
    if (JSON.stringify(s1) !== JSON.stringify(s2)) f.push(k + ' reload mid-recovery changed the state ' + JSON.stringify({ s1, s2 }));
    if (!(s3.prize > 0) || s3.debt !== Math.max(0, s1.debt - Math.round(s3.prize / 2)) || !s3.qs || s3.lv !== 3 || !s3.qsNext || s3.qsNext.cost !== 0) f.push(k + ' finished: half the prize repays the debt, the place is still free ' + JSON.stringify({ s1, s3 }));
    if (errs.length) f.push(k + ' page errors ' + errs.slice(0, 2).join(' | '));
  }
  await b.close();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: S4 off and on: broke with a free Q-School place -> a Tour stop recovery entry, booked on debt, survives a reload, the prize repays half, the place stays free');
  console.log(JSON.stringify(out)); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
