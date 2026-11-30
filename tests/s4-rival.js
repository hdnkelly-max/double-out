// S4 RIVAL BEATEN (Experience, tc/s4rival.js, ?s4=1). usage: node tests/s4-rival.js [dir]   (~40 s)
//  A. A win over your nemesis: the stamp, the rivalry and opponent, the head-to-head now, the Back Page tease.  B. With NEW BEST too: NEW
//  BEST first, the rival under it.  C. The level-up waits for it.  D. A loss to a rival, or no rival before the match: nothing.
//  E. Reduced motion: the card at once.  F. ?s4=0: off.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '..');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const fail = [], out = {};
  const open = async (flag, rm) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: rm ? 'reduce' : 'no-preference' }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    await p.goto(base + '?s3=1&s4=' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600);
    if (flag === '1') await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true;
      document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('home'); });
    if (flag === '1') await p.waitForTimeout(2500);   // the hub's own first draws settle first
    return { ctx, p }; };
  const result = (p, o) => p.evaluate(o => { const app = document.getElementById('rbApp'); app.classList.remove('rb-resmode'); ['s4Lvl', 's4cBank'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
    TOPS_S4CASH._reset(); TOPS_S4BEST._reset(); TOPS_S4RIVAL._reset(); TOPS_S4BEST.M.b0 = o.b0 || { avg: 99, leg: 9, hf: 170, visit: 180 };
    window.TOPS_LIVING = { off: false, rivalFor: n => n === 'Pete' && o.kind ? { kind: o.kind, h2h: { w: 4, l: 3 } } : null };
    TOPS_S4RIVAL.M.opp = 'Pete'; TOPS_S4RIVAL.M.before = o.kind ? { kind: o.kind, h2h: { w: 3, l: 3 } } : null;
    window.__s4bestS = window.__s4rivalS = { won: !o.lost, p: [o.me || { darts: 30, pts: 400, bestLeg: 30, hf: 20, bestVisit: 60 }, { name: 'Pete', disp: 'Pete' }] };
    if (o.lv) { const v = C3.V3(); v.lv = o.lv[0]; v.xp = 10; TOPS_S4LVUP.M.start = { lv: o.lv[0], xp: 10, need: C3.lvNeed(o.lv[0]) }; TOPS_S4LVUP.M.shown = null; v.unl = [Object.assign({ lv: o.lv[1] }, C3.rewardAt(o.lv[1]))]; v.lv = o.lv[1]; } else TOPS_S4LVUP.M.start = null;
    document.getElementById('rbBank').textContent = '$3,000'; const t = (l, v) => `<div class="rbw-t"><b class="rb-num">${v}</b><small>${l}</small></div>`;
    document.getElementById('rbMain').innerHTML = `<section class="rb-scr"><div class="rbw-tiles">${t('Average', '50.0')}${t('Checkout', '40%')}${t('High out', 60)}</div><div class="rbw-rw"><div class="rbw-cash"><b class="rb-num" id="rbRCash">+$0</b><small>Prize money</small></div></div><button id="rbRGo">Continue</button></section>`;
    window.__ev = []; if (!window.__evOn) { window.__evOn = 1; ['s4best:done', 's4rival:done'].forEach(n => window.addEventListener(n, () => window.__ev.push(n))); }
    app.classList.add('rb-resmode'); }, o);
  const st = p => p.evaluate(() => { const c = document.querySelector('.s4rv'), sc = document.querySelector('#rbMain .rb-scr'); return { card: !!c, txt: c ? c.innerText.replace(/\n/g, ' | ') : '', afterBest: !!c && !!c.previousElementSibling && c.previousElementSibling.classList.contains('s4b-line'), on: TOPS_S4RIVAL.active(), lv: !!document.getElementById('s4Lvl'), ev: window.__ev.slice() }; });
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(60); } return false; };
  { const { ctx, p } = await open('1');
    // A
    await result(p, { kind: 'nemesis' }); if (!await until(p, () => !!document.querySelector('.s4rv'), 1500)) fail.push('A the stamp should show');
    await until(p, () => window.__ev.includes('s4rival:done'), 3000); let s = out.A = await st(p);
    if (!/Nemesis · Pete/i.test(s.txt) || !/You lead 4–3/i.test(s.txt) || !/slays the nemesis/i.test(s.txt)) fail.push('A the card ' + s.txt);
    // B: after NEW BEST
    await result(p, { kind: 'banker', b0: { avg: 40, leg: 99, hf: 10, visit: 30 }, me: { darts: 30, pts: 500, bestLeg: 99, hf: 60, bestVisit: 100 } }); await p.waitForTimeout(300); s = await st(p);
    if (s.card) fail.push('B the rival waits for NEW BEST'); await until(p, () => window.__ev.includes('s4rival:done'), 5000); s = out.B = await st(p);
    if (!s.card || !s.afterBest || [...new Set(s.ev)].join() !== 's4best:done,s4rival:done') fail.push('B NEW BEST then the rival, under it ' + JSON.stringify(s));
    // C: the level-up waits
    await result(p, { kind: 'shadow', lv: [11, 12] }); await until(p, () => !!document.querySelector('.s4rv'), 1500); s = await st(p); if (s.lv) fail.push('C the level-up must wait for the rival');
    if (!await until(p, () => !!document.getElementById('s4Lvl'), 4000)) fail.push('C then the level-up'); await p.evaluate(() => document.getElementById('s4Lvl') && document.getElementById('s4Lvl').remove());
    // D
    await result(p, { kind: 'nemesis', lost: true }); await p.waitForTimeout(600); if ((await st(p)).card) fail.push('D a loss to a rival: nothing');
    await result(p, {}); await p.waitForTimeout(600); if ((await st(p)).card) fail.push('D not a rival before the match: nothing');
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await open('1', true); await result(p, { kind: 'emerging' }); await p.waitForTimeout(700); out.E = await st(p); if (!out.E.card || !/first blood/i.test(out.E.txt)) fail.push('E reduced motion: the card at once ' + JSON.stringify(out.E)); await ctx.close(); }
  { const { ctx, p } = await open('0'); if (await p.evaluate(() => !!window.TOPS_S4RIVAL)) fail.push('F ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-rival FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1200)); process.exit(1); }
  console.log('s4-rival PASS ' + JSON.stringify(out).slice(0, 600));
})();
