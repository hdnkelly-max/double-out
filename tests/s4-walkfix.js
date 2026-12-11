// WALKFIX (tc/walkfix.js, default on, ?walkfix=0 off): the match walk-on of a Tripo figure. Hayden (11 Dec): the body twisted and a dart came out of his face.
// (tests/s4-walkon.js already exists and covers the walk-on song and entrance screen, so this one is s4-walkfix.)
// The walk-on plays Mixamo clips on the Tripo rig; its Hips frame is turned 90 degrees and its arms rest in an A pose, so the copied rotations twisted it.
// Runs the real walk-on at 390x844 (Hayden = hayden, a friend = tdavid, a friend whose Armature (not Hips) is turned = tgene) and asserts, at every sampled frame,
//   1. twist: the shoulder line and the pelvis line (left minus right arm / upper leg) stay within MAX_TWIST degrees of each other (about the vertical),
//   2. facing: the pelvis faces the way the figure is turned (the clip's own sway is small; the bug is 90 degrees),
//   3. darts: no dart mesh (the spares in the off hand, the throwing dart) is inside the head's bounding sphere (the median and RMS radius of the skinned head vertices, hair included),
//   4. retarget() of a Tripo clip returns a clip, and ?walkfix=0 gives null (the clip is played as it was).
// Frame strip: stills at fixed points of the walk-on go to WO_OUT (default tests/out/walkon). WO_Q='&walkfix=0' captures the "before"; WO_NOASSERT=1 prints without failing.
// ?walkfix=0/1 sticks in sessionStorage for the tab session (like ?pace), so a page opened with =0 stays off until the tab closes or =1 is passed.
// usage: node tests/s4-walkfix.js [dir]     one browser at a time, load under 1.5 (uptime).
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const OUT = process.env.WO_OUT || path.join(__dirname, 'out', 'walkon'); fs.mkdirSync(OUT, { recursive: true });
const EXTRA = process.env.WO_Q || ''; const NOASSERT = process.env.WO_NOASSERT === '1'; const TAG = process.env.WO_TAG || 'after';
const WHO = (process.env.WO_WHO == null ? 'Hayden,David,Gene' : process.env.WO_WHO).split(',').filter(Boolean);
const MAX_TWIST = 45, MAX_FACING = 45, KS = [.02, .1, .2, .3, .4, .48, .55, .65, .75, .85, .92, .97];
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(dir, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : /\.webp$/.test(u) ? 'image/webp' : /\.json$/.test(u) ? 'application/json' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
// the page-side measuring kit
const KIT = () => {
  const wrap = a => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
  const yawOf = v => Math.atan2(v.x, v.z) * 180 / Math.PI;
  window.__woMeasure = () => { const f = V._qa.meFig(), u = f.userData, B = u.B, T = THREE; f.updateMatrixWorld(true);
    const wp = b => b.getWorldPosition(new T.Vector3());
    const line = (a, b) => { const v = wp(B[a]).sub(wp(B[b])); v.y = 0; return v; };
    const pel = line('LeftUpLeg', 'RightUpLeg'), sho = line('LeftArm', 'RightArm');
    const th = f.rotation.y, exp = new T.Vector3(-Math.cos(th), 0, Math.sin(th));   // at rotation 0 the figure faces -z, its left is -x
    // the rest pose's own shoulder-to-pelvis offset (the cartoon rigs are not symmetric at rest): from the skeleton's inverse bind matrices
    if (u._woRest === undefined) { let sm = null; f.traverse(o => { if (!sm && o.isSkinnedMesh && o.skeleton) sm = o; }); const P = n => new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sm.skeleton.boneInverses[sm.skeleton.bones.indexOf(B[n])]).invert());
      const rl = (a, b) => { const v = P(a).sub(P(b)); v.y = 0; return v; }; u._woRest = wrap(yawOf(rl('LeftArm', 'RightArm')) - yawOf(rl('LeftUpLeg', 'RightUpLeg'))); }
    const twist = wrap(yawOf(sho) - yawOf(pel) - u._woRest), facing = wrap(yawOf(pel) - yawOf(exp));
    // the head's bounding sphere: centred 0.19 m above the Head bone with radius 0.27 m. Those are the median vertex and the RMS distance of Hayden's skinned head
    // vertices (hair included: 2300 of them); the Tripo figures are all normalised to 1.78 m with bobble heads of that size, so the one sphere serves the cast
    const sph = { c: wp(B.Head).add(new T.Vector3(0, .19, 0)), r: .27 };
    // darts: the spares in the off hand and the throwing dart, as their world boxes
    const darts = []; B.LeftHand.children.forEach(c => { if (c.userData && c.userData.spare && c.visible) darts.push(['spare', new T.Box3().setFromObject(c)]); });
    if (u.dt && u.dt.visible) darts.push(['throw', new T.Box3().setFromObject(u.dt)]);
    let minClear = 9, which = "", minD = 9;
    darts.forEach(([n, bx]) => { const cl = bx.distanceToPoint(sph.c) - sph.r; if (cl < minClear) { minClear = cl; which = n; } });
    return { twist: +twist.toFixed(1), facing: +facing.toFixed(1), clear: +minClear.toFixed(3), which, sphR: sph.r, nd: darts.length, dtVis: !!(u.dt && u.dt.visible), hc: sph.c.toArray().map(x => +x.toFixed(2)), lh: wp(B.LeftHand).toArray().map(x => +x.toFixed(2)), rh: wp(B.RightHand).toArray().map(x => +x.toFixed(2)), sp: darts.filter(d => d[0] === 'spare').map(d => d[1].getCenter(new T.Vector3()).toArray().map(x => +x.toFixed(2))) }; };
};
(async () => { const lines = []; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'] }); const fail = [], rep = {};
  const boot = async (who) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p._pe = []; p.on('pageerror', e => p._pe.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.removeItem('tcWalkSeen'); } catch (x) {} });
    await p.route(/supabase\.co|fonts\.(googleapis|gstatic)\.com|jsdelivr|youtube/, r => r.abort());
    await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, r => r.fulfill({ path: dir + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?s4=1' + EXTRA, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction(() => typeof beginMatch === 'function' && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 180000 });
    await p.evaluate(n => { save.authSeen = true; save.lessonDone = true; save.name = n; const l = $('login'); if (l) l.hidden = true; newCareer(); { const c = career(); c.stage = 'season'; c.tier = 0; newSeason(c); }
      TC_API.grant('walk_power'); TC_API.equip('walk_power'); persist(); try { showHub('play'); } catch (e) {} }, who);
    await p.waitForTimeout(2000); await p.evaluate(() => { try { V.loadAnims(); } catch (e) {} });
    await p.waitForFunction(() => { try { const a = V._qa.animNames(); return a && a.length > 0; } catch (e) { return false; } }, null, { timeout: 90000 }).catch(() => {});
    const want = { Hayden: 'hayden', David: 'tdavid', Gene: 'tgene' }[who];
    if (want) await p.waitForFunction(w => { try { return V._qa.meFig().userData.ck === w; } catch (e) { return false; } }, want, { timeout: 90000 }).catch(() => {});   // a friend's own Tripo file lands after the page is up: the figure is rebuilt when it does
    await p.evaluate(KIT); return { ctx, p };
  };
  const start = (p, who, freeze) => p.evaluate(([n, fz]) => { sessionStorage.removeItem('tcWalkSeen'); if (fz) window.TC_WALK_FREEZE = .02; const o = nextOpponent(); beginMatch({ mode: 'career', tier: 0, p0: n, oppKey: o.oppKey, oppName: o.oppName, oppAvg: 50, legs: 3, start: 501 }); }, [who, freeze]);
  const run = async (who) => {
    // part 1: the real walk-on, un-frozen: every rendered frame is measured by a rAF sampler (no stills: they slow the page)
    let { ctx, p } = await boot(who);
    await p.evaluate(() => { window.__woS = []; const tick = () => { try { if (document.body.classList.contains('tc-walking') && V._qa.meFig().visible) window.__woS.push(window.__woMeasure()); } catch (e) { window.__woErr = String(e); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    await start(p, who, false);
    const walked = await p.waitForFunction(() => document.body.classList.contains('tc-walking'), null, { timeout: 60000 }).then(() => true, () => false);
    await p.waitForFunction(() => !document.body.classList.contains('tc-walking'), null, { timeout: 60000 }).catch(() => {});
    const live = await p.evaluate(() => ({ s: window.__woS, err: window.__woErr || null, model: (() => { try { return V._qa.meFig().userData.ck; } catch (e) { return null; } })(), wf: !!(window.TOPS_WALKFIX && TOPS_WALKFIX.on()) }));
    const dtAfter = await p.evaluate(() => { try { const u = V._qa.meFig().userData; return u._wfDt === undefined; } catch (e) { return null; } });
    const pe = p._pe.slice(); await ctx.close();
    // part 2: frozen at fixed points of the walk-on (a fresh page), stills and the same measures
    ({ ctx, p } = await boot(who)); await start(p, who, true);
    const walked2 = await p.waitForFunction(() => document.body.classList.contains('tc-walking'), null, { timeout: 60000 }).then(() => true, () => false);
    const fr = []; if (walked2) for (const k of KS) { await p.evaluate(k => { window.TC_WALK_FREEZE = k; }, k); await p.waitForTimeout(900); const m = await p.evaluate(() => window.__woMeasure()); fr.push([k, m]);
      await p.screenshot({ path: path.join(OUT, `${TAG}_${who.toLowerCase()}_${String(Math.round(k * 100)).padStart(2, '0')}.png`) }); }
    const rt = await p.evaluate(() => { const T = THREE, f = V._qa.meFig(); let r = null; try { const c = new T.AnimationClip('x', 1, [new T.QuaternionKeyframeTrack(f.userData.ck + '_Hips.quaternion', [0, 1], [0, 0, 0, 1, 0, 0, 0, 1])]); const o = TOPS_WALKFIX.retarget(T, f, c); r = o === null ? 'null' : o.tracks.length; } catch (e) { r = 'err ' + e.message; } return r; });
    pe.push(...p._pe); await ctx.close(); return { walked, walked2, live, fr, rt, pe, dtAfter };
  };
  for (const who of WHO) { let r; try { r = await run(who); } catch (e) { r = { err: String(e).slice(0, 300) }; } rep[who] = r; }
  for (const who of WHO) { const r = rep[who]; if (!r || r.err) { fail.push(who + ' did not run: ' + (r && r.err)); continue; }
    if (!r.walked || !r.walked2) { fail.push(who + ' no walk-on started'); continue; }
    const all = (r.live.s || []).map(m => ['live', m]).concat(r.fr.map(([k, m]) => ['k' + k, m]));
    const mx = f => all.reduce((a, [, m]) => Math.max(a, f(m)), 0), minClear = all.reduce((a, [, m]) => Math.min(a, m.clear), 9);
    const mt = mx(m => Math.abs(m.twist)), mf = mx(m => Math.abs(m.facing));
    lines.push(`${who} (${r.live.model}, walkfix ${r.live.wf ? 'on' : 'off'}): ${r.live.s.length} live frames + ${r.fr.length} stills; max twist ${mt.toFixed(0)}, max facing error ${mf.toFixed(0)}, min dart-to-head clearance ${minClear.toFixed(3)} m (head sphere r ${(r.fr[0] && r.fr[0][1].sphR) || '?'})`);
    if (r.live.s.length < 6) fail.push(who + ' only ' + r.live.s.length + ' live frames measured');
    if (mt > MAX_TWIST) fail.push(who + ' twist ' + mt.toFixed(0) + ' > ' + MAX_TWIST);
    if (mf > MAX_FACING) fail.push(who + ' pelvis facing ' + mf.toFixed(0) + ' off the figure > ' + MAX_FACING);
    if (minClear < 0) { const w = all.find(([, m]) => m.clear === minClear); fail.push(who + ' a ' + w[1].which + ' dart is inside the head sphere at ' + w[0] + ' (' + minClear.toFixed(3) + ' m)'); }
    if (r.pe.length) fail.push(who + ' page errors ' + r.pe.slice(0, 2).join('; ').slice(0, 200));
    if (r.live.wf && all.some(([, m]) => m.dtVis)) fail.push(who + ' the throwing dart showed during the walk-on');
    if (r.live.wf && r.dtAfter !== true) fail.push(who + ' the throwing dart was not given back after the walk-on');
    if (r.live.wf && r.rt !== 1) fail.push(who + ' retarget of a hips-only clip returned ' + r.rt + ' (expected a clip with 1 track)');
    if (!r.live.wf && r.rt !== 'null') fail.push(who + ' ?walkfix=0 still retargeted (' + r.rt + ')'); }

  // part 3: every Tripo model (the 15 in TRK), each clip the walk-on plays, at three points: the twist/facing bounds hold and nothing throws. One page, no match:
  // the player model is switched with the debug hooks. Then the Mixamo cast (?tripo=0): retarget() must give null (those figures are untouched).
  const sweepPage = async (q) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p._pe = []; p._wn = []; p.on('pageerror', e => p._pe.push(e.message)); p.on('console', m => { if (/walkfix/.test(m.text())) p._wn.push(m.text()); });
    await p.addInitScript(() => { window.TOPS_DEBUGHOOKS = true; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (x) {} });
    await p.route(/supabase\.co|fonts\.(googleapis|gstatic)\.com|jsdelivr|youtube/, r => r.abort());
    await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, r => r.fulfill({ path: dir + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?s4=1' + q, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction(() => typeof beginMatch === 'function' && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady() && window.TC_API, null, { timeout: 180000 });
    await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; const l = $('login'); if (l) l.hidden = true; newCareer(); persist(); try { showHub('play'); } catch (e) {} try { V.loadAnims(); } catch (e) {} });
    await p.waitForFunction(() => { try { const a = V._qa.animNames(); return a && a.length > 0; } catch (e) { return false; } }, null, { timeout: 90000 }).catch(() => {});
    await p.evaluate(KIT); return { ctx, p }; };
  const KEYS = (process.env.WO_KEYS || 'hayden,tdavid,tlee,tgene,tmatt,taroha,tgraham,ttane,tpriya,tshazza,tdave,tgaz,ttama,tbigmal,tpete').split(',');
  const sweepRun = async (p, key) => { await p.evaluate(k => { window.TOPS_TRMEKEY = k; TOPS_DBG.load(k); setTimeout(() => { try { if (V._qa.meFig().userData.ck !== k && TOPS_DBG.rigs().split('|')[0].split(',').includes(k)) V.setPlayerLook(save.look, save.flight, save.name, 0); } catch (e) {} }, 1500); }, key);
    const ok = await p.waitForFunction(k => { try { return V._qa.meFig().userData.ck === k; } catch (e) { return false; } }, key, { timeout: 90000 }).then(() => true, () => false); if (!ok) return { err: 'model ' + key + ' did not load' };
    return p.evaluate(() => { const T = THREE, f = V._qa.meFig(), out = []; f.rotation.y = 0; let rtNull = 0; TOPS_WALKFIX.hideDart(f);
      for (const name of ['walk', 'cheer', 'pump', 'idle']) { try { const r = V._qa.playClip(f, name, {}); if (!r) { out.push({ name, err: 'no clip' }); continue; } const c0 = r._clip; r.stop(); const rt = TOPS_WALKFIX.retarget(T, f, c0); if (!rt) rtNull++; const c = rt || c0;
          const mx = f.userData.mixer; mx.stopAllAction(); const a = mx.clipAction(c); a.reset().play(); for (const q of [.15, .5, .85]) { a.time = c.duration * q; mx.update(0); f.updateMatrixWorld(true); const m = window.__woMeasure(); out.push({ name, q, twist: m.twist, facing: m.facing, clear: m.clear, dbg: [m.hc, m.lh, m.rh, m.sp[0]] }); } mx.stopAllAction(); } catch (e) { out.push({ name, err: String(e).slice(0, 120) }); } }
      TOPS_WALKFIX.showDart(f); return { out, rtNull, ck: f.userData.ck }; }); };
  { const { ctx, p } = await sweepPage(EXTRA); const sw = {};
    for (const k of KEYS) { try { sw[k] = await sweepRun(p, k); } catch (e) { sw[k] = { err: String(e).slice(0, 200) }; } }
    for (const k of KEYS) { const s = sw[k]; if (!s || s.err) { fail.push(k + ' sweep: ' + (s && s.err)); continue; } const bad = s.out.filter(o => o.err); if (bad.length) fail.push(k + ' sweep clip error ' + JSON.stringify(bad[0]));
      const g = s.out.filter(o => !o.err), mt = g.reduce((a, o) => Math.max(a, Math.abs(o.twist)), 0), mf = g.reduce((a, o) => Math.max(a, Math.abs(o.facing)), 0), mc = g.reduce((a, o) => Math.min(a, o.clear), 9);
      const wc = g.reduce((a, o) => o.clear < a.clear ? o : a, g[0]); lines.push(`sweep ${k} (worst ${wc.name} @${wc.q} ${process.env.WO_DBG ? JSON.stringify(wc.dbg) : ''}): max twist ${mt.toFixed(0)}, facing ${mf.toFixed(0)}, dart clearance ${mc.toFixed(3)}, retarget null for ${s.rtNull} of 4 clips`);
      { if (mt > MAX_TWIST) fail.push(k + ' sweep twist ' + mt.toFixed(0)); if (mf > MAX_FACING) fail.push(k + ' sweep facing ' + mf.toFixed(0)); if (mc < 0) fail.push(k + ' sweep dart inside the head sphere (' + mc.toFixed(3) + ')'); } }
    if (p._pe.length || p._wn.length) fail.push('sweep page errors/warnings ' + p._pe.concat(p._wn).slice(0, 2).join('; ').slice(0, 200)); await ctx.close(); }
  { const { ctx, p } = await sweepPage('&tripo=0'); const r = await p.evaluate(() => { const T = THREE, f = V._qa.meFig(); const c = V._qa.playClip(f, 'cheer', {}); return { ck: f.userData.ck, rt: c ? TOPS_WALKFIX.retarget(T, f, c._clip) : 'noclip' }; });
    lines.push('mixamo cast (' + r.ck + '): retarget ' + (r.rt === null ? 'null' : 'a clip')); if (r.rt !== null) fail.push('a Mixamo-cast figure (' + r.ck + ') was retargeted'); await ctx.close(); }
  fs.writeFileSync(path.join(OUT, TAG + '_metrics.json'), JSON.stringify(rep));
  console.log(lines.join('\n')); console.log(fail.length ? (NOASSERT ? 's4-walkfix (no assert) would FAIL: ' : 's4-walkfix FAIL: ') + fail.join('; ') : 's4-walkfix PASS');
  await b.close(); srv.close(); process.exit(fail.length && !NOASSERT ? 1 : 0); })();
