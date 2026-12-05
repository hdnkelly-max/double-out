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
  const fresh = () => { const h = { tier: 0, items: Object.fromEntries(CATS.map(k => [k, 0])), log: [], rv: 1, repair: {} }; moveIn(h, 0); return h; };   // a new career: the shack arrives rundown
  const stateOf = c => { if (!c.home || typeof c.home !== 'object') c.home = fresh(); const h = c.home; if (!(h.tier >= 0 && h.tier < HOMES.length)) h.tier = 0;
    h.items = Object.assign(Object.fromEntries(CATS.map(k => [k, 0])), h.items || {}); CATS.forEach(k => { const v = h.items[k]; if (!(Number.isInteger(v) && v >= 0 && v < ITEMS[k].length)) h.items[k] = 0; }); h.log = Array.isArray(h.log) ? h.log : [];
    if (!(h.rv >= 1)) { const R = repState(h); if (!R[HOMES[h.tier].id]) { const prog = h.tier > 0 || h.log.length || (Array.isArray(h.owned) && h.owned.length) || Object.keys(h.equipped || {}).length;
      if (prog) R[HOMES[h.tier].id] = { jobs: [], done: [] }; else moveIn(h, h.tier); } h.rv = 1; }   // old saves: the room you have stays as it is
    return h; };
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
  const styleOf = c => { const h = styleState(stateOf(c)); return h.tier > 0 && drawable(h, h.tier, h.style) ? h.style : 'classic'; };   // what the room draws
  function styles(c, forTier) { const h = styleState(stateOf(c)), t = forTier == null ? h.tier : forTier;
    return STYLES.map(x => ({ id: x.id, name: x.n, owned: h.styles.includes(x.id), fee: h.styles.includes(x.id) ? 0 : styleFee(t), art: t > 0 && drawable(h, t, x.id), on: styleOf(c) === x.id && t === h.tier })).filter(x => t > 0 ? x.art : x.id === 'classic'); }
  // the next stage (one stage, one charge); opt.style picks its style: an owned style is free, the FIRST paid stage's pick is free (your
  // first style), any other unowned style adds its fee to the same charge; never offered without art
  function renovate(c, opt) { opt = opt || {}; const h = styleState(stateOf(c)), x = HOMES[h.tier + 1]; if (!x) return { ok: false, why: 'Fully renovated' };
    const t = h.tier + 1, st = opt.style || h.style; if (!STY[st]) return { ok: false, why: 'No such style' }; if (!drawable(h, t, st)) return { ok: false, why: 'That style isn\'t ready for the ' + x.n + ' yet' };
    const firstPick = h.tier === 0 && h.styles.length === 1, fee = h.styles.includes(st) || firstPick ? 0 : styleFee(t);
    if (fee) { const r = reserveOf(c.circuit, opt), spend = bankOf(c) - r.rs; if (!Number.isFinite(spend)) return { ok: false, why: 'Can\'t check your tour money right now. Nothing was charged.' };
      if (spend < x.price + fee) return { ok: false, short: true, need: x.price + fee - Math.max(0, spend), reserve: r.rs, why: short(x.price + fee - Math.max(0, spend), r) }; }
    const r = buyHome(c, x.id, opt); if (!r.ok) return r;
    if (fee) { c.bank -= fee; h.log.push({ week: c.circuit ? c.circuit.week : null, what: STY[st].n + ' style', price: fee }); }
    if (firstPick) h.styles = [st]; else if (!h.styles.includes(st)) h.styles.push(st); h.style = st; moveIn(h, t); return Object.assign(r, { style: st, fee, price: x.price + fee, work: work(h, t) }); }   // the first pick IS your style (the shack's classic was never a choice)
  // another style for good (the one-time fee; reserve and tonight's entry kept); then it's free to switch to
  function buyStyle(c, st, opt) { const h = styleState(stateOf(c)); if (!STY[st]) return { ok: false, why: 'No such style' }; if (h.styles.includes(st)) return setStyle(c, st);
    if (!drawable(h, h.tier, st)) return { ok: false, why: 'That style isn\'t ready for the ' + HOMES[h.tier].n + ' yet' };
    const fee = styleFee(h.tier), r = reserveOf(c.circuit, opt), spend = bankOf(c) - r.rs; if (!Number.isFinite(spend) || !Number.isFinite(c.bank - fee)) return { ok: false, why: 'Can\'t check your tour money right now. Nothing was charged.' };
    if (spend < fee) return { ok: false, short: true, need: fee - Math.max(0, spend), reserve: r.rs, why: short(fee - Math.max(0, spend), r) };
    c.bank -= fee; h.styles.push(st); h.style = st; h.log.push({ week: c.circuit ? c.circuit.week : null, what: STY[st].n + ' style', price: fee }); return { ok: true, style: st, fee, bank: c.bank }; }
  function setStyle(c, st) { const h = styleState(stateOf(c)); if (!h.styles.includes(st)) return { ok: false, why: 'Buy that style first' }; h.style = st; return { ok: true, style: st, fee: 0, charged: 0, art: hasStyleArt(h.tier, st) }; }
  /* MOVE-IN REPAIRS (Hayden via Producer 30 Nov 18:49: 'when you move into a house it's rundown and you can spend money to fix it up';
     wip/s4/house-repairs.md, ChatGPT debate 7.8 -> 9.2 projected). Repair -> Restore -> Personalise, overlapping, never compulsory.
     Each stage arrives with move-in work, lighter as you climb (the Villa is sold as a do-up): Shack 6 jobs, Flat 4, Villa 6, Bungalow 3,
     Lifestyle 2, Beach 2, Mansion none (championship-ready). Each job takes one damage overlay off the stage's clean plate (Director), in six
     AREAS: clutter, walls, floor, ceiling, window, power. Cosmetic only; the reserve and tonight's entry are always kept; nothing here gates
     tonight, renovating or anything you already own (owned items stay on show; damage draws UNDER the kit).
     Physical gates only (buying a NEW item): paint needs the walls, a light needs the power, a rug or an oche needs the floor, and anything
     with a plug (arcade, jukebox, pinball, TV, video wall, neon, fridge) needs the power; the hub offers 'Fix + buy' as one charge.
     Repair state belongs to the STAGE, not the style: a style is only drawn (and offered) on a stage with open jobs when that style's
     overlays cover them (so switching style can never skip a repair). A stage's jobs go live only when Director's Classic overlays for ALL of
     them have landed (setRepairArt); the list is fixed when you move in (art landing later never adds work to a room you live in).
     SAVE: home.repair = { <stageId>: { jobs: [ids at move-in], done: [ids] } }, home.rv = 1. Old saves with any house progress keep their
     current stage as it is (no work); a new career's shack starts rundown; every move after that brings the new stage's work. */
  /* Director's art (dir-s4-art s4/house/slots/damage_jobs.json + DAMAGE.md, r3, which Hayden has seen) is drawn per ART id (dm_*); a
     Career JOB is what the player pays for and can switch off several art pieces (job.art). Producer 19:17 (Hayden: 'outside fixes and
     renovation and customisation options too'): 4-5 inside jobs at EVERY stage (stages 3-4 looked too clean on move-in) and an OUTSIDE set
     (view 'outside', ex_* ids, its own areas) with the shack roughest. The condition line counts both. Career owns prices, areas, order and
     the save; art not drawn yet (new dm_* ids, every ex_* id) keeps that view's jobs off until Director's art for the whole view lands.
     [id, area, name, price, art ids (default [id]), needs]  */
  const IN = {
    shack: [['dm_rubbish', 'clutter', 'Clear out and clean', 10, ['dm_rubbish', 'dm_grime', 'dm_cobweb']], ['dm_window', 'window', 'Fix the broken window', 20],
      ['dm_floor', 'floor', 'Replace broken floorboards', 55], ['dm_roof', 'ceiling', 'Fix the roof leak', 90], ['dm_line', 'walls', 'Line and paint the walls', 115, ['dm_line', 'dm_paint']]],
    flat: [['dm_rubbish', 'clutter', 'Clear out and clean', 10, ['dm_rubbish', 'dm_grime', 'dm_cobweb']], ['dm_ceiling', 'ceiling', 'Fix the ceiling', 150],
      ['dm_floor', 'floor', 'Lift the stained carpet', 240], ['dm_walls', 'walls', 'Patch and paint the walls', 420]],
    villa: [['dm_boxes', 'clutter', 'Unpack the boxes', 25], ['dm_grime', 'clutter', 'Deep clean', 210], ['dm_window', 'window', 'Re-glaze the sash windows', 1100],
      ['dm_floor', 'floor', 'Re-lay the lifted boards', 2900], ['dm_walls', 'walls', 'Patch and paint the walls', 4000]],
    bungalow: [['dm_boxes', 'clutter', 'Unpack the boxes', 60], ['dm_mess', 'clutter', 'Clear the builders’ mess', 535], ['dm_walls', 'walls', 'Touch up the paint', 4300],
      ['dm_power', 'power', 'Fit the light fittings', 7100]],
    lifestyle: [['dm_barn', 'clutter', 'Clear out the barn', 300], ['dm_doors', 'window', 'Rehang the barn doors', 1500], ['dm_floor', 'floor', 'Polish the barn concrete', 12000],
      ['dm_power', 'power', 'Wire the barn', 20000]],
    beach: [['dm_boxes', 'clutter', 'Unpack the boxes', 500], ['dm_sand', 'clutter', 'Sweep out the sand', 2500], ['dm_glass', 'window', 'Fit the sea-view glazing', 20000],
      ['dm_floor', 'floor', 'Lay the oiled hardwood floor', 40000]],
    mansion: [['dm_boxes', 'clutter', 'Unpack the boxes', 800], ['dm_grime', 'clutter', 'Builders’ clean', 4000], ['dm_walls', 'walls', 'Finish the feature walls', 55000],
      ['dm_power', 'power', 'Complete the architectural lighting', 70000]]
  };
  /* OUTSIDE jobs, FINAL (Career 23:50): Director's current manifests (dir-s4-art 571f02dd+, drawn on Career's v2c ids); ex_window/ex_garden retired.
     OUTSIDE jobs on Director's exterior art (dir-s4-art s4/house/exterior/exterior_stage{1..4}.json: a job swaps a region of the
     rundown plate to the bare one). Ids are Director's and Career's both (one list; Producer 20:03: Career's ids are the single source).
     Stage 1 has no rubbish job (the couch and chilly bin go with the repaint). Stages 5-7: Career's, until Director draws them. */
  const OUT = {
    shack: [['ex_lawn', 'lawn', 'Mow the overgrown lawn', 10], ['ex_rubbish', 'yard', 'Clear the yard rubbish', 15], ['ex_path', 'path', 'Relay the path', 30],
      ['ex_fence', 'fence', 'Fix the fence and letterbox', 55], ['ex_paint', 'facade', 'Patch and paint the weatherboards', 75], ['ex_roof', 'roof', 'Fix the roof (tarp off, new iron)', 90]],
    flat: [['ex_rubbish', 'yard', 'Clear the bins and junk', 20], ['ex_path', 'path', 'Fix the front steps', 85], ['ex_fence', 'fence', 'Fix the side gate', 180],
      ['ex_paint', 'facade', 'Scrape and paint the front', 530]],
    villa: [['ex_rubbish', 'yard', 'Clear the yard rubbish', 70], ['ex_lawn', 'lawn', 'Tame the overgrown garden', 170], ['ex_path', 'path', 'Relay the path', 1000],
      ['ex_fence', 'fence', 'Rebuild the picket fence', 2200], ['ex_paint', 'facade', 'Strip the peeling weatherboards', 5100]],
    bungalow: [['ex_lawn', 'lawn', 'Re-sow the patchy lawn', 985], ['ex_path', 'path', 'Finish the path', 1800], ['ex_fence', 'fence', 'Finish the fence', 2950],
      ['ex_paint', 'facade', 'Prep and paint the cladding', 8040]],
    lifestyle: [['ex_lawn', 'lawn', 'Top the paddock', 1200], ['ex_path', 'path', 'Grade the driveway', 10000], ['ex_paint', 'facade', 'Prep the barn cladding', 15000],
      ['ex_fence', 'fence', 'Fix the farm fence', 18000]],
    beach: [['ex_rubbish', 'yard', 'Clear the driftwood', 1000], ['ex_fence', 'fence', 'Fix the dune fence', 16000], ['ex_path', 'path', 'Rebuild the boardwalk', 25000],
      ['ex_paint', 'facade', 'Wash and seal the salt-worn cladding', 35000]],
    mansion: [['ex_lawn', 'lawn', 'Finish the landscaped grounds', 2000], ['ex_fence', 'fence', 'Install the gated entrance', 40000], ['ex_path', 'path', 'Lay the sealed drive', 48000],
      ['ex_paint', 'facade', 'Restore the stone frontage', 60200]]
  };
  const REPAIRS = Object.fromEntries(Object.keys(IN).map(sid => [sid, IN[sid].map(x => [x[0], x[1], x[2], x[3], x[4] || [x[0]], x[5] || null, 'inside']).concat(OUT[sid].map(x => [x[0], x[1], x[2], x[3], x[4] || [x[0]], x[5] || null, 'outside']))]));
  const JOB = {}; Object.entries(REPAIRS).forEach(([sid, L]) => L.forEach(([id, area, n, price, art, needs, view]) => { JOB[sid + '/' + id] = Object.freeze({ id, stage: sid, area, n, price, art: Object.freeze(art.slice()), needs, view }); }));
  const J = (sid, id) => JOB[sid + '/' + id] || null;
  const AREAS = { inside: ['clutter', 'walls', 'floor', 'ceiling', 'window', 'power'], outside: ['yard', 'lawn', 'fence', 'facade', 'path', 'roof', 'window'] };
  const REPLACES = new Set(['ext_fence', 'ext_path']);   // a new fence or path IS the fix: charge the greater, never both (ChatGPT r2)
  const GATE_SLOT = { paint: 'walls', light: 'power', rug: 'floor', oche: 'floor', ext_colour: 'facade', ext_door: 'facade', ext_light: 'facade', ext_porch: 'facade', ext_plants: 'lawn', ext_flag: 'lawn', ext_path: 'path', ext_fence: 'fence', ext_letterbox: 'fence' };   // outside = Director's unlock map
  const PLUG = new Set(['bt_arcade', 'bt_jukebox', 'bt_pinball', 'bt_tv', 'bt_videowall', 'bt_neon', 'bt_fridge']);
  const REPAIR_ART = {}; let ART_KNOWN = false;   // stage id -> style -> Set of job ids with art (Engine: setRepairArt, from Director's manifest)
  const jobsOf = (tier, view) => (REPAIRS[HOMES[tier].id] || []).filter(x => !view || x[6] === view).map(([id]) => id);
  // a job is drawn in a style when every art piece it switches off has landed for that style (outside art is style-free: 'classic')
  const covered = (tier, st, ids) => { const sid = HOMES[tier].id, A = REPAIR_ART[sid] || {}; return ids.every(j => { const x = J(sid, j), set = A[x.view === 'outside' ? 'classic' : st]; return !!set && x.art.every(a => set.has(a)); }); };
  const liveJobs = tier => ['inside', 'outside'].flatMap(v => { const L = jobsOf(tier, v); return L.length && covered(tier, 'classic', L) ? L : []; });   // per view: all of its art, or none of its jobs
  const repState = h => { if (!h.repair || typeof h.repair !== 'object' || Array.isArray(h.repair)) h.repair = {}; return h.repair; };
  function moveIn(h, tier) { const R = repState(h), sid = HOMES[tier].id; R[sid] = ART_KNOWN ? { jobs: liveJobs(tier), done: [] } : { pending: 1, done: [] }; }
  /* CLEARED MESS STAYS CLEARED (Hayden 7:21pm, v5.03: 'the upgrade brought back the rubbish bag, the peeling patches and the boxes I'd already
     cleared, and reset the rundown to 0/8'). Every stage used to start with its whole job list not done, so the same bag came back on the
     next house. Now a job counts as already done in a new stage when it is the same mess the player cleared before: the same job id (the rubbish,
     the boxes, the grime, the floor, the power, every outside job), or any inside surface job (walls, floor, ceiling, window, power) whose surface
     an earlier stage had fixed. Clutter that is a different thing (the builders' mess, the barn, the sand) stays a new job. Read from the earlier
     stages' own done lists, so a save that already upgraded is backfilled on load, and nothing is charged for a carried job. */
  function clearedBefore(h, upto) { const R = repState(h), ids = new Set(), areas = new Set();
    for (let t = 0; t < (upto == null ? h.tier : upto); t++) { const sid = HOMES[t].id, e = R[sid]; if (!e || !Array.isArray(e.done)) continue;
      e.done.forEach(j => { const x = J(sid, j); if (!x) return; ids.add(j); if (x.view === 'inside' && x.area !== 'clutter') areas.add(x.area); }); }
    return { ids, areas }; }
  const carried = (cl, sid, j) => { const x = J(sid, j); return !!x && (cl.ids.has(j) || (x.view === 'inside' && x.area !== 'clutter' && cl.areas.has(x.area))); };
  function repairOf(h) { const R = repState(h), sid = HOMES[h.tier].id; let e = R[sid];
    if (!e || typeof e !== 'object') e = R[sid] = { jobs: [], done: [] };   // a stage reached before repairs existed: nothing to do
    if (e.pending && ART_KNOWN) { e.jobs = liveJobs(h.tier); delete e.pending; }
    e.jobs = Array.isArray(e.jobs) ? [...new Set(e.jobs.filter(j => J(sid, j)))] : []; e.done = Array.isArray(e.done) ? [...new Set(e.done.filter(j => e.jobs.includes(j)))] : [];
    if (!e.pending && h.tier > 0) { e.jobs.forEach(j => { if (!e.done.includes(j) && carried(clearedBefore(h), sid, j)) e.done.push(j); }); }   // cleared mess stays cleared
    return e; }
  const openJobs = (h, tier) => { if (tier !== h.tier) return liveJobs(tier); const e = repairOf(h); return e.pending ? [] : e.jobs.filter(j => !e.done.includes(j)); };
  const sidOf = h => HOMES[h.tier].id;
  const drawable = (h, tier, st) => hasStyleArt(tier, st) && covered(tier, st, openJobs(h, tier).filter(j => J(HOMES[tier].id, j).view === 'inside'));
  const WORDS = ['Rundown', 'Getting there', 'Tidy', 'Done up'];
  function condition(c) { const h = stateOf(c), e = repairOf(h), sid = sidOf(h), total = e.pending ? 0 : e.jobs.length, done = e.pending ? 0 : e.done.length, p = total ? done / total : 1;
    const by = v => { const L = e.pending ? [] : e.jobs.filter(j => J(sid, j).view === v); return { done: L.filter(j => e.done.includes(j)).length, total: L.length }; };
    const word = p >= 1 ? WORDS[3] : done === 0 ? WORDS[0] : p < .5 ? WORDS[1] : WORDS[2];
    return { done, total, pct: Math.round(p * 100), word, inside: by('inside'), outside: by('outside'), line: total ? (p >= 1 ? word : word + ' · ' + done + '/' + total + ' repairs') : null }; }
  const fixedArea = (h, area) => !openJobs(h, h.tier).some(j => J(sidOf(h), j).area === area);
  // the open jobs a NEW purchase of this item (catalogue id + slot) waits on, in order (a job's 'needs' first); null when none.
  // Physical gates only; owned items are never gated. A paint colour bought on an unpainted stage IS the paint job (no second charge).
  function gateOf(c, id, slot) { const h = stateOf(c), sid = sidOf(h), area = PLUG.has(id) ? 'power' : GATE_SLOT[slot]; if (!area) return null;
    let L = openJobs(h, h.tier).map(j => J(sid, j)).filter(x => x.area === area); if (!L.length) return null;
    const paintJob = slot === 'paint' ? L.find(x => x.id === 'dm_paint') : null; if (paintJob) L = L.filter(x => x !== paintJob);
    L.sort((a, b) => (a.id === b.needs ? -1 : b.id === a.needs ? 1 : 0)); if (!L.length) return { id: null, jobs: [], n: null, price: 0, paints: paintJob.id };
    return { id: L[0].id, jobs: L.map(x => x.id), area, n: L.map(x => x.n).join(' and ').replace(/^(.)/, m => m.toUpperCase()), price: L.reduce((s, x) => s + x.price, 0), paints: paintJob ? paintJob.id : null, replaces: REPLACES.has(slot) }; }
  const blockedBy = (e, x) => x.needs && e.jobs.includes(x.needs) && !e.done.includes(x.needs) ? x.needs : null;
  // the Repairs tab: this stage's jobs, cheapest first, with their state; nothing when the stage has no work
  function repairs(c, opt) { const h = stateOf(c), e = repairOf(h), sid = sidOf(h), r = reserveOf(c.circuit, opt), spend = r.ok && Number.isFinite(r.rs) ? bankOf(c) - r.rs : -Infinity;
    if (e.pending) return []; const vw = opt && opt.view === 'ext' ? 'outside' : opt && opt.view === 'int' ? 'inside' : opt && opt.view; return e.jobs.map(j => J(sid, j)).filter(x => !vw || x.view === vw).sort((a, b) => a.price - b.price).map(x => { const d = e.done.includes(x.id), nb = !d && blockedBy(e, x);
      return { id: x.id, view: x.view, area: x.area, art: x.art.slice(), n: x.n, price: x.price, done: d, voucher: !d && !nb && voucherFits(h, x), needs: nb || null, canBuy: !d && !nb && spend >= x.price,
        why: d ? null : nb ? J(sid, nb).n + ' first' : !r.ok ? 'Can\'t check your tour money right now' : spend < x.price ? short(x.price - Math.max(0, spend), r) : null }; }); }
  function markDone(c, h, e, x) { e.done.push(x.id); const wk = c.circuit ? c.circuit.week : null;
    if (e.done.length === e.jobs.length) { h.log.push({ week: wk, what: HOMES[h.tier].n + ' done up', price: 0, doneUp: HOMES[h.tier].id }); return true; } return false; }
  // one job, one charge (reserve + tonight kept; a job's 'needs' must be done first); 'done up' goes in the house log once (Engine: stamp + before/after)
  function repair(c, id, opt) { const h = stateOf(c), e = repairOf(h), x = J(sidOf(h), id); if (!x) return { ok: false, why: 'No such job' };
    if (e.pending || !e.jobs.includes(id)) return { ok: false, why: 'Nothing to fix there' }; if (e.done.includes(id)) return { ok: true, already: true, charged: 0 };
    const nb = blockedBy(e, x); if (nb) return { ok: false, needs: nb, why: J(sidOf(h), nb).n + ' first' };
    const r = reserveOf(c.circuit, opt), spend = bankOf(c) - r.rs; if (!r.ok || !Number.isFinite(spend)) return { ok: false, why: 'Can\'t check your tour money right now. Nothing was charged.' };
    if (spend < x.price) return { ok: false, short: true, need: x.price - Math.max(0, spend), reserve: r.rs, why: short(x.price - Math.max(0, spend), r) };
    c.bank -= x.price; h.log.push({ week: c.circuit ? c.circuit.week : null, what: x.n, price: x.price, repair: id }); const up = markDone(c, h, e, x);
    return { ok: true, charged: x.price, job: id, area: x.area, doneUp: up, bank: c.bank, condition: condition(c) }; }
  // the catalogue's 'a paint colour is the paint job' (tc/homeitems.js calls this after charging for the colour): no extra charge
  // a job resolved without its own charge (a new paint colour on unpainted walls; a new fence or path replacing the broken one)
  function resolve(c, id) { const h = stateOf(c), e = repairOf(h), x = J(sidOf(h), id); if (!x || !e.jobs.includes(id) || e.done.includes(id) || blockedBy(e, x)) return false; return markDone(c, h, e, x) || true; }
  // the move-in work the next stage brings (the Renovation card shows it next to the price, so the $60 flat is honest)
  function work(h, tier) { const sid = HOMES[tier].id; let ids; if (tier === h.tier) { const e = repairOf(h); ids = e.jobs.filter(j => !e.done.includes(j)); } else { const cl = clearedBefore(h, tier); ids = liveJobs(tier).filter(j => !carried(cl, sid, j)); }   // the work a move brings: what is still to do, never mess already cleared
    return { jobs: ids.length, total: ids.reduce((s, j) => s + J(sid, j).price, 0) }; }
  const nextWork = c => { const h = stateOf(c); return h.tier + 1 < HOMES.length ? work(h, h.tier + 1) : null; };
  /* WORKING BEE VOUCHERS (tc/levelrewards.js, Hayden 19:42 'level ups more exciting'): every 5k+4 level your mates do one QUICK repair
     job free. Only a job at or under the stage's quick-win cap, so the big jobs stay a real money sink. Held up to 3 (home.vouchers). */
  const VOUCHER_CAP = { shack: 25, flat: 100, villa: 210, bungalow: 1000, lifestyle: 1500, beach: 2500, mansion: 4000 };
  const vouchersOf = h => { const n = h.vouchers; return Number.isInteger(n) && n > 0 ? Math.min(n, 9) : 0; };
  function grantVoucher(c, max) { const h = stateOf(c), n = vouchersOf(h); if (n >= (max || 3)) return { ok: false, held: n }; h.vouchers = n + 1; return { ok: true, held: h.vouchers }; }
  const voucherFits = (h, x) => vouchersOf(h) > 0 && x.price <= (VOUCHER_CAP[sidOf(h)] || 0);
  function useVoucher(c, id) { const h = stateOf(c), e = repairOf(h), x = J(sidOf(h), id); if (!x || e.pending || !e.jobs.includes(id) || e.done.includes(id)) return { ok: false, why: 'Nothing to fix there' };
    if (blockedBy(e, x)) return { ok: false, why: J(sidOf(h), x.needs).n + ' first' }; if (!vouchersOf(h)) return { ok: false, why: 'No working bee to use' };
    if (x.price > (VOUCHER_CAP[sidOf(h)] || 0)) return { ok: false, why: 'Too big a job for the mates (up to ' + money(VOUCHER_CAP[sidOf(h)] || 0) + ')' };
    h.vouchers = vouchersOf(h) - 1; h.log.push({ week: c.circuit ? c.circuit.week : null, what: x.n + ' (working bee)', price: 0, repair: id, voucher: 1 }); const up = markDone(c, h, e, x);
    return { ok: true, charged: 0, job: id, doneUp: up, held: h.vouchers, condition: condition(c) }; }
  const vouchers = c => { const h = stateOf(c); return { held: vouchersOf(h), cap: VOUCHER_CAP[sidOf(h)] || 0 }; };
  // cash a working bee in for this level band's bonus (the player's choice; tc/levelrewards.js passes the amount)
  function cashVoucher(c, amount) { const h = stateOf(c); if (!vouchersOf(h)) return { ok: false, why: 'No working bee to cash in' }; const v = Math.max(0, Math.round(+amount || 0));
    h.vouchers = vouchersOf(h) - 1; c.bank += v; h.log.push({ week: c.circuit ? c.circuit.week : null, what: 'Working bee cashed in', price: -v, voucher: -1 }); return { ok: true, paid: v, held: h.vouchers, bank: c.bank }; }
  // Engine: which jobs have art, per stage and style ({ shack: { classic: ['dm_rubbish', ...], modern: [...] } }), from Director's manifest
  const setRepairArt = (m, opt) => { ART_KNOWN = true; const merge = !!(opt && opt.merge); Object.entries(m || {}).forEach(([sid, by]) => { if (!merge || !REPAIR_ART[sid]) REPAIR_ART[sid] = {}; Object.entries(by || {}).forEach(([st, L]) => { if (STY[st]) REPAIR_ART[sid][st] = new Set((merge && REPAIR_ART[sid][st] ? [...REPAIR_ART[sid][st]] : []).concat((L || []).filter(a => typeof a === 'string').flatMap(a => { const j = J(sid, a); return j ? [a].concat(j.art) : [a]; }))); }); }); };   // opt.merge: add to what's there (two callers: Engine's hub, Career's outside view)   // art ids (Director's dm_* / ex_*); a JOB id stands for all of its art (Engine passes job ids)
  const setStyleArt = m => { Object.entries(m || {}).forEach(([id, list]) => { STYLE_ART[id] = new Set((list || []).filter(x => STY[x])); }); };
  /* RENOVATION PRICES (Hayden 1 Dec): the 3 structural steps per house (1 wider room, 2 bigger window + raised ceiling, 3 extension) cost a
     multiple of that house's whole repair phase (inside + outside), so they scale with the tier and repairs stay the cheapest phase. Prices only:
     the flow and plates are Engine's and Director's. RENO_SCALE is the one knob. */
  const RENO_MULT = [1.05, 1.5, 2.0], RENO_SCALE = 1;
  const renoRound = x => { const st = x < 1000 ? 10 : x < 5000 ? 50 : x < 20000 ? 250 : x < 100000 ? 500 : 2500; return Math.round(x / st) * st; };
  const repairTotal = sid => [IN[sid], OUT[sid]].reduce((a, L) => a + (L || []).reduce((b, j) => b + (j[3] || 0), 0), 0);
  function renoPrices(tier) { const x = HOMES[tier]; if (!x) return null; const r = repairTotal(x.id); return RENO_MULT.map(m => renoRound(r * m * RENO_SCALE)); }
  /* NEW HOMES (Hayden 5 Dec: Shed, Penthouse, Lodge; wip doc 101). A PICK, not a stage: c.home.alt = 'shed' | 'penthouse' | 'lodge' | null. It only
     chooses which painted room the hub draws (behind the hub's ?homenew flag); it never touches tier, items, prices, repairs or the bank, so the
     Shack-to-Mansion ladder and every save stay as they were. Free for now (cosmetic); a bad value reads as null. */
  const NEWHOMES = ['shed', 'penthouse', 'lodge'];
  const altOf = c => { const h = c && c.home && typeof c.home === 'object' ? c.home : null; return h && NEWHOMES.indexOf(h.alt) >= 0 ? h.alt : null; };
  function setAlt(c, id) { if (id != null && NEWHOMES.indexOf(id) < 0) return { ok: false, why: 'No such home' }; const h = stateOf(c); if (id == null) delete h.alt; else h.alt = id; return { ok: true, alt: id == null ? null : id }; }
  const API = { NEWHOMES, altOf, setAlt, HOMES, ITEMS, CATS, fresh, view, buyHome, buyItem, renovate, card, props, preview, art, reserve, reserveOf, champion, useCircuit, STYLES, styles, styleOf, styleFee, buyStyle, setStyle, setStyleArt,
    REPAIRS, JOB, renoPrices, repairTotal, RENO_MULT, repairs, repair, resolve, grantVoucher, useVoucher, cashVoucher, vouchers, VOUCHER_CAP, paintDone: (c, id) => resolve(c, id), condition, AREAS, gateOf, nextWork, setRepairArt, fixedArea: (c, a) => fixedArea(stateOf(c), a) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_S4FLAG) root.TOPS_HOME = API;   // the page: only with ?s4=1
})(this);
