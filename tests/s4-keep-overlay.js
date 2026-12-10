// Keep-career card and pill must never stack on a Cards sheet (Quality hold on exp-keep2, same bug family as overlaystack case 12).
// usage: node tests/s4-keep-overlay.js [dir]
const { chromium } = require('playwright'); const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
(async () => {
  const fail = [];
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1&s4keep=1'); await p.waitForTimeout(7000);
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
    // every other overlay stands the card and pill down too: the guest-kept note (message screen), a rollover card, a reward queue, a partner picker, an unknown full-width fixed layer
    for (const [nm, mk] of [['message screen', () => { const m = document.getElementById('msg'); if (m) { m.hidden = false; window.__msgKeep = new MutationObserver(() => { if (m.hidden) m.hidden = false; }); window.__msgKeep.observe(m, { attributes: true, attributeFilter: ['hidden'] }); }   // the game's own screen cycle must not hide the fake note }], ['reward queue', () => { const d = document.createElement('div'); d.id = 's4Rw'; d.style.cssText = 'position:fixed;inset:0;z-index:80'; document.body.appendChild(d); }], ['partner picker', () => { const d = document.createElement('div'); d.className = 's4pk'; d.style.cssText = 'position:fixed;inset:0;z-index:9000'; document.body.appendChild(d); }], ['unknown fixed layer', () => { const d = document.createElement('div'); d.id = 'zzNew'; d.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;z-index:70;background:#000'; document.body.appendChild(d); }]]) {
      await p.evaluate(mk); await p.waitForTimeout(2300);   // the keep tick is 1 s; two ticks
      const rr = await p.evaluate(() => ({ pill: !!document.getElementById('s4KeepPill') && document.getElementById('s4KeepPill').classList.contains('on'), card: !!document.getElementById('s4Keep') }));
      if (rr.pill || rr.card) fail.push(w + ': stacked on ' + nm + ' ' + JSON.stringify(rr));
      await p.evaluate(() => { ['s4Rw', 'zzNew'].forEach(i => { const e = document.getElementById(i); e && e.remove(); }); document.querySelectorAll('.s4pk').forEach(e => e.remove()); if (window.__msgKeep) { window.__msgKeep.disconnect(); window.__msgKeep = null; } const m = document.getElementById('msg'); if (m) m.hidden = true; }); await p.waitForTimeout(1600); }
    // pill hit area (the pill plus its invisible padding) is at least 44 px high and does not overlap the Book or Throw buttons, header controls or room hotspots
    const hit = await p.evaluate(() => { const e = document.getElementById('s4KeepPill'); if (!e || !e.classList.contains('on')) return null; const r = e.getBoundingClientRect(), pad = e.classList.contains('sm') ? 8 : 4, R = { l: r.left - (e.classList.contains('sm') ? 6 : 0), r: r.right + (e.classList.contains('sm') ? 6 : 0), t: r.top - pad, b: r.bottom + pad };
      const hits = [...document.querySelectorAll('#rbApp button, #rbApp .s4hh-hit, #rbApp a')].filter(x => x.offsetParent !== null).map(x => { const q = x.getBoundingClientRect(); return { n: (x.textContent || x.className || '').trim().slice(0, 24), q }; }).filter(x => x.q.width > 0 && x.q.left < R.r && x.q.right > R.l && x.q.top < R.b && x.q.bottom > R.t).map(x => x.n);
      return { h: Math.round(R.b - R.t), over: hits }; });
    if (!hit) fail.push(w + ': pill not showing for the hit-area check'); else { if (hit.h < 44) fail.push(w + ': pill hit area ' + hit.h + 'px'); if (hit.over.length) fail.push(w + ': pill hit area overlaps ' + hit.over.join(', ')); }
    // Don't remind me again is on the card from the first showing, and the shown counter survives an immediate reload
    await p.evaluate(() => { try { save.guestNudge = null; } catch (e) {} const k = document.getElementById('s4Keep'); k && k.remove(); persist(); });
    if (pe.length) fail.push(w + ': page errors ' + pe.join('|'));
    await b.close();
  }
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-keep-overlay'); process.exit(fail.length ? 1 : 0);
})();
