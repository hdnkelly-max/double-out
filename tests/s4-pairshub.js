// Pairs hub (Career, 10 Dec): only real pairs nights say Pairs; a pairs night names the partner with one line; the default partner is not locked in.
// Node only. usage: node tests/s4-pairshub.js [dir]
const path = require('path'), fs = require('fs'), assert = require('assert'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const F = require(path.join(dir, 'tc/formats.js')), CI = require(path.join(dir, 'tc/circuit.js')); const f = []; const t = (n, fn) => { try { fn(); } catch (e) { f.push(n + ': ' + e.message); } };
const pub = CI.eventOf('pub_night'), wc = CI.eventOf('wc_pairs'), sing = CI.eventOf('pl_night') || { format: { kind: 'x01', legs: 2 } };
t('1 parity: the Kauri Arms is pairs on even weeks only', () => { for (const w of [1, 2, 3, 4, 11, 12, 13]) assert.strictEqual(F.isPairs(pub, w), w % 2 === 0, 'week ' + w); assert.strictEqual(F.pairsLine({ week: 2 }, wc), null, "no Kauri partner line on the World Cup"); assert.strictEqual(F.isPairs(wc, 1), true, 'World Cup pairs always'); assert.strictEqual(F.isPairs(sing, 2), false, 'singles event'); assert.strictEqual(F.isPairs(null, 2), false); });
t('2 line: pairs nights say it once with the partner first name, others say nothing', () => {
  assert.strictEqual(F.pairsLine({ week: 2 }, pub), 'Pairs night: you and Tama take turns throwing. You share one score.'); assert.strictEqual(F.pairsLine({ week: 1 }, pub), null, 'week 1 is singles');
  assert.strictEqual(F.pairsLine({ week: 4, partner: { id: 'shazza', since: 1, until: 13 } }, pub), 'Pairs night: you and Shazza take turns throwing. You share one score.'); assert.strictEqual(F.pairsLine({ week: 4, partner: { id: 'gaz', since: 1, until: 13 } }, pub), 'Pairs night: you and Gaz take turns throwing. You share one score.'); });
t('3 default partner: shown without choosing, never stored, so the 12-week lock does not start', () => { const c = { week: 2 }; const r = F.partnerFor(c); assert.strictEqual(r.chosen, false); assert.strictEqual(r.partner.id, 'tama'); assert.strictEqual(c.partner, undefined, 'partnerFor must not write'); F.pairsLine(c, pub); assert.strictEqual(c.partner, undefined);
  assert(F.choosePartner(c, 'gaz').ok, 'a player who never picked can still pick'); assert.strictEqual(c.partner.id, 'gaz'); assert.strictEqual(F.partnerFor(c).chosen, true); assert(!F.choosePartner(c, 'tama').ok, 'once chosen, locked for the season'); });
t('4 wiring: the hub reads the week and the line, the match no longer locks the default', () => {
  const hub = fs.readFileSync(path.join(dir, 'rb/s4hub.js'), 'utf8'), m = fs.readFileSync(path.join(dir, 'tc/s4match.js'), 'utf8');
  assert(/META\(e, L, c\)/.test(hub) && /isPairs\(e, c && c\.week\)/.test(hub), 'META takes the career and resolves the parity'); assert(!/\$\{f\.pairs \? 'Pairs/.test(hub), 'no truthy f.pairs label'); assert(/pairsLine\(c, e\)/.test(hub), 'the hub shows the line');
  assert(!/choosePartner\(k,/.test(m), 'partnerFor in s4match must not call choosePartner'); });
if (f.length) { console.log('s4-pairshub FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-pairshub PASS');
