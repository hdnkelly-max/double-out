// Look-dev stills. usage: node tools/look/shots.js "<group>" <outdir>     groups: menus | desktop | result | match <tier 0-6>
// Serves the built page over http, blocks every live service, seeds a mid-career save, and writes real screenshots (390x844 @2 unless said).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [grp, arg] = (process.argv[2] || 'menus').split(' '); const out = path.resolve(process.argv[3] || 'shots_out'); fs.mkdirSync(out, { recursive: true });
const root = path.resolve(__dirname, '../..'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; let f = path.join(root, u); if (!fs.existsSync(f) && fs.existsSync(path.join(root, 's3', u))) f = path.join(root, 's3', u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const QS = process.env.QS || '';
/* "test <file> [args]": run one repo test on the same built page and keep its log with the stills (look branches only get the fast suite in CI, and -wip branches none) */
if (grp === 'test') { const [, f, ...rest] = process.argv[2].split(' '); const r = require('child_process').spawnSync('node', [path.join(root, 'tests', f), ...(rest.length ? rest : [root])], { encoding: 'utf8', timeout: 25 * 60e3, maxBuffer: 1 << 28, cwd: root }); const t = (r.stdout || '') + (r.stderr || '');
  fs.writeFileSync(path.join(out, `test_${f}.txt`), `rc ${r.status}\n` + t.slice(-60000)); console.log('rc', r.status, t.slice(-3000)); process.exit(0); }
(async () => {
  await new Promise(r => srv.listen(0, r)); const url = `http://127.0.0.1:${srv.address().port}/index.html?s3=1&s4=1${QS}`; const log = [];
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (w, h, dsf, mobile) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: mobile, isMobile: mobile }); const p = await ctx.newPage(); p.setDefaultTimeout(60000);
    p.on('pageerror', e => log.push('pageerror ' + e.message)); p.on('response', r => { if (r.status() === 404) log.push('404 ' + r.url().replace(/^.*?\/\/[^/]+/, '')); });
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|supabase\.co|youtube/, r => r.abort()); return p; };
  const boot = async p => { await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.TC_API && window.C3 && window.TOPS_S3 && window.TOPS_RB && typeof newCareer === 'function' && typeof V !== 'undefined', null, { timeout: 240000 }); await p.waitForTimeout(4000); };
  const seed = p => p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.tcIntro = 1; save.tcWelcomed = 1; save.name = 'Hayden'; if (!save.career) newCareer(); const c = career(), k = c.circuit; c.stage = 'circuit'; c.bank = 5600; c.tier = 3; if (k) { k.level = 3; k.week = 15; k.bank = 5600; } save.s4 = Object.assign({}, save.s4, { firstNightSeen: true }); persist(); });
  const clear = p => p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
  const shot = async (p, n, o) => { try { await p.screenshot(Object.assign({ path: path.join(out, n + '.png') }, o || {})); console.log('shot', n); } catch (e) { log.push('shot ' + n + ' ' + e.message.split('\n')[0]); } };
  const safe = async (n, f) => { try { await f(); } catch (e) { log.push(n + ': ' + e.message.split('\n')[0]); } };
  if (grp === 'menus' || grp === 'desktop') {
    const p = await (grp === 'menus' ? open(390, 844, 2, true) : open(1280, 800, 1, false)); const pre = grp === 'menus' ? '' : 'd_';
    await boot(p); await p.waitForTimeout(3000); await shot(p, pre + '00_signin'); await seed(p); await boot(p); await p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} }); await p.waitForTimeout(9000); await shot(p, pre + '01_title');
    await p.evaluate(() => { showHub('play'); }); await p.waitForTimeout(6000); await clear(p);
    /* homes: the shed as a new player sees it, then the penthouse and the lodge; the sponsor's move offer is answered so it stops covering every screen */
    const noOffer = () => p.evaluate(() => { document.querySelectorAll('.s4hh-sh [data-x]').forEach(e => e.click()); }); await noOffer(); await p.waitForTimeout(900); await shot(p, pre + '02_home_shed');
    for (const h of ['lodge', 'penthouse']) await safe('home ' + h, async () => { await p.evaluate(h => { window.TOPS_HOME && TOPS_HOME.setAlt(career(), h); persist(); showHub('play'); }, h); await p.waitForTimeout(3500); await noOffer(); await p.waitForTimeout(500); await shot(p, pre + '02_home_' + h); });
    for (const [i, t] of ['circuit', 'mate', 'shop', 'locker'].entries()) await safe(t, async () => {
      await p.evaluate(t => { const e = document.querySelector('#rbTabs [data-t="' + t + '"]'); if (e) e.click(); }, t); await p.waitForTimeout(3500); await shot(p, pre + '0' + (3 + i) + '_' + t);
      const h = await p.evaluate(() => { const m = [...document.querySelectorAll('#rbApp *')].filter(e => e.scrollHeight > e.clientHeight + 60 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 300)[0]; if (!m) return 0; m.scrollTop += m.clientHeight * .85; return m.scrollHeight; }); if (h) { await p.waitForTimeout(900); await shot(p, pre + '0' + (3 + i) + '_' + t + '_b'); }
      if (t === 'mate') await p.evaluate(() => { try { document.querySelectorAll('[aria-label*="ack"]').forEach(e => e.offsetParent && e.click()); } catch (e) {} try { showHub('play'); } catch (e) {} }), await p.waitForTimeout(1500);
      if (t === 'locker') { const subs = await p.evaluate(() => [...document.querySelectorAll('#rbMain [role="tab"], #rbMain .rb-seg button')].map(e => e.textContent.trim())); for (const s of subs.slice(1, 5)) { await p.evaluate(s => { const e = [...document.querySelectorAll('#rbMain [role="tab"], #rbMain .rb-seg button')].find(x => x.textContent.trim() === s); if (e) e.click(); }, s); await p.waitForTimeout(2500); await shot(p, pre + '06_locker_' + s.replace(/\W+/g, '').toLowerCase()); } }
    });
    await safe('bank', async () => { await p.evaluate(() => { const e = document.getElementById('rbBank'); if (e) e.click(); }); await p.waitForTimeout(2000); await shot(p, pre + '08_money'); });
  }
  /* "hud <WxH> <tier>": every state of the match graphics on one screen size, with a real iPhone's insets on the sizes that have them. The states are set by hand
     (score, legs, visit) and drawn by the game's own code; the stamps are the game's own calls. h<W>_t<tier>_<state>.png */
  if (grp === 'hud') {
    const [, sz = '390x844', tr = '0'] = process.argv[2].split(' '), [W, H] = sz.split('x').map(Number), tier = +tr, mob = W < 900, pre = `h${W}_t${tier}_`;
    const p = await open(W, H, mob ? 2 : 1, mob); const ins = W === 390 ? { top: 47, bottom: 34 } : W === 430 ? { top: 59, bottom: 34 } : W === 844 ? { top: 0, bottom: 21, left: 47, right: 47 } : null;
    if (ins) await require(path.join(root, 'tests/_safearea.js')).safeArea(p, ins);
    await boot(p); await seed(p); await p.evaluate(() => { save.totThrows = 500; try { localStorage.setItem('tops_tips', '0'); } catch (e) {} const c = career(); if (c) { c.darts = 300; c.pts = 6120; } persist(); }); await boot(p);
    await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }).catch(() => log.push('rig not ready'));
    await p.evaluate(tier => { $('login').hidden = true; const n = nextOpponent(); beginMatch({ mode: 'career', tier, p0: 'Hayden', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 50, legs: 5, start: 501 }); }, tier);
    await p.waitForFunction(() => document.querySelector('#s4Intro.on'), null, { timeout: 90000 }).catch(() => log.push('no intro')); await p.waitForTimeout(350); await shot(p, pre + '01_faceoff_in'); await p.waitForTimeout(6500); await shot(p, pre + '01_faceoff');
    await p.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }))); await p.waitForTimeout(900);
    await p.evaluate(() => { try { $('hudTr').classList.remove('open'); } catch (e) {} }); await shot(p, pre + '02_bull');
    for (let i = 0; i < 160; i++) { const st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'bull'; } return S.cur === 0 && !S.busy ? 'my' : 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    await p.waitForTimeout(1500);
    const T = (l) => { const v = l === 'BULL' ? 50 : l === 'MISS' ? 0 : l[0] === 'T' ? 3 * l.slice(1) : l[0] === 'D' ? 2 * l.slice(1) : +l; return { label: l, v }; };
    const set = o => p.evaluate(o => { const need = Math.ceil(S.bestOf / 2); S.p[0].score = o.a; S.p[1].score = o.b; S.p[0].legs = o.la | 0; S.p[1].legs = o.lb | 0; Object.assign(S.p[0], { darts: 54, pts: 1160, t180: 1 }); Object.assign(S.p[1], { darts: 54, pts: 1098, t180: 0 });
      S.cur = o.cur | 0; S.view = o.cur | 0; S.mateTurn = false; S.visit = o.v || []; S.dart = 1 + S.visit.length; S.busy = !!o.busy; S.plan = null; S.noPullUntil = 0; S.lastTiming = ''; S.lastRec = o.last ? { who: S.p[o.cur ? 0 : 1].disp || S.p[o.cur ? 0 : 1].name, labels: [], tot: o.last, rem: 0, bust: false, won: false } : null;
      if (o.aim) setAim(o.aim[0], o.aim[1]); updateUI(); try { renderRoutes(); } catch (e) {} }, o);
    const dump = (n, x, y) => p.evaluate(([x, y]) => [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.left <= x && r.right >= x && r.top <= y && r.bottom >= y && c.display !== 'none' && c.visibility !== 'hidden'; }).map(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return `${e.tagName}#${e.id}.${e.className} z${c.zIndex} op${c.opacity} bg ${c.backgroundColor} ${c.backgroundImage.slice(0, 40)} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]`; }).join('\n'), [x, y]).then(t => fs.appendFileSync(path.join(out, 'dump.txt'), `== ${n} ${x},${y}\n${t}\n`));
    if (process.env.DUMP || /dump/.test(process.argv[2])) p.__dump = dump;
    const hold = o => p.evaluate(o => { window.__huFz && clearInterval(window.__huFz); window.__huFz = 0; if (o) { S.busy = true; } }, o);
    await set({ a: 361, b: 344, aim: [0, 103], last: 85 }); await p.waitForTimeout(1400); await shot(p, pre + '03_aim');
    await set({ a: 301, b: 344, v: [T('T20')], aim: [0, 103], last: 85 }); await p.waitForTimeout(500); await shot(p, pre + '04_dart1');
    await set({ a: 121, b: 170, la: 1, lb: 1, aim: [0, 103], last: 140 }); await p.waitForTimeout(1200); await shot(p, pre + '05_checkout');
    await set({ a: 40, b: 32, la: 2, lb: 2, v: [T('T20'), T('20')], aim: [0, 0], last: 60 }); await p.evaluate(() => { const t = targetPoint('D20'); setAim(t.x, t.y); }); await p.waitForTimeout(1200); await shot(p, pre + '06_matchdart');
    await p.evaluate(() => { S.pulling = true; S.over = false; S.pull = .5; S.pullSrc = 'pad'; S.pullStart = performance.now(); }); await p.waitForTimeout(60); await shot(p, pre + '07_pull'); await p.evaluate(() => cancelPull());
    await p.evaluate(() => { try { localStorage.setItem('tops_tips', '1'); } catch (e) {} TOPS_TIPS.set(1); save.totThrows = 0; }); await set({ a: 501, b: 501, aim: [0, 103] }); await p.waitForTimeout(900); await shot(p, pre + '08_hint_aim'); await p.evaluate(() => localStorage.setItem('tops_ft_aim', '3')); await p.waitForTimeout(700); await shot(p, pre + '08_hint_pull'); await p.evaluate(() => { TOPS_TIPS.set(0); save.totThrows = 500; });
    /* stamps: ours, then his. busy, so nothing is thrown under them */
    const stamp = async (n, name, sub, who) => { await p.evaluate(([n, sub, who]) => { S.busy = true; TOPS_scoreNum(n, n >= 100 ? 'gold' : n >= 60 ? 'silver' : 'white', sub, false, who); }, [n, sub || '', who || '']); await p.waitForTimeout(420); if (p.__dump) { const sy = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hu-sy'))); await p.__dump(name, W / 2, sy - 8); await p.__dump(name, W / 2, sy + 60); await p.evaluate(() => { const e = document.getElementById('vscore'); return e ? e.outerHTML + JSON.stringify(e.getBoundingClientRect()) + getComputedStyle(e).cssText.slice(0, 0) : 'none'; }).then(t => fs.appendFileSync(path.join(out, 'dump.txt'), t + '\n')); } await shot(p, pre + name); await p.waitForTimeout(1500); };
    await set({ a: 456, b: 501, v: [T('20'), T('5'), T('20')], busy: 1, aim: [0, 103] }); await stamp(45, '10_v45'); await set({ a: 416, b: 501, v: [T('T20'), T('5'), T('20')], busy: 1, aim: [0, 103] }); await stamp(85, '10_v85');
    await set({ a: 161, b: 401, v: [T('T20'), T('20'), T('20')], busy: 1, aim: [0, 103] }); await stamp(100, '11_v100', '161 left · on a finish'); await set({ a: 361, b: 401, v: [T('T20'), T('T20'), T('20')], busy: 1, aim: [0, 103] }); await stamp(140, '12_v140');
    await set({ a: 321, b: 401, v: [T('T20'), T('T20'), T('T20')], busy: 1, aim: [0, 103] }); await p.evaluate(() => { TOPS_S4MAX.play(true, '', true); TOPS_PAYOFF.p180(); }); await p.waitForTimeout(380); await shot(p, pre + '13_180'); await p.waitForTimeout(1200); await shot(p, pre + '13_180_tail'); await p.waitForTimeout(1800);
    /* the opponent */
    await set({ a: 361, b: 40, la: 1, lb: 1, cur: 1, busy: 1, last: 100 }); await p.waitForTimeout(1600); await shot(p, pre + '20_opp_needs'); await set({ a: 361, b: 416, la: 1, lb: 1, cur: 1, busy: 1, last: 100, v: [T('T20'), T('5'), T('20')] }); const on = await p.evaluate(() => S.p[1].disp || S.p[1].name); await stamp(85, '21_opp_85', '', on); await stamp(140, '22_opp_140', '', on);
    await p.evaluate(() => TOPS_S4MAX.play(false, 'Pita', false)); await p.waitForTimeout(500); await shot(p, pre + '23_opp_180'); await p.waitForTimeout(2200);
    /* our bust, a leg, a big out, the deciding leg, all through the game's own calls */
    await safe('bust', async () => { await set({ a: 32, b: 120, la: 1, lb: 1, v: [T('20')], aim: [0, 103] }); await p.evaluate(() => { S.visitStart = 52; S.visit = [{ label: '20', v: 20 }, { label: 'T20', v: 60, bust: true }]; try { localStorage.setItem('tops_bustleg_seen', '1'); } catch (e) {} S.busy = true; flash('Bust', 'red'); }); await p.waitForTimeout(500); await shot(p, pre + '30_bust'); await p.waitForTimeout(2200); });
    await set({ a: 0, b: 120, la: 2, lb: 1, v: [T('T20'), T('D18')], busy: 1, aim: [0, 103] }); await p.evaluate(() => TOPS_PAYOFF.win(96, ['T20', 'D18'], false, true)); await p.waitForTimeout(450); await shot(p, pre + '31_legwon'); await p.waitForTimeout(1500);
    await p.evaluate(() => TOPS_S4MAX.checkout(121, true, ['T20', 'T11', 'D14'])); await p.waitForTimeout(700); await shot(p, pre + '32_bigout'); await p.waitForTimeout(2600);
    await set({ a: 501, b: 501, la: 2, lb: 2, busy: 1, aim: [0, 103] }); await p.evaluate(() => { try { LOOK.bandOff(); } catch (e) {} try { startTurn(); } catch (e) {} }); await p.waitForTimeout(700); await shot(p, pre + '33_decider'); await p.waitForTimeout(2500);
    await safe('sets', async () => { await p.evaluate(() => { S.s4 = S.s4 || {}; S.s4.sets = { toWin: 3, legs: 3, won: [1, 0], total: [1, 0], prev: [0, 0], setNo: 2, legInSet: 1, starter: 0, log: [] }; }); await set({ a: 241, b: 301, la: 1, lb: 2, aim: [0, 103], last: 60 }); await p.waitForTimeout(600); await shot(p, pre + '34_sets'); });
    await p.evaluate(() => { const o = document.createElement('div'); o.id = 'tcWalk'; o.dataset.shot = '2'; o.style.cssText = 'position:fixed;inset:0;z-index:58'; o.innerHTML = '<div class="tc-wk-ban"><small>Now walking on</small><b>Hayden</b><em>The Accountant</em><span>♪ Chase the Sun</span></div><div class="tc-wk-skip">Tap to skip</div>'; document.body.appendChild(o); }); await p.waitForTimeout(700); await shot(p, pre + '35_lowerthird');
  }
  if (grp === 'match' || grp === 'result') {
    const tier = grp === 'match' ? +(arg || 0) : 1; const p = await open(390, 844, 2, true); await boot(p); await seed(p); await boot(p); await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }).catch(() => log.push('rig not ready'));
    await p.evaluate(tier => { $('login').hidden = true; const n = nextOpponent(); const o = { mode: 'career', tier, p0: 'Hayden', oppKey: n.oppKey, oppName: n.oppName, oppAvg: 50, legs: 3, start: 501 }; beginMatch(o); }, tier);
    await p.waitForTimeout(2500); await shot(p, `t${tier}_1_intro`);
    for (let i = 0; i < 25; i++) { const more = await p.evaluate(() => { const g = document.querySelector('.go'); if (g && g.offsetParent) { g.click(); return true; } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) { it.click(); return true; } return false; }); if (!more && i > 3) break; if (i === 1) await shot(p, `t${tier}_2_walkon`); await p.waitForTimeout(700); }
    await p.waitForTimeout(6000); await p.evaluate(() => { if (S.bull) { try { S.busy = true; S.bull.me == null && land(0, 0); } catch (e) {} } }); await p.waitForTimeout(9000);
    await shot(p, `t${tier}_3_aim`);
    // our turn, a real T20 lands
    await safe('land', async () => { await p.evaluate(() => { S.cur = 0; S.view = 0; S.busy = true; land(0, 103); }); await p.waitForTimeout(700); await shot(p, `t${tier}_4_dart`); await p.waitForTimeout(3000); });
    // the opponent's visit
    for (let i = 0; i < 40; i++) { const v = await p.evaluate(() => S && S.cur === 1 && S.view === 1); if (v) break; await p.evaluate(() => { try { if (S.cur === 0 && !S.busy) { S.busy = true; land(20, 100); } } catch (e) {} }); await p.waitForTimeout(500); }
    await p.waitForTimeout(1200); await shot(p, `t${tier}_5_opp_a`); await p.waitForTimeout(1500); await shot(p, `t${tier}_5_opp_b`);
    if (grp === 'result') {
      for (let i = 0; i < 900; i++) { const s = await p.evaluate(() => { try { if (!S || S.done) return 'done'; if (S.cur === 0 && !S.busy && S.view !== 1) { S.p[0].score = 40; S.busy = true; land(0, -166); } return 'play'; } catch (e) { return 'err'; } }).catch(() => 'nav'); if (s !== 'play') break; await p.waitForTimeout(120); }
      for (let i = 0; i < 14; i++) { await p.waitForTimeout(1600); await shot(p, `r_${String(i).padStart(2, '0')}`); if (i > 3) await p.evaluate(() => { for (const s of ['#rbRGo', '#lvFirst', '#s4Lvl .lv-go', '#btnResultNext', '#c3rwGo', '#btnPerkLater', '#tcPLater', '.tcpk__later']) { const e = document.querySelector(s); if (e && e.offsetParent && !e.disabled) { e.click(); return; } } }).catch(() => {}); }
    }
  }
  fs.writeFileSync(path.join(out, `log_${grp}${arg || ''}.txt`), [...new Set(log)].join('\n')); console.log([...new Set(log)].slice(0, 30).join('\n')); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
