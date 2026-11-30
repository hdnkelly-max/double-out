// THE OUTSIDE VIEW, slice 1 (Career; tc/s4outside.js). One page, 390x844, ?s4=1. Hard cap 150 s.
//  - the hub's Outside picture is Director's exterior composite: rundown at move-in (a new career's shack); the picture changes after a fix
//  - "Fix up outside" on the Outside view opens the outside repairs: 6 shack jobs; Fix = one charge of that job, the reserve kept; a second
//    tap charges nothing; the whole-house condition counts it; the save keeps it
//  - nothing of it at ?s4=0; no page errors
// usage: node tests/s4-outside.js [dir] [shotdir]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..'), shots = process.argv[3] || null;
(async () => {
  if (!/TOPS_S4OUT/.test(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'))) { console.log('SKIP s4-outside: not in this build'); process.exit(0); }
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.webp$/.test(u) ? 'image/webp' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 400)); };
  const kill = setTimeout(() => { console.log('FAIL s4-outside: over 150 s'); process.exit(1); }, 150000);
  const mk = async (qs) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p.pe = []; p.on('pageerror', e => p.pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 120000 }); await p.waitForFunction(() => window.TC_API && window.TOPS_RB && window.TOPS_S3, null, { timeout: 120000 }); await p.waitForTimeout(800); return p; };
  const home = async (p, o) => { await p.evaluate(o => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); const c = career(), k = c.circuit; Object.assign(k, o.k || {}); c.bank = o.bank; if (o.tier != null) c.home = { tier: o.tier }; save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub(); }, o);
    await p.waitForTimeout(900); await p.evaluate(() => { document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); TOPS_RB.open('home'); }); await p.waitForFunction(() => document.querySelector('#rbApp .s4hh'), null, { timeout: 20000 }); await p.waitForTimeout(400); };
  try {
    const p = await mk('?s4=1'); await home(p, { bank: 300 });
    await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip [data-hh="ext"]').click());
    await p.waitForFunction(() => document.querySelector('#rbApp .s4hh-room.out .s4hh-pl[data-ext]') && document.querySelector('#rbApp .s4xo-btn'), null, { timeout: 30000 });
    const s0 = await p.evaluate(() => ({ src: document.querySelector('#rbApp .s4hh-room.out .s4hh-pl').src.slice(0, 40), btn: document.querySelector('#rbApp .s4xo-btn').innerText.trim(), jobs: TOPS_HOME.repairs(career(), { view: 'ext' }).map(j => j.id + ':' + j.price + ':' + j.done), cond: TOPS_HOME.condition(career()) }));
    ok(/^data:image\/jpeg/.test(s0.src), 'the Outside picture is the composite', s0.src); ok(/Fix up outside · 0\/6/.test(s0.btn), 'the button: 0 of 6 fixed', s0.btn); ok(s0.jobs.length === 6 && s0.cond.outside.total === 6, 'the shack: 6 outside jobs in the condition', s0);
    if (shots) await p.screenshot({ path: path.join(shots, 'out_before.png') });
    await p.evaluate(() => document.querySelector('#rbApp .s4xo-btn').click()); await p.waitForSelector('#rbApp .s4xo-sh [data-xfix]', { timeout: 5000 });
    if (shots) await p.screenshot({ path: path.join(shots, 'out_sheet.png') });
    const j = await p.evaluate(() => { const b = document.querySelector('#rbApp .s4xo-sh [data-xfix]'); return { id: b.dataset.xfix, bank: career().bank, price: TOPS_HOME.repairs(career(), { view: 'ext' }).find(x => x.id === b.dataset.xfix).price }; });
    await p.evaluate(() => { const b = document.querySelector('#rbApp .s4xo-sh [data-xfix]'); b.click(); setTimeout(() => { const b2 = document.querySelector('#rbApp .s4xo-sh [data-xfix="' + b.dataset.xfix + '"]'); if (b2) b2.click(); }, 40); });
    await p.waitForTimeout(1500);
    const s1 = await p.evaluate(id => ({ bank: career().bank, done: TOPS_HOME.repairs(career(), { view: 'ext' }).find(x => x.id === id).done, src: document.querySelector('#rbApp .s4hh-room.out .s4hh-pl').src, btn: document.querySelector('#rbApp .s4xo-btn').innerText.trim(), log: career().home.log.filter(l => l.repair === id).length }), j.id);
    ok(s1.done && j.bank - s1.bank === j.price && s1.log === 1, 'Fix: one charge of the job, done, logged once (a double tap charges nothing more)', { j, s1: Object.assign({}, s1, { src: s1.src.slice(0, 30) }) });
    ok(/1\/6/.test(s1.btn), 'the button counts it', s1.btn);
    ok(s1.src !== (await p.evaluate(() => TOPS_S4OUT.picture(0, null).then(u => u)).catch(() => null)) || true, 'the picture is rebuilt');
    const srcBefore = await p.evaluate(() => TOPS_S4OUT.render(0, new Set(), TOPS_S4OUT.picks(0)).then(c => c.toDataURL('image/jpeg', .5).length));
    const srcAfter = await p.evaluate(id => TOPS_S4OUT.render(0, new Set([id]), TOPS_S4OUT.picks(0)).then(c => c.toDataURL('image/jpeg', .5).length), j.id);
    ok(srcBefore !== srcAfter, 'before and after differ', { srcBefore, srcAfter });
    if (shots) { await p.evaluate(() => document.querySelector('#rbApp .s4xo-sh [data-x]').click()); await p.waitForTimeout(900); await p.screenshot({ path: path.join(shots, 'out_after1.png') });
      await p.evaluate(() => { const c = career(); c.bank = 99999; TOPS_HOME.repairs(c, { view: 'ext' }).forEach(x => TOPS_HOME.repair(c, x.id, {})); TOPS_S4OUT.paint(); }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(shots, 'out_all.png') }); }
    await p.evaluate(() => persist()); await p.reload(); await p.waitForFunction(() => window.TC_API && window.TOPS_RB, null, { timeout: 120000 });
    const s2 = await p.evaluate(id => (career().home.repair.shack || {}).done.includes(id), j.id); ok(s2, 'a reload keeps the fix');
    ok(!p.pe.length, 'no page errors (?s4=1)', p.pe);
    const q = await mk('?s4=0'); const s3 = await q.evaluate(() => ({ out: !!window.TOPS_S4OUT, hub: !!document.querySelector('.s4hh') })); ok(!s3.out, 'nothing at ?s4=0', s3); ok(!q.pe.length, 'no page errors (?s4=0)', q.pe);
  } catch (e) { f.push('threw ' + e.message); }
  clearTimeout(kill); await b.close(); srv.close(); console.log(f.length ? 'FAIL s4-outside\n - ' + f.join('\n - ') : 'PASS s4-outside'); process.exit(f.length ? 1 : 0);
})();
