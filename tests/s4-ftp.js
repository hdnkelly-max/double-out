// S4 first-time-player fixes (Engine, behind ?s4=1). usage: node tests/s4-ftp.js [dir]
//  M  Jonno's message: the reply buttons are there the moment the message opens; a reply tapped while he is still typing shows all his lines,
//     then yours, then the game's own callback runs with the reply's action. ?s4=0: the game's own message (no replies until the lines are in).
//  C  the creator at 360x640: That's me is on screen at the top of the form and after scrolling it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const page = async qs => { const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 240000 }); await p.waitForTimeout(1500); return { p, ctx }; };
  const msg = p => p.evaluate(() => { window.__done = null; showMsg(STORY.intro, a => { window.__done = a; }); return document.querySelectorAll('#msgReplies button').length; });
  { const { p, ctx } = await page('?s4=1');
    await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; $('login').hidden = true; showCreator(false); }); await p.waitForTimeout(2000);
    const inView = () => p.evaluate(() => { const r = document.getElementById('btnCreate').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.height > 30; });
    const c = out.C = { top: await inView() }; await p.evaluate(() => { document.querySelector('#creator .cx-form').scrollTop = 300; }); await p.waitForTimeout(300); c.scrolled = await inView();
    if (!c.top || !c.scrolled) fail.push("C: That's me off screen " + JSON.stringify(c));
    await p.evaluate(() => { try { V.preview(false); } catch (e) {} });
    const m = out.M = { at0: await msg(p) }; if (m.at0 < 1) fail.push('M: no replies when the message opens');
    await p.waitForTimeout(300); await p.evaluate(() => { const b = [...document.querySelectorAll('#msgReplies button')].find(x => !/time/i.test(x.textContent)) || document.querySelector('#msgReplies button'); window.__pick = b.textContent; b.click(); });
    await p.waitForTimeout(150); m.thread = await p.evaluate(() => ({ his: [...document.querySelectorAll('#msgThread .bub:not(.me):not(.typing)')].map(x => x.textContent), me: [...document.querySelectorAll('#msgThread .bub.me')].map(x => x.textContent), lines: STORY.intro.lines, pick: window.__pick, act: (STORY.intro.replies.find(r => r[0] === window.__pick) || [])[1] }));
    if (m.thread.his.join('|') !== m.thread.lines.join('|')) fail.push('M: his lines after an early reply ' + JSON.stringify(m.thread.his)); if (m.thread.me.join() !== m.thread.pick) fail.push('M: your reply ' + JSON.stringify(m.thread.me));
    await p.waitForTimeout(900); m.done = await p.evaluate(() => window.__done); if (m.done !== m.thread.act) fail.push('M: callback got ' + m.done + ', expected ' + m.thread.act);
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx } = await page('?s4=0'); out.O = { at0: await msg(p), api: await p.evaluate(() => !!window.TOPS_S4FTP) }; if (out.O.at0 || out.O.api) fail.push('O: the fix is on with ?s4=0 ' + JSON.stringify(out.O)); await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-ftp'); })();
