/* TOPS Season 4 · CUSTOMISE 2.0 renderer, Penthouse vertical slice (Engine, 6 Dec; doc director/19, engine/126). BEHIND A FLAG: ?cz2=1 or localStorage tops_cz2=1,
   and only inside the Penthouse with the new rooms on (?homenew=1). Off = nothing here runs and no existing path changes.
   What it does: the room uses Director's EMPTY plate (no rug, mat or oche baked in), and the floor objects are separate sprites over it, so a replacement
   never leaves the original underneath and never paints a grey patch (that was the tint path on a baked rug).
   Rules (doc 19, Preview rules):
     - preview state is its own thing: redraw(st, prev) only ever draws, it never touches save, ownership or the bank. Closing the sheet redraws the equipped state.
     - a swap happens only after every sprite of the new state has decoded; a selection token drops a late load whose pick has been replaced.
     - combined kits: an item that `occupies` rug AND oche (a mat with an oche built in, a raised oche platform) hides the separate oche item;
       previewing a separate oche item while a combined item is equipped shows the combined one displaced for that preview.
   Sprites are pre-rendered in perspective by Director, so a mat needs no live warp: each sprite sits at its origin (fractions of the plate, 1280x853) and
   its width is spritePx / 1280 of the plate. floorCorners are kept in the table for the tests and for any later live (four-corner) mat.
   The catalogue is Career's (tc/homecat2.js): MAP below says which catalogue id each of Director's seven floor objects stands in for (bare floor = the room's
   own, no sprite). The stand-ins are Engine's; Career/Producer give the final rows. */
(function (root) {
  'use strict';
  const DIR = 's3/town/art/home/cz2/';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('cz2'), l = localStorage.getItem('tops_cz2'); if (q === '0' || l === '0') return false; return true; } catch (e) { return true; } })();   /* ON for the Penthouse (7 Dec, after ChatGPT): kill switch ?cz2=0 or localStorage tops_cz2=0 */
  const asset = u => { try { return root.TOPS_S3_IMG ? root.TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const HI = () => root.TOPS_HOMEITEMS || null;
  /* PER-HOME TABLE: swapping the plate or the anchors is a change here and nothing else. plate = file in s3/town/art/home/cz2/, w/h = its pixel size (the sprite sizes below are px at that size),
     sprites: id -> size px, origin on the plate (0-1), the floor quad (kept for tests), and the slots it occupies */
  const PLATE_FILE = 'penthouse_empty.webp', PLATE_W = 1280, PLATE_H = 853;   /* Director's 6 Dec re-delivery on the live 3:2 home_int_penthouse framing (doc director/20) */
  const VX = 0.4531, VH = 0.442, FJ = 0.703, OCHE_AT = FJ + 0.65 * (1 - FJ);
  const S = {
    rug_pub_runner: { px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    ru_geo: { px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    ru_silk: { px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    mat_rubber_practice: { px: [417, 153], at: [0.2898, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    mat_precision_oche: { os: 1.07, px: [424, 153], at: [0.2867, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    oche_timber_raised: { os: 1.07, px: [432, 167], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    rail_aluminium_toe: { oy: OCHE_AT, ya: 0.7523, px: [262, 24], at: [0.3492, 0.7409], q: { fl: [0.3536, 0.7433], fr: [0.5526, 0.7597], nr: [0.5526, 0.7597], nl: [0.3536, 0.7433] }, occ: ['oche'] },
    bar_led_toe: { oy: OCHE_AT, ya: 0.7718, px: [614, 164], at: [0.2133, 0.6741], q: { fl: [0.3536, 0.7433], fr: [0.5526, 0.7597], nr: [0.5526, 0.7597], nl: [0.3536, 0.7433] }, occ: ['oche'] },
    /* WHOLE-ROOM PACKS (Director 7 Dec, s4/home/packs): a pack swaps the plate and brings its own rug, oche platform and ceiling fixture. pk = the file lives in the packs folder; occ 'ceil' = hangs from the ceiling. */
    mp_rug_midnight: { pk: 1, px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    mp_oche_midnight: { pk: 1, os: 1.07, px: [432, 186], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    mp_wall_midnight: { pk: 1, px: [400, 210], at: [0.33594, 0.29308], occ: ['wall'] },   /* the dartboard and the six card frames: Director's Midnight plate has none, so they are cut from the Penthouse plate */
    mp_light_midnight: { pk: 1, px: [442, 141], at: [0.3055, 0.0], occ: ['ceil'] },
    mg_rug_gallery: { pk: 1, px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    mg_oche_gallery: { pk: 1, os: 1.07, px: [432, 186], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    mg_wall_gallery: { pk: 1, px: [400, 210], at: [0.33594, 0.29308], occ: ['wall'] },   /* board and card frames cut from the Penthouse plate (the Gallery plate has none) */
    mg_light_gallery: { pk: 1, px: [341, 171], at: [0.3449, 0.0], occ: ['ceil'] },
    pc_wall_players: { pk: 1, px: [400, 330], at: [0.33594, 0.19930], occ: ['wall'] },   /* board, frames and a leather panel widened to the right so the frames sit inside it */
    pc_rug_players: { pk: 1, px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pc_oche_players: { pk: 1, os: 1.07, px: [432, 186], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pc_light_players: { pk: 1, px: [401, 132], at: [0.3215, 0.0], occ: ['ceil'] },
    /* CEILING LIGHTS (Penthouse, 8 Dec): hung from the soffit on the right, clear of the board and the built-in rings; wf = width as a fraction of the plate, at = left/top. kv = the same sprite placed for a pack room (no soffit: hangs from the top edge, room centre). */
    ce_clip: { f: 'ce_clip', wf: .14, px: [445, 184], at: [.60, .205], kv: 'ce_clip_k', occ: ['ceil'] },
    ce_clip_k: { f: 'ce_clip', wf: .12, px: [445, 184], at: [.41, 0], occ: ['ceil'] },
    ce_fan: { f: 'ce_fan', wf: .22, px: [501, 240], at: [.56, .205], kv: 'ce_fan_k', occ: ['ceil'] },
    ce_fan_k: { f: 'ce_fan', wf: .22, px: [501, 240], at: [.36, 0], occ: ['ceil'] },
    ce_pend: { f: 'ce_pend', wf: .26, px: [461, 358], at: [.54, .205], kv: 'ce_pend_k', occ: ['ceil'] },
    ce_pend_k: { f: 'ce_pend', wf: .26, px: [461, 358], at: [.34, 0], occ: ['ceil'] },
    /* LODGE AND SHED PACKS (Director 8 Dec, dir-pack-lodge / dir-pack-shed): the same floor quad and origins as the Penthouse; home = the room the sprite belongs to. Wall sprites (board surround, six frames) are Director's dir-home-plates layers, drawn at the stock plate's own positions. */
    pp_rug_rimu: { pk: 1, home: 'lodge', f: 'pk_rug_rimu', px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pp_oche_rimu: { pk: 1, home: 'lodge', f: 'pk_oche_rimu', os: 1.07, px: [432, 174], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pp_light_rimu: { pk: 1, home: 'lodge', f: 'pk_light_rimu', px: [230, 183], at: [0.3688, 0.0], occ: ['ceil'] },
    pp_rug_schist: { pk: 1, home: 'lodge', f: 'pk_rug_schist', px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pp_oche_schist: { pk: 1, home: 'lodge', f: 'pk_oche_schist', os: 1.07, px: [432, 174], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pp_light_schist: { pk: 1, home: 'lodge', f: 'pk_light_schist', px: [340, 129], at: [0.3258, 0.0], occ: ['ceil'] },
    pp_rug_trophy: { pk: 1, home: 'lodge', f: 'pk_rug_trophy', px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pp_oche_trophy: { pk: 1, home: 'lodge', f: 'pk_oche_trophy', os: 1.07, px: [432, 174], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pp_light_trophy: { pk: 1, home: 'lodge', f: 'pk_light_trophy', px: [285, 141], at: [0.3473, 0.0], occ: ['ceil'] },
    pp_rug_tidy: { pk: 1, home: 'shed', f: 'pk_rug_tidy', px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pp_oche_tidy: { pk: 1, home: 'shed', f: 'pk_oche_tidy', os: 1.07, px: [432, 174], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pp_light_tidy: { pk: 1, home: 'shed', f: 'pk_light_tidy', px: [340, 81], at: [0.3258, 0.0], occ: ['ceil'] },
    pp_rug_bach: { pk: 1, home: 'shed', f: 'pk_rug_bach', px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pp_oche_bach: { pk: 1, home: 'shed', f: 'pk_oche_bach', os: 1.07, px: [432, 174], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pp_light_bach: { pk: 1, home: 'shed', f: 'pk_light_bach', px: [340, 140], at: [0.3258, 0.0], occ: ['ceil'] },
    pp_rug_club: { pk: 1, home: 'shed', f: 'pk_rug_club', px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    pp_oche_club: { pk: 1, home: 'shed', f: 'pk_oche_club', os: 1.07, px: [432, 174], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    pp_light_club: { pk: 1, home: 'shed', f: 'pk_light_club', px: [340, 122], at: [0.3258, 0.0], occ: ['ceil'] },
    pw_board_lodge: { pk: 1, home: 'lodge', px: [181, 181], at: [0.3531, 0.2919], occ: ['wall'] },
    pw_frames_lodge: { pk: 1, home: 'lodge', px: [160, 158], at: [0.5062, 0.3001], occ: ['wall'] },
    pw_board_shed: { pk: 1, home: 'shed', px: [187, 187], at: [0.3453, 0.1758], occ: ['wall'] },
    pw_frames_shed: { pk: 1, home: 'shed', px: [208, 162], at: [0.5164, 0.1325], occ: ['wall'] },
    line_painted_throw: { oy: OCHE_AT, ya: 0.7500, px: [259, 13], at: [0.3516, 0.7444], q: { fl: [0.3536, 0.7468], fr: [0.5526, 0.7562], nr: [0.5526, 0.7562], nl: [0.3536, 0.7468] }, occ: ['oche'] } };
  /* Career's catalogue id (Penthouse) -> sprite. Stand-ins until Career adds the final rows (Engine's call, to be confirmed). */
  const MAP = { pc_rug_players: 'pc_rug_players', pc_oche_players: 'pc_oche_players', pc_light_players: 'pc_light_players', mg_rug_gallery: 'mg_rug_gallery', mg_oche_gallery: 'mg_oche_gallery', mg_light_gallery: 'mg_light_gallery', mp_rug_midnight: 'mp_rug_midnight', mp_oche_midnight: 'mp_oche_midnight', mp_light_midnight: 'mp_light_midnight', ru_geo: 'ru_geo', ru_silk: 'ru_silk', ru_tour: 'rug_pub_runner', ru_slim: 'mat_rubber_practice', ru_oche: 'mat_precision_oche', oc_inlay: 'oche_timber_raised', oc_alu: 'rail_aluminium_toe', oc_led: 'bar_led_toe', oc_paint: 'line_painted_throw', ce_clip: 'ce_clip', ce_fan: 'ce_fan', ce_pend: 'ce_pend' };
  const SLOTS = { rug: 1, oche: 1, ceil: 1 };
  /* PACKS: the pack id (Career's plate item) -> its plate and parts. A pack is active when its id is equipped in any slot (Career's bundle equips the plate id and the three parts) or is being tried on. */
  const PACKS = {
    pk_midnight: { home: 'penthouse', plate: 'midnight_empty.webp', wall: 'mp_wall_midnight', rug: 'mp_rug_midnight', oche: 'mp_oche_midnight', light: 'mp_light_midnight' },
    pk_rimu: { home: 'lodge', plate: 'lodge_rimu_empty.webp', wall: ['pw_board_lodge', 'pw_frames_lodge'], rug: 'pp_rug_rimu', oche: 'pp_oche_rimu', light: 'pp_light_rimu' },
    pk_schist: { home: 'lodge', plate: 'lodge_schist_empty.webp', wall: ['pw_board_lodge', 'pw_frames_lodge'], rug: 'pp_rug_schist', oche: 'pp_oche_schist', light: 'pp_light_schist' },
    pk_trophy: { home: 'lodge', plate: 'lodge_trophy_empty.webp', wall: ['pw_board_lodge', 'pw_frames_lodge'], rug: 'pp_rug_trophy', oche: 'pp_oche_trophy', light: 'pp_light_trophy' },
    pk_tidy: { home: 'shed', plate: 'shed_tidy_empty.webp', wall: ['pw_board_shed', 'pw_frames_shed'], rug: 'pp_rug_tidy', oche: 'pp_oche_tidy', light: 'pp_light_tidy' },
    pk_bach: { home: 'shed', plate: 'shed_bach_empty.webp', wall: ['pw_board_shed', 'pw_frames_shed'], rug: 'pp_rug_bach', oche: 'pp_oche_bach', light: 'pp_light_bach' },
    pk_club: { home: 'shed', plate: 'shed_club_empty.webp', wall: ['pw_board_shed', 'pw_frames_shed'], rug: 'pp_rug_club', oche: 'pp_oche_club', light: 'pp_light_club' },
    pk_gallery: { home: 'penthouse', plate: 'gallery_empty.webp', wall: 'mg_wall_gallery', rug: 'mg_rug_gallery', oche: 'mg_oche_gallery', light: 'mg_light_gallery' },
    pk_players: { home: 'penthouse', plate: 'players_empty.webp', wall: 'pc_wall_players', rug: 'pc_rug_players', oche: 'pc_oche_players', light: 'pc_light_players' } };
  const PK_DIR = 's3/town/art/home/packs/';
  const packIn = (c, prev) => { const hm = homeNow(), here = v => PACKS[v] && PACKS[v].home === hm; if (prev && prev.id && here(prev.id)) return prev.id; try { const eq = (c && c.home && c.home.equipped) || {}; return Object.keys(eq).map(k => eq[k]).find(here) || null; } catch (e) { return null; } };   /* only a pack of the room you are in */
  const curPack = prev => { let c = null; try { c = root.career(); } catch (e) {} return packIn(c, prev); };
  const homeNow = () => { try { return (root.TOPS_S4HOUSE && root.TOPS_S4HOUSE.nh && root.TOPS_S4HOUSE.nh()) || 'penthouse'; } catch (e) { return 'penthouse'; } };
  const homePack = id => { try { const eq = (root.career().home || {}).equipped || {}; return Object.keys(eq).map(k => eq[k]).find(v => PACKS[v] && PACKS[v].home === id) || null; } catch (e) { return null; } };
  const on = id => FLAG && (id === 'penthouse' || ((id === 'lodge' || id === 'shed') && !!homePack(id)));   /* Lodge and Shed run Customise 2.0 only while one of their packs is equipped (8 Dec); their stock plates stay as they are */
  const file = sid => S[sid] && S[sid].pk ? asset(PK_DIR + (S[sid].f || sid) + '.webp') : asset(DIR + 'items/' + (S[sid] && S[sid].f || sid) + '_penthouse.webp');
  const plateOf = pk => pk && PACKS[pk] ? asset(PK_DIR + PACKS[pk].plate) : asset(DIR + PLATE_FILE);
  const LKH = () => root.TOPS_LOOK && root.TOPS_LOOKHOME || null;   /* S5 look: the room pictures (stage or pack) come from tc/look/40home.js, and a pack's rug, oche, light, board and frames are in its picture */
  const plate = prev => LKH() ? LKH().plate(homeNow(), prev) : plateOf(curPack(prev));
  const has = (id, it) => { const sp = it && MAP[it.id]; return on(id) && !!sp && (id === 'penthouse' ? !S[sp].home : S[sp].home === id); };
  const spriteOf = catId => { const sp = catId && MAP[catId]; if (!sp) return null; const hm = homeNow(); return (S[sp].home ? S[sp].home === hm : hm === 'penthouse') ? sp : null; };   /* a sprite only draws in its own room */
  /* HELD_ART: fan and pendant are sold in Lodge and Shed too (setArt is by id for every home) where nothing draws them yet; the clip rail is too small and dark to read against the stock Penthouse plate at 390 wide. All three draw (equip, try-on, packs) but stay off the shelf until Director places them. */
  const HELD_ART = ['ce_clip', 'ce_fan', 'ce_pend'];
  const enable = () => { try { const H = HI(); if (FLAG && H && H.setArt) H.setArt(Object.keys(MAP).filter(k => HELD_ART.indexOf(k) < 0).concat(Object.keys(PACKS))); } catch (e) {} };
  /* what the floor shows: equipped state, with one slot's preview laid over it. Returns the sprites to draw, back to front. */
  function resolve(prev) {
    let c = null; try { c = root.career(); } catch (e) { return []; } const H = HI(); if (!H) return [];
    const eq = {}; Object.keys(SLOTS).forEach(sl => { try { eq[sl] = spriteOf(H.on(c, sl)); } catch (e) { eq[sl] = null; } });
    if (prev && prev.set) { Object.keys(prev.set).forEach(sl => { if (SLOTS[sl]) eq[sl] = spriteOf(prev.set[sl]); }); }   /* a set try-on: every part of the set at once */
    else if (prev && SLOTS[prev.slot]) { eq[prev.slot] = spriteOf(prev.id);
      /* a combined item sitting in the OTHER slot that also covers this one is displaced by what is being tried on */
      Object.keys(SLOTS).forEach(o => { if (o !== prev.slot && eq[o] && S[eq[o]].occ.indexOf(prev.slot) >= 0 && prev.id) eq[o] = null; }); }
    /* a pack brings its own rug, oche platform and ceiling fixture (its default light; the plate has none); a try-on of the pack shows all three */
    const pk = packIn(c, prev), P = pk && (LKH() ? Object.assign({}, PACKS[pk], { wall: [], rug: null, oche: null, light: null }) : PACKS[pk]); let light = null; const ce = eq.ceil && S[eq.ceil] ? eq.ceil : null;   /* the equipped ceiling light replaces a pack's default one; on the stock plate (it has its own rings) a pack's light part is not drawn */
    if (ce && !S[ce].pk) light = P ? (S[ce].kv || ce) : ce; else if (ce && P) light = ce;
    if (P) { if (prev && prev.id === pk) { eq.rug = P.rug; eq.oche = P.oche; } else { if (!eq.rug) eq.rug = P.rug; if (!eq.oche) eq.oche = P.oche; } if (!light || (prev && prev.id === pk)) light = P.light; }   /* a pack with no separate rug or oche equipped brings its own */
    if (eq.rug && S[eq.rug].occ.indexOf('oche') >= 0) eq.oche = null;
    return [].concat(P ? P.wall : [], eq.rug, eq.oche, light).filter(Boolean); }
  /* OCHE DISTANCE (Hayden, 7 Dec, "oche too close to the wall again"): Director's anchors put every oche item on the far edge of the floor quad, 5% of the floor depth from the board wall, which reads
     as a skirting strip. A real oche is 2.37 m from the board, so the item is moved to ~65% of the way down the floor and scaled with the floor's perspective: a homothety about the floor's
     vanishing point (VX, VH, measured from the quad: floor width is linear in y and reaches 0 at y = VH), so the sprite keeps its own proportions and grows as it comes toward the camera.
     oy = the y the item's contact line should land on; ya = where Director drew it; os = a plain scale for the combined rug-and-oche platforms (they are already deep). */
  const ocheXf = d => { if (d.occ.indexOf('oche') < 0) return null; const s = d.oy ? (d.oy - VH) / (d.ya - VH) : d.os || 1; return { s, x: VX + (d.at[0] - VX) * s, y: VH + (d.at[1] - VH) * s, w: d.px[0] / PLATE_W * s }; };
  const placed = d => { const t = ocheXf(d); return t ? { l: t.x, t: t.y, w: t.w } : { l: d.at[0], t: d.at[1], w: d.wf || d.px[0] / PLATE_W }; };
  const imgHtml = sid => { const d = S[sid], p = placed(d); return `<img class="s4cz2-i" data-sp="${sid}" alt="" src="${file(sid)}" decoding="async" style="left:${(p.l * 100).toFixed(3)}%;top:${(p.t * 100).toFixed(3)}%;width:${(p.w * 100).toFixed(3)}%">`; };
  const layerHtml = ids => `<span class="s4cz2-l" aria-hidden="true" data-ids="${ids.join(',')}">${ids.map(imgHtml).join('')}</span>`;
  /* first paint (the house render): drawn straight from the equipped state */
  function layers(id) { if (!on(id)) return ''; return layerHtml(resolve(null)); }
  /* a try-on or a restore: decode every sprite first, then swap, and only if this is still the latest request (selection token) */
  let TOK = 0; const DEC = {};
  const decode = sid => DEC[sid] || (DEC[sid] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { try { im.decode ? im.decode().then(() => res(true), () => res(true)) : res(true); } catch (e) { res(true); } }; im.onerror = () => { delete DEC[sid]; res(false); }; im.src = file(sid); }));
  const decodeUrl = u => DEC['u:' + u] || (DEC['u:' + u] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { try { im.decode ? im.decode().then(() => res(true), () => res(true)) : res(true); } catch (e) { res(true); } }; im.onerror = () => { delete DEC['u:' + u]; res(false); }; im.src = u; }));
  function redraw(st, prev) {
    if (!st) return false; const my = ++TOK, ids = resolve(prev), want = plate(prev), bg = st.querySelector('.s4hh-pl');
    const cur = st.querySelector('.s4cz2-l'), samePlate = !bg || bg.getAttribute('src') === want; if (cur && cur.dataset.ids === ids.join(',') && samePlate) return true;   /* nothing to change */
    /* the plate and the sprites change together, after everything has decoded, and only if this is still the latest request (selection token): a pack never shows half a room */
    Promise.all(ids.map(decode).concat(samePlate ? [] : [decodeUrl(want)])).then(ok => { if (my !== TOK) return;   /* a later pick replaced this one: drop the late load */
      if (ok.some(x => !x)) return;   /* a sprite or plate failed to load: keep what is showing, never a hole */
      const tmp = document.createElement('div'); tmp.innerHTML = layerHtml(ids); const n = tmp.firstChild, old = st.querySelector('.s4cz2-l');
      if (bg && !samePlate) bg.setAttribute('src', want);
      if (old) old.replaceWith(n); else { const pl = st.querySelector('.s4hh-pl'); if (pl) pl.after(n); } });
    return true; }
  const css = `#rbApp .s4cz2-l{position:absolute;inset:0;pointer-events:none;display:block;overflow:hidden}#rbApp .s4cz2-l .s4cz2-i{position:absolute;display:block;height:auto;pointer-events:none;user-select:none}#rbApp .s4cz2-l .s4cz2-i[data-sp^="pw_frames"]{filter:drop-shadow(0 0 .6px rgba(10,6,2,.85)) drop-shadow(0 1.5px 2px rgba(10,6,2,.5))}#rbApp .s4cz2-l .s4cz2-i[data-sp^="pw_board"]{filter:drop-shadow(0 2px 3px rgba(10,6,2,.45))}`;   /* ChatGPT 8 Dec: frames dissolve into timber walls; a dark hairline and a contact shadow separate them */
  try { if (typeof document !== 'undefined' && FLAG && !document.getElementById('s4cz2Css')) { const s = document.createElement('style'); s.id = 's4cz2Css'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } } catch (e) {}
  root.TOPS_CZ2 = { flag: FLAG, on, has, plate, pack: curPack, PACKS, layers, redraw, resolve, enable, MAP, SPRITES: S, file, PLATE_W, PLATE_H };
})(typeof window !== 'undefined' ? window : globalThis);

/* TOPS Season 4 · CUSTOMISE SHEET FOR THE NEW ROOMS (Experience, 6 Dec; Producer: 'pick, buy and equip from the catalogue, tints and glows first').
   Behind ?homenew=1 only: inside a new home (Tui shed, Penthouse, Lodge) the Furnish tab of the house sheet (tc/s4homeslots.js) shows THIS body
   instead of the legacy kit groups. Same sheet, same buy / equip / reset rules (Career's TOPS_HOME.buyCosmetic / equipCosmetic / resetCosmetic, the
   tour-money reserve), same tap-to-try: the items are Career's catalogue 2 (tc/homecat2.js), drawn by Engine's tc/s4homefx.js.
   Only what Engine draws is offered: tints on wall, floor, rug, oche, trophy backdrop and name plates; every glow (trophy lighting, spotlight,
   ceiling cove). Sprite and unit items stay out of the sheet until Director's art lands. Cosmetic only: nothing here is read by the throw. */
(function (root) {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S4H = () => root.TOPS_S4HOUSE || null, FX = () => root.TOPS_S4FX || null;
  const homeId = () => { try { const H = S4H(); return H && H.nh ? H.nh() : null; } catch (e) { return null; } };
  const on = () => !!homeId();
  const DRAWN_T = new Set(['wall', 'floor', 'rug', 'oche', 'tro_back', 'tro_plate']);   // the tint slots Engine draws today
  const GROUPS = [['room', 'Room', [['wall', 'Walls'], ['floor', 'Floor'], ['rug', 'Rug'], ['oche', 'Oche'], ['ceil', 'Ceiling light']]],
    ['display', 'Trophies', [['tro_back', 'Backdrop'], ['tro_plate', 'Name plates'], ['tro_light', 'Lighting'], ['tro_major', 'Spotlight'], ['tro_style', 'Shelf']]], ['sets', 'Room Packs', [['sets', 'Room Packs']]]];
  const CZ = id => root.TOPS_CZ2 && root.TOPS_CZ2.on(id) ? root.TOPS_CZ2 : null;   /* Customise 2.0 (flag): rug and oche offer the sprite items AND the tint-only ones (nobody loses an item, 7 Dec); the tint-only ones draw inside the true rug / throw-line quad until Director's sprites land */
  const itemsAll = id => { let C = []; try { C = root.TOPS_HOMECAT || []; } catch (e) {} const cz = CZ(id); let own = []; try { own = root.career().home.owned || []; } catch (e) {} return C.filter(x => x && (!x.hidden || own.indexOf(x.id) >= 0) && (x.enabled !== false || x.slot === 'tro_style') && x.area === 'room' && (x.homes || []).includes(id) && (cz && (x.slot === 'rug' || x.slot === 'oche') ? (cz.has(id, x) || (x.render === 't' && DRAWN_T.has(x.slot))) : cz && x.slot === 'ceil' ? (cz.has(id, x) || x.render === 'g') : (x.slot === 'tro_style' || x.render === 'g' || (x.render === 't' && DRAWN_T.has(x.slot))))); };   // shelf styles are bought for the slots they add (Career's ladder), whether or not the sprite is drawn yet
  const setsOf = id => { try { const H = root.TOPS_HOMEITEMS, c = root.career(); return (H.BUNDLES || []).filter(b => b.home === id).map(b => { const v = H.bundleView(c, b); return { id: b.id, slot: 'sets', name: b.name, price: v.price, isSet: true, set: v, enabled: true, minStage: 0, category: 'set', homes: [b.home], area: 'room' }; }); } catch (e) { return []; } };
  const itemsOf = (id, slot) => slot === 'sets' ? setsOf(id) : itemsAll(id).filter(x => x.slot === slot).sort((a, b) => (a.minStage - b.minStage) || (a.price - b.price));
  // the groups this home can show: a slot with nothing to pick is left out, so is a group with no slots
  function groups() { const id = homeId(); if (!id) return GROUPS; const out = GROUPS.map(g => [g[0], g[1], g[2].filter(s => itemsOf(id, s[0]).length)]).filter(g => g[2].length); return out.length ? out : GROUPS; }
  /* swatches: a tint is its own colour in the shape of the thing it recolours; a glow is the light itself */
  function swatch(it) {
    if (it.isSet) { const H = root.TOPS_HOMEITEMS, cols = it.set.parts.slice(0, 4).map(p => { const x = (H.homecat() || []).find(y => y.id === p.id); return (x && x.rgb ? x.rgb : [120, 116, 108]).join(','); }); while (cols.length < 4) cols.push(cols[0] || '120,116,108'); return `<i class="sw nhset">${cols.map(k => `<b style="background:rgb(${k})"></b>`).join('')}</i>`; }
    { const cz = CZ(homeId()); if (cz && cz.has(homeId(), it)) return `<i class="sw im fl"><img alt="" src="${esc(cz.file(cz.MAP[it.id]))}"></i>`; }
    const GL = FX() && FX().GL && FX().GL[it.id];
    if (it.render === 'g') { const c = (GL && GL.c || [255, 214, 140]).join(','); return `<i class="sw nhg" style="--g:${c}"><b></b></i>`; }
    if (it.slot === 'tro_style' && root.TOPS_CAB && root.TOPS_CAB.on(homeId())) { const u = root.TOPS_CAB.thumb(it); if (u) return `<i class="sw im th"><img alt="" src="${esc(u)}"></i>`; }   /* Director's before / after for each stage */
    if (it.slot === 'tro_style') return `<i class="sw nhsoon"><b>Look<br>coming</b></i>`;   /* the shelf look arrives with Director's art: say so instead of a grey chip */
    const c = (it.rgb || [120, 116, 108]).join(','), k = it.slot;
    return `<i class="sw nht nht-${esc(k)}" style="--c:rgb(${c});background:rgb(${c})"><b></b></i>`;
  }
  const ownSw = `<i class="sw stock"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M3 11l9-7 9 7'/><path d='M5 10v10h14V10'/></svg></i>`;
  const hint = { wall: 'Recolours the back wall. The board, cards and door stay as drawn.', floor: 'Recolours the floor round the rug.', rug: 'Recolours the rug.', oche: 'The throw line.', ceil: 'A warm wash from the ceiling.',
    tro_back: 'The wall behind your trophies.', tro_plate: 'The plate under each trophy.', tro_light: 'How your trophies are lit.', tro_major: 'A spotlight on your Major wins.', tro_style: 'A new shelf style holds more trophies on the wall.' };
  /* the shelf upgrade adds slots (Hayden 6 Dec, doc 121/123): say what the wall holds now and what the next style adds. The numbers are Career's pure ladder, the count is Engine's shelfUps. */
  /* SAVE FOR THIS (doc 135/136): one pinned item or set, with progress and 'about N events away' (Career's target() does the maths) */
  function targetBar() { try { const H = root.TOPS_HOMEITEMS, t = H && H.target && H.target(root.career()); if (!t) return '';
    const when = t.ready ? 'You can afford it now' : t.events ? 'About ' + t.events + ' event' + (t.events === 1 ? '' : 's') + ' away' : 'Win some events to get there';
    return `<div class="nh-tgt" role="group" aria-label="Saving for ${esc(t.name)}"><div class="hd"><b>Saving for ${esc(t.name)}</b><button type="button" data-save-clear="1" aria-label="Stop saving for this">Stop</button></div><div class="bar" aria-hidden="true"><i style="width:${t.pct}%"></i></div><small>$${Math.round(t.spend).toLocaleString('en-NZ')} of $${Math.round(t.price).toLocaleString('en-NZ')} \u00b7 ${when}</small></div>`; } catch (e) { return ''; } }
  function shelfBar() {
    try { const V = window.TOPS_S4TVIEW, I = window.TOPS_HOMEITEMS; if (!V || !V.shelfSlots || !I || !I.shelfUps) return '';
      const n = I.shelfUps(career()), L = V.SHELF_LADDER, now = V.shelfSlots(n), nx = V.shelfSlots(n + 1), max = L[L.length - 1];
      const dots = L.map((v, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
      return `<div class="nh-shelf" role="status"><div class="hd"><b>${nx > now ? `${now} to ${nx} trophy slots` : `${now} trophy slots, the most`}</b><span>${nx > now ? `Next style: +${nx - now}` : `MAX CAPACITY · ${now} TROPHIES`}</span></div><div class="dots" aria-hidden="true">${dots}</div><small>Wall now holds ${now}. Your newest trophies stand there and the rest stay safe in the cabinet. Each new shelf stage adds 2 slots, one step at a time.</small></div>`; } catch (e) { return ''; }
  }
  function body(c) {
    const id = homeId(), G = groups(), S = c.SEL, g = G.find(x => x[0] === S.grp) || G[0]; S.grp = g[0]; if (!g[2].some(x => x[0] === S.slot)) S.slot = g[2][0][0];
    const items = itemsOf(id, S.slot), sls = g[2].length > 1 ? `<span class="sl" role="tablist" aria-label="${esc(g[1])}">${g[2].map(x => `<button type="button" role="tab" aria-selected="${x[0] === S.slot}" data-sl="${x[0]}">${esc(x[1])}</button>`).join('')}</span>` : '';
    const nm = (g[2].find(x => x[0] === S.slot) || [0, S.slot])[1];
    return `<div class="nhg${G.length > 2 ? ' n3' : ''}" role="tablist" aria-label="Groups">${G.map(x => `<button type="button" role="tab" aria-selected="${x[0] === g[0]}" data-gp="${x[0]}">${esc(x[1])}</button>`).join('')}</div>
      <div class="gp one nhs" role="tablist" aria-label="${esc(g[1])}"${S.slot === 'sets' ? ' hidden' : ''}><span class="sl">${g[2].map(x => `<button type="button" role="tab" aria-selected="${x[0] === S.slot}" data-sl="${x[0]}">${esc(x[1])}</button>`).join('')}</span></div>
      ${S.slot === 'tro_style' ? shelfBar() : ''}${targetBar()}
      <div class="rw" role="listbox" aria-label="${esc(nm)}">${S.slot === 'sets' ? '' : c.tileHtml(ownSw, c.state(null), null, 'Room’s own')}${items.map(it => c.tileHtml(swatch(it), c.state(it), it)).join('')}</div>
      <div class="hs-ac">${c.action()}</div>`;
  }
  // the try-on: redraw this home's fit-out layer with the previewed item in place of what is equipped (tc/s4homefx.js layers(id, T, prev))
  function redraw(st, h, prev) {
    const id = homeId(); if (!id || h.dataset.home !== id || !FX()) return false;
    let T = null, html = ''; try { T = S4H().tz(id); } catch (e) {} try { html = FX().layers(id, T, prev ? { slot: prev.slot, id: prev.id || null, set: prev.set } : null) || ''; } catch (e) {}
    const old = st.querySelector('.s4fx-l'), tmp = document.createElement('div'); tmp.innerHTML = html; const n = tmp.firstChild;
    if (old) { if (n) old.replaceWith(n); else old.remove(); } else if (n) { const pl = st.querySelector('.s4hh-pl'); if (pl) pl.after(n); }
    { const cz = CZ(id); if (cz) cz.redraw(st, prev ? { slot: prev.slot, id: prev.id || null, set: prev.set } : null); }
    try { root.TOPS_SHELFX && root.TOPS_SHELFX.redraw(st, id, prev ? { slot: prev.slot, id: prev.id || null } : null); } catch (e) {}
    try { root.TOPS_LOOK && root.TOPS_LOOKHOME && root.TOPS_LOOKHOME.preview(st, id, prev || null); } catch (e) {}
    try { root.TOPS_CAB && root.TOPS_CAB.redraw(st, id, prev ? { slot: prev.slot, id: prev.id || null } : null); } catch (e) {}   /* the Penthouse cabinet ladder: stage looks, backing panels, open slots */   /* shelf try-on: the capacity made visible (tc/s4shelf.js) */
    return true; }
  /* where to look: the sheet reframes the room on the slot being edited (frameRoom in s4homeslots.js). Fractions of the plate: [y0, y1] and x. */
  function band(sl) {
    const id = homeId(), F = FX() && FX().FX && FX().FX[id]; let T = null; try { T = S4H().tz(id); } catch (e) {} if (!F) return null;
    const mid = r => (r[0] + r[2]) / 2, inner = T && T.boxes && T.boxes.inner;
    if (sl === 'floor') return { y: [F.fj, 1], x: .5 };
    if (sl === 'rug') return { y: [F.rug[1] - .06, F.rug[3] + .02], x: mid(F.rug) };
    if (sl === 'oche') return { y: [F.oche[1] - .1, F.oche[3] + .05], x: mid(F.oche) };
    if (sl === 'wall') return { y: [.06, F.fj], x: mid(F.board) };
    if (sl === 'ceil') return { y: [0, .3], x: .5 };
    if (/^tro_(style|back)$/.test(sl) && inner && root.TOPS_CAB && root.TOPS_CAB.on(id)) return { y: [inner[1] - .04, inner[3] + .05], x: mid(inner) };   /* the cabinet ladder frames the whole cabinet */
    if (sl === 'tro_style' && T && T.slots) { const w = T.slots.filter(q => q.k === 'wall'); if (w.length) { const cx = w.reduce((t, q) => t + q.x, 0) / w.length, bs = w[0].base; return { y: [bs - .24, bs + .05], x: cx }; } }   /* the shelf style frames the wall shelf it changes */
    if (/^tro_/.test(sl) && inner) return { y: [inner[1] - .03, inner[3] + .03], x: mid(inner) };
    return null; }
  const css = `#rbApp .s4hs-sh .nhg{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0 0 8px;padding:3px;border-radius:12px;background:#0f1013;border:1px solid rgba(255,255,255,.08)}
    #rbApp .s4hs-sh .nhg button{min-height:40px;border-radius:9px;font:700 13px/1 var(--s4hb,inherit);letter-spacing:.06em;text-transform:uppercase;color:#a3a6ad;background:transparent;border:0}
    #rbApp .s4hs-sh .nhg button[aria-selected="true"]{background:#f1f2f4;color:#101114}
    #rbApp .s4hs-sh .nhs .sl{display:contents}
    #rbApp .s4hs-sh .hs-tl .sw.im.fl{width:78px;height:36px;border-radius:8px;background:radial-gradient(120% 140% at 50% 20%,#3a3d46,#1d1f25)}#rbApp .s4hs-sh .hs-tl .sw.im.fl img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
    #rbApp .s4hs-sh .hs-tl .sw.nhsoon{position:relative;display:flex;align-items:center;justify-content:center;background:#14151a;box-shadow:inset 0 0 0 1px rgba(242,195,91,.5)}#rbApp .s4hs-sh .hs-tl .sw.nhsoon b{font:700 9px/1.1 var(--s4hb,inherit);letter-spacing:.06em;text-transform:uppercase;color:#f2c35b;text-align:center}
    #rbApp .s4hs-sh.nh .tb [data-tb="rp"],#rbApp .s4hs-sh.nh .tb [data-tb="rv"],#rbApp .s4hs-sh.nh .hs-phs{display:none}
    #rbApp .s4hs-sh .hs-tl .sw.nht,#rbApp .s4hs-sh .hs-tl .sw.nhg{position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
    #rbApp .s4hs-sh .hs-tl .sw.nhg{background:#14151a;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
    #rbApp .s4hs-sh .hs-tl .sw.nhg b{position:absolute;inset:0;background:radial-gradient(circle at 50% 38%,rgba(var(--g),.95) 0,rgba(var(--g),.55) 38%,rgba(var(--g),0) 74%)}
    #rbApp .s4hs-sh .hs-tl .sw.nht b{position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.22),rgba(255,255,255,0) 55%,rgba(0,0,0,.28))}
    #rbApp .s4hs-sh .hs-tl .sw.nht-floor b{background:repeating-linear-gradient(90deg,rgba(0,0,0,.28) 0 2px,transparent 2px 9px),linear-gradient(rgba(255,255,255,.18),rgba(0,0,0,.25))}
    #rbApp .s4hs-sh .hs-tl .sw.nht-rug{border-radius:50%/36%}#rbApp .s4hs-sh .hs-tl .sw.nht-rug b{border-radius:inherit;box-shadow:inset 0 0 0 3px rgba(255,255,255,.22)}
    @media (max-height:650px){#rbApp .s4hs-sh .nh-shelf small{display:none}#rbApp .s4hs-sh .nh-shelf{padding-top:8px;padding-bottom:8px}}
    #rbApp .s4hs-sh .hs-tl .sw.nht-tro_plate{height:20px;margin:9px 0;border-radius:3px}#rbApp .s4hs-sh .hs-tl .sw.nht-oche{height:12px;margin:13px 0;border-radius:2px}`;
  try { if (typeof document !== 'undefined' && !document.getElementById('s4czCss')) { const s = document.createElement('style'); s.id = 's4czCss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } } catch (e) {}
  const API = { on, groups, body, redraw, band, itemsOf, swatch };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_NHCZ = API;
})(typeof window !== 'undefined' ? window : globalThis);

/* TOPS Season 4 · SHELF PREVIEW, honest interim (Engine, 6 Dec night; Hayden: "previewing Floating glass shelves shows the SAME wooden shelf, nothing changes").
   Until Director's shelf art lands, trying a shelf style on shows what it really changes, the capacity: a ghost shelf stands over the wall shelf with every
   slot you would have, your newest trophies standing in them, the NEW slots lit gold, and a 'Look coming' tag so it never looks broken. Buy is untouched.
   Preview only: draws a layer, writes nothing (save, ownership, bank), cleared when you pick another item or close the sheet.
   ART TABLE (Director's shelf art drops in here, a table change): ART[styleId][homeId] = { file, w, at: [cx, base] }  w = width as a fraction of the plate,
   at = bottom-centre anchor on the shelf line (fractions of the plate). With an entry, the sprite is drawn in place of the ghost chrome and the 'Look coming' tag goes. */
(function (root) {
  'use strict';
  const ART = {};   /* e.g. ts_glassf: { penthouse: { file: 's3/town/art/home/shelf/ts_glassf_penthouse.webp', w: .2, at: [.30, .58] } } */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = v => (v * 100).toFixed(2) + '%';
  const asset = u => { try { return root.TOPS_S3_IMG ? root.TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const H = () => root.TOPS_S4HOUSE || null, V = () => root.TOPS_S4TVIEW || null, I = () => root.TOPS_HOMEITEMS || null;
  function ups() { try { return I().shelfUps(root.career()); } catch (e) { return 0; } }
  function layerFor(id, prev) {
    if (!prev || prev.slot !== 'tro_style' || !prev.id) return '';
    const h = H(), v = V(); if (!h || !v || !h.tz || !h.ranked) return ''; const T = h.tz(id); if (!T || !T.slots) return '';
    const walls = T.slots.filter(s => s.k === 'wall'); if (!walls.length) return '';
    let owned = false; try { owned = root.career().home.owned.indexOf(prev.id) >= 0; } catch (e) {}
    const n = ups(), now = v.shelfSlots(n); let st = 0; try { st = I().shelfStage(prev.id); } catch (e) {} const nx = !owned && st === n + 1 ? v.shelfSlots(n + 1) : now;   /* doc 132: only the NEXT stage adds slots; any other look shows the wall you have */
    const w0 = walls[0], sw = w0.w, sh = w0.h, pitch = walls.length > 1 ? Math.abs(walls[1].x - walls[0].x) : sw * 1.1, cx = walls.reduce((a, s) => a + s.x, 0) / walls.length, base = w0.base;
    const COLS = 3, cols = Math.min(COLS, nx), rows = Math.ceil(nx / COLS), rowH = sh + .014, art = ART[prev.id] && ART[prev.id][id];
    if (!art) return '';   /* no Director art yet: draw nothing on the wall (Hayden, v5.87: the ghost block sat over the dartboard); the sheet's capacity card says what the style adds */
    let ranked = []; try { ranked = h.ranked().filter(x => (x.cls || (x.id === 'palace' ? 'world' : 'standard')) !== 'world'); } catch (e) {}
    const px0 = cx - cols * pitch / 2 - .012, pw = cols * pitch + .024, py0 = base - rows * rowH - .012, ph = rows * rowH + .02;
    let out = `<span class="s4sx-p${art ? ' art' : ''}" style="left:${P(px0)};top:${P(py0)};width:${P(pw)};height:${P(ph)}"></span>`;
    if (art) out += `<img class="s4sx-a" alt="" src="${esc(asset(art.file))}" style="left:${P(art.at[0])};top:${P(art.at[1])};width:${P(art.w)}">`;
    for (let i = 0; i < nx; i++) { const r = Math.floor(i / COLS), c = i % COLS, inRow = Math.min(COLS, nx - r * COLS), x = cx + (c - (inRow - 1) / 2) * pitch, b = base - r * rowH, nw = i >= now, t = ranked[i];
      out += `<span class="s4sx-s${nw ? ' nw' : ''}" style="left:${P(x - sw / 2)};top:${P(b - sh)};width:${P(sw)};height:${P(sh)}">${t ? `<img alt="" src="${esc(asset('assets/cards/' + t.img + '.webp'))}">` : ''}</span>`; }
    out += `<span class="s4sx-t" style="left:${P(px0)};top:${P(base + .014)}">${nx > now ? `${now} → ${nx} slots` : `${now} slots`}${art ? '' : ' · Look coming'}</span>`;
    return `<span class="s4sx-l" aria-hidden="true" data-cx="${cx.toFixed(4)}">${out}</span>`; }
  function redraw(st, id, prev) { if (!st) return; const old = st.querySelector('.s4sx-l'); let html = ''; try { html = layerFor(id, prev); } catch (e) {}
    if (!html) { if (old) old.remove(); return; } const tmp = document.createElement('div'); tmp.innerHTML = html; const n = tmp.firstChild;
    if (old) old.replaceWith(n); else st.appendChild(n); }
  const css = `#rbApp .s4sx-l{position:absolute;inset:0;pointer-events:none;z-index:6}#rbApp .s4sx-l .s4sx-p{position:absolute;border-radius:6px;background:rgba(12,12,16,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 6px 16px rgba(0,0,0,.45)}
    #rbApp .s4sx-l .s4sx-a{position:absolute;display:block;height:auto;transform:translate(-50%,-100%)}
    #rbApp .s4sx-l .s4sx-s{position:absolute;display:block;border-radius:3px;box-shadow:inset 0 -2px 0 rgba(255,255,255,.28)}#rbApp .s4sx-l .s4sx-s img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:bottom}
    #rbApp .s4sx-l .s4sx-s.nw{outline:2px dashed #f2c35b;outline-offset:1px;background:rgba(242,195,91,.2);animation:s4sxP 1.6s ease-in-out infinite alternate}#rbApp .s4sx-l .s4sx-s.nw img{opacity:.4;filter:grayscale(.55)}
    #rbApp .s4sx-l .s4sx-t{position:absolute;white-space:nowrap;font:700 10px/1 var(--s4hb,inherit);letter-spacing:.08em;text-transform:uppercase;color:#1a1305;background:#f2c35b;border-radius:4px;padding:3px 5px;font-size:9px}
    @keyframes s4sxP{from{background:rgba(242,195,91,.08)}to{background:rgba(242,195,91,.26)}}@media (prefers-reduced-motion:reduce){#rbApp .s4sx-l .s4sx-s.nw{animation:none}}`;
  try { if (typeof document !== 'undefined' && !document.getElementById('s4sxCss')) { const s = document.createElement('style'); s.id = 's4sxCss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } } catch (e) {}
  root.TOPS_SHELFX = { redraw, layerFor, ART };
})(typeof window !== 'undefined' ? window : globalThis);

/* TOPS Season 4 · THE TROPHY CABINET LADDER (Engine, 7 Dec; Hayden approved Career doc 132 + Director doc 21). The Penthouse cabinet on the right is the display: the wall ledge holds 3, and each
   shelf stage opens 2 more cabinet slots, bottom bay first, left to right; unopened slots stay under a dust sheet. The six stage LOOKS (lit bay, plinths, spots, nameplates, glass doors, crown) are
   Director's sprites layered over the empty plate; the backdrop is a real panel behind the shelves. Preview and equipped are separate (nothing here writes); the reveal on a real upgrade is under 2 s
   and skippable by tap. Table-driven: another home's ladder is a new HOME row. Penthouse only until Director delivers Lodge and Shed. */
(function (root) {
  'use strict';
  const HOME = 'penthouse', DIR = 's3/town/art/home/cabinet/', PW = 1280, PH = 853, REVEAL_MS = 1900;
  const asset = u => { try { return root.TOPS_S3_IMG ? root.TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const I = () => root.TOPS_HOMEITEMS || null, V = () => root.TOPS_S4TVIEW || null;
  const on = id => id === HOME && !!(root.TOPS_CZ2 && root.TOPS_CZ2.on(id));
  const BX = 845, BW = 262, BAYTOP = [196, 289, 386, 483], SX = [902, 972, 1043], BASE = [278, 373, 469, 571];   /* bay sprites are 262 wide at x 845; slot x and base rows in plate px */
  const ORDER = [9, 10, 11, 6, 7, 8, 3, 4, 5, 0, 1, 2];   /* home_new.json trophy.slots index, in the order a cabinet opens: bottom bay first, left to right */
  const CROP = [0, 92, 162, 262];   /* where a dust sheet starts (px from the bay's left) with 0 / 1 / 2 / 3 slots open */
  const BACK = { tb_felt: 'felt', tb_navy: 'navy', tb_mirror: 'mirror', tb_silk: 'silk', tb_royal: 'royal', tb_gold: 'gold' };
  const RAISE = 10;   /* a trophy on a plinth stands 10 px higher */
  const f = n => asset(DIR + n + '_penthouse.webp'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pos = (x, y, w) => `left:${(x / PW * 100).toFixed(3)}%;top:${(y / PH * 100).toFixed(3)}%;width:${(w / PW * 100).toFixed(3)}%`;
  const rowOpen = (r, open) => clamp(open - 3 * (3 - r), 0, 3);
  let PREV = null, RV = null, TOK = 0, TMR = 0;
  /* what the cabinet shows: equipped state with one slot's preview laid over it */
  function state(prev) {
    let c = null; try { c = root.career(); } catch (e) { return null; } const It = I(), Vv = V(); if (!It || !Vv || !It.shelfStage) return null;
    let n = 0, look = 0, back = null; try { n = It.shelfUps(c); } catch (e) {} try { look = It.shelfStage(It.on(c, 'tro_style')) | 0; } catch (e) {} try { back = BACK[It.on(c, 'tro_back')] || null; } catch (e) {}
    let cap = Vv.shelfSlots(n), show = false, showNote = '';
    if (prev && prev.slot === 'tro_style') { look = prev.id ? It.shelfStage(prev.id) | 0 : 0;
      if (look === n + 1) cap = Vv.shelfSlots(look); else if (look > n + 1) { show = true; showNote = 'showroom'; } }   /* a stage you cannot buy yet is shown with the whole cabinet open, so you see the look */
    if (prev && prev.slot === 'tro_back') { back = BACK[prev.id] || null; show = true; }   /* a backdrop is judged on open bays, not under a dust sheet */
    if (look === 5) back = 'black'; if (look >= 6) back = 'bronze';   /* the glass and the crown fix their own backing */
    const openT = clamp(cap - 3, 0, 12);
    return { n, look, back, cap, openT, openV: show ? 12 : openT, showNote, forced: look >= 5 };
  }
  const img = (cls, n, x, y, w, extra) => `<img class="cab ${cls}" alt="" src="${f(n)}" style="${pos(x, y, w)};${extra || ''}">`;
  const maskFor = (a, b, hemA) => { const h = 3.8, A = (a / BW * 100), B = (b / BW * 100), st = [];
    st.push(a > 0 ? `transparent ${A.toFixed(2)}%,#000 ${(A + h).toFixed(2)}%` : '#000 0%'); st.push(b < BW ? `#000 ${B.toFixed(2)}%,transparent ${(B + h).toFixed(2)}%` : '#000 100%');
    const g = `linear-gradient(90deg,${st.join(',')})`; return `-webkit-mask-image:${g};mask-image:${g};`; };
  /* a dust sheet's lower hem is the art's own jagged edge: fade it out so it reads as cloth, not a stair-stepped cut (ChatGPT 7 Dec: ragged lower edges) */
  const sheetMask = (a, b) => { const x = maskFor(a, b).replace(/^-webkit-mask-image:([^;]+);mask-image:[^;]+;$/, '$1'), v = 'linear-gradient(180deg,#000 0,#000 86%,transparent 99%)'; return `-webkit-mask-image:${x},${v};mask-image:${x},${v};-webkit-mask-composite:source-in;mask-composite:intersect;`; };
  const sheet = (r, from, to, cls, extra) => img('sh' + (cls ? ' ' + cls : ''), 'bay_locked_' + (r + 1), BX, BAYTOP[r], BW, sheetMask(CROP[from], CROP[to]) + (extra || ''));
  function build(S, rv) {
    let b = '', t = '';
    if (S.back) b += img('cb', 'back_' + S.back, BX, 196, BW);
    for (let r = 0; r < 4; r++) { const op = rowOpen(r, S.openV), was = rv ? rowOpen(r, rv.oldOpen) : op;
      if (op < 3) b += sheet(r, op, 3);
      if (rv && was < op) b += sheet(r, was, op, 'gh', `--d:${(.05 + .08 * (3 - r)).toFixed(2)}s;`);   /* the sheet that lifts */
      if (S.look >= 3 && op > 0) { const e = op < 3 ? SX[op - 1] + 35 - BX : BW; b += img('sp', 'spot_bay_' + (r + 1), BX, BAYTOP[r], BW, maskFor(0, e)); }
      for (let c = 0; c < op; c++) { const nw = rv && c >= was && was < op, d = nw ? `--d:${(.45 + .1 * (c - was) + .08 * (3 - r)).toFixed(2)}s;` : '';
        if (S.look >= 2) b += img('pl' + (nw ? ' nw' : ''), 'plinth', SX[c] - 30, BASE[r] - 12, 60, d);
        if (S.look >= 4) { b += img('np' + (nw ? ' nw' : ''), 'nameplate2', SX[c] - 25, BASE[r] - 9, 50, d); b += `<i class="cab gl${nw ? ' nw' : ''}" style="left:${((SX[c] - 30) / PW * 100).toFixed(3)}%;top:${((BASE[r] - 12) / PH * 100).toFixed(3)}%;width:${(60 / PW * 100).toFixed(3)}%;${d}"></i>`; } } }
    if (S.look >= 5) { t += img('dr', S.look >= 6 ? 'cab_doors_crown2' : 'cab_doors', BX, 196, BW); if (S.look === 5) t += img('wl', 'white_light', BX, 196, BW); }
    if (S.look >= 6) { t += img('cd', 'crown_downlights', BX, 196, BW); t += img('cf', 'crown_frame2', 822, 164, 308); t += img('fg', 'crown_floor_glow', 766, 578, 420); }
    if (rv) t += `<span class="cab-chip" role="status"><b>DISPLAY UPGRADED</b><small>${rv.from} to ${rv.to} · +${rv.to - rv.from} trophy slots</small></span><span class="cab-skip" aria-hidden="true"></span>`;
    const lk = rv && rv.look ? ' lk' : '';
    return `<span class="s4cab-b${rv ? ' rv' : ''}${lk}" aria-hidden="true" data-look="${S.look}" data-open="${S.openV}">${b}</span><span class="s4cab-t${rv ? ' rv' : ''}${lk}" aria-hidden="true">${t}</span>`;
  }
  const live = () => RV && Date.now() < RV.until;
  function layers(id) { if (!on(id)) return ''; const S = state(null); if (!S) return ''; const rv = live() ? RV : null; if (rv) arm(); return build(S, rv); }
  /* the trophies: which slots may hold one, and how high they stand */
  function plan() { const S = state(PREV); if (!S) return null; return { open: ORDER.slice(0, S.openT), raise: S.look >= 2 ? RAISE / PH : 0, newIx: live() ? new Set(ORDER.slice(RV.oldOpen, RV.newOpen)) : null }; }
  const srcs = html => (html.match(/src="[^"]+"/g) || []).map(s => s.slice(5, -1));
  const DEC = {};
  const decode = u => DEC[u] || (DEC[u] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { try { im.decode ? im.decode().then(() => res(true), () => res(true)) : res(true); } catch (e) { res(true); } }; im.onerror = () => { delete DEC[u]; res(false); }; im.src = u; }));
  function put(st, html) {
    const tmp = document.createElement('div'); tmp.innerHTML = html; const nb = tmp.querySelector('.s4cab-b'), nt = tmp.querySelector('.s4cab-t');
    const ob = st.querySelector('.s4cab-b'), ot = st.querySelector('.s4cab-t');
    if (ob) ob.replaceWith(nb); else { const a = st.querySelector('.s4cz2-l') || st.querySelector('.s4hh-pl'); if (a) a.after(nb); }
    if (ot) ot.replaceWith(nt); else if (nb) nb.after(nt); }
  function trophies(st, id) { try { const H = root.TOPS_S4HOUSE; if (!H || !H.trophyHtml) return; const old = st.querySelector('.s4hh-tz'); if (!old) return;
    const sig = JSON.stringify((plan() || {}).open || []) + (live() ? 'r' : ''); if (old.dataset.cabSig === sig) return;
    const tmp = document.createElement('div'); tmp.innerHTML = H.trophyHtml(id) || ''; const n = tmp.firstChild; if (!n) return; n.dataset.cabSig = sig; old.replaceWith(n); } catch (e) {} }
  /* try-on or restore: decode every sprite first, then swap, only if this is still the latest request */
  function redraw(st, id, prev) {
    if (!st || !on(id)) return false; PREV = prev && (prev.slot === 'tro_style' || prev.slot === 'tro_back') ? { slot: prev.slot, id: prev.id || null } : null;
    const S = state(PREV); if (!S) return false; const my = ++TOK, html = build(S, live() ? RV : null);
    const cur = st.querySelector('.s4cab-b'); if (cur && !live() && cur.outerHTML + (st.querySelector('.s4cab-t') || { outerHTML: '' }).outerHTML === html) { trophies(st, id); return true; }
    Promise.all(srcs(html).map(decode)).then(ok => { if (my !== TOK) return; if (ok.some(x => !x)) return; put(st, html); trophies(st, id); if (live()) arm(); }); return true; }
  /* the reveal: on a real upgrade the new state is already saved; the sheet lifts, the new plinths settle, the trophies step up, a chip says what changed. Skippable by tap. */
  function end() { clearTimeout(TMR); RV = null; try { document.querySelectorAll('#rbApp .s4cab-b,#rbApp .s4cab-t').forEach(e => e.classList.remove('rv', 'lk')); document.querySelectorAll('#rbApp .cab.gh,#rbApp .cab-chip,#rbApp .cab-skip').forEach(e => e.remove()); document.querySelectorAll('#rbApp .cab.nw,#rbApp .tr.cab-nw').forEach(e => e.classList.remove('nw', 'cab-nw')); } catch (e) {} }
  function arm() { clearTimeout(TMR); TMR = setTimeout(end, Math.max(60, RV ? RV.until - Date.now() : 0)); }
  function reveal(d) {
    try { if (!d || !(d.gained > 0)) return; const id = root.TOPS_S4HOUSE && root.TOPS_S4HOUSE.nh && root.TOPS_S4HOUSE.nh(); if (!on(id)) return;
      let look = false; try { const c = root.career(); look = !!(d.id && I().on(c, 'tro_style') === d.id); } catch (e) {}
      RV = { oldOpen: clamp(d.slotsFrom - 3, 0, 12), newOpen: clamp(d.slotsTo - 3, 0, 12), from: d.slotsFrom, to: d.slotsTo, look, until: Date.now() + REVEAL_MS }; arm();
      setTimeout(() => { const st = document.querySelector('#rbApp .s4hh-stage'); if (st && live()) { PREV = null; const S = state(null); if (S) { put(st, build(S, RV)); trophies(st, id); } } }, 0);
    } catch (e) {} }
  try { if (typeof window !== 'undefined') { window.addEventListener('tops:shelf-upgrade', e => reveal(e && e.detail)); document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('.cab-skip')) { e.stopPropagation(); e.preventDefault(); end(); } }, true); } } catch (e) {}
  /* a one-line note for the Customise preview when it is not the whole story */
  function note(it) { try { if (!on(HOME) || !it) return ''; const S = state(null); if (it.slot === 'tro_back' && S && S.forced) return ' · your glass cabinet keeps its own backing';
    if (it.slot === 'tro_style') { const st = I().shelfStage(it.id) | 0, n = I().shelfUps(root.career()); if (st > n + 1) return ' · shown fully open, buy the stage before first'; } } catch (e) {} return ''; }
  function thumb(it) { try { const st = I().shelfStage(it.id) | 0; return st ? asset(DIR + 'thumb_ba_stage' + st + '.webp') : ''; } catch (e) { return ''; } }
  const css = `#rbApp .s4cab-b,#rbApp .s4cab-t{position:absolute;inset:0;pointer-events:none;display:block}#rbApp .s4cab-b{z-index:1}#rbApp .s4cab-t{z-index:3}
    #rbApp .s4cab-b .cab,#rbApp .s4cab-t .cab{position:absolute;display:block;height:auto;pointer-events:none;user-select:none}#rbApp .s4cab-b .cab.gl{height:max(1px,.12%);background:#d9b45e;opacity:.9}
    #rbApp .s4cab-b.rv .cab.gh{animation:cabLift .7s ease-in .05s both;animation-delay:var(--d,.05s)}#rbApp .s4cab-b.rv .cab.nw{animation:cabIn .45s ease-out both;animation-delay:var(--d,.5s)}
    #rbApp .s4cab-b.lk,#rbApp .s4cab-t.lk{animation:cabFade .7s ease-out both}#rbApp .s4hh-tz .tr.cab-nw{animation:cabPop .38s cubic-bezier(.2,.9,.3,1.2) both;animation-delay:var(--d,.8s)}
    #rbApp .cab-chip{position:absolute;left:76%;top:35%;transform:translateX(-50%);z-index:4;text-align:center;white-space:nowrap;padding:5px 9px;border-radius:9px;background:rgba(14,15,18,.9);border:1px solid #f2d58a;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.5);opacity:0;animation:cabChip .62s ease-out 1.25s both;pointer-events:none}
    #rbApp .cab-chip b{display:block;font:800 10px/1.1 var(--s4hb,inherit);letter-spacing:.1em;color:#f2d58a}#rbApp .cab-chip small{display:block;margin-top:2px;font:700 11px/1.1 var(--s4hb,inherit)}
    #rbApp .cab-skip{position:absolute;inset:0;z-index:9;pointer-events:auto;cursor:pointer}
    #rbApp .s4hs-sh .hs-tl .sw.im.th{width:78px;height:44px;border-radius:8px;overflow:hidden;background:#14151a;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}#rbApp .s4hs-sh .hs-tl .sw.im.th img{width:100%;height:100%;object-fit:cover;display:block}
    @keyframes cabLift{from{opacity:1;transform:none}to{opacity:0;transform:translateY(-16%)}}@keyframes cabIn{from{opacity:0;transform:translateY(40%)}to{opacity:1;transform:none}}
    @keyframes cabFade{from{opacity:.25}to{opacity:1}}@keyframes cabPop{from{opacity:0;transform:translateY(7px) scale(.92)}to{opacity:1;transform:none}}@keyframes cabChip{0%{opacity:0;transform:translate(-50%,6px)}30%{opacity:1;transform:translate(-50%,0)}75%{opacity:1}100%{opacity:0}}
    @media (prefers-reduced-motion:reduce){#rbApp .s4cab-b.rv .cab,#rbApp .s4cab-b.lk,#rbApp .s4cab-t.lk,#rbApp .s4hh-tz .tr.cab-nw{animation:none!important}#rbApp .s4cab-b.rv .cab.gh{display:none}}`;
  try { if (typeof document !== 'undefined' && !document.getElementById('s4cabCss')) { const s = document.createElement('style'); s.id = 's4cabCss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } } catch (e) {}
  root.TOPS_CAB = { on, layers, redraw, plan, note, thumb, state, reveal, end, ORDER, HOME };
})(typeof window !== 'undefined' ? window : globalThis);
