#!/usr/bin/env node
// Palace lose-round-1 farm check (doc 155): book the cheapest event every week at each level and lose the first match. Mean net per played week.
// usage: node tools/palace-farm-dryrun.js
'use strict'; process.env.TOPS_S4 = '1';
const E = require(require('path').resolve(__dirname, '../tc/circuit.js'));
const rows = []; for (let lv = 1; lv <= 6; lv++) { let net = 0, n = 0; const ids = {};
  for (let run = 0; run < 20; run++) { const c = E.newCareer({ level: lv, bank: 20000 }); let played = 0; const b0 = c.bank;
    for (let g = 0; g < 400 && played < 20; g++) { if (!c.live) { const cal = E.calendar(c).filter(e => !e.invite && e.canAfford); if (!cal.length) { c.week++; continue; } const p = cal.slice().sort((a, b) => a.cost - b.cost)[0]; ids[p.id] = 1; E.book(c, p.id); } const r = E.result(c, false); if (r && r.done) played++; }
    net += c.bank - b0; n += played; }
  rows.push(`| ${E.LEVELS[lv].n} | ${(net / n).toFixed(0)} | ${Object.keys(ids).join(', ')} |`); }
console.log('| Level | Net per played week (lose round 1 every week) | Cheapest events used |\n|---|---|---|\n' + rows.join('\n'));
