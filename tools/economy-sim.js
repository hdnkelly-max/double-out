// Home economy check (doc 139 s4): events to afford each set at each circuit level, from netPerEvent's level estimate. Report only. node tools/economy-sim.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
globalThis.career = () => globalThis.__c;
const HI = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); HI.useHome(HM); globalThis.TOPS_CIRCUIT = C;
const net = lv => { const c = { circuit: { level: lv, history: [] }, home: { tier: 1, owned: [], equipped: {}, log: [] }, bank: 0 }; globalThis.__c = c; const k = C.LEVELS[lv]; const ev = k.events.filter(e => !e.s4 || C.isS4()); return { n: ev.length, net: ev.reduce((t, e) => t + e.purse * .12 - e.entry - e.travel, 0) / (ev.length || 1) }; };
const L = C.LEVELS.map((_, i) => net(i)); console.log('level  events  net/event'); L.forEach((x, i) => console.log(i, x.n, Math.round(x.net)));
const out = []; HI.BUNDLES.forEach(b => { const row = { id: b.id, home: b.home, price: b.price }; row.ev = L.map(x => x.net > 0 ? Math.ceil(b.price / x.net) : null); out.push(row); });
console.log('\nset | home | price | events to afford at levels 0..' + (L.length - 1)); out.sort((a, b) => a.price - b.price).forEach(r => console.log(r.id, r.home, r.price, r.ev.join(' ')));
