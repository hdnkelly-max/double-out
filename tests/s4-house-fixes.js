// House bugs (Hayden, v5.03): A) an upgrade must not bring back repairs already done; B) the free cleanup voucher is findable
// (count badge on Upgrade, 'Use free cleanup' on top of the sheet).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); localStorage.setItem('tops_s4hh_v', '9'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort()); await p.goto(base + '?s3=1&s4=1', { timeout: 180000 });
  await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_RB && window.TOPS_HOME && window.TOPS_S4HOUSE, null, { timeout: 240000 }); await p.waitForTimeout(800);
  // B first, on a fresh shack where small jobs are open: the button works
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); $('login').hidden = true; c.bank = 400; TOPS_HOME.grantVoucher(c, 3); TOPS_HOME.grantVoucher(c, 3); persist(); TOPS_RB.open('home'); }); await p.waitForTimeout(1800);
  out.badge0 = await p.evaluate(() => { const e = document.querySelector('#rbApp .s4hh-strip .rn .vb'); return e ? e.textContent.trim() : null; }); if (out.badge0 !== '2') fail.push('Upgrade badge ' + out.badge0);
  if (SH) await p.screenshot({ path: SH + '_hub.png' });
  await p.evaluate(() => document.querySelector('#rbApp .s4hh-strip .rn').click()); await p.waitForTimeout(1500);
  out.bar0 = await p.evaluate(() => { const e = document.querySelector('.s4hs-sh .hs-bee'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }); if (!/Use free cleanup . 2 left/.test(out.bar0 || '')) fail.push('Use free cleanup on the sheet ' + out.bar0);
  if (SH) await p.screenshot({ path: SH + '_sheet.png' });
  const q0 = await p.evaluate(() => ({ held: TOPS_HOME.vouchers(career()).held, done: TOPS_HOME.condition(career()).done, bank: career().bank }));
  await p.evaluate(() => { const e = document.querySelector('.s4hs-sh .hs-bee'); if (e) e.click(); }); await p.waitForTimeout(1200);
  const q1 = await p.evaluate(() => ({ held: TOPS_HOME.vouchers(career()).held, done: TOPS_HOME.condition(career()).done, bank: career().bank, left: (document.querySelector('.s4hs-sh .hs-bee') || {}).textContent || '' })); out.use = [q0, q1];
  if (q1.held !== q0.held - 1 || q1.done !== q0.done + 1 || q1.bank !== q0.bank || !/1 left/.test(q1.left.replace(/\s+/g, ' '))) fail.push('free cleanup from the sheet ' + JSON.stringify([q0, q1]));
  await p.evaluate(() => { document.querySelectorAll('.s4hs-sh,.s4hh-sh').forEach(e => e.remove()); });
  // A: clear some of the shack, then upgrade: the same mess must not come back
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; const c = career(); $('login').hidden = true; c.bank = 900000; c.circuit.level = 3; c.tier = 3; });
  const A = await p.evaluate(() => { const H = TOPS_HOME, c = career(); const sh = H.repairs(c).map(x => x.id); const r = {}; r.shackJobs = sh.length;
    ['dm_rubbish', 'dm_line', 'ex_rubbish', 'ex_path'].forEach(j => { try { H.repair(c, j, {}); } catch (e) {} }); r.shackDone = H.condition(c).done;
    const up = H.renovate(c, {}); r.up = !!(up && up.ok); const cd = H.condition(c); r.flat = { done: cd.done, total: cd.total }; const L = H.repairs(c); r.doneIds = L.filter(x => x.done).map(x => x.id).sort(); r.openIds = L.filter(x => !x.done).map(x => x.id).sort(); return r; });
  out.A = A;
  if (!A.up || A.shackDone < 3) fail.push('setup (cleared shack jobs, renovated) ' + JSON.stringify(A));
  for (const id of ['dm_rubbish', 'dm_walls', 'ex_rubbish', 'ex_path']) if (!A.doneIds.includes(id)) fail.push('Flat job ' + id + ' came back after the upgrade: ' + JSON.stringify(A.doneIds));
  if (!A.openIds.includes('dm_ceiling')) fail.push('a job on a surface that was never fixed must be open (dm_ceiling) ' + JSON.stringify(A.openIds));
  // a second look (load) keeps it, nothing is charged for carried jobs
  const A2 = await p.evaluate(() => { const c = career(); const b0 = c.bank; const x = TOPS_HOME.condition(c); return { done: x.done, bank: c.bank === b0 }; }); if (A2.done !== A.flat.done) fail.push('carry-over not stable ' + JSON.stringify([A.flat, A2]));
  if (pe.length) fail.push('page errors ' + pe.slice(0, 3).join(' | '));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS: cleared jobs stay done across an upgrade; Upgrade shows the voucher count; the sheet leads with Use free cleanup');
  await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
