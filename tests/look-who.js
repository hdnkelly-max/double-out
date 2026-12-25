// Who is who: every name you can meet has its own figure through the one table (tc/s4cast.js), and that figure has its pictures. Node only. usage: node tests/look-who.js [dir]
//  1 every opponent, regular, pairs partner and person who writes to you has a figure, never the player's own, whichever of the six you play
//  2 in one room of The Run (and its regulars) two names never share a figure
//  3 every figure has a face, a bust, a full figure and a win picture in the build
const fs = require('fs'), path = require('path'), dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), rd = f => fs.readFileSync(path.join(dir, f), 'utf8'), fail = [];
const A = (m => m.key ? m : globalThis.TOPS_CASTPIN)(require(path.join(dir, 'tc/s4cast.js'))), g = rd('game4.js'), arr = n => { const m = new RegExp('const ' + n + '=(\\[\\[.*?\\]\\]);').exec(g); return (0, eval)(m[1]); };
const ai = arr('AINAMES'), ex = arr('EXTRA_NAMES'), ME = ['hayden', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya'], partners = [...rd('tc/formats.js').matchAll(/style: '[^']*', avg/g)].length ? [...rd('tc/formats.js').matchAll(/\{ id: '(?:tama|shazza|gaz)', name: (?:"([^"]+)"|'([^']+)')/g)].map(m => m[1] || m[2]) : [];
const people = ['Jonno', 'Deano Marsh', 'Kev Mercer', 'Anika Shah'].concat(partners); if (partners.length !== 3) fail.push('partners not found: ' + partners);
const reg = { 0: ['Pete the Plumber', 'Shazza'], 1: ['Tama Rewiri', 'Pete the Plumber', 'Shazza', 'Kev Marsh'], 2: ['Tama Rewiri', 'Cody Harwood', 'Kev Marsh'], 3: ['Cody Harwood', 'Kev Marsh'], 4: ['Cody Harwood'] };   // OPPS in game4.js: the regulars of each room
for (const n of new Set([].concat(...Object.values(reg)))) if (!new RegExp(`['"]${n}['"]\\s*:\\s*\\{`).test(g)) fail.push('regular gone from OPPS: ' + n);
const cd = JSON.parse(/window\.TOPS_CASTDATA=(\{.*\});/.exec(rd('tc/look/09castdata.js'))[1]).keys, all = [...new Set([].concat(...ai, ...ex, people))];
for (const me of ME) { for (const n of all) { const k = A.key(n, me); if (!k) { if (me === 'hayden') fail.push('no figure: ' + n); continue; } if (k === me) fail.push(`${n} is drawn as the player (${me})`); for (const l of 'bfhw') if (!(cd[k] || '').includes(l)) fail.push(`${k} (${n}) has no ${l} picture`); }
  ai.forEach((r, i) => { const s = {}; [...new Set(r.concat(reg[i] || []))].forEach(n => { const k = A.key(n, me); if (s[k]) fail.push(`room ${i}, playing ${me}: ${n} and ${s[k]} are both ${k}`); s[k] = n; }); }); }
for (const [n, k] of [['Shazza', 'tshazza'], ['Dave Hurring', 'tdave'], ['Pete the Plumber', 'tpete']]) if (A.key(n, 'hayden') !== k) fail.push(n + ' should be ' + k);
const u = [...new Set(fail)]; console.log(u.length ? 'FAIL\n- ' + u.join('\n- ') : `PASS: ${all.length} people, each with a figure and its pictures`); process.exit(u.length ? 1 : 0);
