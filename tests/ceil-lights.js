// CEILING LIGHTS (Penthouse CZ2): the clip rail hangs from the soffit on the stock plate and from the top edge in a pack; it replaces the pack default light; fan and pendant stay held off the shelf until Lodge and Shed can draw them; a try-on writes nothing. usage: node tests/ceil-lights.js [dir]  (SHOTS=<folder>)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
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
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); c.bank = 90000; c.home = c.home || {}; c.home.tier = 3; c.home.stage = 3; c.level = 3; TOPS_HOME.setAlt(c, 'penthouse'); persist(); $('login').hidden = true; showHub(); });
    await p.waitForTimeout(800);
    const open = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForSelector('#rbApp .s4hh-pl', { timeout: 30000 }); await p.waitForTimeout(2200); };
    const S = async () => { await p.waitForFunction(() => { const f = document.querySelector('#rbApp .s4hh-me'); return f && !f.hidden && f.getBoundingClientRect().height > 20 && f.getBoundingClientRect().width > 20; }, null, { timeout: 30000 }).catch(() => {}); return S0(); }; const S0 = () => p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), pl = st.querySelector('.s4hh-pl'), r = e => { const q = e.getBoundingClientRect(), s = st.getBoundingClientRect(); return [Math.round(q.left - s.left), Math.round(q.top - s.top), Math.round(q.width), Math.round(q.height)]; };
      const sp = [...st.querySelectorAll('.s4cz2-l .s4cz2-i')].map(i => i.dataset.sp), board = st.querySelector('.s4hh-board, [data-hh="board"]'), me = st.querySelector('.s4hh-me');
      return { plate: (pl.getAttribute('src') || '').split('/').pop(), sp, taps: [...st.querySelectorAll('[data-hh]')].map(e => e.dataset.hh).sort().join(','), tapR: [...st.querySelectorAll('[data-hh]')].map(e => e.dataset.hh + ':' + r(e).join('/')).sort().join(' '), cab: st.querySelectorAll('.s4cab-b').length, me: me ? r(me) : null, eq: JSON.stringify(career().home.equipped), art: [...(TOPS_HOMEITEMS.artSet ? TOPS_HOMEITEMS.artSet() : [])].join() }; });
    await open(); const a = out[tag + 'base'] = await S(); if (a.sp.length) fail.push(`${tag} stock room draws no ceiling sprite: ${a.sp}`);
    // enabled ids: clip, fan and pendant stay held off the shelf
    const en = await p.evaluate(() => { const g = id => { const x = TOPS_HOMEITEMS.ITEMS.find(y => y.id === id); return x ? TOPS_HOMEITEMS.homecat().find(y => y.id === id).enabled : null; }; return { clip: g('ce_clip'), fan: g('ce_fan'), pend: g('ce_pend'), midl: g('mp_light_midnight') }; });
    if (en.clip === true) fail.push(`${tag} ce_clip stays held: ${JSON.stringify(en)}`); if (en.fan === true || en.pend === true) fail.push(`${tag} fan and pendant stay held: ${JSON.stringify(en)}`); if (en.midl !== true) fail.push(`${tag} the Midnight light part is enabled: ${JSON.stringify(en)}`);
    const put = async (ce, pack) => { await p.evaluate(([ce, pack]) => { const c = career(); c.home.owned = [ce].concat(pack ? ['pk_midnight', 'mp_rug_midnight', 'mp_oche_midnight', 'mp_light_midnight'] : []); c.home.equipped = pack ? { plate: 'pk_midnight', ceil: ce } : { ceil: ce }; persist(); }, [ce, pack]); await open(); return S(); };
    const c1 = out[tag + 'clip'] = await put('ce_clip', 0); if (SH) await p.screenshot({ path: `${SH}/cl_${tag}_clip.png` });
    if (!c1.sp.includes('ce_clip')) fail.push(`${tag} the equipped clip rail draws on the stock plate: ${c1.sp}`);
    const geo = await p.evaluate(() => { const st = document.querySelector('#rbApp .s4hh-stage'), i = st.querySelector('.s4cz2-i[data-sp="ce_clip"]'), s = st.getBoundingClientRect(), r = i.getBoundingClientRect(); return { top: (r.top - s.top) / s.height, left: (r.left - s.left) / s.width, w: r.width / s.width, ok: i.complete && i.naturalWidth > 0 }; });
    if (!geo.ok || Math.abs(geo.w - .14) > .01 || geo.top < .15 || geo.top > .25) fail.push(`${tag} the clip rail hangs from the soffit: ${JSON.stringify(geo)}`);
    const c2 = out[tag + 'packclip'] = await put('ce_clip', 1); if (SH) await p.screenshot({ path: `${SH}/cl_${tag}_packclip.png` });
    if (!c2.sp.includes('ce_clip_k') || c2.sp.includes('mp_light_midnight')) fail.push(`${tag} in a pack the clip rail replaces the default light and hangs from the top: ${c2.sp}`);
    const c3 = out[tag + 'packdefault'] = await put(null, 1); if (!c3.sp.includes('mp_light_midnight')) fail.push(`${tag} a pack with no ceiling light equipped keeps its own: ${c3.sp}`);
    // preview of a held fan draws through the same path (the renderer is ready, only the shelf is held)
    await p.evaluate(() => { const c = career(); c.home.equipped = {}; c.home.owned = []; persist(); }); await open();
    await p.evaluate(() => TOPS_CZ2.redraw(document.querySelector('#rbApp .s4hh-stage'), { slot: 'ceil', id: 'ce_fan' })); await p.waitForTimeout(1200); const f = out[tag + 'fan'] = await S(); if (SH) await p.screenshot({ path: `${SH}/cl_${tag}_fan.png` });
    if (!f.sp.includes('ce_fan')) fail.push(`${tag} the fan previews: ${f.sp}`);
    if (f.eq !== a.eq) fail.push(`${tag} a try-on writes nothing`);
    if (pe.length) fail.push(`${tag} page errors ${pe.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(JSON.stringify(out).slice(0, 500));
  if (fail.length) { console.log('ceil-lights: FAIL\n' + fail.join('\n')); process.exit(1); } console.log('ceil-lights: PASS');
})();
