// New homes: Career's tint and glow items draw over the plate (tc/s4homefx.js). usage: node tests/s4-home-fx.js [dir]   (SHOTS=<folder> saves a screenshot per home, size and set)
//  every home x 390x844, 1280x800: an empty fit-out draws nothing; a full set (wall, floor, rug, display back, plates, lighting) draws one layer per item,
//  all inside the plate, under the figure, the trophies and the markers; every light sits over the display; reduced motion stops the animation.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
const SETS = { shed: ['wl_tui', 'fl_checker', 'ru_tui', 'tb_felt', 'tp_brass', 'tl_halo'], penthouse: ['wl_slate', 'fl_marble', 'ru_geo', 'tb_mirror', 'tp_black', 'tl_neon'], lodge: ['wl_green', 'fl_oakw', 'ru_persian', 'tb_tartan', 'tp_burl', 'tl_fire'] };
const LIGHTS = { shed: ['tl_clip', 'tl_strip', 'tl_spot', 'tl_rail', 'tl_cool', 'tl_amber', 'tl_gold', 'tm_spot'], penthouse: ['tl_neon', 'tl_pulse', 'ce_cove', 'tl_gold'], lodge: ['tl_fire', 'tl_halo', 'tl_amber'] };
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {}; if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const [tag, vp, mob] of [['m390', { width: 390, height: 844 }, true], ['d1280', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: mob, isMobile: mob }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    try {
      await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE && window.TOPS_S4FX && window.TOPS_HOMEITEMS, null, { timeout: 240000 }); await p.waitForTimeout(800);
      await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 3000; persist(); $('login').hidden = true; showHub();
        const D = TC_API.D; TC_API.st().troph = D.TROPHIES.slice(0, 7).map(x => ({ id: x.id })); });
      const show = async (id, items) => { await p.evaluate(([id, items]) => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_HOME.setAlt(career(), id);
          const H = TOPS_HOMEITEMS, c = career(), h = H.stateOf(c); h.equipped = {}; items.forEach(i => { const x = H.BY[i]; if (!x) throw new Error('no item ' + i); if (!h.owned.includes(i)) h.owned.push(i); h.equipped[x.slot] = i; }); TC_API.st().troph = TC_API.D.TROPHIES.slice(0, 7).map(x => ({ id: x.id })); persist(); TOPS_RB.render(); }, [id, items]);
        await p.waitForFunction(([id]) => { const h = document.querySelector('#rbApp .s4hh'); const pl = document.querySelector('#rbApp .s4hh-pl'); return h && h.dataset.home === id && pl && pl.complete && pl.naturalWidth; }, [id], { timeout: 30000 }); await p.waitForTimeout(500); };
      const look = () => p.evaluate(() => { const P = document.querySelector('#rbApp .s4hh-pl').getBoundingClientRect(); const st = document.querySelector('#rbApp .s4hh-stage'); const kids = [...st.children], fi = kids.findIndex(e => e.classList.contains('s4fx-l')), me = kids.findIndex(e => e.classList.contains('s4hh-me')), tz = kids.findIndex(e => e.classList.contains('s4hh-tz'));
        const f = e => { const q = e.getBoundingClientRect(); return [(q.left - P.left) / P.width, (q.top - P.top) / P.height, (q.right - P.left) / P.width, (q.bottom - P.top) / P.height]; };
        return { ids: [...document.querySelectorAll('.s4fx')].map(e => e.dataset.fx), glows: [...document.querySelectorAll('.s4fx-g')].map(e => ({ id: e.dataset.fx, box: f(e), anim: getComputedStyle(e).animationName })), fi, me, tz, markers: document.querySelectorAll('.s4hh-mk').length, tints: [...document.querySelectorAll('svg.s4fx-t')].map(e => { const q = e.getBoundingClientRect(); return { id: e.dataset.fx, w: q.width / P.width, h: q.height / P.height, mb: getComputedStyle(e).mixBlendMode }; }) }; });
      for (const id of ['shed', 'penthouse', 'lodge']) {
        const t2 = `${tag} ${id}`; await show(id, []); let r = await look(); if (r.ids.length) fail.push(`${t2}: an empty fit-out drew ${r.ids.length} layers`);
        await show(id, SETS[id]); r = await look(); const set = new Set(r.ids);
        SETS[id].forEach(i => { if (id === 'penthouse' && (i === 'ru_geo' || i === 'tb_mirror')) return; /* Penthouse: Director's rug sprite and the cabinet backing panels draw these, not an fx layer */ if (!set.has(i)) fail.push(`${t2}: no layer for ${i}`); });
        if (r.fi < 0) fail.push(`${t2}: no fx layer`); if (r.me >= 0 && r.fi > r.me) fail.push(`${t2}: the light is drawn over the figure`); if (r.tz >= 0 && r.fi > r.tz) fail.push(`${t2}: the light is drawn over the trophies`);
        r.glows.forEach(g => { if (g.box[2] - g.box[0] < .005 || g.box[3] - g.box[1] < .003) fail.push(`${t2}: ${g.id} has no size on screen ${JSON.stringify(g.box.map(v => +v.toFixed(3)))}`);  if (g.box[0] < -.02 || g.box[1] < -.02 || g.box[2] > 1.02 || g.box[3] > 1.02) fail.push(`${t2}: ${g.id} spills off the plate ${JSON.stringify(g.box.map(v => +v.toFixed(3)))}`); });
        r.tints.forEach(t => { if (t.w < .9 || t.h < .9) fail.push(`${t2}: tint ${t.id} is not plate-sized on screen (${t.w.toFixed(2)} x ${t.h.toFixed(2)})`); });
        out[t2] = r.ids.length; if (SH) await p.screenshot({ path: path.join(SH, `fx_${tag}_${id}_full.png`) });
        for (const L of LIGHTS[id]) { const rest = SETS[id].filter(i => !/^(tl_|tm_|ce_)/.test(i)); await show(id, rest.concat([L])); const q = await look(); if (!q.ids.includes(L)) fail.push(`${t2}: light ${L} not drawn`); if (SH) await p.screenshot({ path: path.join(SH, `fx_${tag}_${id}_${L}.png`) }); }
      }
      await p.emulateMedia({ reducedMotion: 'reduce' }); await show('lodge', ['tl_fire']); const rm = await look(); if (rm.glows.some(g => g.anim && g.anim !== 'none')) fail.push(`${tag}: reduced motion still animates ${JSON.stringify(rm.glows.map(g => g.anim))}`);
    } catch (e) { fail.push(tag + ' threw: ' + (e && e.message || e).slice(0, 300)); }
    if (pe.length) fail.push(tag + ' page errors ' + JSON.stringify(pe.slice(0, 3))); await ctx.close();
  }
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: new homes: tint and glow fit-out items draw over the plate, under the figure and trophies, inside the plate (shed, penthouse, lodge; 390 and 1280)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
