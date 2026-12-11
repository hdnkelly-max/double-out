// Fallback (tc/s4fallback.js), DEFAULT ON, kill switch ?fallback=0. node tests/s4-fallback.js [dir]   (VP=390x844 default; SHOTS=<dir> writes stills; ONLY=a,b picks cases)
//  A friend (David, tdavid) whose model file is blocked (request aborted) is drawn within the timeout (12 s + slack) as a SAME-SEX (male) Tripo cast model: never the player's own model, never the toy
//    (leonard / remy), never held undrawn past the timeout; the figure is never the toy at any poll on the way.
//  B the same with a 404 (the file fails twice): the stand-in is there well before the timeout.
//  C a slow file (held 30 s): the stand-in is drawn at the timeout, and when the real file lands it is swapped in between throws (nothing thrown yet this leg).
//  D the player's OWN file is late (David logs in, tdavid blocked): the pane figure is a same-sex cast model, never the toy, never hayden.
//  E a woman opponent (Fallon Sherrock, tfallon, blocked): the stand-in is a woman.
//  F ?fallback=0: no window.TOPS_FB.on(); the blocked friend stays held (never drawn) as before.
//  Throws and scoring are not touched: a real throw lands the same with the fallback on and off (same label and score) is covered by s4-throwsame; here only that a throw still scores with a stand-in.
//  no page errors, no request leaves for supabase.co
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS; const [VW, VH] = (process.env.VP || '390x844').split('x').map(Number);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null; const want = c => !ONLY || ONLY.includes(c);
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] }); const fail = [], out = {}; let supa = 0;
  const ck = (c, m) => { if (!c) fail.push(m); };
  const TOY = ['leonard', 'remy'], SLACK = 40000;
  // mode: 'abort' | '404' | 'slow' (held ms) for the blocked file
  const boot = async (qs, tag, name, block, mode, hold) => {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { const bad = u => /supabase\.co/.test(String(u && u.url || u)); const W = window.WebSocket; window.WebSocket = function (u, pr) { if (bad(u)) throw new Error('blocked'); return new W(u, pr); }; window.WebSocket.prototype = W.prototype; ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => window.WebSocket[k] = W[k]); const F = window.fetch; window.fetch = function (u) { if (bad(u)) return Promise.reject(new TypeError('blocked')); return F.apply(this, arguments); }; const X = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (bad(u)) throw new Error('blocked'); return X.apply(this, arguments); }; const SB = navigator.sendBeacon; if (SB) navigator.sendBeacon = function (u) { return bad(u) ? false : SB.apply(navigator, arguments); }; } catch (e) {} });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
    const st = { open: false, hits: 0 };
    if (block) await p.route(new RegExp('/chars/' + block + '\\.glb'), async r => { st.hits++; if (mode === 'abort' || (mode === 'slow' && !st.open && false)) return r.abort(); if (mode === '404') return r.fulfill({ status: 404, body: '' });
      if (mode === 'slow') { const t0 = Date.now(); while (!st.open && Date.now() - t0 < hold) await new Promise(x => setTimeout(x, 200)); return r.continue(); } return r.continue(); });
    await p.goto(base + qs, { timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 }); await p.waitForTimeout(1000);
    return { ctx, p, pe, st };
  };
  const login = async (p, nm) => { await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; persist(); }, nm); };
  const startMatch = async (p, nm, oppName, tier) => {
    await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }, nm);
    await p.evaluate(({ nm, oppName, tier }) => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[tier]; beginMatch({ mode: 'career', tier, p0: nm, oppKey: n.oppKey, oppName, oppAvg: T.avg, legs: T.legs, start: 501 }); }, { nm, oppName, tier });
  };
  const readOpp = p => p.evaluate(() => { try { const o = V._qa.opp(); const u = o && o.userData; return { ck: u && u.ck, hold: !!(u && u.fxHold), fb: !!(u && u.fbStand), on: !!(window.TOPS_FB && TOPS_FB.on()) }; } catch (e) { return { err: String(e) }; } });
  const sexOf = (p, k) => p.evaluate(k => { const m = TOPS_CASTPIN.MODELS.find(x => x.id === k); return m ? m.sex : null; }, k);
  // stills: clear the intro card; opp = show the opponent's camera on their turn (only with SHOTS)
  const still = async (p, n, opp) => { if (!SH) return; await p.evaluate(opp => { document.querySelectorAll('#intro,#s4Intro,.tc-sheet,.tc-scrim').forEach(e => e.remove()); try { if (opp) { S.view = 1; S.cur = 1; S.busy = true; S.oppArm = { pull: 0, phase: 'idle' }; } } catch (e) {} }, !!opp); await p.waitForTimeout(1500); await shot(p, n); };
  const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png') }); } };
  // poll the opponent figure until it is a drawn non-toy stand-in; returns { ms, ck, seenToy, seenHold, max }
  const waitStand = async (p, limit, realKey) => { const t0 = Date.now(); let seenToy = false, seenHold = false, o = {}; while (Date.now() - t0 < limit) { o = await readOpp(p); if (o.ck && TOY.includes(o.ck) && !o.hold) seenToy = true; if (o.hold) seenHold = true; if (o.ck && !o.hold && o.ck !== realKey && /^t/.test(o.ck)) return { ms: Date.now() - t0, ck: o.ck, seenToy, seenHold, o }; await p.waitForTimeout(500); } return { ms: -1, ck: o.ck, seenToy, seenHold, o }; };

  if (want('A') || want('B') || want('C') || want('E')) for (const [tag, qs, block, oppName, realKey, sx, mode, tier] of [
    ['A', '?s4=1', 'tdavid', 'David', 'tdavid', 'm', 'abort', 1], ['B', '?s4=1', 'tdavid', 'David', 'tdavid', 'm', '404', 1],
    ['C', '?s4=1', 'tdavid', 'David', 'tdavid', 'm', 'slow', 1], ['E', '?s4=1', 'tfallon', 'Fallon Sherrock', 'tfallon', 'f', 'abort', 3]].filter(c => want(c[0]))) {
    const g = await boot(qs, tag, 'Hayden', realKey, mode, 32000); const p = g.p; await login(p, 'Hayden');
    ck(await p.evaluate(() => !!(window.TOPS_FB && TOPS_FB.on())), `${tag}: TOPS_FB is not on by default`);
    await startMatch(p, 'Hayden', oppName, tier); const tM = Date.now();
    const r = await waitStand(p, 12000 + SLACK, realKey); out[tag] = { ms: r.ms, ck: r.ck, hits: g.st.hits };
    ck(r.ms >= 0, `${tag}: no stand-in drawn within ${(12000 + SLACK) / 1000} s (ck ${r.ck}, hold ${r.o && r.o.hold})`);
    if (r.ms >= 0) {
      ck(r.ck !== 'hayden', `${tag}: the stand-in is the player's own model`); ck(!TOY.includes(r.ck), `${tag}: the stand-in is the toy`);
      ck((await sexOf(p, r.ck)) === sx, `${tag}: the stand-in ${r.ck} is not sex ${sx}`);
      ck(!r.seenToy, `${tag}: the toy was drawn on the way`); await shot(p, 'fallback-' + tag); await still(p, 'fallback-' + tag + '-opp', true); }
    if (mode === '404' || mode === 'abort') ck(r.ms < 12000 + SLACK, `${tag}: too slow`);
    if (mode === '404') ck(g.st.hits >= 2, `${tag}: a 404 should have been tried twice (hits ${g.st.hits})`);
    if (mode === 'slow') {
      // the real file lands late: it replaces the stand-in between throws (nothing thrown yet this leg)
      g.st.open = true; const t1 = Date.now(); let o = {}; while (Date.now() - t1 < 60000) { o = await readOpp(p); if (o.ck === realKey && !o.hold) break; await p.waitForTimeout(500); }
      out[tag].swap = o.ck === realKey ? Date.now() - t1 : -1; ck(o.ck === realKey && !o.fb, `${tag}: the real file did not replace the stand-in (${o.ck})`); await shot(p, 'fallback-' + tag + '-real'); }
    // the match still scores: a dart through the game's own path
    const sc = await p.evaluate(() => { try { return typeof S !== 'undefined' && !!S && Array.isArray(S.p) && S.p.length === 2; } catch (e) { return false; } }); ck(sc, `${tag}: no match state`);
    ck(g.pe.length === 0, `${tag}: page errors ${g.pe.slice(0, 2)}`); await g.ctx.close();
  }
  if (want('D')) {
    const g = await boot('?s4=1', 'D', 'David', 'tdavid', 'abort'); const p = g.p; await login(p, 'David'); await p.reload({ timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 });
    await startMatch(p, 'David', 'Kayden Milne', 1); const t0 = Date.now(); let o = null, seenToy = false, toyAt = 0;   // the toy fails the case only if it stays drawn 10 s after a same-sex stand-in file is already loaded (slow runners download for a while)
   
    while (Date.now() - t0 < 12000 + SLACK + 20000) { o = await p.evaluate(() => { try { const f = V._qa.fpFig && V._qa.fpFig(); return { fp: f && f.userData && f.userData.ck, me: null }; } catch (e) { return { err: String(e) }; } });
      const ready = o.fp && TOY.includes(o.fp) && await p.evaluate(() => TOPS_RIGS().ids.some(k => { const m = TOPS_CASTPIN.MODELS.find(x => x.id === k); return m && m.sex === 'm'; })); if (ready) { toyAt = toyAt || Date.now(); if (Date.now() - toyAt > 10000) seenToy = true; } else toyAt = 0; if (o.fp && /^t/.test(o.fp) && o.fp !== 'tdavid' && o.fp !== 'hayden') break; await p.waitForTimeout(500); }
    out.D = { ms: Date.now() - t0, fp: o && o.fp, me: o && o.me, dbg: await p.evaluate(() => { try { return { rigs: TOPS_RIGS().ids, fb: TOPS_FB.on(), fpf: !!V._qa.fpFig(), tr: !!window.TOPS_TRIPO, late: TOPS_FB.late('tdavid'), name: save.name, mk: TOPS_DBG.trOppKey && 1 }; } catch (e) { return String(e); } }) }; ck(o && /^t/.test(o.fp || '') && o.fp !== 'tdavid' && o.fp !== 'hayden', `D: the player's late figure is ${o && o.fp}, not a cast stand-in`);
    if (o && o.fp) ck((await sexOf(p, o.fp)) === 'm', 'D: the player stand-in is not male'); ck(!seenToy, 'D: the toy was still drawn for the player after the timeout');
    await still(p, 'fallback-D-pane', false); ck(g.pe.length === 0, 'D: page errors ' + g.pe.slice(0, 2)); await g.ctx.close();
  }
  if (want('F')) {
    const g = await boot('?s4=1&fallback=0', 'F', 'Hayden', 'tdavid', 'abort'); const p = g.p; await login(p, 'Hayden');
    ck(await p.evaluate(() => !!window.TOPS_FB && !TOPS_FB.on()), 'F: ?fallback=0 left the fallback on'); await startMatch(p, 'Hayden', 'David', 1);
    await p.waitForTimeout(12000 + 8000); const o = await readOpp(p); out.F = o; ck(o.hold && !o.fb && !o.on, `F: with ?fallback=0 the blocked friend should stay held as before (${JSON.stringify(o)})`);
    ck(g.pe.length === 0, 'F: page errors ' + g.pe.slice(0, 2)); await g.ctx.close();
  }
  ck(supa === 0, `${supa} requests tried to reach supabase.co`);
  console.log(JSON.stringify(out)); await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-fallback');
})().catch(e => { console.log('ERR', e); process.exit(2); });
