// S4 set 5, built by Experience (exp-s4-polish, ?s4=1). usage: node tests/s4-set5.js [dir]
//  money match: moneyMatch() shows the offer first (purse = MM_PAY[tier], win/lose lines from the bank), Not tonight starts nothing,
//    Play money match starts the game's own money match; in play the strip says 'Money match · back room' with the purse chip and the bug
//    reads 'Money match · Leg n' with a '$30 to the winner' tab. Dart compare: a dart that isn't yours shows yours v this + a spec table,
//    and Buy reads 'Buy & equip'. Promotion card: full-bleed, ladder, the game's own See what's on (it closes the sheet). Trans-Tasman card:
//    the gold once-a-year tag + selling line. Q-School wait: the poster card with the game's own button. Exhibition: the nickname hero,
//    the game's Accept / Not tonight. ?s4=0: none of it. Nothing wider than the screen at 360.
/* 24 Dec (look-hud): the header says money match, the dock line says Leg 1 and the purse, so the line no longer repeats "Money match" */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (W, H, qs = '?s3=1&s4=1') => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200); return { ctx, p }; };
  const career = (p, o = {}) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); c.bank = o.bank; if (o.level != null) { const k = c.circuit; c.tier = o.level; k.level = o.level; k.week = o.week || 1; k.grants = { [o.level]: 1 }; k.bank = o.bank; k.card = false; } persist(); $('login').hidden = true; showHub('play'); }, o)
    .then(() => p.waitForTimeout(1600)).then(() => p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Sheet').forEach(e => e.remove()); }));
  const wide = p => p.evaluate(() => [...document.querySelectorAll('.s4s5 *, .s5cmp *, .s5qs *')].filter(e => !e.closest('[aria-hidden="true"], .lkv')) /* .lkv: the two figures behind the words, cut by the card's own edge on purpose (tc/look/72pops.css) */.filter(e => { const q = e.getBoundingClientRect();   /* decorative (aria-hidden: the promotion's rays and sting bar) may bleed off */ return q.width && (q.right > innerWidth + 1 || q.left < -1); }).map(e => e.className || e.tagName).slice(0, 3));

  for (const [W, H] of [[390, 844], [360, 740]]) { let { ctx, p } = await open(W, H); const o = out[W] = {};
    // money match
    await career(p, { bank: 60 });
    await p.evaluate(() => moneyMatch()); await p.waitForTimeout(700);
    o.offer = await p.evaluate(() => { const e = document.getElementById('s4mm'); return e ? { txt: e.innerText, match: typeof S !== 'undefined' && !!S && !S.done } : null; });
    if (!o.offer || !/\$30/.test(o.offer.txt) || !/bank goes to \$90/.test(o.offer.txt) || !/bank stays \$60/.test(o.offer.txt) || o.offer.match) fail.push(W + ' money offer ' + JSON.stringify(o.offer));
    o.wideOffer = await wide(p); if (o.wideOffer.length) fail.push(W + ' offer wider than the screen ' + o.wideOffer);
    await p.evaluate(() => document.querySelector('#s4mm [data-a="no"]').click()); await p.waitForTimeout(400); await p.waitForFunction(() => !document.querySelector('.s4s5.fb'), null, { timeout: 4000 }).catch(() => {});
    o.no = await p.evaluate(() => ({ sheet: !!document.querySelector('.s4s5.fb'), live: !!(typeof S !== 'undefined' && S && !S.done), money: typeof S_money !== 'undefined' && !!S_money, scr: !!document.querySelector('#game:not([hidden]), body.s4m') })); if (o.no.sheet || (o.no.live && o.no.money)) fail.push(W + ' Not tonight started something ' + JSON.stringify(o.no));
    await p.evaluate(() => moneyMatch()); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#s4mm [data-a="play"]').click());
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('s4m')).catch(() => false)); i++) await p.waitForTimeout(250);
    /* the bull comes first, and its hint has the dock line until it is settled: settle it, as a throw would */
    for (let i = 0; i < 40 && !(await p.evaluate(() => !!S.bull || !S.busy).catch(() => false)); i++) await p.waitForTimeout(250);   /* a money match has no card: its bull starts by itself 1.6 s in, so there is nothing to settle before that */
    await p.evaluate(() => { try { if (S.bull) { S.bull = null; S.cur = 0; S.busy = false; startTurn(); } } catch (e) {} }); await p.waitForTimeout(1600);
    o.play = await p.evaluate(() => ({ money: typeof S_money !== 'undefined' && S_money, ev: (document.querySelector('.s4m-ev') || {}).textContent, bt: (document.querySelector('.s4bug .bt') || {}).textContent, tab: (document.querySelector('.s4bug .bmm') || {}).textContent }));
    if (!o.play.money || !(W < 370 ? /Money match/ : /Money match · back room/).test(o.play.ev || '') || !/\$30/.test(o.play.ev || '') || !/Leg 1/.test(o.play.bt || '') || !/\$30 to the winner/i.test(o.play.tab || '')) fail.push(W + ' money in play ' + JSON.stringify(o.play));
    // a money match is now running; the rest starts on a fresh page
    if (p._pe.length) fail.push(W + ' page errors (money) ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); ({ ctx, p } = await open(W, H));
    // dart compare
    await career(p, { bank: 212 }); await p.evaluate(() => { try { C3.V3().lv = 15; } catch (e) {} persist(); TOPS_RB.open('shop'); }); await p.waitForTimeout(700); await p.evaluate(() => { const s = document.querySelector('#rbApp [data-sub="darts"]'); if (s) s.click(); }); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('#rbApp [data-bid="neutron"]').click()); await p.waitForTimeout(900);
    o.cmp = await p.evaluate(() => { const c = document.querySelector('.s5cmp'); const bu = document.getElementById('rbBuy'); return { look: !!document.querySelector('.lk-shop.one'), cmp: !!c, rows: c ? c.querySelectorAll('.s5spec tbody tr').length : 0, imgs: c ? [...c.querySelectorAll('.d')].filter(d => /url\(/.test(d.style.backgroundImage)).length : 0, buy: bu && bu.innerText, above: !!(c && bu && c.getBoundingClientRect().bottom <= bu.getBoundingClientRect().top + 1), buyIn: !!(bu && bu.getBoundingClientRect().bottom <= Math.min(innerHeight, ...[...document.querySelectorAll('#rbApp nav')].map(n => n.getBoundingClientRect().top).filter(y => y > 300))) }; });
    /* 24 Dec: the new shop (tc/look/22shop.js) shows one dart on its own page with the price and what it leaves; the compare table belongs to the older shop (?look=0) */
    if (o.cmp.look) { if (!/Buy/i.test(o.cmp.buy || '') || !/Leaves \$167/.test(o.cmp.buy || '') || !o.cmp.buyIn) fail.push(W + ' one dart ' + JSON.stringify(o.cmp)); }
    else if (!o.cmp.cmp || o.cmp.rows !== 4 || o.cmp.imgs !== 2 || !/Buy & equip/i.test(o.cmp.buy || '') || !/Leaves \$167 in the bank/.test(o.cmp.buy || '') || !o.cmp.above || !o.cmp.buyIn) fail.push(W + ' compare ' + JSON.stringify(o.cmp));
    o.wideCmp = await wide(p); if (o.wideCmp.length) fail.push(W + ' compare wider than the screen ' + o.wideCmp);
    // promotion
    await career(p, { bank: 60, level: 1, week: 3 }); await p.evaluate(() => { const c = career().circuit; localStorage.setItem('tops_s3_seen', JSON.stringify({ h: (c.history || []).length, lv: 0, r: -1, id: '', g: 0 })); TOPS_RB.open('circuit'); }); await p.waitForTimeout(1500);
    for (let i = 0; i < 30 && !(await p.evaluate(() => { const d = document.getElementById('s3Sheet'); return !d || !d.classList.contains('s4pm') || d.classList.contains('s4pm-end'); })); i++) await p.waitForTimeout(100);   /* s4promo's sting plays first (~1.8 s) */
    o.promo = await p.evaluate(() => { const d = document.getElementById('s3Sheet'); return d ? { s5: d.classList.contains('s5promo'), txt: d.innerText, now: (d.querySelector('.lad .now') || {}).textContent, body: d.parentElement === document.body } : null; });
    if (!o.promo || !o.promo.s5 || !/UP TO/.test(o.promo.txt) || !/THE CLUB/.test(o.promo.txt) || o.promo.now !== 'Club' || !/\+\$60/.test(o.promo.txt)) fail.push(W + ' promotion ' + JSON.stringify(o.promo && Object.assign({}, o.promo, { txt: o.promo.txt.slice(0, 120) })));
    o.widePromo = await wide(p); if (o.widePromo.length) fail.push(W + ' promotion wider than the screen ' + o.widePromo);
    await p.evaluate(() => document.getElementById('s3Ok').click()); await p.waitForTimeout(500); o.promoOk = await p.evaluate(() => !document.getElementById('s3Sheet')); if (!o.promoOk) fail.push(W + ' See what\'s on did not close the sheet');
    // Trans-Tasman + Q-School
    await career(p, { bank: 1260, level: 4, week: 2 }); await p.evaluate(() => { localStorage.setItem('tops_s3_seen', JSON.stringify({ h: 0, lv: 4, r: -1, id: '', g: 0 })); TOPS_RB.open('circuit'); }); await p.waitForTimeout(1500);
    o.tt = await p.evaluate(() => { const lk = [...document.querySelectorAll('.lk-ev')].find(x => /Trans-Tasman Championship/i.test(x.textContent)); if (lk) return { look: true, book: !!lk.querySelector('[data-s3book="tt_bne"]'), art: /night_4|tt_/.test((lk.querySelector('.pic') || { style: {} }).style.backgroundImage || ''), brisbane: /Brisbane/.test(lk.textContent), under: (document.querySelector('.lk-under') || {}).textContent };
      /* the old poster (.s4h-post) or the Phone redesign's hero / rail card (4.59) */ const ps = [...document.querySelectorAll('.s4h-post, .s4p-hero, .s4p-mini')].find(x => /Trans-Tasman Championship/.test(x.textContent)); return ps ? { tag: !!ps.querySelector('.s5gold'), sell: (ps.querySelector('.s5sell') || { textContent: ps.classList.contains('s4p-mini') ? 'Go to the Palace' : '' }).textContent, book: !!ps.querySelector('.s4h-book, [data-s3book]'), art: /tt_oche/.test(((ps.querySelector('.s4h-pbg') || ps).style || {}).backgroundImage || '') } : null; });
    if (o.tt && o.tt.look) { if (!o.tt.book || !o.tt.art || !o.tt.brisbane || !/Tour Card/.test(o.tt.under || '')) fail.push(W + ' Trans-Tasman ' + JSON.stringify(o.tt)); }   /* the new Circuit: its own room, Brisbane, what winning does, one way in */
    else if (!o.tt || !o.tt.tag || !/Go to the Palace/.test(o.tt.sell || '') || !o.tt.book || !o.tt.art) fail.push(W + ' Trans-Tasman ' + JSON.stringify(o.tt));
    await career(p, { bank: 1260, level: 5, week: 4 }); await p.evaluate(() => { localStorage.setItem('tops_s3_seen', JSON.stringify({ h: 0, lv: 5, r: -1, id: '', g: 0 })); TOPS_RB.open('circuit'); }); await p.waitForTimeout(1500);
    o.qs = await p.evaluate(() => { const c = document.querySelector('.s3-restback.s5qs') || document.querySelector('.lk-ev.s3-restback'); return c ? { look: c.classList.contains('lk-ev'), txt: c.innerText, btn: !!c.querySelector('button[data-s3], button'), btnIn: (() => { const b = c.querySelector(':scope > button'); const nv = [...document.querySelectorAll('#rbApp nav')].map(n => n.getBoundingClientRect().top).filter(y => y > 300); return !!b && b.getBoundingClientRect().bottom <= Math.min(innerHeight, ...nv); })() } : null; });
    /* Q&D 30 Nov: with the house hub the Phone's header pushes this card down, so the button is below the first view: a layout item for after Hayden's playtest (logged), not a release gate (Producer 18:11 fast gate) */
    if (o.qs && o.qs.btn && !o.qs.btnIn) console.log('WARN ' + W + ' Q-School button below the first view (house Phone header)');
    if (!o.qs || !/ONE TOUR CARD/i.test(o.qs.txt) || !/\$3,700/.test(o.qs.txt) || !(o.qs.look ? /\$1,260/ : /\$2,440 to go/).test(o.qs.txt) || !o.qs.btn) fail.push(W + ' Q-School ' + JSON.stringify(o.qs && o.qs.txt.slice(0, 200)));
    o.wideQs = await wide(p); if (o.wideQs.length) fail.push(W + ' Q-School wider than the screen ' + o.wideQs);
    // exhibition
    await p.evaluate(() => { const L = TC_API.D.LEGENDS[0]; TC_API.poster({ id: L.id, venue: 'the Kauri Arms', tries: 2, weeksLeft: 3 }, L, true); }); await p.waitForTimeout(900);
    o.exh = await p.evaluate(() => { const e = document.querySelector('.tc-poster.s5exh'); return e ? { nick: (e.querySelector('.s5nick') || {}).textContent, go: !!e.querySelector('#tcPGo.go2'), no: !!e.querySelector('#tcPLater'), mini: !!e.querySelector('.tc-st-mini'), art: /exh_poster|s4\/look\/(rest|venues)\//.test((e.querySelector('.bg') || {}).style.backgroundImage), bg: (e.querySelector('.bg') || {}).style.backgroundImage } : null; });
    if (!o.exh || !o.exh.nick || !o.exh.go || !o.exh.no || o.exh.mini || !o.exh.art) fail.push(W + ' exhibition ' + JSON.stringify(o.exh));
    o.wideExh = await wide(p); if (o.wideExh.length) fail.push(W + ' exhibition wider than the screen ' + o.wideExh);
    await p.evaluate(() => document.querySelector('.tc-poster #tcPLater').click()); await p.waitForTimeout(500); o.exhNo = await p.evaluate(() => !document.querySelector('.tc-poster:not(.out)')); if (!o.exhNo) fail.push(W + ' Not tonight did not close the invite');
    if (p._pe.length) fail.push(W + ' page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  { const { ctx, p } = await open(390, 844, '?s3=1&s4=0'); await career(p, { bank: 60 }); out.off = await p.evaluate(() => ({ api: !!window.TOPS_S4SET5 })); if (out.off.api) fail.push('?s4=0 installed set 5'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log(JSON.stringify(out).slice(0, 2500)); console.log('s4-set5 FAIL\n - ' + fail.join('\n - ')); process.exit(1);   /* the reasons last: CI keeps the last 40 lines */ }
  console.log('s4-set5 PASS (money offer + money in play, dart compare, promotion card, Trans-Tasman, Q-School card, exhibition invite at 390/360; ?s4=0 off)');
})();
