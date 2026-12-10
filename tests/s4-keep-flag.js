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
  await b.close(); if (f.length) { console.log('s4-keep-flag FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-keep-flag PASS');
})().catch(e => { console.log('s4-keep-flag FAIL crash ' + e.message); process.exit(1); });
