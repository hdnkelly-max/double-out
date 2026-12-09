// Reward director step 4 (doc 143): NEW BEST (Micro) and RIVAL BEATEN (Medium) with ?rwdir=1 off and on. usage: node tests/s4-rwdir-result.js [dir]
//  Off: as today. On: both still show, in order (NEW BEST then the rival), no gold, slots taken and freed (rw_surface logs), done events fire.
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
    await p.goto(base + '?s3=1&s4=1' + flag, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function', null, { timeout: 240000 }); await p.waitForTimeout(600);
    if (true) await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true;
      document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); TOPS_RB.open('home'); });
    if (true) await p.waitForTimeout(2500);   // the hub's own first draws settle first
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
  for (const [name, flag] of [['off', ''], ['on', '&rwdir=1']]) {
    const { ctx, p } = await open(flag);
    await p.evaluate(() => { window.__lg = []; try { const L = window.TOPS_LOG; if (L && L.log) { const o = L.log; L.log = function (k, d) { window.__lg.push(k); return o.apply(this, arguments); }; } } catch (e) {} });
    await result(p, { kind: 'banker', b0: { avg: 40, leg: 99, hf: 10, visit: 30 }, me: { darts: 30, pts: 500, bestLeg: 99, hf: 60, bestVisit: 100 } });
    if (!await until(p, () => !!document.querySelector('.s4b-line'), 3000)) fail.push(name + ': NEW BEST never showed');
    const gold = await p.evaluate(() => { const l = document.querySelector('.s4b-line'); const s = l && l.querySelector('.s4b-stamp'); return { rwd: !!l && l.classList.contains('rwd'), col: s ? getComputedStyle(s).color : '' }; });
    await until(p, () => window.__ev.includes('s4rival:done'), 9000);
    const r = await p.evaluate(() => ({ ev: [...new Set(window.__ev)].join(), card: !!document.querySelector('.s4rv'), order: !!document.querySelector('.s4rv') && document.querySelector('.s4rv').previousElementSibling.classList.contains('s4b-line'), lg: window.__lg.filter(k => /^rw_/.test(k)) }));
    await p.waitForTimeout(1500); r.lg2 = await p.evaluate(() => window.__lg.filter(k => /^rw_/.test(k)));
    r.gold = gold; out[name] = r;
    if (!r.card || !r.order) fail.push(name + ': rival should show under NEW BEST ' + JSON.stringify(r));
    if (r.ev !== 's4best:done,s4rival:done') fail.push(name + ': done events ' + r.ev);
    if (name === 'on') { if (!gold.rwd) fail.push('on: NEW BEST not neutral'); if (/243, ?215|255, ?215/.test(gold.col)) fail.push('on: gold stamp ' + gold.col);
      if (!r.lg2.includes('rw_surface') && !r.lg2.includes('rw_start')) fail.push('on: director not used ' + JSON.stringify(r.lg2)); }
    else if (r.lg2.length) fail.push('off: director logged ' + JSON.stringify(r.lg2));
    if (p._pe.length) fail.push(name + ': page errors ' + p._pe.join('|'));
    await ctx.close(); }
  console.log(JSON.stringify(out)); await b.close(); srv.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS s4-rwdir-result'); process.exit(fail.length ? 1 : 0);
})();
