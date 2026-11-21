// doc 75 close-up harness: three of your darts in T20, the 180 close-up, end-on and 3/4, per edition, at 390 and 360 panes (2x)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const dir = path.resolve(process.argv[2]); const out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true });
const EDS = (process.env.EDS || 'default,pub,dpnz,tt,card,worlds').split(','); const WS = (process.env.WS || '390,360').split(',').map(Number);
const FLT = process.env.FLT || '0'; const Q = process.env.Q || '';
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const pe = []; p.on('pageerror', e => pe.push(e.message));
  await p.addInitScript(f => { window.__QA_PRESERVE = true; window.TOPS_FLT75 = f === '1'; try { localStorage.setItem('tops_s3_welcome', '1'); localStorage.setItem('tops_s3_firstnight', '1'); } catch (e) {} }, FLT);
  await p.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await p.goto('file://' + dir + '/index.html?s3=1' + Q);
  await p.waitForFunction(() => window.TOPS_S3 && window.C3 && window.TOPS_GEAR && window._G4D, null, { timeout: 180000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { save.authSeen = true; $('login').hidden = true; save.name = 'Hayden'; newCareer(); persist(); const e = TOPS_S3.view().calendar[0]; TOPS_S3.book(e.id); TOPS_S3._playNow(); });
  await p.waitForTimeout(9000);
  await p.evaluate(() => { window._disp = []; const od = THREE.Texture.prototype.dispose; THREE.Texture.prototype.dispose = function () { if (this.image && this.image.tagName === 'CANVAS' && (this.image._tex === this || this.image._texB === this)) window._disp.push(1); return od.call(this); }; });
  await p.evaluate(D => { window._D = D; const R = TOPS_R; window._orig = R.render.bind(R); R.render = () => {}; }, process.env.D || '.12');
  const log = [];
  for (const ed of EDS) {
    await p.evaluate(ed => { window.TOPS_GEAR_PREVIEW = ed === 'default' ? null : ed; if (ed === 'uv') { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = `hsl(${i * 45},80%,${j % 2 ? 35 : 65}%)`; x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = '#000'; x.font = 'bold 14px Arial'; x.fillText(i + '' + j, i * 32 + 6, j * 32 + 20); } window.TOPS_GEAR = () => ({ id: 'uv', flight: c }); } let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; _G4D.clear(); _G4D.dartsG.children.slice().forEach(c => _G4D.dartsG.remove(c));
      _G4D.stick(-14, -100); _G4D.stick(1, -105); _G4D.stick(13, -99); }, ed);
    await p.waitForTimeout(900);
    if (process.env.PROBE) console.log(JSON.stringify(await p.evaluate(() => { const T=THREE,G=_G4D; const d=G.dartsG.children.filter(c=>c.isGroup)[0]; d.updateMatrixWorld(true); const a=new T.Vector3(0,0,0).applyMatrix4(d.matrixWorld); const box=new T.Box3().setFromObject(d); return {a, box, m0:G.mm(0,0,G.BZ), mp:G.mm(0,100,G.BZ), mn:G.mm(0,-100,G.BZ)}; })));
    for (const w of WS) for (const [view, yaw, pitch] of [['end', 10, 8], ['q34', 42, 12]]) {
      const h = Math.round(w * .93);
      const url = await p.evaluate(([w, h, yaw, pitch]) => { const R = TOPS_R, T = THREE, G = _G4D; const bx = new T.Box3(); G.dartsG.children.filter(o => o.isGroup).forEach(o => bx.expandByObject(o)); const c = bx.getCenter(new T.Vector3()); c.z = bx.max.z - .018;
        const cam = new T.PerspectiveCamera(30, w / h, .01, 5); const d = +(window._D || .3), ya = yaw * Math.PI / 180, pa = pitch * Math.PI / 180;
        cam.position.set(c.x + d * Math.sin(ya) * Math.cos(pa), c.y + d * Math.sin(pa), c.z + d * Math.cos(ya) * Math.cos(pa)); cam.lookAt(c.x, c.y, c.z);
        const sz = new T.Vector2(); R.getSize(sz); const pr = R.getPixelRatio(); R.setPixelRatio(2); R.setSize(w, h, false); window._orig(G.scene(), cam);
        const u = R.domElement.toDataURL('image/png'); R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); return u; }, [w, h, yaw, pitch]);
      const f = path.join(out, `${ed}-${w}-${view}.png`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); }
    log.push({ ed, gear: await p.evaluate(() => TOPS_GEAR() && TOPS_GEAR().id) }); }
  const keepFreed = await p.evaluate(() => { for (let k = 0; k < 4; k++) { _G4D.clear(); _G4D.stick(0, -100); _G4D.stick(5, -103); } _G4D.clear(); return window._disp.length; }); console.log(JSON.stringify({ log, pe: pe.slice(0, 3), keepFreed })); await b.close(); })();
