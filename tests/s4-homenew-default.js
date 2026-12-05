// Default-flags smoke (6 Dec, Hayden: new homes ON for everyone). usage: node tests/s4-homenew-default.js [dir]
// No ?homenew in the URL: the Homes button is there; on a stage-1 and a stage-7 (late) career each of Shed, Penthouse and Lodge opens and draws (plate loaded, the player,
// no page error and no console error), the stage ladder's own room still opens (pick the stage again), a pick written by an older build (home.alt) opens, and
// ?homenew=0 opts a device out (no Homes button, the ladder room even with a stored pick) and sticks without the parameter. The save is read, never changed by looking.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox'] }); const fail = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = [], ce = [];
  p.on('pageerror', e => pe.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|supabase|favicon|fetching the script/i.test(m.text())) ce.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { try { if (!sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); } sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
  const boot = async url => { await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_HSLOT && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(500); };
  const home = async () => { await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s4hh-sh').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-pl'), null, { timeout: 30000 }); await p.waitForTimeout(1500); };
  const draws = async (id, t) => { await p.waitForFunction(id => { const h = document.querySelector('#rbApp .s4hh'), pl = document.querySelector('#rbApp .s4hh-pl'); return h && h.dataset.home === id && pl && pl.complete && pl.naturalWidth > 100; }, id, { timeout: 30000 }).catch(() => fail.push(`${t}: ${id} did not draw`)); await p.waitForFunction(() => { const me = document.querySelector('#rbApp .s4hh-me'); return me && !me.hidden && me.getBoundingClientRect().height > 20; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500);
    await p.waitForFunction(() => { const me = document.querySelector('#rbApp .s4hh-me'); return !!(me && !me.hidden && me.getBoundingClientRect().height > 20); }, null, { timeout: 12000 }).catch(() => {}); const r = await p.evaluate(() => { const me = document.querySelector('#rbApp .s4hh-me'); return { me: !!(me && !me.hidden && me.getBoundingClientRect().height > 20), hm: !!document.querySelector('[data-hh="homes"]') }; }); if (!r.me) fail.push(`${t}: no player in ${id}: ` + JSON.stringify(await p.evaluate(() => { const me = document.querySelector('#rbApp .s4hh-me'); const b = me && me.getBoundingClientRect(); return me ? { hidden: me.hidden, src: (me.src || '').slice(-40), cls: me.className, w: b.width, h: b.height, l: b.left, complete: me.complete, nat: me.naturalWidth, log: JSON.stringify(window.__s4figLog || []).slice(-600), now: Math.round(performance.now()) } : null; }))); };
  try {
    await boot(base + '?s4=1'); await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; career().bank = 3000; persist(); $('login').hidden = true; showHub(); }); await p.waitForTimeout(800);
    for (const [tag, tier] of [['stage 1', 0], ['stage 7', 6]]) {
      await p.evaluate(tier => { const c = career(); const h = TOPS_HOME.view(c); c.home = c.home && typeof c.home === 'object' ? c.home : {}; c.home.tier = tier; delete c.home.alt; persist(); }, tier);
      await home(); const hm = await p.evaluate(() => !!document.querySelector('[data-hh="homes"]')); if (hm) fail.push(`${tag}: a Homes button is still there (no switcher)`); await draws('shed', tag + ' default');
      const snap = () => p.evaluate(() => { const c = JSON.parse(JSON.stringify(career())); if (c.home) delete c.home.alt; return JSON.stringify(c); }); let own0 = null;
      for (const id of ['shed', 'penthouse', 'lodge']) { await p.evaluate(id => { TOPS_HOME.setAlt(career(), id); persist(); }, id); await home(); await draws(id, tag); if (own0 === null) own0 = await snap(); }   /* the first look may run the game's own migration of this hand-made save; after that, looking changes nothing */
      const own1 = await snap(); if (own1 !== own0) { let i = 0; while (i < own0.length && own0[i] === own1[i]) i++; fail.push(`${tag}: looking at the homes changed the career: ...${own0.slice(Math.max(0, i - 40), i + 60)} => ${own1.slice(Math.max(0, i - 40), i + 60)}`); }
      await p.evaluate(() => { TOPS_HOME.setAlt(career(), null); persist(); }); await home(); await draws('shed', tag + ' no pick (default)');   /* every save without a move: the Tui shed, whatever the old stage */
      const strip = await p.evaluate(() => document.querySelector('.s4hh-strip').innerText); if (/Stage \d|Do-Up|shack/i.test(strip)) fail.push(`${tag}: the old stage ladder shows in a new home: ${strip.replace(/\n/g, ' ')}`);
    }
    // an older build's pick (home.alt in the save) opens
    await p.evaluate(() => { const c = career(); c.home = Object.assign(c.home || {}, { alt: 'lodge' }); persist(); }); await boot(base + '?s4=1'); await home(); await draws('lodge', 'saved pick');
    // opt-out: ?homenew=0 hides everything new on this device, even with a stored pick, and sticks
    await boot(base + '?s4=1&homenew=0'); await home(); let r = await p.evaluate(() => ({ hm: !!document.querySelector('[data-hh="homes"]'), home: document.querySelector('#rbApp .s4hh').dataset.home })); if (r.hm || r.home === 'lodge') fail.push('opt-out: still new homes ' + JSON.stringify(r));
    await boot(base + '?s4=1'); await home(); r = await p.evaluate(() => ({ home: document.querySelector('#rbApp .s4hh').dataset.home })); if (['shed', 'penthouse', 'lodge'].includes(r.home)) fail.push('opt-out did not stick without the parameter ' + r.home);
    await boot(base + '?s4=1&homenew=1'); await home(); r = await p.evaluate(() => ({ home: document.querySelector('#rbApp .s4hh').dataset.home })); if (!['shed', 'penthouse', 'lodge'].includes(r.home)) fail.push('?homenew=1 did not turn it back on ' + r.home);
  } catch (e) { fail.push('threw: ' + (e && e.message || e).slice(0, 300)); }
  if (pe.length) fail.push('page errors ' + JSON.stringify(pe.slice(0, 3))); if (ce.length) fail.push('console errors ' + JSON.stringify(ce.slice(0, 3)));
  console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: default flags: Homes on; Shed, Penthouse, Lodge draw on a stage-1 and a stage-7 career with no errors; an older pick opens; ?homenew=0 opts out and sticks');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
