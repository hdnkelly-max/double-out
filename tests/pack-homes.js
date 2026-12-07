// LODGE AND SHED PACKS (Customise 2.0 packs outside the Penthouse): each pack swaps the plate and draws its rug / oche platform, ceiling light, dartboard surround and six frames; the board and frames land on the room's own anchors, every hotspot stays where it was, the player stands on the platform, a try-on writes nothing. usage: node tests/pack-homes.js [dir]  (SHOTS=<folder>)
// exactly where they were; the three parts are enabled (setArt); a try-on swaps plate and parts together and writes nothing. usage: node tests/pack-midnight.js [dir]  (SHOTS=<folder>)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS || '';
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1&homenew=1&cz2=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const home of ['lodge', 'shed']) for (const [W, Hh] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE && window.TOPS_CZ2, null, { timeout: 240000 }); await p.waitForTimeout(500);
    const tag = `${W}x${Hh}`;
    await p.evaluate(h => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 90000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, h); persist(); $('login').hidden = true; showHub(); }, home);
    await p.waitForTimeout(800);
    const open = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForSelector('#rbApp .s4hh-pl', { timeout: 30000 }); await p.waitForTimeout(2200); };
    const S = async () => { await p.waitForFunction(() => { const f = document.querySelector('#rbApp .s4hh-me'); return f && !f.hidden && f.getBoundingClientRect().height > 20 && f.getBoundingClientRect().width > 20; }, null, { timeout: 30000 }).catch(() => {}); return S0(); }; const S0 = () => p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), pl = st.querySelector('.s4hh-pl'), r = e => { const q = e.getBoundingClientRect(), s = st.getBoundingClientRect(); return [Math.round(q.left - s.left), Math.round(q.top - s.top), Math.round(q.width), Math.round(q.height)]; };
      const sp = [...st.querySelectorAll('.s4cz2-l .s4cz2-i')].map(i => i.dataset.sp), board = st.querySelector('.s4hh-board, [data-hh="board"]'), me = st.querySelector('.s4hh-me');
      return { plate: (pl.getAttribute('src') || '').split('/').pop(), sp, taps: [...st.querySelectorAll('[data-hh]')].map(e => e.dataset.hh).sort().join(','), tapR: [...st.querySelectorAll('[data-hh]')].map(e => e.dataset.hh + ':' + r(e).join('/')).sort().join(' '), cab: st.querySelectorAll('.s4cab-b').length, me: me ? r(me) : null, eq: JSON.stringify(career().home.equipped), art: [...(TOPS_HOMEITEMS.artSet ? TOPS_HOMEITEMS.artSet() : [])].join() }; });

    const NHA = { lodge: { board: [.423, .398], cards: [.5091, .3037, .6289, .4814], packs: ['pk_rimu', 'pk_schist', 'pk_trophy'] }, shed: { board: [.4186, .286], cards: [.5189, .1367, .6764, .3184], packs: ['pk_tidy', 'pk_bach', 'pk_club'] } }[home], tag2 = `${home} ${tag}`;
    await open(); const a = out[tag2 + 'base'] = await S(); if (a.sp.length) fail.push(`${tag2} the stock room draws no CZ2 sprite: ${a.sp}`); if (a.plate !== home + '_empty.webp' && a.plate.indexOf('home_int_') !== 0 && a.plate.indexOf('s1') < 0 && !/\.webp$/.test(a.plate)) fail.push(`${tag2} stock plate ${a.plate}`);
    for (const pk of NHA.packs) {
      const k = pk.slice(3);
      await p.evaluate(([pk, k]) => { const c = career(); c.home.owned = (c.home.owned || []).concat([pk, 'pp_rug_' + k, 'pp_oche_' + k, 'pp_light_' + k]); c.home.equipped = Object.assign({}, c.home.equipped, { plate: pk }); persist(); }, [pk, k]);
      await open(); const m = out[tag2 + pk] = await S(); if (SH) await p.screenshot({ path: `${SH}/ph_${home}_${k}_${W}x${Hh}.png` });
      if (m.plate !== home + '_' + k + '_empty.webp') fail.push(`${tag2} ${pk} swaps the plate: ${m.plate}`);
      for (const id of ['pp_rug_' + k, 'pp_oche_' + k, 'pp_light_' + k, 'pw_board_' + home, 'pw_frames_' + home]) if (!m.sp.includes(id)) fail.push(`${tag2} ${pk} draws ${id}: ${m.sp}`);
      if (m.taps !== a.taps) fail.push(`${tag2} ${pk} every hotspot survives: ${a.taps} vs ${m.taps}`);
      { const nz = t => t.split(' ').filter(x => x.split(':')[0] !== 'phone').join(' ');   /* the phone marker steps off the player (it moves a little either way), every other hotspot must hold exactly */
        if (nz(m.tapR) !== nz(a.tapR)) fail.push(`${tag2} ${pk} hotspots stay put:\n   ${a.tapR}\n   ${m.tapR}`); }
      const g = await p.evaluate(([home]) => { const st = document.querySelector('#rbApp .s4hh-stage'), s = st.getBoundingClientRect(), R = e => { const q = e.getBoundingClientRect(); return [(q.left - s.left) / s.width, (q.top - s.top) / s.height, q.width / s.width, q.height / s.height]; }, im = id => st.querySelector('.s4cz2-i[data-sp="' + id + '"]'), me = st.querySelector('.s4hh-me');
        const ok = [...st.querySelectorAll('.s4cz2-i')].every(i => i.complete && i.naturalWidth > 0), b = R(im('pw_board_' + home)), f = R(im('pw_frames_' + home)), o = R(im([...st.querySelectorAll('.s4cz2-i')].map(i => i.dataset.sp).find(x => x.indexOf('pp_oche_') === 0))), m = me ? R(me) : null; return { ok, b, f, o, m }; }, [home]);
      if (!g.ok) fail.push(`${tag2} ${pk} every sprite loads`);
      if (Math.abs(g.b[0] + g.b[2] / 2 - NHA.board[0]) > .02 || Math.abs(g.b[1] + g.b[3] / 2 - NHA.board[1]) > .02) fail.push(`${tag2} ${pk} the board sits on the room's board anchor: ${JSON.stringify(g.b)} vs ${NHA.board}`);
      if (g.f[0] < NHA.cards[0] - .02 || g.f[1] < NHA.cards[1] - .02 || g.f[0] + g.f[2] > NHA.cards[2] + .02 || g.f[1] + g.f[3] > NHA.cards[3] + .02) fail.push(`${tag2} ${pk} the frames fill the card box: ${JSON.stringify(g.f)} vs ${NHA.cards}`);
      if (!g.m || g.m[2] < .02 && g.m[3] < .02) fail.push(`${tag2} ${pk} the player is drawn`); else { const fx = g.m[0] + g.m[2] / 2; if (fx < g.o[0] || fx > g.o[0] + g.o[2]) fail.push(`${tag2} ${pk} the player stands on the oche platform: feet x ${fx.toFixed(3)} vs ${g.o[0].toFixed(3)}..${(g.o[0] + g.o[2]).toFixed(3)}`); }
    }
    // a try-on of one pack writes nothing, and leaving it restores the stock room
    await p.evaluate(() => { const c = career(); c.home.equipped = {}; c.home.owned = []; persist(); }); await open(); const b0 = await S();
    const tp = NHA.packs[0]; await p.evaluate(tp => TOPS_CZ2.redraw(document.querySelector('#rbApp .s4hh-stage'), { slot: 'plate', id: tp }), tp); await p.waitForTimeout(1500); const t = await S();
    if (t.plate !== home + '_' + tp.slice(3) + '_empty.webp' || t.eq !== b0.eq) fail.push(`${tag2} a try-on swaps the plate and writes nothing: ${JSON.stringify(t)}`);
    if (pe.length) fail.push(`${tag2} page errors ${pe.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 400));
  if (fail.length) { console.log('pack-homes: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('pack-homes: PASS');
})();
