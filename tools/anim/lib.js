// offline side of the motion system: loads the same solver the game runs, every performance source, and the measured figures
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const M = require(path.join(R, 'tc/look/20anim1_core.js')); global.TOPS_MOTION = M; global.TOPS_PERF = M.LIB;
const DIR = path.join(R, 'blender/perf'); const SRC = {};
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort()) { const before = new Set(Object.keys(M.LIB)); const g = {}; require(path.join(DIR, f)); Object.keys(M.LIB).forEach(k => { if (!before.has(k)) SRC[k] = f.replace(/\.js$/, ''); }); }
const RIGS = JSON.parse(fs.readFileSync(path.join(R, 's4/look/anim/rigs.json'))), REST = JSON.parse(fs.readFileSync(path.join(R, 'blender/data/anim_rest.json')));
{ const h = path.join(R, 's4/look/anim/hands.json'); if (fs.existsSync(h)) M.HANDS = JSON.parse(fs.readFileSync(h)); } const rigs = {}; const rig = k => rigs[k] || (rigs[k] = M.rig(n => { const r = REST[k][n]; return r ? r.slice(0, 7) : null; }, RIGS[k], { key: k }));
const clips = {}; const clip = n => { const mir = n.endsWith('~'), b = mir ? n.slice(0, -1) : n; if (!M.LIB[b]) throw new Error('no performance called ' + b); return clips[n] || (clips[n] = M.compile(n, mir ? M.mirrorSrc(M.LIB[b]) : M.LIB[b])); };
module.exports = { M, R, SRC, RIGS, REST, rig, clip, keys: Object.keys(RIGS) };
