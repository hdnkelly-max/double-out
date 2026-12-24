// binds the TOPS_MOTION solver (look-anim) to a three.js figure: uses their measured figures (s4/look/anim/rigs.json) and writes solved locals back to the bones
const { T } = require('./fig.js');
const L = require('../anim/lib.js'), MO = L.M;
function bind(F) { const key = F.root.userData.ck, par = F.B.Hips.parent; F.root.updateMatrixWorld(true); const flip = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI), hq = flip.clone().multiply(par.getWorldQuaternion(new T.Quaternion())); const g = MO.rig(n => { const r = L.REST[key][n]; return r ? r.slice(0, 7) : null; }, L.RIGS[key], { key, hipParentQ: hq.toArray() }); g.top = F.top;
  const inv = new T.Matrix4().copy(par.matrixWorld).invert(), v = new T.Vector3(); // Hips parent in the figure's own space at bind time (figure at the origin)
  F.apply = () => { for (let i = 0; i < MO.N; i++) { const b = F.B[MO.NAMES[i]]; if (b && g.has[i]) b.quaternion.set(g.lq[i * 4], g.lq[i * 4 + 1], g.lq[i * 4 + 2], g.lq[i * 4 + 3]); } v.set(-g.hip[0], g.hip[1], -g.hip[2]).applyMatrix4(inv); F.B.Hips.position.copy(v); }; F.g = g; return g; }
module.exports = { bind, MO };
