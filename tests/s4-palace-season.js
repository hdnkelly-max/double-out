// The Palace season screen (Experience wip/s4/palace-season; Career, rb/s4palace.js) on the Circuit tab, ?s4=1. usage: node tests/s4-palace-season.js [dir]
//  Palace week 9 with this year's real results: title + week 9/52; season so far from c.history (titles, money won, best finish); the year strip
//  (PL bar, World Cup / Grand Slam / Worlds pins, You at week 9); the hero is this week's big night with the real Book button (data-s3book),
//  and booking it books it; other events this week keep their own Book buttons; highlights and the Worlds countdown from Career's calendar.
//  Week 1 (only tour events on): the skip sits on the hero (Engine's data-s4skip). Peek: tapping the Grand Slam shows it (no Book button,
//  a Skip to Grand Slam), Back to now restores the wired hero and booking still works. Results tab, a live event, broke, a lower level and
//  ?s4=0 are left as they were. No page errors, no horizontal scroll at 390 and 360.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async qs => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_CIRCUIT, null, { timeout: 240000 }); await p.waitForTimeout(1200); return { ctx, p }; };
  const at = async (p, week, bank, level) => { await p.evaluate(([week, bank, level]) => { document.querySelectorAll('.s4h-skc,.s4h-sktoast').forEach(e => e.remove()); save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.tier = level; const k = c.circuit; k.level = level; k.week = week; k.grants = { [level]: 1 }; k.card = level >= 5; k.bank = bank; c.bank = bank; persist(); $('login').hidden = true; showHub('play'); }, [week, bank, level]);
    await p.waitForTimeout(1500); await p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('circuit'); }); await p.waitForTimeout(900); };
  const btn = p => p.evaluate(() => { const s = document.querySelector('#rbMain .s4h-skip'); if (!s) return null; return { id: s.dataset.s4skip || null, off: s.disabled, t: s.textContent.replace(/\s+/g, ' ').trim(), inRec: !!s.closest('.s4h-post.rec') || !document.querySelector('.s4h-post.rec') }; });
  const shot = async (p, n) => { if (!process.env.SHOT_DIR) return; const v = p.viewportSize(); await p.setViewportSize({ width: v.width, height: 2700 }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(process.env.SHOT_DIR, n) }); await p.setViewportSize(v); await p.waitForTimeout(1200); };
  const look = p => p.evaluate(() => { const s = document.querySelector('#rbMain .s4p'); const q = x => s && s.querySelector(x); const tx = e => e ? e.innerText.replace(/\s+/g, ' ').trim() : null;
    return { on: !!s, title: tx(document.querySelector('#rbMain .s4p-ttl')), car: !!document.querySelector('#rbMain .s4h-car'), sofar: tx(q('.s4p-sofar')), pins: s ? [...s.querySelectorAll('.s4p-year [data-s4pw]')].map(b => b.dataset.s4pw) : [],
      hero: tx(q('[data-s4phero] .nm')), chip: tx(q('[data-s4phero] .ch')), book: s ? [...s.querySelectorAll('[data-s4phero] [data-s3book]')].map(b => b.dataset.s3book) : [], also: s ? [...s.querySelectorAll('.s4p-also [data-s3book]')].map(b => b.dataset.s3book) : [],
      skip: (q('[data-s4phero] .s4h-skip') || {}).dataset ? Object.assign({}, q('[data-s4phero] .s4h-skip').dataset, { t: tx(q('[data-s4phero] .s4h-skip')) }) : null, skipsElsewhere: document.querySelectorAll('#rbMain .s4h-skip').length - (q('[data-s4phero] .s4h-skip') ? 1 : 0),
      hl: s ? [...s.querySelectorAll('.s4p-up .s4p-row')].map(r => r.dataset.s4pw + ':' + tx(r.querySelector('.wk'))) : [], fin: tx(q('.s4p-fin')), rest: !!q('[data-s4phero] [data-s3="rest"]'),
      wide: document.documentElement.scrollWidth > innerWidth + 1, posters: document.querySelectorAll('#rbMain .s4h-post').length }; });
  { const { p, ctx } = await open('?s4=1');
    await at(p, 9, 300000, 6);
    await p.evaluate(() => { save.s4 = { firstNightSeen: true }; const k = career().circuit; k.history = [{ week: 40 - 52 + 52, id: 'qschool', n: 'x', level: 5, fin: 'SF', prize: 0, pts: 0, cost: 0 }, { week: 2, id: 'pt_floor', n: 'x', level: 6, fin: 'QF', prize: 3000, pts: 0, cost: 820 }, { week: 4, id: 'pt_euro', n: 'x', level: 6, fin: 'W', prize: 20000, pts: 0, cost: 1050 },
      { week: 6, id: 'pl_night', n: 'x', level: 6, fin: 'SF', prize: 6000, pts: 0, cost: 400 }]; persist(); TOPS_RB.render(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const ok = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'OK' && b.offsetParent); if (ok) ok.click(); }); await p.waitForTimeout(500);
    const a = out.w9 = await look(p);
    if (!a.on || !/The Palace/i.test(a.title) || !/Week 9\/52/i.test(a.title) || a.car) fail.push('w9 title ' + JSON.stringify(a));
    if (!/^1 title \$29k won this year Won Euro Tour$/.test(a.sofar || '')) fail.push('w9 season so far (real history) ' + a.sofar);
    if (a.pins.join() !== 'pl_night,wc_pairs,grand_slam,worlds') fail.push('w9 pins ' + a.pins);
    if (!/Premier League night/i.test(a.hero || '') || !/This week/i.test(a.chip || '') || a.book.join() !== 'pl_night') fail.push('w9 hero ' + JSON.stringify(a));
    if (!a.also.length || a.also.includes('pl_night')) fail.push('w9 also this week keeps the other Book buttons ' + a.also);
    if (a.skip || a.skipsElsewhere) fail.push('w9 a big night is on: no skip anywhere ' + JSON.stringify(a.skip));
    if (!a.hl.some(h => /^wc_pairs:14/.test(h)) || !a.hl.some(h => /^grand_slam:36/.test(h)) || !/The Worlds.*43 weeks/i.test(a.fin || '')) fail.push('w9 highlights / Worlds ' + JSON.stringify([a.hl, a.fin]));
    if (a.wide || a.posters) fail.push('w9 layout ' + JSON.stringify([a.wide, a.posters]));
    await shot(p, 'pal_w9.png');
    // peek the Grand Slam, then back to now, then book the hero for real
    await p.evaluate(() => document.querySelector('#rbMain .s4p-year [data-s4pw="grand_slam"]').click()); await p.waitForTimeout(300);
    out.peek = await p.evaluate(() => { const v = document.querySelector('#rbMain [data-s4ppeek]'); return { shown: v && !v.hidden, heroHidden: document.querySelector('#rbMain [data-s4phero]').hidden, nm: v && v.querySelector('.nm').textContent, book: v ? v.querySelectorAll('[data-s3book]').length : -1, skip: v && v.querySelector('[data-s4skip]') ? v.querySelector('[data-s4skip]').textContent : null, chip: v && v.querySelector('.ch').textContent, back: v && v.querySelector('.s4p-btn.back') ? v.querySelector('.s4p-btn.back').textContent : null, pressed: document.querySelector('#rbMain .s4p-year [data-s4pw="grand_slam"]').getAttribute('aria-pressed') }; });
    await shot(p, 'pal_peek.png');
    if (!/Back to this week · Premier League night/.test(out.peek.back || '') || out.peek.pressed !== 'true') fail.push('peek: a clear way back, aria-pressed ' + JSON.stringify(out.peek));
    if (!out.peek.shown || !out.peek.heroHidden || !/Grand Slam/i.test(out.peek.nm) || out.peek.book || !/Skip to Grand Slam · week 45/.test(out.peek.skip || '') || !/In 36 weeks/i.test(out.peek.chip)) fail.push('peek ' + JSON.stringify(out.peek));
    await p.evaluate(() => document.querySelector('#rbMain .s4p-btn.back').click()); await p.waitForTimeout(300);
    out.unpeek = await p.evaluate(() => ({ ae: document.activeElement && (document.activeElement.tagName + '.' + document.activeElement.className), focus: document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.s4pw : null, hero: !document.querySelector('#rbMain [data-s4phero]').hidden }));
    if (out.unpeek.focus !== 'grand_slam' || !out.unpeek.hero) fail.push('back to now: hero back, focus to the pin ' + JSON.stringify(out.unpeek));
    const wkBefore = await p.evaluate(() => career().circuit.week);
    await p.evaluate(() => document.querySelector('#rbMain [data-s4phero] [data-s3book]').click()); await p.waitForTimeout(900);
    out.booked = await p.evaluate(() => { const k = career().circuit; return { booked: k.booked && (k.booked.id || k.booked), live: k.live && k.live.id, week: k.week }; });
    if (!(out.booked.live === 'pl_night' || out.booked.booked === 'pl_night') || out.booked.week !== wkBefore) fail.push('book from the hero ' + JSON.stringify(out.booked));
    await p.evaluate(() => { TOPS_RB.open('circuit'); }); await p.waitForTimeout(400); out.live = await look(p); if (out.live.on) fail.push('an event in progress keeps the Circuit\'s own card');
    // week 1: tour only, the skip is on the hero
    await at(p, 1, 300000, 6); const b1 = out.w1 = await look(p);
    if (!b1.on || !b1.skip || b1.skip.s4skip !== 'pl_night' || !/Skip to Premier League · week 6/.test(b1.skip.t) || b1.skipsElsewhere || !b1.book.length) fail.push('w1 skip on the hero ' + JSON.stringify(b1));
    await shot(p, 'pal_w1.png');
    // Results tab: untouched
    await p.evaluate(() => { const r = document.querySelector('#rbMain [data-s3sub="results"]'); r && r.click(); }); await p.waitForTimeout(400); out.res = await look(p); if (out.res.on) fail.push('Results tab is left alone');
    await p.evaluate(() => { const r = document.querySelector('#rbMain [data-s3sub="week"]'); r && r.click(); }); await p.waitForTimeout(300);
    // broke at the Palace: the Circuit's own way out
    await at(p, 9, 10, 6); out.broke = await look(p); if (out.broke.on) fail.push('broke keeps the Circuit\'s way out');
    // a lower level: untouched
    await at(p, 9, 300000, 3); out.lower = await look(p); if (out.lower.on) fail.push('lower level untouched');
    // 360 wide
    await p.setViewportSize({ width: 360, height: 780 }); await at(p, 9, 300000, 6); out.w360 = await look(p); if (!out.w360.on || out.w360.wide) fail.push('360: on, no sideways scroll ' + out.w360.wide);
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await open('?s4=0'); await at(p, 9, 300000, 6); out.off = await look(p); if (out.off.on) fail.push('?s4=0: off'); await ctx.close(); }
  console.log(JSON.stringify(out).slice(0, 3000)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-palace-season'); })();
