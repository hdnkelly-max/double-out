// S4 first-session reward pacing (tc/s4pace.js, ?pace=1; audit-rewards-11dec, backlog 10 and 30). usage: node tests/s4-pace.js [dir]
//  Part 1 (node only, no browser): the engine. a loser's bank no longer freezes, the catch-up is bounded, every shown amount equals the real bank change
//    (replay-style, as s4-money / s4-retainer), flag off = src, win paths untouched, debt rule kept, the save round-trips.
//  Part 2 (browser, 390x844 and 360x640): flag off installs nothing; flag on draws the net line on the S4 debrief and the classic earned panel inside the viewport.
process.env.TOPS_S4 = '1';
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')); const f = [];
const ok = (c, m) => { if (!c) f.push(m); };
const fresh = () => { for (const k of Object.keys(require.cache)) if (/tc[\\/](circuit|s4pace)\.js$/.test(k)) delete require.cache[k]; return { E: require(path.join(dir, 'tc/circuit.js')), P: require(path.join(dir, 'tc/s4pace.js')) }; };
const J = o => JSON.parse(JSON.stringify(o)); let ANY = false;
// one pub night per week; results[i] = win the first match? (a win goes on and loses the next, so the run is: 'W' = out in the SF, 'L' = out first round, 'C' = wins it all)
function play(E, c, how, log) {
  const cal = E.calendar(c).filter(x => !x.invite), e = cal.find(x => x.id === 'pub_night') || (ANY ? cal.find(x => x.canAfford) : null); if (!e) { c.week++; return null; }
  const b0 = c.bank, d0 = c.debt | 0, bk = E.book(c, e.id); if (!bk.ok) return null; const b1 = c.bank; let r;
  for (let g = 0; g < 12 && c.live; g++) r = E.result(c, how === 'C' ? true : how === 'W' ? g === 0 : false);
  const rec = log && { b0, b1, b2: c.bank, d0, d1: c.debt | 0, r: J(r), h: J(c.history[c.history.length - 1]) }; return rec; }
const run = (E, n, how, bank, hook) => { const c = E.newCareer({ bank: bank == null ? 60 : bank }), L = []; for (let i = 0; i < n; i++) { if (hook) hook(c, i); const x = play(E, c, typeof how === 'function' ? how(i) : how, true); if (x) L.push(x); } return { c, L }; };

// ---------- 1. pure rules ----------
{ const { P, E } = fresh(); const e = E.eventOf('pub_night'), base = { s4: true, e, firstMatchLost: true, hist: 5, bank: 80, prize: 5 };
  ok(P.PACE_DEFAULT_ON === true, 'PACE_DEFAULT_ON must ship true (rel4); ?pace=0 forces it off');
  ok(P.extra({ ...base, bank: 90 }) === 5, 'bank 90 + $10 = $100: still pays'); ok(P.extra(base) === 5, 'event 6, bank 80, prize $5 -> +$5 ' + P.extra(base));
  ok(P.extra({ ...base, hist: 11 }) === 5 && P.extra({ ...base, hist: 12 }) === 0, 'window ends at event 12');
  ok(P.extra({ ...base, bank: 90 }) === 5 && P.extra({ ...base, bank: 91 }) === 0 && P.extra({ ...base, bank: 100 }) === 0, 'bank cap: pays only if the bank after the top-up is $100 or less');
  ok(P.extra({ ...base, prize: 10 }) === 0 && P.extra({ ...base, prize: 35 }) === 0, 'never on top of a bigger prize');
  ok(P.extra({ ...base, firstMatchLost: false }) === 0 && P.extra({ ...base, s4: false }) === 0, 'first-match loss and S4 only');
  ok(P.extra({ ...base, e: E.eventOf('kauri_cup') }) === 10 && P.extra({ ...base, e: E.eventOf('club_night') }) === 0 && P.extra({ ...base, e: E.eventOf('pub_killer') }) === 0 && P.extra({ ...base, e: E.eventOf('pub_cricket') }) === 0, 'Pub knockouts only, as src: the Cup tops up to its own entry + $5; Club, Killer and Cricket never');
  ok(P.lineFor({ prize: 5, got: 5, cost: 5 }, 85) === '$5 prize, $5 entry: net $0. Bank stays at $85.', 'line, net 0: ' + P.lineFor({ prize: 5, got: 5, cost: 5 }, 85));
  ok(P.lineFor({ prize: 10, got: 10, cost: 5 }, 90) === '$10 prize, $5 entry: net $5. Bank up to $90.', 'line, net +5');
  ok(P.lineFor({ prize: 0, got: 0, cost: 30, travel: 1 }, 40) === '$0 prize, $30 to play: net -$30. Bank down to $40.', 'line, net negative: ' + P.lineFor({ prize: 0, got: 0, cost: 30, travel: 1 }, 40));
  ok(P.lineFor({ prize: 5, got: 5, cost: 0 }, 9) === '', 'no entry, no line'); }

// ---------- 2. the dead run: flag off freezes (src), flag on catches up and stops ----------
{ const off = fresh(); off.P.install(off.E, false); ok(!off.E.result._pace, 'flag off: result is not wrapped');
  const A = run(off.E, 16, 'L'); const offBanks = A.L.map(x => x.b2);
  ok(offBanks[4] === 85 && offBanks.slice(5).every(b => b === 85), 'src: the loser freezes at $85 from event 6 ' + offBanks);
  const on = fresh(); ok(on.P.install(on.E, true) && on.E.result._pace, 'flag on: wrapped'); const B = run(on.E, 16, 'L'); const onBanks = B.L.map(x => x.b2);
  ok(JSON.stringify(onBanks.slice(0, 5)) === JSON.stringify(offBanks.slice(0, 5)), 'events 1 to 5 identical to src');
  ok(onBanks.slice(5).some((b, i) => b > 85), 'the loser bank moves after event 5 ' + onBanks);
  const maxB = Math.max(...onBanks); ok(maxB === 100, 'it reaches the first home item ($100) and and never ends above it, got ' + maxB + ' ' + onBanks);
  const paid = B.L.filter(x => x.h.pace), tot = paid.reduce((s, x) => s + x.h.pace, 0);
  ok(paid.length >= 3 && tot <= 7 * 5, 'catch-up events ' + paid.length + ' total $' + tot + ' (cap $35)'); ok(B.L.slice(12).every(x => !x.h.pace), 'nothing after event 12');
  ok(B.L.every(x => !x.h.pace || x.b2 <= 100), 'the bank never ends above $100 on a catch-up'); ok(B.L.every(x => x.b2 <= 100 || x.b1 > 90 || !x.h.pace), 'a player at $100 gets no more');
  // the end state differs from src by exactly the catch-up
  ok(B.c.bank - A.c.bank === tot, 'bank differs from src by exactly the catch-up: ' + (B.c.bank - A.c.bank) + ' vs ' + tot); }

// flag off after install (switched off at run time) is src exactly, field for field
{ const a = fresh(); a.P.install(a.E, false); const b = fresh(); b.P.install(b.E, true); b.P.setOn(false); const seq = i => ['L', 'W', 'L', 'C', 'L', 'L'][i % 6];
  const A = run(a.E, 20, seq), B = run(b.E, 20, seq); ok(JSON.stringify(A.c) === JSON.stringify(B.c), 'flag off at run time: the whole career equals src'); ok(B.L.every(x => !x.r.pace && !x.h.pace), 'flag off: no pace fields anywhere'); }
// (1) whole story: a retainer or a promotion grant on the same finish means the line is not drawn; a plain finish draws it
{ const on = fresh(); on.P.install(on.E, true); const A = run(on.E, 3, 'L'); ok(A.L.every(x => x.r.pace.whole === true && x.r.pace.bank === x.b2), 'plain losses: whole, bank recorded');
  const c = on.E.newCareer({ bank: 5000 }); c.ret = { id: 'harrows' }; on.E.setRet(true); on.E.setRetCap(0, 0); const e = on.E.calendar(c).filter(x => !x.invite)[0]; on.E.book(c, e.id); let r; for (let g = 0; g < 12 && c.live; g++) r = on.E.result(c, g === 0);
  if (r && r.ret) ok(r.pace.whole === false, 'a retainer paid on the finish: not whole, no line'); ok(!r || !r.up || r.pace.whole === false, 'a promotion on the finish: not whole'); on.E.setRet(false);
  const d = J(A.L[0].r.pace); ok(on.P.lineFor(d, A.L[0].b2) !== '', 'whole result draws a line'); }
// (2) a redraw: the game rewrites #reNet, the line comes back; an untouched node is not rewritten
{ const P = fresh().P; const mk = () => ({ textContent: '', hidden: true, classes: [], classList: { add() {} }, closest: () => null }); const n = mk(), p = { prize: 5, got: 5, cost: 5, extra: 0 }, ln = P.lineFor(p, 85);
  ok(P.applyNet(n, p, ln) === true && n.textContent === ln && n.hidden === false, 'first draw writes the line');
  ok(P.applyNet(n, p, ln) === false, 'an untouched node is left alone (no loop)');
  n.textContent = ''; n.hidden = true; ok(P.applyNet(n, p, ln) === true && n.textContent === ln, 'after the game rewrites #reNet the same result gets its line back');
  n.closest = () => ({}); n.textContent = ''; ok(P.applyNet(n, p, ln) === false, 'a hidden panel is not drawn into'); }
// ---------- 3. replay-style money: every shown amount equals the real bank change ----------
{ ANY = true; const on = fresh(); on.P.install(on.E, true); let n = 0, sd = 7; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const how = () => { const x = rnd(); return x < .55 ? 'L' : x < .85 ? 'W' : 'C'; };
  for (let seed = 1; seed <= 12; seed++) { sd = seed * 977; const { L } = run(on.E, 24, how, 20 + seed * 9);
    for (const x of L) { n++; const p = x.r.pace; if (!p) { f.push('no pace block on a finished event'); continue; }
      ok(x.b1 === x.b0 - p.cost, 'entry shown = booking bank change ' + JSON.stringify([x.b0, x.b1, p.cost]));
      ok(p.prize === x.r.prize && p.prize === x.h.prize, 'prize shown = prize returned = history row ' + JSON.stringify([p.prize, x.r.prize, x.h.prize]));
      if (!x.r.up) { ok(x.b2 - x.b1 === p.got + (x.r.ret | 0), 'bank change at the finish = the amount shown ' + JSON.stringify([x.b1, x.b2, p.got])); ok(x.b2 - x.b0 === p.got - p.cost + (x.r.ret | 0), 'booking to finish: bank change = shown net ' + JSON.stringify([x.b0, x.b2, p.got, p.cost])); } else ok(x.b2 - x.b1 >= p.got, 'a promotion pays on top of the shown prize');
      ok(p.got === p.prize - (x.d0 - x.d1) * 1 + 0 || x.d0 === x.d1, 'no debt: got = prize');
      const ln = on.P.lineFor(p, x.b2); ok(!ln || ln.indexOf('net ' + (p.got - p.cost < 0 ? '-' : '') + '$' + Math.abs(p.got - p.cost).toLocaleString('en-NZ')) > 0, 'line quotes the net: ' + ln); } }
  ok(n > 200, 'replay covered ' + n + ' events'); ANY = false; }

// ---------- 4. flag on vs off: only a first-round Pub exit with the bank under $100 ever differs ----------
{ let sd = 3; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  for (let seed = 1; seed <= 10; seed++) { const seq = Array.from({ length: 30 }, () => { const x = rnd(); return x < .6 ? 'L' : x < .9 ? 'W' : 'C'; });
    const a = fresh(); a.P.install(a.E, false); const b = fresh(); b.P.install(b.E, true);
    const A = run(a.E, 30, i => seq[i], 60), B = run(b.E, 30, i => seq[i], 60); let drift = 0;
    for (let i = 0; i < A.L.length; i++) { const ha = A.L[i].h, hb = B.L[i] && B.L[i].h; if (!hb) break;
      const add = hb.pace | 0; ok(hb.prize === ha.prize + add || drift, 'prize differs only by the catch-up (seed ' + seed + ' ev ' + i + ')');
      if (add) { ok(hb.fin === 'QF' && hb.level === 0 && hb.id === 'pub_night' && i >= 5 && i < 12, 'catch-up only at a QF exit, events 6 to 12 ' + JSON.stringify(hb)); drift += add; break; } /* later events run on a different bank by design */ }
    ok(B.L.every(x => !x.h.pace || x.h.fin === 'QF'), 'pace only on first-round exits'); } }

// ---------- 5. a debt takes half of the extra too, and the shown net still equals the bank ----------
{ const on = fresh(); on.P.install(on.E, true); const { L } = run(on.E, 9, 'L', 60, (c, i) => { if (i === 6) c.debt = 4; });
  const x = L[6]; ok(x && x.h.pace === 5 && x.d0 === 4, 'debt case set up ' + JSON.stringify(x && [x.h.pace, x.d0, x.d1]));
  if (x) { ok(x.r.pace.got === x.b2 - x.b1, 'got = real bank change with a debt ' + JSON.stringify([x.r.pace, x.b1, x.b2])); ok(x.d1 === 2 || x.d1 < x.d0, 'debt repaid from the prize ' + x.d1); ok(on.P.lineFor(x.r.pace, x.b2).indexOf('to your debt') > 0, 'line mentions the debt: ' + on.P.lineFor(x.r.pace, x.b2)); } }

// ---------- 6. saves: the new field is plain data and round-trips ----------
{ const on = fresh(); on.P.install(on.E, true); const { c } = run(on.E, 10, 'L'); const s = JSON.stringify(c); ok(JSON.stringify(JSON.parse(s)) === s, 'career round-trips'); ok(c.history.some(h => h.pace > 0), 'history row carries pace'); }

if (f.length) { console.log('s4-pace (engine) FAIL\n' + f.slice(0, 25).join('\n')); process.exit(1); } console.log('s4-pace engine PASS');

// ---------- Part 2: browser ----------
if (process.env.PACE_NODE_ONLY) process.exit(0);
const { chromium } = require('playwright'); const http = require('http');
const type = u => /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.jpg$/.test(u) ? 'image/jpeg' : /\.woff2$/.test(u) ? 'font/woff2' : /\.json$/.test(u) ? 'application/json' : /\.glb$/.test(u) ? 'model/gltf-binary' : 'application/octet-stream';
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': type(u) }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const g = [];
  const open = async (q, vp) => { const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(String(e.stack || e)));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube/, r => r.abort());   // no live Supabase: every call aborted
    await p.goto(base + '?s3=1&s4=1' + q, { timeout: 180000 }); await p.waitForFunction(() => window.C3 && window.TOPS_RB && typeof career === 'function' && window.TOPS_CIRCUIT, null, { timeout: 240000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; newCareer(); save.tcWelSeen = 1; $('login').hidden = true; document.querySelectorAll('.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s3Wel').forEach(e => e.remove()); }); return { ctx, p }; };
  // flag off (?pace=0): nothing installed
  { const { ctx, p } = await open('&pace=0', { width: 390, height: 844 }); const st = await p.evaluate(() => ({ wrapped: !!(TOPS_CIRCUIT.result && TOPS_CIRCUIT.result._pace), api: !!window.TOPS_PACE, on: window.TOPS_PACE && TOPS_PACE.on(), styles: [...document.querySelectorAll('style')].some(s => /s4d-pace/.test(s.textContent)) }));
    if (st.wrapped || st.on || st.styles) g.push('flag off installed something ' + JSON.stringify(st)); await ctx.close(); }
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const { ctx, p } = await open('', vp); const tag = vp.width + 'x' + vp.height;
    const st = await p.evaluate(() => { const E = TOPS_CIRCUIT; return { wrapped: !!E.result._pace, on: TOPS_PACE.on() }; }); if (!st.wrapped || !st.on) g.push(tag + ' flag on did not install ' + JSON.stringify(st));
    // a real loser at event 7 through the real (wrapped) engine, then the S4 debrief shell as s4loop draws it and the classic panel
    const res = await p.evaluate(() => { const E = TOPS_CIRCUIT, k = E.newCareer({ bank: 60 }); let r, b = [];
      for (let i = 0; i < 8; i++) { k.week = i + 1; const e = E.calendar(k).find(x => x.id === 'pub_night'); E.book(k, e.id); for (let g2 = 0; g2 < 12 && k.live; g2++) r = E.result(k, false); b.push(k.bank); }
      career().bank = k.bank; if (!S) S = {}; S.s3res = r; S.earned = r.prize;
      const d = document.createElement('div'); d.id = 's4deb'; d.className = 's4d s4lost'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0d1117;color:#fff;padding:24px 16px'; d.innerHTML = '<div class="s4d-body"><div class="s4d-prize"><div class="s4d-pz"><b>$' + r.prize + '</b><span>Level 2 · +72 XP</span></div></div></div>'; document.body.appendChild(d);
      const re = document.getElementById('resEarn'); re.hidden = false; document.getElementById('reNet').hidden = true; document.getElementById('reNet').textContent = '';
      return { banks: b, prize: r.prize, pace: r.pace, bank: k.bank }; });
    await p.waitForFunction(() => document.querySelector('#s4deb .s4d-pace') && document.getElementById('reNet').textContent, null, { timeout: 8000 }).catch(() => g.push(tag + ' the net line never drew'));
    const shown = await p.evaluate(() => { const em = document.querySelector('#s4deb .s4d-pace'), n = document.getElementById('reNet'), r = em && em.getBoundingClientRect(); return { deb: em && em.textContent, net: n.textContent, netHidden: n.hidden, box: r && { l: r.left, r: r.right, t: r.top, b: r.bottom }, w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth }; });
    const want = 'bank ' + res.bank; ok2(g, shown.deb && shown.deb.indexOf('$' + res.pace.prize + ' prize, $5 entry') === 0, tag + ' debrief line: ' + shown.deb); ok2(g, shown.deb && shown.deb.indexOf('$' + res.bank) > 0, tag + ' line shows the bank $' + res.bank + ': ' + shown.deb);
    ok2(g, shown.net && !shown.netHidden && shown.net.indexOf('$' + res.pace.prize + ' prize') === 0, tag + ' classic panel line: ' + shown.net);
    ok2(g, shown.box && shown.box.l >= 0 && shown.box.r <= shown.w && shown.box.b <= shown.h && shown.sw <= shown.w, tag + ' line inside the viewport ' + JSON.stringify(shown.box) + ' sw ' + shown.sw);
    ok2(g, res.banks[4] === 85 && res.banks[7] > 85, tag + ' engine in the page: bank moves after event 5 ' + res.banks);
    const pe = p._pe.filter(x => !/situational|effNerves|requireTick/.test(x));   /* the render loop reads the stand-in S as a match; that is the test's stub, not the module */
    if (pe.length) g.push(tag + ' page errors ' + pe.slice(0, 2).join(' | ').slice(0, 600));
    if (process.env.PACE_SHOT) await p.screenshot({ path: path.join(process.env.PACE_SHOT, 'pace-' + tag + '.png') }); await ctx.close(); }
  await b.close(); srv.close();
  if (g.length) { console.log('s4-pace (browser) FAIL\n' + g.slice(0, 20).join('\n')); process.exit(1); } console.log('s4-pace PASS'); process.exit(0);
  function ok2(a, c, m) { if (!c) a.push(m); }
})().catch(e => { console.log('s4-pace crashed', e && e.stack || e); process.exit(1); });
