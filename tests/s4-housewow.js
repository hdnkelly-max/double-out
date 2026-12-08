// S4 house payoff (Experience, tc/s4housewow.js, ?s4=1). usage: node tests/s4-housewow.js [dir]   (~40 s)
//  A. An inside repair: the shine, sparkles, the FIXED badge with the job's name and −price over the room; the game's own result returned
//  unchanged.  B. An item buy: INSTALLED + the item's name.  C. A refused buy (short of money): nothing.  D. Over the level-up: nothing (no stacking).
//  E. Reduced motion: the badge, no wipe.  F. ?s4=0: off.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, rm) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600);
    if (flag === '1') { await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true; career().bank = 5000;
      document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('home'); });
      await p.waitForFunction(() => window.TOPS_HOME && TOPS_HOME.__s4hw, null, { timeout: 20000 }); await p.waitForTimeout(1500); }
    return { ctx, p }; };
  const st = p => p.evaluate(() => { const w = document.querySelector('#rbApp .s4hh-room .s4w'); return w ? { bd: w.querySelector('.bd').innerText.replace(/\n/g, ' '), pr: (w.querySelector('.pr') || {}).textContent || '', sh: !!w.querySelector('.sh') && getComputedStyle(w.querySelector('.sh')).display !== 'none', sp: w.querySelectorAll('.sp').length, gold: w.classList.contains('gold'), sm: w.classList.contains('sm') } : null; });
  { const { ctx, p } = await open('1');
    // A
    out.Ar = await p.evaluate(() => { const c = career(), j = TOPS_HOME.repairs(c).find(x => x.canBuy); if (!j) return { none: true }; const b0 = c.bank, r = TOPS_HOME.repair(c, j.id, {}); return { n: j.n, price: j.price, ok: r.ok, charged: r.charged, paid: b0 - c.bank }; });
    if (out.Ar.none) fail.push('A no repair to test with'); else { if (!out.Ar.ok || out.Ar.paid !== out.Ar.price) fail.push('A the game result must be unchanged ' + JSON.stringify(out.Ar));
      await p.waitForTimeout(500); const s = out.A = await st(p); if (!s || !new RegExp('fixed|done up', 'i').test(s.bd) || s.bd.toLowerCase().indexOf(out.Ar.n.toLowerCase()) < 0 || s.pr !== '−$' + out.Ar.price.toLocaleString('en-NZ') || !s.sh || s.sp < 3 || !s.sm) fail.push('A the payoff over the room (a $10 fix on a $5,000 bank: the small one) ' + JSON.stringify(s)); }
    await p.waitForTimeout(2600); if (await st(p)) fail.push('A it should clear itself');
    // B
    out.Br = await p.evaluate(() => { const c = career(), I = TOPS_HOMEITEMS, it = I.ITEMS.find(x => x.price > 0 && !x.comes && !x.reward && I.hasArt(x.id) && (x.minStage || 0) <= TOPS_HOMEITEMS.stateOf(c).tier && !(I.stateOf(c).owned || []).includes(x.id)); if (!it) return { none: true };
      const r = TOPS_HOME.buyCosmetic(c, it.id, { fix: true }); return { n: it.name || it.n, ok: r.ok, charged: r.charged, why: r.why }; });
    if (out.Br.none || !out.Br.ok) fail.push('B no buyable item ' + JSON.stringify(out.Br)); else { await p.waitForTimeout(500); const s = out.B = await st(p);
      if (!s || !/installed/i.test(s.bd) || s.bd.toLowerCase().indexOf(String(out.Br.n).toLowerCase()) < 0) fail.push('B INSTALLED + the item ' + JSON.stringify(s)); }
    await p.waitForTimeout(2600);
    // C
    out.C = await p.evaluate(() => { const c = career(); c.bank = 0; const j = TOPS_HOME.repairs(c).find(x => !x.done && !x.needs); return j ? TOPS_HOME.repair(c, j.id, {}).ok : null; }); await p.waitForTimeout(500);
    if (out.C !== false || await st(p)) fail.push('C a refused fix: nothing ' + out.C);
    // D
    await p.evaluate(() => { career().bank = 5000; const d = document.createElement('div'); d.id = 's4Lvl'; document.body.appendChild(d); const j = TOPS_HOME.repairs(career()).find(x => x.canBuy); if (j) TOPS_HOME.repair(career(), j.id, {}); }); await p.waitForTimeout(500);
    if (await st(p)) fail.push('D not over the level-up'); await p.evaluate(() => document.getElementById('s4Lvl').remove());
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await open('1', true); await p.evaluate(() => { const j = TOPS_HOME.repairs(career()).find(x => x.canBuy); if (j) TOPS_HOME.repair(career(), j.id, {}); }); await p.waitForTimeout(400); const s = out.E = await st(p);
    if (!s || s.sh) fail.push('E reduced motion: the badge, no wipe ' + JSON.stringify(s)); await ctx.close(); }
  { const { ctx, p } = await open('0'); if (await p.evaluate(() => !!window.TOPS_S4HOUSEWOW)) fail.push('F ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-housewow FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1200)); process.exit(1); }
  console.log('s4-housewow PASS ' + JSON.stringify(out).slice(0, 600));
})();
