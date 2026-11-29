// Headless check of the Town prototype. Usage: node town-test.js <townDir> [fps]
const { chromium } = require('playwright');
const path = require('path');
const dir = path.resolve(process.argv[2]);
const THREE_LOCAL = '/tmp/hp/node_modules/three/build/three.min.js'; // r128, same file as the cdnjs URL
const wantFps = process.argv[3] === 'fps';
const shots = process.argv[3] === 'shots';

async function page(b, w, h, dsf) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, r => r.fulfill({ path: THREE_LOCAL, contentType: 'application/javascript' }));
  await p.goto('file://' + dir + '/index.html');
  await p.waitForFunction(() => window.TOWN && window.TOWN.PERF.log.length > 1, null, { timeout: 30000 });
  return { ctx, p, errs };
}
const st = p => p.evaluate(() => window.TOWN.state());
async function walkTo(p, id, timeout = 20000) {
  // tap the place's door trigger on screen; if it is off-screen, tap the building box or a point part-way there
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const s = await st(p);
    if (s.sheet === 'door:' + id) return true;
    if (!s.moving) {
      const tgt = await p.evaluate(id => { const P = window.TOWN.PLACES[id], pl = window.TOWN.player.position;
        const via = P.via && Math.hypot(pl.x - P.trig.x, pl.z - P.trig.z) > 3 ? P.via[0] : P.trig;
        const c = new THREE.Vector3(); P.b3.getCenter(c);
        for (const q of [[via.x, .3, via.z], [(P.door || via).x, 2, (P.door || via).z], [c.x, 1.2, c.z]]) { const sb = window.TOWN.screen(...q);
          if (sb.on && sb.y < innerHeight * .62 && sb.y > 90) return sb; } // tap the door spot or the building, like a player would
        let x = via.x, z = via.z;
        for (let f = 1; f > 0; f -= .1) { const px = pl.x + (x - pl.x) * f, pz = pl.z + (z - pl.z) * f, s = window.TOWN.screen(px, 0, pz);
          if (s.on && s.y < innerHeight * .8 && s.y > 90) return s; }
        return null; }, id);
      if (tgt) await p.touchscreen.tap(tgt.x, tgt.y);
    }
    await p.waitForTimeout(400);
  }
  return false;
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  for (const [w, h] of [[390, 844], [360, 780]]) {
    const { ctx, p, errs } = await page(b, w, h, shots ? 2 : 1);
    const out = { size: w + 'x' + h };
    const s0 = await st(p); out.calls = s0.calls; out.tris = s0.tris;
    // tap-to-walk on open ground
    const g = await p.evaluate(() => window.TOWN.screen(1.5, 0, 3));
    await p.touchscreen.tap(g.x, g.y); await p.waitForTimeout(250);
    const mv = await st(p); await p.waitForTimeout(2500); const s1 = await st(p);
    out.walk = { moving: mv.moving, from: [s0.x.toFixed(1), s0.z.toFixed(1)], to: [s1.x.toFixed(1), s1.z.toFixed(1)] };
    if (shots && w === 390) { await p.waitForTimeout(600); await p.screenshot({ path: dir + '/shot-1-street.png' }); }
    // each door
    out.doors = {};
    for (const id of ['pub', 'tab', 'dairy', 'chip', 'rsa', 'flat', 'arena']) {
      const ok = await walkTo(p, id);
      out.doors[id] = ok ? (await p.evaluate(() => document.querySelector('#card h2').textContent + ' | ' + document.querySelector('#card p').textContent)) : 'FAIL ' + JSON.stringify(await st(p));
      if (ok && id === 'pub') {
        if (shots && w === 390) { await p.waitForTimeout(500); await p.screenshot({ path: dir + '/shot-2-pub-door.png' }); }
        await p.click('[data-a=enter]'); await p.waitForTimeout(400);
        out.pubInside = await p.evaluate(() => [...document.querySelectorAll('#card .who b')].map(e => e.textContent).join('; '));
        if (shots && w === 390) { await p.waitForTimeout(300); await p.screenshot({ path: dir + '/shot-3-pub-inside.png' }); }
        await p.click('[data-a=challenge]'); await p.waitForTimeout(300);
        out.challenge = await p.evaluate(() => document.querySelector('#card h2').textContent + ' ' + document.querySelector('#card p').textContent);
        if (shots && w === 390) { await p.waitForTimeout(300); await p.screenshot({ path: dir + '/shot-4-match-start.png' }); }
        await p.click('[data-a=back]'); await p.waitForTimeout(200);
        await p.click('[data-a=money]'); await p.waitForTimeout(200);
        await p.click('[data-a=shake]'); await p.waitForTimeout(200);
        out.money = await p.evaluate(() => document.querySelector('#card h2').textContent);
        await p.click('[data-a=back]'); await p.waitForTimeout(200);
        await p.click('[data-a=leave]'); await p.waitForTimeout(300);
      } else if (ok && id === 'flat') {
        await p.click('[data-a=enter]'); await p.waitForTimeout(400);
        out.flat = await p.evaluate(() => document.querySelectorAll('.slot').length + ' slots, ' + document.querySelectorAll('.slot.lock').length + ' locked');
        if (shots && w === 390) { await p.waitForTimeout(300); await p.screenshot({ path: dir + '/shot-5-flat-trophies.png' }); }
        await p.click('[data-a=leave]'); await p.waitForTimeout(300);
      } else if (ok && ['tab', 'chip', 'rsa'].includes(id)) {
        await p.click('[data-a=enter]'); await p.waitForTimeout(300);
        await p.click('[data-a=leave]'); await p.waitForTimeout(300);
      } else if (ok) { await p.click('#card [data-a=close]'); await p.waitForTimeout(300); }
    }
    if (wantFps) {
      // walk back towards the pub while measuring
      await p.evaluate(() => { window.__f = 0; const c = () => { window.__f++; requestAnimationFrame(c); }; requestAnimationFrame(c); });
      const t0 = Date.now(); await p.evaluate(() => window.__f = 0);
      const g2 = await p.evaluate(() => window.TOWN.screen(0, 0, window.TOWN.player.position.z + 8));
      await p.touchscreen.tap(g2.x, Math.max(120, g2.y));
      await p.waitForTimeout(10000);
      const f = await p.evaluate(() => window.__f); out.fps10s = (f / ((Date.now() - t0) / 1000)).toFixed(1);
      // same 10 s with the GPU draw stubbed out, to split script cost from (software) raster cost
      await p.evaluate(() => { window.TOWN.R.render = () => {}; window.__f = 0; }); const t1 = Date.now(); await p.waitForTimeout(5000);
      out.fpsNoRender = ((await p.evaluate(() => window.__f)) / ((Date.now() - t1) / 1000)).toFixed(1);
    }
    out.errors = errs;
    console.log(JSON.stringify(out, null, 1));
    await ctx.close();
  }
  await b.close();
})();
