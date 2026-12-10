// Keep-career card (tc/s4keep.js) behind ?s4keep=1, OFF by default. Plain page: nothing of it exists. Flagged: Don't remind me again from the first showing,
// the shown counter survives an immediate reload, and Don't remind mutes for good. usage: node tests/s4-keep-flag.js [dir]
const { chromium } = require('playwright'); const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const BASE = 'file://' + dir + '/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1';
const seed = async p => { await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); career().wins = 2; career().losses = 1; persist(); }); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5000); };
(async () => {
  const f = []; const b = await chromium.launch();
  const mk = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await c.newPage(); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); return p; };
  { // 1 off by default: a guest at the card's trigger sees nothing, and nothing is created
    const p = await mk(); await p.goto(BASE); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(6000);
    const r = await p.evaluate(() => ({ card: !!document.getElementById('s4Keep'), pill: !!document.getElementById('s4KeepPill'), api: !!window.TOPS_KEEP, n: save.guestNudge ? save.guestNudge.n : 0 }));
    if (r.card || r.pill || r.api) f.push('flag off: nothing may be drawn or defined ' + JSON.stringify(r)); await p.context().close(); }
  { // 2 on: card at match 3 with Don't remind me again on the FIRST showing; counter survives a reload; no early repeat
    const p = await mk(); await p.goto(BASE + '&s4keep=1'); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(4000);
    const on = await p.evaluate(() => ({ card: !!document.getElementById('s4Keep'), kd: !!document.querySelector('#s4Keep .kd'), n: save.guestNudge && save.guestNudge.n }));
    if (!on.card || !on.kd || on.n !== 1) f.push('flag on: card with Dont remind on the first showing ' + JSON.stringify(on));
    await p.reload(); await p.waitForTimeout(7000); await p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} }); try { await p.evaluate(() => document.getElementById('btnContinue').click()); } catch (e) {} await p.waitForTimeout(6000);
    const re = await p.evaluate(() => ({ card: !!document.getElementById('s4Keep'), n: save.guestNudge && save.guestNudge.n }));
    if (re.n !== 1 || re.card) f.push('the shown counter did not survive an immediate reload, or the card came back at once ' + JSON.stringify(re)); await p.context().close(); }
  { // 3 Dont remind me again from the first showing mutes for good, across a reload
    const p = await mk(); await p.goto(BASE + '&s4keep=1'); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(4000);
    await p.evaluate(() => { const k = document.querySelector('#s4Keep .kd'); k && k.click(); }); await p.waitForTimeout(800);
    const m = await p.evaluate(() => ({ mute: save.guestNudge && save.guestNudge.mute, card: !!document.getElementById('s4Keep'), d: window.TOPS_KEEP && TOPS_KEEP.decide() }));
    if (!m.mute || m.card || (m.d && m.d.card)) f.push('Dont remind me again mutes ' + JSON.stringify(m)); await p.context().close(); }
  { // 4 (ChatGPT P2) a dead layer never suppresses the nudge: hidden, transparent, pointer-events none or removed layers do not block; a live one does
    const p = await mk(); await p.goto(BASE + '&s4keep=1'); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(3500);
    await p.evaluate(() => { const k = document.querySelector('#s4Keep .kn'); k && k.click(); }); await p.waitForTimeout(1200);
    const st = await p.evaluate(() => { const out = {}; const mk = (id, css) => { const d = document.createElement('div'); d.id = id; d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:80;' + css; document.body.appendChild(d); return d; };
      for (const [k, css] of [['display none', 'display:none'], ['visibility hidden', 'visibility:hidden'], ['transparent', 'opacity:0'], ['pointer-events none', 'pointer-events:none']]) { const d = mk('zzDead', css); out[k] = TOPS_KEEP.ctx().overlay; d.remove(); }
      const d = mk('zzLive', 'background:#000'); out.live = TOPS_KEEP.ctx().overlay; d.remove(); out.removed = TOPS_KEEP.ctx().overlay; return out; });
    ['display none', 'visibility hidden', 'transparent', 'pointer-events none', 'removed'].forEach(k => { if (st[k]) f.push('a ' + k + ' layer suppresses the nudge ' + JSON.stringify(st)); }); if (!st.live) f.push('a live full-width layer must block ' + JSON.stringify(st)); await p.context().close(); }
  { // 5 (ChatGPT P2) the card cannot show after the player signs in, even if the 2 s wait was already running
    const p = await mk(); await p.goto(BASE + '&s4keep=1'); await p.waitForTimeout(7000); await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); career().wins = 2; career().losses = 1; persist(); });
    await p.evaluate(() => { window.__s4sign = setInterval(() => { if (document.getElementById('s4Keep')) return; }, 50); }); await p.evaluate(() => document.getElementById('btnContinue').click());
    await p.evaluate(() => { save.uid = 'user-1'; persist(); }); await p.waitForTimeout(5000);
    const r = await p.evaluate(() => { TOPS_KEEP.card(); return { card: !!document.getElementById('s4Keep'), pill: !!(document.getElementById('s4KeepPill') && document.getElementById('s4KeepPill').classList.contains('on')), n: save.guestNudge && save.guestNudge.n }; });
    if (r.card || r.pill || r.n) f.push('signed in: the card or pill showed, or the shown counter moved ' + JSON.stringify(r)); await p.context().close(); }
  { // 6 (ChatGPT P2) the pill is placed again after a resize: no overlap with a control at either size, and it is not left floating
    const p = await mk(); await p.goto(BASE + '&s4keep=1'); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(3500);
    await p.evaluate(() => { const k = document.querySelector('#s4Keep .kn'); k && k.click(); }); await p.waitForTimeout(1500);
    for (const [w, h] of [[360, 640], [390, 844], [360, 640]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1800);
      const r = await p.evaluate(() => { const e = document.getElementById('s4KeepPill'); if (!e || !e.classList.contains('on')) return { on: false }; const q = e.getBoundingClientRect(), pad = e.classList.contains('sm') ? 8 : 4; const clash = [...document.querySelectorAll('#rbApp button, #rbApp .s4hh-hit, #rbApp a')].filter(x => x.offsetParent !== null && x.id !== 's4KeepPill').filter(x => { const z = x.getBoundingClientRect(); return z.width > 0 && z.left < q.right && z.right > q.left && z.top < q.bottom + pad && z.bottom > q.top - pad; }).map(x => (x.textContent || x.className).trim().slice(0, 20)); return { on: true, inView: q.bottom <= innerHeight && q.top >= 0, clash }; });
      if (r.on && (!r.inView || r.clash.length)) f.push('after resize to ' + w + 'x' + h + ' the pill is off screen or overlaps ' + JSON.stringify(r)); }
    await p.context().close(); }
  { // 7 (ChatGPT P2) Dont remind me again survives a season reset (a new career): still no card at the next due match, and the mute is kept in the save
    const p = await mk(); await p.goto(BASE + '&s4keep=1'); await p.waitForTimeout(7000); await seed(p); await p.waitForTimeout(3500);
    await p.evaluate(() => { const k = document.querySelector('#s4Keep .kd'); k && k.click(); }); await p.waitForTimeout(600);
    await p.evaluate(() => { newCareer(); career().wins = 6; career().losses = 0; persist(); }); await p.waitForTimeout(4500);
    const r = await p.evaluate(() => ({ card: !!document.getElementById('s4Keep'), mute: save.guestNudge && save.guestNudge.mute, d: TOPS_KEEP.decide() }));
    if (r.card || !r.mute || r.d.card) f.push('mute did not survive a season reset ' + JSON.stringify(r)); await p.context().close(); }
  await b.close(); if (f.length) { console.log('s4-keep-flag FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-keep-flag PASS');
})().catch(e => { console.log('s4-keep-flag FAIL crash ' + e.message); process.exit(1); });
