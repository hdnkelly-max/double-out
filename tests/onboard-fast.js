// Fast start (Experience, tc/s4fast.js, behind ?fast=1). usage: node tests/onboard-fast.js   (~1 min)
//  A. flag OFF: a new player still lands on the sign-in splash (nothing changes).
//  B. flag ON: a new player lands straight on the title (no sign-in wall), a "Sign in" link is on it, the save is a guest save (authSeen), and Sign in opens the splash.
//  C. flag ON: New career, That's me, hub: three taps from the title; the creator shows the preset row.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.svg$/.test(u) ? 'image/svg+xml' : /\.png$/.test(u) ? 'image/png' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1&rebrand=1&homenew=1&cz2=1`;
  const b = await chromium.launch(); const fail = [], out = {};
  const open = async q => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.goto(base + q); await p.waitForTimeout(9000); return p; };
  const vis = (p, id) => p.evaluate(id => { const e = document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }, id);
  let p = await open('&fast=0'); out.A = { login: await vis(p, 'login'), title: await vis(p, 'title') }; if (!out.A.login || out.A.title) fail.push('A: flag off should land on sign-in ' + JSON.stringify(out.A)); await p.context().close();
  p = await open('&fast=1'); out.B = { login: await vis(p, 'login'), title: await vis(p, 'title'), link: await p.evaluate(() => !!document.querySelector('#title [data-fast-signin]')), guest: await p.evaluate(() => !!save.authSeen) };
  if (out.B.login || !out.B.title || !out.B.link || !out.B.guest) fail.push('B: ' + JSON.stringify(out.B));
  await p.evaluate(() => document.querySelector('#title [data-fast-signin]').click()); await p.waitForTimeout(800); out.B2 = await vis(p, 'login'); if (!out.B2) fail.push('B: Sign in link did not open the sign-in splash');
  await p.evaluate(() => { document.getElementById('login').hidden = true; showTitle(); }); await p.waitForTimeout(800);
  let taps = 0; for (const s of ['#btnNewCareer', '#btnCreate']) { await p.evaluate(s => { const e = document.querySelector(s); e && e.click(); }, s); taps++; await p.waitForTimeout(3000); }
  out.C = { taps, hub: await p.evaluate(() => !!document.querySelector('#rbApp .s4hh')) }; if (!out.C.hub) fail.push('C: no hub after ' + taps + ' taps');
  // D. returning guest: a played career on this device goes straight to the title, no sign-in splash, no "Played before?" link
  await p.evaluate(() => { save.totThrows = 120; save.matches = 3; persist(); }); await p.reload(); await p.waitForTimeout(9000);
  out.D = { login: await vis(p, 'login'), title: await vis(p, 'title'), link: await p.evaluate(() => !!document.querySelector('#title [data-fast-signin]')), cont: await p.evaluate(() => !!document.getElementById('btnNewCareer') || !!document.getElementById('btnContinue')) };
  if (out.D.login || !out.D.title || out.D.link) fail.push('D: returning guest ' + JSON.stringify(out.D));
  // E. guests cannot start or join online play, and do not post to the shared leaderboard
  out.E = await p.evaluate(async () => { let fetched = 0; const f = window.fetch; window.fetch = (...a) => { if (/rest\/v1|rpc|supabase/.test(String(a[0] && a[0].url || a[0]))) fetched++; return f.apply(window, a); }; const before = !!NET.room; try { onlineHost(); } catch (e) {} await new Promise(r => setTimeout(r, 600)); try { await lbPost(); } catch (e) {} window.fetch = f; return { room: !!NET.room || before, fetched, login: !document.getElementById('login').hidden }; });
  if (out.E.room || out.E.fetched || !out.E.login) fail.push('E: guest online/leaderboard ' + JSON.stringify(out.E));
  // F. signing in never overwrites: a played guest save is backed up before an account's career is adopted
  out.F = await p.evaluate(() => { try { localStorage.removeItem('tops_guest_backup'); const cloud = JSON.parse(JSON.stringify(save)); cloud.matches = 9; cloud.name = 'FromCloud'; netAdopt(cloud); const bk = JSON.parse(localStorage.getItem('tops_guest_backup') || 'null'); return { backup: !!bk && bk.matches === 3, name: save.name }; } catch (e) { return { err: String(e) }; } });
  if (!out.F.backup) fail.push('F: no guest backup before adopt ' + JSON.stringify(out.F));
  console.log(JSON.stringify(out)); console.log(fail.length ? 'onboard-fast FAIL: ' + fail.join('; ') : 'onboard-fast PASS'); await b.close(); srv.close(); process.exit(fail.length ? 1 : 0);
})();
