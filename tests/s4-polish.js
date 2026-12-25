// S4 polish, Experience's punch list built in (exp-s4-polish, ?s4=1). usage: node tests/s4-polish.js [dir]
//  #1  score bug: 'Pete the Plumber' shows whole (<=16 chars), a longer name shows its first real name, never the last word
//  #2  title footer says Season 4          #4  the mode tiles are inside the low block within one frame of landing (no flash over the logo)
//  #3  Menu: Test switches folded in one closed 'For testers' row, no empty rows
//  #5-#8, #12 town door cards: Bebas titles; a lone tile spans the row; the dairy has a header and no OK; the locked RSA reads 'Members only'
//       with a points bar; a home card that scrolls says More
//  #9  login keeps the pub art              #10 Play online: one name row (Edit opens the game's #onName), Join inside the code field
//  #11 Circuit at 360x740: the recommended BOOK IT ends above the tab bar     Best leg offline: the last table this device saw, marked
//  #13 match strip: ≡ icon, Tūī Downs RSA (never Henderson)                   #14 creator SPIN changes the look through the creator's chips
//  #15 an empty level ring draws no dot.    ?s4=0: none of it installs.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (W, H, qs = '?s3=1&s4=1', wel) => { const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    if (!wel) await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|ytimg/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 240000 }); await p.waitForTimeout(1200); return { ctx, p }; };
  const career = (p, o = {}) => p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = o.name || 'Hayden'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now(); const c = career(); if (o.bank != null) c.bank = o.bank; if (o.level != null) { const k = c.circuit; c.tier = o.level; k.level = o.level; k.week = o.week || 1; k.grants = { [o.level]: 1 }; } persist(); $('login').hidden = true; showHub('play'); }, o)
    .then(() => p.waitForTimeout(1800)).then(() => p.evaluate(() => { try { TOPS_TOWNVIEW.close('test'); } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }));

  // 1: the bug's name rule, straight from the shipped function (pure)
  { const { ctx, p } = await open(390, 844); out.names = await p.evaluate(all => { const src = all.indexOf('const short = p =>') > 0 ? all : '';   /* from the one-file build beside it: the split page's files are squeezed and have other names */
      const f = new Function(src.match(/const nameOf = [^\n]*\n/)[0] + src.match(/const first = [^\n]*\n/)[0] + src.match(/const short = [^\n]*\n/)[0] + 'return short;')();
      return ['Pete the Plumber', 'Tama Rewiri', 'Big Mal the Bricklayer', 'Hayden'].map(n => f({ name: n })); }, fs.readFileSync(path.join(dir, 'double-out.html'), 'utf8').split('\n').filter(l => /const (nameOf|first|short) = p =>/.test(l)).join('\n') + '\n');
    if (JSON.stringify(out.names) !== JSON.stringify(['Pete the Plumber', 'Tama Rewiri', 'Mal', 'Hayden'])) fail.push('#1 bug names ' + JSON.stringify(out.names));
    // 2 + 4: title
    await p.evaluate(() => { save.authSeen = true; $('login').hidden = true; showTitle(); });
    const t = []; for (let i = 0; i < 12; i++) { t.push(await p.evaluate(() => { const m = document.getElementById('mmTiles'); return m ? !!m.closest('.s4r-low') : null; })); await p.waitForTimeout(100); }
    out.title = { ver: await p.evaluate(() => ($('tlVer') || {}).textContent), tiles: t };
    if (!/Season 4/.test(out.title.ver || '')) fail.push('#2 footer ' + out.title.ver);
    if (t.some(x => x === false)) fail.push('#4 mode tiles outside the low block ' + JSON.stringify(t));
    // 15 + 3: hub ring, menu
    await career(p, { bank: 60 }); await p.evaluate(() => TOPS_RB.open('circuit')); await p.waitForTimeout(800);
    out.ring = await p.evaluate(() => { const c = document.querySelectorAll('.s4h-ring circle')[1]; return c ? { cap: c.getAttribute('stroke-linecap'), op: c.getAttribute('stroke-opacity') } : null; });
    if (!out.ring || out.ring.op !== '0') fail.push('#15 ring dot ' + JSON.stringify(out.ring));
    await p.evaluate(() => document.getElementById('rbMenu').click()); await p.waitForTimeout(700);
    out.menu = await p.evaluate(() => { const d = document.querySelector('#rbMenuSheet details.s4r-dev'); return { det: !!d, open: d && d.open, n: d ? d.querySelectorAll('.s4r-devb').length : 0, empty: [...document.querySelectorAll('#rbMenuSheet > *')].filter(x => !x.hidden && x.offsetParent && !x.matches('.s4r-hz') /* the strip you swipe the sheet down with, on live since 1 Dec: not a row */ && !(x.textContent || '').trim() && !x.querySelector('img,svg')).length }; });
    if (!out.menu.det || out.menu.open || out.menu.n < 1 || out.menu.empty) fail.push('#3 menu ' + JSON.stringify(out.menu));
    await p.evaluate(() => { const d = document.getElementById('rbMenuSheet'); if (d) d.remove(); });
    // 9: login
    await p.evaluate(() => { showLogin(); }); await p.waitForTimeout(1200); out.login = await p.evaluate(() => (document.getElementById('loginBg') || {}).getAttribute && (document.getElementById('loginBg').getAttribute('src') || (document.querySelector('#login .lkt-stage') ? 'stage' : '')));
    if (!/pub_walk|^stage$/.test(out.login || '')) fail.push('#9 login art ' + out.login);
    await p.evaluate(() => { $('login').hidden = true; });
    // 10: play online
    await p.evaluate(() => openMultiplayer()); await p.waitForTimeout(1200);
    out.online = await p.evaluate(() => { const r = document.querySelector('#friends .s4p-name'), j = document.querySelector('#friends .on-join.s4p-join'), i = document.getElementById('onCodeIn'), jb = document.getElementById('btnOnJoin');
      const ir = i.getBoundingClientRect(), br = jb.getBoundingClientRect(); return { row: !!r && !r.hidden && /hayden/i.test(r.textContent), inside: !!j && Math.abs((ir.top + ir.bottom) / 2 - (br.top + br.bottom) / 2) < 6 && br.left > ir.left, host: !!document.querySelector('#btnOnHost small') }; });
    await p.evaluate(() => document.querySelector('#friends .s4p-name .e').click()); await p.waitForTimeout(300);
    out.online.edit = await p.evaluate(() => document.activeElement && document.activeElement.id === 'onName');
    if (!out.online.row || !out.online.inside || !out.online.host || !out.online.edit) fail.push('#10 online ' + JSON.stringify(out.online));
    // 13: strip at the club
    await p.evaluate(() => { $('friends').hidden = true; save.totThrows = 500; newCareer(); const c = career(), k = c.circuit; k.level = 1; c.tier = 1; k.week = 10; c.bank = 50000; k.grants = { 1: 1 }; save.walkon = 'none'; persist(); const v = TOPS_S3.view(); const e = v.calendar.find(x => /club/.test(x.id)) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    for (let i = 0; i < 80 && !(await p.evaluate(() => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('s4m')).catch(() => false)); i++) await p.waitForTimeout(250);
    await p.waitForTimeout(800);
    out.strip = await p.evaluate(() => { const e = document.querySelector('.s4m-ev'), m = document.getElementById('btnMenu'); return { ev: e && e.textContent, menu: m ? { fs: getComputedStyle(m).fontSize, w: Math.round(m.getBoundingClientRect().width) } : null, body: document.body.innerText.indexOf('Henderson') >= 0 && !!e && e.textContent.indexOf('Henderson') >= 0 }; });
    if (!out.strip.ev || /Henderson/.test(out.strip.ev) || !out.strip.menu || out.strip.menu.fs !== '0px' || out.strip.menu.w < 44) fail.push('#13 strip ' + JSON.stringify(out.strip));
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // 5-8, 12: town door cards (390)
  { const { ctx, p } = await open(390, 844, '?s3=1&s4=1&town=1'); /* players do not see the street: ?town=1 opens it (tests/s4-launch-landing.js) */ await career(p, { bank: 60 }); await p.evaluate(() => TOPS_TOWNVIEW.open()); await p.waitForTimeout(3500); await p.waitForFunction(() => window.TOWN && TOWN.PLACES && TOWN.player, null, { timeout: 60000 });   /* the street's code is a file of its own now and comes when it is opened */
    const at = async id => { await p.evaluate(id => { const P = TOWN.PLACES[id]; TOWN.player.position.set(P.trig.x, 0, P.trig.z); }, id); for (let i = 0; i < 25; i++) { const s = await p.evaluate(() => TOWN.state().sheet).catch(() => null); if (s && /^door:/.test(s)) return s; await p.waitForTimeout(200); } return null; };
    const card = () => p.evaluate(() => { const r = document.getElementById('s4Town').shadowRoot, c = r.querySelector('#card'); const nm = c.querySelector('.vart .nm, .hint2 .nm'); const acts = [...c.querySelectorAll('.act:not(.main)')];
      return { font: nm ? getComputedStyle(nm).fontFamily : null, wide: acts.filter(a => a.classList.contains('s4p-wide')).length, acts: acts.length, ok: [...c.querySelectorAll('button.gh')].filter(x => x.offsetParent && /^\s*ok\s*$/i.test(x.textContent)).length, art: !!c.querySelector('.vart'), lock: !!c.querySelector('.s4p-lock .s4p-bar'), more: c.classList.contains('s4p-more'), txt: c.textContent.slice(0, 160) }; });
    const close = () => p.evaluate(() => { const x = document.getElementById('s4Town').shadowRoot.querySelector('#card [data-a="close"]'); if (x) x.click(); TOWN.player.position.set(0, 0, 30); }).then(() => p.waitForTimeout(700));
    const d = out.doors = {};
    for (const id of ['pub', 'rsa', 'dairy', 'flat', 'tab']) { await at(id); await p.waitForTimeout(900); d[id] = await card(); await close(); }
    for (const id in d) if (!/Bebas/.test(d[id].font || '')) fail.push('#5 ' + id + ' title font ' + d[id].font);
    if (d.pub.acts !== 1 || d.pub.wide !== 1) fail.push('#7 pub tile ' + JSON.stringify(d.pub));
    if (!d.dairy.art || d.dairy.ok || d.dairy.wide !== 1) fail.push('#6 dairy ' + JSON.stringify(d.dairy));
    if (!d.rsa.lock || /members only\. You need/i.test(d.rsa.txt) || d.rsa.ok) fail.push('#12 rsa ' + JSON.stringify(d.rsa));
    if (!d.flat.more) fail.push('#8 home card More ' + JSON.stringify(d.flat));
    if (d.tab.wide) fail.push('#16 tab tiles should stay paired ' + JSON.stringify(d.tab));
    if (p._pe.length) fail.push('town page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // 11 + best leg offline + 14: 360x740
  { const { ctx, p } = await open(360, 740);
    await p.evaluate(() => localStorage.setItem('tops_s4p_bestleg', JSON.stringify({ at: Date.now() - 3600e3, rows: [{ name: 'David Fraser', darts: 9 }, { name: 'Hayden', you: true, darts: 12 }] })));
    await career(p, { bank: 60 }); await p.evaluate(() => TOPS_RB.open('circuit')); await p.waitForTimeout(2500);
    out.circ = await p.evaluate(() => { const b = [...document.querySelectorAll('#rbMain button')].find(x => /book it/i.test(x.textContent) || (x.matches('[data-s3book]') && /^\s*Enter/.test(x.textContent)));   /* the new Circuit says Enter */ const nav = document.querySelector('#rbApp .rb-nav, #rbApp nav'); const bl = document.getElementById('s3Bl');
      return { book: b ? Math.round(b.getBoundingClientRect().bottom) : null, nav: nav ? Math.round(nav.getBoundingClientRect().top) : null, bl: bl ? bl.textContent : null }; });
    if (out.circ.book == null || out.circ.book > out.circ.nav) fail.push('#11 BOOK IT under the tab bar ' + JSON.stringify(out.circ));
    if (!out.circ.bl) { /* the new Circuit keeps the mates' table under Table */ await p.evaluate(() => { const b = document.querySelector('#rbMain [data-s4p="boards"]'); b && b.click(); }); await p.waitForFunction(() => { const e = document.getElementById('s3Bl'); return e && /Offline/.test(e.textContent); }, null, { timeout: 8000 }).catch(() => {}); out.circ.bl = await p.evaluate(() => { const e = document.getElementById('s3Bl'); return e && e.getClientRects().length ? e.textContent : null; }); }
    if (!/David Fraser/.test(out.circ.bl || '') || !/Offline · the table as of/.test(out.circ.bl || '')) fail.push('best leg offline ' + JSON.stringify(out.circ.bl));
    await p.evaluate(() => showCreator()); await p.waitForTimeout(2500);
    const l0 = await p.evaluate(() => JSON.stringify(save.vlook)); let changed = false;
    for (let i = 0; i < 3 && !changed; i++) { await p.evaluate(() => { const r = document.querySelector('#lkc .r'); (r && r.getClientRects().length ? r : document.querySelector('#creator .s4p-spin')).click(); }); /* Spin dressed the old stand-in figure; live has hidden it since the player picker of 10 Dec (tc/s4cr2.css). The picker's own arrow has to change the player */ await p.waitForTimeout(600); changed = (await p.evaluate(() => JSON.stringify(save.vlook))) !== l0; }
    out.spin = changed; if (!changed) fail.push('#14 the creator's own control did not change the player');
    if (p._pe.length) fail.push('360 page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }

  // ?s4=0: nothing installs
  { const { ctx, p } = await open(390, 844, '?s3=1&s4=0'); out.off = await p.evaluate(() => ({ api: !!window.TOPS_S4POLISH })); if (out.off.api) fail.push('?s4=0 installed the polish'); await ctx.close(); }

  await b.close(); srv.close();
  if (fail.length) { console.log('s4-polish FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out, null, 1).slice(0, 3000)); process.exit(1); }
  console.log('s4-polish PASS (bug names, Season 4 footer, no tile flash, testers fold, Bebas doors, lone tiles, dairy header, RSA goal, More, login art, online rows, BOOK IT at 360, best leg offline, ≡ + Tūī Downs strip, SPIN, empty ring, ?s4=0)');
})();
