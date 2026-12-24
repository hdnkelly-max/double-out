// Look-dev stills. usage: node tools/look/shots.js "<group>" <outdir>     groups: menus | desktop | result | match <tier 0-6> | ui <360|390|430|d>  (every sub-screen and sheet of Circuit, Mates, Shop, Locker, Money, Calendar, Menu, with an audit per screen in audit_<w>.txt)
// Look-dev stills. usage: node tools/look/shots.js "<group>" <outdir>     groups: menus | desktop | result | features | match <tier 0-6>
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
  /* "hud <WxH> <tier>", "firstmatch <WxH>": the match graphics in every state (tools/look/hud.js) */
  if (grp === 'hud' || grp === 'firstmatch') await require('./hud.js')({ grp, arg, open, boot, seed, shot, safe, log, out, root });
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
  /* ---------- ui: the inner screens (branch look-ui). A save in week 15 with results, titles, cards and picks, then every sub-screen and sheet, each with an audit: text under 12 px, anything past the side edges, pictures that did not load */
  if (grp === 'ui') {
    const D = arg === 'd', W = D ? 1280 : +(arg || 390), H = D ? 800 : W === 360 ? 640 : W === 430 ? 932 : 844, pre = D ? 'ud_' : `u${W}_`; const audit = [];
    const p = await open(W, H, D ? 1 : 2, !D); await boot(p); await seed(p);
    const rich = () => p.evaluate(() => { const c = career(), k = c.circuit, C = TOPS_CIRCUIT, R = [['pub', 'QF'], ['pub', 'SF'], ['pub', 'W'], ['club', 'QF'], ['club', 'F'], ['club', 'SF'], ['club', 'W'], ['opens', 'L16'], ['opens', 'QF'], ['opens', 'SF'], ['opens', 'W'], ['dpnz', 'L16'], ['dpnz', 'QF'], ['dpnz', 'F']];
      k.history = R.map(([lv, fin], i) => { const L = C.LEVELS.find(x => x.id === lv) || C.LEVELS[Math.min(3, i >> 2)], e = L.events[i % L.events.length]; return { id: e.id, n: e.n, level: C.LEVELS.indexOf(L), week: i + 1, fin, prize: C.prizeFor(e, fin) || 0, pts: C.pointsFor(e, fin) || 0, cost: C.cost(e) }; });
      k.titles = k.history.filter(h => /^[WF]$/.test(h.fin)).map(h => ({ ev: h.id, finish: h.fin, prize: h.prize, level: h.level })); k.pts = Object.assign({}, k.pts, { dpnz: 380 }); k.dpnzEv = 3;
      Object.assign(c, { wins: 41, losses: 19, streak: 3, darts: 5400, pts: 101160, t180: 7, tierAvgs: [48, 52, 51, 57, 55, 60, 58, 63], best: Object.assign({}, c.best, { leg: 17, visit: 180, hf: 121, avg: 68.4 }) });
      try { const t = TC_API.st(), cs = TC_API.D.CARDS.filter(x => !x.exclusive); cs.forEach((x, i) => { if (i % 5 < 2) t.own[x.id] = t.own[x.id] || { n: 1, at: Date.now() }; }); if (!t.picks.some(q => q.chosen == null)) { const f = cs.filter(x => !t.own[x.id]); t.picks.push({ opts: f.slice(0, 3).map(x => x.id), cards: f.slice(0, 3).map(x => x.id), chosen: null }); }
        TC_API.D.TROPHIES.slice(0, 3).forEach((x, i) => { if (!t.troph.some(y => y.id === x.id)) t.troph.push({ id: x.id, wins: [{ season: 1, opp: ['Big Mal', 'Shazza', 'Deano'][i], score: '4-2', at: Date.now() }] }); }); } catch (e) { console.warn('seed cards', e); }
      try { TOPS_HOME.setAlt(c, 'lodge'); } catch (e) {} persist(); });
    await rich(); await boot(p); await rich(); await p.evaluate(() => { try { $('login').hidden = true; } catch (e) {} showHub('play'); }); await p.waitForTimeout(6000); await clear(p); await p.evaluate(() => document.querySelectorAll('.s4hh-sh [data-x]').forEach(e => e.click())); await p.waitForTimeout(800);
    const check = async n => { const r = await p.evaluate(() => { const o = [], W = innerWidth, seen = new Set(), vis = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== 'hidden' && +c.opacity > .05 && r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; };
        const cl = e => (e.tagName + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).split(' ').slice(0, 2).join('.') + ' "' + (e.textContent || '').trim().slice(0, 24) + '"');
        if (document.documentElement.scrollWidth > W + 1) o.push('PAGE SCROLLS SIDEWAYS ' + document.documentElement.scrollWidth);
        for (const e of document.querySelectorAll('body *')) { if (!e.childNodes.length || !vis(e)) continue; const own = [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()); if (!own) continue; const c = getComputedStyle(e), f = parseFloat(c.fontSize), r = e.getBoundingClientRect(); const hit = document.elementFromPoint(Math.max(1, Math.min(W - 2, r.left + r.width / 2)), Math.max(1, Math.min(innerHeight - 2, r.top + r.height / 2))); if (!hit || !(e.contains(hit) || hit.contains(e))) continue;
          const k = f < 12 && f > 0 ? 'SMALL ' + f + ' ' + cl(e) : (e.scrollWidth > e.clientWidth + 2 && c.overflow !== 'visible' && c.display !== 'inline') ? 'CUT ' + cl(e) : ''; if (k && !seen.has(k)) { seen.add(k); o.push(k); } }
        for (const e of document.querySelectorAll('button,[role=button],a[href],input')) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (hit && (e === hit || e.contains(hit)) && (r.height < 43 || r.width < 43)) { const k = 'TAP ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + cl(e); if (!seen.has(k)) { seen.add(k); o.push(k); } } }
        for (const i of document.images) if (vis(i) && i.complete && !i.naturalWidth) o.push('BROKEN IMG ' + i.getAttribute('src').slice(0, 80)); return o.slice(0, 40); }); audit.push('== ' + n + '\n' + r.join('\n')); };
    const cap = async n => { await shot(p, pre + n); await safe('audit ' + n, () => check(n)); if (W === 390) await safe('dom ' + n, async () => { const h = await p.evaluate(() => [...document.querySelectorAll('#rbApp,#friends:not([hidden]),.tc-sheet,.lk-sheet')].filter(e => !e.hidden).map(e => e.outerHTML).join('\n\n').replace(/data:[a-z]+\/[^"')]{40,}/g, 'data:…')); fs.writeFileSync(path.join(out, 'dom_' + n + '.html'), h); }); };
    const tab = t => p.evaluate(t => { const e = document.querySelector('#rbTabs [data-t="' + t + '"]'); if (e) e.click(); }, t);
    const click = (sel, n) => p.evaluate(([s, n]) => { const e = [...document.querySelectorAll(s)].filter(x => x.offsetParent || x.getClientRects().length)[n || 0]; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, [sel, n]);
    const scroll = f => p.evaluate(f => { const m = document.querySelector('#rbMain .rb-scr'); if (m) m.scrollTop = f < 0 ? m.scrollHeight : m.clientHeight * f; }, f);
    const more = async n => { for (let i = 1; i < 4; i++) { const go = await p.evaluate(() => { const m = document.querySelector('#rbMain .rb-scr'); if (!m || m.scrollTop + m.clientHeight > m.scrollHeight - 40) return false; m.scrollTop += m.clientHeight * .88; return true; }); if (!go) return; await p.waitForTimeout(500); await cap(n + '_' + 'bcd'[i - 1]); } };
    const close = () => p.evaluate(() => { document.querySelectorAll('.tc-sheet .tc-x,.tc-sheet [data-close],.lk-sheet [data-x],.s4sp-sheet [data-x]').forEach(e => e.click()); document.querySelectorAll('.tc-sheet,.lk-sheet').forEach(e => e.remove()); });
    const step = (n, f, o) => safe(n, async () => { if (await f() === false) { log.push(n + ': no control'); return; } await p.waitForTimeout((o && o.wait) || 1800); await cap(n); if (o && o.more) await more(n); });
    await step('home', () => tab('home'), { wait: 2500 });
    await step('calendar', () => click('[data-s4oh]')); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await step('circuit', () => tab('circuit'), { wait: 2500, more: 1 });
    await step('circuit_results', () => click('[data-s4p="results"]'), { more: 1 }); await step('circuit_boards', () => click('[data-s4p="boards"]'), { more: 1 }); await click('[data-s4p="now"]');
    await p.waitForTimeout(500);
    for (const k of ['rivals', 'gazette', 'hof']) { await step('circuit_' + k, async () => { if (k === 'hof') { await click('[data-s4p="boards"]'); await p.waitForTimeout(500); } return click('[data-s4l="' + k + '"]'); }, { more: 1 }); await tab('circuit'); await p.waitForTimeout(600); await click('[data-s4p="now"]'); await p.waitForTimeout(400); }
    await step('circuit_bets', () => click('[data-hh="ph-tab"]')); await p.evaluate(() => document.querySelectorAll('.s4hh-sh [data-x]').forEach(e => e.click())); await tab('circuit'); await p.waitForTimeout(600);
    await step('shop', () => tab('shop'), { wait: 3500, more: 1 }); await step('shop_dart', () => click('[data-bid="zen"]'), { more: 1 }); await tab('shop'); await p.waitForTimeout(600);
    await step('setup', () => click('[data-sub="setup"]'), { wait: 2500, more: 1 }); for (const k of ['shaft', 'point', 'gear']) await step('setup_' + k, () => click('[data-s4part="' + k + '"]'));
    await step('setup_part', async () => { await click('[data-s4part="shaft"]'); await p.waitForTimeout(700); return click('.rb-opt[data-part],[data-lkpart]', 3); }); await tab('home'); await p.waitForTimeout(400);
    await step('locker', () => tab('locker'), { wait: 3500, more: 1 }); await step('locker_stats', () => click('[data-lk="stats"]'), { more: 1 }); await step('locker_cards', () => click('[data-lk="cards"]'), { more: 1 });
    await step('binder', () => click('#rbBinder')); await step('binder_set', () => click('.tc-chips button', 2)); await close(); await p.waitForTimeout(500);
    await step('locker_trophies', () => click('[data-lk="troph"]'), { more: 1 }); await step('cabinet', () => click('#rbCab')); await close(); await p.waitForTimeout(400);
    await step('loadout', async () => { await click('[data-lk="cards"]'); await p.waitForTimeout(500); return click('#rbLoad'); }); await close(); await p.evaluate(() => { try { showHub('play'); } catch (e) {} }); await p.waitForTimeout(1200);
    await step('money', () => click('#rbBank'), { more: 1 }); await step('menu', () => click('#rbMenu')); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    await step('sponsors', () => p.evaluate(() => { const S = window.TOPS_S4SPONS; if (S && S.open) { S.open(); return true; } return false; })); await p.evaluate(() => document.querySelectorAll('.s4sp-sheet').forEach(e => e.remove()));
    await step('live', async () => { await p.evaluate(() => { const C = TOPS_S3.view().calendar.find(x => x.canAfford); if (C) TOPS_S3.book(C.id); }); await tab('home'); await p.waitForTimeout(400); return tab('circuit'); }, { wait: 2500, more: 1 });
    await step('mates', () => tab('mate'), { wait: 2500 });
    fs.writeFileSync(path.join(out, `audit_${arg || 390}.txt`), audit.join('\n\n'));
  }
  fs.writeFileSync(path.join(out, `log_${grp}${arg || ''}.txt`), [...new Set(log)].join('\n')); console.log([...new Set(log)].slice(0, 30).join('\n')); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
