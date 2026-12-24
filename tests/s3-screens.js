// Season 4 screens (was EXP-S3C Season 3). The shell shows Home + Phone (the Circuit) + Mate + Shop + Locker (Money opens from the bank balance); booking, the live event,
// a won round, an event result and a promotion all survive a page reload (the game reloads between matches, ENG-RESET), and each result
// shows once. ?s3=0 can no longer switch Season 4 off, so it shows the same tabs. Runs on Career's TOPS_S3 (tc/s3.js); results are written into save.career.circuit as a match does, then the page reloads.
// usage: node tests/s3-screens.js [dir]   (SHOTS=1 writes tests/s3_*.png at 390)
const { chromium } = require('playwright'); const path = require('path'); const dir = process.argv[2] || path.resolve(__dirname, '..');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: +(process.env.VW || 390), height: +(process.env.VH || 844) }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); } catch (e) {} }); await p.addInitScript(() => { window.__toasts = []; new MutationObserver(() => { const t = document.getElementById('s3Toast'); if (t && !t.__seen) { t.__seen = 1; window.__toasts.push(t.innerText || t.textContent); } }).observe(document, { childList: true, subtree: true }); });   /* every toast this page showed (they last 3 s) */   /* the welcome has its own test (s3-welcome.js) */ 
  const pe = []; p.on('pageerror', e => pe.push(e.message)); await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort());
  const fail = [], out = {}; const shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: path.join(__dirname, 's3_' + n + '.png') }); };
  /* CI-STABILITY 5 Dec: waits are on conditions, not fixed sleeps, so a slow runner waits longer and a fast one doesn't wait at all.
     until(fn): true once fn() holds in the page (false at the deadline; the assertion that follows still decides). Neither changes what is asserted. */
  const until = (fn, arg, ms = 30000) => p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const loaderGone = () => until(() => { const l = document.getElementById('loading'); return !l || l.classList.contains('gone') || getComputedStyle(l).display === 'none'; }, null, 120000);
  const frames = () => p.evaluate(() => new Promise(r => { const t = setTimeout(r, 1000); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); })).catch(() => {});
  const hubOpen = () => until(() => { const a = document.getElementById('rbApp'); return !!a && !a.hidden; });
  const goShown = () => until(() => { const vis = e => !!e && !e.hidden && e.offsetParent !== null; return vis(document.getElementById('s3Go')) || vis(document.querySelector('#rbApp .s4hh-go[data-hh="play"]')); });
  const sheetLike = (src, fl) => until(([src, fl]) => new RegExp(src, fl).test((document.querySelector('#s3Sheet .s3-sbox') || {}).innerText || ''), [src, fl]);
  const boot = async (qs) => { await p.goto('file://' + dir + '/index.html' + qs, { timeout: 180000 }); await p.waitForFunction(() => window.TC_API && window.C3 && typeof showHub === 'function' && typeof newCareer === 'function' && typeof persist === 'function', null, { timeout: 180000 });
    /* was an 800 ms sleep: the game's own boot ends first (netBoot marks TOPS_BOOTEND on the login when the sign-in host is unreachable), so it can't land on top of the setup below */
    await until(() => !!window.TOPS_BOOTEND, null, 60000);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; if (!save.career) newCareer(); const c = career(); if (!window.TOPS_S3FLAG) { c.stage = 'season'; if (!c.season) newSeason(c); } save.tcWelSeen = 1; persist(); $('login').hidden = true; showHub('play'); });
    /* was a 2.5 s sleep: the hub is open and the loader has lifted (the boot's own sheets and posters land before it does), then they're cleared */
    await hubOpen(); await loaderGone(); await frames(); await p.evaluate(() => { try { delete TC_API.st().welPend; } catch (e) {} document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }); };
  const look = () => p.evaluate(() => { const app = document.getElementById('rbApp'); const vis = e => !!e && !e.hidden && e.offsetParent !== null;
    return { open: !!app && !app.hidden, tabs: [...document.querySelectorAll('#rbTabs button')].map(x => x.dataset.t), sel: (document.querySelector('#rbTabs [aria-selected="true"]') || {}).dataset?.t,
      posters: document.querySelectorAll('#rbApp .s3-post').length, book: document.querySelectorAll('#rbApp [data-s3book]').length, live: !!document.querySelector('#rbApp .s3-live, #rbApp #s3Go, #rbApp .s4hh-go[data-hh="play"]') || !!(window.career && career().circuit && career().circuit.live), go: vis(document.getElementById('s3Go')) || vis(document.querySelector('#rbApp .s4hh-go[data-hh="play"]')), me: (document.getElementById('rbMe') || {}).textContent || '',
      sheet: (document.querySelector('#s3Sheet .s3-sbox') || {}).innerText || '', toast: (document.getElementById('s3Toast') || {}).innerText || (window.__toasts || []).join(' | '), lvn: (document.querySelector('#rbApp .s3-lvn') || {}).textContent || '',
      bank: (document.getElementById('rbBank') || {}).textContent, wide: document.documentElement.scrollWidth > innerWidth + 1 }; });
  const tap = async sel => { const pt = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!pt) return false; await p.touchscreen.tap(pt[0], pt[1]); await frames(); return true; };   /* was a 500 ms sleep: two frames (the tap's handler has run and drawn); each step then waits for what it needs */
  /* a tab tap can land just before the hub's own first draw puts Home back (was hidden by the old 2.5 s boot sleep): tap until the tab is the
     selected one, up to 3 times, as a player would tap again */
  const tab = async t => { for (let k = 0; k < 3; k++) { await tap('#rbTabs [data-t="' + t + '"]'); if (await until(t => (document.querySelector('#rbTabs [aria-selected="true"]') || {}).dataset?.t === t, t, 5000)) return true; } return false; };
  const reload = async () => { await boot('?s3=1'); await loaderGone(); await p.waitForTimeout(700); };   /* results wait for the loader to lift (was a 30 s cap); the 700 ms after it stays: the hub retries its result every 400 ms, and the 'no result' checks need that beat */
  // 1 flag off: old tabs, no S3 class

  await boot('?s3=0'); out.off = await look(); if (out.off.tabs.join() !== 'home,circuit,mate,shop,locker') fail.push('?s3=0 changed the Season 4 tabs: ' + out.off.tabs);
  // 2 flag on, fresh: Circuit tab at the Pub with posters
  await boot('?s3=1'); await p.evaluate(() => { localStorage.removeItem('tops_s3_seen'); newCareer(); const c = career(); c.stage = 'circuit'; persist(); }); await reload();
  out.on = await look(); await shot('1_circuit');
  if (out.on.tabs.join() !== 'home,circuit,mate,shop,locker') fail.push('tabs ' + out.on.tabs); if (out.on.sel !== 'home') fail.push('opens on ' + out.on.sel);
  if (!/pub/i.test(out.on.me)) fail.push('not at the Pub: ' + out.on.me); if (out.on.wide) fail.push('page scrolls sideways');
  await tab('circuit'); await until(() => document.querySelectorAll('#rbApp [data-s3book]').length > 0); out.phone = await look(); if (out.phone.book < 1) fail.push('Phone tab: no Book it');   /* Season 4's Phone lists events as cards, not .s3-post posters */
  // 3 book → live view; reload mid-booking keeps the live view, no result shown
  await tab('circuit'); await tap('#rbApp [data-s3book]'); await until(() => !!(window.career && career().circuit && career().circuit.live)); out.booked = await look(); if (!out.booked.live) fail.push('booking did not make the event live');
  await reload(); await goShown(); out.bookedR = await look(); await shot('2_live'); if (!out.bookedR.live || !out.bookedR.go) fail.push('after reload mid-booking: no live view / Walk on'); if (out.bookedR.sheet) fail.push('a result showed after booking: ' + out.bookedR.sheet);
  // 4 win a round (as a match would), reload → "Through" toast once
  await p.evaluate(() => { document.getElementById('rbApp').hidden = true; window.TOPS_RB = window.TOPS_RB || {}; }); await p.evaluate(() => { const k = career().circuit; k.bank = career().bank; TOPS_CIRCUIT.result(k, true); career().bank = k.bank; persist(); });   /* as a match does, while the shell is hidden */ await reload();   /* as a match does: the result lands, then the page reloads */ await goShown(); out.round = await look(); await shot('3_round');
  /* Season 4 has no 'Through' toast: the next round is on the house hub and the Phone, and the result is in the save */
  out.roundState = await p.evaluate(() => { const l = career().circuit && career().circuit.live; return l ? { round: l.round, results: (l.results || []).length } : null; }); if (!out.roundState || out.roundState.round !== 1 || out.roundState.results !== 1) fail.push('won round not kept across the reload: ' + JSON.stringify(out.roundState)); if (!out.round.go) fail.push('after a won round the next one is not offered to play');
  await reload(); await goShown(); out.round2 = await look(); if (!out.round2.go) fail.push('next round not offered after a second reload');
  // 5 win the event out (Pub night, 8-player: QF, SF, F) → result sheet, then promotion if any; reload after OK shows nothing
  const r = await p.evaluate(() => { const k = career().circuit; k.bank = career().bank; let x; do { x = TOPS_CIRCUIT.result(k, true); } while (!x.done); career().bank = k.bank; career().tier = k.level; persist(); return x; });
  await reload(); await sheetLike('winner', 'i'); out.res = await look(); await shot('4_result'); if (!/winner/i.test(out.res.sheet)) fail.push('event won: no result sheet after reload: ' + out.res.sheet);
  await tap('#s3Ok'); if (r.up) await sheetLike('up to club', 'i'); out.after = await look(); await shot('5_after');
  if (r.up && !/up to club/i.test(out.after.sheet)) fail.push('promotion moment missing: ' + out.after.sheet);
  if (r.up) await tap('#s3Ok');
  await reload(); out.again = await look(); if (out.again.sheet) fail.push('result showed again after OK: ' + out.again.sheet);
  // 6 money tab and OOM (DPNZ)
  /* NAV (8 Dec): Money lives behind the bank balance (rb.js #rbBank), the tab bar's third slot is Mate (opens Friends) */ /* flake (11-14 Dec, 'Money tab empty', the hub up and nothing else wrong): one blind tap right after a reload, when a short notice can lie over the header or the hub's own first draw can put Home back.
     The tap now waits until the balance is what a finger would hit, and is repeated up to 3 times, exactly like tab() above; what was in the way is reported when it never opens. */
  const budget = () => /tour budget/i.test((document.querySelector('#rbApp .s4h-bank, #rbApp .s3-bank') || {}).innerText || ''); out.moneyTaps = 0;
  for (let k = 0; k < 3 && !(await p.evaluate(budget)); k++) { await until(() => { const b = document.getElementById('rbBank'); if (!b) return false; const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === b || b.contains(t)); }, null, 15000);
    out.moneyTop = await p.evaluate(() => { const b = document.getElementById('rbBank'), r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t ? t.tagName + '#' + t.id + '.' + String(t.className).slice(0, 40) : null; }); out.moneyTaps++; await tap('#rbBank'); if (await until(budget, null, 10000)) break; } /* the card draws a beat after the tab (slow runner); the assertion below is unchanged */ out.money = await p.evaluate(() => (document.querySelector('#rbApp .s4h-bank, #rbApp .s3-bank') || {}).innerText || ''); await shot('6_money'); if (!/tour budget/i.test(out.money)) fail.push('Money tab empty after ' + out.moneyTaps + ' taps, on top of the balance: ' + out.moneyTop + ', tab ' + (await look()).sel);
  /* NAV (8 Dec): Money lives behind the bank balance (rb.js #rbBank), the tab bar's third slot is Mate (opens Friends) */ await tap('#rbBank'); await until(() => /tour budget/i.test((document.querySelector('#rbApp .lk-cash, #rbApp .s4h-bank, #rbApp .s3-bank') || {}).innerText || '')); /* the card draws a beat after the tab (slow runner); the assertion below is unchanged */ out.money = await p.evaluate(() => (document.querySelector('#rbApp .lk-cash, #rbApp .s4h-bank, #rbApp .s3-bank') || {}).innerText || ''); await shot('6_money'); if (!/tour budget/i.test(out.money)) fail.push('Money tab empty');
  await p.evaluate(() => { const c = career().circuit; c.level = 3; c.live = null; career().bank = 2400; career().tier = 3; persist(); localStorage.setItem('tops_s3_seen', JSON.stringify(TOPS_S3UI._snap(c))); }); await reload();
  await tab('circuit');
  /* CI 5 Dec (rc-batch4b: 'DPNZ OOM rows 0 cut 0 you 0' after 229 s): the button and the table were read on fixed sleeps; now each is waited for */
  await until(() => [...document.querySelectorAll('#rbMain button')].some(x => /^(Leaderboards|Table)/.test(x.textContent.trim())));
  await p.evaluate(() => { const e = [...document.querySelectorAll('#rbMain button')].find(x => /^(Leaderboards|Table)/.test(x.textContent.trim())); if (e) e.click(); });
  await until(() => document.querySelectorAll('#rbApp :is(.s4p-tbl li, .lk-tab li:not(.line))').length > 0); await frames(); out.oom = await p.evaluate(() => document.querySelectorAll('#rbApp :is(.s4p-tbl li, .lk-tab li:not(.line))').length); out.oomCut = await p.evaluate(() => document.querySelectorAll('#rbApp :is(.s4p-tbl li, .lk-tab li:not(.line)).cut').length); out.oomYou = await p.evaluate(() => document.querySelectorAll('#rbApp :is(.s4p-tbl li, .lk-tab li:not(.line)).you').length);   /* Season 4's Order of Merit (tc/s4phone.js): 13 rows, the 10th marked as the cut line (the Trans-Tasman places), You among them */ await shot('7_oom'); if (out.oom !== 13 || out.oomCut !== 1 || out.oomYou !== 1) fail.push('DPNZ OOM rows ' + out.oom + ' cut ' + out.oomCut + ' you ' + out.oomYou);
  // 7b Best Leg record: Career's tops:bestleg (fired at the leg end) shows a banner that takes no taps, then the big moment on the next screen
  out.bl = await p.evaluate(() => { window.dispatchEvent(new CustomEvent('tops:bestleg', { detail: { darts: 14, prev: 15, kind: 'new', name: 'Hayden' } })); const b = document.getElementById('s3Rec'); return b ? { t: b.innerText, pe: getComputedStyle(b).pointerEvents } : null; });
  if (!out.bl || !/14 darts/i.test(out.bl.t) || out.bl.pe !== 'none') fail.push('record banner ' + JSON.stringify(out.bl));
  await reload(); await sheetLike('record', 'i'); out.blm = await look(); await shot('7b_record'); if (!/new season 3 record/i.test(out.blm.sheet) || !/14/.test(out.blm.sheet)) fail.push('record moment after reload: ' + out.blm.sheet);
  await tap('#s3Ok'); await reload(); out.blm2 = await look(); if (/record/i.test(out.blm2.sheet)) fail.push('record moment showed twice');
  // 8 creator: ONE player row (Overseer 14:52). With Engine's Season 3 creator (s3Creator, #s3Cre PLAYER portraits) in the build, the shell's
  //   'Your player' row never appears; without it, the shell's row stands in (stubbed bases).
  out.cr = await p.evaluate(() => { const eng = typeof s3Creator === 'function'; const look0 = JSON.stringify(save.look || {});
    if (!eng && !window.TOPS_S3_BASES) { window.TOPS_S3_BASES = [{ id: 'ray', name: 'Ray', tag: 'The Veteran', look: { model: 'brian', hair2: 'short' } }, { id: 'mia', name: 'Mia', tag: 'The Ace', look: { model: 'megan', sex: 'f', hair2: 'pony' } }]; window.TOPS_S3_LOOK = id => { const b = TOPS_S3_BASES.find(x => x.id === id); return b ? JSON.parse(JSON.stringify(b.look)) : null; }; }
    if (!eng) save.look = {};
    showCreator(false); const vis = e => !!e && !e.hidden && e.getClientRects().length > 0;
    const mine = document.getElementById('s3Base'), theirs = document.getElementById('s3Cre');
    const rows = [...document.querySelectorAll('#creator .field > .label')].filter(l => vis(l) && /^(your )?player$/i.test(l.textContent.trim())).length;
    const heads = [...document.querySelectorAll('#s3Cre [data-pt]')].map(i => { const im = i.querySelector('img'); return im ? im.getAttribute('src') : ''; });
    if (eng) return { eng, rows, mine: !!mine, theirs: vis(theirs), heads, lookSame: JSON.stringify(save.look || {}) === look0 };
    const first = save.look.s3base; const b = mine && mine.querySelector('[data-b="' + TOPS_S3_BASES[TOPS_S3_BASES.length - 1].id + '"]'); if (b) b.click();
    return { eng, rows, mine: !!mine, first, after: save.look.s3base, pressed: (document.querySelector('#s3Base [aria-pressed="true"]') || {}).dataset?.b }; });
  if (out.cr.rows !== 1) fail.push('creator shows ' + out.cr.rows + ' player rows, want 1: ' + JSON.stringify(out.cr));
  if (out.cr.eng && (out.cr.heads.length !== 5 || out.cr.heads.some((h, k) => !/^s3\/assets\/creator\/head_\w+\.png/.test(h)))) fail.push('creator PLAYER row heads: ' + JSON.stringify(out.cr.heads));
  if (out.cr.eng) { if (out.cr.mine || !out.cr.theirs) fail.push('with Engine\'s creator: ' + JSON.stringify(out.cr)); }
  else if (!out.cr.mine || !out.cr.first || out.cr.after === out.cr.first || out.cr.pressed !== out.cr.after) fail.push('base pick did not apply ' + JSON.stringify(out.cr));
  await shot('8_creator');
  // 7 hidden switch: 5 taps on the version label flips the device flag
  out.hidden = await p.evaluate(() => { const v = document.createElement('p'); v.id = 'tlVer'; document.body.appendChild(v); const rl = location.reload; let n = 0; for (let i = 0; i < 5; i++) v.click(); return localStorage.getItem('tops_s3'); });
  if (out.hidden !== '0') fail.push('hidden switch did not turn S3 off: ' + out.hidden);
  if (pe.length) fail.push('page errors ' + pe.join('; ').slice(0, 200));
  console.log(JSON.stringify(out)); console.log(fail.length ? 's3-screens FAIL: ' + fail.join('; ') : 's3-screens PASS'); await b.close(); process.exit(fail.length ? 1 : 0); })();
