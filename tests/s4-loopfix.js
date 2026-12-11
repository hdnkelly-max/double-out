// Between-match loop fix (audit-loop backlog 8 and 47): tc/s4loopfix.js, DEFAULT ON, kill switch ?loop=0. usage: node tests/s4-loopfix.js [dir]
// The chain after Continue is driven through the game's own afterResult (the screen in front of it, the rb result, is not part of this feature).
//  A flag off (390x844 and 360x640): no loop-fix element or class; objective sheet, then the pub-line sheet, then the forced stat pick (src behaviour)
//  B flag on: the objective sheet still shows, the pub-line sheet and the forced stat pick are gone, Continue lands on the hub
//  C flag on: Home has one "stat points to spend" row (44px or more, text 12px or more, inside the screen, no sideways scroll); it opens the pick; the points are still banked
//  D LOOP_DEFAULT_ON is true in the file (the release switch; ?loop=0 is the kill switch)
// OBJ_STILLS=dir writes one still of the hub row per size. Never contacts supabase.co (blocked in the page).
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const f = [];
if (!/const LOOP_DEFAULT_ON = true;/.test(fs.readFileSync(path.join(dir, 'tc/s4loopfix.js'), 'utf8'))) f.push('D LOOP_DEFAULT_ON is not true');
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { f.push('playwright missing'); return done(); }
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await c.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message)); await c.route(/jsdelivr|googleapis|gstatic|cloudflare|supabase\.co/, r => r.abort()); p.setDefaultTimeout(120000); return p; };
  const open = async (p, on) => {
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1' + (on ? '' : '&loop=0'), { waitUntil: 'commit', timeout: 120000 });
    await p.waitForFunction(() => typeof save !== 'undefined' && typeof newCareer === 'function' && document.getElementById('btnContinue') && window.TOPS_LOOPFIX);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); });
    await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5500);
    await p.evaluate(() => { document.querySelectorAll('.s3-wel').forEach(e => e.remove()); career().stage = 'pub'; });
  };
  const rect = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, vis: cs.display !== 'none' && cs.visibility !== 'hidden' && !e.hidden && r.height > 0, fs: parseFloat(cs.fontSize), txt: e.textContent.trim() }; }, sel);
  const screens = p => p.evaluate(() => [...document.querySelectorAll('.screen')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none').map(e => e.id));
  const thread = p => p.evaluate(() => (document.getElementById('msgThread') || {}).textContent || '');
  const waitScreen = async (p, id) => { try { await p.waitForFunction(id => { const e = document.getElementById(id); return e && !e.hidden && getComputedStyle(e).display !== 'none'; }, id, { timeout: 15000 }); } catch (e) {} };
  const reply = async p => { await p.waitForSelector('#msgReplies button', { timeout: 20000 }); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('#msgReplies button').click()); await p.waitForTimeout(1000); };
  for (const [w, h] of [[390, 844], [360, 640]]) for (const on of [false, true]) {
    const tag = w + 'x' + h + (on ? ' on ' : ' off '); const p = await mk(w, h);
    await open(p, on);
    // two unspent stat points, an objective sheet and a pub-line sheet, handed to the game's own post-match chain
    await p.evaluate(() => { TOPS_st().bank = 2; persist(); afterResult({ won: true, after: 'money',
      objMsg: { from: 'Jonno', lines: ['Objective done: Win a leg.'], replies: [['Nice', 'ok']] },
      flavour: { from: 'Shazza', lines: ['Beers Thursday. You are buying, big shot.'], replies: [['Cheers', 'ok']] } }); });
    try { await p.waitForFunction(() => /Objective done/.test((document.getElementById('msgThread') || {}).textContent || ''), null, { timeout: 20000 }); } catch (e) { f.push(tag + 'objective sheet did not show first: ' + (await thread(p)).slice(0, 80)); }
    await reply(p);
    if (on) await waitScreen(p, 'hub');
    let sc = await screens(p);
    if (!on) {
      try { await p.waitForFunction(() => /Beers Thursday/.test((document.getElementById('msgThread') || {}).textContent || ''), null, { timeout: 20000 }); } catch (e) {} const t2 = await thread(p);
      if (!sc.includes('msg') || !/Beers Thursday/.test(t2)) f.push(tag + 'A flag off: the pub-line sheet should follow, got ' + sc.join(',') + ' ' + t2.slice(0, 60));
      await reply(p); await waitScreen(p, 'perk'); sc = await screens(p);
      if (!sc.includes('perk')) f.push(tag + 'A flag off: the forced stat pick should follow, got ' + sc.join(','));
      const st = await p.evaluate(() => ({ cls: document.documentElement.classList.contains('lf-on'), el: !!document.getElementById('lfPts') })); if (st.cls || st.el) f.push(tag + 'A flag off: loop-fix class or element present');
    } else {
      if (sc.includes('msg') || sc.includes('perk')) f.push(tag + 'B flag on: a pub-line sheet or the stat pick still showed: ' + sc.join(','));
      if (!sc.includes('hub')) f.push(tag + 'B flag on: Continue did not land on the hub: ' + sc.join(','));
      const chip = await rect(p, '#lfPts');
      if (!chip || !chip.vis) f.push(tag + 'C no stat-points row on Home (screens ' + sc.join(',') + ')');
      else {
        if (chip.h < 44) f.push(tag + 'C row under 44px: ' + chip.h); if (chip.x < 0 || chip.r > w + 1) f.push(tag + 'C row outside the screen');
        if (!/^\d+\s*stat points? to spend/i.test(chip.txt)) f.push(tag + 'C row text: ' + chip.txt);
        const kids = await p.evaluate(() => [...document.querySelectorAll('#lfPts, #lfPts > *')].map(e => parseFloat(getComputedStyle(e).fontSize))); if (kids.some(x => x < 12)) f.push(tag + 'C row text under 12px: ' + kids);
        if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) f.push(tag + 'C sideways scroll');
        const gap = await p.evaluate(() => { const c = document.getElementById('lfPts'), n = c.nextElementSibling; return n ? n.getBoundingClientRect().top - c.getBoundingClientRect().bottom : 0; }); if (gap < -1) f.push(tag + 'C row overlaps the content below it by ' + (-gap) + 'px');
        const bank = await p.evaluate(() => TOPS_st().bank); if (bank < 2) f.push(tag + 'C points not banked: ' + bank);
        if (process.env.OBJ_STILLS) { fs.mkdirSync(process.env.OBJ_STILLS, { recursive: true }); await p.screenshot({ path: path.join(process.env.OBJ_STILLS, 'loop-hub-' + w + 'x' + h + '.png') }); }
        await p.evaluate(() => document.getElementById('lfPts').click()); await waitScreen(p, 'perk');
        const sc2 = await screens(p); if (!sc2.includes('perk')) f.push(tag + 'C row did not open the stat pick: ' + sc2.join(','));
        // E spend both points: the row goes away
        for (let i = 0; i < 2; i++) { await p.evaluate(() => { const e = document.querySelector('#perkCards .fm-tap'); if (e) e.click(); }); await p.waitForTimeout(600); }   /* the Form pick: tap a stat to add a point */
        for (let i = 0; i < 3 && !(await screens(p)).includes('hub'); i++) { await p.evaluate(() => document.getElementById('btnPerkLater').click()); await p.waitForTimeout(900); }
        await waitScreen(p, 'hub'); await p.waitForTimeout(500);
        if (await p.evaluate(() => !!document.getElementById('lfPts'))) f.push(tag + 'E row still shown after spending every point: ' + JSON.stringify(await p.evaluate(() => ({ s: TOPS_st(), row: document.getElementById('lfPts').textContent, lv: (() => { try { return C3.V3().lv; } catch (e) { return -1; } })() }))));
        // F every stat at the chapter cap: points cannot be spent, so no row
        await p.evaluate(() => { const s = TOPS_st(); Object.keys(s.v).forEach(k => { s.v[k] = 40; }); s.bank = 2; persist(); career().tier = 0; showHub(); }); await p.waitForTimeout(1200);
        if (await p.evaluate(() => !!document.getElementById('lfPts'))) f.push(tag + 'F row shown with every stat at the chapter cap');
        // F2 tier 6 and up: cap 82 in season 1, 85 from season 2 (v09's capNow); the row follows it
        const capCase = async (tier, seasonN, val, want, why) => {
          await p.evaluate(([tier, seasonN, val]) => { const s = TOPS_st(); Object.keys(s.v).forEach(k => { s.v[k] = val; }); s.bank = 2; const c = career(); c.tier = tier; c.seasonN = seasonN; persist(); showHub(); }, [tier, seasonN, val]); await p.waitForTimeout(1200);
          const has = await p.evaluate(() => !!document.getElementById('lfPts')); if (has !== want) f.push(tag + 'F2 ' + why + ': row ' + (has ? 'shown' : 'hidden') + ', want ' + (want ? 'shown' : 'hidden')); };
        await capCase(6, 1, 82, false, 'tier 6 season 1, every stat at 82');
        await capCase(6, 1, 81, true, 'tier 6 season 1, stats at 81');
        await capCase(6, 2, 82, true, 'tier 6 season 2, stats at 82 (cap 85)');
        await capCase(6, 2, 85, false, 'tier 6 season 2, stats at 85');
        await p.evaluate(() => { const c = career(); c.tier = 0; c.seasonN = 1; });
        // F3 a lit flame with unspent points still shows the pick
        await p.evaluate(() => { const s = TOPS_st(); Object.keys(s.v).forEach(k => { s.v[k] = 20; }); s.bank = 2; persist(); afterResult({ won: true, after: 'money', formLit: [{ id: 'sc', up: true, why: 'test' }] }); });
        await waitScreen(p, 'perk'); if (!(await screens(p)).includes('perk')) f.push(tag + 'F3 lit flame with unspent points: the pick did not show');
        // G a lit form flame keeps its notice (the pick screen) even with no points to spend
        await p.evaluate(() => { const s = TOPS_st(); Object.keys(s.v).forEach(k => { s.v[k] = 20; }); s.bank = 0; persist(); afterResult({ won: true, after: 'money', formLit: [{ id: 'sc', up: true, why: 'test' }] }); });
        await waitScreen(p, 'perk'); if (!(await screens(p)).includes('perk')) f.push(tag + 'G form-lit notice was suppressed');
        // H reload before spending: the points are still banked and the row comes back
        await p.evaluate(() => { const s = TOPS_st(); s.bank = 2; persist(); });
        await p.waitForTimeout(1500); await p.reload({ waitUntil: 'commit' });
        await p.waitForFunction(() => typeof save !== 'undefined' && document.getElementById('btnContinue') && window.TOPS_LOOPFIX);
        await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5500);
        if (!(await rect(p, '#lfPts'))) f.push(tag + 'H row missing after a reload with unspent points');
      }
    }
    const pe = p._pe.filter(m => !/reading 'press'/.test(m)); if (pe.length) f.push(tag + 'page errors: ' + pe.slice(0, 3).join(' / '));
    await p.context().close();
  }
  await b.close(); done();
})().catch(e => { f.push('crash ' + (e && e.stack || e)); done(); });
function done() { if (f.length) { console.log('FAIL\n' + f.join('\n')); process.exit(1); } console.log('PASS s4-loopfix'); process.exit(0); }
