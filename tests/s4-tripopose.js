// S5 look (24 Dec): this checks the pre-look pose / figures, which ?look=0 still loads; the new throw and figures are checked by tests/look-chars.js
// Tripopose (tc/s4tripopose.js), DEFAULT ON, kill switch ?tripopose=0. node tests/s4-tripopose.js [dir]   (SHOTS=<dir> keeps the stills)
//  A (no browser, all 28 t*.glb): the curl each model gets from Hayden's grip clip is a pure curl about the bone's local X (axis error < 0.02), with the SAME sign as Hayden's (positive, and the world direction
//    of local +X within 25 deg of Hayden's), lands within 12 deg of Hayden's absolute curl on every finger bone, and never twists the bone sideways (the raw clip does, which was the backwards-curl bug).
//  B (browser, opponents Dean Reyland / Maree Cooper / Kayden Milne vs Hayden, pull pose): the opponent's index/middle/ring/pinky curl matches the player's (about X, same sign, within 14 deg), the throw hand
//    is raised as the player's is (wrist within 0.14 m of the player's height relative to the head, the dart hand above the belt), and the head frames as the player's does in the pane camera (screen x within 0.08 of the player's and under 0.25 off centre, y in the pane band).
//  OFF (?tripopose=0): TOPS_TP.on is false and the finger bones are the raw clip again.   no page errors, no request leaves for supabase.co
const fs = require('fs'), path = require('path'), http = require('http');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')), SH = process.env.SHOTS;
const fail = [], out = {}; const ck = (c, m) => { if (!c) fail.push(m); };
// ---------- A
const TP = (() => { global.window = undefined; delete global.window; require(path.join(dir, 'tc/s4tripopose.js')); return globalThis.TOPS_TP; })();
const glb = f => { const b = fs.readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + l).toString()); return { j, bin: b.slice(20 + l + 8) }; };
const nm = n => (n || '').replace(/^mixamorig\d*:?/, '');
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qi = a => [-a[0], -a[1], -a[2], a[3]];
const rot = (v, r) => { const [x, y, z, w] = r, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + (y * t[2] - z * t[1]), v[1] + w * t[1] + (z * t[0] - x * t[2]), v[2] + w * t[2] + (x * t[1] - y * t[0])]; };
const deg = r => r * 180 / Math.PI;
const H = glb(path.join(dir, 'assets/chars/hayden.glb')); const gripH = {};
for (const an of H.j.animations) if (an.name === 'hayden_grip_hold') for (const c of an.channels) { if (c.target.path !== 'rotation') continue; const s = an.samplers[c.sampler], a = H.j.accessors[s.output], bv = H.j.bufferViews[a.bufferView], o = (bv.byteOffset || 0) + (a.byteOffset || 0), v = []; for (let k = 0; k < a.count * 4; k++) v.push(H.bin.readFloatLE(o + k * 4)); gripH[nm(H.j.nodes[c.target.node].name)] = v.slice(-4); }
const nodeOf = (g, n) => g.j.nodes.find(x => nm(x.name) === n);
const worldX = (g, n) => { const N = g.j.nodes, par = {}; N.forEach((x, i) => (x.children || []).forEach(c => par[c] = i)); let i = N.findIndex(x => nm(x.name) === n), r = [0, 0, 0, 1]; while (i !== undefined) { r = qm(N[i].rotation || [0, 0, 0, 1], r); i = par[i]; } return rot([1, 0, 0], r); };
const FB = []; for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const j of [1, 2, 3]) FB.push('RightHand' + f + j);
const hx = worldX(H, 'RightHandIndex1');
const all = fs.readdirSync(path.join(dir, 'assets/chars')).filter(f => /^t.*\.glb$/.test(f)).map(f => f.replace('.glb', ''));
ck(all.length >= 28, 'expected the 28 Tripo files, found ' + all.length);
let worstAxis = 0, worstAbs = 0, rawBad = 0, rawN = 0;
for (const k of all) {
  const g = glb(path.join(dir, 'assets/chars', k + '.glb')); const wx = worldX(g, 'RightHandIndex1'); const dot = wx[0] * hx[0] + wx[1] * hx[1] + wx[2] * hx[2];
  ck(deg(Math.acos(Math.min(1, dot))) < 25, `${k}: local +X curls the other way from Hayden's (${deg(Math.acos(Math.min(1, dot))).toFixed(0)} deg off)`);
  for (const bn of FB) {
    const nd = nodeOf(g, bn), hr = nodeOf(H, bn); if (!nd) { fail.push(`${k}: no ${bn}`); continue; }
    const rest = nd.rotation || [0, 0, 0, 1], res = TP.bone(bn, rest, hr.rotation || [0, 0, 0, 1], gripH[bn]), d = qm(qi(rest), res), s = d[3] < 0 ? -1 : 1;
    const axisErr = Math.hypot(d[1], d[2]) * 2, curl = deg(TP.twistX(d)), abs = deg(TP.twistX(res)) - deg(TP.twistX(gripH[bn]));
    worstAxis = Math.max(worstAxis, axisErr); worstAbs = Math.max(worstAbs, Math.abs(abs));
    ck(axisErr < 0.02, `${k} ${bn}: curl leaves the X axis (${axisErr.toFixed(3)} rad)`);
    if (!/3$/.test(bn)) ck(curl > 0, `${k} ${bn}: curls backwards (${curl.toFixed(0)} deg about X)`);
    ck(Math.abs(abs) < 12, `${k} ${bn}: ends ${abs.toFixed(0)} deg from Hayden's absolute curl`);
    const raw = qm(qi(rest), gripH[bn]); rawN++; if (Math.hypot(raw[1], raw[2]) * 2 > 0.1) rawBad++;
  }
}
out.A = { models: all.length, worstAxisErr: +worstAxis.toFixed(4), worstAbsCurlDiffDeg: +worstAbs.toFixed(1), rawClipSidewaysBones: rawBad + '/' + rawN };
ck(rawBad > 0, 'sanity: the raw clip should twist some bone sideways on the other models (it is the bug this fixes)');
if (process.env.A_ONLY) { console.log(JSON.stringify(out)); console.log(fail.length ? 'A FAIL\n' + fail.slice(0, 30).join('\n') : 'A PASS'); process.exit(fail.length ? 1 : 0); }
// ---------- B
(async () => {
  const { chromium } = require('playwright');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] }); let supa = 0;
  const run = async (qs, oppName, tag) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); });
    await p.route(/jsdelivr|googleapis|gstatic|supabase\.co|youtube|cdnjs/, r => { if (/supabase\.co/.test(r.request().url())) supa++; r.abort(); });
    const ready = () => p.waitForFunction(() => typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API && window.C3, null, { timeout: 400000 });
    await p.goto(base + qs + '&look=0', { timeout: 400000 }); await ready(); await p.waitForTimeout(1200);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; persist(); }); await p.reload({ timeout: 400000 }); await ready();
    await p.waitForFunction(() => { try { return TOPS_RIGS().ids.includes('hayden'); } catch (e) { return false; } }, null, { timeout: 200000 }).catch(() => {}); await p.waitForTimeout(1500);
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; save.totThrows = 500; save.matches = 30; newCareer(); save.tcWelSeen = 1; persist(); const l = $('login'); if (l) l.hidden = true; document.querySelectorAll('#s3Wel,.tc-sheet,.tc-poster,.tcpk,.tc-back,.tc-scrim').forEach(e => e.remove()); });
    await p.evaluate(nm => { const c = career(); c.next = null; const n = nextOpponent(); const T = TIERS[1]; beginMatch({ mode: 'career', tier: 1, p0: 'Hayden', oppKey: n.oppKey, oppName: nm, oppAvg: T.avg, legs: T.legs, start: 501 }); }, oppName);
    const t0 = Date.now(); let st = ''; while (Date.now() - t0 < 300000) { st = await p.evaluate(() => { try { if (S.bull) { if (!window.__forced) { window.__forced = 1; S.bull = null; S.cur = 0; S.busy = false; startTurn(); } return 'bull'; } if (S.cur === 0 && !S.busy && !S.bull) return 'my'; return 'wait'; } catch (e) { return 'err'; } }); if (st === 'my') break; await p.waitForTimeout(400); }
    ck(st === 'my', `${tag}: never reached my turn`);
    await p.waitForFunction(() => { const o = V._qa.opp(); return !!(o && o.userData && o.userData.B && o.userData.B.RightHandIndex1 && /^t/.test(o.userData.ck || '')); }, null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(2500);
    await p.mouse.click(195, 566); await p.waitForTimeout(1200); await p.evaluate(() => { const e = document.getElementById('s4Intro'); if (e) e.remove(); });
    const rd = who => p.evaluate(who => { const ph = { phase: 'pull', pull: .9 }; S.view = who === 'opp' ? 1 : 0; S.cur = who === 'opp' ? 1 : 0; S.busy = true; S.oppArm = Object.assign({}, ph); window.TOPS_TA_T = null; window.TOPS_FORCEOA = Object.assign({}, ph);
      return new Promise(r => setTimeout(() => { const f = who === 'opp' ? V._qa.opp() : V._qa.fpFig(), B = f.userData.B, v = new THREE.Vector3(), W = n => B[n].getWorldPosition(v.clone()), tw = q => { const s = q.w < 0 ? -1 : 1; return 2 * Math.atan2(s * q.x, s * q.w) * 180 / Math.PI; };
        const fq = {}; for (const n of ['Index', 'Middle', 'Ring', 'Pinky']) for (const j of [1, 2]) { const q = B['RightHand' + n + j].quaternion; fq[n + j] = { tw: tw(q), side: Math.hypot(q.y, q.z) }; }
        const h = W('Head'), w = W('RightHand'), fo = new THREE.Vector3(); f.getWorldPosition(fo);
        const cam = V._qa.faceCam(); cam.updateMatrixWorld(true); const nd = h.clone().project(cam);
        r({ ck: f.userData.ck, ndcX: nd.x, ndcY: nd.y, fq, raw: B.RightHandIndex1.quaternion.toArray(), wristRel: w.y - h.y, headX: h.x - fo.x, headY: h.y - fo.y, wristFromFloor: w.y - fo.y, hipY: W('Hips').y - fo.y }); }, 1800)); }, who);
    const me = await rd('me'), op = await rd('opp'); if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, tag + '_opp_pull.png') }); }
    const on = await p.evaluate(() => !!(window.TOPS_TP && TOPS_TP.on));
    ck(pe.length === 0, `${tag}: page errors ${pe.slice(0, 2).join(' | ')}`); await ctx.close(); return { me, op, on };
  };
  const names = ['Dean Reyland', 'Maree Cooper', 'Kayden Milne'];
  for (const n of names) {
    const tag = n.split(' ')[0].toLowerCase(), r = await run('?s4=1', n, tag); out[tag] = { opp: r.op.ck, wristRel: [+r.me.wristRel.toFixed(3), +r.op.wristRel.toFixed(3)], headX: +r.op.headX.toFixed(3), ndc: [+r.me.ndcX.toFixed(3), +r.op.ndcX.toFixed(3)], ndcY: [+r.me.ndcY.toFixed(3), +r.op.ndcY.toFixed(3)] };
    ck(r.on, `${tag}: TOPS_TP is not on by default`);
    for (const f of Object.keys(r.me.fq)) { const a = r.me.fq[f].tw, c = r.op.fq[f].tw; ck(c > 0 && Math.abs(a - c) < 14, `${tag} ${f}: curl ${c.toFixed(0)} deg vs the player's ${a.toFixed(0)} deg`); }
    ck(Math.abs(r.me.wristRel - r.op.wristRel) < 0.14, `${tag}: the throw hand sits ${(r.op.wristRel - r.me.wristRel).toFixed(2)} m from where the player's does (relative to the head)`);
    ck(r.op.wristFromFloor > r.op.hipY + 0.1, `${tag}: the dart hand is not above the belt in the pull`);
    ck(Math.abs(r.op.ndcX) < 0.25 && Math.abs(r.op.ndcX - r.me.ndcX) < 0.08, `${tag}: head frame x ${r.op.ndcX.toFixed(2)} (player ${r.me.ndcX.toFixed(2)}): not the player's framing`);
    ck(r.op.ndcY > -0.2 && r.op.ndcY < 0.3, `${tag}: head frame y ${r.op.ndcY.toFixed(2)} outside the pane band`);
    ck(Math.abs(r.op.headX) < 0.15 && Math.abs(r.me.headX) < 0.15, `${tag}: head off the pane centre (opp ${r.op.headX.toFixed(2)}, me ${r.me.headX.toFixed(2)} m)`);
  }
  const off = await run('?s4=1&tripopose=0', 'Dean Reyland', 'off'); out.off = { on: off.on, idx: off.op.raw.map(v => +v.toFixed(3)) };
  ck(!off.on, '?tripopose=0 left TOPS_TP on');
  // raw clip back: the hold clip's Index1 is [.281 .022 .015 .959] on the figure the clip was made for; with the switch off the opponent takes it as is
  ck(Math.abs(off.op.raw[0] - 0.281) < 0.02 && Math.abs(off.op.raw[3] - 0.959) < 0.02, '?tripopose=0: the opponent hand is not the raw clip ' + off.op.raw);
  out.supabaseAttemptsAborted = supa;   // the game's own save sync tries; every one is aborted at the route and the host is unresolvable, none leaves the box
  await b.close(); srv.close(); console.log(JSON.stringify(out));
  if (fail.length) { console.log('s4-tripopose: FAIL\n' + fail.slice(0, 40).join('\n') + (fail.length > 40 ? '\n+' + (fail.length - 40) + ' more' : '')); process.exit(1); } console.log('s4-tripopose: PASS');
})();
