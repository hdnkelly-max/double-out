// inv.js <siteDir> <outDir> : screen inventory of the live build at 390x844 (DSF 2, jpeg), headless only. Throwaway local saves only:
// fresh guests and local copies of saves (no account, nothing synced: supabase is blocked). Every shot is best-effort: a step that fails
// is recorded in index.json with its error and the run carries on.
const { chromium, devices } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [site, outDir] = process.argv.slice(2); const dir = path.resolve(site); fs.mkdirSync(outDir, { recursive: true });
const SAVES = { david: fs.readFileSync('/home/claude/ledger/opp/saves/s3_david.json', 'utf8'), hayden: fs.readFileSync('/home/claude/ledger/opp/saves/s3_hayden.json', 'utf8') };
const THREE = '/home/claude/double-out/node_modules/three/build/three.min.js';
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]).replace(/^\/double-out/, ''); if (u === '/' || u === '') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.json$/.test(u) ? 'application/json' : /\.mp3$/.test(u) ? 'audio/mpeg' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
const IDX = []; let N = 0;
process.on('exit', () => { try { fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(IDX, null, 1)); } catch (e) {} });
(async () => { await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/double-out/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async ({ save, welcome = true, qs = '', login = false } = {}) => { const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message)); p.pe = pe;
    await p.route(/cdnjs.*three/, r => r.fulfill({ body: fs.readFileSync(THREE), contentType: 'application/javascript' })); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
    await p.addInitScript(([s, w]) => { if (sessionStorage.getItem('q')) return; localStorage.clear(); localStorage.setItem('tops_q20_app', 'nowalk'); if (w) { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } if (s) localStorage.setItem('doubleout_s3', s); sessionStorage.setItem('q', '1'); }, [save ? SAVES[save] : null, welcome]);
    await p.goto(base + qs, { timeout: 180000 }); await p.waitForFunction(() => typeof career === 'function' && window.TOPS_S3 && window.TC_API && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 240000 }); await p.waitForTimeout(2500);
    if (!login) await p.evaluate(() => { save.authSeen = true; $('login').hidden = true; }); return { ctx, p }; };
  const clean = p => p.evaluate(() => { [...document.querySelectorAll('button')].filter(b => b.offsetParent && /^close$/i.test(b.textContent.trim()) && !b.closest('#rbApp,#hud')).forEach(b => { try { b.click(); } catch (e) {} }); try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,.s3x-sheet').forEach(e => e.remove()); try { const m = document.getElementById('hubPop'); if (m) m.hidden = true; } catch (e) {} }).catch(() => {});
  const shot = async (p, area, name, note) => { N++; const f = `${String(N).padStart(3, '0')}_${area}_${name}.jpg`.replace(/[^a-z0-9_.-]/gi, '-'); try { await p.screenshot({ path: path.join(outDir, f), type: 'jpeg', quality: 78 }); IDX.push({ n: N, area, name, file: f, note: note || '' }); } catch (e) { IDX.push({ n: N, area, name, err: e.message.slice(0, 120) }); } };
  const step = async (p, area, name, fn, wait = 1500, note) => { try { await fn(); await p.waitForTimeout(wait); await shot(p, area, name, note); } catch (e) { N++; IDX.push({ n: N, area, name, err: e.message.slice(0, 160) }); } };
  const ev = (p, f, a) => p.evaluate(f, a);
  const tapSel = async (p, sel) => { const ok = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel); if (!ok) throw new Error('missing ' + sel); };
  const playMatch = async (p, LV, opts = {}) => { await ev(p, ([LV, o]) => { const c = career(), k = c.circuit; if (LV != null) { k.level = LV; c.tier = LV; k.week = o.week || 20; c.bank = 50000; k.grants = Object.assign(k.grants || {}, { [LV]: 1 }); } k.live = null; persist(); showHub('play'); }, [LV, opts]); await p.waitForTimeout(1500); await clean(p);
    await ev(p, o => { const v = TOPS_S3.view(); const e = (o.ev && v.calendar.find(x => x.id === o.ev)) || v.calendar.find(x => x.canAfford && !x.invite) || v.calendar[0]; TOPS_S3.book(e.id); const k = TOPS_S3._circ(); if (o.final && k.live) k.live.round = k.live.rounds.indexOf('F'); persist(); TOPS_S3._playNow(); }, opts);
    for (let i = 0; i < 80 && !(await ev(p, () => typeof S !== 'undefined' && S && !S.done).catch(() => false)); i++) await p.waitForTimeout(250); };
  const intro = p => ev(p, () => { const it = document.getElementById('intro'); if (it && it.classList.contains('show')) { it.click(); return 1; } return 0; });
  const finish = async (p, win) => { for (let i = 0; i < 3000; i++) { const s = await ev(p, win => { try { if (!S || S.done) return 'done'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(0, 0); } return 'p'; } if (S.cur === 0 && !S.busy && !S.p[0].ai && S.view !== 1) { if (win) { S.p[0].score = 40; S.busy = true; land(0, -166); } else { S.p[1].score = 40; S.busy = true; land(0, 900); } } const it = document.getElementById('intro'); if (it && it.classList.contains('show')) it.click(); return 'p'; } catch (e) { return 'ERR'; } }, win); if (s !== 'p') return s; await p.waitForTimeout(80); } return 'timeout'; };

  // ---------- A. first open: login, Season 3 welcome, title (fresh) ----------
  { const { ctx, p } = await open({ welcome: true, login: true }); await ev(p, () => document.querySelectorAll('#s3Wel').forEach(e => e.remove())); await p.waitForTimeout(600); await shot(p, 'A-entry', 'login', 'first open: sign-in screen'); await ctx.close(); }
  { const { ctx, p } = await open({ welcome: false });
    await step(p, 'A-entry', 'season3-welcome', () => ev(p, () => { showTitle(); }), 4000, 'Season 3 welcome card over the title (fresh device)');
    await step(p, 'A-entry', 'title-new-player', () => ev(p, () => { document.querySelectorAll('#s3Wel').forEach(e => e.remove()); }), 800, 'title, no career yet');
    await step(p, 'A-entry', 'creator-new', () => tapSel(p, '#btnNewCareer'), 4000, 'Create your player: LOOK');
    for (const s of ['darts', 'game']) await step(p, 'A-entry', 'creator-new-' + s, () => ev(p, s => { const b = [...document.querySelectorAll('#cxSteps [data-s]')].find(x => x.dataset.s === s); b && b.click(); }, s), 1500, 'Create your player: ' + s.toUpperCase());
    await step(p, 'A-entry', 'story-intro', () => tapSel(p, '#btnCreate'), 3000, "after That's me: the intro story (msg screen)");
    await step(p, 'A-entry', 'tutorial-lesson', () => ev(p, () => { document.querySelectorAll('#msg button').forEach(()=>{}); if (window.LES && LES.on) return; lessonStart(); }), 4000, 'guided first throw (lesson)');
    await step(p, 'A-entry', 'tutorial-finish', () => ev(p, () => lessonFinish()), 2000, 'lesson finished panel');
    await ctx.close(); }

  // ---------- B. returning player (David-level save copy): new-look card, title, hub tabs ----------
  { const { ctx, p } = await open({ save: 'david' }); await ev(p, () => { delete save.v3NewLook; showTitle(); }); for (let i = 0; i < 16 && !(await ev(p, () => !!document.getElementById('s3V3New'))); i++) await p.waitForTimeout(500); await p.waitForTimeout(2500);
    await shot(p, 'B-title', 'new-look-card', 'one-off v3 New look card (existing players)');
    await step(p, 'B-title', 'title-returning', () => ev(p, () => { document.querySelectorAll('#s3V3New').forEach(e => e.remove()); save.v3NewLook = 1; }), 1200, 'title with a career: Continue / Start a new career / modes');
    await step(p, 'B-title', 'credits', () => tapSel(p, '#btnCredits'), 2000, 'credits'); await clean(p); await ev(p, () => showTitle()); await p.waitForTimeout(800);
    await step(p, 'B-title', 'tap-timing', () => tapSel(p, '#btnCalib'), 2500, 'tap timing calibration'); await clean(p); await ev(p, () => showTitle()); await p.waitForTimeout(800);
    await step(p, 'B-title', 'creator-edit', () => ev(p, () => showCreator(true)), 4500, 'Edit your look (from the hub menu / New look card)');
    await ev(p, () => { V.preview(false); showHub('play'); }); await p.waitForTimeout(2500); await clean(p);
    const tabs = await ev(p, () => [...document.querySelectorAll('#rbTabs [data-t]')].map(x => x.dataset.t));
    for (const t of tabs) { await step(p, 'C-hub', t, async () => { await clean(p); await tapSel(p, `#rbTabs [data-t="${t}"]`); await clean(p); }, 2000, 'hub tab ' + t);
      const subs = await ev(p, () => [...document.querySelectorAll('#rbApp [data-s3sub], #rbApp [data-sub], #rbApp [role="tab"]:not(#rbTabs *)')].filter(x => x.offsetParent).map(x => ({ k: x.dataset.s3sub ? 'data-s3sub' : x.dataset.sub ? 'data-sub' : null, v: x.dataset.s3sub || x.dataset.sub || x.textContent.trim().slice(0, 16), t: x.textContent.trim().slice(0, 16) })).slice(0, 8));
      for (const s of subs.slice(1)) await step(p, 'C-hub', t + '-' + s.v, async () => { if (s.k) await tapSel(p, `#rbApp [${s.k}="${s.v}"]`); else await p.evaluate(t => { const e = [...document.querySelectorAll('#rbApp [role="tab"]')].find(x => x.textContent.trim().startsWith(t)); e && e.click(); }, s.t); await clean(p); }, 1800, `hub ${t} > ${s.t}`);
      // tall tabs: the bottom half too
      await step(p, 'C-hub', t + '-scrolled', () => ev(p, () => { const a = document.getElementById('rbApp'); const sc = [a, ...a.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 200 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); if (sc) sc.scrollTop = sc.scrollHeight; else scrollTo(0, document.body.scrollHeight); }), 1000, `hub ${t}, scrolled to the bottom`);
      await ev(p, () => { const a = document.getElementById('rbApp'); [a, ...a.querySelectorAll('*')].forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); scrollTo(0, 0); }); }
    await step(p, 'C-hub', 'player-card', async () => { await clean(p); await tapSel(p, '#rbMe'); }, 2000, 'your player card (tap your name)'); await clean(p); await ev(p, () => showHub('play')); await p.waitForTimeout(1200); await clean(p);
    await step(p, 'C-hub', 'menu', async () => { await clean(p); await tapSel(p, '#rbMenu'); }, 1200, 'hub menu (Edit look, sound, caller, main menu)'); await ev(p, () => { const m = document.getElementById('hubPop'); if (m) m.hidden = true; });
    // shop: set-up item list and a part's compare view
    await step(p, 'D-shop', 'setup-shafts', async () => { await clean(p); await tapSel(p, '#rbTabs [data-t="shop"]'); await ev(p, () => { const b = document.querySelector('#rbApp [data-sub="setup"]'); b && b.click(); }); await p.waitForTimeout(800); await ev(p, () => { const b = document.querySelector('#rbApp [data-acc="shaft"]'); b && b.click(); }); }, 1800, 'Shop > Set-up > shafts');
    await step(p, 'D-shop', 'item-compare', () => ev(p, () => { const b = [...document.querySelectorAll('#rbApp [data-part]')].find(x => x.offsetParent && x.getAttribute('aria-pressed') !== 'true'); if (b) { const ev0 = new PointerEvent('pointerdown', { bubbles: true }); b.dispatchEvent(ev0); } }), 1500, 'Shop item (first non-equipped part, pressed: compare/price state)');
    await ctx.close(); }

  // ---------- E. matches (Pub, Palace), checkout, dart in flight, results, promotion ----------
  { const { ctx, p } = await open({ save: 'david' }); await ev(p, () => { save.v3NewLook = 1; });
    await playMatch(p, 0); await step(p, 'E-match', 'pub-intro', async () => {}, 2500, 'Pub match: walk-on / intro card');
    for (let i = 0; i < 10 && await intro(p); i++) await p.waitForTimeout(400);
    await step(p, 'E-match', 'pub-aim', () => ev(p, () => { S.view = 0; }), 2000, 'Pub match: aim view');
    await step(p, 'E-match', 'pub-side', () => ev(p, () => { S.view = 1; }), 2000, 'Pub match: side (spectator) view'); await ev(p, () => { S.view = 0; }); await p.waitForTimeout(800);
    await step(p, 'E-match', 'pub-dart-in-flight', () => ev(p, () => { if (S.cur === 0 && !S.busy) { S.busy = true; land(0, -100); } }), 180, 'a dart in flight');
    await p.waitForTimeout(3500);
    await step(p, 'E-match', 'pub-checkout', () => ev(p, () => { S.p[0].score = 40; try { if (typeof render === 'function') render(); } catch (e) {} try { if (typeof hud === 'function') hud(); } catch (e) {} }), 2500, 'on a finish (40 left): checkout state');
    await finish(p, true); await p.waitForTimeout(3000); await step(p, 'E-match', 'result-win', () => ev(p, () => {}), 500, 'result screen after a win');
    await ctx.close(); }
  { const { ctx, p } = await open({ save: 'david' }); await ev(p, () => { save.v3NewLook = 1; });
    await playMatch(p, 6, { week: 52 }); await step(p, 'E-match', 'palace-intro', async () => {}, 2500, 'Palace (Worlds) match: intro');
    for (let i = 0; i < 10 && await intro(p); i++) await p.waitForTimeout(400);
    await step(p, 'E-match', 'palace-aim', () => ev(p, () => { S.view = 0; }), 2000, 'Palace match: aim view'); await step(p, 'E-match', 'palace-side', () => ev(p, () => { S.view = 1; }), 2000, 'Palace match: side view'); await ev(p, () => { S.view = 0; });
    await finish(p, false); await p.waitForTimeout(3000); await step(p, 'E-match', 'result-loss', () => ev(p, () => {}), 500, 'result screen after a loss (Worlds)');
    await ctx.close(); }
  { const { ctx, p } = await open({ save: 'hayden' }); await ev(p, () => { save.v3NewLook = 1; });
    // promotion: a Pub career with enough to go up on this result
    await playMatch(p, 0, { final: true }); await finish(p, true); await p.waitForTimeout(3500); await step(p, 'E-match', 'final-win-result', () => ev(p, () => {}), 500, 'result after winning a Pub final');
    await step(p, 'F-progress', 'promotion-card', async () => { await ev(p, () => { const k = TOPS_S3._circ(); k.level = 0; persist(); try { TOPS_CIRCUIT.promote && TOPS_CIRCUIT.promote(k, 1, 'QA'); } catch (e) {} persist(); showHub('play'); }); }, 3000, 'hub after a promotion (level card / grant)');
    await ctx.close(); }
  // ---------- G. other modes: practice, money match, multiplayer, the Run ----------
  { const { ctx, p } = await open({ save: 'david' }); await ev(p, () => { save.v3NewLook = 1; showTitle(); }); await p.waitForTimeout(1500);
    await step(p, 'G-modes', 'multiplayer', () => ev(p, () => openMultiplayer()), 2500, 'Play a mate (multiplayer lobby)'); await ev(p, () => showTitle()); await p.waitForTimeout(1000);
    await step(p, 'G-modes', 'run-intro', () => ev(p, () => startRun()), 2500, 'The Run: intro');
    await step(p, 'G-modes', 'run-perk-pick', () => ev(p, () => { const b = [...document.querySelectorAll('#msg button')].find(x => /fresh/i.test(x.textContent)); b && b.click(); }), 3000, 'The Run: perk pick');
    await ev(p, () => { try { switchSlot && switchSlot('career'); } catch (e) {} showTitle(); }); await p.waitForTimeout(1000);
    await step(p, 'G-modes', 'practice-menu', async () => { await ev(p, () => showHub('play')); await p.waitForTimeout(1200); await clean(p); await tapSel(p, '#rbTabs [data-t="practice"]'); }, 1800, 'Practice tab');
    const prs = await ev(p, () => [...document.querySelectorAll('#rbApp button')].filter(x => x.offsetParent && !x.closest('#rbTabs') && !/^rb(Me|Menu)$/.test(x.id)).map(x => x.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)).slice(0, 8));
    for (const t of prs.slice(0, 5)) { await step(p, 'G-modes', 'practice-' + t.slice(0, 14), async () => { await p.evaluate(t => { const e = [...document.querySelectorAll('#rbApp button')].find(x => x.offsetParent && x.textContent.trim().replace(/\s+/g, ' ').startsWith(t)); e && e.click(); }, t.slice(0, 12)); await p.waitForTimeout(2500); await intro(p).catch(() => {}); }, 2500, 'Practice: ' + t);
      await ev(p, () => { try { if (typeof S !== 'undefined' && S) S.done = true; } catch (e) {} try { $('hud').hidden = true; } catch (e) {} showHub('play'); }); await p.waitForTimeout(1500); await clean(p); await tapSel(p, '#rbTabs [data-t="practice"]').catch(() => {}); await p.waitForTimeout(800); }
    await step(p, 'G-modes', 'money-match', () => ev(p, () => moneyMatch()), 3000, 'Money match');
    await ctx.close(); }
  // ---------- H. ?s4=1 (Slice 1 ceremonies) ----------
  for (const [LV, nm, wk] of [[0, 'pub', 30], [6, 'palace', 52]]) { const { ctx, p } = await open({ save: 'david', qs: '?s4=1' }); await ev(p, () => { save.v3NewLook = 1; });
    await playMatch(p, LV, { final: true, week: wk }); await step(p, 'H-s4', nm + '-final-trophy-in-pane', async () => { for (let i = 0; i < 10 && await intro(p); i++) await p.waitForTimeout(400); await ev(p, () => { S.view = 1; }); }, 2500, `?s4=1 ${nm} final: the trophy beside the oche`);
    await ev(p, () => { S.view = 0; }); await finish(p, true); for (const [t, w] of [['ceremony-1', 1800], ['ceremony-2', 2600], ['ceremony-3', 3000]]) await step(p, 'H-s4', `${nm}-${t}`, async () => {}, w, `?s4=1 ${nm} ceremony`);
    await ctx.close(); }
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(IDX, null, 1)); console.log(`${IDX.filter(x => x.file).length} shots, ${IDX.filter(x => x.err).length} errors`); IDX.filter(x => x.err).forEach(x => console.log('ERR', x.area, x.name, x.err)); await b.close(); srv.close(); })();
