// The house hub's renovate flow on Career's home ladder (Producer 30 Nov 11:34): same prices, same champion gate, and a renovation never
// stops you entering tonight. reserve = max(two cheapest trips at your level, tonight's entry); the house hub passes its Play Tonight cost.
//  $60 at the Pub, the $60 stage: blocked, and it says why ("Your tour money stays: $10 for ...") ; $70: bought, and tonight is still affordable
//  tonight passed in (Kauri Cup $10, or a $400 Palace night): the reserve covers it; mid-event (a round to play): only the trips rule
//  renovate() = the next stage; double renovate = one stage per tap with the money there; mansion World Champion only; items use the same rule
//  every S4 event on every calendar is 501 (no Killer / Cricket)
// usage: node tests/s4-home-reserve.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const C = require(path.join(dir, 'tc/circuit.js')), H = require(path.join(dir, 'tc/home.js')); C.setS4(true); H.useCircuit(C); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d)); };
const car = (o, bank) => ({ bank, circuit: C.newCareer(Object.assign({ week: 1, bank }, o)) });
const entry = (k, e) => (C.calendar(k).find(x => x.id === e) || {}).cost;
// 1 $60 at the Pub, the $60 stage
let c = car({}, 60); let r = H.renovate(c);
ok(!r.ok && r.short && /^You need \$10 more\. Your tour money stays: \$10 for (tonight’s entry|your next two trips)$/.test(r.why) && c.bank === 60 && c.home.tier === 0, '1 $60 for the $60 stage: blocked clearly, nothing charged', r);
c = car({}, 70); r = H.renovate(c); const cheapest = Math.min(...C.calendar(c.circuit).map(e => e.cost));
ok(r.ok && c.bank === 10 && c.home.tier === 1 && c.bank >= cheapest, '1 $70: the stage is bought and tonight is still affordable', { r, bank: c.bank, cheapest });
// 2 tonight passed in by the house hub
c = car({}, 65); r = H.renovate(c, { tonight: entry(c.circuit, 'kauri_cup') }); ok(!r.ok && /stays: \$10 for/.test(r.why), '2 Kauri Cup tonight ($10): the reserve holds it', r);
c = car({}, 74); r = H.renovate(c, { tonight: 15 }); ok(!r.ok && r.reserve === 15 && /tour money stays: \$15 for tonight’s entry/.test(r.why), '2 a pricier tonight raises the reserve and says so', r);
c = car({}, 74); r = H.renovate(c, { tonight: 15 }); c.bank = 76; c.circuit.bank = 76; r = H.renovate(c, { tonight: 15 }); ok(r.ok && c.bank === 16, '2 ...and with enough above it, it buys', { r, bank: c.bank });
const pal = car({ level: 6, card: true, week: 6 }, 3000); pal.home = { tier: 2, items: {}, log: [] }; const pn = entry(pal.circuit, 'pl_night');
r = H.renovate(pal, { tonight: pn }); ok(r.ok ? pal.bank >= pn : /tour money stays/.test(r.why), '2 Palace: a renovation never leaves less than a Premier League night', { r, bank: pal.bank, pn });
// 3 mid-event: the next round is free, the trips rule only
c = car({}, 60); c.circuit.live = { id: 'kauri_cup', round: 1 }; const ro = H.reserveOf(c.circuit); ok(ro.tonight === 0 && ro.rs === ro.base, '3 mid-event: only the two-trips reserve', ro);
// 4 one stage per tap; the champion gate; items use the same rule
c = car({}, 1000); const a = H.renovate(c), b = H.renovate(c); ok(a.ok && b.ok && c.home.tier === 2 && c.bank === 1000 - 60 - 700 && c.home.log.length === 2, '4 two taps with the money for two = two stages, two log rows', { a, b, bank: c.bank });
c = car({ level: 6, card: true }, 1e7); c.home = { tier: 5, items: {}, log: [] }; r = H.renovate(c); ok(!r.ok && /World Champion/.test(r.why) && c.home.tier === 5, '4 the mansion stays World Champion only', r);
c.circuit.history.push({ id: 'worlds', fin: 'W', week: 52, level: 6 }); r = H.renovate(c); ok(r.ok && c.home.tier === 6, '4 ...a World Champion renovates to the last stage', r);
c = car({}, 45); c.home = { tier: 1, items: {}, log: [] }; r = H.buyItem(c, 'board', { tonight: 10 }); ok(!r.ok && /\$5 more\. Your tour money stays: \$10 for/.test(r.why), '4 items: the same reserve and message', r);
// 5 no Killer / Cricket on any S4 calendar
for (let lv = 0; lv < C.LEVELS.length; lv++) for (let w = 1; w <= 104; w++) C.calendar(C.newCareer({ level: lv, week: w, bank: 1e6, card: lv >= 5 })).forEach(e => { if (e.format && e.format.kind !== 'x01' && /killer|cricket/.test(e.format.kind)) f.push('5 ' + e.id + ' wk ' + w); });
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: renovate = the next stage at the ladder price; a renovation never stops tonight\'s entry ($60 for the $60 stage is blocked with the reason; $70 buys and tonight is affordable; the hub\'s tonight cost raises the reserve; mid-event only the trips rule); one stage per tap; mansion World Champion only; items the same; no Killer/Cricket anywhere');
process.exit(f.length ? 1 : 0);
