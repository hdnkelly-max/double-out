// S5 look (24 Dec): this checks the pre-look pose / figures, which ?look=0 still loads; the new throw and figures are checked by tests/look-chars.js
// Throwsame (tc/s4throwsame.js), DEFAULT ON, kill switch ?throwsame=0. node tests/s4-throwsame.js [dir]   (VP=390x844 default)
//  The player's Tripo figure (hayden, tdavid, tlee) in the match pane takes the cast path of poseDarts, the one Kayden Milne (tgaz) runs, instead of the hand-tuned Tripo path + v6.80 overrides.
//  ON, per model, drawn at set times from the release (TOPS_DEBUGHOOKS TOPS_TA_T): TOPS_TS.same is true for the pane figure and false for the opponent; the dart is in the hand before the release and gone after;
//    the hand opens at the release (index and middle by a clear angle); the spine does NOT take the v6.80 forward lean and shoulder turn (the shift stays within the shared base lean) and is back at rest a second later;
//    the throw hand is back on the grip a second after the release; the head stays where the pane frame expects it.
//  ON, hayden: a real throw through the game's own startPull / release goes pull, throw, follow, reset in order, the dart is never drawn in the hand from the moment it is in the air until the reset has finished,
//    and lands exactly where the same throw lands with ?throwsame=0 (same x, y, label, score): the throw, the release and the flight are the game's, untouched.
//  ON, Kayden (the opponent, tgaz, when its file has loaded): his right finger bones at the same phase equal the player's (same grip path).
//  OFF (?throwsame=0): no window.TOPS_TS; the v6.80 torso lean is back (the spine shifts by more than the base lean in the follow-through).
//  no page errors, no request leaves for supabase.co
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS; const [VW, VH] = (process.env.VP || '390x844').split('x').map(Number);
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] }); const fail = [], out = {}; let supa = 0;
  const HEAD_MAX = 0.06; // m: the pane camera frames the head bone and is frozen during the throw
  const ck = (c, m) => { if (!c) fail.push(m); };
  const boot = async (qs, tag, key, name, pre) => {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { const bad = u => /supabase\.co/.test(String(u && u.url || u)); const W = window.WebSocket; window.WebSocket = function (u, pr) { if (bad(u)) throw new Error('blocked'); return new W(u, pr); }; window.WebSocket.prototype = W.prototype; ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => window.WebSocket[k] = W[k]); const F = window.fetch; window.fetch = function (u) { if (bad(u)) return Promise.reject(new TypeError('blocked')); return F.apply(this, arguments); }; const X = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (bad(u)) throw new Error('blocked'); return X.apply(this, arguments); }; const SB = navigator.sendBeacon; if (SB) navigator.sendBeacon = function (u) { return bad(u) ? false : SB.apply(navigator, arguments); }; } catch (e) {} });
    if (pre) await p.addInitScript(pre);
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
    await p.goto(base + qs + '&look=0', { timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 }); await p.waitForTimeout(1200);
    // the name picks the player's model, and the model file is read at page start: save the name, reload, wait for the file, then start the match
    await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; if (window.__vme) save.vlook = { me: window.__vme }; persist(); }, name);
    await p.reload({ timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 });
    await p.waitForFunction(k => { try { return k === '*' || TOPS_RIGS().ids.includes(k); } catch (e) { return false; } }, key, { timeout: 200000 }).catch(() => {}); await p.waitForTimeout(1500);
    await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; if (window.__vme) save.vlook = { me: window.__vme }; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }, name);
    await p.evaluate(nm => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[1]; beginMatch({ mode: 'career', tier: 1, p0: nm, oppKey: n.oppKey, oppName: 'Kayden Milne', oppAvg: T.avg, legs: T.legs, start: 501 }); }, name);
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 300000) { st = await p.evaluate(() => { try { if (S.bull) { if (!window.__forced) { window.__forced = 1; S.bull = null; S.cur = 0; S.busy = false; startTurn(); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    if (st !== 'my') fail.push(`${tag}: never reached my turn (${st})`);
    // the player's figure is the Tripo model for this name (the model file can land after the match starts)
    const got = await p.waitForFunction(k => { const f = V._qa.fpFig && V._qa.fpFig(); return !!(f && f.userData && f.userData.B && f.userData.B.RightHandIndex1 && (k === '*' ? f.userData.ck !== 'hayden' : f.userData.ck === k)); }, key, { timeout: 120000 }).then(() => true).catch(() => false);
    ck(got, `${tag}: the player figure is not ${key}`); await p.waitForTimeout(1500);
    return { ctx, p, pe };
  };
  const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png') }); } };

  // a pose read at a set time from the release (debug override of the clock): finger bones, dart, spine
  const readAt = async (p, T) => { await p.evaluate(t => { window.TOPS_TA_T = t; }, T); await p.waitForTimeout(450); return p.evaluate(() => {
    const f = V._qa.fpFig(), B = f.userData.B, q = n => B[n].quaternion.toArray(), sp = (B.Spine1 || B.Spine).getWorldQuaternion(new THREE.Quaternion()).toArray(), hd = B.Head.getWorldPosition(new THREE.Vector3()).toArray();
    return { idx: q('RightHandIndex1'), idx2: q('RightHandIndex2'), mid: q('RightHandMiddle1'), ring: q('RightHandRing1'), pnk: q('RightHandPinky1'), th1: q('RightHandThumb1'), th2: q('RightHandThumb2'), sp, hd, dart: !!(f.userData.dt && f.userData.dt.visible) }; }); };
  const ang = (a, c) => { let d = Math.abs(a[0] * c[0] + a[1] * c[1] + a[2] * c[2] + a[3] * c[3]); return 2 * Math.acos(Math.min(1, d)); };

  const real = async pg => pg.evaluate(async () => {
        window.TOPS_TA_T = null; const f = V._qa.fpFig(), B = f.userData.B; const log0 = S.log.length;
        Object.defineProperty(S, 'sway', { get: () => ({ x: 0, y: 0 }), set() {}, configurable: true }); S.aim = { x: 14, y: -22 };
        const pa = pullAt, ga = gauss, mr = Math.random; pullAt = () => .93; gauss = () => .35; Math.random = () => .37;
        const rec = []; let run = true; const tick = () => { if (!run) return; rec.push({ t: performance.now(), fly: !!S.flyingOwn, anim: !!S.anim, pull: !!S.pulling, ph: window.TOPS_TA && TOPS_TA.last() ? TOPS_TA.last().phase : '', q: B.RightHandIndex1.quaternion.toArray(), dart: !!(f.userData.dt && f.userData.dt.visible) }); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
        await new Promise(r => setTimeout(r, 600)); startPull('key'); await new Promise(r => setTimeout(r, 450)); const tPull = rec.length ? rec[rec.length - 1].q : null; S.lock = { x: 14, y: -22, t: performance.now() }; S.relAdd = 0; S.markerShift = 0; S.pullMs = 1000; S.pullMul = 1; S.lockTp = { L: 0, A: 39.95, w: 3.4921, tr: 2.4, P: 9.3975, kv: 1.07, kh: 1.07, s0: 10.5, dl: 0, D: 623.04, R0: 79.18, ramp: 14 }; const tRel = performance.now(); release('key'); const inp = { relMs: S.relMs, tp: S.lockTp || throwParams() };
        let t = 0; while (S.log.length === log0 && t < 8000) { await new Promise(r => setTimeout(r, 50)); t += 50; } const tLand = performance.now();
        await new Promise(r => setTimeout(r, 1300)); run = false; pullAt = pa; gauss = ga; Math.random = mr;
        const L = S.log[S.log.length - 1] || null; return { rec, tPull, tRel, tLand, inp, shot: L ? { x: L.x, y: L.y, hit: L.hit, score: L.score } : null, landed: S.log.length > log0 }; });

  const SPINE_MAX = 0.06;   // rad: the shared base lean moves the spine ~0.02-0.035 over a throw; the v6.80 override added ~0.09 on top
  for (const [key, name] of [['hayden', 'Hayden'], ['tdavid', 'David'], ['tlee', 'Lee']].filter(c => !process.env.KEYS || process.env.KEYS.split(',').includes(c[0]))) {
    const on = await boot('?s4=1&throwanim=1&throwsame=1', 'on-' + key, key, name); const p = on.p;
    ck(await p.evaluate(() => !!(window.TOPS_TS && window.TOPS_TS.on)), `${key}: TOPS_TS missing with the flag on`);
    ck(await p.evaluate(() => TOPS_TS.same(V._qa.fpFig())), `${key}: the pane figure does not take the cast path`);
    const aim = await readAt(p, null); const pre = await readAt(p, -40), rel = await readAt(p, 100), fol = await readAt(p, 220), back = await readAt(p, 1000);
    out[key] = { fingers: +ang(pre.idx, rel.idx).toFixed(2), mid: +ang(pre.mid, rel.mid).toFixed(2), spine: +ang(aim.sp, fol.sp).toFixed(3), backIdx: +ang(aim.idx, back.idx).toFixed(3), backSp: +ang(aim.sp, back.sp).toFixed(3) };
    { const m = Math.max(...[pre, rel, fol, back].map(r => Math.hypot(r.hd[0] - aim.hd[0], r.hd[1] - aim.hd[1], r.hd[2] - aim.hd[2]))); out[key].headMove = +m.toFixed(3); ck(m < HEAD_MAX, `${key}: the head drifts ${m.toFixed(3)} m through the throw (max ${HEAD_MAX})`); }
    ck(pre.dart, `${key}: the dart is not in the hand just before the release`); ck(!rel.dart, `${key}: the dart is still in the hand 100 ms after the release`);
    ck(ang(pre.idx, rel.idx) > .25 && ang(pre.mid, rel.mid) > .25, `${key}: index/middle did not open at the release (${out[key].fingers}, ${out[key].mid} rad)`);
    ck(ang(aim.sp, fol.sp) < SPINE_MAX, `${key}: the spine still takes the v6.80 lean in the follow-through (${out[key].spine} rad)`);
    ck(ang(aim.idx, back.idx) < .12 && ang(aim.sp, back.sp) < .02, `${key}: not back on the set a second after the release (${out[key].backIdx}, ${out[key].backSp})`);
    if (key === 'hayden') {
      // Kayden Milne is a cast model (tgaz in v6.80, tkayden from v6.81): its file must load, then same phase, same finger bones (the Director's grip clip poses go on both)
      const oppOk = await p.waitForFunction(() => { const o = V._qa.opp(); return !!(o && o.userData && /^t/.test(o.userData.ck || '') && o.userData.ck !== 'hayden' && o.userData.B && o.userData.B.RightHandIndex1); }, null, { timeout: 120000 }).then(() => true).catch(() => false);
      out.kayden = { loaded: oppOk, ck: await p.evaluate(() => { const o = V._qa.opp(); return o && o.userData && o.userData.ck; }) };
      ck(oppOk, 'Kayden (a cast model) did not load as the opponent: ' + out.kayden.ck);
      if (oppOk) {
        const ph = { phase: 'follow', pull: 1, k: .5 };
        const rd = async who => { await p.evaluate(({ ph, who }) => { S.view = who === 'opp' ? 1 : 0; S.cur = who === 'opp' ? 1 : 0; S.busy = true; S.oppArm = Object.assign({}, ph); window.TOPS_TA_T = null; window.TOPS_FORCEOA = Object.assign({}, ph); }, { ph, who }); await p.waitForTimeout(800);
          return p.evaluate(who => { const f = who === 'opp' ? V._qa.opp() : V._qa.fpFig(), B = f.userData.B; const o = {}; for (const n of ['Index', 'Middle', 'Ring', 'Pinky']) for (const j of [1, 2, 3]) o[n + j] = B['RightHand' + n + j].quaternion.toArray(); return { q: o, dart: !!(f.userData.dt && f.userData.dt.visible) }; }, who); };
        const mine = await rd('me'), kay = await rd('opp'); await p.evaluate(() => { window.TOPS_FORCEOA = null; S.cur = 0; S.view = 0; S.busy = false; S.oppArm = { pull: 0, phase: 'idle' }; });
        const twx = q => { const sg = q[3] < 0 ? -1 : 1; return 2 * Math.atan2(sg * q[0], sg * q[3]); };
        // tripopose (default on): Kayden's own rest splay is kept and only the CURL about the bone's X is Hayden's, so compare the curl angle; with ?tripopose=0 the raw quaternions are compared as before
        const tp = await p.evaluate(() => !!(window.TOPS_TP && TOPS_TP.on));
        const d = Math.max(...Object.keys(mine.q).filter(n => !tp || /[12]$/.test(n)).map(n => tp ? Math.abs(twx(mine.q[n]) - twx(kay.q[n])) : ang(mine.q[n], kay.q[n]))); out.kayden.fingerDiff = +d.toFixed(3);
        ck(d < .05, `hayden: the right-hand finger bones differ from Kayden's at the same phase (${d.toFixed(3)} rad)`); ck(!mine.dart && !kay.dart, 'the dart is drawn in the hand after the release (player or Kayden)');
        ck(await p.evaluate(() => !TOPS_TS.same(V._qa.opp())), 'TOPS_TS.same is true for the opponent');
      }
      await readAt(p, null); await shot(p, 'ts-aim-' + VW); await readAt(p, -40); await shot(p, 'ts-pre-release-' + VW); await readAt(p, 100); await shot(p, 'ts-release-' + VW); await readAt(p, 220); await shot(p, 'ts-follow-' + VW);
      out.realOn = await real(p);
    }
    ck(on.pe.length === 0, `ON ${key} page errors ${on.pe.slice(0, 2).join(' | ')}`);
    await on.ctx.close();
  }

  // ---- the windup lift (TOPS_TS.lift) reaches only hayden, tdavid and tlee; a cast model as the player and a non-Tripo player are untouched ----
  const lifts = {};
  const liftMove = async p => { const rd = async l => { await p.evaluate(l => { TOPS_TS.lift = l; window.TOPS_TA_T = null; window.TOPS_FORCEOA = { phase: 'pull', pull: 1, k: 1 }; }, l); await p.waitForTimeout(500); return p.evaluate(() => V._qa.fpFig().userData.B.RightHand.getWorldPosition(new THREE.Vector3()).toArray()); };
    const a = await rd(0), c = await rd(38); await p.evaluate(() => { window.TOPS_FORCEOA = null; }); return Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); };
  { const h = await boot('?s4=1&throwanim=1&throwsame=1', 'lift-hayden', 'hayden', 'Hayden'); lifts.hayden = +(await liftMove(h.p)).toFixed(3); ck(lifts.hayden > .02, `hayden: the windup lift does not move the hand (${lifts.hayden} m)`); await h.ctx.close(); }
  { const h = await boot('?s4=1&throwanim=1&throwsame=1', 'lift-cast', 'tmatt', 'Hayden', () => { window.__vme = 'tmatt'; });
    const k = await h.p.evaluate(() => V._qa.fpFig().userData.ck); lifts.castKey = k; ck(k === 'tmatt', 'cast-as-player: the player figure is ' + k);
    lifts.cast = +(await liftMove(h.p)).toFixed(3); ck(lifts.cast < .002, `cast model as player: the windup lift moved the hand (${lifts.cast} m)`);
    ck(await h.p.evaluate(() => !TOPS_TS.same(V._qa.opp())), 'cast-as-player: TOPS_TS.same is true for the opponent'); ck(h.pe.length === 0, 'cast-as-player page errors ' + h.pe.slice(0, 2).join(' | ')); await h.ctx.close(); }
  { const h = await boot('?s4=1&throwanim=1&throwsame=1&tripo=0', 'lift-nontripo', '*', 'Hayden');
    const k = await h.p.evaluate(() => V._qa.fpFig().userData.ck); lifts.nonTripoKey = k; ck(k && !/^(hayden|t[a-z]+)$/.test(k), 'non-Tripo player: the figure is ' + k);
    lifts.nonTripo = +(await liftMove(h.p)).toFixed(3); ck(lifts.nonTripo < .002, `non-Tripo player: the windup lift moved the hand (${lifts.nonTripo} m)`); ck(h.pe.length === 0, 'non-Tripo page errors ' + h.pe.slice(0, 2).join(' | ')); await h.ctx.close(); }
  out.lifts = lifts;

  // ---- flag OFF (v6.80 behaviour) ----
  const off = await boot('?s4=1&throwanim=1&throwsame=0', 'off', 'hayden', 'Hayden');
  ck(await off.p.evaluate(() => typeof window.TOPS_TS === 'undefined'), 'OFF: TOPS_TS exists');
  { const a = await readAt(off.p, null), f = await readAt(off.p, 220); out.off = { spine: +ang(a.sp, f.sp).toFixed(3) }; ck(ang(a.sp, f.sp) > .05, `OFF: the v6.80 lean is not back (${out.off.spine} rad)`); }
  out.realOff = await real(off.p);
  ck(off.pe.length === 0, 'OFF page errors ' + off.pe.slice(0, 2).join(' | '));

  // ---- the real throw, read ----
  const ro = out.realOn, rf = out.realOff; ck(ro.landed && rf.landed, `a real throw did not land (on ${ro.landed}, off ${rf.landed})`);
  { const seq = []; for (const r of ro.rec) if (r.ph && r.ph !== seq[seq.length - 1]) seq.push(r.ph); out.phases = seq.join('>');
    const i = x => seq.indexOf(x); ck(i('pull') >= 0 && i('throw') > i('pull') && i('follow') > i('throw') && i('reset') > i('follow'), 'ON: the real throw did not run pull, throw, follow, reset in order: ' + out.phases);
    const air = ro.rec.filter(r => r.ph === 'follow' || r.ph === 'reset'); ck(air.length > 0 && air.every(r => !r.dart), 'ON: the dart is drawn in the hand during the follow-through or recovery');
    ck(ro.rec.filter(r => r.ph === 'follow').some(r => r.fly), 'ON: the follow-through did not start while the dart was in the air'); }
  out.shots = { on: ro.shot, off: rf.shot }; ck(JSON.stringify(ro.inp) === JSON.stringify(rf.inp), 'the throw inputs differ flag on vs off: ' + JSON.stringify([ro.inp, rf.inp]));
  ck(ro.shot && rf.shot && JSON.stringify(ro.shot) === JSON.stringify(rf.shot), 'the shot differs flag on vs off: ' + JSON.stringify(out.shots));
  ck(supa === 0, 'supabase.co requests: ' + supa);
  delete out.realOn; delete out.realOff; console.log(JSON.stringify(out));
  await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-throwsame ' + VW + 'x' + VH);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
