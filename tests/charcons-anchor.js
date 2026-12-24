// S5 look (24 Dec): this checks the pre-look pose / figures, which ?look=0 still loads; the new throw and figures are checked by tests/look-chars.js
// Charcons hand-scale vs the throw presentation. node tests/charcons-anchor.js [dir]   (dir = built index.html + assets/)
// One real career match; the opponent is swapped across the characters that take the smallest hand scales, and for each the game's own poseRigged (the path the render loop calls) is run for windup,
// release, follow-through and reset with the hand bones at the table scale (charcons on) and at their own scale (what ?charcons=0 builds), with identical inputs. Measured: the dart anchor (the dart object
// poseDarts places) and the five right-hand fingertips in world space. A shift above the tolerance fails; the largest is printed in cm. Also: scaling is idempotent (a rig scaled again, or cloned
// and scaled again, ends on the same scale), and the opponent's hand bones really are at the table scale in the live figure.   no page errors, no request leaves for supabase.co
const {chromium} = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
const DART_TOL = Number(process.env.DART_TOL || 0.015), TIP_TOL = Number(process.env.TIP_TOL || 0.021), HEAD_TOL = 0.001;   // metres
const NAMES = (process.env.NAMES || 'OLD TREV,JONNY TATA,SCOTT MABEY,TERRY JOWETT,BIG MAL,PETE THE PLUMBER,PITA LELEI,NGAIRE POU,LISA TANE').split(',');
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.log('FAIL ' + m); } };
const types = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css'};
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'content-type': types[path.extname(u)] || 'application/octet-stream'}); r.end(d); }); }).listen(0);
(async () => {
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND']}); let supa = 0;
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}), p = await ctx.newPage(), pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); });
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
  const ready = () => p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, {timeout: 400000});
  await p.goto(base + '?s4=1&look=0', {timeout: 400000}); await ready(); await p.waitForTimeout(1200);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; persist(); }); await p.reload({timeout: 400000}); await ready();
  await p.waitForFunction(() => { try { return TOPS_RIGS().ids.includes('hayden'); } catch (e) { return false; } }, null, {timeout: 200000}).catch(() => {}); await p.waitForTimeout(1500);
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
  await p.evaluate(() => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[1]; beginMatch({mode: 'career', tier: 1, p0: 'Hayden', oppKey: n.oppKey, oppName: 'Dean Reyland', oppAvg: T.avg, legs: T.legs, start: 501}); });
  const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 300000) { st = await p.evaluate(() => { try { if (S.bull) { if (!window.__forced) { window.__forced = 1; S.bull = null; S.cur = 0; S.busy = false; startTurn(); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
  ck(st === 'my', 'never reached my turn');
  await p.waitForFunction(() => { const o = V._qa.opp(); return !!(o && o.userData && o.userData.B && o.userData.B.RightHandIndex1); }, null, {timeout: 120000}).catch(() => {}); await p.waitForTimeout(2000);
  await p.mouse.click(195, 566); await p.waitForTimeout(1200); await p.evaluate(() => { const e = document.getElementById('s4Intro'); if (e) e.remove(); });
  const res = {}; let worstDart = 0, worstTip = 0, worstHead = 0;
  for (const nm of NAMES) {
    const sw = await p.evaluate(async nm => { const D = TOPS_DBG, L = D.last(), want = D.trOppKey(L[0], nm); D.setOppLook(L[0], nm, L[2]); const RIGS = {get(k){ return D.rigOf(k); }}, RIG_WAIT = {}, loadChar = k => TOPS_LOADCHAR(k); const t = Date.now(); while (Date.now() - t < 90000) { const o = V._qa.opp(); if (want && o && o.userData && o.userData.ck === want && o.userData.B && o.userData.B.RightHandIndex3 && D.rigOf(want)) return {ck: want}; if (want && !D.rigOf(want)) loadChar(want); await new Promise(r => setTimeout(r, 300)); } return {ck: want, timeout: true}; }, nm);
    if (sw.timeout) { ck(false, nm + ': opponent model ' + sw.ck + ' never built'); continue; }
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => {
      const T = THREE, f = V._qa.opp(), B = f.userData.B, ck = f.userData.ck, hs = TOPS_CC.hand(ck), dt = f.userData.dt, v = new T.Vector3();
      const W = o => o.getWorldPosition(new T.Vector3()), hands = ['LeftHand', 'RightHand'].map(n => B[n]);
      const tipNames = ['RightHandIndex3', 'RightHandMiddle3', 'RightHandRing3', 'RightHandPinky3', 'RightHandThumb3'];
      const setHands = on => hands.forEach(b => { if (!b.userData.ccRest) b.userData.ccRest = (b.scale.x / (on ? 1 : hs) > 0 ? [b.scale.x / hs, b.scale.y / hs, b.scale.z / hs] : [1, 1, 1]); const rr = b.userData.ccRest, k = on ? hs : 1; b.scale.set(rr[0] * k, rr[1] * k, rr[2] * k); });
      const scaleNow = hands.map(b => b.scale.x);
      const phases = [['idle', {phase: 'idle'}], ['windup .5', {phase: 'pull', pull: .5}], ['windup 1', {phase: 'pull', pull: 1}], ['release .3', {phase: 'throw', pull: 1, k: .3}], ['release .6', {phase: 'throw', pull: 1, k: .6}], ['release 1', {phase: 'throw', pull: 1, k: 1}], ['follow .5', {phase: 'follow', pull: 1, k: .5}], ['follow 1', {phase: 'follow', pull: 1, k: 1}], ['reset .5', {phase: 'reset', k: .5}]];
      const snap = oa => { TOPS_DBG.poseRigged(f, Object.assign({}, oa), TOPS_DBG.boardC, false); f.updateWorldMatrix(true, true); const o = {dart: dt ? W(dt) : null, head: W(B.Head)}; tipNames.forEach(n => o[n] = W(B[n])); return o; };
      const rows = []; let noise = 0;
      phases.forEach(([nm, oa]) => { setHands(true); const a = snap(oa), a2 = snap(oa); setHands(false); const c = snap(oa); setHands(true);
        const d = (x, y) => x && y ? x.distanceTo(y) : 0; let tip = 0; tipNames.forEach(n => { tip = Math.max(tip, d(a[n], c[n])); }); noise = Math.max(noise, d(a.dart, a2.dart), d(a.head, a2.head));
        rows.push({ph: nm, dart: d(a.dart, c.dart), tip, head: d(a.head, c.head)}); });
      return {ck, hs, scaleNow, rows, noise, hadDart: !!dt};
    });
    res[nm] = r; const wd = Math.max(...r.rows.map(x => x.dart)), wt = Math.max(...r.rows.map(x => x.tip)), wh = Math.max(...r.rows.map(x => x.head));
    worstDart = Math.max(worstDart, wd); worstTip = Math.max(worstTip, wt); worstHead = Math.max(worstHead, wh);
    console.log(nm.padEnd(18), r.ck.padEnd(9), 'hand', r.hs, 'dart max', (wd * 100).toFixed(2) + ' cm', 'tip max', (wt * 100).toFixed(2) + ' cm', 'head', (wh * 100).toFixed(2) + ' cm', 'noise', (r.noise * 100).toFixed(3));
    ck(r.hadDart, nm + ': no dart object on the figure'); ck(r.hs < 1 && Math.abs(r.scaleNow[1] / r.scaleNow[0] - 1) < 1e-6, nm + ': hand bones are not at the table scale');
    ck(wd <= DART_TOL, `${nm} (${r.ck}): the dart anchor moves ${(wd * 100).toFixed(2)} cm (limit ${DART_TOL * 100})`); ck(wt <= TIP_TOL, `${nm} (${r.ck}): a fingertip moves ${(wt * 100).toFixed(2)} cm (limit ${TIP_TOL * 100})`); ck(wh <= HEAD_TOL, `${nm}: the head bone moves ${(wh * 100).toFixed(2)} cm`);
    if (SH && nm === NAMES[0]) { fs.mkdirSync(SH, {recursive: true}); }
  }
  // idempotent: scale a rig twice, and a clone of it, and the numbers do not move
  const idem = await p.evaluate(() => { const key = V._qa.opp().userData.ck, base = TOPS_DBG.rigOf(key) || V._qa.opp(), hb = () => ['LeftHand', 'RightHand'].map(n => base.getObjectByName(key + '_' + n).scale.toArray().map(v => +v.toFixed(6)).join(',')); const a = hb(); TOPS_CC.hands(base, key); const b2 = hb(); TOPS_CC.hands(base, key); const c = hb(); const cl = base.clone(true); TOPS_CC.hands(cl, key); TOPS_CC.hands(cl, key); const d = ['LeftHand', 'RightHand'].map(n => cl.getObjectByName(key + '_' + n).scale.toArray().map(v => +v.toFixed(6)).join(',')); return {a, b2, c, d}; });
  ck(JSON.stringify(idem.a) === JSON.stringify(idem.b2) && JSON.stringify(idem.b2) === JSON.stringify(idem.c) && JSON.stringify(idem.c) === JSON.stringify(idem.d), 'hand scale is not idempotent: ' + JSON.stringify(idem));
  console.log('idempotent', JSON.stringify(idem.a), '->', JSON.stringify(idem.d));
  ck(pe.length === 0, 'page errors ' + pe.slice(0, 2).join(' | ')); ck(true, ''); await ctx.close(); await b.close(); srv.close();
  console.log(`MAX dart anchor ${(worstDart * 100).toFixed(2)} cm (limit ${DART_TOL * 100}), fingertip ${(worstTip * 100).toFixed(2)} cm (limit ${TIP_TOL * 100}), head ${(worstHead * 100).toFixed(2)} cm; supabase attempts aborted ${supa}`);
  console.log(fail.length ? 'FAIL: ' + fail.length : 'PASS charcons-anchor');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
