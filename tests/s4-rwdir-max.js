// Reward director step 3 (doc 143): your 180 and your 100+ checkout still show with the flag off and on, and with it on they take a slot and free it at their real end.
// usage: node tests/s4-rwdir-max.js [dir]
const { chromium } = require('playwright'); const path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(); const fail = [], out = {};
  for (const [name, qs] of [['off', ''], ['on', '&rwdir=1']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1' + qs, { timeout: 120000 }); await p.waitForFunction(() => window.TOPS_S4MAX, null, { timeout: 120000 }); await p.waitForTimeout(3000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); document.querySelectorAll('.s3-wel').forEach(e => e.remove());
      beginMatch({ mode: 'career', tier: 1, p0: 'H', oppName: 'Shazza', oppAvg: 60, legs: 3, start: 501, purse: 0, fee: 0, din: false }); });
    await p.waitForTimeout(9000);
    const seen = async (fn) => { await p.evaluate(fn); await p.waitForTimeout(700); return p.evaluate(() => { const e = document.querySelector('.s4max'); return e ? e.className : null; }); };
    const r = {};
    r.m180 = await seen(() => { S.cur = 0; achVisit(0, { tot: 180, bust: false, labels: ['T20','T20','T20'] }, 0); });
    await p.waitForTimeout(3500); r.gone180 = await p.evaluate(() => !document.querySelector('.s4max'));
    r.co = await seen(() => { S.cur = 0; achVisit(0, { tot: 120, bust: false, won: true, labels: ['T20', 'T20', 'D20'], darts: 3 }, 120); });
    await p.waitForTimeout(3500); r.goneCo = await p.evaluate(() => !document.querySelector('.s4max'));
    r.log = await p.evaluate(() => { try { return (JSON.parse(localStorage.getItem('tops_log') || '[]') || []).length; } catch (e) { return -1; } });
    out[name] = r;
    if (!r.m180) fail.push(name + ': 180 moment never showed'); if (!r.gone180) fail.push(name + ': 180 moment stuck');
    if (!r.co) fail.push(name + ': checkout moment never showed'); if (!r.goneCo) fail.push(name + ': checkout moment stuck');
    await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-rwdir-max'); process.exit(fail.length ? 1 : 0);
})();
