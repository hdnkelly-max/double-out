// Between-match loop fix (audit-loop backlog 8 and 47): tc/s4loopfix.js, flag ?loop=1. usage: node tests/s4-loopfix.js [dir]
//  A flag off (390x844 and 360x640): no loop-fix element, class or css hook; stat table visible; the objective sheet still shows first
//  B flag on: result collapses the stat table behind one button (opens and closes), pub line is one line under the score, text 12px or more, tap targets 44px or more, no sideways scroll
//  C flag on: Continue goes to the hub with no message and no forced stat pick; one "stat points to spend" row on Home opens the pick; the points are still banked
//  D LOOP_DEFAULT_ON is false in the file (the release switch)
// Never contacts supabase.co (blocked in the page).
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const f = [];
if (!/const LOOP_DEFAULT_ON = false;/.test(fs.readFileSync(path.join(dir, 'tc/s4loopfix.js'), 'utf8'))) f.push('D LOOP_DEFAULT_ON is not false');
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { f.push('playwright missing'); return done(); }
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const mk = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await c.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message)); await c.route(/jsdelivr|googleapis|gstatic|cloudflare|supabase\.co/, r => r.abort()); p.setDefaultTimeout(120000); return p; };
  const open = async (p, on) => {
    await p.goto('file://' + dir + '/index.html?s3=1&s4=1' + (on ? '&loop=1' : '&loop=0'), { waitUntil: 'commit', timeout: 120000 });
    await p.waitForFunction(() => typeof save !== 'undefined' && typeof newCareer === 'function' && document.getElementById('btnContinue') && window.TOPS_LOOPFIX);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'H'; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; try { $('login').hidden = true; } catch (e) {} newCareer(); persist(); });
    await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById('btnContinue').click()); await p.waitForTimeout(5500);
  };
  // a finished career match, through the game's own endMatch, with an objective sheet, a pub line and unspent stat points waiting
  const finish = p => p.evaluate(async () => {
    document.querySelectorAll('.s3-wel').forEach(e => e.remove()); const c = career(); c.stage = 'pub';   /* past the first-night intro chain */
    beginMatch({ mode: 'career', tier: c.tier, p0: 'H', oppName: 'Dave', oppAvg: 50, legs: 3, purse: 30 }); await new Promise(z => setTimeout(z, 1500));
    S.p[0].legs = 2; S.p[1].legs = 0; S.p[0].darts = 30; S.p[0].throws = 30; S.p[0].perfects = 10; S.p[0].coAtt = 4; S.p[0].coHit = 2; S.p[1].darts = 30; S.p[0].pts = 501; S.p[1].pts = 300;
    S.objMsg = { from: 'Jonno', lines: ['Objective done: Win a leg. $5 in the bank.'], replies: [['Nice', 'ok']] };
    S.flavour = { from: 'Jonno', lines: ['Beers Thursday. You are buying, big shot.'], replies: [['Cheers', 'ok']] };
    TOPS_st().bank = 2; persist();
    endMatch(); S.after = 'money'; await new Promise(z => setTimeout(z, 1500));   /* 'money' = straight to the hub, so only this feature decides what sits in between */
    ['s4Intro', 'c3rw', 'cardFog'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; });   /* the first-night intro and the reward card are other layers */
    return true; });
  const rect = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { w: r.width, h: r.height, vis: cs.display !== 'none' && cs.visibility !== 'hidden' && !e.hidden && r.height > 0, fs: parseFloat(cs.fontSize), txt: e.textContent.trim() }; }, sel);
  const screens = p => p.evaluate(() => [...document.querySelectorAll('.screen')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none').map(e => e.id));
  for (const [w, h] of [[390, 844], [360, 640]]) for (const on of [false, true]) {
    const tag = w + 'x' + h + (on ? ' on ' : ' off '); const p = await mk(w, h);
    await open(p, on); await finish(p);
    const st = await p.evaluate(() => ({ cls: document.getElementById('result').className, more: !!document.getElementById('lfMore'), quip: !!document.getElementById('lfQuip'), rootCls: document.documentElement.classList.contains('lf-on'), hid: document.getElementById('result').hidden }));
    const stats = await rect(p, '#result .rx-right');
    if (st.hid) f.push(tag + 'result did not open (test setup)');
    if (!on) {
      if (st.more || st.quip || st.rootCls || /lf-/.test(st.cls)) f.push(tag + 'A flag off: loop-fix element or class present ' + JSON.stringify(st));
      if (!stats || !stats.vis) f.push(tag + 'A flag off: stat table should be visible');
      await p.evaluate(() => document.getElementById('btnResultNext').click()); await p.waitForTimeout(900);
      const sc = await screens(p); if (!sc.includes('msg')) f.push(tag + 'A flag off: the objective message should show first, got ' + sc.join(','));
    } else {
      if (!st.more || !st.quip || !/lf-sum/.test(st.cls)) f.push(tag + 'B flag on: collapse button, pub line or class missing ' + JSON.stringify(st));
      if (stats && stats.vis) f.push(tag + 'B flag on: stat table should start collapsed');
      const q = await rect(p, '#lfQuip'); if (!q || q.fs < 12) f.push(tag + 'B pub line text under 12px ' + JSON.stringify(q)); if (q && !/Jonno/.test(q.txt)) f.push(tag + 'B pub line text missing');
      const m = await rect(p, '#lfMore'); if (!m || m.h < 44 || m.fs < 12) f.push(tag + 'B more button too small ' + JSON.stringify(m));
      await p.evaluate(() => document.getElementById('lfMore').click()); await p.waitForTimeout(500);
      const open1 = await rect(p, '#result .rx-right'), rows = await p.evaluate(() => document.querySelectorAll('#resStats .st').length);
      if (!open1 || !open1.vis || rows < 5) f.push(tag + 'B tap did not open the stat table (rows ' + rows + ')');
      if (await p.evaluate(() => document.getElementById('lfMore').getAttribute('aria-expanded')) !== 'true') f.push(tag + 'B aria-expanded not true when open');
      await p.evaluate(() => document.getElementById('lfMore').click()); await p.waitForTimeout(300);
      const shut = await rect(p, '#result .rx-right'); if (shut && shut.vis) f.push(tag + 'B second tap did not collapse');
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) f.push(tag + 'B sideways scroll');
      // C
      await p.evaluate(() => document.getElementById('btnResultNext').click()); await p.waitForTimeout(1200);
      const sc = await screens(p); if (sc.includes('msg') || sc.includes('perk')) f.push(tag + 'C message or forced stat pick still showed: ' + sc.join(','));
      const chip = await rect(p, '#lfPts');
      if (!chip || !chip.vis) f.push(tag + 'C no stat-points row on Home (screens ' + sc.join(',') + ')');
      else {
        if (chip.h < 44) f.push(tag + 'C row under 44px ' + chip.h); if (!/^\d+\s*stat points? to spend/i.test(chip.txt)) f.push(tag + 'C row text ' + chip.txt);
        const kids = await p.evaluate(() => [...document.querySelectorAll('#lfPts > *')].map(e => parseFloat(getComputedStyle(e).fontSize))); if (kids.some(x => x < 12)) f.push(tag + 'C row text under 12px ' + kids);
        const bank = await p.evaluate(() => TOPS_st().bank); if (bank < 2) f.push(tag + 'C points not banked: ' + bank);
        await p.evaluate(() => document.getElementById('lfPts').click()); await p.waitForTimeout(800);
        const sc2 = await screens(p); if (!sc2.includes('perk')) f.push(tag + 'C row did not open the stat pick: ' + sc2.join(','));
      }
    }
    const pe = p._pe.filter(m => !/reading 'press'/.test(m)); if (pe.length) f.push(tag + 'page errors: ' + pe.slice(0, 3).join(' / '));
    await p.context().close();
  }
  await b.close(); done();
})().catch(e => { f.push('crash ' + (e && e.stack || e)); done(); });
function done() { if (f.length) { console.log('FAIL\n' + f.join('\n')); process.exit(1); } console.log('PASS s4-loopfix'); process.exit(0); }
