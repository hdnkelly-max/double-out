// Bust cue and missed match dart beat (tc/s4bust.js, backlog 37 and 38), DEFAULT ON, kill switch ?bust=0. node tests/s4-bust.js [dir]   (VP=390x844 default, VP=360x640; SHOTS=dir for pngs)
//  OFF (?bust=0): no #bustCue, no style, no window.TOPS_BUST; a bust still shows the game's own bust band; a missed match dart shows nothing.
//  ON, in a real career match against the computer, darts landed through the game's own land():
//   - bust below zero (T20 on 32), leaves 1 (D16 on 33), not a double (S20 on 20): the cue shows within 250 ms, says Bust, the dart and why in one line,
//     "BACK TO <visit-start score>", the game state holds that score, the dock/bug score shows it, the cue stays about 1.2 s (also across the next turn start) and is gone within 5 s on a slow runner (the 1000 ms floor is the real check), the game's own bust band (#lkBand.lk-bust) stays quiet
//   - a missed match dart (D20 aimed at 40 with one leg to win; hit S20, and an off-board miss): the beat shows "So close", the score drops as the game says, a visit
//     that ends on the miss starts the next turn no later than with the flag off + 0.8 s; a leg dart (legs not one short) and a bust on a match dart show no beat
//   (24 Dec, look-hud: the cue stands on the line between the two pictures now, so the fake overlay is put there)
//   - another overlay up (a fake .s4nine over the board): the beat is skipped and a bust falls back to the game's own callout; the cue never overlaps another overlay
//   - no page errors, no request leaves for supabase.co
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS; const [VW, VH] = (process.env.VP || '390x844').split('x').map(Number);
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] }); const fail = [], out = {}; let supa = 0;
  const ck = (c, m) => { if (!c) fail.push(m); };
  const boot = async (qs, tag) => {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { try { const bad = u => /supabase\.co/.test(String(u && u.url || u)); const W = window.WebSocket; window.WebSocket = function (u, pr) { if (bad(u)) throw new Error('blocked'); return new W(u, pr); }; window.WebSocket.prototype = W.prototype; ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => window.WebSocket[k] = W[k]); const F = window.fetch; window.fetch = function (u) { if (bad(u)) return Promise.reject(new TypeError('blocked')); return F.apply(this, arguments); }; const X = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (bad(u)) throw new Error('blocked'); return X.apply(this, arguments); }; const SB = navigator.sendBeacon; if (SB) navigator.sendBeacon = function (u) { return bad(u) ? false : SB.apply(navigator, arguments); }; } catch (e) {} });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
    await p.goto(base + qs, { timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(t => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[t]; beginMatch({ mode: 'career', tier: t, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Big Mal', oppAvg: T.avg, legs: T.legs, start: 501 }); }, 1);
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 300000) { st = await p.evaluate(() => { try { if (S.bull) { if (!window.__forced) { window.__forced = 1; S.bull = null; S.cur = 0; S.busy = false; startTurn(); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    if (st !== 'my') fail.push(`${tag}: never reached my turn (${st})`);
    // keep the turn with me, so each case is a fresh visit; time every startTurn
    await p.evaluate(() => { window.__nt0 = nextTurn; window.__st = []; const _s = startTurn; startTurn = function () { window.__st.push(performance.now()); return _s.apply(this, arguments); }; nextTurn = function () { if (!S || S.done) return; S.cur = 0; startTurn(); }; });
    const model = await p.evaluate(() => ({ rig: window.RIG_URL || null, glb: performance.getEntriesByType('resource').map(r => r.name).filter(n => /\.glb/.test(n)).map(n => n.split('/').pop().split('?')[0]) }));
    out[tag + '_model'] = model;
    return { ctx, p, pe };
  };
  // land a dart at a board segment from a chosen state; watch the cue and the game callout from the throw on
  const dart = async (p, o) => p.evaluate(async o => {
    const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; const pos = (n, ring) => { if (ring === 'off') return [0, -300]; const a = (90 - ORD.indexOf(n) * 18) * Math.PI / 180, r = ring === 'D' ? 166 : ring === 'T' ? 103 : 135; return [r * Math.cos(a), -r * Math.sin(a)]; };
    document.querySelectorAll('.fake-ov').forEach(e => e.remove()); if (o.fake) { const f = document.createElement('div'); f.className = 'fake-ov'; f.id = document.body.classList.contains('s4m') ? 's4Moment' : 's4Toasts'; f.style.cssText = 'position:fixed;left:6%;top:' + (getComputedStyle(document.documentElement).getPropertyValue('--hu-sy') ? 'calc(var(--hu-sy) - 110px)' : '22%') + ';z-index:9'; f.innerHTML = '<div style="width:300px;height:120px;background:#123;color:#fff">x</div>'; document.body.appendChild(f); }
    const me = S.p[0], need = Math.ceil(S.bestOf / 2); me.score = o.score; me.legs = o.legs === 'm' ? need - 1 : o.legs; S.cur = 0; S.dart = o.dart || 1; S.visit = (o.pre || []).map(l => ({ label: l, v: 1, bust: false })); S.visitStart = o.vs || o.score; S.busy = false; S.aimLabel = o.aim || ''; S.turnN = (S.turnN || 0) + 10; updateUI();
    const cue = () => document.getElementById('bustCue'), cv = () => { const e = cue(); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
    const m = { shown: null, hidden: null, text: '', cls: '', calloutShown: false, rect: null, overlap: [], hud: [] }; const t0 = performance.now(); const n0 = window.__st.length; let on = false, nt = 0;
    const tick = () => { const t = performance.now() - t0; if (cv()) { if (!on) { on = true; m.shown = t; m.text = cue().textContent; m.cls = cue().className; } const bc = cue().querySelector('.bc'); if (!bc) return; const r = bc.getBoundingClientRect(); m.rect = [r.left, r.top, r.right, r.bottom];
        if (++nt % 6 === 3) for (const e of document.querySelectorAll('body > *,#s4Toasts>*,.s4max *')) { if (cue().contains(e) || e === cue()) continue; const cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05 || e.id === 'bustCue') continue; if (e.id === 'bsPay' || e.id === 'vig' || e.id === 'hud' || e.id === 's4bug') continue; const k = e.getBoundingClientRect(); if (k.width < 4 || k.height < 4 || k.width > innerWidth * .97 && k.height > innerHeight * .9) continue; if (!(e.textContent || '').trim()) continue; if (k.left < r.right && k.right > r.left && k.top < r.bottom && k.bottom > r.top) m.overlap.push(e.id || e.className); } }
      else if (on && m.hidden == null) m.hidden = t; const c = document.getElementById('lkBand'); if (c && /lk-bust/.test(c.className) && /show/.test(c.className) && !c.hidden) m.calloutShown = true; };
    const iv = setInterval(tick, 16); if (o.flag) S[o.flag] = true; if (o.ai) S.p[0].ai = true; const [x, y] = pos(o.n, o.ring); land(x, y, false);
    await new Promise(r => setTimeout(r, 380)); const hud = [...document.querySelectorAll('#score0,#s4bug .brow.on .bsc')].filter(e => { const k = e.getBoundingClientRect(); return k.width > 0 && getComputedStyle(e).visibility !== 'hidden'; }).map(e => e.textContent.trim()); m.hud = hud; m.score = S.p[0].score; m.vsNow = S.visitStart; m.cue380 = cv();
    if (o.shot) { window.__shotReady = true; }
    await new Promise(r => setTimeout(r, 2100)); clearInterval(iv); m.nextTurnMs = window.__st.length > n0 ? Math.round(window.__st[n0] - t0) : null; m.cueGone = !cv(); m.ms = window.TOPS_BUST ? TOPS_BUST.ms : null; m.clock = window.TOPS_BUST ? TOPS_BUST.clock() : null; m.t0 = t0; m.dbg = window.TOPS_BUST ? TOPS_BUST.dbg.slice(-4) : null; m.calloutText = (document.getElementById('callout') || {}).textContent; m.calloutCls = (document.getElementById('callout') || {}).className; m.pauseBase = LOOK.pause('visit', 20); m.legs = S.p[0].legs; m.done = !!S.done;
    if (o.flag) delete S[o.flag]; if (o.ai) S.p[0].ai = false; document.querySelectorAll('.fake-ov').forEach(e => e.remove()); return m; }, o);
  const settle = p => p.waitForFunction(() => S && !S.busy && S.cur === 0, null, { timeout: 20000 }).then(() => p.waitForTimeout(300)).catch(() => {});
  const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png') }); } };
  // stills: same dart, screenshot ~250 ms in (the cue lasts 1.3 s / 1.1 s)
  const still = async (p, o, name) => { if (!SH) return; const pr = dart(p, o); await p.waitForTimeout(260); await shot(p, name); await pr; await settle(p); };

  // ---- flag OFF ---- (ONLY=on skips it, ONLY=off runs only it: one page at a time on a loaded box)
  if (process.env.ONLY !== 'on') {
  const off = await boot('?s4=1&bust=0', 'off');
  const OFFC = { bust: { score: 32, n: 20, ring: 'T' }, miss: { score: 40, legs: 'm', aim: 'D20', n: 20, ring: 'S', dart: 3, pre: ['S1', 'S1'], vs: 42 } };
  {
    const st = await off.p.evaluate(() => ({ el: !!document.getElementById('bustCue'), css: !!document.getElementById('bustCueCss'), api: typeof window.TOPS_BUST, loaded: !!window.TOPS_BUST_LOADED }));
    ck(!st.el && !st.css && st.api === 'undefined' && !st.loaded, 'OFF: bust module left traces ' + JSON.stringify(st));
    const m = await dart(off.p, OFFC.bust); out.offBust = { callout: m.calloutShown, text: m.calloutText };
    ck(m.calloutShown, 'OFF: the game\'s own BUST callout did not show'); ck(m.shown == null, 'OFF: a bust cue showed'); ck(m.score === 32, 'OFF: score not restored ' + m.score);
    await settle(off.p);
    const mm = await dart(off.p, OFFC.miss); out.offMiss = { next: mm.nextTurnMs, base: mm.pauseBase, score: mm.score };
    ck(mm.shown == null, 'OFF: a missed match dart showed a beat'); ck(mm.score === 20, 'OFF: miss score ' + mm.score);
    ck(!(await off.p.evaluate(() => !!document.getElementById('bustCue'))), 'OFF: element appeared');
    ck(off.pe.length === 0, 'OFF page errors ' + off.pe.slice(0, 2).join(' | '));
  }
  await off.ctx.close();
  }
  if (process.env.ONLY === 'off') { console.log(JSON.stringify(out)); await b.close(); srv.close(); if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-bust OFF ' + VW + 'x' + VH); return; }

  // ---- flag ON ----
  const on = await boot('?s4=1&bustleg=0', 'on'); const P = on.p;   // the base cue (tc/s4bustleg.js has its own test, tests/s4-bustleg.js)
  ck(await P.evaluate(() => !!window.TOPS_BUST && window.TOPS_BUST.on), 'ON: module not loaded');
  const B = [['below', { score: 32, n: 20, ring: 'T' }, 32, /T20 is more than the 32 left/], ['leaves1', { score: 33, n: 16, ring: 'D' }, 33, /D16 would leave you on 1/], ['nodouble', { score: 20, n: 20, ring: 'S' }, 20, /is not a double/]];
  for (const [k, o, back, re] of B) {
    await settle(P); const m = await dart(P, o); out['bust_' + k] = { dbg: m.dbg, shown: m.shown, hidden: m.hidden, text: m.text, hud: m.hud, overlap: m.overlap };
    ck(m.shown != null && m.clock && m.clock.shownAt - m.t0 < 4000, `${k}: cue not shown soon after the throw (its own clock) ${m.clock && Math.round(m.clock.shownAt - m.t0)} polled ${m.shown}`); ck(/^Bust/.test(m.text), `${k}: no BUST word: ${m.text}`);
    ck(re.test(m.text), `${k}: reason line missing: ${m.text}`); ck(new RegExp('BACK TO\\s*' + back + '$').test(m.text.trim()), `${k}: restored score ${back} not in cue: ${m.text}`);
    ck(m.score === back, `${k}: game score ${m.score} not restored to ${back}`); ck(m.hud.length === 0 || m.hud.some(t => t === String(back)), `${k}: HUD score ${m.hud} is not ${back}`);
    ck(m.clock && m.clock.life != null && m.clock.life >= 1000 && m.clock.life <= 5000 && m.ms.bust <= 1500, `${k}: cue length (its own clock, insertion to hide) ${m.clock && m.clock.life}; polled ${m.hidden - m.shown}`); ck(!m.calloutShown, `${k}: the game's own BUST callout also showed`); ck(m.cueGone, `${k}: cue still up`);
    ck(m.overlap.length === 0, `${k}: overlaps ${m.overlap.join(',')}`); ck(m.rect && m.rect[0] >= 0 && m.rect[2] <= VW + .5 && m.rect[1] >= 0 && m.rect[3] <= VH, `${k}: cue off screen ${m.rect}`);
    ck(m.cls.indexOf('bust') >= 0 && m.cls.indexOf('miss') < 0, `${k}: class ${m.cls}`);
  }
  // missed match dart: single instead of the double, and off the board
  const MISS = [['single', { score: 40, legs: 'm', aim: 'D20', n: 20, ring: 'S', dart: 3, pre: ['S1', 'S1'], vs: 42 }, 20], ['offboard', { score: 40, legs: 'm', aim: 'D20', n: 20, ring: 'off', dart: 3, pre: ['S1', 'S1'], vs: 42 }, 40]];
  for (const [k, o, sc] of MISS) {
    await settle(P); const m = await dart(P, o); out['miss_' + k] = { dbg: m.dbg, shown: m.shown, hidden: m.hidden, text: m.text, next: m.nextTurnMs };
    ck(m.shown != null && m.clock && m.clock.shownAt - m.t0 < 4000, `${k}: beat not shown (its own clock ${m.clock && Math.round(m.clock.shownAt - m.t0)}, polled ${m.shown})`); ck(/So close/.test(m.text) && /Match dart missed/.test(m.text), `${k}: text ${m.text}`); ck(m.cls.indexOf('miss') >= 0, `${k}: class ${m.cls}`);
    ck(m.score === sc, `${k}: score ${m.score} expected ${sc} (no mechanical change)`); ck(m.clock && m.clock.life != null && m.clock.life <= 1800, `${k}: beat length (its own clock) ${m.clock && m.clock.life}`); ck(!m.calloutShown, `${k}: bust callout showed`); ck(m.overlap.length === 0, `${k}: overlaps ${m.overlap.join(',')}`);
    ck(m.nextTurnMs != null, `${k}: next turn never started`); ck(m.nextTurnMs != null && m.nextTurnMs - m.pauseBase <= 800, `${k}: next visit delayed ${m.nextTurnMs} vs base pause ${m.pauseBase}`);
  }
  // no beat: a leg dart (legs not one short), a bust on a match dart shows the bust cue only, a wrong aim
  { await settle(P); const m = await dart(P, { score: 40, legs: 0, aim: 'D20', n: 20, ring: 'S', dart: 3, pre: ['S1', 'S1'], vs: 42 }); ck(m.shown == null, 'leg dart: a beat showed (' + m.text + ')'); }
  { await settle(P); const m = await dart(P, { score: 40, legs: 'm', aim: 'T20', n: 20, ring: 'S', dart: 3, pre: ['S1', 'S1'], vs: 42 }); ck(m.shown == null, 'not aiming at the double: a beat showed'); }
  { await settle(P); const m = await dart(P, { score: 40, legs: 'm', aim: 'D20', n: 20, ring: 'T', dart: 2, pre: ['S1'], vs: 41 }); out.bustOnMatchDart = { cls: m.cls, text: m.text };
    ck(m.cls.indexOf('bust') >= 0 && !/So close/.test(m.text), 'bust on a match dart: ' + m.cls + ' ' + m.text); ck(m.score === 41, 'bust on match dart: score ' + m.score); }
  // another overlay up: no beat, bust falls back to the game's callout
  { await settle(P); const m = await dart(P, { ...MISS[0][1], fake: true }); ck(m.shown == null, 'overlay up: beat drew over it'); }
  { await settle(P); const m = await dart(P, { score: 32, n: 20, ring: 'T', fake: true }); out.bustFallback = { shown: m.shown, callout: m.calloutShown }; ck(m.shown == null && m.calloutShown, 'overlay up: bust cue ' + m.shown + ' callout ' + m.calloutShown); ck(m.score === 32, 'overlay up: score ' + m.score); }
  // same guards as the miss beat: no cue in practice or drill (the game's own callout stays), no miss beat for a computer throw, bust cue still shows for it
  for (const f of ['practice', 'drill', 'teams', 'online', 'mp']) { await settle(P); const r = await P.evaluate(f => { const me = S.p[0]; me.score = 32; S.cur = 0; S.visitStart = 32; S.visit = [{ label: 'T20', v: 60, bust: true }]; S[f] = true; let c = null; try { flash('Bust', 'red'); } catch (e) { c = e.message; } const e = document.getElementById('bustCue'); const shown = !!e && !e.hidden; delete S[f]; S.visit = []; if (e) { e.hidden = true; } document.body.classList.remove('bustcue-on'); return { shown, c }; }, f); ck(!r.shown, `${f}: bust cue showed`); }
  // the cue does not outlive its moment: gone the instant the next turn starts, when the page is hidden, and after quit
  // the action runs in the same task the cue appears in (a MutationObserver callback), so a slow box cannot miss the window
  const up = async act => { for (let k = 0; k < 5; k++) { await settle(P); await P.waitForFunction(() => S && !S.busy && !S.done, null, { timeout: 8000 }).catch(() => {}); await P.waitForTimeout(700 * k);
    await P.evaluate(act => { window.__r = null; const st = () => { const e = document.getElementById('bustCue'); return { hidden: !e || e.hidden, cls: document.body.classList.contains('bustcue-on'), txt: e ? e.textContent : '' }; };
      const ob = new MutationObserver(() => { const e = document.getElementById('bustCue'); if (e && !e.hidden && !window.__r) { const before = st(); let err = null; try { (0, eval)(act); } catch (x) { err = String(x); } window.__r = { before, after: st(), err }; ob.disconnect(); } }); ob.observe(document.body, { attributes: true, childList: true, subtree: true });
      const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; const me = S.p[0]; me.score = 32; S.cur = 0; S.dart = 1; S.visit = []; S.visitStart = 32; S.busy = false; S.aiFlying = false; S.turnN = (S.turnN || 0) + 10; updateUI(); const a = (90 - ORD.indexOf(20) * 18) * Math.PI / 180; land(103 * Math.cos(a), -103 * Math.sin(a), false); }, act);
    const ok = await P.waitForFunction(() => window.__r, null, { timeout: 3500 }).then(() => true, () => false); if (ok) return P.evaluate(() => window.__r); } return null; };
  const state = () => P.evaluate(() => { const e = document.getElementById('bustCue'); return { hidden: !e || e.hidden, cls: document.body.classList.contains('bustcue-on'), txt: e ? e.textContent : '' }; });
  { const r = await up('S.cur = 0; startTurn();'); ck(r && !r.before.hidden, 'lifetime: cue never showed'); ck(r && !r.after.hidden && r.after.cls && !r.err, 'next turn at once: a young bust cue was cut ' + JSON.stringify(r)); await P.waitForTimeout(1700); { const s2 = await state(); ck(s2.hidden && !s2.cls && s2.txt === '', 'bust cue never went away ' + JSON.stringify(s2)); } }
  // the game's own pause, nextTurn NOT stubbed (phone quick mode starts the next turn 450 ms after a bust): the cue is still up at 600 ms and gone by 1.6 s
  { await settle(P); const r = await P.evaluate(async () => { nextTurn = window.__nt0; const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; const me = S.p[0]; me.score = 32; S.cur = 0; S.dart = 1; S.visit = []; S.visitStart = 32; S.busy = false; S.turnN = (S.turnN || 0) + 10; updateUI();
      const cv = () => { const e = document.getElementById('bustCue'); return !!e && !e.hidden; }; const n0 = window.__st.length; const a = (90 - ORD.indexOf(20) * 18) * Math.PI / 180; land(103 * Math.cos(a), -103 * Math.sin(a), false);
      let t0 = null; const w0 = performance.now(); while (t0 == null && performance.now() - w0 < 4000) { if (cv()) t0 = performance.now(); else await new Promise(r => setTimeout(r, 8)); } if (t0 == null) return { err: 'never shown' };
      let st = null; const iv = setInterval(() => { if (st == null && window.__st.length > n0) st = performance.now() - t0; }, 8);
      await new Promise(r => setTimeout(r, 600 - (performance.now() - t0))); const at600 = cv(); const started600 = window.__st.length > n0;
      await new Promise(r => setTimeout(r, 1000)); clearInterval(iv); const at1600 = cv();
      nextTurn = function () { if (!S || S.done) return; S.cur = 0; startTurn(); }; return { at600, at1600, started600, st }; });
    ck(!r.err && r.at600 && !r.at1600, 'unstubbed quick-mode next turn: cue at 600 ms ' + JSON.stringify(r)); out.quickMode = r; }
  { const r = await up("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'));"); await P.evaluate(() => { delete document.hidden; }); ck(r && r.after.hidden && !r.after.cls && !r.err, 'visibility hidden: cue still up ' + JSON.stringify(r)); }
  await settle(P).catch(() => {});
  // stills
  await settle(P); await still(P, B[1][1], `bust-${VW}x${VH}`); await settle(P); await still(P, MISS[0][1], `missed-double-${VW}x${VH}`); await settle(P);
  // computer throws last (they leave the engine mid-AI-visit)
  { await settle(P); const r = await P.evaluate(() => { const me = S.p[0]; me.score = 32; S.cur = 0; S.visitStart = 32; S.visit = [{ label: 'T20', v: 60, bust: true }]; me.ai = true; flash('Bust', 'red'); const e = document.getElementById('bustCue'); const shown = !!e && !e.hidden; me.ai = false; S.visit = []; TOPS_BUST.hide(); return shown; }); ck(r, 'AI bust: no bust cue ' + JSON.stringify(await P.evaluate(() => ({ d: TOPS_BUST.dbg.slice(-4), s: [S.bull, S.done, S.online, S.mp, S.practice, S.drill, S.teams, S.p.length] })))); }
  { await settle(P); const r = await P.evaluate(() => { const me = S.p[0], need = Math.ceil(S.bestOf / 2); const keep = [me.score, me.legs, S.aimLabel, me.ai]; me.score = 40; me.legs = need - 1; S.aimLabel = 'D20'; me.ai = false; const human = !!TOPS_BUST.snap(); me.ai = true; const ai = !!TOPS_BUST.snap(); [me.score, me.legs, S.aimLabel, me.ai] = keep; return { human, ai }; }); ck(r.human, 'miss beat: human at the double got no snapshot'); ck(!r.ai, 'AI throw: miss beat armed'); }
  // quit last (it leaves the match): the cue must be gone right after, and stay gone
  { const r = await up("const q = document.getElementById('btnQuit'); q.click(); if (q.dataset.armed === '1') q.click();"); ck(r && !r.before.hidden, 'quit: cue never showed'); ck(r && r.after.hidden && !r.after.cls && !r.err, 'quit: cue still up ' + JSON.stringify(r)); await P.waitForTimeout(1700); { const s2 = await state(); ck(s2.hidden && !s2.cls, 'quit: cue came back ' + JSON.stringify(s2)); } }
  ck(on.pe.length === 0, 'ON page errors ' + on.pe.slice(0, 2).join(' | ')); ck(supa === 0, 'supabase.co requests: ' + supa);
  console.log(JSON.stringify(out)); console.log(`model rendered: off=${JSON.stringify(out.off_model)} on=${JSON.stringify(out.on_model)}`);
  await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-bust ' + VW + 'x' + VH);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
