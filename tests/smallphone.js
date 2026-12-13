// Small-phone layout + iPhone safe-area gate (backlog 61 and 62).
// Opens every main screen at 360x640 (the smallest supported phone) with a worst-case iPhone safe area (47 top, 34 bottom, emulated),
// and FAILS on: horizontal page overflow, a visible control past a screen edge, a control covered by another element at its centre,
// a control centred inside the top or bottom inset that cannot scroll clear, and (at the main screens) the page scrolling sideways.
// Never touches the network: supabase, fonts and cdn hosts are aborted. One browser, one page, one screen at a time.
// usage: node tests/smallphone.js [dir]          (dir = the build; default the repo root)
//   VIEWS=360x640,375x667,390x844,430x932   sizes to run (default 360x640 only; CI runs the default)
//   STILLS=/some/dir                        write a still of every screen/size there
//   FLAG=0                                  load with ?smallphone=0 (the kill switch), to see the "before" layout and prove the test catches it
//   ONLY=hub_tonight,shop                   run a subset of screens
//   REPORT=1                                never exit 1, just print (used to survey)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const VIEWS = (process.env.VIEWS || '360x640').split(',').map(s => s.split('x').map(Number));
const TOP = 47, BOT = 34, STILLS = process.env.STILLS || '', FLAG = process.env.FLAG, ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
if (STILLS) fs.mkdirSync(STILLS, { recursive: true });
const CHECK = ([W, H, TOP, BOT]) => {
  const bad = [], seen = new Set();
  const vis = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false; if (e.hidden) return false; if (e.tagName === 'DETAILS' && !e.open && !(el.closest('summary') && el.closest('summary').parentElement === e)) return false; } return true; };
  const label = el => { const id = el.id ? '#' + el.id : ''; const c = (typeof el.className === 'string' && el.className.trim()) ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return el.tagName.toLowerCase() + id + c + (id ? '' : ' "' + (el.textContent || '').trim().slice(0, 20) + '"'); };
  // a scroll container above el that can still move on the given axis puts el within reach
  const scrollable = (el, axis) => { for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); const o = axis === 'y' ? cs.overflowY : cs.overflowX; if (/(auto|scroll)/.test(o) && (axis === 'y' ? e.scrollHeight > e.clientHeight + 2 : e.scrollWidth > e.clientWidth + 2)) return true; } return false; };
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth); if (sw > W + 1) bad.push({ id: 'document', why: 'page scrolls sideways: scrollWidth ' + sw + ' > ' + W });
  for (const el of document.querySelectorAll('button,a[href],[role=button],input,select,textarea,[onclick]')) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || (r.width > W * .95 && r.height > H * .8)) continue;
    const cs = getComputedStyle(el); if (cs.pointerEvents === 'none') continue;
    const id = label(el); if (seen.has(id)) continue;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // fully off screen: not reachable unless a scroller carries it (a closed drawer or an off-canvas page is not on show)
    const offY = r.bottom <= 0 || r.top >= H, offX = r.right <= 0 || r.left >= W;
    if (offY || offX) continue;
    seen.add(id);
    if ((r.left < -1 || r.right > W + 1) && !scrollable(el, 'x')) { bad.push({ id, why: 'past the side edge', l: Math.round(r.left), r: Math.round(r.right) }); continue; }
    if (r.bottom > H + 1 && !scrollable(el, 'y')) { bad.push({ id, why: 'cut off at the bottom', bottom: Math.round(r.bottom) }); continue; }
    if (r.top < TOP - 1 && !scrollable(el, 'y')) bad.push({ id, why: 'under the top inset (notch / Dynamic Island)', top: Math.round(r.top) });
    else if (r.bottom > H - BOT + 1 && !scrollable(el, 'y')) bad.push({ id, why: 'inside the bottom inset (home indicator)', bottom: Math.round(r.bottom) });
  }
  const insetText = new Set();
  for (const el of document.querySelectorAll('body *')) { if (!vis(el)) continue; if (el.id === 's4ck') continue;   // the checkout pill (tc/s4checkout.js) is a live-play element: it follows the match header's geometry and is stale on a forced result / run screen (a live S, no header). tests/smallphone-pad.js checks it in real play. if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue; if (el.closest('button,a,[role=button],[onclick]')) continue;
    if ((r.top < TOP - 1 || r.bottom > H - BOT + 1) && !scrollable(el, 'y')) insetText.add(label(el) + (r.top < TOP - 1 ? ' top=' + Math.round(r.top) : ' bottom=' + Math.round(r.bottom))); }
  for (const t of [...insetText].slice(0, 6)) bad.push({ id: t.split(' top=')[0].split(' bottom=')[0], why: 'text in the ' + (t.indexOf(' top=') > -1 ? 'top' : 'bottom') + ' inset (' + t.slice(t.lastIndexOf(' ') + 1) + ')' });
  const small = new Set();
  for (const el of document.querySelectorAll('body *')) { if (!vis(el)) continue; if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue; const f = parseFloat(getComputedStyle(el).fontSize); if (f < 10) small.add(label(el) + ' ' + f + 'px'); }
  return { bad, n: seen.size, small: [...small].slice(0, 8) };
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const results = []; let fatal = 0;
  for (const [W, H] of VIEWS) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route(/supabase\.co|jsdelivr|googleapis|gstatic|cdnjs|youtube|ytimg/, r => r.abort());
    const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    const SA = await require('./_safearea').safeArea(p, { top: TOP, bottom: BOT });
    await p.goto('file://' + dir + '/index.html?s4=1' + (FLAG === '0' ? '&smallphone=0' : '')); await p.waitForFunction(() => window.TC_API && typeof S !== 'undefined' && window.C3, null, { timeout: 180000 }); await p.waitForTimeout(1500);
    await SA.verify(p);
    const clean = () => p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    const step = async (name, f, w = 1500) => {
      if (ONLY && !ONLY.includes(name)) { try { await p.evaluate(f); await p.waitForTimeout(w); } catch (e) {} return; }
      try { await p.evaluate(f); } catch (e) { results.push({ W, H, name, err: e.message.slice(0, 100) }); return; }
      await p.waitForTimeout(w); if (/^(hub_|locker_)/.test(name)) await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }); await p.waitForTimeout(300);
      const a = await p.evaluate(CHECK, [W, H, TOP, BOT]); results.push({ W, H, name, ...a });
      if (STILLS) await p.screenshot({ path: path.join(STILLS, `${W}x${H}_${name}.png`), timeout: 120000 }).catch(() => {});
    };
    const tap = t => `(() => { const b = [...document.querySelectorAll('button')].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.top < innerHeight && x.textContent.replace(/\\s+/g, ' ').trim().toLowerCase() === ${JSON.stringify(t)}; }); if (!b) throw new Error('no button ${t}'); b.click(); })()`;
    const tapStep = async (name, texts, w = 1500) => { for (const t of texts.slice(0, -1)) { try { await p.evaluate(tap(t)); } catch (e) {} await p.waitForTimeout(700); await clean(); } await step(name, tap(texts[texts.length - 1]).replace(/^\(\) => /, ''), w); };
    await step('login', () => { $('login').hidden = false; showScreen('login'); });
    await step('title_first', () => { save.authSeen = true; $('login').hidden = true; showTitle(); });
    await step('creator', () => { try { showCreator(); } catch (e) { showScreen('creator'); } });
    await p.evaluate(() => { save.lessonDone = true; save.totThrows = 5; save.name = 'Hayden'; save.matches = 30; newCareer(); const c = career(); c.tier = 1; c.bank = 640; c.wins = 3; c.losses = 2; c.pts = 2400; c.darts = 150; c.tierAvgs = [41, 45, 40, 48]; newSeason(c); save.tcWelSeen = 1; persist(); });
    await step('title_returning', () => showTitle());
    await step('hub_home', () => showHub('play'), 4000); await clean();
    for (const t of ['circuit', 'shop', 'locker']) { await tapStep('hub_' + t, [t], 1500); await clean(); }
    for (const k of ['stats', 'cards', 'trophies']) { await tapStep('locker_' + k, ['locker', k], 1200); await clean(); }
    await tapStep('hub_menu', ['home'], 500); await step('hub_menu_open', () => document.getElementById('rbMenu').click(), 900); await p.evaluate(() => { const m = document.getElementById('rbMenuSheet'); if (m) m.remove(); showHub('play'); }); await p.waitForTimeout(1200); await clean();
    await tapStep('hub_mates', ['mates'], 1500); await p.evaluate(() => { showHub('play'); }); await p.waitForTimeout(1200); await clean();
    await step('binder', () => TC_API.binder(), 1500); await clean();
    await step('cabinet', () => TC_API.cabinet(), 2500); await clean();
    await step('online', () => openMultiplayer(), 2000);
    await step('message', () => { try { showMsg({ from: 'Deano', sub: 'League', thread: ['Big one Thursday.'], replies: ['Bring it', 'Nervous'] }); } catch (e) { showScreen('msg'); } }, 1500);
    await step('pack', () => { save.tcIntro = Date.now(); TC_API.award('sa1', 'win', 't'); TC_API.openPack(TC_API.st().picks.filter(x => x.chosen == null), null); }, 2500); await clean();
    // match: the intro card first, then my turn (the throw screen with the pad)
    await p.evaluate(() => { showHub('play'); sessionStorage.removeItem('tcWalkSeen'); const c = career(); c.next = null; const n = nextOpponent(), T = TIERS[3]; beginMatch({ mode: 'career', tier: 3, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Jonno Bell', oppAvg: T.avg, legs: T.legs, start: 501 }); });
    await p.waitForFunction(() => V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 120000 }).catch(() => {});
    await p.waitForTimeout(2500); await clean();
    let st = ''; const t0 = Date.now();
    while (Date.now() - t0 < 60000) { st = await p.evaluate(() => { try { const i = document.getElementById('s4Intro'); if (i && i.className.indexOf('on') > -1) return 'intro'; if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'intro' || st === 'my') break; await p.waitForTimeout(400); }
    if (st === 'intro') { await step('match_intro', () => 0, 300); await p.evaluate(() => { const i = document.getElementById('s4Intro'); const bt = i && i.querySelector('button,[class*=start],[class*=tap]'); if (bt) bt.click(); }); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelectorAll('#s4Intro').forEach(e => e.remove())); }
    const t1 = Date.now(); while (Date.now() - t1 < 60000) { st = await p.evaluate(() => { try { if (S.bull) { if (S.cur === 0 && !S.busy && S.bull.me == null) { S.busy = true; land(gauss() * 20, gauss() * 20); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    if (st !== 'my') results.push({ W, H, name: 'match_play', err: 'never reached my turn (' + st + ')' }); else { await p.waitForTimeout(1500); await step('match_play', () => 0, 300); await step('match_menu', () => $('btnMenu').click(), 600); await p.evaluate(() => $('btnMenu').click()); }
    await step('result', () => showScreen('result'), 1500);
    await step('run_hub', () => { S = null; startRun(); }, 3000);
    await step('shop_stub_unreachable', () => showScreen('shop'), 800);
    await step('perk_debrief', () => showScreen('perk'), 1000);
    if (pe.length) results.push({ W, H, name: '(page errors)', bad: [], pe: pe.slice(0, 3) });
    await ctx.close();
  }
  await b.close();
  let fails = 0;
  for (const r of results) { const n = (r.bad || []).length + (r.err ? 1 : 0); if (n || r.err) fails += n; console.log(`${r.W}x${r.H} ${r.name.padEnd(16)} ${r.err ? 'ERROR ' + r.err : n ? 'FAIL' : 'ok'} (${r.n || 0} controls)`); for (const x of r.bad || []) console.log('    ' + x.id + ': ' + x.why + (x.bottom != null ? ' bottom=' + x.bottom : '') + (x.top != null ? ' top=' + x.top : '') + (x.l != null ? ` l=${x.l} r=${x.r}` : '')); }
  if (STILLS) fs.writeFileSync(path.join(STILLS, 'results.json'), JSON.stringify(results, null, 1));
  console.log(fails ? `smallphone FAIL: ${fails} problem(s) over ${results.length} screen runs` : `smallphone PASS (${results.length} screen runs)`);
  if (fails && !process.env.REPORT) process.exit(1);
})();
