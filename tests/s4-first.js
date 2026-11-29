// S4 first run (Experience wip/s4/first-run): four taps to the first match, the town seen first. usage: node tests/s4-first.js [dir]
//  A new player on a fresh device (signed in, no career): the welcome reads EVERY CAREER STARTS AT THE PUB with Played before? Sign in;
//  Start your career -> the creator with the step chip; That's me -> the house hub (not Jonno's chat screen; his message is on the phone);
//  PLAY TONIGHT starts the match: three taps.
//  A returning player (darts thrown) keeps the Season 4 welcome. ?s4=0: Jonno's chat screen as before.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (qs, init) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    if (init) await p.addInitScript(init); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof save !== 'undefined' && window.TOPS_S3 && document.getElementById('login') && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 });
    await p.waitForTimeout(1200); await p.evaluate(() => { save.authSeen = true; try { persist(); } catch (e) {} const l = document.getElementById('login'); if (l) l.hidden = true; showTitle(); }); return { ctx, p }; };
  const until = async (p, fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
  const sr = (p, sel) => p.evaluate(sel => { const h = document.getElementById('s4Town'), r = h && h.shadowRoot; const e = r && r.querySelector(sel); return e ? { t: e.textContent.replace(/\s+/g, ' ').trim(), cls: e.className } : null; }, sel);
  { const { p, ctx } = await open('?s4=1'); const o = out.fresh = {};
    o.wel = await until(p, () => { const d = document.getElementById('s3Wel'); return d && d.classList.contains('s4fr-wel'); }, 20000);
    o.welTxt = await p.evaluate(() => { const d = document.getElementById('s3Wel'); return d ? { h: d.querySelector('h2').textContent, go: d.querySelector('#s3WelGo').textContent, sign: !!d.querySelector('.s4fr-in button') } : null; });
    if (!o.wel || !/Every career\s*starts at the pub\./i.test(o.welTxt.h) || !/Start your career/i.test(o.welTxt.go) || !o.welTxt.sign) fail.push('welcome ' + JSON.stringify(o));
    await p.evaluate(() => document.getElementById('s3WelGo').click());
    o.cr = await until(p, () => { const c = document.getElementById('creator'); return c && !c.hidden && !!c.querySelector('.s4fr-steps'); }, 15000); if (!o.cr) fail.push('creator step chip');
    await p.evaluate(() => document.getElementById('btnCreate').click());
    // the house hub is the landing (the street is behind ?town=1): That's me goes home, Jonno is on the phone, PLAY TONIGHT is the next tap
    o.home = await until(p, () => !!document.querySelector('#rbApp:not([hidden]) .s4hh .s4hh-go'), 15000);
    o.msg = await p.evaluate(() => { const m = document.getElementById('msg'); return !!(m && !m.hidden); });
    o.dot = await p.evaluate(() => !!document.querySelector('.s4hh-phone .dot') && !document.getElementById('s4Town'));
    if (!o.home || o.msg || !o.dot) fail.push('house first ' + JSON.stringify(o));
    await p.evaluate(() => document.querySelector('.s4hh-go').click());
    o.match = await until(p, () => typeof S !== 'undefined' && S && !S.done && !document.getElementById('s4Town'), 25000);
    o.opp = await p.evaluate(() => typeof S !== 'undefined' && S && S.p && S.p[1] && S.p[1].name);
    if (!o.match) fail.push('Play did not start the match ' + JSON.stringify(o.opp));
    if (p._pe.length) fail.push('fresh page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await open('?s4=1', () => { try { localStorage.removeItem('tops_s3_welcome'); } catch (e) {} });
    await p.evaluate(() => { save.totThrows = 400; persist(); });   /* a returning player */
    await p.evaluate(() => { const d = document.getElementById('s3Wel'); if (d) d.remove(); }); await p.reload(); await p.waitForFunction(() => typeof save !== 'undefined' && window.TOPS_S3 && document.getElementById('login'), null, { timeout: 240000 });
    await p.evaluate(() => { save.authSeen = true; persist(); document.getElementById('login').hidden = true; showTitle(); });
    await until(p, () => { const d = document.getElementById('s3Wel'); return d && d.classList.contains('s4w'); }, 20000); await p.waitForTimeout(400);
    out.back = await p.evaluate(() => { const d = document.getElementById('s3Wel'); return d ? { fr: d.classList.contains('s4fr-wel'), h: d.querySelector('h2').textContent } : null; });
    if (!out.back || out.back.fr || !/A new season/i.test(out.back.h)) fail.push('returning welcome ' + JSON.stringify(out.back)); await ctx.close(); }
  { const { p, ctx } = await open('?s4=0', () => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.evaluate(() => { save.name = 'Hayden'; showCreator(false); }); await p.waitForTimeout(800);
    await p.evaluate(() => document.getElementById('btnCreate').click()); await p.waitForTimeout(1500);
    out.off = await p.evaluate(() => ({ msg: !!(document.getElementById('msg') && !document.getElementById('msg').hidden), town: !!document.getElementById('s4Town') }));
    if (!out.off.msg || out.off.town) fail.push('off ' + JSON.stringify(out.off)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-first'); })();
