// House hub on Director's phone-safe kit (dir-s4-art bae5a1ff, Producer 16:26). node tests/s4-house-layout.js [dir]
//  390x844, a new save: the card wall shows Director's 6 starter prints (no request for the old card back); the trophy unit is inside the
//  room by panning the room, not by sliding the unit; 390 -> 430 -> 390 returns the same pan; the starting frames are 'Basic black' and the
//  shop's twin of the room's own item isn't for sale; a milk-crate unit stands on the floor line; money only moves through Career's
//  TOPS_HOME.renovate (missing = no charge) and one renovate call per stage (a second call for the same stage does nothing).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' }; const miss = [];
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { miss.push(u); r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  await p.goto(base + '?s4=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 3000; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
  const home = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hs-lay.kit'), null, { timeout: 20000 }); await p.waitForTimeout(1200); };
  const geo = () => p.evaluate(() => { const room = document.querySelector('#rbApp .s4hh-room.in'), R = room.getBoundingClientRect(), stg = room.querySelector('.s4hh-stage'), g = room.querySelector('.s4hs-grp[data-grp="trophy"]'); let l = 1e9, r = -1e9;
    g.querySelectorAll('img').forEach(i => { const q = i.getBoundingClientRect(); if (q.width) { l = Math.min(l, q.left); r = Math.max(r, q.right); } });
    const mk = [...room.querySelectorAll('.s4hh-mk')].map(m => m.getBoundingClientRect()).every(q => q.left >= R.left - .5 && q.right <= R.right + .5);
    return { pan: stg.style.getPropertyValue('--hs-pan') || '0', slide: g.style.transform || '', inL: Math.round(l - R.left), inR: Math.round(R.right - r), mk, prints: room.querySelectorAll('.s4hs-kart.pr').length, backs: room.querySelectorAll('.s4hs-kart.bk').length }; });
  try {
    await home(); const g1 = out.g390 = await geo();
    if (g1.prints !== 6 || g1.backs) fail.push('starter prints ' + JSON.stringify(g1));
    if (g1.inR < 0 || g1.inL < 0 || g1.slide || !g1.mk) fail.push('trophy unit inside by a pan, markers in the room ' + JSON.stringify(g1));
    await p.setViewportSize({ width: 430, height: 932 }); await p.waitForTimeout(700); out.g430 = await geo(); if (out.g430.inR < 0 || !out.g430.mk) fail.push('430 ' + JSON.stringify(out.g430));
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(700); const g2 = out.g390b = await geo(); if (g2.pan !== g1.pan || g2.slide !== g1.slide) fail.push('390 -> 430 -> 390 pan drifted ' + JSON.stringify([g1, g2]));
    // Director P2s: the whole card wall opens the binder (a tap away from the marker), and a card that replaces a print glows once
    out.wall = await p.evaluate(async () => { let hit = 0; const o = TC_API.binder; TC_API.binder = () => { hit++; }; const w = document.querySelector('#rbApp .s4hh-hit[data-hh="cards"]'); if (!w) { TC_API.binder = o; return { w: 0 }; }
      const r = w.getBoundingClientRect(), x = r.left + r.width * .2, y = r.top + r.height * .8, e = document.elementFromPoint(x, y), top = e && e.closest('[data-hh]');
      if (top) top.click(); await new Promise(res => setTimeout(res, 400)); TC_API.binder = o; return { w: 1, top: top ? top.className : (e && e.className), hit }; });
    if (!out.wall.w || out.wall.hit !== 1) fail.push('card wall tap ' + JSON.stringify(out.wall));
    out.glow = await p.evaluate(async () => { const o = window.__s4hhCards; try { localStorage.setItem('tops_s4hh_cards', '0'); } catch (e) {} window.__s4hhCards = () => [{ id: 'kev' }]; TOPS_RB.render(); await new Promise(r => setTimeout(r, 900));
      const a = document.querySelectorAll('#rbApp .s4hs-kart.nw').length, pr = document.querySelectorAll('#rbApp .s4hs-kart.pr').length; TOPS_RB.render(); await new Promise(r => setTimeout(r, 600)); const b = document.querySelectorAll('#rbApp .s4hs-kart.nw').length; window.__s4hhCards = o; TOPS_RB.render(); return { a, pr, b }; });
    if (out.glow.a !== 1 || out.glow.pr !== 5 || out.glow.b !== 0) fail.push('new card glow once ' + JSON.stringify(out.glow));
    // the room's own frames: 'Basic black', and the shop's twin (same kit picture) isn't sold
    out.frames = await p.evaluate(() => { (document.querySelector('.s4hh-strip .rn').click(), (document.querySelector('.s4hs-sh [data-tb="cz"]') || { click() {} }).click())   /* the sheet opens on Repairs while the stage has work */; const S = document.querySelector('.s4hs-sh'); S.querySelector('[data-gp="display"]').click(); const x = S.querySelector('.sl [data-sl="cards"]'); if (x) x.click();
      const own = S.querySelector('.hs-tl.own'), ids = [...S.querySelectorAll('.hs-tl[data-it]')].map(t => t.getAttribute('data-it')).filter(Boolean), C = TOPS_HSLOT.catalogue();
      const twins = ids.filter(id => { const i = C.find(x => x.id === id); return i && (i.kit || i.id) === 'frame_matte_black'; }); document.querySelector('.s4hs-sh .x') && document.querySelector('.s4hs-sh .x').click(); return { own: own && own.getAttribute('aria-label'), twins }; });
    if (!/^Basic black/.test(out.frames.own || '') || out.frames.twins.length) fail.push('frames ' + JSON.stringify(out.frames));
    // a floor-standing crate: its feet on the floor line (plant_floor.y) at floor_x
    out.crate = await p.evaluate(() => { const c = career(); c.home.owned = ['tr_crate']; c.home.equipped = { trophy: 'tr_crate' }; persist(); TOPS_RB.render(); return true; }); await p.waitForTimeout(1200);
    out.crate = await p.evaluate(() => { const K = TOPS_HSLOT.kit(), st = K.stages[0], pl = document.querySelector('#rbApp .s4hh-pl'), P = pl.getBoundingClientRect(), i = document.querySelector('#rbApp .s4hs-trophy'); if (!i) return null; const q = i.getBoundingClientRect(), g = i.closest('.s4hs-grp'), sl = g && /translateX\(([-\d.]+)px\)/.exec(g.style.transform || ''), dx = sl ? +sl[1] : 0;   /* undo a last-resort slide */
      return { slide: dx, bottom: +((q.bottom - P.top) / P.height).toFixed(3), cx: +(((q.left + q.right) / 2 - dx - P.left) / P.width).toFixed(3), want: [st.plant_floor.y, st.trophy.floor_x] }; });
    if (!out.crate || Math.abs(out.crate.bottom - out.crate.want[0]) > .006 || Math.abs(out.crate.cx - out.crate.want[1]) > .006) fail.push('crate on the floor ' + JSON.stringify(out.crate));
    // money: Career's renovate only; one per stage
    out.noReno = await p.evaluate(() => { const H = window.TOPS_HOME, keep = H.renovate, c = career(), b0 = c.bank, t0 = c.home.tier; H.renovate = undefined; try { TOPS_S4HOUSE.renovate(); } finally { H.renovate = keep; } return { bank: career().bank - b0, tier: career().home.tier - t0 }; });
    if (out.noReno.bank || out.noReno.tier) fail.push('charged without Career’s renovate ' + JSON.stringify(out.noReno));
    out.twice = await p.evaluate(() => { const v = TOPS_HOME.view(career()), nx = v.homes.find(h => h.state === 'next'), t0 = career().home.tier; const t = career().home.tier; TOPS_S4HOUSE.renovate(t); TOPS_S4HOUSE.renovate(t); return career().home.tier - t0; });
    if (out.twice !== 1) fail.push('two calls for one stage renovated ' + out.twice + ' stages');
    // Hayden 19:18: the exterior never draws the room's slots; Upgrade from Outside goes back Inside first
    out.ext = await p.evaluate(async () => { const sh = document.querySelector('.s4hs-sh .x'); if (sh) sh.click(); await new Promise(r => setTimeout(r, 300)); TOPS_RB.open('home'); await new Promise(r => setTimeout(r, 600));
      document.querySelector('#rbApp .s4hh-strip .vw').click(); await new Promise(r => setTimeout(r, 800)); const out0 = !!document.querySelector('#rbApp .s4hh-room.out'), lay0 = document.querySelectorAll('#rbApp .s4hh-room.out .s4hs-lay').length;
      TOPS_HSLOT.open('cz'); await new Promise(r => setTimeout(r, 400)); const S = document.querySelector('.s4hs-sh'); const t = S && [...S.querySelectorAll('.hs-tl[data-it]')].find(e => e.dataset.it); if (t) t.click(); await new Promise(r => setTimeout(r, 400));
      const lay1 = document.querySelectorAll('#rbApp .s4hh-room.out .s4hs-lay, #rbApp .s4hh-room.out .s4hs-k').length; if (S) S.querySelector('.x').click(); await new Promise(r => setTimeout(r, 400));
      document.querySelector('#rbApp .s4hh-strip .rn').click(); await new Promise(r => setTimeout(r, 900)); const inside = !!document.querySelector('#rbApp .s4hh-room.in'), sheet = !!document.querySelector('.s4hs-sh'); const x = document.querySelector('.s4hs-sh .x'); if (x) x.click(); await new Promise(r => setTimeout(r, 300));
      return { out0, lay0, lay1, inside, sheet }; });
    /* since Career's outside view (4.64+) Upgrade from Outside opens the outside sheet; before it, Upgrade went Inside: either way a sheet, no interior slots outside */
    if (!out.ext.out0 || out.ext.lay0 || out.ext.lay1 || !out.ext.sheet) fail.push('outside view drew interior slots / Upgrade from outside ' + JSON.stringify(out.ext));
    // Q&D G5: a week with no event at your level is a rest week (not 'nothing you can afford'), with the next event's week
    out.rest = await p.evaluate(async () => { const c = career(), k = c.circuit; c.bank = 50000; k.level = 2; k.week = 2; k.live = null; persist(); const cal = TOPS_CIRCUIT.calendar(k).length, rp = TOPS_CIRCUIT.restPlan(k);
      TOPS_RB.open('home'); TOPS_RB.render(); await new Promise(r => setTimeout(r, 600)); const t = document.querySelector('#rbApp .s4hh-tn'); return { cal, next: rp && rp.next, txt: t ? t.textContent.replace(/\s+/g, ' ').trim() : null }; });
    if (out.rest.cal === 0 && (!/Rest week/.test(out.rest.txt || '') || /afford/.test(out.rest.txt || '') || (out.rest.next != null && out.rest.txt.indexOf('week ' + out.rest.next) < 0))) fail.push('rest week card ' + JSON.stringify(out.rest));
  } catch (e) { fail.push('threw ' + e.message); }
  if (miss.some(u => /cards\/back\.webp/.test(u))) fail.push('asked for the missing card back');
  if (pe.length) fail.push('page errors ' + pe.slice(0, 2).join(' | '));
  console.log(JSON.stringify(out)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-house-layout');
})();
