// WHOLE-ROOM PACK, Midnight Club (Penthouse): equipping the pack swaps the plate and draws its rug, oche platform and default ceiling light; the board, the trophy cabinet, the figure and every hotspot stay
// exactly where they were; the three parts are enabled (setArt); a try-on swaps plate and parts together and writes nothing. usage: node tests/pack-midnight.js [dir]  (PACK=gallery for Modern Gallery)  (SHOTS=<folder>)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const PK = process.env.PACK === 'players' ? { id: 'pk_players', pl: 'players_empty.webp', rug: 'pc_rug_players', oche: 'pc_oche_players', light: 'pc_light_players', wall: 'mp_wall_midnight', tag: 'players' } : process.env.PACK === 'gallery' ? { id: 'pk_gallery', pl: 'gallery_empty.webp', rug: 'mg_rug_gallery', oche: 'mg_oche_gallery', light: 'mg_light_gallery', wall: 'mg_wall_gallery', tag: 'gallery' } : { id: 'pk_midnight', pl: 'midnight_empty.webp', rug: 'mp_rug_midnight', oche: 'mp_oche_midnight', light: 'mp_light_midnight', wall: 'mp_wall_midnight', tag: 'midnight' };
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS || '';
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s4=1&homenew=1&cz2=1`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  for (const [W, Hh] of [[390, 844], [390, 600]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE && window.TOPS_CZ2, null, { timeout: 240000 }); await p.waitForTimeout(500);
    const tag = `${W}x${Hh}`;
    await p.evaluate(SHIRT => { save.authSeen = true; save.lessonDone = true; save.name = SHIRT ? 'Sam' : 'Hayden'; newCareer(); if (SHIRT) { save.look = Object.assign(save.look || {}, { shirt: SHIRT }); try { SP.shirt = SHIRT; } catch (e) {} } save.tcWelSeen = 1; const c = career(); c.bank = 90000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); persist(); $('login').hidden = true; showHub(); }, process.env.SHIRT || '');
    await p.waitForTimeout(800);
    const open = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForSelector('#rbApp .s4hh-pl', { timeout: 30000 }); await p.waitForTimeout(2200); };
    const S = async () => { await p.waitForFunction(() => { const f = document.querySelector('#rbApp .s4hh-me'); return f && !f.hidden && f.getBoundingClientRect().height > 20 && f.getBoundingClientRect().width > 20; }, null, { timeout: 30000 }).catch(() => {}); return S0(); }; const S0 = () => p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), pl = st.querySelector('.s4hh-pl'), r = e => { const q = e.getBoundingClientRect(), s = st.getBoundingClientRect(); return [Math.round(q.left - s.left), Math.round(q.top - s.top), Math.round(q.width), Math.round(q.height)]; };
      const sp = [...st.querySelectorAll('.s4cz2-l .s4cz2-i')].map(i => i.dataset.sp), board = st.querySelector('.s4hh-board, [data-hh="board"]'), me = st.querySelector('.s4hh-me');
      return { plate: (pl.getAttribute('src') || '').split('/').pop(), sp, taps: [...st.querySelectorAll('[data-hh]')].map(e => e.dataset.hh).sort().join(','), tapR: [...st.querySelectorAll('[data-hh]')].map(e => e.dataset.hh + ':' + r(e).join('/')).sort().join(' '), cab: st.querySelectorAll('.s4cab-b').length, me: me ? r(me) : null, eq: JSON.stringify(career().home.equipped), art: [...(TOPS_HOMEITEMS.artSet ? TOPS_HOMEITEMS.artSet() : [])].join() }; });
    await open(); const a = out[tag + 'base'] = await S(); if (SH) await p.screenshot({ path: `${SH}/pm_${tag}_base.png` });
    if (a.plate !== 'penthouse_empty.webp') fail.push(`${tag} base plate ${a.plate}`);
    // equip the pack: its id in the plate slot, its three parts in rug / oche
    await p.evaluate(k => { const c = career(); c.home.owned = (c.home.owned || []).concat([k.id, k.rug, k.oche, k.light]); c.home.equipped = Object.assign({}, c.home.equipped, { plate: k.id, rug: k.rug, oche: k.oche }); persist(); }, PK);
    await open(); const m = out[tag + PK.tag] = await S(); if (SH) await p.screenshot({ path: `${SH}/pm_${tag}_${PK.tag}${process.env.SHIRT ? 'S' : ''}.png` });
    if (m.plate !== PK.pl) fail.push(`${tag} the pack swaps the plate: ${m.plate}`);
    if (!m.sp.includes(PK.light) || !m.sp.includes(PK.rug) || !m.sp.includes(PK.wall)) fail.push(`${tag} the pack parts draw (board and frames, rug platform, ceiling light): ${m.sp}`);
    if (m.taps !== a.taps) fail.push(`${tag} every hotspot survives the new plate: ${a.taps} vs ${m.taps}`);
    if (m.tapR !== a.tapR) fail.push(`${tag} hotspots stay where they were:\n   ${a.tapR}\n   ${m.tapR}`);
    if (m.cab !== a.cab) fail.push(`${tag} the trophy cabinet still draws (${a.cab} vs ${m.cab})`);
    if (!m.me || m.me[3] < 20 || m.me[2] < 20) fail.push(`${tag} the figure is drawn on the pack plate`); else if (a.me && a.me[3] >= 20 && a.me[2] >= 20 && JSON.stringify(m.me) !== JSON.stringify(a.me)) fail.push(`${tag} the figure stays put ${JSON.stringify(a.me)} vs ${JSON.stringify(m.me)}`);
    // try-on of the pack on the legacy room (nothing equipped): plate and parts change together, nothing written
    await p.evaluate(() => { const c = career(); c.home.equipped = {}; c.home.owned = []; persist(); }); await open();
    const before = await S(); await p.evaluate(K => TOPS_CZ2.redraw(document.querySelector('#rbApp .s4hh-stage'), { slot: 'plate', id: K.id }), PK); await p.waitForTimeout(1200); const t = out[tag + 'tryon'] = await S(); if (SH) await p.screenshot({ path: `${SH}/pm_${tag}_tryon.png` });
    if (t.plate !== PK.pl || !t.sp.includes(PK.light) || !t.sp.includes(PK.rug) || t.eq !== before.eq) fail.push(`${tag} a try-on swaps plate and parts together and writes nothing: ${JSON.stringify(t)}`);
    await p.evaluate(() => TOPS_CZ2.redraw(document.querySelector('#rbApp .s4hh-stage'), null)); await p.waitForTimeout(900); const back = await S(); if (back.plate !== 'penthouse_empty.webp' || back.sp.length) fail.push(`${tag} leaving the try-on restores the room: ${JSON.stringify(back)}`);
    if (pe.length) fail.push(`${tag} page errors ${pe.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 600));
  if (fail.length) { console.log('pack-midnight: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('pack-midnight: PASS');
})();
