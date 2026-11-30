// Renovation styles (tc/home.js; wip/s4/house-bigticket-styles.md): two styles at every paid stage, owned for good. Node only.
//  - the shack has one style; your first renovation's pick IS your style (free); another style later is a one-time fee (10% of the
//    current stage's price, capped at $5,000) and then free to switch to; renovating in an owned style costs only the stage
//  - never offered without its art (no paying for Modern and seeing Classic); a preference without art yet draws Classic, and becomes the
//    style when the art lands, with no second charge
//  - one charge per renovate (stage + any fee together), the tour reserve and tonight's entry kept, fails closed; old saves = Classic
// usage: node tests/s4-home-styles.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const C = require(path.join(dir, 'tc/circuit.js')), H = require(path.join(dir, 'tc/home.js')); C.setS4(true); H.useCircuit(C);
const car = (bank, o) => Object.assign({ bank, circuit: C.newCareer({ week: 3, bank }) }, o || {});
// no art yet: Classic only, Modern refused, nothing charged
let c = car(5000); ok(H.styles(c).length === 1 && H.styles(c)[0].id === 'classic', 'the shack: one style'); let r = H.renovate(c, { style: 'modern' });
ok(!r.ok && /isn.t ready/.test(r.why) && c.bank === 5000 && (!c.home.tier), 'Modern without its art: refused, nothing charged', r);
H.setStyleArt({ flat: ['modern'], villa: ['modern'], bungalow: ['modern'] });
// the first pick is free and is your style
r = H.renovate(c, { style: 'modern' }); ok(r.ok && r.fee === 0 && c.bank === 4940 && c.home.tier === 1 && JSON.stringify(c.home.styles) === '["modern"]' && H.styleOf(c) === 'modern', 'first renovation: the pick is free and is your style', { r, s: c.home.styles });
// renovate again in your style: just the stage
r = H.renovate(c); ok(r.ok && r.fee === 0 && c.bank === 4240 && H.styleOf(c) === 'modern', 'next stage in your own style: the stage price only', r);
// the other style while renovating: stage + fee in one charge; then both owned, switching free
const fee = H.styleFee(3); r = H.renovate(c, { style: 'classic' }); ok(r.ok && r.fee === fee && fee === 250 && c.bank === 4240 - 2500 - 250 && c.home.styles.length === 2 && H.styleOf(c) === 'classic', 'another style while renovating: stage + 10% in one charge', { r, bank: c.bank });
const b0 = c.bank; r = H.setStyle(c, 'modern'); ok(r.ok && c.bank === b0 && H.styleOf(c) === 'modern', 'switching between owned styles is free');
// buyStyle: the fee once, capped at $5,000; the reserve kept; fails closed
ok(H.styleFee(1) === 5 && H.styleFee(2) === 70 && H.styleFee(4) === 2000 && H.styleFee(5) === 5000 && H.styleFee(6) === 5000, 'fees: 10% of the stage, min $5, capped at $5,000', [1, 2, 3, 4, 5, 6].map(H.styleFee));
c = car(0, { home: { tier: 2, style: 'classic', styles: ['classic'] } }); const res = H.reserveOf(c.circuit, { tonight: true }).rs; c.bank = res + 60;
r = H.buyStyle(c, 'modern', { tonight: true }); ok(!r.ok && r.short && c.bank === res + 60, 'buyStyle short: refused with the reason, the reserve and tonight kept', r);
c.bank = res + 70; r = H.buyStyle(c, 'modern', { tonight: true }); ok(r.ok && c.bank === res && c.home.styles.includes('modern') && H.styleOf(c) === 'modern', 'buyStyle: the fee once, then yours', r);
r = H.buyStyle(c, 'modern'); ok(r.ok && r.fee === 0 && c.bank === res, 'buying a style you own again charges nothing');
c.bank = NaN; ok(!H.buyStyle(car(NaN, { home: { tier: 2 } }), 'modern').ok, 'fails closed on a broken bank');
// a preference without art at the next stage (lifestyle has no Modern yet): renovating in Modern is refused there; Classic is offered
c = car(100000, { home: { tier: 3, style: 'modern', styles: ['modern'] } }); r = H.renovate(c); ok(!r.ok && /isn.t ready/.test(r.why), 'your style without art at the next stage: not offered (pick an available one)', r);
r = H.renovate(c, { style: 'classic' }); ok(r.ok && r.fee === H.styleFee(4) && H.styleOf(c) === 'classic', 'Classic is always there (at its fee if not owned)', r);
// old saves
c = car(500, { home: { tier: 2 } }); ok(H.styleOf(c) === 'classic' && JSON.stringify(c.home.styles) === '["classic"]' && c.home.style === 'classic', 'an old save = Classic, owned');
c = car(500, { home: { tier: 2, style: 'bogus', styles: ['bogus', 7] } }); H.styles(c); ok(JSON.stringify(c.home.styles) === '["classic"]' && c.home.style === 'classic', 'junk styles cleaned');
// art landing later: a stored preference turns on with no charge
c = car(100000, { home: { tier: 4, style: 'modern', styles: ['classic', 'modern'] } }); ok(H.styleOf(c) === 'classic', 'no Modern art at the Lifestyle yet: draws Classic, keeps the choice');
const bk = c.bank; H.setStyleArt({ lifestyle: ['modern'] }); ok(H.styleOf(c) === 'modern' && c.bank === bk, 'the art lands: the room turns Modern, no charge');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: renovation styles: the shack has one; the first pick is free and yours; renovating in your style costs the stage; another style 10% (capped $5,000) once, then free to switch; never offered without art; one charge; reserve kept; fails closed; old saves Classic');
process.exit(f.length ? 1 : 0);
