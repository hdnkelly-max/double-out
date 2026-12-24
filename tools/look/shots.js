// Look-dev stills. usage: node tools/look/shots.js "<group>" <outdir>     groups: menus | desktop | result | features | match <tier 0-6>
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
  /* features: a brand-new player's first hub and the name chip (390 and 360), the match intro with the opponent line, and the promotion card to the Opens, the Trans-Tasman and the Palace */
  if (grp === 'features') {
    const loginOff = p => p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} });
    for (const [w, h] of [[390, 844], [360, 640]]) await safe('first ' + w, async () => { const p = await open(w, h, 2, true); await boot(p); await loginOff(p); await p.evaluate(() => { try { showTitle(); } catch (e) {} }); await p.waitForTimeout(1500);
      await p.evaluate(() => document.getElementById('btnNewCareer').click()); await p.waitForTimeout(9000); await shot(p, `f_01_first_hub_${w}`); log.push(w + ' creator shown: ' + await p.evaluate(() => !document.getElementById('creator').hidden));
      await p.evaluate(() => { save.matches = 1; persist(); }); await p.waitForTimeout(3000); await clear(p); await p.waitForTimeout(2500); await shot(p, `f_02_chip_${w}`); await p.context().close(); });
    const p = await open(390, 844, 2, true); await boot(p); await seed(p); await boot(p); await loginOff(p); await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }).catch(() => log.push('rig not ready'));
    await safe('intro', async () => { await p.evaluate(() => { beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppKey: 'Cody Harwood', oppName: 'Cody Harwood', oppAvg: 82, legs: 5, start: 501 }); }); await p.waitForSelector('#s4Intro .oi22', { timeout: 60000 }); await p.waitForTimeout(1500); await shot(p, 'f_03_intro_line'); });
    for (const to of [2, 4, 6]) await safe('promo ' + to, async () => { await boot(p); await p.evaluate(to => { S = null; const c = career(), k = c.circuit; k.live = null; k.level = to - 1; k.week = 22; k.history = [{ id: 'a', level: to - 1, fin: 'W' }, { id: 'b', level: to - 1, fin: 'QF' }, { id: 'c', level: to - 1, fin: 'W' }]; localStorage.removeItem('tops_s3_seen'); persist(); $('login').hidden = true; showHub('play'); }, to); await p.waitForTimeout(3000);
      await p.evaluate(to => { career().circuit.level = to; persist(); }, to); await boot(p); await loginOff(p); await p.evaluate(() => showHub('play')); for (let i = 0; i < 20 && !(await p.evaluate(() => !!document.querySelector('#s3Sheet.s5promo'))); i++) { await p.evaluate(() => { const o = document.querySelector('#s3Sheet #s3Ok'); if (o) o.click(); }); await p.waitForTimeout(1000); }
      await p.waitForTimeout(5000); await shot(p, 'f_04_promo_' + to); });
  }
  /* the season's opening (tc/look/65season.js): the four pictures and the standings, phone and desktop. A made-up table: the real one is only on the server */
  if (grp === 'season') for (const [pre, w, h, dsf, mob] of [['', 390, 844, 2, true], ['s_', 360, 640, 2, true], ['d_', 1280, 800, 1, false]]) await safe('season ' + pre, async () => { const p = await open(w, h, dsf, mob); const R = (rank, who, tier, titles, avg, t180, best_leg, won) => ({ rank, who, tier, titles, avg, t180, best_leg, worlds: won ? 'W' : null, worlds_won: won ? 1 : 0, matches: 60, wins: 40, face: null, pid: 'p' + rank });
    await p.route(/tops_history/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([R(1, 'David Fraser', 6, 7, 78.4, 61, 11, 1), R(2, 'Hayden Kelly', 6, 4, 66.1, 32, 13), R(3, 'Lee McKenzie', 4, 3, 63.8, 24, 14), R(4, 'Gene', 2, 1, 54.2, 6, 19)]) }));
    await boot(p); await p.evaluate(() => { save.authSeen = true; save.name = 'Hayden'; save.career = null; save[TOPS_LAUNCH.f.sum] = { level: 6, titles: 4, bestLeg: 13, n180: 32, events: 50, rank: 2, of: 4, pid: 'p2' }; save.s4 = {}; persist(); $('login').hidden = true; showTitle(); }); await p.waitForTimeout(9000);
    await p.evaluate(() => TOPS_S5OPEN.open(1)); await p.waitForTimeout(700); await shot(p, pre + 'season_1_a'); await p.waitForTimeout(700); await shot(p, pre + 'season_1_b'); for (let i = 1; i < 5; i++) { await p.waitForTimeout(i === 2 ? 9000 : 4500); await shot(p, pre + 'season_' + i); await p.click('#soOpen .so-ft .lk-btn'); } await p.waitForTimeout(1500); await shot(p, pre + 'season_5_final_a'); await p.waitForTimeout(9000); await shot(p, pre + 'season_5_final_b'); await p.context().close(); });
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
