/* TOPS Season 4 · THE HOME LADDER (Career). Behind ?s4=1 until launch.
   Hayden (via Producer, 29 Nov 16:48): "Your house should now become something you can upgrade with your money, from a run down shack to a
   mansion in the end." The money sink the economy needs: money buys prestige and looks, never stats. Nothing here is read by the throw,
   the timing window, the opponents or any win chance (tests/s4-home.js checks it).
   Seven homes, each a purchase from the tour budget, plus upgrades inside each (dartboard set-up, lighting, trophy display, the car in the
   drive), one picture per step from Director's art. Prices are set against the pacing harness's real earnings (tools/pacesim.js, 300 careers x 208 weeks, wip/s4/home-ladder.md):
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
  const ITEMS = {   // prop: Director's art (dir-s4-art s4/home/home_art.json props atlas), one picture per step
    board: [{ n: 'Board nailed to the door', price: 0, tier: 0, prop: 'board_nail' }, { n: 'Board in a cabinet, proper throw line', price: 40, tier: 1, prop: 'board_cabinet' },
      { n: 'LED ring and a surround', price: 400, tier: 2, prop: 'board_ring' }, { n: 'Stage oche: walk-on, lights, a crowd mic', price: 25000, tier: 5, prop: 'board_stage' }],
    lighting: [{ n: 'A bare bulb', price: 0, tier: 0, prop: 'light_bulb' }, { n: 'Clamp lamp on the board', price: 150, tier: 1, prop: 'light_clamp' },
      { n: 'Arm lights over the oche', price: 1500, tier: 3, prop: 'light_arm' }, { n: 'Stage lighting truss', price: 12000, tier: 5, prop: 'light_truss' }],
    cabinet: [{ n: 'A plank shelf', price: 0, tier: 0, holds: 3, prop: 'cab_plank' }, { n: 'Trophy shelf', price: 200, tier: 1, holds: 8, prop: 'cab_shelf' },
      { n: 'Glass cabinet, lit', price: 2000, tier: 3, holds: 20, prop: 'cab_glass' }, { n: 'Trophy wall', price: 15000, tier: 5, holds: 50, prop: 'cab_wall' },
      { n: 'Trophy hall', price: 0, tier: 6, holds: 999, prop: 'cab_wall' }],
    car: [{ n: 'Old ute', price: 0, tier: 0, prop: 'car_ute' }, { n: 'Station wagon', price: 1500, tier: 1, prop: 'car_wagon' }, { n: 'Double-cab ute', price: 6000, tier: 3, prop: 'car_dualcab' },
      { n: 'Lifted 4x4', price: 20000, tier: 4, prop: 'car_4wd' }, { n: 'Electric SUV', price: 60000, tier: 5, prop: 'car_ev' }, { n: 'Sports car', price: 150000, tier: 6, prop: 'car_sports' }]
  };
  const CATS = Object.keys(ITEMS);
  const fresh = () => ({ tier: 0, items: Object.fromEntries(CATS.map(k => [k, 0])), log: [] });
  const stateOf = c => { if (!c.home || typeof c.home !== 'object') c.home = fresh(); const h = c.home; if (!(h.tier >= 0 && h.tier < HOMES.length)) h.tier = 0;
    h.items = Object.assign(Object.fromEntries(CATS.map(k => [k, 0])), h.items || {}); CATS.forEach(k => { const v = h.items[k]; if (!(Number.isInteger(v) && v >= 0 && v < ITEMS[k].length)) h.items[k] = 0; }); h.log = Array.isArray(h.log) ? h.log : []; return h; };
  // the World Champion test reads the Circuit history (a Worlds title), never results the player can't see
  const champion = k => !!(k && (k.history || []).some(x => x.id === 'worlds' && x.fin === 'W'));
  // the tour reserve: two of the cheapest trips at your level (entry + travel), so a purchase can't strand the career
  let CIRC = null; const useCircuit = C => { CIRC = C; return API; };   // the Circuit engine (the page: window.TOPS_CIRCUIT; node: passed in)
  // ...and TONIGHT: a purchase never stops you entering tonight. The house hub passes its Play Tonight card's cost (opt.tonight, Career's own
  // entry price); without it, the cheapest event on this week's calendar. Mid-event (a round to play) tonight costs nothing.
  function reserveOf(k, opt) { const out = { ok: false, rs: 0, base: 0, tonight: 0, for: 'trips' }; try { const C = CIRC || root.TOPS_CIRCUIT; const L = k && C && C.LEVELS[k.level]; if (!L) return out;
      out.base = 2 * Math.min(...L.events.filter(e => !e.s4 || (C.isS4 && C.isS4())).map(e => e.entry + e.travel));
      if (opt && opt.tonight != null) out.tonight = Math.max(0, +opt.tonight || 0);
      else if (!k.live) { const cal = (C.calendar(k) || []).filter(e => !e.invite).map(e => e.cost != null ? e.cost : C.cost(e)); if (cal.length) out.tonight = Math.min(...cal); }
      out.rs = Math.max(out.base, out.tonight); out.for = out.tonight >= out.base && out.tonight > 0 ? 'tonight' : 'trips'; out.ok = Number.isFinite(out.rs); } catch (e) {} return out; }   // ok: false = couldn't work it out (catalogue purchases fail closed)
  const reserve = (k, opt) => reserveOf(k, opt).rs;
  const short = (need, r) => 'You need ' + money(need) + ' more. Your tour money stays: ' + money(r.rs) + (r.for === 'tonight' ? ' for tonight’s entry' : ' for your next two trips');
  const bankOf = c => Math.floor(c.bank || 0);
  // what the player sees: every home with its state ('owned', 'next', 'locked'), the next step's price and why it's locked
  function view(c, opt) { const h = stateOf(c), k = c.circuit, r0 = reserveOf(k, opt), rs = r0.rs, spend = Math.max(0, bankOf(c) - rs);
    const homes = HOMES.map((x, i) => { const why = i <= h.tier ? null : i > h.tier + 1 ? 'Move up one step at a time' : x.needs === 'champion' && !champion(k) ? 'Only a World Champion lives here. Win the Worlds' : spend < x.price ? short(x.price - spend, r0) : null;
      return { id: x.id, n: x.n, s: x.s, price: x.price, state: i < h.tier ? 'owned' : i === h.tier ? 'home' : i === h.tier + 1 ? 'next' : 'locked', canBuy: i === h.tier + 1 && !why, why: i === h.tier + 1 ? why : (i > h.tier + 1 ? why : null), street: x.street }; });
    const items = CATS.map(cat => { const L = ITEMS[cat], at = effIdx(c, cat), nx = L[at + 1];
      return { cat, now: L[at].n, next: nx ? { n: nx.n, price: nx.price, needsHome: HOMES[nx.tier].n, canBuy: nx.tier <= h.tier && spend >= nx.price && !(nx.price === 0) } : null, holds: cat === 'cabinet' ? L[at].holds : undefined, prop: L[at].prop }; });
    return { home: HOMES[h.tier], tier: h.tier, homes, items, spendable: spend, reserve: rs, bank: bankOf(c), value: worth(h), log: h.log.slice(-10) }; }
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  const worth = h => HOMES.slice(1, h.tier + 1).reduce((s, x) => s + x.price, 0) + CATS.reduce((s, cat) => s + ITEMS[cat].slice(1, h.items[cat] + 1).reduce((a, x) => a + x.price, 0), 0);
  // buy the next home (only the next one), from the tour budget above the reserve
  function buyHome(c, id, opt) { const h = stateOf(c), i = TIER(id), x = HOMES[i], k = c.circuit;
    if (i < 0) return { ok: false, why: 'No such home' }; if (i <= h.tier) return { ok: false, why: 'You already live here or somewhere better' };
    if (i !== h.tier + 1) return { ok: false, why: 'Move up one step at a time' };
    if (x.needs === 'champion' && !champion(k)) return { ok: false, why: 'Only a World Champion lives here. Win the Worlds' };
    const r = reserveOf(k, opt), spend = bankOf(c) - r.rs; if (spend < x.price) return { ok: false, short: true, need: x.price - Math.max(0, spend), reserve: r.rs, why: short(x.price - Math.max(0, spend), r) };
    c.bank -= x.price; h.tier = i; h.stage = i; if (x.id === 'mansion') h.items.cabinet = ITEMS.cabinet.length - 1;   // the trophy hall comes with the mansion
    h.log.push({ week: k ? k.week : null, what: x.n, price: x.price }); return { ok: true, home: x.n, price: x.price, bank: c.bank }; }
  // buy the next step of an upgrade inside (only the next one; needs the home tier)
  function buyItem(c, cat, opt) { const h = stateOf(c), L = ITEMS[cat]; if (!L) return { ok: false, why: 'No such upgrade' };
    const at = effIdx(c, cat), nx = L[at + 1]; if (!nx) return { ok: false, why: 'That\'s the best there is' };
    if (nx.tier > h.tier) return { ok: false, why: 'Needs the ' + HOMES[nx.tier].n };
    if (nx.price === 0) return { ok: false, why: 'Comes with the ' + HOMES[nx.tier].n };
    const r = reserveOf(c.circuit, opt), spend = bankOf(c) - r.rs; if (spend < nx.price) return { ok: false, short: true, need: nx.price - Math.max(0, spend), reserve: r.rs, why: short(nx.price - Math.max(0, spend), r) };
    c.bank -= nx.price; h.items[cat] = at + 1; h.log.push({ week: c.circuit ? c.circuit.week : null, what: nx.n, price: nx.price }); return { ok: true, item: nx.n, price: nx.price, bank: c.bank }; }
  /* what the house shows (town, Home screen): the steps you bought. Upgrades are yours and move house with you (Experience's town design).
     Director's art gives each home a default prop set (home_art.json default_props); that set is the PREVIEW of a home you don't own yet
     (the ladder hero), never a free upgrade, so every step is a real purchase. Art keys follow the home id: home_ext_<id>, home_int_<id> */
  const DEFAULTS = { shack: ['board_nail', 'cab_plank', 'light_bulb', 'car_ute'], flat: ['board_nail', 'cab_shelf', 'light_clamp', 'car_wagon'], villa: ['board_cabinet', 'cab_shelf', 'light_clamp', 'car_wagon'],
    bungalow: ['board_ring', 'cab_glass', 'light_arm', 'car_dualcab'], lifestyle: ['board_ring', 'cab_glass', 'light_arm', 'car_4wd'], beach: ['board_ring', 'cab_wall', 'light_arm', 'car_ev'], mansion: ['board_stage', 'cab_wall', 'light_truss', 'car_sports'] };
  function effIdx(c, cat) { return stateOf(c).items[cat]; }
  function props(c) { return Object.fromEntries(CATS.map(cat => [cat, ITEMS[cat][effIdx(c, cat)].prop])); }
  const preview = id => { const d = DEFAULTS[id] || DEFAULTS.shack; return Object.fromEntries(CATS.map(cat => [cat, (ITEMS[cat].find(x => d.includes(x.prop)) || ITEMS[cat][0]).prop])); };
  const art = id => ({ ext: 'home_ext_' + id + '.webp', int: 'home_int_' + id + '.webp' });
  // the short card other screens and mates show (town house, career card, mates list): no prices, nothing about stats
  function card(c) { const h = stateOf(c), x = HOMES[h.tier], pr = props(c); return { tier: h.tier, id: x.id, n: x.n, street: x.street, art: art(x.id), car: (ITEMS.car.find(q => q.prop === pr.car) || ITEMS.car[0]).n, carProp: pr.car, display: ITEMS.cabinet[effIdx(c, 'cabinet')].holds }; }

  // the house hub (one house, 7 renovation stages = HOMES by index): renovate = buy the next stage, same prices, reserve and champion gate
  /* RENOVATION STYLES (Hayden's 4.56 playtest: 'the renovations are too limited'; wip/s4/house-bigticket-styles.md, ChatGPT debate 9.0):
     two styles at every paid stage, same plot, camera and slot anchors (Classic Kiwi = today's plates, Modern Sports = Director's new
     plates); the shack has one. Styles are OWNED for good and carry to every later stage: your first renovation's style is free, another
     style is a one-time fee (10% of the current stage's price, capped at $5,000); switching between owned styles is free. A style is only
     offered where its art has landed (setStyleArt, from Engine), so nobody pays for Modern and sees Classic; a stored preference without art
     yet draws Classic and turns into the style when the art lands (never charged twice).
     SAVE (career().home): style: 'classic'|'modern' (what you want), styles: ['classic', ...] (owned). Old saves: classic, ['classic']. */
  const STYLES = [{ id: 'classic', n: 'Classic Kiwi' }, { id: 'modern', n: 'Modern Sports' }], STY = Object.fromEntries(STYLES.map(x => [x.id, x]));
  const STYLE_ART = {};   // stage id -> Set of style ids with a plate (Engine: setStyleArt); classic is always there
  const hasStyleArt = (tier, st) => st === 'classic' || !!(STYLE_ART[HOMES[tier] && HOMES[tier].id] && STYLE_ART[HOMES[tier].id].has(st));
  const styleState = h => { const own = Array.isArray(h.styles) ? [...new Set(h.styles.filter(x => STY[x]))] : []; h.styles = own.length ? own : ['classic']; if (!STY[h.style] || !h.styles.includes(h.style)) h.style = h.styles[0]; return h; };
  const styleFee = tier => Math.min(5000, Math.max(5, Math.round((HOMES[tier] ? HOMES[tier].price : 0) * 0.10 / 5) * 5));
  const styleOf = c => { const h = styleState(stateOf(c)); return h.tier > 0 && hasStyleArt(h.tier, h.style) ? h.style : 'classic'; };   // what the room draws
  function styles(c, forTier) { const h = styleState(stateOf(c)), t = forTier == null ? h.tier : forTier;
    return STYLES.map(x => ({ id: x.id, name: x.n, owned: h.styles.includes(x.id), fee: h.styles.includes(x.id) ? 0 : styleFee(t), art: t > 0 && hasStyleArt(t, x.id), on: styleOf(c) === x.id && t === h.tier })).filter(x => t > 0 ? x.art : x.id === 'classic'); }
  // the next stage (one stage, one charge); opt.style picks its style: an owned style is free, the FIRST paid stage's pick is free (your
  // first style), any other unowned style adds its fee to the same charge; never offered without art
  function renovate(c, opt) { opt = opt || {}; const h = styleState(stateOf(c)), x = HOMES[h.tier + 1]; if (!x) return { ok: false, why: 'Fully renovated' };
    const t = h.tier + 1, st = opt.style || h.style; if (!STY[st]) return { ok: false, why: 'No such style' }; if (!hasStyleArt(t, st)) return { ok: false, why: 'That style isn\'t ready for the ' + x.n + ' yet' };
    const firstPick = h.tier === 0 && h.styles.length === 1, fee = h.styles.includes(st) || firstPick ? 0 : styleFee(t);
    if (fee) { const r = reserveOf(c.circuit, opt), spend = bankOf(c) - r.rs; if (!Number.isFinite(spend)) return { ok: false, why: 'Can\'t check your tour money right now. Nothing was charged.' };
      if (spend < x.price + fee) return { ok: false, short: true, need: x.price + fee - Math.max(0, spend), reserve: r.rs, why: short(x.price + fee - Math.max(0, spend), r) }; }
    const r = buyHome(c, x.id, opt); if (!r.ok) return r;
    if (fee) { c.bank -= fee; h.log.push({ week: c.circuit ? c.circuit.week : null, what: STY[st].n + ' style', price: fee }); }
    if (firstPick) h.styles = [st]; else if (!h.styles.includes(st)) h.styles.push(st); h.style = st; return Object.assign(r, { style: st, fee, price: x.price + fee }); }   // the first pick IS your style (the shack's classic was never a choice)
  // another style for good (the one-time fee; reserve and tonight's entry kept); then it's free to switch to
  function buyStyle(c, st, opt) { const h = styleState(stateOf(c)); if (!STY[st]) return { ok: false, why: 'No such style' }; if (h.styles.includes(st)) return setStyle(c, st);
    if (!hasStyleArt(h.tier, st)) return { ok: false, why: 'That style isn\'t ready for the ' + HOMES[h.tier].n + ' yet' };
    const fee = styleFee(h.tier), r = reserveOf(c.circuit, opt), spend = bankOf(c) - r.rs; if (!Number.isFinite(spend) || !Number.isFinite(c.bank - fee)) return { ok: false, why: 'Can\'t check your tour money right now. Nothing was charged.' };
    if (spend < fee) return { ok: false, short: true, need: fee - Math.max(0, spend), reserve: r.rs, why: short(fee - Math.max(0, spend), r) };
    c.bank -= fee; h.styles.push(st); h.style = st; h.log.push({ week: c.circuit ? c.circuit.week : null, what: STY[st].n + ' style', price: fee }); return { ok: true, style: st, fee, bank: c.bank }; }
  function setStyle(c, st) { const h = styleState(stateOf(c)); if (!h.styles.includes(st)) return { ok: false, why: 'Buy that style first' }; h.style = st; return { ok: true, style: st, fee: 0, charged: 0, art: hasStyleArt(h.tier, st) }; }
  const setStyleArt = m => { Object.entries(m || {}).forEach(([id, list]) => { STYLE_ART[id] = new Set((list || []).filter(x => STY[x])); }); };
  const API = { HOMES, ITEMS, CATS, fresh, view, buyHome, buyItem, renovate, card, props, preview, art, reserve, reserveOf, champion, useCircuit, STYLES, styles, styleOf, styleFee, buyStyle, setStyle, setStyleArt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_S4FLAG) root.TOPS_HOME = API;   // the page: only with ?s4=1
})(this);
