// doc 77 lab: build a figure with the game's own builder, pose it with the game's aim pose (poseFigure -> poseDarts), then optionally apply
// a grip (finger curls per joint + thumb), re-seat the dart between the thumb pad and the index, and render the right hand from set cameras.
const DIRX = require('path').resolve(process.argv[2]); const out = require('path').resolve(process.argv[3]); const fs = require('fs'); fs.mkdirSync(out, { recursive: true });
const { chromium } = require('playwright'); const http = require('http'); const path = require('path');
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(DIRX, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
const Q = process.env.Q || '?s3=1'; const JOBS = JSON.parse(fs.readFileSync(process.env.JOBS, 'utf8'));
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { window.__QA_PRESERVE = true; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (x) {} });
  await p.route(/supabase\.co|fonts\.(googleapis|gstatic)\.com|jsdelivr/, r => r.abort());
  await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, r => r.fulfill({ path: DIRX + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html' + Q, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await p.waitForFunction(() => typeof beginMatch === 'function' && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 180000 });
  await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; const l = $('login'); if (l) l.hidden = true; newCareer(); persist(); });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { beginMatch({ mode: 'career', tier: 0, p0: 'Hayden', oppName: 'Big Mal', oppKey: 'Big Mal', oppAvg: 42, legs: 3, start: 501 }); });
  await p.waitForTimeout(9000);
  await p.evaluate(() => { const R = TOPS_R; window._orig = R.render.bind(R); R.render = () => {}; const Q = V._qa; [Q.fpFig(), Q.opp(), Q.meFig()].forEach(f => { if (f) f.visible = false; }); });
  const res = [];
  for (const J of JOBS) {
    if (J.hero) { const u = await p.evaluate(async J => { Object.assign(window, J.flags || {}); if (J.vlook) save.vlook = J.vlook; const R_ = TOPS_R, nop = R_.render; R_.render = window._orig; let url = ''; for (let i = 0; i < 40 && !url; i++) { try { url = V.heroShot(save.look, J.hname || save.name, J.tier || 0, save.flight) || ''; } catch (e) { url = 'ERR ' + e.message; } if (!url) await new Promise(r => setTimeout(r, 500)); } R_.render = nop; return url; }, J);
      if (u && u.startsWith('data:')) fs.writeFileSync(path.join(out, `${J.id}-hero.png`), Buffer.from(u.split(',')[1], 'base64')); res.push({ id: J.id, hero: (u || '').slice(0, 30) }); continue; }
    const r = await p.evaluate(J => { const T = THREE, Q = V._qa, scene = typeof Q.scene === 'function' ? Q.scene() : Q.scene; const OZ = 2.37;
      Object.assign(window, J.flags || {}); if (J.vlook) save.vlook = J.vlook; else delete save.vlook;
      const nm = J.name || save.name; const fig = Q.makeFigure(J.look || save.look || {}, nm, 0); scene.add(fig); fig.position.set(0, 0, OZ + .08); fig.rotation.y = Math.PI * 0; fig.updateMatrixWorld(true);
      const tgt = new T.Vector3(0, 1.73, 0); Q.poseFigure(fig, J.oa || { phase: 'aim' }, tgt); fig.updateMatrixWorld(true);
      const B = fig.userData.B, dt = fig.userData.dt; const W = o => o.getWorldPosition(new T.Vector3());
      const mid0 = W(B.RightHandIndex2).lerp(W(B.RightHandThumb3), .5);
      const info = {};
      if (J.grip) { const G = J.grip; const C0 = [.35, .45, .9, 1], F = ['Index', 'Middle', 'Ring', 'Pinky'];
        F.forEach((f, i) => { for (let j = 0; j < 3; j++) { const bn = B['RightHand' + f + (j + 1)]; if (!bn) continue; const c0 = C0[i] * (j === 0 ? 1 : .8); const rest = bn.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -c0));
          const g = G[f][j]; bn.quaternion.copy(rest).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), g)); if (G.spread && j === 0) bn.rotateZ(G.spread[i]); } });
        const TH = [[-.3, 0, -.5], [.3, 0, 0], [.2, 0, 0]]; for (let t = 0; t < 3; t++) { const bn = B['RightHandThumb' + (t + 1)]; if (!bn) continue; const e0 = TH[t]; const E0 = new T.Quaternion().setFromEuler(new T.Euler(e0[0], e0[1], e0[2], 'ZYX'));
          const rest = bn.quaternion.clone().multiply(E0.invert()); const e = G.Thumb[t]; bn.quaternion.copy(rest).multiply(new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], 'ZYX'))); }
        fig.updateMatrixWorld(true);
        if (dt) { const mid1 = J.seat === 'idx' ? W(B.RightHandIndex2).lerp(W(B.RightHandIndex3), .5).lerp(W(B.RightHandThumb3), .5) : W(B.RightHandIndex2).lerp(W(B.RightHandThumb3), .5); const d = mid1.clone().sub(mid0);
          const wp = dt.getWorldPosition(new T.Vector3()).add(d); dt.position.copy(fig.worldToLocal(wp)); if (J.droll) dt.rotateZ(J.droll); fig.updateMatrixWorld(true); } }
      if (J.capProbe) { const hp = W(B.Head); const eyes = (B.LeftEye && B.RightEye) ? W(B.LeftEye).add(W(B.RightEye)).multiplyScalar(.5) : null; let pk = null; fig.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.thetaLength === Math.PI && o.geometry.parameters.radiusTop === 1) pk = W(o); });
        info.cap = { head: hp.toArray().map(v => +v.toFixed(3)), eyes: eyes && eyes.toArray().map(v => +v.toFixed(3)), peak: pk && pk.toArray().map(v => +v.toFixed(3)) }; }
      // cameras round the right hand
      const H = W(B.RightHand), I2 = W(B.RightHandIndex2); const c = J.headCam ? W(B.Head).add(new T.Vector3(0, .12, 0)) : H.clone().lerp(I2, .5); const shots = {};
      for (const [k, az, el, d] of J.cams || [['a180', 180, 5, .8], ['a140', 140, 8, .8], ['a220', 220, 8, .8], ['a90', 90, 5, .8]]) {
        const a = az * Math.PI / 180, e = el * Math.PI / 180; const cam = new T.PerspectiveCamera(30, 1, .01, 20); cam.position.set(c.x + d * Math.sin(a) * Math.cos(e), c.y + d * Math.sin(e), c.z + d * Math.cos(a) * Math.cos(e)); cam.lookAt(c);
        const R = TOPS_R; const sz = new T.Vector2(); R.getSize(sz); const pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(400, 400, false); window._orig(scene, cam); shots[k] = R.domElement.toDataURL('image/png'); R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); }
      // a wider view: head and hand (the face-cam framing)
      { const hd = W(B.Head); const cc = hd.clone().lerp(H, .4); const a = (J.waz || 200) * Math.PI / 180; const cam = new T.PerspectiveCamera(32, 1, .01, 20); cam.position.set(cc.x + 2.0 * Math.sin(a), cc.y + .1, cc.z + 2.0 * Math.cos(a)); cam.lookAt(cc);
        const R = TOPS_R; const sz = new T.Vector2(); R.getSize(sz); const pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(400, 400, false); window._orig(scene, cam); shots.wide = R.domElement.toDataURL('image/png'); R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); }
      scene.remove(fig); return { shots, info, s3v2: !!fig.userData.s3v2, v3: !!(fig.userData.s3rig && fig.userData.s3rig.v3), base: fig.userData.persBase || (fig.userData.s3look && fig.userData.s3look.base) }; }, J);
    for (const k in r.shots) fs.writeFileSync(path.join(out, `${J.id}-${k}.png`), Buffer.from(r.shots[k].split(',')[1], 'base64'));
    res.push({ id: J.id, s3v2: r.s3v2, v3: r.v3, base: r.base, info: r.info }); }
  console.log(JSON.stringify({ res, pe: pe.slice(0, 3) })); await b.close(); srv.close(); })();
