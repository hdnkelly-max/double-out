// Renders the home stills of the Tripo player (transparent webp + png) with three.js in Playwright (swiftshader, deviceScaleFactor 2 equivalent: the canvas is drawn at 2x).
// usage (repo root, after tests/setup.sh): HC_GLB_DIR=/path/with/hayden.glb node tools/town/home_char/render.js [rawDir=tools/town/home_char/out] [pose=throw|release|all]
// The Tripo glbs are not on main yet (assets/chars is gitignored), so HC_GLB_DIR points at the checkout that has them. The result is a static still: no glb at runtime.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../..'), glbDir = process.env.HC_GLB_DIR || path.join(root, 'assets/chars'), out = path.resolve(process.argv[2] || path.join(root, 'tools/town/home_char/out')), which = process.argv[3] || 'all';
// Throw poses are built joint by joint (render.html aim=Bone>Child:x,y,z points a segment in the figure's frame: he faces +z, his right is -x). The Mixamo clips tear this baked rig, so no clips.
// He stands side-on, turned away toward the board (yaw +.66 turn), front (right) foot forward, throwing arm bent with the dart at the cheek (throw) or extended (release), left arm hanging.
const LEGS = 'RightUpLeg>RightLeg:-0.04,-0.93,0.36;RightLeg>RightFoot:0,-0.99,-0.06;LeftUpLeg>LeftLeg:0.03,-0.97,-0.22;LeftLeg>LeftFoot:0,-0.99,0.0;LeftArm>LeftForeArm:0.15,-0.98,0.06;LeftForeArm>LeftHand:0.05,-0.97,0.2';
const qs0 = o => Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
const POSES = {
  throw: qs0({ pose: 'rest', yaw: 0.66, dart: '0,0.3,1', post: 'RightHand:-1.5,0,0;Neck:0,-0.4,0', aim: LEGS + ';RightArm>RightForeArm:-0.5,0.0,0.8;RightForeArm>RightHand:-0.35,0.85,-0.2;RightHand>RightHandMiddle1:-0.1,0.2,1' }),
  release: qs0({ pose: 'rest', yaw: 0.66, dart: '0,0.15,1', post: 'RightHand:-0.6,0,0;Neck:0,-0.4,0', aim: LEGS + ';RightArm>RightForeArm:-0.45,0.1,0.9;RightForeArm>RightHand:-0.2,0.3,0.95;RightHand>RightHandMiddle1:-0.05,0.0,1' }) };

// Title walk-on and Home relaxed (doc 16/17, 6 Dec): three-quarter front, dart low in the right hand, arms down. Frozen frames: the Mixamo clips tear this baked rig, so no walking clip.
const STAND = 'RightUpLeg>RightLeg:-0.05,-0.99,0.12;RightLeg>RightFoot:0,-0.99,0.02;LeftUpLeg>LeftLeg:0.05,-0.99,-0.06;LeftLeg>LeftFoot:0,-0.99,0.0';
const WALK = 'RightUpLeg>RightLeg:-0.04,-0.96,0.27;RightLeg>RightFoot:0,-0.99,-0.04;LeftUpLeg>LeftLeg:0.04,-0.98,-0.17;LeftLeg>LeftFoot:0,-0.99,0.02';
const ARMS = (rs, ls) => `RightArm>RightForeArm:${rs[0]};RightForeArm>RightHand:${rs[1]};LeftArm>LeftForeArm:${ls[0]};LeftForeArm>LeftHand:${ls[1]}`;
Object.assign(POSES, {
  relaxed: qs0({ pose: 'rest', yaw: +(process.env.HC_YAW || 0.2), dart: '0.1,-0.5,0.85', post: 'Neck:0,0.08,0', aim: STAND + ';' + ARMS(['-0.22,-0.96,0.1', '-0.1,-0.85,0.5'], ['0.2,-0.97,0.08', '0.12,-0.9,0.35]'.replace(']', '')]) }),
  walkon: qs0({ pose: 'rest', yaw: +(process.env.HC_YAW || 0.2), dart: '0.1,-0.5,0.85', post: 'Neck:0,0.05,0', aim: WALK + ';' + ARMS(['-0.2,-0.95,-0.2', '-0.1,-0.8,0.55'], ['0.2,-0.96,0.22', '0.12,-0.88,0.45']) }) });
(async () => {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(root, u); const m = u.match(/^\/assets\/chars\/([a-z]+\.glb)$/); if (m && fs.existsSync(path.join(glbDir, m[1]))) f = path.join(glbDir, m[1]);
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const base = `http://127.0.0.1:${srv.address().port}/tools/town/home_char/render.html`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); fs.mkdirSync(out, { recursive: true });
  for (const [k, qs] of Object.entries(POSES)) { if (which !== 'all' && which !== k) continue;
    const p = await b.newPage({ viewport: { width: 700, height: 1100 }, deviceScaleFactor: 2 }); const pe = []; p.on('pageerror', e => pe.push(e.message)); p.on('console', x => { if (x.type() === 'error') pe.push(x.text()); });
    await p.goto(base + '?' + qs + '&w=700&h=1100&' + (process.env.HC_QS || '') + (process.env.HC_WHO ? '&who=' + process.env.HC_WHO : ''));
    await p.waitForFunction(() => window.DONE, null, { timeout: 120000 }).catch(() => console.log('timeout', pe.slice(0, 3)));
    console.log(JSON.stringify(await p.evaluate(() => { const i = Object.assign({}, window.INFO); delete i.url; return i; }))); const url = await p.evaluate(() => window.INFO && window.INFO.url); if (!url) { console.log('no image', k, pe.slice(0, 3)); continue; }
    fs.writeFileSync(path.join(out, `home_char_${k}${process.env.HC_WHO ? '_' + process.env.HC_WHO : ''}_raw.png`), Buffer.from(url.split(',')[1], 'base64')); console.log('raw', k, pe.slice(0, 2)); await p.close(); }
  await b.close(); srv.close();
})();
