// Keep-career card and pill must never stack on a Cards sheet (Quality hold on exp-keep2, same bug family as overlaystack case 12).
// usage: node tests/s4-keep-overlay.js [dir]
const { chromium } = require('playwright'); const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
(async () => {
  const fail = [];
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1'); await p.waitForTimeout(7000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); career().wins = 2; career().losses = 1; persist(); document.querySelectorAll('.s3-wel').forEach(e => e.remove()); showTitle(); });
    await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5000);
    // clear the match-3 card first so the pill (not the card) is what we watch
    await p.evaluate(() => { const k = document.querySelector('#s4Keep .kn'); if (k) k.click(); }); await p.waitForTimeout(1800);
    const on0 = await p.evaluate(() => { const e = document.getElementById('s4KeepPill'); return !!e && e.classList.contains('on'); });
    if (!on0) fail.push(w + ': pill should show on a clear hub');
    // a Cards welcome sheet opens: pill and card must both stand down
    await p.evaluate(() => { const s = document.createElement('div'); s.className = 'tc-sheet tc-welcome'; s.innerHTML = '<div class="tc-sh-in">CARDS ARE HERE</div>'; document.body.appendChild(s); });
    await p.waitForTimeout(1600);
    const r1 = await p.evaluate(() => ({ pill: !!document.getElementById('s4KeepPill') && document.getElementById('s4KeepPill').classList.contains('on'), card: !!document.getElementById('s4Keep'), d: TOPS_KEEP.decide() }));
    if (r1.pill || r1.card) fail.push(w + ': stacked on the Cards sheet ' + JSON.stringify(r1));
    // sheet closes (class out, then removed): pill comes back
    await p.evaluate(() => document.querySelectorAll('.tc-sheet').forEach(e => e.remove())); await p.waitForTimeout(1600);
    const on2 = await p.evaluate(() => { const e = document.getElementById('s4KeepPill'); return !!e && e.classList.contains('on'); });
    if (!on2) fail.push(w + ': pill should return after the sheet closes');
    if (pe.length) fail.push(w + ': page errors ' + pe.join('|'));
    await b.close();
  }
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-keep-overlay'); process.exit(fail.length ? 1 : 0);
})();
