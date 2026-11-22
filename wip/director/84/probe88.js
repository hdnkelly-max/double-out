// doc 77 probe: the player's dart hand vs the opponent's in a real match (live build). Screens + finger-bone curls.
const DIRX = require('path').resolve(process.argv[2]); const out = require('path').resolve(process.argv[3]); const fs = require('fs'); fs.mkdirSync(out, { recursive: true });
const { chromium } = require('playwright'); const http = require('http'); const path = require('path');
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(DIRX, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': /\.html$/.test(u) ? 'text/html' : /\.js$/.test(u) ? 'text/javascript' : /\.css$/.test(u) ? 'text/css' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
const Q = process.env.Q || '?s3=1'; const TAG = process.env.TAG || 'live'; const BASE = process.env.BASE || '';
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); sessionStorage.setItem('tcWalkSeen', '1'); } catch (x) {} });
  await p.route(/supabase\.co|fonts\.(googleapis|gstatic)\.com|jsdelivr/, r => r.abort());
  await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, r => r.fulfill({ path: DIRX + '/node_modules/three/build/three.min.js', contentType: 'application/javascript' }));
  if (process.env.CAPP) await p.addInitScript(c => { window.TOPS_CAP77P = JSON.parse(c); }, process.env.CAPP);
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html' + Q, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await p.waitForFunction(() => typeof beginMatch === 'function' && typeof V !== 'undefined' && V._qa && V._qa.rigReady && V._qa.rigReady(), null, { timeout: 180000 });
  await p.evaluate(base => { save.authSeen = true; save.lessonDone = true; save.name = 'Hayden'; const l = $('login'); if (l) l.hidden = true; newCareer(); if (base) { const L = base[0] === '{' ? JSON.parse(base) : { base }; save.vlook = Object.assign({}, L); save.look = Object.assign({}, save.look || {}, L, { s3: Object.assign({}, L) }); } persist(); try { V.loadAnims(); } catch (e) {} }, BASE);
  await p.waitForTimeout(4000);
  await p.evaluate(() => { beginMatch({ mode: 'career', tier: 0, p0: 'Hayden', oppName: 'Big Mal', oppKey: 'Big Mal', oppAvg: 42, legs: 3, start: 501 }); });
  const st = () => p.evaluate(() => typeof S !== 'undefined' && S ? { cur: S.cur, bull: !!S.bull, done: S.done, d0: S.p[0].darts || 0, d1: S.p[1].darts || 0 } : null).catch(() => null);
  const dump = () => p.evaluate(() => { const ang = (b, R) => { const r = R[b.name]; if (!r) return null; const q = b.quaternion.clone().multiply(r.lq.clone().invert()); return +(2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180 / Math.PI).toFixed(0); };
    const one = f => { if (!f) return null; const u = f.userData, B = u.B, R = (window.__RIGREST || null); const o = { vis: f.visible, fpvNow: u.fpvNow, s3v2: !!u.s3v2, ck: u.ck, base: u.persBase || (u.s3look && u.s3look.base), act: u.act && u.act.isScheduled && u.act.isScheduled() ? u.act.getClip().name : null, dtFist: u._dtFist };
      const fing = {}; ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].forEach(k => { fing[k] = [1, 2, 3].map(j => { const bn = B['RightHand' + k + j]; if (!bn) return null; const e = new THREE.Euler().setFromQuaternion(bn.quaternion); return [e.x, e.y, e.z].map(v => +(v * 180 / Math.PI).toFixed(0)); }); }); o.fing = fing; return o; };
    return { me: one(V._qa.fpFig()), opp: one(V._qa.opp()), meFig: one(V._qa.meFig()) }; });
  // the bull-up, then your first visit: screenshot your aim before touching, then while pulling
  let shots = 0, info = {};
  for (let k = 0; k < 80; k++) { const s = await st(); if (s && !s.bull && s.cur === 0 && !s.done) break; if (s && s.bull) { await p.mouse.click(195, 140); await p.mouse.move(195, 600); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.move(195, 560, { steps: 4 }); await p.mouse.up(); } await p.waitForTimeout(700); }
  await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, TAG + '-me-aim.png') }); info.meAim = await dump();
  await p.mouse.click(195, 140); await p.mouse.move(195, 600); await p.mouse.down(); await p.waitForTimeout(900); await p.screenshot({ path: path.join(out, TAG + '-me-pull.png') }); info.mePull = await dump();
  await p.mouse.move(195, 560, { steps: 4 }); await p.mouse.up(); for (const [i, w] of [[0, 0], [1, 120], [2, 250]]) { if (w) await p.waitForTimeout(w); await p.screenshot({ path: path.join(out, TAG + '-me-rel' + i + '.png') }); }
  for (let k = 0; k < 120; k++) { const s = await st(); if (s && s.cur === 0 && s.d0 % 3 === 0 && s.d0 > 0) break; if (s && s.cur === 0) { await p.waitForTimeout(900); await p.mouse.click(195, 140); await p.mouse.move(195, 600); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.move(195, 560, { steps: 4 }); await p.mouse.up(); } await p.waitForTimeout(400); if (s && s.cur === 1) break; }
  for (let k = 0; k < 60; k++) { const s = await st(); if (s && s.cur === 1) break; await p.waitForTimeout(250); }
  for (let t = 0; t < 6; t++) { await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, TAG + '-opp-' + t + '.png') }); if (t === 1) info.oppAim = await dump(); }
  fs.writeFileSync(path.join(out, TAG + '-info.json'), JSON.stringify(info, null, 1)); console.log(JSON.stringify({ pe: pe.slice(0, 3) })); await b.close(); srv.close(); })();
