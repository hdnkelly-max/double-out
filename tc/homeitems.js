/* TOPS Season 4 · HOUSE ITEMS (Career; Hayden via Producer 30 Nov 11:46). The catalogue of small upgrades inside the one house: GAME DATA,
   never in the save. 10 categories, each with an included default and paid alternatives, one fixed overlay slot per category.
   Rules (agreed with ChatGPT): cosmetic only (nothing here is read by the throw, the timing window, opponents or any chance); bought once,
   owned forever; re-equipping is free; items carry across the 7 renovation stages; some need a house stage (never a career level); nothing
   resets. Prices are fixed per item (no inflation by level), set against the spending bands of the pacing harness:
     Pub $10-60 · Club $50-250 · Opens $150-750 · DPNZ $500-3k · Trans-Tasman $1.5-8k · Tour Card $5-25k · Palace $15-100k
   Every purchase keeps Career's tour-money reserve (tc/home.js reserveOf: two cheapest trips, and tonight's entry when the hub passes it),
   so an item never blocks tonight.
   Items without art yet (art: false) stay hidden in the shop; Engine flips art: true as Director's overlays land (asset paths are fixed now).
   SAVE (career().home, alongside tc/home.js's ladder): { stage, tier, items, log, owned: [ids], equipped: { slot: id } }. stage mirrors tier
   (the renovation stage). Migration-safe: an old home gets owned [] and the defaults equipped; unknown ids are kept but never shown/equipped. */
(function (root) {
  'use strict';
  const A = id => 's4/home/items/' + id + '.webp';
  // [id, name, price, minStage, art]   minStage: 0 shack, 1 flat, 2 villa, 3 bungalow, 4 lifestyle, 5 beach, 6 mansion (the renovation stages)
  const CATS = [
    { cat: 'dartboard', n: 'Dartboard', slot: 'board', items: [
      ['db_pub', 'Club board, a bit tired', 0, 0], ['db_fresh', 'Fresh bristle board', 25, 0], ['db_blade', 'Thin-wire match board', 120, 1], ['db_pro', 'Pro tournament board', 450, 2],
      ['db_stage', 'Stage board, sponsor ring', 2200, 3], ['db_gold', 'Gold-ring champion board', 18000, 5] ] },
    { cat: 'surround', n: 'Surround', slot: 'surround', items: [
      ['su_none', 'Bare wall', 0, 0], ['su_foam', 'Black foam ring', 15, 0], ['su_red', 'Red pro surround', 60, 0], ['su_cabinet', 'Timber cabinet', 240, 1],
      ['su_led', 'LED ring surround', 900, 2], ['su_carbon', 'Carbon tour surround', 6500, 4] ] },
    { cat: 'oche', n: 'Oche', slot: 'oche', items: [
      ['oc_tape', 'Gaffer-tape line', 0, 0], ['oc_mat', 'Rubber throw mat', 35, 0], ['oc_raised', 'Raised oche bar', 160, 1], ['oc_carpet', 'Tournament carpet', 700, 2],
      ['oc_lit', 'Lit oche strip', 3200, 3], ['oc_stage', 'Stage oche with walk-on runner', 25000, 5] ] },
    { cat: 'lighting', n: 'Lighting', slot: 'light', items: [
      ['li_bulb', 'Bare bulb', 0, 0], ['li_clamp', 'Clamp lamp', 20, 0], ['li_strip', 'Warm LED strip', 90, 1], ['li_arm', 'Pro arm lights', 520, 2],
      ['li_halo', 'Shadow-free halo', 2600, 3], ['li_truss', 'Stage lighting truss', 30000, 5] ] },
    { cat: 'paint', n: 'Paint', slot: 'walls', items: [
      ['pa_bare', 'As it came', 0, 0], ['pa_white', 'Fresh white', 30, 0], ['pa_green', 'Club green', 55, 0], ['pa_navy', 'Deep navy', 200, 1],
      ['pa_panel', 'Timber panelling', 1400, 3], ['pa_brick', 'Exposed brick', 4800, 4], ['pa_black', 'Matte black, gold trim', 45000, 6] ] },
    { cat: 'plants', n: 'Plants', slot: 'plant', items: [
      ['pl_none', 'No plants', 0, 0], ['pl_cactus', 'A cactus', 10, 0], ['pl_pothos', 'Hanging pothos', 40, 0], ['pl_fern', 'Kiwi fern', 150, 1],
      ['pl_monstera', 'Big monstera', 600, 2], ['pl_nikau', 'Potted nīkau palm', 5000, 4] ] },
    { cat: 'rug', n: 'Rug', slot: 'floor', items: [
      ['ru_bare', 'Bare boards', 0, 0], ['ru_mat', 'Door mat', 12, 0], ['ru_stripe', 'Striped rug', 70, 1], ['ru_wool', 'Wool rug', 350, 2],
      ['ru_flag', 'NZ flag rug', 1800, 3], ['ru_crest', 'Custom crest rug', 15000, 5] ] },
    { cat: 'frames', n: 'Card frames', slot: 'cards', items: [
      ['fr_pins', 'Drawing pins', 0, 0], ['fr_clip', 'Clip frames', 20, 0], ['fr_black', 'Black frames', 110, 1], ['fr_oak', 'Oak frames', 480, 2],
      ['fr_gold', 'Gilt frames', 2900, 3], ['fr_case', 'Museum case, lit', 20000, 5] ] },
    { cat: 'trophy', n: 'Trophy display', slot: 'shelf', items: [
      ['tr_plank', 'A plank shelf', 0, 0], ['tr_shelf', 'Wall shelf', 45, 0], ['tr_rack', 'Three-tier rack', 230, 1], ['tr_glass', 'Glass cabinet, lit', 1500, 3],
      ['tr_wall', 'Trophy wall', 7500, 4], ['tr_hall', 'Trophy hall plinths', 60000, 6] ] },
    { cat: 'walldeco', n: 'Wall deco', slot: 'deco', items: [
      ['wd_none', 'Nothing up', 0, 0], ['wd_poster', 'Gig poster', 15, 0], ['wd_scarf', 'Club scarf', 50, 0], ['wd_neon', 'Neon "180" sign', 300, 1],
      ['wd_shirt', 'Signed shirt, framed', 1200, 3], ['wd_mural', 'Darts mural', 9000, 4], ['wd_chandelier', 'Darts chandelier', 100000, 6] ] }
  ];
  const ITEMS = [], BY = {}, DEFAULT = {}, SLOTS = {};
  CATS.forEach(C => { SLOTS[C.cat] = C.slot; C.items.forEach(([id, n, price, minStage, art], i) => { const x = Object.freeze({ id, cat: C.cat, n, price, minStage, slot: C.slot, asset: A(id), included: price === 0, art: art === true });
    ITEMS.push(x); BY[id] = x; if (i === 0) DEFAULT[C.slot] = id; }); });
  const ART = new Set();   // ids whose overlay has landed (Engine: TOPS_HOMEITEMS.setArt([...]) or art: true in the data)
  const hasArt = x => x.included || x.art || ART.has(x.id);
  let HOME = null; const useHome = H => { HOME = H; return API; };
  const H = () => HOME || root.TOPS_HOME;
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  // the save part: normalised in place (old saves, other devices, hand edits): owned = unique strings; equipped = owned or the default
  function stateOf(c) { if (!c.home || typeof c.home !== 'object') c.home = {}; const h = c.home;
    const t = Number.isInteger(h.tier) && h.tier >= 0 && h.tier <= 6 ? h.tier : (Number.isInteger(h.stage) && h.stage >= 0 && h.stage <= 6 ? h.stage : 0); h.tier = t; h.stage = t;
    h.owned = Array.isArray(h.owned) ? [...new Set(h.owned.filter(x => typeof x === 'string' && x.length < 40))] : [];
    const eq = h.equipped && typeof h.equipped === 'object' && !Array.isArray(h.equipped) ? h.equipped : {}; h.equipped = {};
    Object.values(SLOTS).forEach(s => { const id = eq[s], x = BY[id]; h.equipped[s] = x && x.slot === s && (x.included || h.owned.includes(id)) ? id : DEFAULT[s]; });
    if (!Array.isArray(h.log)) h.log = []; return h; }
  const owns = (h, x) => x.included || h.owned.includes(x.id);
  // buy: once, forever; equips it; keeps the tour reserve (and tonight's entry: opt.tonight from the house hub). A second tap on an item you
  // own charges nothing (it equips). Never by career level, only by house stage.
  function buy(c, id, opt) { const h = stateOf(c), x = BY[id]; if (!x) return { ok: false, why: 'No such item' };
    if (owns(h, x)) { h.equipped[x.slot] = x.id; return { ok: true, already: true, charged: 0, equipped: x.id }; }
    if (!hasArt(x) && !(opt && opt.any)) return { ok: false, why: 'Not in the shop yet' };
    if (x.minStage > h.tier) return { ok: false, stage: true, why: 'Needs the house at stage ' + (x.minStage + 1) + ' of 7' };
    const r = H() && H().reserveOf ? H().reserveOf(c.circuit, opt) : { rs: 0, for: 'trips' }, spend = Math.floor(c.bank || 0) - r.rs;
    if (spend < x.price) return { ok: false, short: true, need: x.price - Math.max(0, spend), reserve: r.rs, why: 'You need ' + money(x.price - Math.max(0, spend)) + ' more. ' + money(r.rs) + (r.for === 'tonight' ? ' stays for tonight’s entry' : ' stays for your next two trips') };
    c.bank -= x.price; h.owned.push(x.id); h.equipped[x.slot] = x.id; h.log.push({ week: c.circuit ? c.circuit.week : null, what: x.n, price: x.price, item: x.id });
    return { ok: true, charged: x.price, equipped: x.id, bank: c.bank }; }
  // equip: free, any owned item (or the included one); put back the default with the slot's default id
  function equip(c, id) { const h = stateOf(c), x = BY[id]; if (!x) return { ok: false, why: 'No such item' }; if (!owns(h, x)) return { ok: false, why: 'Buy it first' };
    h.equipped[x.slot] = x.id; return { ok: true, equipped: x.id }; }
  // what the Customise sheet shows: per category, the items with art (all with opt.all), each with its state and why it can't be bought
  function view(c, opt) { const h = stateOf(c), r = H() && H().reserveOf ? H().reserveOf(c.circuit, opt) : { rs: 0 }, spend = Math.max(0, Math.floor(c.bank || 0) - r.rs);
    return { stage: h.tier, spendable: spend, reserve: r.rs, cats: CATS.map(C => ({ cat: C.cat, n: C.n, slot: C.slot, equipped: h.equipped[C.slot],
      items: C.items.map(([id]) => BY[id]).filter(x => (opt && opt.all) || hasArt(x)).map(x => { const o = owns(h, x);
        return { id: x.id, n: x.n, price: x.price, minStage: x.minStage, asset: x.asset, state: h.equipped[x.slot] === x.id ? 'equipped' : o ? 'owned' : x.minStage > h.tier ? 'locked' : 'shop',
          canBuy: !o && x.minStage <= h.tier && spend >= x.price, why: o ? null : x.minStage > h.tier ? 'Needs stage ' + (x.minStage + 1) + ' of 7' : spend < x.price ? 'You need ' + money(x.price - spend) + ' more' : null }; }) })) }; }
  // what the renderer draws: slot -> asset of the equipped item (the default when nothing else)
  const scene = c => { const h = stateOf(c); return Object.fromEntries(Object.entries(h.equipped).map(([s, id]) => [s, BY[id].asset])); };
  const API = { CATS: CATS.map(C => C.cat), SLOTS, ITEMS, BY, DEFAULT, stateOf, buy, equip, view, scene, setArt: ids => { (ids || []).forEach(i => ART.add(i)); return ART.size; }, hasArt: id => !!BY[id] && hasArt(BY[id]), useHome };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_S4FLAG) root.TOPS_HOMEITEMS = API;
})(this);
