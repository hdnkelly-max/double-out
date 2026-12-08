// Reward director step 2 regression (doc 143): with ?rwdir=1 the level card waits for a promotion sheet to close, then 3 s, exactly like v6.25 (flag off).
// Both runs must show the card 2.9 to 4.5 s after the sheet goes, never before. usage: node tests/s4-rwdir-lvup.js [dir]
const { chromium } = require('playwright'); const path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(); const fail = [], out = {};
  for (const [name, qs] of [['off', ''], ['on', '&rwdir=1']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1' + qs, { timeout: 120000 }); await p.waitForFunction(() => window.TOPS_S4LVUP, null, { timeout: 120000 }); await p.waitForTimeout(3000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); document.querySelectorAll('.s3-wel').forEach(e => e.remove());
      const d = document.createElement('div'); d.className = 's5promo'; d.style.cssText = 'position:fixed;left:0;top:0;width:50px;height:50px;z-index:99'; document.body.appendChild(d); window.__t0 = Date.now();
      TOPS_S4LVUP.show({ lv: 1, xp: 0, need: 50 }, { lv: 2, xp: 5, need: 60, unl: [] }); setTimeout(() => { d.remove(); window.__rm = Date.now() - window.__t0; }, 2000);
      const iv = setInterval(() => { if (document.getElementById('s4Lvl')) { window.__card = Date.now() - window.__t0; clearInterval(iv); } }, 50); });
    await p.waitForFunction(() => window.__card, null, { timeout: 20000 }).catch(() => {});
    const r = await p.evaluate(() => ({ rm: window.__rm, card: window.__card })); out[name] = r;
    if (!r.card || !r.rm) fail.push(name + ': no card ' + JSON.stringify(r)); else { const gap = r.card - r.rm; if (gap < 2900 || gap > 4500) fail.push(name + ': card ' + gap + ' ms after the sheet closed'); }
    await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-rwdir-lvup'); process.exit(fail.length ? 1 : 0);
})();
