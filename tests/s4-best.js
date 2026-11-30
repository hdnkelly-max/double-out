// S4 NEW BEST (Experience, tc/s4best.js, ?s4=1). usage: node tests/s4-best.js [dir]   (~45 s)
//  A. What counts: best leg, average, high finish, best visit (60+), in that order; ties and a first-ever match don't.  B. No prize:
//  the stamps play, two shown + '+n more', the stamp on the cell it belongs to.  C. A prize: money first, then the stamps.  D. A level-up
//  waits for them.  E. Nothing beaten: nothing, the level-up isn't held.  F. A tap shows them all.  G. Reduced motion.  H. ?s4=0: off.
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
  // a result screen as rb.js + s4set2 draw it: the three stat cells, the prize, a match where you threw `me` against bests `b0`
  const result = (p, o) => p.evaluate(o => { const app = document.getElementById('rbApp'); app.classList.remove('rb-resmode'); ['s4Lvl', 's4cBank'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
    TOPS_S4CASH._reset(); TOPS_S4BEST._reset(); TOPS_S4BEST.M.b0 = o.b0; window.__s4bestS = { p: [o.me, { name: 'Pete' }] };
    if (o.lv) { const v = C3.V3(); v.lv = o.lv[0]; v.xp = 10; TOPS_S4LVUP.M.start = { lv: o.lv[0], xp: 10, need: C3.lvNeed(o.lv[0]) }; TOPS_S4LVUP.M.shown = null; v.unl = [Object.assign({ lv: o.lv[1] }, C3.rewardAt(o.lv[1]))]; v.lv = o.lv[1]; } else TOPS_S4LVUP.M.start = null;
    document.getElementById('rbBank').textContent = '$3,000'; const t = (l, v) => `<div class="rbw-t"><b class="rb-num">${v}</b><small>${l}</small></div>`;
    document.getElementById('rbMain').innerHTML = `<section class="rb-scr"><div class="rbw-tiles">${t('Average', o.me.darts ? (o.me.pts / o.me.darts * 3).toFixed(1) : '–')}${t('Checkout', '40%')}${o.me.hf ? t('High out', o.me.hf) : t('Best visit', o.me.bestVisit)}</div><div class="rbw-rw"><div class="rbw-cash"><b class="rb-num" id="rbRCash">${o.cash || '+$0'}</b><small>Prize money</small></div></div><button id="rbRGo">Continue</button></section>`;
    window.__ev = []; ['s4cash:done', 's4best:done'].forEach(n => window.addEventListener(n, () => window.__ev.push(n)));
    app.classList.add('rb-resmode'); }, o);
  const st = p => p.evaluate(() => { const l = document.querySelector('.s4b-line'); return { line: !!l, its: l ? [...l.querySelectorAll('.s4b-it')].map(e => e.textContent) : [], tags: [...document.querySelectorAll('.rbw-t .s4b-tag')].map(t => t.parentNode.querySelector('small').textContent), on: TOPS_S4BEST.active(), cash: TOPS_S4CASH.active(), lv: !!document.getElementById('s4Lvl'), ev: window.__ev.slice() }; });
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(60); } return false; };
  const B0 = { avg: 50, leg: 18, hf: 80, visit: 100 };
  const ME = { darts: 30, pts: 550, bestLeg: 15, hf: 96, bestVisit: 140 };   // avg 55.0, leg 15, high finish 96, best visit 140: all four beaten

  { const { ctx, p } = await open('1');
    // A: what counts
    out.A = await p.evaluate(([B0, ME]) => { const f = (me, b0) => TOPS_S4BEST.found({ p: [me] }, b0).map(x => x.k);
      return { all: f(ME, B0), none: f(ME, { avg: 0, leg: 99, hf: 0, visit: 0 }), same: f({ darts: 30, pts: 500, bestLeg: 18, hf: 80, bestVisit: 100 }, B0), lowVisit: f({ darts: 30, pts: 400, bestLeg: 0, hf: 0, bestVisit: 45 }, { avg: 60, leg: 18, hf: 0, visit: 30 }), shown: f({ darts: 30, pts: 500.4, bestLeg: 0, hf: 0, bestVisit: 0 }, { avg: 50.01, leg: 18, hf: 0, visit: 0 }) }; }, [B0, ME]);
    if (out.A.all.join() !== 'leg,avg,hf,visit') fail.push('A order: leg, avg, hf, visit ' + out.A.all);
    if (out.A.none.length) fail.push('A a first-ever match stamps nothing ' + out.A.none); if (out.A.same.length) fail.push('A ties are not bests ' + out.A.same); if (out.A.shown.length) fail.push('A 50.0 vs 50.0 as shown is not a best ' + out.A.shown); if (out.A.lowVisit.length) fail.push('A a best visit under 60 is not worth a stamp ' + out.A.lowVisit);
    // B: no prize: the stamps play; two shown, the rest as +n more; the stamp sits on the cell it belongs to
    await result(p, { b0: B0, me: ME }); if (!await until(p, () => !!document.querySelector('.s4b-line'), 1500)) fail.push('B the NEW BEST line should show');
    await until(p, () => window.__ev.includes('s4best:done'), 3000); let s = out.B = await st(p);
    if (s.its.length !== 3 || !/Best leg 15 darts/.test(s.its[0]) || !/was 18 darts/.test(s.its[0]) || !/Average 55\.0/.test(s.its[1]) || !/\+2 more/.test(s.its[2])) fail.push('B the line ' + JSON.stringify(s.its));
    if (s.tags.join() !== 'Average,High out') fail.push('B tags on every best with a cell (Average, High out; the leg has none) ' + s.tags);
    // C: a prize: money first, then the stamps
    await result(p, { b0: B0, me: Object.assign({}, ME, { bestLeg: 99 }), cash: '+$500' }); await p.waitForTimeout(700); s = out.C1 = await st(p);
    if (s.line || !s.cash) fail.push('C the stamps must wait for the money ' + JSON.stringify(s));
    if (!await until(p, () => !!document.querySelector('.s4b-line'), 4000)) fail.push('C then the stamps'); s = out.C2 = await st(p);
    if (!/Average/.test(s.its[0] || '') || s.tags.join() !== 'Average,High out') fail.push('C avg + high finish stamped ' + JSON.stringify(s));
    // D: then the level-up, never with the stamps
    await result(p, { b0: B0, me: ME, lv: [11, 12] }); await until(p, () => !!document.querySelector('.s4b-line'), 1500); s = await st(p);
    if (s.lv) fail.push('D the level-up must wait for NEW BEST'); if (!await until(p, () => !!document.getElementById('s4Lvl'), 4000)) fail.push('D then the level-up plays');
    out.D = await p.evaluate(() => window.__ev); await p.evaluate(() => document.getElementById('s4Lvl') && document.getElementById('s4Lvl').remove());
    // E: nothing beaten: nothing, and the level-up isn't held
    await result(p, { b0: B0, me: { darts: 30, pts: 400, bestLeg: 21, hf: 40, bestVisit: 85 }, lv: [11, 12] }); await p.waitForTimeout(700); s = await st(p);
    if (s.line || s.on) fail.push('E nothing beaten: nothing ' + JSON.stringify(s)); if (!s.lv && !await until(p, () => !!document.getElementById('s4Lvl'), 1500)) fail.push('E the level-up plays straight away');
    await p.evaluate(() => document.getElementById('s4Lvl') && document.getElementById('s4Lvl').remove());
    // F: a tap skips
    await result(p, { b0: B0, me: ME }); await until(p, () => !!document.querySelector('.s4b-line'), 1500); await p.mouse.click(200, 600); await p.waitForTimeout(80); s = await p.evaluate(() => [...document.querySelectorAll('.s4b-it')].every(e => e.classList.contains('in')));
    if (!s) fail.push('F a tap shows them all');
    if (p._pe.length) fail.push('page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { ctx, p } = await open('1', true); await result(p, { b0: B0, me: ME }); await p.waitForTimeout(700); const s = out.G = await p.evaluate(() => ({ line: !!document.querySelector('.s4b-line.in'), all: [...document.querySelectorAll('.s4b-it')].every(e => e.classList.contains('in')) }));
    if (!s.line || !s.all) fail.push('G reduced motion: the stamps at once ' + JSON.stringify(s)); await ctx.close(); }
  { const { ctx, p } = await open('0'); if (await p.evaluate(() => !!window.TOPS_S4BEST)) fail.push('H ?s4=0 should be off'); await ctx.close(); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-best FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1500)); process.exit(1); }
  console.log('s4-best PASS ' + JSON.stringify(out).slice(0, 700));
})();
