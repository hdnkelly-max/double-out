// Hayden's 4.98 bug 3: signed with Shot ("Zen Jutsu on us") and the set stayed locked to level 25. S4: a sponsor's set is handed over at once, free,
// shown as owned (not for sale) in the shop, backfilled for a save already signed (reserved), not equipped for you; the offer text says it is on us.
// ?s4=0 keeps the old level gate. usage: node tests/s4-sponsor-gift.js [dir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const run = async (qs, key) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + qs, { timeout: 180000 });
    await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.TOPS_GATE && window.TOPS_v12Res, null, { timeout: 240000 });
    const r = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); const c = career(); c.tier = 1; $('login').hidden = true;
      save.sponsor = 'shot'; save.owned = ['assassin']; save.barrel = 'assassin'; save.v12res = { zen: 'shot' }; try { C3.V3().lv = 10; } catch (e) {} persist();   // Hayden's save at 16:06
      showShop('barrel'); return new Promise(res => setTimeout(() => { const zen = [...document.querySelectorAll('#shopList .opt')].find(e => /Zen Jutsu/.test(e.textContent));
        res({ owned: save.owned.slice(), barrel: save.barrel, res: save.v12res, zen: zen ? zen.textContent.replace(/\s+/g, ' ').trim() : null, buy: zen ? !!zen.querySelector('.v12buy') : null, locked: zen ? zen.classList.contains('v12lock') : null, line: ((SPONSORS.find(s => s.id === 'shot') || { lines: [] }).lines[1] || ''), once: save.owned.filter(x => x === 'zen').length }); }, 900)); });
    if (pe.length) fail.push(key + ' page errors ' + pe.slice(0, 2).join(' | ')); await ctx.close(); return r; };
  const on = out.on = await run('?s3=1&s4=1', 'on');
  if (!on.owned.includes('zen') || on.once !== 1 || on.barrel !== 'assassin' || on.buy || on.locked || !/Owned|yours, free/.test(on.zen || '') || Object.keys(on.res).length) fail.push('s4: Zen handed over, owned once, not equipped, not for sale ' + JSON.stringify(on));
  const off = out.off = await run('?s3=1&s4=0', 'off');
  if (off.owned.includes('zen') || !off.locked) fail.push('s4=0 keeps the level gate ' + JSON.stringify(off));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: S4 hands a signed sponsor\'s set over free (owned, not equipped, not for sale, once); ?s4=0 keeps the level 25 gate');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
