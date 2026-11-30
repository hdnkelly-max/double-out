// S4 house hub (Producer 30 Nov 10:06): the landing is your house. usage: node tests/s4-house.js [dir]
//  360x640, a new career: Home is the first tab (Home, Phone, Money, Shop, Locker), the room shows the current stage's plate only, four
//  hotspots, the phone has Jonno's message, and PLAY TONIGHT · $entry with 'Bank after entry' sits above the nav. No street, no Town button.
//  One tap books tonight (the Circuit's booking: the bank pays the entry) and plays it (the game's own play), the button disabled at once.
//  Entry over half the bank asks first. Booked: PLAY MATCH. Renovate: confirm sheet (cost, bank, bank after), then the next stage (Career's
//  buyHome: the bank pays) with the reveal. Hotspots: dartboard -> Practice, shelf -> trophy cabinet, card wall -> binder; Phone: My Phone
//  header and shortcuts over the Circuit. ?s4=0: none of it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async qs => { const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} }); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove())); return { p, ctx }; };
  const clk = (p, sel) => p.evaluate(sel => document.querySelector(sel).click(), sel);
  { const { p, ctx } = await page('?s4=1'); const o = out.on = {};
    o.home = await p.evaluate(() => { const go = document.querySelector('#rbApp .s4hh-go'), nav = document.querySelector('#rbTabs'); return { hh: !!document.querySelector('#rbApp .s4hh'), sel: (document.querySelector('#rbTabs [aria-selected="true"]') || {}).dataset.t, tabs: [...document.querySelectorAll('#rbTabs button')].map(x => x.textContent.trim()).join(','),
      spots: document.querySelectorAll('.s4hh-mk').length, dot: !!document.querySelector('.s4hh-phone .dot'), plates: document.querySelectorAll('.s4hh img.s4hh-pl').length, go: go && go.textContent.replace(/\s+/g, ' ').trim(), fold: go ? Math.round(go.getBoundingClientRect().bottom) <= Math.round(nav.getBoundingClientRect().top) : false,
      town: !!document.getElementById('s4Town') || !!document.getElementById('s4TownBtn') }; });
    if (!o.home.hh || o.home.sel !== 'home' || o.home.tabs !== 'Home,Phone,Money,Shop,Locker' || o.home.spots !== 4 || !o.home.dot || o.home.plates !== 1 || !/Play tonight · \$\d+\s*Bank after entry: \$\d+/i.test(o.home.go || '') || !o.home.fold || o.home.town) fail.push('home ' + JSON.stringify(o.home));
    await clk(p, '.s4hh-board'); o.board = await p.waitForFunction(() => !!document.querySelector('#rbMain .s4h-dhero'), null, { timeout: 8000 }).then(() => true, () => false);   /* CI runners are slower than 900 ms */   /* Practice, in its S4 look */ if (!o.board) fail.push('dartboard -> practice');
    await p.evaluate(() => TOPS_RB.open('home')); await p.waitForTimeout(400); await clk(p, '.s4hh-shelf'); await p.waitForTimeout(800); o.shelf = await p.evaluate(() => !!document.querySelector('.tc-sheet.tc-cab')); if (!o.shelf) fail.push('shelf -> cabinet');
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(400); await p.waitForSelector('#rbApp .s4hh-cards', { timeout: 5000 }).catch(() => {}); await clk(p, '.s4hh-cards'); o.cards = await p.waitForFunction(() => !!document.querySelector('.tc-binder'), null, { timeout: 4000 }).then(() => true, () => false);   /* the marker taps through after 150 ms; a slow headless page needs more than 800 ms */ if (!o.cards) fail.push('card wall -> binder');
    await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForTimeout(400); await clk(p, '.s4hh-phone'); await p.waitForTimeout(600);
    o.phone = await p.evaluate(() => ({ hd: !!document.querySelector('.s4ph'), sc: document.querySelectorAll('.s4ph-sc button').length, msg: (document.querySelector('.s4ph-msg') || {}).textContent || '', sel: (document.querySelector('#rbTabs [aria-selected="true"]') || {}).dataset.t }));
    o.phone.exp = await p.evaluate(() => !!window.TOPS_S4PHONE);   /* Experience's Phone tab redesign (tc/s4phone.js, tests/s4-phone.js) replaces Engine's phone header when it's in the build */
    if (o.phone.sel !== 'circuit' || (!o.phone.exp && (!o.phone.hd || o.phone.sc !== 4 || !/Jonno/.test(o.phone.msg)))) fail.push('phone ' + JSON.stringify(o.phone));
    // the half-the-bank question
    await p.evaluate(() => { career().bank = 8; persist(); TOPS_RB.open('home'); }); await p.waitForTimeout(400); await clk(p, '.s4hh-go'); await p.waitForTimeout(300);
    o.ask = await p.evaluate(() => { const s = document.querySelector('.s4hh-sh'); const r = s ? s.textContent.replace(/\s+/g, ' ') : null; if (s) s.querySelector('[data-x]').click(); return { r, live: !!career().circuit.live }; });
    if (!o.ask.r || !/more than half your bank/.test(o.ask.r) || o.ask.live) fail.push('half the bank asks ' + JSON.stringify(o.ask));
    // one tap: book + play
    await p.evaluate(() => { career().bank = 60; persist(); window.__play = 0; TOPS_S3.play = () => { window.__play++; return true; }; TOPS_RB.open('home'); }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('.s4hh-go').click()); o.dis = await p.evaluate(() => document.querySelector('.s4hh-go').disabled); await p.waitForTimeout(300);
    o.book = await p.evaluate(() => ({ live: !!career().circuit.live, bank: career().bank, play: window.__play }));
    if (!o.dis || !o.book.live || o.book.bank >= 60 || o.book.play !== 1) fail.push('one tap ' + JSON.stringify([o.dis, o.book]));
    await p.evaluate(() => TOPS_RB.render()); await p.waitForTimeout(300); o.booked = await p.evaluate(() => (document.querySelector('.s4hh-go') || {}).textContent || ''); if (!/Play match/i.test(o.booked)) fail.push('booked ' + o.booked);
    // $60 in the bank, the $60 stage: the tour money stays, so it's blocked and says why (never takes tonight's entry). The strip's Upgrade opens
    // the house sheet (Customise | Renovation); the Renovation tab is the confirmation
    const reno = () => p.evaluate(() => { (document.querySelector('.s4hh-strip .rn').click(), (document.querySelector('.s4hs-sh [data-tb="cz"]') || { click() {} }).click())   /* the sheet opens on Repairs while the stage has work */; const S = document.querySelector('.s4hs-sh'); if (!S) return null; S.querySelector('[data-tb="rn"]').click();
      const b = S.querySelector('.bd'), go = S.querySelector('[data-reno]'), dis = S.querySelector('.bd .ok[disabled]'); return { txt: b.textContent.replace(/\s+/g, ' '), go: !!go, dis: !!dis }; });
    await p.evaluate(() => { career().bank = 60; career().circuit.live = null; persist(); TOPS_RB.render(); }); await p.waitForTimeout(300);
    o.r60 = await reno(); o.r60b = await p.evaluate(() => ({ bank: career().bank, tier: career().home.tier }));
    if (!o.r60 || o.r60.go || !o.r60.dis || !/tour money stays/.test(o.r60.txt) || o.r60b.bank !== 60 || o.r60b.tier !== 0) fail.push('$60 renovate keeps the entry ' + JSON.stringify([o.r60, o.r60b]));
    await p.evaluate(() => TOPS_HSLOT.close()); await p.waitForTimeout(200);
    // renovate
    await p.evaluate(() => { career().bank = 1000; persist(); TOPS_RB.render(); }); await p.waitForTimeout(300);
    o.ren = await reno(); if (!o.ren || !o.ren.go || !/Cost\s*\$60/.test(o.ren.txt) || !/Bank after\s*\$940/.test(o.ren.txt)) fail.push('renovate sheet ' + JSON.stringify(o.ren));
    await clk(p, '.s4hs-sh [data-reno]'); await p.waitForTimeout(400);
    o.after = await p.evaluate(() => ({ tier: career().home.tier, bank: career().bank, rv: !!document.querySelector('.s4hh-rv'), stg: (document.querySelector('.s4hh-strip .pr') || {}).textContent, sheet: !!document.querySelector('.s4hs-sh') }));
    if (o.after.tier !== 1 || o.after.bank !== 940 || !o.after.rv || o.after.sheet || !/Stage 2( of 7|\/7)/.test(o.after.stg || '')) fail.push('renovated ' + JSON.stringify(o.after));
    await clk(p, '.s4hh-strip .vw'); await p.waitForTimeout(300); o.ext = await p.evaluate(() => (document.querySelector('.s4hh-pl') || {}).src || ''); /* Director's full outside scene (home_out_; home_ext_ stays the street cut-out) */ if (!/home_out_flat|^data:image|^blob:|\/ext\//.test(o.ext)) fail.push('outside ' + o.ext.slice(0, 80));   /* Career's outside view (v4.6x) composes Director's exterior on a canvas: a data/blob image; the baked home_out_ plate before it */
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page('?s4=0'); out.off = await p.evaluate(() => ({ hh: !!document.querySelector('.s4hh'), tabs: [...document.querySelectorAll('#rbTabs button')].map(x => x.textContent.trim()).join(',') })); if (out.off.hh || /Home/.test(out.off.tabs)) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house'); })();
