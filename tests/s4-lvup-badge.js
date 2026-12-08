// Level-up tiles: the CLAIMED badge never covers a tile's label, name or reason line (Level 4 Flights / Ivory tile at 390x600, 360x640, 390x844).
// usage: node tests/s4-lvup-badge.js [dir]
const { chromium } = require('playwright'); const path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(); const fail = [];
  for (const [W, H] of [[390, 600], [360, 640], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1', { timeout: 120000 }); await p.waitForFunction(() => window.TOPS_S4LVUP && window.TOPS_LVREW, null, { timeout: 120000 }); await p.waitForTimeout(3000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); document.querySelectorAll('.s3-wel').forEach(e => e.remove());
      TOPS_LVREW.extras = () => [{ k: 'flight', n: 'Ivory', lv: 4, why: 'Your home needs no quick repairs.' }]; TOPS_S4LVUP.show({ lv: 3, xp: 0, need: 50 }, { lv: 4, xp: 5, need: 60, unl: [] }); });
    await p.waitForSelector('#s4Lvl .lv-tile', { timeout: 20000 }); await p.waitForTimeout(4500);
    await p.evaluate(() => document.querySelectorAll('#s4Lvl .lv-tile').forEach(t => t.click())); await p.waitForTimeout(1500);
    const bad = await p.evaluate(() => [...document.querySelectorAll('#s4Lvl .lv-tile')].flatMap(t => { const o = t.querySelector('.lv-ok').getBoundingClientRect(); return [...t.querySelectorAll('.lv-tx > *')].filter(e => { const r = e.getBoundingClientRect(); return !(o.right < r.left || o.left > r.right || o.bottom < r.top || o.top > r.bottom); }).map(e => t.dataset.k + ':' + e.textContent.slice(0, 20)); }));
    if (bad.length) fail.push(W + 'x' + H + ' badge covers ' + bad.join(', '));
    await ctx.close(); }
  await b.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-lvup-badge'); process.exit(fail.length ? 1 : 0);
})();
