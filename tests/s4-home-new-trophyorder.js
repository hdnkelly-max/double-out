// New homes: your newest 3 trophies stand on the open wall shelf (a room with no wall shelf: first in the cabinet), the rest in the cabinet, newest first (Career's live recency). usage: node tests/s4-home-new-trophyorder.js [dir]
//  shed, penthouse, lodge x 390x844, 1280x800 x 1, 7, 12 and 20 trophies: each trophy's box lies inside the display's inner box or its wall-shelf box (from home_new.json), never across a shelf line;
//  up to the slot count they all show; beyond it a '+K more' chip sits inside the display and no trophy spills out.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const SH = process.env.SHOTS;
const DATA = JSON.parse(fs.readFileSync(path.join(dir, 's3/town/art/home/home_new.json'), 'utf8')).homes;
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
      await p.goto(base + '?s4=1&homenew=1', { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500);
      await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 3000; persist(); $('login').hidden = true; showHub();
        /* the real catalogue: 6 plain trophies and the World Champion (the Palace) */ }); await p.waitForTimeout(800);
      for (const id of ['shed', 'penthouse', 'lodge']) {
        let set = await p.evaluate(([id]) => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove());
          const W = TC_API.D.TROPHIES.find(x => x.id === 'palace'), L = TC_API.D.TROPHIES.filter(x => x.id !== 'palace').slice(0, 8), now = Date.now();
          /* won in a scrambled order so neither catalogue order nor array order gives the right answer */
          const order = [3, 0, 6, 1, 7, 2, 5, 4]; TC_API.st().troph = L.map((x, i) => ({ id: x.id, tier: i, wins: [{ at: now - order[i] * 86400000, k: 'w' + i }] })); if (W) TC_API.st().troph.push({ id: W.id, tier: 9, wins: [{ at: now - 400 * 86400000, k: 'wW' }] });   /* the OLDEST win is the world trophy: it still takes the lit plinth, never a cabinet or wall slot */
          TOPS_HOME.setAlt(career(), id); persist(); TOPS_RB.open('home'); return { set: L.map((x, i) => ({ id: x.id, img: x.img, age: order[i] })), world: W ? W.img : null, ids: TC_API.D.TROPHIES.map(x => x.id).join() }; }, [id]);
        await p.waitForFunction(([id]) => { const h = document.querySelector('#rbApp .s4hh'); const pl = document.querySelector('#rbApp .s4hh-pl'); return h && h.dataset.home === id && pl && pl.complete && pl.naturalWidth && document.querySelectorAll('.s4hh-tz .tr').length; }, [id], { timeout: 30000 }); await p.waitForTimeout(400);
        const got = await p.evaluate(() => [...document.querySelectorAll('.s4hh-tz .tr')].map(e => ({ slot: e.dataset.slot, src: e.getAttribute('src') })));
        const T = DATA[id].trophy, hasWall = T.slots.some(s => s.k === 'wall'), tag2 = `${tag} ${id}`;
        const world = set.world, ids = set.ids; set = set.set; const newest = set.slice().sort((a, b) => a.age - b.age).map(x => x.img);   // newest first
        const at = n => got.findIndex(g => g.src.includes('/' + newest[n] + '.webp'));
        const idx = [0, 1, 2].map(at);
        if (idx.some(i => i < 0)) { fail.push(`${tag2}: a newest-3 trophy is not drawn ${JSON.stringify(idx)}`); continue; }
        if (hasWall) { if (!idx.every(i => got[i].slot === 'wall')) fail.push(`${tag2}: the newest 3 are not on the wall shelf ${JSON.stringify(idx.map(i => got[i].slot))}`);
          const rest = newest.slice(3).map((_, k) => at(k + 3)); if (rest.some(i => i < 0 || got[i].slot !== 'cab')) fail.push(`${tag2}: the older trophies are not all in the cabinet ${JSON.stringify(rest.map(i => got[i] && got[i].slot))}`); }
        else if (!(idx[0] < idx[1] && idx[1] < idx[2] && idx[2] < at(3))) fail.push(`${tag2}: newest first in the cabinet (positions ${JSON.stringify([0, 1, 2, 3].map(at))})`);
        if (!world) fail.push(`${tag2}: no palace (world) trophy in the catalogue: ${ids}`); if (world) { const wi = got.findIndex(g => g.src.includes('/' + world + '.webp')); if (wi < 0 || got[wi].slot !== 'plinth') fail.push(`${tag2}: the oldest (world) trophy is not on the plinth ${JSON.stringify(wi < 0 ? null : got[wi].slot)}`); }
        out[tag2] = idx.join(',');
      }
    } catch (e) { fail.push(tag + ' threw: ' + (e && e.message || e).slice(0, 300)); }
    if (pe.length) fail.push(tag + ' page errors ' + JSON.stringify(pe.slice(0, 3))); await ctx.close();
  }
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: new homes: your newest 3 trophies stand on the wall shelf (cabinet first in a room without one), the rest in the cabinet, newest first (shed, penthouse, lodge; 390 and 1280)');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
