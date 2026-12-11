// Fallback, part 2 (tc/s4fallback.js review fixes). node tests/s4-fallback-2.js [dir]   (VP=390x844 default; ONLY=a,b picks cases)
//  P  real throw with the fallback ON (friend blocked, stand-in drawn) and OFF: the same landing x, y, hit and score (throws and scoring are not touched)
//  S  a stand-in is replaced by the real file only when allowed: not while the opponent has thrown in this leg (legDarts > 0), then at once when it has not (also the retry of a friend's failed file)
//  R  a pinned non-friend (Big Mal, tbigmal) whose file failed twice and lands on a retry gets its own model back (RIG_FAIL cleared, trOppKey returns the pin)
//  M  the player's own file late (David, tdavid): stand-in drawn, then the real file lands on a retry and the pane figure swaps back to it
//  C  churn: with the player's own file late for good, the figure is rebuilt at most twice in 10 s once the stand-in is drawn
//  Z  ?faces=0 with a late opponent: not held, no fallback stand-in (the old behaviour; the safety net is for the cast pins)
//  T  after the match is over the opponent watcher does nothing: no rebuild and no load requests
//  no page errors, no request leaves for supabase.co
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const [VW, VH] = (process.env.VP || '390x844').split('x').map(Number);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null; const want = c => !ONLY || ONLY.includes(c);
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] }); const fail = [], out = {}; let supa = 0;
  const ck = (c, m) => { if (!c) fail.push(m); };
  const TOY = ['leonard', 'remy'], LIM = 90000;
  // block: model key whose file is refused (a gate: refused until st.open)
  const boot = async (qs, name, block) => {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { const bad = u => /supabase\.co/.test(String(u && u.url || u)); const W = window.WebSocket; window.WebSocket = function (u, pr) { if (bad(u)) throw new Error('blocked'); return new W(u, pr); }; window.WebSocket.prototype = W.prototype; ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => window.WebSocket[k] = W[k]); const F = window.fetch; window.fetch = function (u) { if (bad(u)) return Promise.reject(new TypeError('blocked')); return F.apply(this, arguments); }; const X = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (bad(u)) throw new Error('blocked'); return X.apply(this, arguments); }; const SB = navigator.sendBeacon; if (SB) navigator.sendBeacon = function (u) { return bad(u) ? false : SB.apply(navigator, arguments); }; } catch (e) {} });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
    const st = { open: false, hits: 0 };
    if (block) await p.route(new RegExp('/chars/' + block + '\\.glb'), r => { st.hits++; if (st.open) return r.continue(); return r.abort(); });
    await p.goto(base + qs, { timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 }); await p.waitForTimeout(1000);
    if (name !== 'Hayden') { await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; persist(); }, name); await p.reload({ timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 }); }
    return { ctx, p, pe, st };
  };
  const startMatch = async (p, nm, oppName, tier) => {
    await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim,#s4Intro').forEach(e => e.remove()); }, nm);
    await p.evaluate(({ nm, oppName, tier }) => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[tier]; beginMatch({ mode: 'career', tier, p0: nm, oppKey: n.oppKey, oppName, oppAvg: T.avg, legs: T.legs, start: 501 }); }, { nm, oppName, tier });
  };
  const myTurn = async p => { const t0 = Date.now(); while (Date.now() - t0 < 200000) { const st = await p.evaluate(() => { try { if (S.bull) { if (!window.__forced) { window.__forced = 1; S.bull = null; S.cur = 0; S.busy = false; startTurn(); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') return true; await p.waitForTimeout(400); } return false; };
  const opp = p => p.evaluate(() => { try { const o = V._qa.opp(), u = o && o.userData; return { ck: u && u.ck, hold: !!(u && u.fxHold), fb: !!(u && u.fbStand) }; } catch (e) { return { ck: null }; } });
  const until = async (p, fn, lim) => { const t0 = Date.now(); let o; while (Date.now() - t0 < lim) { o = await fn(); if (o && o.ok) return Object.assign({ ms: Date.now() - t0 }, o); await p.waitForTimeout(500); } return Object.assign({ ms: -1 }, o || {}); };
  const standIn = (p, real) => until(p, async () => { const o = await opp(p); return Object.assign({ ok: !!(o.ck && /^t/.test(o.ck) && o.ck !== real && !o.hold) }, o); }, LIM);
  const real = async pg => pg.evaluate(async () => {
        const f = V._qa.fpFig(), B = f.userData.B; const log0 = S.log.length;
        Object.defineProperty(S, 'sway', { get: () => ({ x: 0, y: 0 }), set() {}, configurable: true }); S.aim = { x: 14, y: -22 };
        const pa = pullAt, ga = gauss, mr = Math.random; pullAt = () => .93; gauss = () => .35; Math.random = () => .37;
        const rec = []; let run = true;
        await new Promise(r => setTimeout(r, 600)); startPull('key'); await new Promise(r => setTimeout(r, 450)); S.lock = { x: 14, y: -22, t: performance.now() }; S.relAdd = 0; S.markerShift = 0; S.pullMs = 1000; S.pullMul = 1; S.lockTp = { L: 0, A: 39.95, w: 3.4921, tr: 2.4, P: 9.3975, kv: 1.07, kh: 1.07, s0: 10.5, dl: 0, D: 623.04, R0: 79.18, ramp: 14 }; release('key'); 
        let t = 0; while (S.log.length === log0 && t < 8000) { await new Promise(r => setTimeout(r, 50)); t += 50; } 
        await new Promise(r => setTimeout(r, 1300)); run = false; pullAt = pa; gauss = ga; Math.random = mr;
        const L = S.log[S.log.length - 1] || null; return { shot: L ? { x: L.x, y: L.y, hit: L.hit, score: L.score } : null, landed: S.log.length > log0 }; });

  if (want('P')) {
    const res = {};
    for (const fb of ['1', '0']) {
      const g = await boot('?s4=1&fallback=' + fb, 'Hayden', 'tdavid'); const p = g.p; await startMatch(p, 'Hayden', 'David', 1);
      ck(await myTurn(p), 'P' + fb + ': never reached my turn'); if (fb === '1') ck((await standIn(p, 'tdavid')).ms >= 0, 'P1: no stand-in drawn');
      res[fb] = await real(p); ck(res[fb].landed, 'P' + fb + ': the dart did not land'); ck(g.pe.length === 0, 'P' + fb + ': page errors ' + g.pe.slice(0, 2)); await g.ctx.close(); }
    out.P = res; ck(JSON.stringify(res['1'].shot) === JSON.stringify(res['0'].shot), 'P: the throw landed differently with the fallback on: ' + JSON.stringify(res));
  }
  if (want('S') || want('R')) for (const [tag, qs, real, oppName, tier] of [['S', '?s4=1&fallbackretry=12000', 'tdavid', 'David', 1], ['R', '?s4=1&fallbackretry=12000', 'tbigmal', 'Big Mal', 0]].filter(c => want(c[0]))) {
    const g = await boot(qs, 'Hayden', real); const p = g.p; await startMatch(p, 'Hayden', oppName, tier);
    const s = await standIn(p, real); ck(s.ms >= 0, tag + ': no stand-in drawn (' + s.ck + ')');
    if (tag === 'S') await p.evaluate(() => { S.p[1].legDarts = 1; });   // the opponent has thrown in this leg: no swap yet
    g.st.open = true;
    if (tag === 'S') { await until(p, async () => ({ ok: await p.evaluate(() => TOPS_RIGS().ids.includes('tdavid')) }), LIM).then(r => ck(r.ms >= 0, 'S: the retry never landed the real file'));
      await p.waitForTimeout(4000); const o = await opp(p); ck(o.ck !== 'tdavid' && o.fb, 'S: the stand-in was replaced mid-visit (' + o.ck + ')'); await p.evaluate(() => { S.p[1].legDarts = 0; }); }
    const r = await until(p, async () => { const o = await opp(p); return Object.assign({ ok: o.ck === real && !o.hold }, o); }, LIM); out[tag] = { standMs: s.ms, ck: s.ck, swapMs: r.ms, now: r.ck };
    ck(r.ms >= 0, tag + ': the real file did not replace the stand-in (' + r.ck + ')'); ck(g.pe.length === 0, tag + ': page errors ' + g.pe.slice(0, 2)); await g.ctx.close();
  }
  if (want('M') || want('C')) for (const tag of ['M', 'C'].filter(want)) {
    const g = await boot('?s4=1&fallbackretry=12000', 'David', 'tdavid'); const p = g.p;
    await p.evaluate(() => { window.__rbm = 0; const o = TOPS_FBCTX.rebuildMe; TOPS_FBCTX.rebuildMe = m => { const r = o(m); if (r) window.__rbm++; return r; }; });
    await startMatch(p, 'David', 'Kayden Milne', 1);
    const s = await until(p, async () => { const o = await p.evaluate(() => { const f = V._qa.fpFig && V._qa.fpFig(); return f && f.userData && f.userData.ck; }); return { ok: !!(o && /^t/.test(o) && o !== 'tdavid' && o !== 'hayden'), ck: o }; }, LIM);
    ck(s.ms >= 0, tag + ': no stand-in for the player (' + s.ck + ')'); ck(!TOY.includes(s.ck), tag + ': the toy');
    if (tag === 'C') { const n0 = await p.evaluate(() => window.__rbm); await p.waitForTimeout(10000); const n1 = await p.evaluate(() => window.__rbm); out.C = { rebuilds: n1 - n0, ck: s.ck }; ck(n1 - n0 <= 2, 'C: the player figure was rebuilt ' + (n1 - n0) + ' times in 10 s'); }
    else { g.st.open = true; const r = await until(p, async () => { const o = await p.evaluate(() => { const f = V._qa.fpFig && V._qa.fpFig(); return f && f.userData && f.userData.ck; }); return { ok: o === 'tdavid', ck: o }; }, LIM); out.M = { standMs: s.ms, swapMs: r.ms, ck: r.ck }; ck(r.ms >= 0, 'M: the pane figure never swapped back to the real file (' + r.ck + ')'); }
    ck(g.pe.length === 0, tag + ': page errors ' + g.pe.slice(0, 2)); await g.ctx.close();
  }
  if (want('Z')) {
    const g = await boot('?s4=1&faces=0', 'Hayden', 'tdavid'); const p = g.p; await startMatch(p, 'Hayden', 'David', 1); await p.waitForTimeout(12000 + 10000);
    const o = await opp(p); out.Z = o; ck(!o.hold && !o.fb, 'Z: with faces=0 the late friend was held or given a fallback stand-in ' + JSON.stringify(o)); ck(g.pe.length === 0, 'Z: page errors ' + g.pe.slice(0, 2)); await g.ctx.close();
  }
  if (want('T')) {
    const g = await boot('?s4=1&fallbackretry=12000', 'Hayden', 'tdavid'); const p = g.p; await startMatch(p, 'Hayden', 'David', 1); ck((await standIn(p, 'tdavid')).ms >= 0, 'T: no stand-in');
    await p.evaluate(() => { window.__calls = 0; for (const k of ['rebuild', 'load', 'loadLim']) { const o = TOPS_FBCTX[k]; TOPS_FBCTX[k] = function () { window.__calls++; return o.apply(this, arguments); }; } S.done = true; });
    g.st.open = true; await p.waitForTimeout(6000); const n = await p.evaluate(() => window.__calls); out.T = n; ck(n === 0, 'T: the opponent watcher kept working after the match (' + n + ' calls)'); ck(g.pe.length === 0, 'T: page errors ' + g.pe.slice(0, 2)); await g.ctx.close();
  }
  ck(supa === 0, supa + ' requests tried to reach supabase.co');
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-fallback-2');
})().catch(e => { console.log('ERR', e); process.exit(2); });
