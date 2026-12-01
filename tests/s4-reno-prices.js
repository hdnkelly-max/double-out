const H = require('../tc/home.js'); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
let prev = 0;
H.HOMES.forEach((h, i) => { const r = H.repairTotal(h.id), p = H.renoPrices(i);
  ok(p.length === 3 && p[0] > r && p[0] < p[1] && p[1] < p[2], h.id + ' order');
  ok(p[2] <= r * 2.1 && p[1] <= r * 1.6, h.id + ' multiples'); ok(p[0] > prev, h.id + ' scales with tier'); prev = p[0]; });
ok(H.renoPrices(99) === null, 'bad tier'); console.log(bad ? bad + ' failed' : 'reno prices ok'); process.exit(bad ? 1 : 0);
