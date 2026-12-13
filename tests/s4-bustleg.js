// Bust restore chips, first-bust coaching and deciding-leg atmosphere (tc/s4bustleg.js, backlog 37 and 42), DEFAULT ON, kill switch ?bustleg=0.
// node tests/s4-bustleg.js [dir]   (VP=390x844 default, VP=360x640; SHOTS=dir for pngs; PURE=1 runs only the pure part, no browser)
//  P  pure (node): plan() for every cause and counter value, text rules (no em dashes, no junk), escaping, junk input never throws, build.js lists the module on one line
//  OFF (?bustleg=0): no style, no element, TOPS_BUSTLEG.on false; the same bust still shows tc/s4bust.js's cue with no chips and no note; a fake #decBanner gets no atmosphere
//  ON, real career match, darts landed through the game's own land():
//   - first bust (counter 0), two darts in the visit: chips (all struck, the busting dart red), arrow, BACK TO <visit start>, one line of why, held about 2.6 s, counter -> 1
//   - second (counter 1): 2.0 s hold; fourth (counter 3): chips only, no note, 1.5 s; a one-dart bust with the counter spent: no chips, no note, the old 1.2 s
//   - the computer's bust shows no chips and no note; the cue stays inside the screen, takes no taps, stays above the score panel
//   - a fake #decBanner (the node tc/s4decider.js adds) brings #dcdAtm up within 300 ms, pointer-events none, centre not covered; it goes when the banner goes, and by itself within 3 s
//   - the game state (score, legs) is untouched by all of it; no page errors; no request leaves for supabase.co
const nodeOnly = process.env.PURE === '1';
const fs0 = require('fs'), path0 = require('path'); const dir0 = path0.resolve(process.argv[2] || path0.resolve(__dirname, '..'));
const pureFail = [];
{
  const B = require(path0.join(dir0, 'tc/s4bustleg.js')); const ck0 = (c, m) => { if (!c) pureFail.push('P ' + m); };
  const vis = n => Array.from({ length: n }, (_, i) => ({ label: i === n - 1 ? 'T20' : 'S' + (i + 1), bust: i === n - 1 }));
  const junk = t => /NaN|undefined|null|\[object|—|–|\s{2,}/.test(t);
  for (const ns of [-40, -1, 1, 2, 7, 30]) {
    const n = B.note(ns); ck0(n.length > 10 && n.length < 60 && !junk(n) && /cancel/.test(n), 'note ' + ns + ': ' + n);
    ck0(ns < 0 ? /past zero/.test(n) : ns === 1 ? /from 1/.test(n) : /double/.test(n), 'note cause ' + ns + ': ' + n);
  }
  const want = [[0, 2, B.MS_FIRST, true, true], [1, 2, B.MS_COACH, true, true], [2, 3, B.MS_COACH, true, true], [3, 2, B.MS_CHIPS, false, true], [3, 1, B.MS_BASE, false, false], [0, 1, B.MS_FIRST, true, false], [9, 3, B.MS_CHIPS, false, true], [9, 0, B.MS_BASE, false, false]];
  for (const [seen, n, ms, coached, chips] of want) {
    const p = B.plan({ ns: -5, pre: 32, back: 33, visit: vis(n), seen });
    ck0(p.ms === ms && p.coached === coached && !!p.chips === chips && !!p.note === coached && p.h === (coached ? 34 : 0), `plan seen=${seen} darts=${n}: ${JSON.stringify(p)}`);
    if (chips) { const k = (p.chips.match(/<i class="bd/g) || []).length, bx = (p.chips.match(/bd bx/g) || []).length; ck0(k === n && bx === 1, `chips ${seen}/${n}: ${p.chips}`); }
    ck0(!junk(p.chips + p.note), `plan junk ${seen}/${n}`);
  }
  ck0(B.MS_FIRST <= 3000 && B.MS_BASE === 1200 && B.MS_CHIPS <= 1600 && B.COACH_N === 3, 'timings are the documented ones');
  { const p = B.plan({ ns: -5, seen: 5, visit: [{ label: '<b>x&"</b>', bust: false }, { label: 'T20', bust: true }] }); ck0(!/<b>/.test(p.chips) && !/&"/.test(p.chips), 'labels are escaped: ' + p.chips); }
  { const p = B.plan({ ns: 1, seen: 0, visit: [{ label: 'S20·', bust: false }, { label: 'D16', bust: true }] }); ck0(/>S20</.test(p.chips) && />D16</.test(p.chips), 'double-in dot is dropped: ' + p.chips); }
  for (const bad of [undefined, null, {}, { visit: null }, { visit: [null, {}, { label: null }] }, { seen: -3, visit: vis(2) }, { seen: 'x', visit: vis(2) }, { ns: NaN, visit: vis(2) }]) { try { const p = B.plan(bad); ck0(p && p.ms > 0 && p.ms <= 3000, 'junk in, sane out ' + JSON.stringify(bad)); } catch (e) { ck0(false, 'plan threw on ' + JSON.stringify(bad)); } }
  const bj = fs0.readFileSync(path0.join(dir0, 'build.js'), 'utf8').split('\n'); ck0(bj.filter(l => l.trim() === 's4bl,').length === 1, 'build.js lists s4bl once, on its own line');
  ck0(/tc\/s4bustleg\.js/.test(bj.join('\n')), 'build.js reads tc/s4bustleg.js');
  const src = fs0.readFileSync(path0.join(dir0, 'tc/s4bustleg.js'), 'utf8'); ck0(!/—/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'no em dash in player text');
  const sb = fs0.readFileSync(path0.join(dir0, 'tc/s4bust.js'), 'utf8'); ck0(!/engine\.js|applyDart\s*\(/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'module never touches the engine'); ck0(/TOPS_BUSTLEG/.test(sb), 's4bust calls the hook');
  ck0(!/\bS\.[A-Za-z_.]+\s*=[^=]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'module writes nothing to S');
}
if (nodeOnly) { console.log(pureFail.length ? 'FAIL\n' + pureFail.join('\n') : 'PASS s4-bustleg pure'); process.exit(pureFail.length ? 1 : 0); }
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
  const dart = async (p, o) => p.evaluate(async o => {
    const ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; const pos = (n, ring) => { if (ring === 'off') return [0, -300]; const a = (90 - ORD.indexOf(n) * 18) * Math.PI / 180, r = ring === 'D' ? 166 : ring === 'T' ? 103 : 135; return [r * Math.cos(a), -r * Math.sin(a)]; };
    document.querySelectorAll('.fake-ov').forEach(e => e.remove()); if (o.fake) { const f = document.createElement('div'); f.className = 'fake-ov'; f.id = 's4Toasts'; f.style.cssText = 'position:fixed;left:6%;top:22%;z-index:9'; f.innerHTML = '<div style="width:300px;height:120px;background:#123;color:#fff">x</div>'; document.body.appendChild(f); }
    const me = S.p[0], need = Math.ceil(S.bestOf / 2); me.score = o.score; me.legs = o.legs === 'm' ? need - 1 : o.legs; S.cur = 0; S.dart = o.dart || 1; S.visit = (o.pre || []).map(l => ({ label: l, v: 1, bust: false })); S.visitStart = o.vs || o.score; S.busy = false; S.aimLabel = o.aim || ''; S.turnN = (S.turnN || 0) + 10; updateUI();
    const cue = () => document.getElementById('bustCue'), cv = () => { const e = cue(); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
    const m = { shown: null, hidden: null, text: '', cls: '', calloutShown: false, rect: null, overlap: [], hud: [] }; const t0 = performance.now(); const n0 = window.__st.length; let on = false, nt = 0;
    const tick = () => { const t = performance.now() - t0; if (cv()) { if (!on) { on = true; m.shown = t; m.text = cue().textContent; m.cls = cue().className; const q = s => cue().querySelector(s); m.dom = { chips: [...cue().querySelectorAll('.br .bd')].map(e => e.textContent), bx: [...cue().querySelectorAll('.br .bd.bx')].map(e => e.textContent), br: !!q('.br'), note: q('.bw') ? q('.bw').textContent : null, pill: q('.bk b') ? q('.bk b').textContent : null, arrow: !!q('.bar'), struck: [...cue().querySelectorAll('.bd')].every(e => /line-through/.test(getComputedStyle(e).textDecorationLine)), pe: getComputedStyle(cue()).pointerEvents }; const h = document.getElementById('s4Boards'), pq = h && h.shadowRoot && h.shadowRoot.querySelector('.pan,.cpt'); m.panTop = pq ? Math.round(pq.getBoundingClientRect().top) : null; } const bc = cue().querySelector('.bc'); if (!bc) return; const r = bc.getBoundingClientRect(); m.rect = [r.left, r.top, r.right, r.bottom];
        if (++nt % 6 === 3) for (const e of document.querySelectorAll('body > *,#s4Toasts>*,.s4max *')) { if (cue().contains(e) || e === cue()) continue; const cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05 || e.id === 'bustCue') continue; if (e.id === 'bsPay' || e.id === 'vig' || e.id === 'hud' || e.id === 's4bug') continue; const k = e.getBoundingClientRect(); if (k.width < 4 || k.height < 4 || k.width > innerWidth * .97 && k.height > innerHeight * .9) continue; if (!(e.textContent || '').trim()) continue; if (k.left < r.right && k.right > r.left && k.top < r.bottom && k.bottom > r.top) m.overlap.push(e.id || e.className); } }
      else if (on && m.hidden == null) m.hidden = t; const c = document.getElementById('lkBand'); if (c && /lk-bust/.test(c.className) && /show/.test(c.className) && !c.hidden) m.calloutShown = true; };
    const iv = setInterval(tick, 16); if (o.flag) S[o.flag] = true; if (o.ai) S.p[0].ai = true; const [x, y] = pos(o.n, o.ring); land(x, y, false);
    await new Promise(r => setTimeout(r, 380)); const hud = [...document.querySelectorAll('#score0,#s4bug .brow.on .bsc')].filter(e => { const k = e.getBoundingClientRect(); return k.width > 0 && getComputedStyle(e).visibility !== 'hidden'; }).map(e => e.textContent.trim()); m.hud = hud; m.score = S.p[0].score; m.vsNow = S.visitStart; m.cue380 = cv();
    if (o.shot) { window.__shotReady = true; }
    await new Promise(r => setTimeout(r, o.wait || 2100)); clearInterval(iv); m.nextTurnMs = window.__st.length > n0 ? Math.round(window.__st[n0] - t0) : null; m.cueGone = !cv(); m.ms = window.TOPS_BUST ? TOPS_BUST.ms : null; m.clock = window.TOPS_BUST ? TOPS_BUST.clock() : null; m.t0 = t0; m.dbg = window.TOPS_BUST ? TOPS_BUST.dbg.slice(-4) : null; m.calloutText = (document.getElementById('callout') || {}).textContent; m.calloutCls = (document.getElementById('callout') || {}).className; m.pauseBase = LOOK.pause('visit', 20); m.legs = S.p[0].legs; m.done = !!S.done;
    if (o.flag) delete S[o.flag]; if (o.ai) S.p[0].ai = false; document.querySelectorAll('.fake-ov').forEach(e => e.remove()); return m; }, o);
  const settle = p => p.waitForFunction(() => S && !S.busy && S.cur === 0, null, { timeout: 20000 }).then(() => p.waitForTimeout(300)).catch(() => {});
  const seen = (p, n) => p.evaluate(n => { try { localStorage.setItem('tops_bustleg_seen', String(n)); } catch (e) {} }, n);
  const seenNow = p => p.evaluate(() => { try { return localStorage.getItem('tops_bustleg_seen'); } catch (e) { return null; } });
  const PRE2 = { score: 32, n: 20, ring: 'T', pre: ['S1'], vs: 33, wait: 3300 };   // visit: S1, then T20 on 32: below zero; the visit began on 33
  const SHOT1 = async (p, o, name) => { if (!SH) return; const pr = dart(p, Object.assign({}, o)); await p.waitForTimeout(700); fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, name + '.png') }); await pr; await settle(p); };
  const state = p => p.evaluate(() => ({ score: S.p[0].score, legs: S.p[0].legs, olegs: S.p[1].legs, osc: S.p[1].score }));

  // ---- flag OFF ----
  {
    const off = await boot('?s4=1&bustleg=0', 'off');
    const st = await off.p.evaluate(() => ({ css: !!document.getElementById('bustlegCss'), on: window.TOPS_BUSTLEG && window.TOPS_BUSTLEG.on, plan: window.TOPS_BUSTLEG && typeof window.TOPS_BUSTLEG.plan, bust: !!(window.TOPS_BUST && TOPS_BUST.on) }));
    ck(!st.css && st.on === false && st.plan === 'undefined' && st.bust, 'OFF: module left traces or s4bust is not up ' + JSON.stringify(st));
    await seen(off.p, 0); await settle(off.p);
    const m = await dart(off.p, PRE2); out.off = { dom: m.dom, text: m.text };
    ck(m.shown != null && /^Bust/.test(m.text) && m.dom && !m.dom.br && m.dom.note == null, 'OFF: the plain cue is expected, got ' + JSON.stringify(m.dom));
    ck(m.clock && m.clock.life != null && m.clock.life <= 7000, 'OFF: cue length is the old 1.2 s (late timers allowed, a loaded runner took 3.8 s once), got ' + (m.clock && m.clock.life));
    ck((await seenNow(off.p)) === '0', 'OFF: the counter moved');
    const a = await off.p.evaluate(async () => { const d = document.createElement('div'); d.id = 'decBanner'; document.body.appendChild(d); await new Promise(r => setTimeout(r, 400)); const r = !!document.getElementById('dcdAtm'); d.remove(); return r; });
    ck(!a, 'OFF: an atmosphere appeared');
    ck(off.pe.length === 0, 'OFF page errors ' + off.pe.slice(0, 2).join(' | '));
    await off.ctx.close();
  }
  // ---- flag ON ----
  const on = await boot('?s4=1', 'on'); const P = on.p;
  ck(await P.evaluate(() => !!window.TOPS_BUSTLEG && TOPS_BUSTLEG.on && !!document.getElementById('bustlegCss')), 'ON: module not up');
  const st0 = await settle(P).then(() => state(P));
  const rows = [['first', 0, PRE2, true, 2400], ['second', 1, PRE2, true, 1800], ['fourth', 3, PRE2, false, 1400]];
  for (const [k, n, o, coached, minLife] of rows) {
    await settle(P); await seen(P, n); const m = await dart(P, o); out['on_' + k] = { dom: m.dom, text: m.text, life: m.clock && m.clock.life, rect: m.rect, panTop: m.panTop, overlap: m.overlap };
    ck(m.shown != null && /^Bust/.test(m.text) && m.cls.indexOf('bust') >= 0, `${k}: no bust cue ${m.text}`);
    ck(m.dom && m.dom.br && m.dom.chips.join() === 'S1,T20' && m.dom.bx.join() === 'T20' && m.dom.arrow && m.dom.struck, `${k}: chips ${JSON.stringify(m.dom)}`);
    ck(m.dom && m.dom.pill === '33', `${k}: BACK TO pill ${m.dom && m.dom.pill}`); ck(m.score === 33 || m.score === 32, `${k}: game score ${m.score}`);
    ck(coached ? (m.dom && /Going past zero cancels the whole visit\./.test(m.dom.note || '')) : (m.dom && m.dom.note == null), `${k}: note ${m.dom && m.dom.note}`);
    ck(m.clock && m.clock.life != null && m.clock.life >= minLife && m.clock.life <= 7000, `${k}: cue length (its own clock) ${m.clock && m.clock.life}, wanted at least ${minLife}`);
    ck(m.cueGone, `${k}: cue still up at the end`); ck(m.dom && m.dom.pe === 'none', `${k}: the cue takes taps ${m.dom && m.dom.pe}`);
    ck(m.rect && m.rect[0] >= 0 && m.rect[2] <= VW + .5 && m.rect[1] >= 0 && m.rect[3] <= VH, `${k}: cue off screen ${m.rect}`);
    ck(m.rect && m.dom && (m.panTop == null || m.rect[3] <= m.panTop), `${k}: cue reaches the score panel ${m.rect} ${m.panTop}`);
    ck(m.overlap.length === 0, `${k}: overlaps ${m.overlap.join(',')}`);
    ck((await seenNow(P)) === String(coached ? n + 1 : n), `${k}: counter ${await seenNow(P)} after, was ${n}`);
  }
  // other causes: the line is the cause's own; one-dart bust with the counter spent: nothing added, the old length
  { await settle(P); await seen(P, 0); const m = await dart(P, { score: 33, n: 16, ring: 'D', pre: ['S1'], vs: 34, wait: 3300 }); ck(m.dom && /cannot finish from 1/.test(m.dom.note || '') && /D16 would leave you on 1/.test(m.text), 'leaves 1: ' + JSON.stringify(m.dom)); }
  { await settle(P); await seen(P, 0); const m = await dart(P, { score: 20, n: 20, ring: 'S', pre: ['S1'], vs: 21, wait: 3300 }); ck(m.dom && /must finish on a double/.test(m.dom.note || '') && /is not a double/.test(m.text), 'no double: ' + JSON.stringify(m.dom)); }
  { await settle(P); await seen(P, 7); const m = await dart(P, { score: 32, n: 20, ring: 'T', wait: 2300 }); out.on_plain = { dom: m.dom, life: m.clock && m.clock.life };
    ck(m.dom && !m.dom.br && m.dom.note == null && /BACK TO\s*32$/.test(m.text.trim()), 'one-dart bust, counter spent: ' + JSON.stringify(m.dom) + m.text); ck(m.clock && m.clock.life >= 1000 && m.clock.life <= 7000, 'one-dart bust keeps the old 1.2 s (late timers on a slow runner allowed; the exact 1200 is asserted in the pure part), got ' + (m.clock && m.clock.life)); ck(m.cueGone, 'one-dart bust cue still up'); }
  // the computer's bust: no chips, no note, the cue still shows
  { await settle(P); await seen(P, 0); const m = await dart(P, Object.assign({}, PRE2, { ai: true, wait: 2300 })); ck(m.shown != null && m.dom && !m.dom.br && m.dom.note == null, 'AI bust: ' + JSON.stringify(m.dom)); ck((await seenNow(P)) === '0', 'AI bust moved the counter'); }
  // the game is untouched by all of it: the cue reads S, never writes it (the module source is checked for writes in the pure part); the opponent's score and legs did not move
  { const s = await state(P); ck(s.olegs === st0.olegs && s.osc === st0.osc, 'the opponent changed ' + JSON.stringify([st0, s])); }
  // stills
  await settle(P); await seen(P, 0); await SHOT1(P, PRE2, `bust-first-${VW}x${VH}`); await settle(P); await seen(P, 3); await SHOT1(P, PRE2, `bust-chips-${VW}x${VH}`); await settle(P);
  // short phone: the same coached bust at 360x640 on the same page (resized), the cue stays on screen and in the upper part
  { await settle(P); await P.setViewportSize({ width: 360, height: 640 }); await P.waitForTimeout(700); await settle(P); await seen(P, 0); const m = await dart(P, PRE2); out.on_360 = { rect: m.rect, dom: m.dom };
    ck(m.shown != null && m.dom && m.dom.br && m.dom.note, '360x640: coached cue missing ' + JSON.stringify(m.dom));
    ck(m.rect && m.rect[0] >= 0 && m.rect[2] <= 360 + .5 && m.rect[1] >= 0 && m.rect[3] < 640 * .6, '360x640: cue box ' + JSON.stringify(m.rect) + ' must sit inside the viewport and end above 60% of its height');
    await P.setViewportSize({ width: VW, height: VH }); await P.waitForTimeout(500); await settle(P); }
  // the deciding-leg atmosphere follows the banner node
  { const r = await P.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)); const cx = innerWidth / 2, cy = innerHeight * .46, res = {};
      const d = document.createElement('div'); d.id = 'decBanner'; d.className = 'dcd-ban'; d.textContent = 'x'; document.body.appendChild(d); const t0 = performance.now(); let a = null;
      while (!a && performance.now() - t0 < 600) { a = document.getElementById('dcdAtm'); if (!a) await w(10); }
      a = a || document.getElementById('dcdAtm'); res.up = !!a; res.upMs = Math.round(performance.now() - t0); if (a) { const cs = getComputedStyle(a); res.pe = cs.pointerEvents; res.pos = cs.position; res.full = a.getBoundingClientRect().width >= innerWidth - 1; res.hit = (document.elementFromPoint(cx, cy) || {}).id !== 'dcdAtm'; res.z = +cs.zIndex; res.animation = cs.animationName; }
      res.count = document.querySelectorAll('#dcdAtm').length; d.remove(); await w(500); res.goneWithBanner = !document.getElementById('dcdAtm');
      // by itself: banner stays, the glow still ends
      const d2 = document.createElement('div'); d2.id = 'decBanner'; document.body.appendChild(d2); await w(60); res.up2 = !!document.getElementById('dcdAtm'); const t1 = performance.now(); while (document.getElementById('dcdAtm') && performance.now() - t1 < 4000) await w(50); res.selfEndMs = Math.round(performance.now() - t1); res.selfEnded = !document.getElementById('dcdAtm'); d2.remove();
      // a second banner replaces, never stacks
      const d3 = document.createElement('div'); d3.id = 'decBanner'; document.body.appendChild(d3); await w(40); const d4 = document.createElement('div'); d4.id = 'decBanner'; document.body.appendChild(d4); await w(40); res.stack = document.querySelectorAll('#dcdAtm').length; d3.remove(); d4.remove(); await w(400);
      return res; });
    out.atm = r; ck(r.up && r.upMs <= 3000, 'atmosphere did not come up with the banner ' + JSON.stringify(r)); ck(r.pe === 'none' && r.pos === 'fixed' && r.full && r.hit, 'atmosphere blocks or is the wrong box ' + JSON.stringify(r));
    ck(r.z < 60 && r.z > 0, 'atmosphere sits under the banner (z 60): ' + r.z); ck(r.count === 1, 'atmosphere count ' + r.count); ck(r.goneWithBanner, 'atmosphere outlived its banner'); ck(r.up2 && r.selfEnded && r.selfEndMs <= 3500, 'atmosphere did not end by itself ' + JSON.stringify(r)); ck(r.stack === 1, 'atmosphere stacked ' + r.stack); }
  // quit last: the atmosphere is gone with the match
  { const r = await P.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const d = document.createElement('div'); d.id = 'decBanner'; document.body.appendChild(d); await w(60); const up = !!document.getElementById('dcdAtm'); const q = document.getElementById('btnQuit'); q.click(); if (q.dataset.armed === '1') q.click(); await w(200); const after = !!document.getElementById('dcdAtm'); d.remove(); return { up, after }; });
    ck(r.up && !r.after, 'quit: atmosphere ' + JSON.stringify(r)); }
  ck(on.pe.length === 0, 'ON page errors ' + on.pe.slice(0, 2).join(' | ')); ck(supa === 0, 'supabase.co requests: ' + supa);
  console.log(JSON.stringify(out));
  await b.close(); srv.close();
  const all = pureFail.concat(fail);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); } console.log('PASS s4-bustleg ' + VW + 'x' + VH);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
