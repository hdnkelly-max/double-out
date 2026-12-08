// Home event link data hook: reads tonight's event name and state for the 'View Circuit' label. Read only, pure. Node only.
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const L = require(path.join(dir, 'tc/s4circlink.js')), C = require(path.join(dir, 'tc/circuit.js')); const f = [];
// shapes exactly as tc/s4house.js tonight() builds them, from the REAL Circuit calendar (so event names are the game's own)
const k = C.newCareer({ bank: 60 }), cal = C.calendar(k), e = cal.find(x => x.id === 'pub_night') || cal[0];
const open = { id: e.id, ev: e.n, where: e.where, cost: e.cost, bank: k.bank, after: k.bank - e.cost, size: e.size, week: k.week };
let o = L.describe(open);
if (o.state !== 'open' || o.name !== e.n || o.where !== e.where || o.cost !== e.cost || !o.canPlay || o.label !== 'View Circuit' || o.sub !== e.n + ' · entry $' + e.cost) f.push('open: ' + JSON.stringify(o));
if (L.describe(Object.assign({}, open, { bank: 1, after: 1 - e.cost })).canPlay !== false) f.push('open but cannot afford: canPlay false');
if (L.describe(Object.assign({}, open, { cost: 0 })).sub !== e.n + ' · free entry') f.push('free entry wording');
// live: before and during an event
const book = JSON.parse(JSON.stringify(k)); const bk = C.book(book, e.id); const live0 = { live: true, label: 'Play match', ev: e.n, where: e.where, line: 'Last 8 v Rua', bank: book.bank };
o = L.describe(live0); if (o.state !== 'live' || o.mid || !o.canPlay || o.line !== 'Last 8 v Rua' || o.sub !== e.n + ' · you’re in' || o.name !== e.n) f.push('live (not started): ' + JSON.stringify(o));
o = L.describe(Object.assign({}, live0, { label: 'Continue event' })); if (!o.mid || o.sub !== e.n + ' · in progress') f.push('live mid-event');
// rest and none and idle
o = L.describe({ rest: true, next: 7, bank: 80, week: 5 }); if (o.state !== 'rest' || o.next !== 7 || o.sub !== 'Rest week · next event in week 7' || o.canPlay) f.push('rest');
if (L.describe({ rest: true, next: null, bank: 1, week: 9 }).sub !== 'Rest week · no more events this season') f.push('rest, no more events');
o = L.describe({ none: true, bank: 3, week: 2 }); if (o.state !== 'none' || o.canPlay || !/afford/.test(o.sub)) f.push('none');
[null, undefined, 0, '', 'x', [], {}, { ev: 5 }, { live: true }, { id: 'a', ev: '', cost: 5 }, { ev: 'X', cost: NaN }, { ev: 'X', cost: Infinity }].forEach(x => { const d = L.describe(x); if (d.state !== 'idle' || d.canPlay || d.label !== 'View Circuit' || d.sub !== '') f.push('bad input is idle: ' + JSON.stringify(x)); });
// output hygiene: fixed fields, strings capped and cleaned, numbers finite, no markup surprises handled by the caller's esc but control chars are gone
const dirty = L.describe({ id: 'a', ev: '  Big\u0000 Night\n' + 'x'.repeat(200), where: 'The\tPub', cost: 5, bank: 50, after: 45, week: 3 });
if (dirty.name.length > 60 || /[\u0000-\u001f]/.test(dirty.name + dirty.where) || dirty.where !== 'The Pub') f.push('strings cleaned and capped');
Object.keys(L.describe(open)).forEach(p => { if (L.FIELDS.indexOf(p) < 0) f.push('field ' + p + ' not in FIELDS'); });
if (L.describe(Object.assign({}, open, { cost: -5 })).state !== 'idle') f.push('a negative cost is not an event offer (never shown as free)');
if (L.describe(open).booked !== false || L.describe(live0).booked !== true || L.describe({ rest: true, next: 2 }).booked) f.push('booked only when live; open is an offer');
if (L.describe(Object.assign({}, open, { bank: undefined })).canPlay !== false || L.describe(Object.assign({}, open, { bank: NaN })).canPlay !== false || L.describe(Object.assign({}, open, { bank: undefined })).state !== 'open') f.push('unknown bank never implies affordable');
if (L.describe(Object.assign({}, open, { after: 999999 })).after !== open.bank - open.cost) f.push('after is derived from bank minus cost, not trusted');
if (L.describe({ live: true, rest: true, ev: 'X' }).state !== 'idle' || L.describe({ none: true, rest: true }).state !== 'idle' || L.describe({ live: true, none: true, ev: 'X' }).state !== 'idle') f.push('contradictory flags give idle');
// NO ADVANTAGE / read only: same answer whatever else the caller object carries, and the input is never changed
const rich = Object.assign({}, open, { paid: true, vip: true, owned: ['all'], price: 0, boost: 99 }); if (JSON.stringify(L.describe(rich)) !== JSON.stringify(L.describe(open))) f.push('extra fields on the input must not change the answer');
const before = JSON.stringify(open); L.describe(open); if (JSON.stringify(open) !== before) f.push('describe must not change its input');
// read(): uses TOPS_S4HOUSE.tonight, never throws, never writes
let calls = 0; const fake = { TOPS_S4HOUSE: { tonight() { calls++; return open; } } }; if (L.read(fake).name !== e.n || calls !== 1) f.push('read uses tonight() once');
if (L.read({}).state !== 'idle' || L.read({ TOPS_S4HOUSE: {} }).state !== 'idle' || L.read({ TOPS_S4HOUSE: { tonight() { throw new Error('x'); } } }).state !== 'idle' || L.read(null).state !== 'idle') f.push('read never throws');
// the state of the Circuit itself is unchanged by reading
const snap = JSON.stringify(k); L.describe(open); L.read(fake); if (JSON.stringify(k) !== snap) f.push('reading must not touch the career');
// pure source: no save, no DOM, no network, no randomness, no clock
const src = fs.readFileSync(path.join(dir, 'tc/s4circlink.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); if (/persist\(|localStorage|\bS\.|career\(|Math\.random|Date\.now|fetch\(|XMLHttp|document\.|\.book\(/.test(src)) f.push('the hook must stay read only and pure');
if (L.STATES.join() !== 'live,open,rest,none,idle' || L.LABEL !== 'View Circuit') f.push('states and label are stable');
if (f.length) { console.log('s4-circlink FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-circlink PASS');
