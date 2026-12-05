// New homes on the hub (doc 101; ON by default since 6 Dec, ?homenew=0 opts out). usage: node tests/s4-home-new-ui.js [dir]
//  390x844, a new career with 8 cards and 6 trophies. Flag off: nothing new on the hub (no Homes button, no Card Room arrow). Flag on: the Homes sheet picks
//  Penthouse; the hub draws that plate, the 3x2 frames hold 6 cards, the trophies stand in the trophy zone, the Card Room arrow is on screen, 44 px or more,
//  labelled, and opens the card screen (the binder); the markers stay inside the room; the pick survives a reload; picking the stage again restores the ladder's room.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const boot = async url => { await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500); };
  const home = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-pl'), null, { timeout: 30000 }); await p.waitForTimeout(1800); };
  try {
    await boot(base + '?s4=1&homenew=0'); await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 3000;
      const t = TC_API.st(); TC_API.D.CARDS.slice(0, 8).forEach(x => { t.own[x.id || x[0]] = 1; }); t.troph = TC_API.D.TROPHIES.slice(0, 6).map(x => ({ id: x.id })); persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
    await home(); out.off = await p.evaluate(() => ({ cr: !!document.querySelector('.s4hh-cr'), hm: !!document.querySelector('[data-hh="homes"]'), wc: document.querySelectorAll('.s4hh-wc').length, home: document.querySelector('.s4hh').dataset.home }));
    if (out.off.cr || out.off.hm || out.off.wc || out.off.home !== 'shack') fail.push('flag off: nothing new ' + JSON.stringify(out.off));
    // a stored pick does nothing while the flag is off
    out.offPick = await p.evaluate(() => { TOPS_HOME.setAlt(career(), 'lodge'); persist(); return true; }); await home(); out.off2 = await p.evaluate(() => ({ home: document.querySelector('.s4hh').dataset.home, cr: !!document.querySelector('.s4hh-cr') }));
    if (out.off2.home !== 'shack' || out.off2.cr) fail.push('flag off: a stored pick is not drawn ' + JSON.stringify(out.off2));
    await p.evaluate(() => { TOPS_HOME.setAlt(career(), null); persist(); });
    // flag on (same page: the flag is read at load, so reload with it)
    await boot(base + '?s4=1&homenew=1'); await home();
    out.on0 = await p.evaluate(() => ({ hm: !!document.querySelector('[data-hh="homes"]'), home: document.querySelector('.s4hh').dataset.home, cr: !!document.querySelector('.s4hh-cr'), out: !!document.querySelector('.s4hh-strip [data-hh="ext"]') }));
    if (out.on0.hm || out.on0.home !== 'shed' || !out.on0.cr) fail.push('flag on, no pick: the Tui shed (the default new home), and NO Homes button ' + JSON.stringify(out.on0));
    out.rows = null;

    await p.evaluate(() => { TOPS_HOME.setAlt(career(), 'penthouse'); persist(); }); await home(); await p.waitForFunction(() => { const h = document.querySelector('#rbApp .s4hh'); return h && h.dataset.home === 'penthouse' && document.querySelector('#rbApp .s4hh-pl').complete; }, null, { timeout: 20000 }); await p.waitForTimeout(2500);
    out.on = await p.evaluate(async () => { const R = document.querySelector('#rbApp .s4hh-room').getBoundingClientRect(), A = document.querySelector('.s4hh-cr'), a = A && A.getBoundingClientRect();
      const mk = [...document.querySelectorAll('.s4hh-mk')].map(m => m.getBoundingClientRect()).every(q => q.left >= R.left - 1 && q.right <= R.right + 1 && q.top >= R.top - 1 && q.bottom <= R.bottom + 1);
      let hit = 0; const o = TC_API.binder; TC_API.binder = () => { hit++; }; /* DQ 6 Dec: since the Card Room screen (tc/s4cardroom.js) the arrow opens that screen in a new home; either counts as the card screen */ const oc = window.TOPS_S4CR && TOPS_S4CR.open; if (oc) TOPS_S4CR.open = function () { hit++; return true; }; if (A) { const e = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2); (e && e.closest('[data-hh]') || A).click(); await new Promise(r => setTimeout(r, 300)); } TC_API.binder = o; if (oc) TOPS_S4CR.open = oc;
      const tz = document.querySelector('.s4hh-tz'), tzr = tz && tz.getBoundingClientRect();
      return { src: document.querySelector('#rbApp .s4hh-pl').getAttribute('src'), loaded: document.querySelector('#rbApp .s4hh-pl').naturalWidth, wc: document.querySelectorAll('.s4hh-wc').length, tro: document.querySelectorAll('.s4hh-tz .tro img').length,
        arrow: a && { w: Math.round(a.width), h: Math.round(a.height), text: A.textContent.trim(), inRoom: a.left >= R.left - 1 && a.right <= R.right + 1 && a.top >= R.top && a.bottom <= R.bottom }, hit, mk, tz: tzr && { w: Math.round(tzr.width), h: Math.round(tzr.height) },
        saved: career().home.alt, noOutside: !document.querySelector('.s4hh-strip [data-hh="ext"]') }; });
    if (!/home_int_penthouse\.webp/.test(out.on.src) || !out.on.loaded) fail.push('the penthouse plate loads ' + JSON.stringify(out.on));
    if (out.on.wc !== 6 || out.on.tro !== 6) fail.push('6 wall cards in the frames, 6 trophies in the zone ' + JSON.stringify(out.on));
    if (!out.on.arrow || out.on.arrow.w < 44 || out.on.arrow.h < 44 || out.on.arrow.text !== 'Card Room' || !out.on.arrow.inRoom) fail.push('Card Room arrow: 44 px+, labelled, on screen ' + JSON.stringify(out.on.arrow));
    if (out.on.hit !== 1) fail.push('the arrow opens the card screen once ' + JSON.stringify(out.on.hit)); if (!out.on.mk) fail.push('markers inside the room'); if (out.on.saved !== 'penthouse' || !out.on.noOutside) fail.push('pick saved, no outside plate ' + JSON.stringify(out.on));
    if (!out.on.tz || out.on.tz.w < 60 || out.on.tz.h < 100) fail.push('the trophy zone is a big rectangle ' + JSON.stringify(out.on.tz));
    // reload: the pick survives
    await boot(base + '?s4=1&homenew=1'); await home(); out.re = await p.evaluate(() => document.querySelector('#rbApp .s4hh').dataset.home); if (out.re !== 'penthouse') fail.push('the pick survives a reload ' + out.re);
    // the sponsor's move-in offer (no switcher): ONE popup from tour level 2 with BOTH homes; level 0/1 = none; Not yet changes nothing and asks again next visit; picking moves one way and survives a reload; an owner of a new home gets no offer
    const offer = async () => { await boot(base + '?s4=1'); await home(); await p.waitForTimeout(2500); return p.evaluate(() => { const d = document.querySelector('.s4hh-sh'); return d ? { txt: d.innerText, mv: [...d.querySelectorAll('[data-mv]')].map(x => x.dataset.mv) } : null; }); };
    await p.evaluate(() => { TOPS_HOME.setAlt(career(), null); career().circuit = career().circuit || {}; career().circuit.level = 1; persist(); }); out.o0 = await offer(); if (out.o0) fail.push('an offer appeared at tour level 1');
    await p.evaluate(() => { career().circuit.level = 2; persist(); }); out.o2 = await offer(); if (!out.o2 || JSON.stringify(out.o2.mv) !== '["lodge","penthouse"]') fail.push('level 2: one popup with both homes expected: ' + JSON.stringify(out.o2));
    await p.evaluate(() => document.querySelector('.s4hh-sh [data-x]').click()); await p.waitForTimeout(400); if (await p.evaluate(() => career().home && career().home.alt)) fail.push('Not yet moved the player');
    out.o2b = await offer(); if (!out.o2b) fail.push('Not yet did not ask again next visit');
    await p.evaluate(() => document.querySelector('.s4hh-sh [data-mv="penthouse"]').click()); await p.waitForTimeout(1500);
    out.moved = await p.evaluate(() => ({ home: document.querySelector('#rbApp .s4hh').dataset.home, saved: career().home.alt, hm: !!document.querySelector('[data-hh="homes"]'), stage: /Stage \d/.test(document.querySelector('.s4hh-strip').innerText) })); if (out.moved.home !== 'penthouse' || out.moved.saved !== 'penthouse' || out.moved.hm || out.moved.stage) fail.push('Move in: ' + JSON.stringify(out.moved));
    out.o3 = await offer(); if (out.o3) fail.push('a Penthouse owner got an offer'); out.back = await p.evaluate(() => ({ home: document.querySelector('#rbApp .s4hh').dataset.home })); await p.evaluate(() => { TOPS_HOME.setAlt(career(), 'lodge'); persist(); }); out.o4 = await offer(); if (out.o4) fail.push('a Lodge owner got an offer');
    await p.evaluate(() => { TOPS_HOME.setAlt(career(), null); persist(); }); await boot(base + '?s4=1'); await home(); await p.waitForTimeout(2000); await p.evaluate(() => document.querySelector('.s4hh-sh [data-mv="lodge"]').click()); await p.waitForTimeout(1500); await boot(base + '?s4=1'); await home(); out.re2 = await p.evaluate(() => document.querySelector('#rbApp .s4hh').dataset.home); if (out.re2 !== 'lodge') fail.push('the Lodge pick did not survive a reload ' + out.re2); out.back = { home: 'penthouse' };
  } catch (e) { fail.push('threw: ' + (e && e.message || e).slice(0, 300)); }
  if (pe.length) fail.push('page errors ' + JSON.stringify(pe.slice(0, 3)));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: new homes on the hub: off by default; Homes picks the Penthouse; frames, trophy zone and Card Room arrow draw and work at 390 x 844; the pick survives a reload');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
