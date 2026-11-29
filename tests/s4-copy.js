// Q&D pre-check of 968cecd (Producer 29 Nov 16:30): the words match the rules.
//   1 ?s4=1: Q-School says the last 16 win a Tour Card (level-card line, poster); ?s4=0 says a semi-final (Season 3)
//   2 the live Q-School card: 'for the last 16' before it, 'already yours' from the last 16 on (S4)
//   3 no "OOM / prize money counts" where there's no Order of Merit: Palace season events 'Season · prize money only', the Worlds
//     'Title · World Champion', the Trans-Tasman 'Semis · go to the Palace'; the Tour Card level keeps 'OOM · prize money counts'
// usage: node tests/s4-copy.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const go = async q => { await p.goto('file://' + path.join(dir, 'index.html') + q); await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TOPS_CIRCUIT, null, { timeout: 120000 }); await p.waitForTimeout(1000); };
  const at = (k, live) => p.evaluate(async ({ k, live }) => { const t = el => el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
    save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; $('login').hidden = true; V.walkOn = () => {};
    newCareer(); const c = career(), cc = c.circuit; c.bank = 1e6; Object.assign(cc, k); c.tier = cc.level; persist();
    if (live) { TOPS_S3.book(live.id); for (let i = 0; i < live.wins; i++) { cc.bank = c.bank; TOPS_CIRCUIT.result(cc, true); c.bank = cc.bank; } persist(); }
    localStorage.setItem('tops_s3_seen', JSON.stringify({ h: cc.history.length, lv: cc.level, r: cc.live ? cc.live.round : -1, id: cc.live ? cc.live.id : '', g: 0 }));
    try { showHub('play'); } catch (e) {} await new Promise(r => setTimeout(r, 1500));
    const post = id => { const b = document.querySelector('[data-s3book="' + id + '"]'); return t(b && b.closest('.s3-post')); };
    return { line: t(document.querySelector('.s3-qsl')), qs: post('qschool'), live: t(document.querySelector('.s3-live')), floor: post('pt_floor'), worlds: post('worlds'), tt: post('tt_bne'), pc: post('pc_wigan') }; }, { k, live });
  const DP = { level: 3, week: 26, pts: { dpnz: 100 }, grants: { 1: 1, 2: 1, 3: 1 } };
  await go('?s3=1&s4=1');
  out.s4dp = await at(DP); out.s4l0 = await at(DP, { id: 'qschool', wins: 2 }); out.s4l1 = await at(DP, { id: 'qschool', wins: 3 });
  out.pal = await at({ level: 6, week: 52 + 18, grants: { 6: 1 } }); out.worlds = await at({ level: 6, week: 104, grants: { 6: 1 } });
  out.tt = await at({ level: 4, week: 30, grants: { 4: 1 } }); out.card = await at({ level: 5, week: 30, card: true, grants: { 5: 1 } });
  await go('?s3=1&s4=0'); out.s3dp = await at(Object.assign({}, DP, { week: 52 }));
  await b.close();
  if (!/a last-16 finish wins a Tour Card/.test(out.s4dp.line) || !/last 16 or better/.test(out.s4dp.qs) || /semi-final/.test(out.s4dp.line + out.s4dp.qs)) f.push('1 S4 Q-School copy ' + JSON.stringify([out.s4dp.line, out.s4dp.qs]));
  if (!/a semi-final wins a Tour Card/.test(out.s3dp.line) || !/semi-final or better/.test(out.s3dp.qs)) f.push('1 S3 Q-School copy ' + JSON.stringify([out.s3dp.line, out.s3dp.qs]));
  if (!/Tour Card for a last-16 finish/.test(out.s4l0.live) || !/Tour Card already yours/.test(out.s4l1.live)) f.push('2 live card ' + JSON.stringify([out.s4l0.live, out.s4l1.live]));
  if (!/Season prize money only/.test(out.pal.floor) || /OOM/.test(out.pal.floor)) f.push('3 Palace season poster ' + out.pal.floor);
  if (!/Title World Champion/.test(out.worlds.worlds) || /OOM/.test(out.worlds.worlds)) f.push('3 Worlds poster ' + out.worlds.worlds);
  if (!/Semis go to the Palace/.test(out.tt.tt) || /OOM/.test(out.tt.tt)) f.push('3 TT poster ' + out.tt.tt);
  if (!/OOM prize money counts/.test(out.card.pc)) f.push('3 Tour Card keeps its OOM ' + out.card.pc);
  if (errs.length) f.push('page errors ' + errs.slice(0, 3).join(' | '));
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: Q-School copy follows the card rule (S4 last 16, S3 semi-final) on the line, poster and live card; no OOM copy at the Palace or the Trans-Tasman');
  console.log(JSON.stringify(out)); process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
