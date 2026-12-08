// Reward hierarchy queue (Experience, tc/s4lvup.js). usage: node tests/rw-queue.js   (~40 s)
//  A. A promotion sheet (.s5promo) is up: a level-up card waits (no #s4Lvl) and plays after the sheet closes plus a 3 s gap.
//  B. Nothing else up: the level-up card shows at once.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.svg$/.test(u) ? 'image/svg+xml' : /\.png$/.test(u) ? 'image/png' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1`;
  const b = await chromium.launch(); const fail = [], out = {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
  await p.goto(base); await p.waitForFunction(() => window.TOPS_S4LVUP && window.TC_API, null, { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(3000);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); document.querySelectorAll('.s3-wel').forEach(e => e.remove()); });
  const from = { lv: 11, xp: 0, need: 100 }, v = () => ({ lv: 12 });
  out.B = await p.evaluate(async ([f]) => { TOPS_S4LVUP.show(f, { lv: 12 }); await new Promise(r => setTimeout(r, 600)); const ok = !!document.getElementById('s4Lvl'); const e = document.getElementById('s4Lvl'); e && e.remove(); return ok; }, [from]);
  if (!out.B) fail.push('B: no card when nothing else is up');
  await p.waitForTimeout(3500);
  out.A = await p.evaluate(async ([f]) => { const d = document.createElement('div'); d.className = 's5promo'; d.style.cssText = 'position:fixed;inset:0;z-index:9'; document.body.appendChild(d); TOPS_S4LVUP.show(f, { lv: 12 }); await new Promise(r => setTimeout(r, 1000)); const during = !!document.getElementById('s4Lvl'); d.remove(); await new Promise(r => setTimeout(r, 1200)); const gap = !!document.getElementById('s4Lvl'); await new Promise(r => setTimeout(r, 3500)); const after = !!document.getElementById('s4Lvl'); return { during, gap, after }; }, [from]);
  if (out.A.during) fail.push('A: card played over the promotion sheet'); if (out.A.gap) fail.push('A: no 3 s gap after the promotion'); if (!out.A.after) fail.push('A: card never played after the sheet closed');
  console.log(JSON.stringify(out)); console.log(fail.length ? 'rw-queue FAIL: ' + fail.join('; ') : 'rw-queue PASS'); await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
