// S4 No Toy (tc/s4notoy.js, default ON, ?oldart=1 restores the old art). usage: node tests/s4-notoy.js [dir]
//  Hayden 12 Dec: only Tripo-model characters appear anywhere. Seven small exposures are removed behind ONE flag.
//  N (node only): the flag (default on, ?oldart=1 off, ?oldart=0 on, sticky per tab), every plate we swap in is in the module's ALLOW list (images
//     reviewed full size as people-free: venue_t0..t3 and three Big Stage plates) and exists, every site reads the flag, the module token loads
//     right after the body in build.js page0 (before any layer that draws).
//  B (browser, one page at a time, skipped when the box load is >= 1.5 and CI is not set), flag ON: no request for any toy file on the
//     title, the Circuit tab, a pub loss result, a Big Stage walk-on + win cut (level 2), a run of house moments, and match views at tiers 1, 2, 3, 4 and 6
//     (no crowd.webp, and at tiers 4 and 6 fewer instanced meshes than the old build: the box-body crowd is not built); the title's Run tile has no
//     fan and the Mate tile wears a people-free plate; the ladder wears venue_t*.jpg; no page errors.
//  O (browser): ?oldart=1 gives the old behaviour: fan, th_local, tn_t*, result_loss, crowd atlases and mc, crowd.webp, Boys' Trip crew.
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const dir = process.argv[2] || path.resolve(__dirname, '..'); const fail = [], out = {};
const rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
// ---- N: node only
{ const load = (search, store) => { const ss = Object.assign({}, store || {}); const root = { location: { search }, sessionStorage: { getItem: k => ss[k] == null ? null : ss[k], setItem: (k, v) => { ss[k] = String(v); } } };
    delete require.cache[require.resolve('../tc/s4notoy.js')]; const g = global.window, m = global.module; const src = rd('tc/s4notoy.js'); const mod = { exports: {} }; new Function('module', 'exports', 'window', 'document', src.replace("})(typeof window !== 'undefined' ? window : this);", '})(window);'))(mod, mod.exports, root, undefined);
    return { api: mod.exports, ss }; };
  const a = load(''); if (!a.api.on()) fail.push('N default must be ON');
  const b = load('?oldart=1'); if (b.api.on() || b.ss.tops_oldart !== '1') fail.push('N ?oldart=1 must turn it off and stick');
  const c = load('', { tops_oldart: '1' }); if (c.api.on()) fail.push('N sticky ?oldart=1 per tab');
  const d = load('?oldart=0', { tops_oldart: '1' }); if (!d.api.on() || d.ss.tops_oldart !== '0') fail.push('N ?oldart=0 goes back to the new art');
  { const P0 = a.api.PLATE, AL = a.api.ALLOW; const used = [P0.mate, P0.run, P0.band, P0.loss].concat([0, 1, 2, 3, 4, 5, 6].map(i => 's3/' + P0.ladder(i))); used.forEach(u => { if (!AL.includes(u)) fail.push('N plate not in the reviewed people-free allowlist: ' + u); });
    if (AL.some(u => /venue_t[456]|bg_pub|pub_walk|bg_stage|th_backroom|th_local/.test(u))) fail.push('N allowlist holds a plate with people');
    if (/'vt4'|vt' \+ L\)/.test(rd('tc/bigstage.js'))) fail.push('N bigstage must not use venue_t4+ (crowd heads)'); }
  const P = a.api.PLATE; const files = [P.mate, P.run, P.band, 's3/plates/pub_walk.webp'].map(f => 's3/' + f.replace(/^s3\//, '')).concat([0, 1, 2, 3, 4, 5, 6].map(i => 's3/' + P.ladder(i)));
  files.forEach(f => { if (!fs.existsSync(path.join(dir, f))) fail.push('N plate missing ' + f); });
  const SITES = { 'tc/s4set1.js': 2, 'rb/s4hub.js': 1, 'tc/s4set2.js': 1, 'tc/s4first.js': 1, 'tc/s4cheeky.js': 1, 'game4.js': 2, 'tc/bigstage.js': 1 };
  for (const f in SITES) { const n = (rd(f).match(/TOPS_NOTOY/g) || []).length; if (n < SITES[f]) fail.push(`N ${f} reads the flag ${n}x, want >= ${SITES[f]}`); }
  if (!/\+body\+s4nt\+/.test(require('./_page0').collapse(rd('build.js')))) fail.push('N s4nt must load before every layer that draws (right after the body in build.js page0): the title is drawn mid-load'); out.N = 'ok'; }
// ---- browser
const TOY = /card_(crowd|gang|heckle)\.webp|th_local\.webp|\/tn_t\d+f?\.jpg|result_loss\.jpg|crowd_(pub|club|regional|tasman|tour|palace)\.webp|\/mc\.webp|\/crowd\.webp|hm_telly\.webp|cards\/art\/tn2_/;
(async () => {
  if (os.loadavg()[0] >= 1.5 && !process.env.CI) { console.log('s4-notoy: node part ' + (fail.length ? 'FAIL\n - ' + fail.join('\n - ') : 'PASS') + '; browser part SKIPPED (load ' + os.loadavg()[0].toFixed(2) + ')'); process.exit(fail.length ? 1 : 0); }
  const { chromium } = require('playwright');
  const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const STILLS = process.env.NOTOY_STILLS || '';   // a folder: also write 390x844 stills there
  const open = async (qs, o = {}) => { const ctx = await b.newContext({ viewport: { width: o.W || 390, height: o.H || 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p._rq = []; p.on('pageerror', e => p._pe.push(e.message)); p.on('request', r => p._rq.push(r.url()));
    await p.addInitScript(() => { window.TOPS_S4INTRO_OFF = 1; window.TOPS_DEBUGHOOKS = 1; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} window.TOPS_BS_TRACE = []; });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());
    if (o.block) await p.route(o.block, r => r.abort());
    if (o.art404) await p.route(/assets\/s4\/cheeky\//, r => r.fulfill({ status: 404, body: '' }));
    await p.goto(base + '?s3=1&s4=1' + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TOPS_S3 && window.TOPS_NOTOY, null, { timeout: 240000 }); await p.waitForTimeout(800); return { ctx, p }; };
  const toys = p => [...new Set(p._rq.filter(u => TOY.test(u)).map(u => u.replace(/^.*\/(?=[^/]+$)/, '')))];
  const shot = async (p, n) => { if (STILLS) { fs.mkdirSync(STILLS, { recursive: true }); await p.screenshot({ path: path.join(STILLS, n + '.png') }); } };
  const seat = (p, lv) => p.evaluate(lv => { save.authSeen = true; save.lessonDone = true; save.totThrows = 500; save.name = 'Hayden Kelly'; newCareer(); save.tcWelSeen = 1; save.v3NewLook = Date.now();
    const c = career(), k = c.circuit; k.level = lv; c.tier = lv; k.week = 10; c.bank = 50000; k.grants = { [lv]: 1 }; save.walkon = 'venue'; persist(); $('login').hidden = true; try { TOPS_TOWNVIEW.close('t'); } catch (e) {} try { delete TC_API.st().welPend } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); }, lv);
  const until = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(150); } return false; };
  const lossDom = p => p.evaluate(() => { const app = document.getElementById('rbApp'); app.hidden = false; app.innerHTML = '<div id="rbMain"><div class="rb-scr"><div class="rbw-hero rbw-lost rbw-dim"><div class="rb-im" style="background-image:url(assets/rb/w_win_t0.jpg)"></div><div class="rbw-lt"><span class="rbw-kick">Pub</span><span class="rbw-res">LOST</span></div></div></div></div>';
    S = { won: false, p: [{ name: 'You', legs: 0, darts: 9, pts: 100 }, { name: 'Dave', legs: 3, darts: 9, pts: 300 }] }; TOPS_S4SET2.reshapeResult(); const im = app.querySelector('.rb-im'); return { bg: im ? im.style.backgroundImage : '', cls: app.querySelector('.rbw-hero').className }; });

  for (const mode of ['on', 'old']) { const on = mode === 'on', qs = on ? '' : '&oldart=1'; const o = out[mode] = {};
    // title
    { const { ctx, p } = await open(qs); await p.evaluate(() => { try { showTitle(); } catch (e) {} }); await until(p, () => { const t = document.getElementById('title'); return t && !t.hidden && t.classList.contains('s4r') && document.querySelector('#title .s4r-tile'); }, 20000); await p.waitForTimeout(1500);
      o.title = await p.evaluate(() => { const bg = id => { const e = document.getElementById(id); return e ? getComputedStyle(e).backgroundImage : ''; }; return { fan: !!document.querySelector('#title .s4r-fan') && getComputedStyle(document.querySelector('#title .s4r-fan')).display !== 'none', mate: bg('mmMate'), run: bg('mmRun') }; });
      o.titleToys = toys(p); await shot(p, on ? 'title' : 'title-old');
      if (on) { if (o.title.fan || !/venue_t0/.test(o.title.mate) || !/venue_t2/.test(o.title.run) || o.titleToys.length) fail.push('B title: ' + JSON.stringify([o.title, o.titleToys])); }
      else if (!o.title.fan || !/th_local/.test(o.title.mate) || !/card_crowd/.test(o.titleToys.join())) fail.push('O title old behaviour: ' + JSON.stringify([o.title, o.titleToys]));
      if (p._pe.length) fail.push(mode + ' title page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); }
    // circuit tab + pub loss result + house moments (one page)
    { const { ctx, p } = await open(qs, { art404: false }); await seat(p, 0); await p.evaluate(() => TOPS_RB.open('circuit')); await until(p, () => !!document.querySelector('#rbApp .s4p'), 15000); await p.waitForTimeout(1500); await shot(p, on ? 'circuit' : 'circuit-old');
      o.circToys = toys(p); if (on && o.circToys.length) fail.push('B circuit tab (phone view) requested ' + o.circToys.join());
      // the old Circuit markup (the ladder with the back-view figure) is what s4hub builds before the phone view takes over: run it directly
      await p.evaluate(() => { window.TOPS_S4PHONE_OFF = true; TOPS_RB.open('home'); }); await p.waitForTimeout(500); await p.evaluate(() => TOPS_RB.open('circuit')); await until(p, () => !!document.querySelector('.s4h-lad .s4h-st i'), 15000); await p.waitForTimeout(1200);
      o.lad = await p.evaluate(() => [...document.querySelectorAll('.s4h-lad .s4h-st i')].map(e => (getComputedStyle(e).backgroundImage.match(/(tn_t\d|venue_t\d)/) || [''])[0])); await shot(p, on ? 'circuit-ladder' : 'circuit-ladder-old');
      if (on ? !(o.lad.length === 7 && o.lad.every((x, i) => x === 'venue_t' + Math.min(i, 3))) : !(o.lad.length === 7 && o.lad.every((x, i) => x === 'tn_t' + i))) fail.push(mode + ' circuit ladder ' + JSON.stringify(o.lad));
      await p.evaluate(() => { window.TOPS_S4PHONE_OFF = false; });
      // house moments: forced, a run of them; the real art is served (hm_sugar is real, the others have none and 404)
      p._rq.length = 0; const seen = []; for (let i = 0; i < 24; i++) { await p.evaluate(() => { const m = document.getElementById('s4Hm'); if (m) m.remove(); if (save.s4cheeky) delete save.s4cheeky.hmDay; TOPS_RB.open('home'); }); await p.waitForTimeout(450);
        const r = await p.evaluate(() => TOPS_S4CHEEKY.houseMoment(window.__hmForce || true)).catch(() => false); await p.waitForTimeout(250);
        seen.push(await p.evaluate(() => { const m = document.getElementById('s4Hm'); return m ? { k: m.querySelector('.k').textContent, img: (m.querySelector('img') || {}).src || '', ic: !!m.querySelector('.ph.ic span') } : null; }));
        if (i === 3) await shot(p, on ? 'housemoment' : 'housemoment-old'); }
      o.hm = seen.filter(Boolean).length; o.hmToys = toys(p); const empty = seen.filter(x => x && !x.img && !x.ic).length;
      if (on) { if (o.hmToys.length || seen.some(x => x && /tn2_|telly/.test(x.img)) || empty || o.hm < 10) fail.push('B house moments ' + JSON.stringify([o.hm, o.hmToys, empty])); }
      p._rq.length = 0; await p.evaluate(() => { window.__hmForce = 'crew'; });   // art missing: the old build falls to the Boys' Trip crew card
      await p.route(/assets\/s4\/cheeky\/|s3\/assets\/s4\/cheeky\//, r => r.fulfill({ status: 404, body: '' }));
      for (let i = 0; i < 4; i++) { await p.evaluate(() => { const m = document.getElementById('s4Hm'); if (m) m.remove(); if (save.s4cheeky) delete save.s4cheeky.hmDay; TOPS_RB.open('home'); }); await p.waitForTimeout(450); await p.evaluate(() => TOPS_S4CHEEKY.houseMoment('crew')).catch(() => false); await p.waitForTimeout(300); }
      o.crewToys = toys(p); if (on ? o.crewToys.length : !o.crewToys.some(x => /tn2_/.test(x))) fail.push(mode + ' crew fallback ' + JSON.stringify(o.crewToys));
      if (p._pe.length) fail.push(mode + ' circuit/house page errors ' + p._pe.slice(0, 2).join(' | ')); p._pe.length = 0;
      o.loss = await lossDom(p); await p.waitForTimeout(600); await shot(p, on ? 'publoss' : 'publoss-old');
      if (on ? /result_loss/.test(o.loss.bg) || /s4rs-lossart/.test(o.loss.cls) : !/result_loss/.test(o.loss.bg)) fail.push(mode + ' pub loss art ' + JSON.stringify(o.loss));
      await ctx.close(); }
    // Big Stage: a level-2 walk-on (MC + crowd) and the win cut; the 3D crowd (levels 2+)
    { const { ctx, p } = await open(qs); await seat(p, 2); await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
      await until(p, () => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('lk-match'), 120000); await until(p, () => (window.TOPS_BS_TRACE || []).some(t => t[1] === 's4_bs_cut'), 40000); await p.waitForTimeout(1200); await shot(p, on ? 'bigstage' : 'bigstage-old');
      await until(p, () => !document.getElementById('bsCut') || !document.getElementById('bsCut').classList.contains('on'), 20000);
      await p.evaluate(() => { try { TOPS_BIGSTAGE.winCut(true); } catch (e) {} }); await p.waitForTimeout(1600); await shot(p, on ? 'bigstage-win' : 'bigstage-win-old'); await until(p, () => !TOPS_BIGSTAGE.WIN.busy, 15000); await p.waitForTimeout(500);
      o.bs = await p.evaluate(() => (window.TOPS_BS_TRACE || []).filter(t => t[1] === 's4_bs_cut' || t[1] === 's4_bs_win').map(t => t[1] + ':' + (t[2].who || t[2].why || ''))); o.bsToys = toys(p).filter(x => /crowd_|mc\.webp|crowd\.webp/.test(x));
      if (on) { if (o.bsToys.length || !o.bs.some(x => /^s4_bs_cut/.test(x))) fail.push('B big stage ' + JSON.stringify([o.bs, o.bsToys])); }
      else if (!o.bsToys.some(x => /crowd_|mc\.webp/.test(x)) || !o.bsToys.some(x => /crowd\.webp/.test(x))) fail.push('O big stage / 3D crowd old behaviour ' + JSON.stringify(o.bsToys));
      if (p._pe.length) fail.push(mode + ' bigstage page errors ' + p._pe.slice(0, 2).join(' | ')); await ctx.close(); } }
  // match views by tier (flag on: stills + no crowd.webp; old build at 4 and 6 for the box-crowd comparison)
  const inst = p => p.evaluate(() => { let n = 0; TOPS_DBG.scene().traverse(o => { if (o.isInstancedMesh) n++; }); return n; });
  const tierView = async (qs, lv, still, block) => { const { ctx, p } = await open(qs, { block }); await seat(p, lv); await p.evaluate(() => { const v = TOPS_S3.view(); const e = v.calendar.find(x => x.canAfford) || v.calendar[0]; TOPS_S3.book(e.id); persist(); TOPS_S3._playNow(); });
    await until(p, () => typeof S !== 'undefined' && S && !S.done && document.body.classList.contains('lk-match'), 120000); await until(p, () => (window.TOPS_BS_TRACE || []).some(t => t[1] === 's4_bs_cut'), 40000);
    await until(p, () => { const c = document.getElementById('bsCut'); return !c || !c.classList.contains('on'); }, 25000); await p.waitForTimeout(2500); if (still) await shot(p, still);
    const r = { inst: await inst(p), crowd: p._rq.some(u => /\/crowd\.webp/.test(u)), pe: p._pe.slice(0, 2) }; await ctx.close(); return r; };
  out.tiers = {}; for (const lv of [1, 2, 3, 4, 6]) { const r = out.tiers['on' + lv] = await tierView('', lv, 'match-t' + lv, /\/crowd\.webp/); if (r.crowd) fail.push('B tier ' + lv + ' requested crowd.webp'); if (lv >= 4 && r.inst) fail.push('B tier ' + lv + ' built a box crowd (instanced meshes ' + r.inst + ')'); if (r.pe.length) fail.push('B tier ' + lv + ' page errors ' + r.pe.join(' | ')); }
  for (const lv of [4, 6]) { const r = out.tiers['old' + lv] = await tierView('&oldart=1', lv, '', /\/crowd\.webp/); if (!(out.tiers['on' + lv].inst < r.inst)) fail.push('B tier ' + lv + ' box-body crowd still built: instanced meshes on ' + out.tiers['on' + lv].inst + ' vs old ' + r.inst); }
  await b.close(); srv.close();
  if (fail.length) { console.log('s4-notoy FAIL\n - ' + fail.join('\n - ')); console.log(JSON.stringify(out).slice(0, 1800)); process.exit(1); }
  console.log('s4-notoy PASS ' + JSON.stringify(out).slice(0, 700));
})();
