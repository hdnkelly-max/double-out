/* TOPS Season 4 · HOUSE ITEMS (Career; Hayden via Producer 30 Nov 11:46). The catalogue of small upgrades inside the one house: GAME DATA,
   never in the save. 10 categories in 11 slots (Engine's kit slots; plants have a floor and a shelf slot), each slot with an included default and paid alternatives (74 items: the 10 at $60-150 in the shack/flat added 30 Nov, Producer), one fixed overlay slot per category.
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
  const A = id => (/^sp_/.test(id) ? 's4items/' : 's4/home/items/') + id + '.webp';   /* release only publishes s3/ and assets/: the sponsor sprites ship in s3/town/art/home/s4items, and the room draws s3/town/art/home/ + asset (Q&D) */
  // [id, name, price, minStage, art]   minStage: 0 shack, 1 flat, 2 villa, 3 bungalow, 4 lifestyle, 5 beach, 6 mansion (the renovation stages)
  const CATS = [
    { cat: 'dartboard', n: 'Dartboard', slot: 'board', items: [
      ['db_pub', 'Club board, a bit tired', 0, 0], ['db_fresh', 'Fresh bristle board', 25, 0], ['db_ring', 'Board with a number ring', 75, 0], ['db_blade', 'Thin-wire match board', 120, 1], ['db_pro', 'Pro tournament board', 220, 1],
      ['db_stage', 'Stage board, sponsor ring', 2200, 3], ['db_gold', 'Gold-ring champion board', 4000, 4] ] },
    { cat: 'surround', n: 'Surround', slot: 'surround', items: [
      ['su_none', 'Bare wall', 0, 0], ['su_foam', 'Black foam ring', 15, 0], ['su_red', 'Red pro surround', 60, 0], ['su_cork', 'Cork surround', 95, 1], ['su_cabinet', 'Timber cabinet', 180, 1],
      ['su_led', 'LED ring surround', 900, 2], ['su_carbon', 'Carbon tour surround', 1200, 3] ] },
    { cat: 'oche', n: 'Oche', slot: 'oche', items: [
      ['oc_tape', 'Gaffer-tape line', 0, 0], ['oc_mat', 'Rubber throw mat', 35, 0], ['oc_brass', 'Brass oche strip', 60, 0], ['oc_raised', 'Raised oche bar', 160, 1], ['oc_carpet', 'Tournament carpet', 700, 2],
      ['oc_lit', 'Lit oche strip', 3200, 3],
      ['bt_stage', 'Pro stage oche with lights', 52500, 5, false, 'statement'], ['bt_champstage', 'Private championship stage', 90000, 6, false, 'statement'] ] },   // oc_stage retired unsold (never reuse the id)
    { cat: 'lighting', n: 'Lighting', slot: 'light', items: [
      ['li_bulb', 'Bare bulb', 0, 0], ['li_clamp', 'Clamp lamp', 20, 0], ['li_lamp', 'Standard lamp', 65, 0], ['li_strip', 'Warm LED strip', 90, 1], ['li_arm', 'Pro arm lights', 520, 2],
      ['li_halo', 'Shadow-free halo', 1100, 3], ['li_truss', 'Stage lighting truss', 30000, 5] ] },
    { cat: 'paint', n: 'Paint', slot: 'paint', items: [
      ['pa_bare', 'As it came', 0, 0], ['pa_white', 'Fresh white', 30, 0], ['pa_green', 'Club green', 55, 0], ['pa_feature', 'Feature wall', 120, 1], ['pa_navy', 'Deep navy', 90, 1],
      ['pa_panel', 'Timber panelling', 1400, 3], ['pa_brick', 'Exposed brick', 4800, 4], ['pa_black', 'Matte black, gold trim', 45000, 6] ] },
    { cat: 'plants', n: 'Plants', slot: 'plant_floor', items: [
      ['pl_none', 'No floor plant', 0, 0], ['pl_noshelf', 'No shelf plant', 0, 0, false, 'default', 'plant_shelf'], ['pl_cactus', 'A cactus', 10, 0, false, null, 'plant_shelf'], ['pl_pothos', 'Hanging pothos', 40, 0, false, null, 'plant_shelf'], ['pl_succ', 'Succulent shelf', 70, 0, false, null, 'plant_shelf'], ['pl_fern', 'Kiwi fern', 90, 1, false, null, 'plant_shelf'],
      ['pl_monstera', 'Big monstera', 150, 1], ['pl_nikau', 'Potted nīkau palm', 600, 3] ] },
    { cat: 'rug', n: 'Rug', slot: 'rug', items: [
      ['ru_bare', 'Bare boards', 0, 0], ['ru_mat', 'Door mat', 12, 0], ['ru_stripe', 'Striped rug', 70, 1], ['ru_jute', 'Jute rug', 140, 1], ['ru_wool', 'Wool rug', 350, 2],
      ['ru_flag', 'NZ flag rug', 800, 3], ['ru_crest', 'Custom crest rug', 3500, 4] ] },
    { cat: 'frames', n: 'Card frames', slot: 'cards', items: [
      ['fr_pins', 'Drawing pins', 0, 0], ['fr_clip', 'Clip frames', 20, 0], ['fr_cork', 'Corkboard', 60, 0], ['fr_black', 'Black frames', 110, 1], ['fr_oak', 'Oak frames', 480, 2],
      ['fr_gold', 'Gilt frames', 900, 3], ['fr_case', 'Museum case, lit', 5000, 5] ] },
    { cat: 'trophy', n: 'Trophy display', slot: 'trophy', items: [
      ['tr_plank', 'A plank shelf', 0, 0], ['tr_shelf', 'Wall shelf', 45, 0], ['tr_crate', 'Milk-crate stack', 85, 0], ['tr_rack', 'Three-tier rack', 160, 1], ['tr_glass', 'Glass cabinet, lit', 1500, 2],
      ['tr_wall', 'Trophy wall', 7500, 4], ['bt_cabinet', 'Floor-to-ceiling trophy cabinet', 18000, 4, false, 'statement'], ['tr_hall', 'Trophy hall plinths (comes with the mansion)', 0, 6], ['sp_possum', 'Possum paint shelf', 0, 0, true, 'reward'], ['sp_fatwallet', 'Fat Wallet gold cabinet', 0, 0, true, 'reward'] ] },
    /* STATEMENT PIECES (Hayden's 4.56 playtest: 'some upgrades are small and aren't exciting'; wip/s4/house-bigticket-styles.md): two new
       floor slots that grow with the house (entertainment from the Flat, furniture from the Villa; the beer fridge fits the Flat's back
       corner), priced at 3-6 good nights at the level a player usually has when the stage opens. Hidden until Director's art lands. */
    { cat: 'entertainment', n: 'Entertainment', slot: 'entertainment', items: [
      ['en_none', 'Nothing here', 0, 0], ['bt_arcade', 'Arcade cabinet', 300, 1, false, 'statement'], ['bt_jukebox', 'Jukebox', 1200, 2, false, 'statement'], ['bt_pool', 'Pool table', 1800, 2, false, 'statement'],
      ['bt_pinball', 'Pinball machine', 3000, 3, false, 'statement'], ['sp_hokey', 'Hokey Pokey hot tub', 0, 0, true, 'reward'] ] },
    { cat: 'furniture', n: 'Furniture', slot: 'furniture', items: [
      ['fu_none', 'Nothing here', 0, 0], ['bt_fridge', 'Beer fridge', 200, 1, false, 'statement'], ['bt_couch', 'Leather couch', 900, 2, false, 'statement'], ['bt_bar', 'Home bar with taps', 15000, 4, false, 'statement'], ['sp_goldenfry', 'Golden Fry beer fridge', 0, 0, true, 'reward'] ] },
    { cat: 'walldeco', n: 'Wall deco', slot: 'deco', items: [
      ['wd_none', 'Nothing up', 0, 0], ['wd_poster', 'Gig poster', 15, 0], ['wd_scarf', 'Club scarf', 50, 0], ['wd_clock', 'Pub clock', 130, 1], ['wd_neon', 'Neon "180" sign', 180, 1],
      ['wd_shirt', 'Signed shirt, framed', 1200, 2], ['wd_mural', 'Darts mural', 9000, 4], ['wd_chandelier', 'Darts chandelier', 25000, 6], ['bt_tv', 'Big TV showing darts', 2250, 3, false, 'statement'], ['bt_neon', 'Neon wall', 1350, 3, false, 'statement'], ['bt_videowall', 'Video wall', 33000, 5, false, 'statement'], ['sp_shank', 'Shank & Sons workshop board', 0, 0, true, 'reward'], ['sp_loosescrew', 'Loose Screw board surround', 0, 0, true, 'reward'], ['wd_setcard', 'Gold-framed set card (complete Home Sweet Home)', 0, 0, false, 'reward'] ] },
    /* OUTSIDE (Producer 19:17, Hayden: 'outside fixes and renovation and customisation options too'): view 'outside', 9 slots on
       Director's exterior art (dir-s4-art s4/house/exterior: lib/*.webp sprites, paints and path finishes; XKIT below). The first item of
       each slot is the stage's own look (Director's per-stage defaults). A slot is drawn once its outside job is done (gates in
       tc/home.js = Director's unlock map). Prices by impact like inside; the statement pieces (art: false) wait for Director's art. */
    { cat: 'ext_colour', n: 'House colour', slot: 'ext_colour', view: 'outside', items: [
      ['xc_asis', 'As it came', 0, 0], ['xc_cream', 'Cream', 40, 0], ['xc_sage', 'Heritage sage', 60, 0], ['xc_duck', 'Duck egg', 90, 1], ['xc_navy', 'Deep navy', 150, 2],
      ['xc_terra', 'Terracotta', 250, 2], ['xc_charcoal', 'Charcoal', 600, 3] ] },
    { cat: 'ext_door', n: 'Front door', slot: 'ext_door', view: 'outside', items: [
      ['xd_asis', 'The old door', 0, 0], ['xd_red', 'Red door', 20, 0], ['xd_timber', 'Timber door', 60, 0], ['xd_white', 'White villa door', 120, 1], ['xd_black', 'Black door', 500, 3], ['xd_dart', 'Door with a dartboard knocker', 300, 2], ['xd_pivot', 'Glass pivot door', 2500, 4] ] },
    { cat: 'ext_fence', n: 'Fence and gate', slot: 'ext_fence', view: 'outside', items: [
      ['xf_asis', 'The old fence', 0, 0], ['xf_wire', 'Post-and-wire fence', 30, 0], ['xf_rail', 'Post-and-rail fence', 40, 0], ['xf_picket', 'White picket fence', 80, 1], ['xf_paling', 'Paling fence', 70, 1],
      ['xf_slat', 'Horizontal slat fence', 700, 3], ['xf_brick', 'Brick wall and gate', 1500, 4], ['xf_alu', 'Aluminium fence and gate', 2500, 4], ['xf_gates', 'Electric gates', 22500, 5, false, 'statement'] ] },
    { cat: 'ext_letterbox', n: 'Letterbox', slot: 'ext_letterbox', view: 'outside', items: [
      ['xl_asis', 'Nail-on tin box', 0, 0], ['xl_rustic', 'Rustic letterbox', 10, 0], ['xl_drum', 'Paint-tin letterbox', 10, 0], ['xl_dart', 'Dartboard letterbox', 50, 1], ['xl_classic', 'Classic letterbox', 50, 1], ['xl_modern', 'Modern letterbox', 150, 2], ['xl_brick', 'Brick pillar letterbox', 500, 3] ] },
    { cat: 'ext_plants', n: 'Garden', slot: 'ext_plants', view: 'outside', items: [
      ['xg_asis', 'Bare beds', 0, 0], ['xg_succulent', 'Succulents', 20, 0], ['xg_natives', 'Native grasses and flax', 40, 0], ['xg_vege', 'Vege patch', 40, 0], ['xg_lawn', 'Striped lawn', 250, 2], ['xg_pohutu', 'Pōhutukawa trees', 600, 3], ['xg_cottage', 'Cottage garden', 250, 2],
      ['xg_buxus', 'Clipped buxus', 600, 3], ['xg_nikau', 'Nīkau palm garden', 3000, 4, false, 'statement'] ] },
    { cat: 'ext_path', n: 'Path', slot: 'ext_path', view: 'outside', items: [
      ['xp_asis', 'Plain concrete', 0, 0], ['xp_gravel', 'Gravel path', 25, 0], ['xp_brick', 'Brick path', 50, 0], ['xp_board', 'Timber boardwalk', 500, 3], ['xp_charcoal', 'Charcoal pavers', 300, 2], ['xp_sandstone', 'Sandstone path', 900, 3],
      ['xp_stone', 'Stone path, lit edges', 7500, 5, false, 'statement'] ] },
    { cat: 'ext_porch', n: 'Porch', slot: 'ext_porch', view: 'outside', items: [
      ['xo_asis', 'Nothing out front', 0, 0], ['xo_chilly', 'Camp chair and chilly bin', 15, 0], ['xo_bench', 'Outdoor bench', 30, 0], ['xo_bbq', 'BBQ', 400, 2], ['xo_firepit', 'Fire pit', 1800, 3, false, 'statement'], ['xo_wicker', 'Wicker chairs', 60, 1], ['xo_sofa', 'Outdoor sofa', 400, 2],
      ['xo_deck', 'Deck lounger set', 1800, 3, false, 'statement'], ['xo_lounge', 'Outdoor lounge', 6000, 4, false, 'statement'] ] },
    { cat: 'ext_light', n: 'Outdoor lights', slot: 'ext_light', view: 'outside', items: [
      ['xi_asis', 'No lights', 0, 0], ['xi_solar', 'Solar path lights', 10, 0], ['xi_lantern', 'Lanterns by the door', 50, 1], ['xi_festoon', 'Festoon lights', 90, 1],
      ['xi_brass', 'Brass wall lights', 300, 2], ['xi_spots', 'Garden spotlights', 700, 3], ['xi_facade', 'LED facade lighting', 9000, 5, false, 'statement'] ] },
    { cat: 'ext_flag', n: 'Flag and sign', slot: 'ext_flag', view: 'outside', items: [
      ['xs_asis', 'Nothing up', 0, 0], ['xs_sign', 'Hand-painted sign', 25, 0], ['xs_flag', 'Flag on a pole', 60, 1], ['xs_bunting', 'Bunting', 120, 1], ['xs_lamp', 'Garden lamp post', 400, 2],
      ['xs_neon', 'Neon TOPS sign', 2250, 4, false, 'statement'] ] },
  ];
  /* CATALOGUE 2 (Career, 5 Dec; tc/homecat2.js): the Shed / Penthouse / Lodge fit-out, 29 more categories for the dart and trophy room and the
     Card Room. Appended here so buy / equip / reset / view / the reserve rule / old-save normalisation all apply unchanged. Each category gets an
     included default ('the room's own', no key in the save). An item with `homes` shows and buys only in those rooms (c.home.alt, set by the hub's
     room pick); with no alt (the old ladder rooms) none of them show, so the old rooms are exactly as they were. All start with art: false. */
  const X2 = (() => { try { return root.TOPS_HOMECAT2 || (typeof require === 'function' ? require('./homecat2.js') : null); } catch (e) { return null; } })();
  const XT = {};
  // a slot the old catalogue already has (rug, oche, surround, cards) keeps its own included default; a new slot gets 'the room's own'
  if (X2) { const have = new Set(CATS.map(C => C.slot)); X2.CATS.forEach(C => { const shared = have.has(C.slot); have.add(C.slot);
    CATS.push({ cat: C.cat, n: C.n, slot: C.slot, area: C.area, anchor: C.anchor, items: (shared ? [] : [[C.slot + '_own', 'The room’s own', 0, 0]]).concat(C.items.map(i => { XT[i.id] = { homes: i.homes, render: i.render, size: i.size, area: C.area, anchor: C.anchor, rgb: i.render === 't' ? i.rgb : null }; return shared ? [i.id, i.name, i.price, i.stage, false, 'x2'] : [i.id, i.name, i.price, i.stage]; })) }); }); }
  /* Director's drawn overlays (dir-s4-art s4/house/slots/library.json, as Engine ships them to s3/town/art/home/slots): catalogue id ->
     [library id, the art's name (null: ours fits it)]. The id stays ours (it's in saves); the art decides the look and, where it differs,
     the name (Producer 30 Nov: use the art's name). Paints are colours from Director's slots.json, drawn with Director's wall shader. */
  const KIT = { db_fresh: ['board_club_bristle', 'Club bristle board'], db_blade: ['board_pro_blade', 'Pro blade board'], db_gold: ['board_championship', 'Championship board'],
    su_foam: ['surround_black_rubber', 'Black rubber surround'], su_cabinet: ['surround_heritage_oak', 'Heritage oak surround'], su_carbon: ['surround_black_walnut', 'Black walnut surround'],
    oc_mat: ['oche_rubber_mat', null], oc_raised: ['oche_raised', 'Raised oche'], oc_carpet: ['oche_pro_mat', 'Pro oche mat'],
    li_clamp: ['light_warm_spot', 'Warm spotlight'], li_arm: ['light_studio_bar', 'Studio light bar'], li_halo: ['light_led_ring', 'LED ring light'],
    pl_fern: ['plant_fern', null], pl_monstera: ['plant_monstera', null], pl_nikau: ['plant_palm', 'Statement palm'],
    ru_stripe: ['rug_charcoal_weave', 'Charcoal weave rug'], ru_wool: ['rug_premium_wool', 'Premium wool rug'], ru_flag: ['rug_heritage_pattern', 'Heritage rug'], ru_crest: ['rug_bullseye', 'Bullseye rug'],
    fr_black: ['frame_matte_black', 'Matte black frames'], fr_oak: ['frame_solid_oak', 'Solid oak frames'], fr_gold: ['frame_brushed_gold', 'Brushed gold frames'], fr_case: ['frame_champion', 'Champion frames'],
    tr_shelf: ['trophy_timber_shelf', 'Timber shelf'], tr_rack: ['trophy_walnut_case', 'Walnut case'], tr_glass: ['trophy_lit_cabinet', 'Lit cabinet'], tr_hall: ['trophy_champion_case', 'Champion case (comes with the mansion)'],
    wd_poster: ['deco_oche_photo', 'Framed oche photo'], wd_scarf: ['deco_pennant', 'Club pennant'], wd_clock: ['deco_darts_clock', 'Darts clock'], wd_neon: ['deco_neon_bullseye', 'Neon bullseye'] };
  const PAINT = { pa_white: ['linen_white', [236, 228, 214], 'Linen white'], pa_green: ['heritage_sage', [150, 166, 132], 'Heritage sage'], pa_navy: ['midnight_navy', [46, 58, 86], 'Midnight navy'], pa_feature: ['feature_terracotta', [150, 66, 38], 'Terracotta feature wall'] };
  // outside: catalogue id -> Director's exterior option [manifest slot, option id] (dir-s4-art s4/house/exterior; paints and path finishes are colours)
  const XKIT = { xc_cream: ['colour', 'cream'], xc_sage: ['colour', 'heritage_sage'], xc_duck: ['colour', 'duck_egg'], xc_navy: ['colour', 'navy'], xc_terra: ['colour', 'terracotta'], xc_charcoal: ['colour', 'charcoal'],
    xd_red: ['door', 'door_red'], xd_timber: ['door', 'door_timber'], xd_white: ['door', 'door_villa_white'], xd_black: ['door', 'door_black'],
    xf_wire: ['fence', 'wire'], xf_rail: ['fence', 'rail'], xf_picket: ['fence', 'picket'], xf_slat: ['fence', 'slat'], xf_brick: ['fence', 'brick'], xf_alu: ['fence', 'alu'],
    xl_rustic: ['letterbox', 'lb_rustic'], xl_classic: ['letterbox', 'lb_classic'], xl_modern: ['letterbox', 'lb_modern'], xl_brick: ['letterbox', 'lb_brick'],
    xg_succulent: ['garden', 'gd_succulent'], xg_natives: ['garden', 'gd_natives'], xg_cottage: ['garden', 'gd_cottage'], xg_buxus: ['garden', 'gd_buxus'],
    xp_brick: ['path', 'brick'], xp_charcoal: ['path', 'charcoal'], xp_sandstone: ['path', 'sandstone'],
    xo_bench: ['porch', 'porch_bench'], xo_wicker: ['porch', 'porch_wicker'], xo_sofa: ['porch', 'porch_sofa'], xo_deck: ['porch', 'porch_deck'],
    xi_solar: ['lights', 'lt_solar'], xi_lantern: ['lights', 'lt_lantern'], xi_festoon: ['lights', 'lt_festoon'], xi_brass: ['lights', 'lt_brass'],
    xs_sign: ['feature', 'ft_sign'], xs_flag: ['feature', 'ft_flag'], xs_bunting: ['feature', 'ft_bunting'], xs_lamp: ['feature', 'ft_lamp'],
    // Director's Exterior X2 (dir-s4-art ff38959e+, career_options.json): drawn for Career's earlier list, now in the catalogue too
    xd_dart: ['door', 'door_dart'], xd_pivot: ['door', 'door_pivot'], xf_paling: ['fence', 'paling'], xf_gates: ['fence', 'gates'], xl_drum: ['letterbox', 'lb_drum'], xl_dart: ['letterbox', 'lb_dart'],
    xg_vege: ['garden', 'gd_vege'], xg_lawn: ['garden', 'gd_lawn'], xg_pohutu: ['garden', 'gd_pohutu'], xg_nikau: ['garden', 'gd_nikau'], xp_gravel: ['path', 'gravel'], xp_board: ['path', 'board'],
    xo_chilly: ['porch', 'po_chilly'], xo_bbq: ['porch', 'po_bbq'], xo_firepit: ['porch', 'po_firepit'], xi_spots: ['lights', 'lt_spots'], xi_facade: ['lights', 'lt_facade'], xs_neon: ['feature', 'ft_neon'] };
  const ITEMS = [], BY = {}, DEFAULT = {}, SLOTS = {}, ALLSLOTS = [];
  // [id, name, price, minStage, art, kind, slot]: kind 'reward' (a card set's prize) or 'default' (an included default for a second slot in the category)
  CATS.forEach(C => { SLOTS[C.cat] = C.slot; C.items.forEach(([id, n, price, minStage, art, kind, slot], i) => { const sl = slot || C.slot, inc = (i === 0 && kind !== 'x2') || kind === 'default', k = KIT[id], pt = PAINT[id];
    const x = Object.freeze({ id, cat: C.cat, n: (k && k[1]) || (pt && pt[2]) || n, price, minStage, slot: sl, asset: A(id), included: inc, comes: !inc && price === 0 && kind !== 'reward', reward: kind === 'reward', statement: kind === 'statement', art: art === true || !!k || !!pt, kit: k ? k[0] : null, rgb: pt ? pt[1] : (XT[id] ? XT[id].rgb : null), paint: pt ? pt[0] : null, view: C.view || 'inside', xkit: XKIT[id] || null, hidden: !!(X2 && ((X2.HIDDEN && X2.HIDDEN.has(id)) || (X2.PACK_ONLY && X2.PACK_ONLY.has(id)))), homes: XT[id] ? XT[id].homes : null, render: XT[id] ? XT[id].render : null, size: XT[id] ? XT[id].size : null, area: XT[id] ? XT[id].area : (C.area || 'room'), anchor: XT[id] ? XT[id].anchor : null });
    ITEMS.push(x); BY[id] = x; if (inc) DEFAULT[sl] = id; if (!ALLSLOTS.includes(sl)) ALLSLOTS.push(sl); }); });
  const ART = new Set();   // ids whose overlay has landed (Engine: TOPS_HOMEITEMS.setArt([...]) or art: true in the data)
  const hasArt = x => x.included || x.art || ART.has(x.id);
  let HOME = null; const useHome = H => { HOME = H; return API; };
  const H = () => HOME || root.TOPS_HOME;
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  // the reserve or nothing: a purchase never goes ahead when the tour money can't be worked out (fail closed)
  function reserveSafe(c, opt) { try { const hm = H(); if (!hm || !hm.reserveOf || !Number.isFinite(c.bank)) return null; const r = hm.reserveOf(c.circuit, opt); return r && r.ok !== false && Number.isFinite(r.rs) && r.rs >= 0 ? r : null; } catch (e) { return null; } }
  // the save part: normalised in place (old saves, other devices, hand edits): owned = unique strings; equipped = owned or the default
  function stateOf(c) { if (!c.home || typeof c.home !== 'object') c.home = {}; const h = c.home;
    const t = Number.isInteger(h.tier) && h.tier >= 0 && h.tier <= 6 ? h.tier : (Number.isInteger(h.stage) && h.stage >= 0 && h.stage <= 6 ? h.stage : 0); h.tier = t; h.stage = t;
    h.owned = Array.isArray(h.owned) ? [...new Set(h.owned.filter(x => typeof x === 'string' && x.length < 40))] : [];
    /* equipped, the contract shared with Engine's hub (ChatGPT r1): NO KEY = the stage's own look (Director's per-stage default, which gets
       better with each renovation); a key = an item the player chose. Our slots: an owned item of that slot stays; an included default or a
       known item that isn't owned (or is in the wrong slot) is removed (= the stage's own); an UNKNOWN id (a newer version's, another
       screen's) is kept and drawn as the stage's own. Any other key is kept as it is. Career writes this; the hub calls equip/reset/buy. */
    const eq = h.equipped && typeof h.equipped === 'object' && !Array.isArray(h.equipped) ? h.equipped : {}; h.equipped = Object.assign({}, eq);
    const move = (from, to) => { if (eq[from] != null && BY[eq[from]] && BY[eq[from]].slot === from) return; if (eq[from] != null && h.equipped[to] == null) h.equipped[to] = eq[from]; delete h.equipped[from]; };   // the first slot names (30 Nov 12:00-13:30 builds)
    move('walls', 'paint'); move('floor', 'rug'); move('shelf', 'trophy'); if (eq.plant != null) { const x = BY[eq.plant]; if (x && h.equipped[x.slot] == null) h.equipped[x.slot] = eq.plant; delete h.equipped.plant; }
    ALLSLOTS.forEach(s => { const id = h.equipped[s]; if (typeof id !== 'string' || !id || id.length > 40) { delete h.equipped[s]; return; } const x = BY[id]; if (!x) return; if (x.slot !== s || x.included || !h.owned.includes(id)) delete h.equipped[s]; });
    if (!Array.isArray(h.log)) h.log = []; migrate(h);
    ITEMS.forEach(x => { if (x.comes && t >= x.minStage && !h.owned.includes(x.id)) h.owned.push(x.id); });   // comes with the stage
    setPrize(c, h);
    return h; }
  const NEWH = ['shed', 'penthouse', 'lodge'], altIn = h => (NEWH.indexOf(h.alt) >= 0 ? h.alt : null);
  // an item with `homes` belongs to those new rooms only (no room picked = the old ladder rooms: none of them); every other item is for every room
  const inHome = (h, x) => !x.homes || (altIn(h) != null && x.homes.indexOf(altIn(h)) >= 0);
  const owns = (h, x) => x.included || h.owned.includes(x.id);
  /* PACKS: a set with a plate equips the plate id in equipped.pack (Engine draws the whole room from it); changing or clearing any part's slot drops the pack. */
  const packBy = () => { const m = {}; (root.TOPS_HOMECAT2 && root.TOPS_HOMECAT2.BUNDLES || (X2 && X2.BUNDLES) || []).forEach(b => { if (b.plate) m[b.plate] = b.parts; }); return m; };
  const packDrop = (h, x) => { const pk = h.equipped.pack; if (!pk) return; const parts = packBy()[pk]; if (!parts || (parts.some(i => BY[i] && BY[i].slot === x.slot) && parts.indexOf(x.id) < 0)) delete h.equipped.pack; };
  const put = (h, x) => { packDrop(h, x); if (x.included) delete h.equipped[x.slot]; else h.equipped[x.slot] = x.id; };   // an included default = the stage's own (no key)
  const on = (h, s) => { const id = h.equipped[s]; return id != null && BY[id] && inHome(h, BY[id]) ? id : DEFAULT[s]; };   // what's on a slot (an unknown id shows the stage's own)
  // the Home Sweet Home card set's prize (tc/cards4.js): when every live card of that set is in the collection (save.tc.own, the game's own
  // record, synced with the server), the gold-framed set card is the player's, free, once. Read only from the collection; never sold.
  function setPrize(c, h) { try { const C4 = root.TC_CARDS4 || (typeof TC_CARDS4 !== 'undefined' ? TC_CARDS4 : null); if (!C4 || !C4.houseSet || h.owned.includes('wd_setcard')) return;
      const sid = C4.houseSet(); if (!sid) return; const live = new Set(C4.live()); const need = C4.CARDS.filter(x => x.set === sid && live.has(x.id)); if (!need.length) return;
      const own = (typeof save !== 'undefined' && save && save.tc && save.tc.own) || {}; if (need.every(x => own[x.id])) { h.owned.push('wd_setcard'); h.log.push({ week: c.circuit ? c.circuit.week : null, what: BY.wd_setcard.n, price: 0, item: 'wd_setcard', from: 'set:' + sid }); } } catch (e) {} }
  // tc/home.js's first interior ladders (board, lighting, cabinet) are superseded by this catalogue: steps a tester bought become owned
  // catalogue items, free, once (the car stays in tc/home.js). The mansion's trophy hall comes with stage 7.
  const LEGACY = { board: [null, 'su_cabinet', 'su_led', 'db_stage'], lighting: [null, 'li_clamp', 'li_arm', 'li_truss'], cabinet: [null, 'tr_shelf', 'tr_glass', 'tr_wall', 'tr_hall'] };
  function migrate(h) { const first = !(h.migr >= 1); const it = h.items && typeof h.items === 'object' ? h.items : {};
    Object.entries(LEGACY).forEach(([k, map]) => { const n = Number.isInteger(it[k]) ? Math.min(it[k], map.length - 1) : 0; for (let i = 1; i <= n; i++) if (map[i] && !h.owned.includes(map[i])) h.owned.push(map[i]);
      const top = map[n]; if (first && top && BY[top]) { const s = BY[top].slot; if (h.equipped[s] == null) h.equipped[s] = top; } });
    h.migr = 1; }
  // buy: once, forever; equips it; keeps the tour reserve (and tonight's entry: opt.tonight from the house hub). A second tap on an item you
  // own charges nothing (it equips). Never by career level, only by house stage.
  /* THE ONE FIT CHECK (Hayden 6 Dec, doc 121: no stage gates in Customise). The catalogue (tc/s4homeslots.js) and buy() both ask this, so what the sheet shows
     and what a tap does cannot disagree. Pure: no save read, no write.
     New rooms (o.newRooms): NO tour-level and NO house-stage gate; ordinary items are money only. What still gates: owned (always fits), a reward (earned by
     its card set, never sold) and an item that comes with a house stage (never sold). Old hub (not new rooms): the house stage rule as before.
     Shelf sequence and the 11-trophy cap stay in the hub (shelfFull). */
  /* SHELF STAGES (doc 132, Hayden 7 Dec: even steps 3,5,7,9,11,13,15). Each home has six shelf looks in price order = stage 1..6. Capacity = slots of the HIGHEST stage you
     own (equipping a lower look never lowers it). Next-stage-only: stage N is sold once you own stage N-1 or better; a lower unowned look is a Look (no slots). */
  const SHELF_STAGES = { P: ['ts_glassf', 'ts_brassl', 'ts_marble', 'ts_onyx', 'ts_vitr', 'ts_gallery'], L: ['ts_rimu', 'ts_slate', 'ts_antler', 'ts_beam', 'ts_stone', 'ts_hall'], S: ['ts_ply', 'ts_pine', 'ts_crate', 'ts_scaff', 'ts_pipe', 'ts_rata'] };
  const SHELF_STAGE_OF = {}; Object.keys(SHELF_STAGES).forEach(k => SHELF_STAGES[k].forEach((id, i) => { SHELF_STAGE_OF[id] = i + 1; }));
  const shelfStage = id => SHELF_STAGE_OF[id] | 0;
  function shelfNextName(id, ups) { const st = shelfStage(id); if (!st) return ''; for (const k in SHELF_STAGES) if (SHELF_STAGES[k][st - 1] === id) { const nid = SHELF_STAGES[k][(ups | 0)], nx = nid && BY[nid]; return nx ? nx.n : ''; } return ''; }
  function canFit(x, o) { o = o || {}; if (!x) return { ok: false, kind: 'none', why: 'No such item' };
    if (o.owned) return { ok: true, kind: 'owned' };
    if (x.reward) return { ok: false, kind: 'reward', why: 'A reward: complete the Home Sweet Home card set' };
    if (x.comes) return { ok: false, kind: 'comes', stage: true, why: 'Comes with the house at stage ' + ((x.minStage | 0) + 1) + ' of 7' };
    if (o.newRooms && x.cat === 'x_tro_style' && Number.isFinite(o.ups)) { const st = shelfStage(x.id); if (st > (o.ups | 0) + 1) { const nm = shelfNextName(x.id, o.ups); return { ok: false, kind: 'shelfnext', why: nm ? 'Buy ' + nm + ' first' : 'Buy the next shelf style first' }; } }   // next-stage-only: a look below your stage is a Look purchase (no slots), one above the next step waits
    if (!o.newRooms && (x.minStage | 0) > (o.tier | 0)) return { ok: false, kind: 'stage', stage: true, why: 'Needs the house at stage ' + ((x.minStage | 0) + 1) + ' of 7' };
    return { ok: true, kind: 'open' }; }
  function buy(c, id, opt) { const h = stateOf(c), x = BY[id]; if (!x) return { ok: false, why: 'No such item' };
    if (!inHome(h, x)) return { ok: false, why: 'Not for this room' };
    if (owns(h, x)) { put(h, x); return { ok: true, already: true, charged: 0, equipped: x.id }; }
    if (!hasArt(x) && !(opt && opt.any)) return { ok: false, why: 'Not in the shop yet' };
    if (x.hidden) return { ok: false, why: 'Not in the shop any more' };   // doc 136: a hidden item cannot be bought; an owned one returned above and still equips
    const prB = prestigeOf(c), upsBefore = API.shelfUps(c), fit = canFit(x, { tier: h.tier, newRooms: !!(opt && opt.lvl), ups: upsBefore }); if (!fit.ok) return fit.kind === 'reward' || fit.kind === 'shelfnext' ? { ok: false, why: fit.why } : { ok: false, stage: true, why: fit.why };
    const r = reserveSafe(c, opt); if (!r) return { ok: false, why: 'Can’t check your tour money right now. Nothing was charged.' };
    // move-in repairs (tc/home.js): a NEW item on an unfixed area waits on that job; opt.fix = 'Fix + buy', one charge for both
    const g = gateOf(c, x), gp = g ? g.price : 0, rep = !!(g && g.replaces && g.id);   // rep: this item IS the fix (a new fence, a new path): the greater, not both
    if (g && g.id && !rep && !(opt && opt.fix)) return { ok: false, needsFix: g.id, fixJobs: g.jobs, fixPrice: gp, why: g.n + ' first (' + money(gp) + ')' };
    const price = rep ? Math.max(x.price, gp) : x.price + gp, spend = Math.floor(c.bank) - r.rs;
    if (spend < price) return { ok: false, short: true, need: price - Math.max(0, spend), reserve: r.rs, why: 'You need ' + money(price - Math.max(0, spend)) + ' more. Your tour money stays: ' + money(r.rs) + (r.for === 'tonight' ? ' for tonight’s entry' : ' for your next two trips') };
    if (g && g.jobs && !rep) for (const j of g.jobs) { const f = H().repair(c, j, opt); if (!f.ok) return f; }
    const itemCharge = rep ? price : x.price;
    if (spend - (rep ? 0 : gp) < itemCharge) return { ok: false, short: true, need: x.price - Math.max(0, spend), reserve: r.rs, why: 'You need ' + money(x.price - Math.max(0, spend)) + ' more. Your tour money stays: ' + money(r.rs) + (r.for === 'tonight' ? ' for tonight’s entry' : ' for your next two trips') };
    if (!Number.isFinite(c.bank - x.price) || c.bank - x.price < r.rs) return { ok: false, why: 'Can’t check your tour money right now. Nothing was charged.' };
    c.bank -= itemCharge; h.owned.push(x.id); put(h, x); h.log.push({ week: c.circuit ? c.circuit.week : null, what: x.n, price: itemCharge, item: x.id });
    if (rep) g.jobs.forEach(j => H().resolve(c, j)); if (g && g.paints) H().resolve(c, g.paints);   // a new colour on unpainted walls is the paint job, no second charge
    if (h.target === x.id) delete h.target;
    let shelf; if (x.cat === 'x_tro_style' && shelfStage(x.id)) { const after = API.shelfUps(c), T = root.TOPS_S4TVIEW || (typeof globalThis !== 'undefined' ? globalThis.TOPS_S4TVIEW : null), sl = u => (T && T.shelfSlots ? T.shelfSlots(u) : 3 + 2 * u);
      shelf = { from: upsBefore, to: after, slotsFrom: sl(upsBefore), slotsTo: sl(after), gained: sl(after) - sl(upsBefore), id: x.id };   // reveal hook for Engine (doc 132): gained > 0 = a real upgrade; text is the chip line
      shelf.text = shelf.gained > 0 ? 'DISPLAY UPGRADED  ' + shelf.slotsFrom + ' to ' + shelf.slotsTo + ', +' + shelf.gained + ' trophy slots' : '';
      if (shelf.gained > 0) try { if (root.dispatchEvent && typeof root.CustomEvent === 'function') root.dispatchEvent(new root.CustomEvent('tops:shelf-upgrade', { detail: shelf })); } catch (e) {} }
    return { ok: true, shelf, prestige: prestigeNote(c, prB), charged: price, fixed: g && g.jobs && g.jobs.length ? g.jobs : undefined, replaced: rep || undefined, painted: g && g.paints ? g.paints : undefined, equipped: x.id, bank: c.bank }; }
  /* ---------- HOME PRESTIGE (doc 137, Hayden 7 Dec): derived from the save, read-only, no new save fields ----------
     Points once per item or set id: what you paid, by band (under $100 0, to $849 1, to $4,600 3, to $14,500 8, to $50,000 20, above 40); a set is ONE purchase (its log row carries the set price, its other parts 0);
     rewards and free items 0; owned items with no log row (old saves) count at their list price. Plus 5 x N for each house stage N from 2 up, and 2 per shelf stage reached.
     Ranks (thresholds are tunable, one table): Tour Professional 0, Elite Residence 40, Champion's Retreat 120, Hall of Fame 300. Cosmetic only. */
  const PRESTIGE_RANKS = [['Tour Professional', 0], ['Elite Residence', 40], ["Champion's Retreat", 120], ['Hall of Fame', 300]];
  const prestigePts = p => !(p >= 100) ? 0 : p < 850 ? 1 : p < 5000 ? 3 : p < 15000 ? 8 : p < 50000 ? 20 : 40;
  function prestigeOf(c) {
    const h = stateOf(c), seen = {}, rows = {}; let buy = 0, sets = 0;
    (h.log || []).forEach(e => { if (e && e.item && !rows[e.item]) rows[e.item] = e; });
    (h.owned || []).forEach(id => { if (seen[id]) return; seen[id] = 1; const x = BY[id]; if (!x || x.reward || x.comes || x.included) return; const e = rows[id];
      const paid = e ? (e.from && String(e.from).indexOf('set:') === 0 ? (e.price > 0 ? e.price : 0) : e.price) : x.price; const pt = prestigePts(paid); buy += pt; if (e && e.from) sets += pt; });
    const tier = Math.max(0, h.tier | 0); let house = 0; for (let n = 2; n <= tier + 1; n++) house += 5 * n;
    const shelfMax = (h.owned || []).reduce((m, id) => Math.max(m, shelfStage(id)), 0), shelf = 2 * shelfMax, points = buy + house + shelf;
    let ri = 0; PRESTIGE_RANKS.forEach((r, i) => { if (points >= r[1]) ri = i; }); const nx = PRESTIGE_RANKS[ri + 1] || null, cur = PRESTIGE_RANKS[ri];
    return { points, rank: cur[0], rankIndex: ri, next: nx ? nx[0] : null, toNext: nx ? nx[1] - points : 0, pct: nx ? Math.floor((points - cur[1]) / (nx[1] - cur[1]) * 100) : 100, breakdown: { purchases: buy, house, shelf }, ranks: PRESTIGE_RANKS.map(r => ({ name: r[0], at: r[1] })) }; }
  function prestigeNote(c, before) { try { const a = prestigeOf(c); if (a.rankIndex > before.rankIndex && root.dispatchEvent && typeof root.CustomEvent === 'function') root.dispatchEvent(new root.CustomEvent('tops:prestige-rank', { detail: { from: before.rank, to: a.rank, points: a.points } })); return a.rankIndex > before.rankIndex ? { from: before.rank, to: a.rank, points: a.points } : undefined; } catch (e) { return undefined; } }
  /* ---------- SETS and SAVE-FOR-THIS (doc 135/136) ---------- */
  const BUNDLES = (X2 && X2.BUNDLES) || [], BUNDLE_BY = {}; BUNDLES.forEach(b => { BUNDLE_BY[b.id] = b; });
  function bundleView(c, b) {
    const h = stateOf(c), parts = b.parts.map(i => BY[i]).filter(Boolean), un = parts.filter(x => !owns(h, x)), sum = parts.reduce((t, x) => t + x.price, 0), unSum = un.reduce((t, x) => t + x.price, 0);
    const price = un.length === parts.length ? b.price : un.length ? Math.max(1, Math.round(b.price * unSum / sum)) : 0;   // parts you own come off the price in proportion
    return { id: b.id, name: b.name, tier: b.tier, home: b.home, plate: b.plate || null, parts: parts.map(x => ({ id: x.id, name: x.n, price: x.price, slot: x.slot, owned: owns(h, x) })), sum, price, listPrice: b.price, save: b.plate ? 0 : Math.max(0, unSum - price), owned: !un.length }; }
  function buyBundle(c, id, opt) {
    const b = BUNDLE_BY[id], h = stateOf(c); if (!b) return { ok: false, why: 'No such set' };
    const parts = b.parts.map(i => BY[i]); if (parts.some(x => !x)) return { ok: false, why: 'Not in the shop yet' };
    if (parts.some(x => !inHome(h, x))) return { ok: false, why: 'Not for this room' };
    const v = bundleView(c, b); if (v.owned) { parts.forEach(x => put(h, x)); if (b.plate) h.equipped.pack = b.plate; return { ok: true, already: true, charged: 0, equipped: parts.map(x => x.id) }; }
    for (const x of parts) { if (!owns(h, x) && (!hasArt(x) && !(opt && opt.any))) return { ok: false, why: 'Not in the shop yet' }; const ft = canFit(x, { tier: h.tier, newRooms: !!(opt && opt.lvl), ups: API.shelfUps(c) }); if (!owns(h, x) && !ft.ok) return { ok: false, stage: true, why: ft.why }; }
    const r = reserveSafe(c, opt); if (!r) return { ok: false, why: 'Can’t check your tour money right now. Nothing was charged.' };
    for (const x of parts) { if (owns(h, x)) continue; const g = gateOf(c, x); if (g && g.id) return { ok: false, needsFix: g.id, why: g.n + ' first (' + money(g.price) + ')' }; }
    const spend = Math.floor(c.bank) - r.rs; if (spend < v.price) return { ok: false, short: true, need: v.price - Math.max(0, spend), reserve: r.rs, why: 'You need ' + money(v.price - Math.max(0, spend)) + ' more. Your tour money stays: ' + money(r.rs) };
    if (!Number.isFinite(c.bank - v.price) || c.bank - v.price < r.rs) return { ok: false, why: 'Can’t check your tour money right now. Nothing was charged.' };
    const prB = prestigeOf(c); c.bank -= v.price; let first = true;
    parts.forEach(x => { if (!owns(h, x)) { h.owned.push(x.id); h.log.push({ week: c.circuit ? c.circuit.week : null, what: first ? b.name + ' (set)' : x.n, price: first ? v.price : 0, item: x.id, from: 'set:' + b.id }); first = false; } put(h, x); });
    if (b.plate) h.equipped.pack = b.plate;
    if (h.target === b.id) delete h.target;
    return { ok: true, prestige: prestigeNote(c, prB), charged: v.price, bundle: b.id, equipped: parts.map(x => x.id), saved: v.save, bank: c.bank }; }
  // 'about N events away': your own last 8 events when you have 3 or more, else the level's typical event (an estimate: 12% of the purse less entry and travel)
  function netPerEvent(c) {
    try { const k = c.circuit || {}, hs = (k.history || []).slice(-8); if (hs.length >= 3) { const n = hs.reduce((t, e) => t + (e.prize || 0) - (e.cost || 0), 0) / hs.length; return n > 0 ? { net: n, basis: 'recent' } : null; }
      const C = root.TOPS_CIRCUIT, L = C && C.LEVELS && C.LEVELS[k.level | 0]; if (!L) return null; const ev = L.events.filter(e => !e.s4 || (C.isS4 && C.isS4())), n = ev.reduce((t, e) => t + e.purse * .12 - e.entry - e.travel, 0) / (ev.length || 1); return n > 0 ? { net: n, basis: 'level' } : null; } catch (e) { return null; } }
  function targetOf(c, id) { if (BUNDLE_BY[id]) return { kind: 'set', b: BUNDLE_BY[id] }; return BY[id] ? { kind: 'item', x: BY[id] } : null; }
  function setTarget(c, id) {
    const h = stateOf(c); if (id == null) { delete h.target; return { ok: true, cleared: true }; } const t = targetOf(c, id); if (!t) return { ok: false, why: 'No such item' };
    if (t.kind === 'item') { const x = t.x; if (owns(h, x)) return { ok: false, why: 'You own it already' }; if (x.hidden || x.reward || x.comes || !hasArt(x)) return { ok: false, why: 'Not for sale' }; if (!inHome(h, x)) return { ok: false, why: 'Not for this room' }; }
    else { if (t.b.home !== h.alt) return { ok: false, why: 'Not for this room' }; if (bundleView(c, t.b).owned) return { ok: false, why: 'You own it already' }; }
    h.target = id; return { ok: true, id }; }
  function target(c) {
    const h = stateOf(c), id = h.target; if (!id) return null; const t = targetOf(c, id); if (!t) { delete h.target; return null; }
    let price, name; if (t.kind === 'item') { if (owns(h, t.x)) { delete h.target; return null; } price = t.x.price; name = t.x.n; } else { const v = bundleView(c, t.b); if (v.owned) { delete h.target; return null; } price = v.price; name = v.name; }
    const sp = spendable(c), spend = sp ? sp.spend : 0, left = Math.max(0, price - spend), np = netPerEvent(c), events = left === 0 ? 0 : np ? Math.max(1, Math.ceil(left / np.net)) : null;
    return { id, kind: t.kind, name, price, spend, left, pct: price ? Math.min(100, Math.floor(spend / price * 100)) : 100, events, ready: left === 0, estimate: np ? np.basis : null }; }
  function gateOf(c, x) { try { const hm = H(); return hm && hm.gateOf ? hm.gateOf(c, x.id, x.slot) : null; } catch (e) { return null; } }
  // equip: free, any owned item (or the included one); put back the default with the slot's default id
  function equip(c, id) { const h = stateOf(c), x = BY[id]; if (!x) return { ok: false, why: 'No such item' }; if (!inHome(h, x)) return { ok: false, why: 'Not for this room' }; if (!owns(h, x)) return { ok: false, why: 'Buy it first' };
    put(h, x); return { ok: true, equipped: x.id }; }
  // reset: the stage's own look on a slot (the hub's 'room's own' tile)
  function reset(c, slot) { const h = stateOf(c); if (!ALLSLOTS.includes(slot)) return { ok: false, why: 'No such slot' }; if (h.equipped.pack) { const pp = packBy()[h.equipped.pack]; if (pp && pp.some(i => BY[i] && BY[i].slot === slot)) delete h.equipped.pack; } delete h.equipped[slot]; return { ok: true }; }
  // what the player can spend now: the bank less the tour money (and tonight's entry), for the hub's prices and buttons; null = can't tell
  function spendable(c, opt) { const r = reserveSafe(c, Object.assign({ tonight: true }, opt || {})); return r ? { spend: Math.max(0, Math.floor(c.bank) - r.rs), reserve: r.rs, for: r.for } : null; }
  // what the Customise sheet shows: per category, the items with art (all with opt.all), each with its state and why it can't be bought
  function view(c, opt) { const h = stateOf(c), r = reserveSafe(c, opt), spend = r ? Math.max(0, Math.floor(c.bank) - r.rs) : 0;
    return { stage: h.tier, spendable: spend, reserve: r ? r.rs : null, reserveOk: !!r, cats: CATS.filter(C => !(opt && opt.view) || (C.view || 'inside') === (opt.view === 'ext' ? 'outside' : opt.view === 'int' ? 'inside' : opt.view)).map(C => ({ cat: C.cat, n: C.n, slot: C.slot, view: C.view || 'inside', equipped: on(h, C.slot),
      items: C.items.map(([id]) => BY[id]).filter(x => inHome(h, x) && ((opt && opt.all) || hasArt(x)) && (!x.hidden || owns(h, x) || (opt && opt.all)) && (!x.reward || owns(h, x) || (opt && opt.all))).map(x => { const o = owns(h, x);
        return { id: x.id, n: x.n, price: x.price, minStage: x.minStage, asset: x.asset, state: on(h, x.slot) === x.id ? 'equipped' : o ? 'owned' : x.minStage > h.tier ? 'locked' : 'shop',
          fix: o ? null : (g => g && g.id ? { id: g.id, jobs: g.jobs, n: g.n, price: g.price, replaces: !!g.replaces, total: g.replaces ? Math.max(x.price, g.price) : x.price + g.price } : null)(gateOf(c, x)), canBuy: !!r && !o && !x.comes && x.minStage <= h.tier && spend >= (g => !g || o ? x.price : g.replaces && g.id ? Math.max(x.price, g.price) : x.price + g.price)(gateOf(c, x)), why: o ? null : x.comes ? 'Comes with stage ' + (x.minStage + 1) + ' of 7' : x.minStage > h.tier ? 'Needs stage ' + (x.minStage + 1) + ' of 7' : !r ? 'Can’t check your tour money right now' : spend < x.price ? 'You need ' + money(x.price - spend) + ' more' : null }; }) })).filter(cc => !/^x_/.test(cc.cat) || cc.items.length > 1) }; }   // catalogue 2: a category with nothing but 'the room's own' (no item for this room) is not shown
  // what the renderer draws: slot -> asset of the equipped item (the default when nothing else)
  const scene = c => { const h = stateOf(c); return Object.fromEntries(ALLSLOTS.map(s => { const x = BY[on(h, s)]; return [s, (x && hasArt(x) ? x : BY[DEFAULT[s]]).asset]; })); };   // art pulled: the default shows, ownership kept
  // a reward item (a card set's prize): owned for free, once; never sold
  function grant(c, id, src) { const h = stateOf(c), x = BY[id]; if (!x || !x.reward) return { ok: false, why: 'Not a reward item' }; if (h.owned.includes(id)) return { ok: true, already: true };
    h.owned.push(id); h.log.push({ week: c.circuit ? c.circuit.week : null, what: x.n, price: 0, item: id, from: src || 'reward' }); return { ok: true, granted: id }; }
  /* Engine's hub (eng-s4-screens tc/s4homeslots.js) reads window.TOPS_HOMECAT: {id, slot, name, price, minStage (1-7), asset, kit, rgb,
     category, sortOrder, enabled}. The included defaults aren't in it: an empty slot shows the stage's own look (Director's per-stage
     defaults), which is what 'included' means here. enabled = the art has landed; an item without art is hidden (owned stays owned). */
  const homecat = () => ITEMS.filter(x => !x.included).map((x, i) => Object.freeze({ id: x.id, slot: x.slot, name: x.n, price: x.price, minStage: x.minStage + 1, asset: x.kit ? null : x.asset, kit: x.kit, rgb: x.rgb,
    hidden: !!x.hidden, category: x.cat, view: x.view, xkit: x.xkit, sortOrder: i, enabled: hasArt(x), reward: x.reward, comes: x.comes, homes: x.homes, render: x.render, size: x.size, area: x.area, anchor: x.anchor }));
  // the hub's buy button: Career's rules (stage, once, the tour reserve and tonight's entry), the result in the hub's shape
  function buyCosmetic(c, id, opt) { const r = buy(c, id, Object.assign({ tonight: true }, opt || {})); return Object.assign({}, r, { ok: !!r.ok }); }
  const buyBundleCosmetic = (c, id, opt) => { const r = buyBundle(c, id, Object.assign({ tonight: true }, opt || {})); return Object.assign({}, r, { ok: !!r.ok }); };
  const resetCosmetic = (c, slot) => reset(c, slot), equipCosmetic = (c, id) => equip(c, id), spendCosmetic = (c, opt) => spendable(c, opt);
  const gen2 = x => !!XT[x.id] || /_own$/.test(x.id) && x.included && !!(X2 && X2.CATS.some(C => C.slot + '_own' === x.id));
  const API = { canFit, gen2, prestige: prestigeOf, PRESTIGE_RANKS, BUNDLES, buyBundleCosmetic: (c, id, o) => buyBundleCosmetic(c, id, o), bundleView, buyBundle, setTarget, target, shelfStage, shelfNextName, SHELF_STAGES, shelfUps(c) { try { const o = (c || career()).home && (c || career()).home.owned; if (!Array.isArray(o)) return 0; let hi = 0, n = 0;   // read only: never normalises or writes the save
 ITEMS.forEach(x => { if (x.cat === 'x_tro_style' && !x.included && o.includes(x.id)) { n++; hi = Math.max(hi, shelfStage(x.id)); } }); return Math.min(6, Math.max(hi, n));   /* highest owned stage; the owned COUNT is a floor so a save from the old count ladder (or looks from two rooms) never loses slots */
 } catch (e) { return 0; } }, legacy() { const it = ITEMS.filter(x => !gen2(x)), sl = ALLSLOTS.filter(sl => it.some(x => x.slot === sl)), ct = API.CATS.filter(c => it.some(x => x.cat === c)); return Object.assign({}, API, { ITEMS: it, ALLSLOTS: sl, CATS: ct }); }, STAGES: X2 ? X2.STAGES : [], stageInfo: t => (X2 && X2.STAGES[Math.max(0, Math.min(6, t | 0))]) || null, CATS: CATS.map(C => C.cat), SLOTS, ALLSLOTS, ITEMS, BY, DEFAULT, KIT, PAINT, XKIT, homecat, buyCosmetic, resetCosmetic, equipCosmetic, reset, spendable, on: (c, s) => on(stateOf(c), s), stateOf, buy, equip, grant, view, scene, setArt: (ids, on) => { (ids || []).forEach(i => on === false ? ART.delete(i) : ART.add(i)); return ART.size; }, hasArt: id => !!BY[id] && hasArt(BY[id]), useHome };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_S4FLAG) { root.TOPS_HOMEITEMS = API;
    try { Object.defineProperty(root, 'TOPS_HOMECAT', { configurable: true, get: homecat }); } catch (e) { root.TOPS_HOMECAT = homecat(); }
    if (root.TOPS_HOME && !root.TOPS_HOME.buyCosmetic) try { Object.assign(root.TOPS_HOME, { buyCosmetic, buyBundleCosmetic, resetCosmetic, equipCosmetic, spendCosmetic }); } catch (e) {} }
})(this);
