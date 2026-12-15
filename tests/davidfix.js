// DAVIDFIX (tc/s4davidfix.js), default on, kill switch ?davidfix=0.  node tests/davidfix.js     Pure node: no browser, no network, nothing leaves for supabase.co.
// Reads assets/chars/{hayden,tdavid,tlee}.glb (CI copies assets from main in tests/setup.sh; DAVIDFIX_ASSETS=<dir> points elsewhere), builds the rigs the way rigFrom() does (scale to 1.78 m, the
// model turned to face -z, the bones named <key>_<Bone>), runs the module's own head() and rest(), then repeats the part of poseDarts that sets the torso and head (reset to rest, the 5 deg spine lean about
// the figure's right axis, aimBone() on the Head toward up + .12 x the look direction) at the pane yaw .8 and compares the mesh's world orientation with Hayden's.
const fs = require('fs'), path = require('path'), THREE = require('three');
const root = path.resolve(__dirname, '..'), T = THREE;
const fail = []; const ck = (c, m) => { if (!c) { fail.push(m); console.log('FAIL ' + m); } };
const adir = process.env.DAVIDFIX_ASSETS || path.join(root, 'assets', 'chars');
const glbOf = k => path.join(adir, k + '.glb');
for (const k of ['hayden', 'tdavid', 'tlee']) if (!fs.existsSync(glbOf(k))) { console.log('FAIL ' + glbOf(k) + ' is missing (assets come from main: bash tests/setup.sh, or DAVIDFIX_ASSETS=<dir>)'); process.exit(1); }

// ---- a minimal GLB reader: node tree (TRS), joints, vertex positions (stride aware) ----
function loadGLB(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString()), bin = b.slice(20 + jl + 8), dv = new DataView(bin.buffer, bin.byteOffset, bin.length);
  const joints = new Set(); (j.skins || []).forEach(s => s.joints.forEach(x => joints.add(x)));
  const nodes = j.nodes.map((n, i) => { const o = joints.has(i) ? new T.Bone() : new T.Object3D(); o.name = n.name || ''; o.isBone = joints.has(i);
    if (n.matrix) new T.Matrix4().fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale); if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
  j.nodes.forEach((n, i) => (n.children || []).forEach(c => nodes[i].add(nodes[c])));
  const scene = new T.Group(); j.scenes[j.scene || 0].nodes.forEach(i => scene.add(nodes[i]));
  const verts = []; for (const m of j.meshes) for (const pr of m.primitives) { const a = j.accessors[pr.attributes.POSITION], v = j.bufferViews[a.bufferView], off = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || 12;
    for (let i = 0; i < a.count; i++) verts.push([dv.getFloat32(off + i * st, true), dv.getFloat32(off + i * st + 4, true), dv.getFloat32(off + i * st + 8, true)]); }
  return { scene, nodes, verts };
}
// rigFrom(): bones renamed key_Bone, scaled to 1.78 m by the mesh height, the model turned about y by PI under a root, rest captured
function rig(key, mod) {
  const g = loadGLB(glbOf(key)), sc = g.scene; g.nodes.forEach(o => { if (o.isBone) o.name = key + '_' + o.name.replace(/^mixamorig\d*:?/, ''); }); sc.updateMatrixWorld(true);
  let ymin = 1e9, ymax = -1e9; g.verts.forEach(p => { ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); }); const k = 1.78 / (ymax - ymin); sc.scale.setScalar(k); sc.position.y = -ymin * k;
  if (mod) mod.head(sc, key);
  const rt = new T.Group(); sc.rotation.y = Math.PI; rt.add(sc); rt.updateMatrixWorld(true);
  const R = {}, B = {}; rt.traverse(o => { if (o.isBone) { o.updateWorldMatrix(true, false); R[o.name] = { q: o.getWorldQuaternion(new T.Quaternion()), p: o.getWorldPosition(new T.Vector3()), lq: o.quaternion.clone() }; B[o.name.slice(key.length + 1)] = o; } });
  if (mod) mod.rest(R, key);
  return { key, root: rt, sc, B, R, verts: g.verts, k };
}
// the module under a fake window (location.search / sessionStorage as given)
function load(search, store) {
  const win = { location: { search: search || '' }, sessionStorage: { getItem: k => (store && k in store ? store[k] : null), setItem: (k, v) => { if (store) store[k] = v; } } };
  const src = fs.readFileSync(path.join(root, 'tc', 's4davidfix.js'), 'utf8'); new Function('window', 'globalThis', src.replace(/\}\)\(typeof window !== 'undefined' \? window : globalThis\);\s*$/, '})(window);'))(win, win); return win.TOPS_DF;
}
// poseDarts, torso and head only (game4.js: stanceRigged is the legs, sp.rotateOnWorldAxis the lean, then aimBone on the Head)
const fwdDeg = v => [Math.atan2(v.x, -v.z) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, v.y))) * 180 / Math.PI];
function pose(r, yaw) {
  const { B, R } = r, fig = new T.Group(); fig.add(r.root); fig.rotation.y = yaw == null ? 0.8 : yaw; fig.updateMatrixWorld(true);
  for (const n in B) B[n].quaternion.copy(R[B[n].name].lq); fig.updateMatrixWorld(true);
  const rt0 = new T.Vector3(1, 0, 0).applyQuaternion(fig.getWorldQuaternion(new T.Quaternion())), sp = B.Spine1, pq = sp.parent.getWorldQuaternion(new T.Quaternion());
  sp.quaternion.premultiply(pq.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(rt0, -5 * Math.PI / 180)).multiply(pq)); fig.updateMatrixWorld(true);
  const board = new T.Vector3(0, 1.7, -2.37), HD = B.Head.getWorldPosition(new T.Vector3()), look = board.sub(HD).normalize(), dir = new T.Vector3(0, 1, 0).addScaledVector(look, 0.12).normalize();
  const rh = R[B.Head.name], rc = R[B.HeadTop_End.name], restDir = rc.p.clone().sub(rh.p).normalize();
  const want = new T.Quaternion().setFromUnitVectors(restDir, dir).multiply(rh.q);   // aimBone
  B.Head.parent.updateWorldMatrix(true, false); B.Head.quaternion.copy(B.Head.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(want)); fig.updateMatrixWorld(true);
  const mesh = n => B[n].getWorldQuaternion(new T.Quaternion()).multiply(R[B[n].name].q.clone().invert());   // rest-world frame -> posed world: the mesh's own orientation
  const f = n => new T.Vector3(0, 0, -1).applyQuaternion(mesh(n));
  const out = { head: mesh('Head'), spine2: mesh('Spine2'), hips: mesh('Hips'), headFwd: fwdDeg(f('Head')), torsoFwd: fwdDeg(f('Spine2')) }; fig.remove(r.root); return out;
}
const deg = (a, b) => a.angleTo(b) * 180 / Math.PI;

const DF = load('', {}), OFF = load('?davidfix=0', {});
ck(DF.on === true && OFF.on === false, 'default on, ?davidfix=0 off');
ck(load('?davidfix=1', {}).on === true, '?davidfix=1 on');
{ const st = {}; load('?davidfix=0', st); ck(st.tops_davidfix === '0', '?davidfix=0 is remembered for the tab through sessionStorage'); ck(load('', st).on === false, 'sessionStorage 0 keeps the tab off'); ck(load('', {}).on === true, 'a fresh tab is on'); ck(load('?davidfix=1', st).on === true, '?davidfix=1 turns it back on'); }
ck(!/localStorage/.test(fs.readFileSync(path.join(root, 'tc', 's4davidfix.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//, '')), 'the module never touches localStorage');
ck(DF.scale('hayden') === 1 && DF.scale('tlee') === 1 && DF.scale('tdavid') < 1 && DF.scale('tdavid') > 0.85 && OFF.scale('tdavid') === 1, 'table: only tdavid has a head scale, off is 1');

// ---- Hayden: byte-for-byte unchanged ----
const plain = {}, withDF = {}, noMod = { head() {}, rest() {} };
for (const k of ['hayden', 'tdavid', 'tlee']) { plain[k] = rig(k, noMod); withDF[k] = rig(k, DF); }
{ const a = plain.hayden, b = withDF.hayden; let same = true; for (const n in a.R) { const x = a.R[n], y = b.R[n]; if (!x.p.equals(y.p) || !x.q.equals(y.q) || !x.lq.equals(y.lq)) same = false; }
  for (const n in a.B) if (!a.B[n].scale.equals(b.B[n].scale)) same = false; ck(same, 'hayden: every rest position, rotation and bone scale is identical with the fix loaded');
  const pa = pose(a), pb = pose(b); ck(pa.head.equals(pb.head) && pa.spine2.equals(pb.spine2) && pa.hips.equals(pb.hips), 'hayden: the aim pose is identical with the fix loaded');
  ck(DF.head(b.sc, 'hayden') === false && DF.rest(b.R, 'hayden') === false, 'hayden: head() and rest() decline'); }
{ const a = plain.tlee, b = withDF.tlee; let same = true; for (const n in a.R) if (!a.R[n].p.equals(b.R[n].p)) same = false; for (const n in a.B) if (!a.B[n].scale.equals(b.B[n].scale)) same = false; ck(same, 'tlee: untouched'); }

// ---- tdavid: head scale applied once, idempotent, restored by the kill switch ----
{ const d = withDF.tdavid, hb = d.B.Head, f = DF.scale('tdavid'); const s0 = () => hb.scale.toArray().map(v => +v.toFixed(6)).join(',');
  const rest0 = plain.tdavid.B.Head.scale.toArray(); ck(Math.abs(hb.scale.x - rest0[0] * f) < 1e-6 && Math.abs(hb.scale.y - rest0[1] * f) < 1e-6 && Math.abs(hb.scale.z - rest0[2] * f) < 1e-6, 'tdavid: the Head bone is at the rest scale x ' + f);
  const a = s0(); DF.head(d.sc, 'tdavid'); const b = s0(); DF.head(d.sc, 'tdavid'); const c = s0(); const cl = d.sc.clone(true); DF.head(cl, 'tdavid'); const e = cl.getObjectByName('tdavid_Head').scale.toArray().map(v => +v.toFixed(6)).join(',');
  ck(a === b && b === c && c === e, 'tdavid: head scale is idempotent (twice, and on a clone): ' + [a, b, c, e].join(' | '));
  ck(OFF.head(d.sc, 'tdavid') === true && Math.abs(hb.scale.x - rest0[0]) < 1e-9 && Math.abs(hb.scale.y - rest0[1]) < 1e-9 && Math.abs(hb.scale.z - rest0[2]) < 1e-9, 'tdavid: the kill switch restores the rest scale'); DF.head(d.sc, 'tdavid');
  ck(Math.abs(hb.scale.x - rest0[0] * f) < 1e-9, 'tdavid: and the fix puts the scale back');
  // the kill switch leaves the rest data exactly as the game built it without the fix
  const off = rig('tdavid', OFF), p0 = plain.tdavid; let same = true; for (const n in p0.R) if (!p0.R[n].p.equals(off.R[n].p)) same = false; for (const n in p0.B) if (!p0.B[n].scale.equals(off.B[n].scale)) same = false; ck(same, 'tdavid: ?davidfix=0 builds exactly the old rig');
  const rr = withDF.tdavid.R, t = rr.tdavid_HeadTop_End; const o = t.p.clone(); DF.rest(rr, 'tdavid'); DF.rest(rr, 'tdavid'); ck(t.p.equals(o), 'tdavid: rest() is idempotent'); OFF.rest(rr, 'tdavid'); ck(t.p.distanceTo(t.dfP0) < 1e-5, 'tdavid: the kill switch puts the rest axis back (' + t.p.distanceTo(t.dfP0).toExponential(1) + ' m)'); DF.rest(rr, 'tdavid'); }

// ---- the head's rest lean now equals Hayden's ----
const lean = r => { const v = r.R[r.key + '_HeadTop_End'].p.clone().sub(r.R[r.key + '_Head'].p); return Math.atan2(-v.z, v.y) * 180 / Math.PI; };
console.log('head axis lean (deg): hayden', lean(plain.hayden).toFixed(2), '| tdavid', lean(plain.tdavid).toFixed(2), '->', lean(withDF.tdavid).toFixed(2), '| tlee', lean(plain.tlee).toFixed(2));
ck(Math.abs(lean(plain.hayden) - DF.refLean * 180 / Math.PI) < 0.05, 'the table\'s reference lean is the measured hayden.glb lean (' + lean(plain.hayden).toFixed(3) + ')');
ck(Math.abs(lean(withDF.tdavid) - lean(plain.hayden)) < 0.05, 'tdavid: head axis lean equals Hayden\'s');

// ---- the aim pose: torso and head world orientation against Hayden's, at the pane yaw and others ----
for (const yaw of [0.8, 0, -0.8]) {
  const H = pose(plain.hayden, yaw), D0 = pose(plain.tdavid, yaw), D1 = pose(withDF.tdavid, yaw), L0 = pose(plain.tlee, yaw);
  const row = (n, P) => n + ' head ' + deg(H.head, P.head).toFixed(2) + ' torso ' + deg(H.spine2, P.spine2).toFixed(2) + ' hips ' + deg(H.hips, P.hips).toFixed(2);
  console.log('yaw ' + yaw + ' (deg off Hayden) | tdavid before: ' + row('', D0) + ' | tdavid after: ' + row('', D1) + ' | tlee: ' + row('', L0) + ' | torso fwd yaw/pitch hayden ' + H.torsoFwd.map(v => v.toFixed(1)) + ' tdavid ' + D1.torsoFwd.map(v => v.toFixed(1)) + ' | head fwd yaw/pitch hayden ' + H.headFwd.map(v => v.toFixed(1)) + ' tdavid ' + D0.headFwd.map(v => v.toFixed(1)) + ' -> ' + D1.headFwd.map(v => v.toFixed(1)));
  ck(deg(H.spine2, D0.spine2) < 0.01 && deg(H.hips, D0.hips) < 0.01, 'torso and hips already match Hayden without the fix (yaw ' + yaw + '): the body is not turned another way');
  ck(deg(H.head, D0.head) > 3 && deg(H.head, D0.head) < 7, 'without the fix David\'s head carriage is 3-7 deg off Hayden\'s (measured ' + deg(H.head, D0.head).toFixed(2) + ')');
  ck(deg(H.head, D1.head) < 0.3, 'with the fix David\'s head is within 0.3 deg of Hayden\'s (yaw ' + yaw + ', ' + deg(H.head, D1.head).toFixed(3) + ')');
  ck(Math.abs(H.headFwd[0] - D1.headFwd[0]) < 0.3 && Math.abs(H.headFwd[1] - D1.headFwd[1]) < 0.3, 'head yaw and pitch within 0.3 deg of Hayden\'s');
  ck(Math.abs(H.torsoFwd[0] - D1.torsoFwd[0]) < 0.01 && Math.abs(H.torsoFwd[1] - D1.torsoFwd[1]) < 0.01, 'torso yaw and pitch equal Hayden\'s');
  ck(deg(H.head, L0.head) < 1, 'tlee needs nothing (head ' + deg(H.head, L0.head).toFixed(2) + ' deg)');
}

// ---- head size: width and depth of the skull plus hair above the head bone, against Hayden's ----
{ // the module's scale about the Head origin, applied to the mesh vertices above it (model space, y of the bone in the unscaled model)
  const ext = (r, f) => { const g = loadGLB(glbOf(r.key)); g.scene.updateMatrixWorld(true); const hb = g.nodes.find(o => o.isBone && /Head$/.test(o.name)), hp = hb.getWorldPosition(new T.Vector3()); let a = [9, -9, 9, -9, 9, -9];
    g.verts.forEach(p => { if (p[1] < 0.62) return; const s = p[1] >= hp.y ? f : 1, x = hp.x + (p[0] - hp.x) * s, y = hp.y + (p[1] - hp.y) * s, z = hp.z + (p[2] - hp.z) * s; a = [Math.min(a[0], x), Math.max(a[1], x), Math.min(a[2], y), Math.max(a[3], y), Math.min(a[4], z), Math.max(a[5], z)]; });
    return { w: a[1] - a[0], h: a[3] - a[2], d: a[5] - a[4] }; };
  const H = ext(plain.hayden, 1), D0 = ext(plain.tdavid, 1), D1 = ext(plain.tdavid, DF.scale('tdavid')), L = ext(plain.tlee, 1), rr = (a, b) => ({ w: a.w / b.w, h: a.h / b.h, d: a.d / b.d });
  const f2 = o => ['w', 'h', 'd'].map(k => o[k].toFixed(3)).join(' x '), q = o => ['w', 'h', 'd'].map(k => o[k].toFixed(3)).join(' / ');
  console.log('head box w/h/d (model units): hayden', f2(H), '| tdavid', f2(D0), '-> scaled', f2(D1), '| ratios to hayden before', q(rr(D0, H)), 'after', q(rr(D1, H)), '| tlee', q(rr(L, H)));
  const r0 = rr(D0, H), r1 = rr(D1, H); ck(r0.w > 1.06 && r0.d > 1.05, 'David\'s head is wider and deeper than Hayden\'s before (' + r0.w.toFixed(3) + ' x, ' + r0.d.toFixed(3) + ' x)');
  ck(Math.abs(r1.w - 1) < 0.04 && Math.abs(r1.d - 1) < 0.04 && Math.abs(r1.h - 1) < 0.08, 'after the scale, width and depth are within 4 % of Hayden\'s and height within 8 %');
  const v = x => x.w * x.h * x.d; ck(Math.abs(v(D1) / v(H) - 1) < 0.06, 'after the scale, head volume is within 6 % of Hayden\'s (' + (v(D1) / v(H)).toFixed(3) + ' x)'); }

// ---- wiring: the game calls the module, the build ships it, CI lists it ----
{ const g = fs.readFileSync(path.join(root, 'game4.js'), 'utf8'), b = fs.readFileSync(path.join(root, 'build.js'), 'utf8'), ci = fs.readFileSync(path.join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
  ck(/window\.TOPS_DF&&TRK\[key\]\)window\.TOPS_DF\.head\(sc,key\)/.test(g), 'game4.js rigFrom calls TOPS_DF.head'); ck(/window\.TOPS_DF&&TRK\[key\]\)try\{window\.TOPS_DF\.rest\(RIG\.rest,key\)/.test(g), 'game4.js rigFrom calls TOPS_DF.rest');
  ck(/function aimBone\(bone,child,dirWorld,twist\)\{const r=RIG\.rest\[bone\.name\],rc=RIG\.rest\[child\.name\];const restDir=_tv\.subVectors\(rc\.p,r\.p\)\.normalize\(\);const want=_tq\.setFromUnitVectors\(restDir,_tv2\.copy\(dirWorld\)\.normalize\(\)\)\.multiply\(r\.q\);/.test(g), 'aimBone is still the one this test replays');
  ck(/aimBone\(B\.Head,B\.HeadTop_End,_pv\[20\]\.copy\(up\)\.addScaledVector\(look,\.12\)\.normalize\(\),0\)/.test(g), 'poseDarts still aims the head this way');
  ck(/s4davidfix\.js/.test(b) && /^\s*s4df,\s*$/m.test(b), 'build.js ships tc/s4davidfix.js in page0Mods');
  ck(/FAST: "[^"]*\bdavidfix\.js\b/.test(ci) && /TEST_SECS: "[^"]*\bdavidfix\.js:\d+/.test(ci), 'ci.yml lists davidfix.js in FAST and TEST_SECS'); }
console.log(fail.length ? fail.length + ' FAILED' : 'davidfix ok'); process.exit(fail.length ? 1 : 0);
