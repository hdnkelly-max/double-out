// S5 look (24 Dec): this checks the pre-look pose / figures, which ?look=0 still loads; the new throw and figures are checked by tests/look-chars.js
// NOTE (12 Dec): this test pins the v6.80 module itself, so it boots with ?throwsame=0 (the v6.80 finger and torso overrides). The default behaviour (throwsame) is tests/s4-throwsame.js.
// Visible throwing mechanics (tc/s4throwanim.js, backlog 34), DEFAULT ON, kill switch ?throwanim=0. node tests/s4-throwanim.js [dir]   (VP=390x844 default; SHOTS=dir for pngs)
//  The player's Tripo figure (hayden, tdavid, tlee all checked) in the match pane:
//  ON, drawn at set times from the release (TOPS_DEBUGHOOKS TOPS_TA_T): before the release the hand holds the dart (dart drawn); 100 ms after, the finger and thumb bones differ from the grip
//    by a clear angle (index and middle straighter, ring and pinky curled, thumb out) and the dart is gone; 1 s after, the hand and the spine are back where they were at the set.
//    The spine tips forward and turns in the follow-through.
//  ON, a real throw through the game's own startPull / release (hayden): the hand has opened within 150 ms of the dart leaving, it is still open 300 ms after the dart left,
//    and it is back on the grip about a second after the release; the dart in hand is hidden from the moment the dart is in the air.
//  OFF (?throwanim=0): no window.TOPS_TA; the same real throw leaves the old pose: the hand stays on its grip with the dart drawn while the dart is in the air.
//  The shot is identical flag on and off: same input (frozen sway, fixed pull, fixed random), same landing x, y, label, score.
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
  const boot = async (qs, tag, key, name) => {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true }); const p = await ctx.newPage(); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { const bad = u => /supabase\.co/.test(String(u && u.url || u)); const W = window.WebSocket; window.WebSocket = function (u, pr) { if (bad(u)) throw new Error('blocked'); return new W(u, pr); }; window.WebSocket.prototype = W.prototype; ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => window.WebSocket[k] = W[k]); const F = window.fetch; window.fetch = function (u) { if (bad(u)) return Promise.reject(new TypeError('blocked')); return F.apply(this, arguments); }; const X = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (bad(u)) throw new Error('blocked'); return X.apply(this, arguments); }; const SB = navigator.sendBeacon; if (SB) navigator.sendBeacon = function (u) { return bad(u) ? false : SB.apply(navigator, arguments); }; } catch (e) {} });
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {} });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
    await p.goto(base + qs + '&look=0', { timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 }); await p.waitForTimeout(1200);
    // the name picks the player's model, and the model file is read at page start: save the name, reload, wait for the file, then start the match
    await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; persist(); }, name);
    await p.reload({ timeout: 400000 }); await p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 });
    await p.waitForFunction(k => { try { return TOPS_RIGS().ids.includes(k); } catch (e) { return false; } }, key, { timeout: 200000 }).catch(() => {}); await p.waitForTimeout(1500);
    await p.evaluate(nm => { save.authSeen = true; save.lessonDone = true; save.name = nm; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); }, name);
    await p.evaluate(nm => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[1]; beginMatch({ mode: 'career', tier: 1, p0: nm, oppKey: n.oppKey, oppName: 'Big Mal', oppAvg: T.avg, legs: T.legs, start: 501 }); }, name);
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 300000) { st = await p.evaluate(() => { try { if (S.bull) { if (!window.__forced) { window.__forced = 1; S.bull = null; S.cur = 0; S.busy = false; startTurn(); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    if (st !== 'my') fail.push(`${tag}: never reached my turn (${st})`);
    // the player's figure is the Tripo model for this name (the model file can land after the match starts)
    const got = await p.waitForFunction(k => { const f = V._qa.fpFig && V._qa.fpFig(); return !!(f && f.userData && f.userData.B && f.userData.B.RightHandIndex1 && f.userData.ck === k); }, key, { timeout: 120000 }).then(() => true).catch(() => false);
    ck(got, `${tag}: the player figure is not ${key}`); await p.waitForTimeout(1500);
    return { ctx, p, pe };
  };
  const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png') }); } };

  // a pose read at a set time from the release (debug override of the clock): finger bones, dart, spine
  const readAt = async (p, T) => { await p.evaluate(t => { window.TOPS_TA_T = t; }, T); await p.waitForTimeout(450); return p.evaluate(() => {
    const f = V._qa.fpFig(), B = f.userData.B, q = n => B[n].quaternion.toArray(), sp = (B.Spine1 || B.Spine).getWorldQuaternion(new THREE.Quaternion()).toArray(), hd = B.Head.getWorldPosition(new THREE.Vector3()).toArray();
    return { idx: q('RightHandIndex1'), idx2: q('RightHandIndex2'), mid: q('RightHandMiddle1'), ring: q('RightHandRing1'), pnk: q('RightHandPinky1'), th1: q('RightHandThumb1'), th2: q('RightHandThumb2'), sp, hd, dart: !!(f.userData.dt && f.userData.dt.visible) }; }); };
  const ang = (a, c) => { let d = Math.abs(a[0] * c[0] + a[1] * c[1] + a[2] * c[2] + a[3] * c[3]); return 2 * Math.acos(Math.min(1, d)); };

  // ---- flag ON, three Tripo characters ----
  for (const [key, name] of [['hayden', 'Hayden'], ['tdavid', 'David'], ['tlee', 'Lee']].filter(c => !process.env.KEYS || process.env.KEYS.split(',').includes(c[0]))) {
    const on = await boot('?s4=1&throwanim=1&throwsame=0', 'on-' + key, key, name); const p = on.p;
    ck(await p.evaluate(() => typeof window.TOPS_TA === 'object'), `${key}: TOPS_TA missing with the flag on`);
    const aim = await readAt(p, null); const pre = await readAt(p, -40), rel = await readAt(p, 100), fol = await readAt(p, 220), back = await readAt(p, 1000);
    out[key] = { fingers: +ang(pre.idx, rel.idx).toFixed(2), mid: +ang(pre.mid, rel.mid).toFixed(2), ring: +ang(pre.ring, rel.ring).toFixed(2), thumb: +Math.max(ang(pre.th1, rel.th1), ang(pre.th2, rel.th2)).toFixed(2), spine: +ang(aim.sp, fol.sp).toFixed(3), backIdx: +ang(aim.idx, back.idx).toFixed(3), backSp: +ang(aim.sp, back.sp).toFixed(3) };
    { const m = Math.max(...[pre, rel, fol, back].map(r => Math.hypot(r.hd[0] - aim.hd[0], r.hd[1] - aim.hd[1], r.hd[2] - aim.hd[2]))); out[key].headMove = +m.toFixed(3); ck(m < HEAD_MAX, `${key}: the head drifts ${m.toFixed(3)} m through the throw (pane frame is fixed while throwing; max ${HEAD_MAX})`); }
    ck(pre.dart, `${key}: the dart is not in the hand just before the release`); ck(!rel.dart, `${key}: the dart is still in the hand 100 ms after the release`);
    ck(ang(pre.idx, rel.idx) > .25 && ang(pre.mid, rel.mid) > .25, `${key}: index/middle did not open at the release (${out[key].fingers}, ${out[key].mid} rad)`);
    ck(ang(pre.ring, rel.ring) > .08 || ang(pre.pnk, rel.pnk) > .08, `${key}: ring/pinky did not change at the release`);
    ck(Math.max(ang(pre.th1, rel.th1), ang(pre.th2, rel.th2)) > .15, `${key}: the thumb did not open at the release (${out[key].thumb} rad)`);
    ck(ang(aim.sp, fol.sp) > .05, `${key}: the spine did not shift in the follow-through (${out[key].spine} rad)`);
    ck(ang(aim.idx, back.idx) < .12 && ang(aim.sp, back.sp) < .02, `${key}: not back on the set a second after the release (${out[key].backIdx}, ${out[key].backSp})`);
    if (key === 'hayden') {
      await shot(p, 'aim-' + VW); await readAt(p, -40); await shot(p, 'pre-release-' + VW); await readAt(p, 100); await shot(p, 'release-' + VW); await readAt(p, 220); await shot(p, 'follow-' + VW);
      // a real throw: frozen sway, fixed pull, fixed random; sample the figure every frame
      const real = async pg => pg.evaluate(async () => {
        window.TOPS_TA_T = null; const f = V._qa.fpFig(), B = f.userData.B; const log0 = S.log.length;
        Object.defineProperty(S, 'sway', { get: () => ({ x: 0, y: 0 }), set() {}, configurable: true }); S.aim = { x: 14, y: -22 };
        const pa = pullAt, ga = gauss, mr = Math.random; pullAt = () => .93; gauss = () => .35; Math.random = () => .37;
        const rec = []; let run = true; const tick = () => { if (!run) return; rec.push({ t: performance.now(), fly: !!S.flyingOwn, anim: !!S.anim, pull: !!S.pulling, ph: window.TOPS_TA && TOPS_TA.last() ? TOPS_TA.last().phase : '', q: B.RightHandIndex1.quaternion.toArray(), dart: !!(f.userData.dt && f.userData.dt.visible) }); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
        await new Promise(r => setTimeout(r, 600)); startPull('key'); await new Promise(r => setTimeout(r, 450)); const tPull = rec.length ? rec[rec.length - 1].q : null; S.lock = { x: 14, y: -22, t: performance.now() }; S.relAdd = 0; S.markerShift = 0; S.pullMs = 1000; S.pullMul = 1; S.lockTp = { L: 0, A: 39.95, w: 3.4921, tr: 2.4, P: 9.3975, kv: 1.07, kh: 1.07, s0: 10.5, dl: 0, D: 623.04, R0: 79.18, ramp: 14 }; const tRel = performance.now(); release('key'); const inp = { relMs: S.relMs, tp: S.lockTp || throwParams() };
        let t = 0; while (S.log.length === log0 && t < 8000) { await new Promise(r => setTimeout(r, 50)); t += 50; } const tLand = performance.now();
        await new Promise(r => setTimeout(r, 1300)); run = false; pullAt = pa; gauss = ga; Math.random = mr;
        const L = S.log[S.log.length - 1] || null; return { rec, tPull, tRel, tLand, inp, shot: L ? { x: L.x, y: L.y, hit: L.hit, score: L.score } : null, landed: S.log.length > log0 }; });
      out.realOn = await real(p);
    }
    ck(on.pe.length === 0, `ON ${key} page errors ${on.pe.slice(0, 2).join(' | ')}`);
    await on.ctx.close();
  }

  // ---- flag OFF ----
  const off = await boot('?s4=1&throwanim=0', 'off', 'hayden', 'Hayden');
  ck(await off.p.evaluate(() => typeof window.TOPS_TA === 'undefined'), 'OFF: TOPS_TA exists');
  const realOff = await off.p.evaluate(async () => {
    const f = V._qa.fpFig(), B = f.userData.B; const log0 = S.log.length;
    Object.defineProperty(S, 'sway', { get: () => ({ x: 0, y: 0 }), set() {}, configurable: true }); S.aim = { x: 14, y: -22 };
    const pa = pullAt, ga = gauss, mr = Math.random; pullAt = () => .93; gauss = () => .35; Math.random = () => .37;
    const rec = []; let run = true; const tick = () => { if (!run) return; rec.push({ t: performance.now(), fly: !!S.flyingOwn, anim: !!S.anim, q: B.RightHandIndex1.quaternion.toArray(), dart: !!(f.userData.dt && f.userData.dt.visible) }); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    await new Promise(r => setTimeout(r, 600)); startPull('key'); await new Promise(r => setTimeout(r, 450)); S.lock = { x: 14, y: -22, t: performance.now() }; S.relAdd = 0; S.markerShift = 0; S.pullMs = 1000; S.pullMul = 1; S.lockTp = { L: 0, A: 39.95, w: 3.4921, tr: 2.4, P: 9.3975, kv: 1.07, kh: 1.07, s0: 10.5, dl: 0, D: 623.04, R0: 79.18, ramp: 14 }; const tRel = performance.now(); release('key'); const inp = { relMs: S.relMs, tp: S.lockTp || throwParams() };
    let t = 0; while (S.log.length === log0 && t < 8000) { await new Promise(r => setTimeout(r, 50)); t += 50; } const tLand = performance.now();
    await new Promise(r => setTimeout(r, 1300)); run = false; pullAt = pa; gauss = ga; Math.random = mr;
    const L = S.log[S.log.length - 1] || null; return { rec, tRel, tLand, inp, shot: L ? { x: L.x, y: L.y, hit: L.hit, score: L.score } : null, landed: S.log.length > log0 }; });
  ck(off.pe.length === 0, 'OFF page errors ' + off.pe.slice(0, 2).join(' | '));

  // ---- the real throw, read ----
  const ro = out.realOn, rf = realOff; ck(ro.landed && rf.landed, `a real throw did not land (on ${ro.landed}, off ${rf.landed})`);
  const at = (R, ms) => { const tt = R.tRel + ms; let best = R.rec[0]; for (const r of R.rec) if (Math.abs(r.t - tt) < Math.abs(best.t - tt)) best = r; return best; };
  const flyStart = R => { const r = R.rec.find(x => x.t > R.tRel && x.fly); return r ? r.t - R.tRel : null; };
  // frame-rate independent (a software-rendered CI frame can be 100+ ms): read the frames the game drew in the follow-through and recovery, by the phase handed to the pose
  { const R = ro, s0 = at(R, -20), fl = R.rec.filter(r => r.ph === 'follow' || r.ph === 'reset'), fs0 = flyStart(R); out.realOnInfo = { flyStartMs: fs0 && Math.round(fs0), followFrames: fl.length };
    ck(fs0 != null, 'ON: the dart never took off in the real throw'); ck(fl.length > 0, 'ON: the real throw never drew a follow-through or recovery');
    const mx = Math.max(0, ...fl.map(r => ang(s0.q, r.q))); out.realOnInfo.openMax = +mx.toFixed(2); out.realOnInfo.back = +ang(s0.q, R.rec[R.rec.length - 1].q).toFixed(2);
    ck(fl.every(r => !r.dart), 'ON: the dart is drawn in the hand during the follow-through'); ck(mx > .25, 'ON: the hand never opened in the real throw (' + out.realOnInfo.openMax + ')');
    ck(fl.some(r => r.fly), 'ON: the follow-through did not start while the dart was in the air');
    ck(ang(s0.q, R.rec[R.rec.length - 1].q) < .15, 'ON: the hand is not back on its grip at the end (' + out.realOnInfo.back + ')'); }
  { const R = rf, s0 = at(R, -20), fs0 = flyStart(R), fl = R.rec.filter(r => r.fly && r.anim); out.realOffInfo = { flyStartMs: fs0 && Math.round(fs0), flightFrames: fl.length };
    const mv = Math.max(0, ...fl.map(r => ang(s0.q, r.q))); out.realOffInfo.moveMax = +mv.toFixed(3);
    ck(fl.length > 0 && mv < .05 && fl.every(r => r.dart), 'OFF: the old pose changed (hand moved ' + out.realOffInfo.moveMax + ', dart drawn in every flight frame ' + fl.every(r => r.dart) + ')'); }
  // the shot
  out.shots = { on: ro.shot, off: rf.shot, inOn: ro.inp, inOff: rf.inp }; ck(JSON.stringify(ro.inp) === JSON.stringify(rf.inp), 'the throw inputs differ flag on vs off (the test is not deterministic): ' + JSON.stringify([ro.inp, rf.inp]));
  ck(ro.shot && rf.shot && JSON.stringify(ro.shot) === JSON.stringify(rf.shot), 'the shot differs flag on vs off: ' + JSON.stringify(out.shots));
  ck(supa === 0, 'supabase.co requests: ' + supa);
  out.phases = out.realOn.rec.filter((r, i, a) => i === 0 || r.ph !== a[i - 1].ph || r.fly !== a[i - 1].fly).map(r => [Math.round(r.t - out.realOn.tRel), r.ph, r.fly ? 'fly' : '', r.anim ? 'anim' : '', r.pull ? 'pull' : '']); delete out.realOn; console.log(JSON.stringify(out));
  await b.close(); srv.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); } console.log('PASS s4-throwanim ' + VW + 'x' + VH);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
