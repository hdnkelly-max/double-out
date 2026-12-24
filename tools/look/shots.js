// Look-dev stills. usage: node tools/look/shots.js "<group>" <outdir>     groups: menus | desktop | result | match <tier 0-6>
// Serves the built page over http, blocks every live service, seeds a mid-career save, and writes real screenshots (390x844 @2 unless said).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [grp, arg] = (process.argv[2] || 'menus').split(' '); const out = path.resolve(process.argv[3] || 'shots_out'); fs.mkdirSync(out, { recursive: true });
const root = path.resolve(__dirname, '../..'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.css': 'text/css', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; let f = path.join(root, u); if (!fs.existsSync(f) && fs.existsSync(path.join(root, 's3', u))) f = path.join(root, 's3', u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const QS = process.env.QS || '';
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
  /* cast: chosen opponents (and the player) driven frame by frame through the throw on a virtual clock, then held: the real game frame, any phase, repeatable. "cast <tier> [name,name]" */
  if (grp === 'cast') {
    const tier = +(arg || 0), names = ((process.argv[2] || '').split(' ')[2] || 'Pita_Lelei,Big_Mal,Shazza,Lisa_Tane').split(',').map(n => n.replace(/_/g, ' '));
    const p = await open(390, 844, 2, true); await boot(p); await seed(p); await boot(p); await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }).catch(() => log.push('rig not ready'));
    await p.evaluate(tier => { $('login').hidden = true; beginMatch({ mode: 'career', tier, p0: 'Hayden', oppKey: 'Big Mal', oppName: 'Big Mal', oppAvg: 50, legs: 3, start: 501, resume: true }); }, tier); await p.waitForTimeout(9000);
    for (let i = 0; i < 14; i++) { await p.evaluate(() => { const g = document.querySelector('.go'); if (g && g.offsetParent) g.click(); const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); document.querySelectorAll('#s4Intro').forEach(e => e.click()); }); await p.waitForTimeout(500); }
    const drive = (who, until) => p.evaluate(([who, until]) => { const D = TOPS_DBG, L = window.TOPS_LP, f = who ? D.opp() : L && L.figs.me; if (!L || !f) return 'no pose ' + !!L + !!f; S.done = false; S.busy = true; S.cur = who; S.view = who; S.visit = []; clearTimeout(S.aiT); L.clock = () => window.__vt; window.__vt = (window.__vt || 1e6) + 5000; L.reset(f);
      const step = o => { window.__vt += 16.7; D.poseRigged(f, o, D.boardC); }, Tm = Object.assign({}, L.THROW); for (let i = 0; i < 60; i++) step({ phase: 'idle', pull: 0, k: 0 }); let last = { phase: 'idle', pull: 0, k: 0 };
      if (until) for (const ph of ['pull', 'throw', 'follow', 'reset']) { const N = Math.max(2, Math.round(Tm[ph] / 16.7)); for (let i = 1; i <= N; i++) { const k = i / N; if (ph === until[0] && k > until[1]) break; last = { phase: ph, pull: ph === 'pull' ? k : 1, k }; step(last); } if (ph === until[0]) break; }
      if (who) S.oppArm = last; else window.GFX_OA = last; if (!window.__hold) { window.__hold = setInterval(() => { try { S.busy = true; S.cur = window.__who; S.view = window.__who; if (window.__who) S.oppArm = window.__oa; else window.GFX_OA = window.__oa; } catch (e) {} }, 30); } window.__who = who; window.__oa = last; return 'ok'; }, [who, until]);
    const ST = [['1_set', null], ['2_draw', ['pull', 1]], ['3_drive', ['throw', .6]], ['4_release', ['throw', 1]], ['5_follow', ['follow', .5]]];
    for (const [i, n] of names.entries()) await safe(n, async () => { await p.evaluate(n => { V.setOpponentLook(lookFor(n), n, ui.tier); }, n).catch(async () => { await p.evaluate(n => V.setOpponentLook(lookFor(n), n, ui.tier), n); }); await p.waitForFunction(() => { const o = TOPS_DBG.opp(); return o && !o.userData.fxHold && !o.userData.fbStand; }, null, { timeout: 60000 }).catch(() => log.push('late ' + n)); await p.waitForTimeout(2500);
      log.push(n + ' -> ' + await p.evaluate(() => { const u = TOPS_DBG.opp().userData; return u.ck + ' hold ' + !!u.fxHold + ' maps ' + Object.keys((window.TOPS_LC || {}).maps || {}).join(',') + ' err ' + (window.__lpE || 0); })); for (const [l, u] of ST) { const r = await drive(1, u); if (r !== 'ok') log.push(l + ' ' + r); await p.waitForTimeout(1500); await shot(p, `c${tier}_${n.replace(/\W+/g, '').toLowerCase()}_${l}`); } });
    for (const [l, u] of ST) await safe('me ' + l, async () => { const r = await drive(0, u); if (r !== 'ok') log.push('me ' + r); await p.waitForTimeout(1500); await shot(p, `c${tier}_zme_${l}`); });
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
