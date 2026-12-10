// S4 Slice 1 (b)+(c) ChatGPT P2s (Producer 29 Nov 14:43): the new routes survive a save and a reload.
//   1 Q-School booked from the DPNZ Tour, page reloaded: still booked (live qschool, money paid once), the level and DPNZ season unchanged;
//     played to a semi-final after the reload: Tour Card level, card true; reload again: still there
//   2 the same from the Trans-Tasman level: booked, reloaded, out in the first round: still at the Trans-Tasman, the TT event on
//   3 a mid-DPNZ save right before its qualifying result (1 event played, 300 points with a final), reloaded, then the qualifying win:
//     the Trans-Tasman (level 4, tier 4), not the Palace; reload: level 4 kept; a Trans-Tasman final then goes to the Palace
//   4 the screens say Q-School plays at your own level ("played at your level" on the level card and the poster)
// usage: node tests/s4-ttqs-save.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const ready = async () => { await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TC_API && window.TOPS_CIRCUIT, null, { timeout: 120000 }); await p.waitForTimeout(1200); };
  await p.goto('file://' + path.join(dir, 'index.html') + '?s3=1'); await ready();
  const reload = async () => { await p.reload(); await ready(); };
  // one match result the way the game applies it (tc/s3.js careerAfterMatch: sync the bank, report, set the tier, persist)
  const R = `window.__res = n => { const out = []; for (let i = 0; i < n.length; i++) { const c = career(), k = c.circuit; k.bank = c.bank; const r = TOPS_CIRCUIT.result(k, n[i]); c.bank = k.bank; c.tier = k.level; persist(); out.push(r); if (r && r.done) break; } return out[out.length - 1]; };`;
  const snap = () => p.evaluate(() => { const c = career(), k = c.circuit; return { lv: k.level, tier: c.tier, live: k.live && k.live.id, round: k.live && k.live.round, bank: c.bank, card: !!k.card, week: k.week, dpnz: k.pts.dpnz || 0, ev: k.dpnzEv || 0, cal: TOPS_S3.view().calendar.map(e => e.id) }; });
  const setup = o => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
    newCareer(); const c = career(), k = c.circuit; c.bank = o.bank; Object.assign(k, o.k); c.tier = k.level; persist(); return !!k; }, o);
  // 1 DPNZ
  await setup({ bank: 20000, k: { level: 3, week: 26, pts: { dpnz: 250 }, res: { dpnz: [150, 100] }, dpnzEv: 3, dpnzF: 0, dpnzSF: 1, grants: { 1: 1, 2: 1, 3: 1 } } });
  out.b1 = await p.evaluate(() => TOPS_S3.book('qschool')); const s0 = await snap(); await reload(); const s1 = await snap();
  if (!out.b1.ok || s1.live !== 'qschool' || s1.lv !== 3 || s1.bank !== 20000 - 3700 || s1.dpnz !== 250 || s1.ev !== 3 || JSON.stringify(s0) !== JSON.stringify(s1)) f.push('1 booked Q-School survives a reload ' + JSON.stringify({ b: out.b1, s0, s1 }));
  await p.evaluate(R); out.r1 = await p.evaluate(() => __res([true, true, true, true, true, false])); const s2 = await snap(); await reload(); const s3 = await snap();
  if (s2.lv !== 5 || !s2.card || s2.tier !== 5 || s3.lv !== 5 || !s3.card || s3.live || !s3.cal.some(x => /^pc_/.test(x))) f.push('1 Q-School semi after the reload: Tour Card, kept on reload ' + JSON.stringify({ s2, s3, r: out.r1 }));
  out.dpnz = { s1, s3 };
  // 2 Trans-Tasman
  await setup({ bank: 20000, k: { level: 4, week: 78, pts: { dpnz: 500 }, grants: { 1: 1, 2: 1, 3: 1, 4: 1 } } });
  out.v2 = await p.evaluate(() => TOPS_S3.view().calendar.map(e => e.id)); out.b2 = await p.evaluate(() => TOPS_S3.book('qschool')); await reload(); const t1 = await snap();
  if (!out.b2.ok || t1.live !== 'qschool' || t1.lv !== 4) f.push('2 TT: booked Q-School survives a reload ' + JSON.stringify({ v: out.v2, b: out.b2, t1 }));
  await p.evaluate(R); await p.evaluate(() => __res([false])); await reload(); const t2 = await snap();
  if (t2.lv !== 4 || t2.live || !t2.cal.includes('tt_bne') || t2.card) f.push('2 TT: out at Q-School, still at the Trans-Tasman after a reload ' + JSON.stringify(t2));
  // 3 mid-DPNZ save before the qualifying result
  await setup({ bank: 20000, k: { level: 3, week: 20, pts: { dpnz: 300 }, res: { dpnz: [300] }, dpnzEv: 1, dpnzF: 1, dpnzSF: 0, grants: { 1: 1, 2: 1, 3: 1 } } });
  await p.evaluate(() => TOPS_S3.book('dpnz_akl')); await reload(); await p.evaluate(R); const m0 = await snap();
  out.r3 = await p.evaluate(() => __res([true, true, true, true, true, true, true, true])); const m1 = await snap(); await reload(); const m2 = await snap();
  if (m0.live !== 'dpnz_akl' || m1.lv !== 4 || m1.tier !== 4 || !(out.r3 && out.r3.up && out.r3.up.to === 4) || m2.lv !== 4 || !m2.cal.includes('tt_bne')) f.push('3 the qualifying result after a reload goes to the Trans-Tasman ' + JSON.stringify({ m0, m1, m2, r: out.r3 && out.r3.up }));
  await p.evaluate(() => TOPS_S3.book('tt_bne')); await reload(); await p.evaluate(R); out.r4 = await p.evaluate(() => __res([true, true, false])); const m3 = await snap(); // 16 -> QF, SF: lose the final
  if (m3.lv !== 6 || !(out.r4 && out.r4.up && out.r4.up.to === 6)) f.push('3 the Trans-Tasman final then goes to the Palace ' + JSON.stringify({ m3, r: out.r4 }));
  // 4 copy
  await setup({ bank: 20000, k: { level: 3, week: 26, pts: { dpnz: 250 }, res: { dpnz: [150, 100] }, dpnzEv: 3, grants: { 1: 1, 2: 1, 3: 1 } } });
  await p.evaluate(() => { localStorage.setItem('tops_s3_seen', JSON.stringify({ h: career().circuit.history.length, lv: 3, r: -1, id: '', g: 0 })); try { showHub('play'); } catch (e) {} });
  await p.waitForTimeout(1500);
  // S4 launch default: Q-School is week 26 of each year and the circuit board draws it as an .s4p-mini card (the S3 poster copy is gone)
  await p.evaluate(() => { const v = [...document.querySelectorAll('#rbMain *')].find(e => /view circuit/i.test(e.textContent) && e.children.length === 0); v && v.click(); }); await p.waitForTimeout(2500);
  out.copy = await p.evaluate(() => { const bk = document.querySelector('[data-s3book="qschool"]'), a = bk && bk.closest('.s4p-mini'), r = a && a.getBoundingClientRect(); return { has: !!a, txt: a ? a.innerText.replace(/\s+/g, ' ').trim() : '', vis: !!r && r.width > 0 && r.height > 0, cost: TOPS_S3.view().calendar.filter(e => e.id === 'qschool').map(e => e.cost)[0] }; });
  if (!out.copy.has || !out.copy.vis || !/q-?school/i.test(out.copy.txt) || !/tour card/i.test(out.copy.txt) || !out.copy.cost || !out.copy.txt.includes('$' + out.copy.cost.toLocaleString('en-NZ'))) f.push('4 the circuit board shows the Q-School card with its facts (Tour Card, the cost the calendar says) ' + JSON.stringify(out.copy));
  await b.close(); if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: booked Q-School survives a reload at the DPNZ Tour and the Trans-Tasman (card won after it, out keeps the TT); a mid-DPNZ save before the qualifying result goes to the Trans-Tasman after a reload, its final to the Palace; the circuit board draws the Q-School card with its facts');
  console.log(JSON.stringify(out)); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
