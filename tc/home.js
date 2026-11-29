/* TOPS Season 4 · THE HOME LADDER (Career). Behind ?s4=1 until launch.
   Hayden (via Producer, 29 Nov 16:48): "Your house should now become something you can upgrade with your money, from a run down shack to a
   mansion in the end." The money sink the economy needs: money buys prestige and looks, never stats. Nothing here is read by the throw,
   the timing window, the opponents or any win chance (tests/s4-home.js checks it).
   Seven homes, each a purchase from the tour budget, plus upgrades inside each (dartboard set-up, lighting, trophy display, TV, the car in
   the drive). Prices are set against the pacing harness's real earnings (tools/pacesim.js, 300 careers x 208 weeks, wip/s4/home-ladder.md):
   the first move comes in the first weeks at the Pub, the middle of the ladder around the DPNZ Tour / Trans-Tasman, and the mansion only
   for a World Champion (Champion's Year), whatever the bank says before that.
   A purchase never takes the tour budget below a reserve (two of the cheapest trips at your level), so a house can't strand a career.
   Pure functions over the career object (like tc/circuit.js): node tests and the page share them. State lives in career().home. */
(function (root) {
  'use strict';
  const HOMES = [
    { id: 'shack', n: 'Run-down shack', s: 'A sleepout with a leaking roof and a dartboard nailed to the door', price: 0, street: 'shack' },
    { id: 'flat', n: 'Rented flat', s: 'Two rooms above the dairy. Your own board on your own wall', price: 60, street: 'flat' },
    { id: 'villa', n: 'Do-up villa', s: 'Villa with bones. Peeling paint, a deck, room for a proper oche', price: 700, street: 'villa' },
    { id: 'bungalow', n: 'Renovated bungalow', s: 'Done up: new kitchen, a games room and a garage', price: 2500, street: 'bungalow' },
    { id: 'lifestyle', n: 'Lifestyle block', s: 'Five acres out of town, a barn you turned into a practice room', price: 20000, street: 'lifestyle' },
    { id: 'beach', n: 'Beach house', s: 'On the sand, with a deck over the water and a trophy wall', price: 100000, street: 'beach' },
    { id: 'mansion', n: 'The mansion', s: 'Gates, a practice room with a stage oche and a trophy hall', price: 250000, street: 'mansion', needs: 'champion' }
  ];
  const TIER = id => HOMES.findIndex(h => h.id === id);
  // upgrades inside: each category is a ladder; a step needs a home tier (index) and costs money. Cosmetic only.
  const ITEMS = {
    board: [{ n: 'Board on the door', price: 0, tier: 0 }, { n: 'Bristle board and a throw line', price: 40, tier: 1 }, { n: 'LED ring and a proper surround', price: 400, tier: 2 },
      { n: 'Pro set-up: raised oche, LED ring, scorer screen', price: 3000, tier: 4 }, { n: 'Stage replica: walk-on, lights, a crowd mic', price: 25000, tier: 5 }],
    lighting: [{ n: 'A bare bulb', price: 0, tier: 0 }, { n: 'Downlights', price: 150, tier: 2 }, { n: 'Bar lighting', price: 1500, tier: 3 }, { n: 'Stage lighting rig', price: 12000, tier: 5 }],
    cabinet: [{ n: 'A shelf', price: 0, tier: 0, holds: 3 }, { n: 'Trophy cabinet', price: 200, tier: 1, holds: 8 }, { n: 'Glass cabinet, lit', price: 2000, tier: 3, holds: 20 },
      { n: 'Trophy wall', price: 15000, tier: 5, holds: 50 }, { n: 'Trophy hall', price: 0, tier: 6, holds: 999 }],
    tv: [{ n: 'Old telly', price: 0, tier: 0 }, { n: 'Flat screen', price: 300, tier: 2 }, { n: 'Big screen with the darts channel', price: 2500, tier: 3 }, { n: 'Cinema room', price: 30000, tier: 6 }],
    car: [{ n: 'Push bike', price: 0, tier: 0 }, { n: 'Old ute', price: 500, tier: 1 }, { n: 'Tidy ute with a canopy', price: 4000, tier: 3 }, { n: 'Lifted 4x4', price: 20000, tier: 4 }, { n: 'Supercar', price: 150000, tier: 6 }]
  };
  const CATS = Object.keys(ITEMS);
  const fresh = () => ({ tier: 0, items: Object.fromEntries(CATS.map(k => [k, 0])), log: [] });
  const stateOf = c => { if (!c.home || typeof c.home !== 'object') c.home = fresh(); const h = c.home; if (!(h.tier >= 0 && h.tier < HOMES.length)) h.tier = 0;
    h.items = Object.assign(Object.fromEntries(CATS.map(k => [k, 0])), h.items || {}); CATS.forEach(k => { const v = h.items[k]; if (!(Number.isInteger(v) && v >= 0 && v < ITEMS[k].length)) h.items[k] = 0; }); h.log = Array.isArray(h.log) ? h.log : []; return h; };
  // the World Champion test reads the Circuit history (a Worlds title), never results the player can't see
  const champion = k => !!(k && (k.history || []).some(x => x.id === 'worlds' && x.fin === 'W'));
  // the tour reserve: two of the cheapest trips at your level (entry + travel), so a purchase can't strand the career
  let CIRC = null; const useCircuit = C => { CIRC = C; return API; };   // the Circuit engine (the page: window.TOPS_CIRCUIT; node: passed in)
  function reserve(k) { try { const C = CIRC || root.TOPS_CIRCUIT; const L = k && C && C.LEVELS[k.level]; if (!L) return 0;
      return 2 * Math.min(...L.events.filter(e => !e.s4 || (C.isS4 && C.isS4())).map(e => e.entry + e.travel)); } catch (e) { return 0; } }
  const bankOf = c => Math.floor(c.bank || 0);
  // what the player sees: every home with its state ('owned', 'next', 'locked'), the next step's price and why it's locked
  function view(c) { const h = stateOf(c), k = c.circuit, rs = reserve(k), spend = Math.max(0, bankOf(c) - rs);
    const homes = HOMES.map((x, i) => { const why = i <= h.tier ? null : i > h.tier + 1 ? 'Move up one step at a time' : x.needs === 'champion' && !champion(k) ? 'Only a World Champion lives here. Win the Worlds' : spend < x.price ? 'You need ' + money(x.price - spend) + ' more (your tour money stays: ' + money(rs) + ')' : null;
      return { id: x.id, n: x.n, s: x.s, price: x.price, state: i < h.tier ? 'owned' : i === h.tier ? 'home' : i === h.tier + 1 ? 'next' : 'locked', canBuy: i === h.tier + 1 && !why, why: i === h.tier + 1 ? why : (i > h.tier + 1 ? why : null), street: x.street }; });
    const items = CATS.map(cat => { const L = ITEMS[cat], at = h.items[cat], nx = L[at + 1];
      return { cat, now: L[at].n, next: nx ? { n: nx.n, price: nx.price, needsHome: HOMES[nx.tier].n, canBuy: nx.tier <= h.tier && spend >= nx.price && !(nx.price === 0) } : null, holds: cat === 'cabinet' ? L[at].holds : undefined }; });
    return { home: HOMES[h.tier], tier: h.tier, homes, items, spendable: spend, reserve: rs, bank: bankOf(c), value: worth(h), log: h.log.slice(-10) }; }
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  const worth = h => HOMES.slice(1, h.tier + 1).reduce((s, x) => s + x.price, 0) + CATS.reduce((s, cat) => s + ITEMS[cat].slice(1, h.items[cat] + 1).reduce((a, x) => a + x.price, 0), 0);
  // buy the next home (only the next one), from the tour budget above the reserve
  function buyHome(c, id) { const h = stateOf(c), i = TIER(id), x = HOMES[i], k = c.circuit;
    if (i < 0) return { ok: false, why: 'No such home' }; if (i <= h.tier) return { ok: false, why: 'You already live here or somewhere better' };
    if (i !== h.tier + 1) return { ok: false, why: 'Move up one step at a time' };
    if (x.needs === 'champion' && !champion(k)) return { ok: false, why: 'Only a World Champion lives here. Win the Worlds' };
    const rs = reserve(k), spend = bankOf(c) - rs; if (spend < x.price) return { ok: false, why: 'You need ' + money(x.price - Math.max(0, spend)) + ' more and your tour money stays' };
    c.bank -= x.price; h.tier = i; if (x.id === 'mansion') h.items.cabinet = ITEMS.cabinet.length - 1;   // the trophy hall comes with the mansion
    h.log.push({ week: k ? k.week : null, what: x.n, price: x.price }); return { ok: true, home: x.n, price: x.price, bank: c.bank }; }
  // buy the next step of an upgrade inside (only the next one; needs the home tier)
  function buyItem(c, cat) { const h = stateOf(c), L = ITEMS[cat]; if (!L) return { ok: false, why: 'No such upgrade' };
    const nx = L[h.items[cat] + 1]; if (!nx) return { ok: false, why: 'That\'s the best there is' };
    if (nx.tier > h.tier) return { ok: false, why: 'Needs the ' + HOMES[nx.tier].n };
    if (nx.price === 0) return { ok: false, why: 'Comes with the ' + HOMES[nx.tier].n };
    const rs = reserve(c.circuit), spend = bankOf(c) - rs; if (spend < nx.price) return { ok: false, why: 'You need ' + money(nx.price - Math.max(0, spend)) + ' more and your tour money stays' };
    c.bank -= nx.price; h.items[cat]++; h.log.push({ week: c.circuit ? c.circuit.week : null, what: nx.n, price: nx.price }); return { ok: true, item: nx.n, price: nx.price, bank: c.bank }; }
  // the short card other screens and mates show (town house, career card, mates list): no prices, nothing about stats
  function card(c) { const h = stateOf(c), x = HOMES[h.tier]; return { tier: h.tier, id: x.id, n: x.n, street: x.street, car: ITEMS.car[h.items.car].n, display: ITEMS.cabinet[h.items.cabinet].holds }; }

  const API = { HOMES, ITEMS, CATS, fresh, view, buyHome, buyItem, card, reserve, champion, useCircuit };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_S4FLAG) root.TOPS_HOME = API;   // the page: only with ?s4=1
})(this);
