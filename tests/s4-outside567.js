// (Season 5: this is the old house, drawn only with ?look=0) THE OUTSIDE VIEW, houses 5-7 (Career; tc/s4outside.js on Director's exterior_stage5..7, 'baked'). One page, 390x844, ?s4=1. Hard cap 150 s.
//  - Lifestyle, Beach, Mansion: the hub's Outside picture is the composite (run-down at move-in), "Fix up outside 0/4", 4 outside jobs
//  - each job swaps its own region: rundown, one fixed, all fixed all differ; the shared gate region stays run-down until BOTH its jobs are done
//  - a fix through the sheet charges the job once and the picture changes; no page errors
// usage: node tests/s4-outside567.js [dir] [shotdir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'), shots = process.argv[3] || null;
(async () => {
  if (!/TOPS_S4OUT/.test(fs.readFileSync(path.join(dir, 'double-out.html'), 'utf8'))) { console.log('SKIP s4-outside567: not in this build'); process.exit(0); }
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 400)); };
  const kill = setTimeout(() => { console.log('FAIL s4-outside567: over 150 s'); process.exit(1); }, 150000);
  const mk = async (qs) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.pe = []; p.on('pageerror', e => p.pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 120000 }); await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 120000 }); await p.waitForTimeout(800); return p; };
  const home = async (p, o) => { await p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); const c = career(), k = c.circuit; Object.assign(k, o.k || {}); c.bank = o.bank; if (o.tier != null) c.home = { tier: o.tier }; save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }, o);
    await p.waitForTimeout(900); await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh'), null, { timeout: 20000 }); await p.waitForTimeout(400); };
  try {
    const p = await mk('?s4=1&look=0');
    for (const [t, sid] of [[4, 'lifestyle'], [5, 'beach'], [6, 'mansion']]) {
      await home(p, { bank: 999999, tier: t });   // a fresh move-in: the repair list is pending until the art is known (as buyHome leaves it)
      await p.evaluate(sid => { career().home.repair = { [sid]: { pending: 1, done: [] } }; persist(); TOPS_RB.open('home'); }, sid); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh'), null, { timeout: 20000 }); await p.waitForTimeout(400);
      await p.evaluate(() => { const b = document.querySelector('#rbApp .s4hh-strip [data-hh="ext"]'); if (b && !document.querySelector('#rbApp .s4hh-room.out')) b.click(); });   // the hub remembers the Outside view
      await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-room.out .s4hh-pl[data-ext]') && document.querySelector('#rbApp .s4xo-btn'), null, { timeout: 30000 });
      const s0 = await p.evaluate(() => ({ tier: TOPS_HOME.view(career()).tier, src: document.querySelector('#rbApp .s4hh-room.out .s4hh-pl').src.slice(0, 30), btn: document.querySelector('#rbApp .s4xo-btn').innerText.trim(), jobs: TOPS_HOME.repairs(career(), { view: 'ext' }).map(j => j.id) }));
      ok(s0.tier === t && /^data:image\/jpeg/.test(s0.src) && /0\/4/.test(s0.btn) && s0.jobs.length === 4, sid + ': the composite, Fix up outside 0/4', s0);
      if (shots) await p.screenshot({ path: path.join(shots, 'out_' + sid + '_before.png') });
      const L = await p.evaluate(t => { const S = TOPS_S4OUT.man(t), ids = S.jobs.map(j => j.id), sz = set => TOPS_S4OUT.render(t, new Set(set), {}).then(c => c.toDataURL('image/jpeg', .6));
        const sh = S.shared[0].ids, one = sh[0]; return Promise.all([sz([]), sz([one]), sz(sh.slice()), sz(ids), sz(ids.filter(i => i !== sh[1]))]).then(u => ({ ids, sh, u: u.map(x => x.length), same: [u[0] === u[1], u[1] === u[2], u[2] === u[3], u[3] === u[4]] })); }, t);
      ok(!L.same[0] && !L.same[2], sid + ': rundown, one fixed and all fixed differ', L);
      ok(!L.same[3], sid + ': the shared gate stays run-down while one of its jobs is undone', L);
      const b0 = await p.evaluate(() => career().bank); await p.evaluate(() => document.querySelector('#rbApp .s4xo-btn').click()); await p.waitForSelector('#rbApp .s4xo-sh [data-xfix]', { timeout: 5000 });
      const id = await p.evaluate(() => { const b = document.querySelector('#rbApp .s4xo-sh [data-xfix]'); b.click(); return b.dataset.xfix; }); await p.waitForTimeout(1200);
      const s1 = await p.evaluate(id => ({ bank: career().bank, price: TOPS_HOME.repairs(career(), { view: 'ext' }).find(x => x.id === id).price, done: TOPS_HOME.repairs(career(), { view: 'ext' }).find(x => x.id === id).done }), id);
      ok(s1.done && b0 - s1.bank === s1.price, sid + ': Fix charges the job once', { id, b0, s1 });
      if (shots) { await p.evaluate(() => { const c = career(); TOPS_HOME.repairs(c, { view: 'ext' }).forEach(x => TOPS_HOME.repair(c, x.id, {})); const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); TOPS_S4OUT.paint(); }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(shots, 'out_' + sid + '_all.png') }); }
      await p.evaluate(() => { const x = document.querySelector('#rbApp .s4xo-sh [data-x]'); if (x) x.click(); }); }
    ok(!p.pe.length, 'no page errors (?s4=1)', p.pe);
  } catch (e) { f.push('threw ' + e.message); }
  clearTimeout(kill); await b.close(); srv.close(); console.log(f.length ? 'FAIL s4-outside567\n - ' + f.join('\n - ') : 'PASS s4-outside567'); process.exit(f.length ? 1 : 0);
})();
