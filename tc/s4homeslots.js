/* House hub, small upgrades (Producer 11:47, Hayden priority, agreed with ChatGPT): a SLOT RENDERER over the stage plate, HTML/CSS only.
   Layers, back to front, all in % of the plate (so they ride the room's cover crop like the markers):
     the plate / wall paint (a tint through the stage's wall mask, blend 'color' keeps the plate's light and shade) / floor items (rug, oche)
     / wall items (surround, board, frames, deco, plant) / trophy display / lighting (a fixture + a CSS light) / then the player still and
     the four markers (tc/s4house.js draws those).
   Data, each with a seam for its owner:
     - the catalogue (id, cat, group, name, price, minStage, slot, asset): Career's game data as window.TOPS_HOMECAT; until it lands, the
       placeholder list below (PH) with drawn placeholder looks.
     - the slot manifest per stage + overlay assets + wall masks: Director's, as home_int_<id>.slots.json beside the plate (listed in HAVE,
       so nothing is fetched until it exists: no 404s); until then each stage's slots come from its hotspot boxes (same-plot rooms).
     - the save: career().home.owned [ids] and career().home.equipped {slot: id} (Producer's shape; the stage stays home.tier, Career's).
       Buying follows the house rule: the tour money (TOPS_HOME.reserve) always stays in the bank.
   The sheet: the strip's Renovate opens Customise | Renovation. Customise: Darts (board, surround, oche), Decor (paint, plants, rugs,
   wall deco), Lighting, Displays (card frames, trophy display). Tapping an item previews it in the room straight away; BUY & EQUIP · $20
   with the bank after purchase; owned items re-equip free; closing puts the room back as it was. A new item lands with a small sparkle
   (reduced motion: an instant swap); the big reveal stays for structural stages (Renovation). */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { return localStorage.getItem('tops_s4') === '1' || new URLSearchParams(location.search).get('s4') === '1'; } catch (e) { return false; } })();   /* Career's launch build decides (TOPS_LAUNCH.s4) */
  if (!FLAG || !window.TOPS_HOME) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-NZ');
  const asset = u => { try { return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const H = window.TOPS_HOME;
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  // ---------- groups and slots ----------
  const GROUPS = [['darts', 'Darts', [['board', 'Board'], ['surround', 'Surround'], ['oche', 'Oche']]],
    ['decor', 'Decor', [['paint', 'Paint'], ['plant', 'Plants'], ['rug', 'Rugs'], ['deco', 'Wall deco']]],
    ['light', 'Lighting', [['light', 'Lighting']]],
    ['display', 'Displays', [['frames', 'Card frames'], ['trophy', 'Trophy display']]]];
  const GROUPS_KIT = [['darts', 'Darts', [['board', 'Board'], ['surround', 'Surround'], ['oche', 'Oche']]],
    ['decor', 'Decor', [['room_style', 'Room style'], ['paint', 'Paint'], ['plant_floor', 'Floor plant'], ['plant_shelf', 'Shelf plant'], ['rug', 'Rug'], ['deco', 'Wall art']]],
    ['light', 'Lighting', [['light', 'Lighting']]],
    ['display', 'Displays', [['cards', 'Card frames'], ['trophy', 'Trophy display']]],
    ['big', 'Big items', [['entertainment', 'Games'], ['furniture', 'Furniture']]]];
  /* Hayden 19:18: the outside gets its own layer set (same system, one saved house state). Seams, so Career's exterior catalogue and Director's
     exterior manifest drop in: catalogue items with these slot ids are outside items; KIT.ext = { stages: [{ id, <slot>: {x,y,w} ... }] } with
     library entries carrying view: 'ext'; damage overlays home_dmgx_<stage>_<job>.webp; TOPS_HOME.repairs(c, { view: 'ext' }) for the outside
     jobs. Until outside items exist, Upgrade from the Outside view goes Inside (s4house.js). */
  const GROUPS_EXT = [['front', 'Front', [['ext_colour', 'House colour'], ['ext_door', 'Front door'], ['ext_fence', 'Fence & gate'], ['ext_letterbox', 'Letterbox']]],
    ['garden', 'Garden', [['ext_plants', 'Plants'], ['ext_path', 'Path']]],
    ['porch', 'Porch', [['ext_porch', 'Porch furniture'], ['ext_light', 'Outdoor lights'], ['ext_flag', 'Flag or sign']]]];
  const EXT_SLOTS = new Set(GROUPS_EXT.flatMap(g => g[2].map(x => x[0])));
  /* Career 23:10: houses 5-7 have Director's 'baked' exteriors (job swaps only, no customise overlays at launch), so outside items bought there
     would never show: the outside groups are offered only on a stage whose exterior draws them (a manifest that is not baked) */
  const extDrawn = () => { try { const O = window.TOPS_S4OUT, M = O && O.man ? O.man(tierNow()) : null; return !!M && !M.baked; } catch (e) { return false; } };
  const extReady = () => { try { return extDrawn() && allItems().some(x => x && x.enabled !== false && EXT_SLOTS.has(x.slot)); } catch (e) { return false; } };
  const NHZ = () => { try { return window.TOPS_NHCZ && TOPS_NHCZ.on(); } catch (e) { return false; } };   /* ?homenew=1 inside a new home: tc/s4homecz.js owns the Furnish groups */
  const groups = () => SEL.view === 'ext' ? GROUPS_EXT : NHZ() ? TOPS_NHCZ.groups() : KIT ? GROUPS_KIT : GROUPS;
  const slotName = k => Object.fromEntries(groups().flatMap(g => g[2]))[k] || k;
  // the placeholder catalogue (Career's TOPS_HOMECAT replaces it): small prices so the first ones land in the first weeks
  const PH = [
    { id: 'board_blade', slot: 'board', name: 'Blade board', price: 40, minStage: 1, look: { k: 'board', a: '#e1262d', b: '#1d8a4a' } },
    { id: 'board_blue', slot: 'board', name: 'Blue-and-white board', price: 90, minStage: 2, look: { k: 'board', a: '#2f6fd6', b: '#f2f2f2' } },
    { id: 'board_gold', slot: 'board', name: 'Champions’ board', price: 600, minStage: 4, look: { k: 'board', a: '#c9a43a', b: '#1a1a1a' } },
    { id: 'sur_black', slot: 'surround', name: 'Black foam surround', price: 20, minStage: 1, look: { k: 'ring', c: '#16171a' } },
    { id: 'sur_red', slot: 'surround', name: 'Red surround', price: 25, minStage: 1, look: { k: 'ring', c: '#a3161c' } },
    { id: 'sur_kauri', slot: 'surround', name: 'Kauri surround', price: 120, minStage: 3, look: { k: 'ring', c: '#7a4a22' } },
    { id: 'oche_black', slot: 'oche', name: 'Raised oche', price: 30, minStage: 1, look: { k: 'oche', c: '#1c1d21', e: '#d8d8d8' } },
    { id: 'oche_red', slot: 'oche', name: 'Red oche with your name', price: 80, minStage: 2, look: { k: 'oche', c: '#a3161c', e: '#f4f2ee', name: 1 } },
    { id: 'paint_sage', slot: 'paint', name: 'Sage', price: 20, minStage: 1, look: { k: 'paint', c: '#7f9a7a' } },
    { id: 'paint_navy', slot: 'paint', name: 'Navy', price: 20, minStage: 1, look: { k: 'paint', c: '#22385e' } },
    { id: 'paint_char', slot: 'paint', name: 'Charcoal', price: 20, minStage: 1, look: { k: 'paint', c: '#33363b' } },
    { id: 'paint_terra', slot: 'paint', name: 'Terracotta', price: 25, minStage: 1, look: { k: 'paint', c: '#b0553a' } },
    { id: 'plant_pot', slot: 'plant', name: 'Pot plant', price: 15, minStage: 1, look: { k: 'plant', c: '#3f7d3a', p: '#b5653a' } },
    { id: 'plant_monstera', slot: 'plant', name: 'Monstera', price: 45, minStage: 1, look: { k: 'plant', c: '#2f6b35', p: '#e8e2d6', big: 1 } },
    { id: 'rug_jute', slot: 'rug', name: 'Jute rug', price: 25, minStage: 1, look: { k: 'rug', c: '#b99a6b', e: '#8c7148' } },
    { id: 'rug_red', slot: 'rug', name: 'Black and red rug', price: 40, minStage: 1, look: { k: 'rug', c: '#1c1d21', e: '#a3161c' } },
    { id: 'rug_persian', slot: 'rug', name: 'Persian rug', price: 60, minStage: 2, look: { k: 'rug', c: '#6e1f22', e: '#c9a46a' } },
    { id: 'deco_flag', slot: 'deco', name: 'Silver fern flag', price: 20, minStage: 1, look: { k: 'flag' } },
    { id: 'deco_mirror', slot: 'deco', name: 'Pub mirror', price: 35, minStage: 1, look: { k: 'mirror' } },
    { id: 'deco_neon', slot: 'deco', name: 'Neon 180 sign', price: 150, minStage: 2, look: { k: 'neon', c: '#ff3b5c' } },
    { id: 'light_cool', slot: 'light', name: 'Cool white strip', price: 30, minStage: 1, look: { k: 'light', c: '210,225,255', f: 'strip' } },
    { id: 'light_spot', slot: 'light', name: 'Spotlight on the board', price: 90, minStage: 2, look: { k: 'light', c: '255,236,200', f: 'spot' } },
    { id: 'light_red', slot: 'light', name: 'Red neon wash', price: 60, minStage: 2, look: { k: 'light', c: '255,60,80', f: 'strip' } },
    { id: 'frames_3', slot: 'frames', name: 'Card frames (3)', price: 40, minStage: 1, look: { k: 'frames', n: 3 } },
    { id: 'frames_5', slot: 'frames', name: 'Card wall (5)', price: 120, minStage: 3, look: { k: 'frames', n: 5 } },
    { id: 'tro_lit', slot: 'trophy', name: 'Lit trophy shelf', price: 80, minStage: 2, look: { k: 'shelf' } },
    { id: 'tro_glass', slot: 'trophy', name: 'Glass cabinet', price: 300, minStage: 4, look: { k: 'glass' } }];
  // Career's fields (ChatGPT r1): id (never reused), slot, name, price, minStage, asset, category, sortOrder, enabled (false = hidden from the
  // sheet; anything already bought stays owned, and an item with no art just leaves the room's own look)
  /* ROOM STYLES (Director H6, dir-s4-art s4/house/slots/styles/): an alternate finished room per stage, the whole plate, once every inside
     repair is done; it carries its own finish, so paint steps aside while one is on. Career's catalogue items for slot 'room_style' (their
     id or kit = Director's style id) are bought and saved like any item; until Career adds them, Director's styles show as try-on tiles
     ('In the shop soon'): you can see them in your room, nothing is charged or saved. */
  const styleList = t => (KIT && KIT.styles && KIT.styles[String((t | 0) + 1)]) || [];
  const STY_TRY = () => { const out = []; if (!KIT || !KIT.styles) return out; Object.entries(KIT.styles).forEach(([k, L]) => L.forEach(x => { if (x.id !== 'st_default') out.push({ id: x.id, slot: 'room_style', name: x.label, price: 0, minStage: +k, kit: x.id, preview: 1, stage: +k - 1 }); })); return out; };
  const allItems = () => { const C = window.TOPS_HOMECAT; const base = Array.isArray(C) && C.length ? C : KIT ? kitCat() : PH; return base.some(x => x.slot === 'room_style') ? base : base.concat(STY_TRY()); };
  function styleOf(t, eq) { const it = eq && eq.room_style && itemOf(eq.room_style); if (!it) return null; const id = it.kit || it.id; return styleList(t).find(x => x.id === id && x.id !== 'st_default') || null; }
  const styleReady = t => t !== tierNow() || !openRepairs().length;
  const catalogue = () => allItems().filter(x => x && x.enabled !== false);

  /* ---------- Director's slot kit (dir-s4-art s4/house/slots, built by tools/house/slots_build.py into s3/town/art/home/slots) ----------
     Bare plates (every slot prop removed), wall paint masks, keyed overlay sprites, per-stage anchors, z, shadows, grade and each stage's
     default kit. The page follows Director's reference compositor (tools/compose.py): same fractions of the 3:2 plate, the same anchors,
     surround disc fit, plant heights in metres, contact shadows, glow and the luminance-keeping paint (done once on a canvas per stage and
     colour, in the hub only, never in a match). Until the file loads the room shows its baked plate. */
  let KIT = null, KITW = 0; const KD = 's3/town/art/home/slots/';
  /* FIRSTDART: a post-load render goes through TOPS_RENDER_LATE when tc/s4firstdart.js defines it (flag on): it waits for a finger to lift, so the Play button is never swapped under a tap; without it, exactly the old TOPS_RB.render() */
  function renderLate() { try { if (window.TOPS_RENDER_LATE) window.TOPS_RENDER_LATE(); else TOPS_RB.render(); } catch (e) {} }
  function loadKit() { if (KIT || KITW) return; KITW = 1; try { fetch(asset(KD + 'house_slots.json')).then(r => r.ok ? r.json() : null).then(j => { if (j && j.stages && j.lib) { KIT = j; repairArt(); try { const HI = window.TOPS_HOMEITEMS; if (HI && HI.setArt && HI.ITEMS) HI.setArt(HI.ITEMS.filter(i => j.lib[i.id] || j.lib[BIGART[i.id]]).map(i => i.id)); } catch (e) {}   /* Director's budget items are in the library under Career's ids: they have art now */ renderLate(); } }).catch(() => {}); } catch (e) {} }
  // the hub has one card wall and one trophy unit at every stage (Director's defaults leave them off the bare plates): the plainest of each
  const ENGINE_DEF = { cards: 'frame_matte_black', trophy: 'trophy_timber_shelf' };
  // the starting frames' own name (Producer 30 Nov): not 'Matte Black', which read as Career's stage-2 'Matte black frames'
  const DEF_NAME = { frame_matte_black: 'Basic black', trophy_timber_shelf: 'Basic shelf' };   /* and the shop's twins (same picture) aren't sold: the room's own filter compares kit ids */
  /* Director 30 Nov (slots.json phone_safe): one phone-safe layout for every stage (card wall 3x2, trophy unit x .765 y .32 capped by w_max,
     a floor-standing unit at floor_x, deco above it, floor plant x .785), so the engine's own phone lift (PHONE_ADJ) is gone. */
  /* RENOVATE phase (Hayden 7:43pm): per house, three structural steps. A step swaps the room plate and moves the slots: Director's manifest gives each stage an
     optional reno: [ {bare, paint_mask?, board?, oche?, rug?, plant_floor?, plant_shelf?, cards?, trophy?, deco?, light?, phone?, feature?, feature_corner?, grade?, wall_ref_luma?, ... } x3 ]
     (any key of the stage, replaced whole); a step with no entry yet keeps the base plate. Saved on career().home.reno = { <stageId>: 0..3 } (missing = 0). */
  const VARC = {};
  const kbase = t => KIT ? KIT.stages[Math.max(0, Math.min(KIT.stages.length - 1, t | 0))] || null : null;
  const renoSaved = id => { try { const c = career(), r = c && c.home && c.home.reno; return Math.max(0, Math.min(3, (r && r[id]) | 0)); } catch (e) { return 0; } };
  const renoN = id => { try { if (SH && SEL.tab === 'rv' && SEL.rvPick != null) return SEL.rvPick; } catch (e) {} return renoSaved(id); };
  const kstage = t => { const b = kbase(t); if (!b) return null; const n = renoN(b.id), v = n && b.reno && b.reno[n - 1]; if (!v) return b; const k = b.id + ':' + n; return VARC[k] || (VARC[k] = Object.assign({}, b, v, { reno_n: n })); };
  // a slot's kit sprite: the item's kit art (Career's kit map), else a library entry under the item's own id (Director's budget items use
  //  Career ids), else the stage default (a library id)
  /* BIG-TICKET ITEMS (Hayden 4.56: 'some upgrades are small and aren't exciting'; Director's BIG-TICKET.md): Career's statement pieces
     drawn with Director's art. Until Career's catalogue names a kit for them, this table does (Career id -> Director library id). */
  const BIGART = { bt_arcade: 'ft_arcade', bt_jukebox: 'ft_jukebox', bt_pool: 'ft_pooltable', bt_pinball: 'ft_pinball', bt_fridge: 'ft_beerfridge', bt_couch: 'ft_couch',
    bt_bar: 'ft_homebar', bt_tv: 'ft_tvstand', bt_cabinet: 'ft_trophycab', bt_neon: 'deco_neon_wall', bt_stage: 'oche_pro_stage' };
  const kitOf = (eq, sl) => { const e = eq[sl]; if (!e) return null; const i = itemOf(e), k = i ? i.kit || BIGART[i.id] || i.id : BIGART[e] || e; return KIT && KIT.lib[k] ? [k, KIT.lib[k]] : null; };
  // where a trophy/deco unit goes (fractions of the plate): w capped by the stage's w_max; a floor-standing unit stands at floor_x on the
  //  floor line (plant_floor.y), else it's centred on the wall anchor
  /* ---------- move-in repairs (Hayden via Producer 18:58; Career's tc/home.js 363f85eb: repairs / repair / condition / gateOf / nextWork) ----------
     Each open job of the stage you live in draws a damage overlay ABOVE the plate and BELOW every kit item (owned things are never hidden).
     Director's overlays (home_dmg_<stage>_<job>.webp in the kit's 'damage' list) replace these placeholders as they land; until then each
     area has a drawn placeholder so the jobs can go live in the Season 4 preview. Fixing a job wipes its overlay off (before/after). */
  const HREP = () => (H && typeof H.repairs === 'function') ? H : null;
  const DMG = () => (KIT && KIT.damage) || {};   // { 'sh_rubbish': 'dmg/home_dmg_shack_sh_rubbish.webp', ... } once Director's art is in the kit
  /* which art has landed, per stage (Career: a view's jobs go live only when all of its art has). Director's damage manifest by stage index,
     plus every INSIDE job's pieces with a drawn placeholder (Producer 20:01: placeholders are fine outside the shack). The outside registers
     nothing until its view is wired, so outside jobs stay off. */
  function repairArt() { const R = HREP(); if (!R || !R.setRepairArt || !R.REPAIRS) return; const m = {}, HM = (window.TOPS_HOME && TOPS_HOME.HOMES) || [];
    Object.entries(R.REPAIRS).forEach(([sid, L]) => { const t = HM.findIndex(x => x.id === sid), have = new Set(DJ(t).map(x => x.id));
      L.forEach(x => { if (x[6] === 'outside') return; (x[4] || [x[0]]).forEach(a => have.add(a)); });
      /* the outside's art is Career's outside view (tc/s4outside.js, TOPS_S4OUT.man(tier) = Director's exterior manifest): register it too,
         because setRepairArt replaces a stage's sets and this call would otherwise switch Career's outside jobs off */
      try { const M = window.TOPS_S4OUT && TOPS_S4OUT.man && TOPS_S4OUT.man(t); if (M && M.jobs) M.jobs.forEach(j => have.add(j.id)); } catch (e) {}
      m[sid] = { classic: [...have] }; });
    try { R.setRepairArt(m); } catch (e) {} }
  const hasRepairs = () => { const R = HREP(); try { return !!(R && R.condition(career()).total); } catch (e) { return false; } };
  const openRepairs = () => allJobs().filter(x => !x.done && x.view === 'inside');
  const tonightCost = () => { try { const t = window.TOPS_S4HOUSE && TOPS_S4HOUSE.tonight && TOPS_S4HOUSE.tonight(); return t && !t.live && !t.none && !t.rest ? t.cost || 0 : 0; } catch (e) { return 0; } };
  const BAND = { floor: 'rug', clutter: 'rug', walls: 'paint', window: 'paint', power: 'light', ceiling: 'ceiling' };
  // the placeholder for one job's area, in plate fractions (window = the paint mask's window cut; floor where a rug or mat will cover it)
  function dmgPlace(st, job, z) { const f = DMG()[job.id];
    if (f) return `<img class="s4hs-dmg" data-job="${job.id}" alt="" decoding="async" src="${asset(KD + f)}" style="left:0;top:0;width:100%;height:100%;z-index:${z}">`;
    const rug = st.rug || { x: .5, y: .82, w: .5 }, b = st.board || { x: .43, y: .32, d: .13 }, win = [.13, .14, .345, .53];
    const box = (x, y, w, h, inner, extra) => `<span class="s4hs-dmg ph a-${job.area}" data-job="${job.id}" style="left:${P(x)};top:${P(y)};width:${P(w)};height:${P(h)};z-index:${z}${extra || ''}">${inner || ''}</span>`;
    switch (job.area) {
      case 'clutter': return box(rug.x - rug.w * .62, rug.y - .2, .2, .19, '<i class="bx1"></i><i class="bx2"></i><i class="bt"></i><i class="ty"></i>');
      case 'walls': return box(.18, .2, .64, .32, '<i class="p1"></i><i class="p2"></i><i class="p3"></i><i class="st"></i>');
      case 'floor': return box(rug.x - rug.w * .3, rug.y - .05, rug.w * .6, .1, '<i class="h1"></i><i class="h2"></i><i class="pk"></i>');
      case 'window': return box(win[0], win[1], win[2] - win[0], win[3] - win[1], '<i class="c1"></i><i class="c2"></i><i class="bag"></i>');
      case 'ceiling': return box(.55, 0, .14, .9, '<i class="hole"></i><i class="shaft"></i><i class="bucket"></i>');
      case 'power': return box(0, 0, 1, 1, '<i class="tint"></i><i class="flex" style="left:' + P(b.x + .2) + '"></i>');
    } return ''; }
  /* Director's H1 art (KIT.damage, pre-rendered by tools/house/slots_build.py from s4/house/slots/damage_jobs.json): Career's jobs -> Director's
     layers. A sprite job is one picture in its box; 'grime' is a full-plate layer at the stage's amount; 'plate' jobs swap a band of the
     finished plate in (plateOf). A Career job with no Director layer at this stage keeps its drawn placeholder. Director's ids are
     placeholders until Career's ids met them; since 4.60 they are the same ids. */
  // Career v2c (4.60) uses Director's ids and lists each job's art (job.art: the pieces one paid job switches off)
  const allJobs = () => { const R = HREP(); if (!R) return []; try { return R.repairs(career(), { tonight: tonightCost() }); } catch (e) { return []; } };
  const jobOf = id => allJobs().find(x => x.id === id) || null;
  const DJ = t => { const d = KIT && KIT.damage; return d && d.jobs && d.jobs[t] ? d.jobs[t] : []; };
  const artOf = (t, id) => { const j = jobOf(id); return (j && j.art ? j.art : [id]).map(k => DJ(t).find(x => x.id === k)).filter(Boolean); };
  // Director's ids still open at stage t (only the stage you live in has move-in work; any other stage shows done up)
  const openDm = t => { const o = new Set(); if (t !== tierNow()) return o; openRepairs().forEach(j => artOf(t, j.id).forEach(x => o.add(x.id))); return o; };
  function dmgLayers(st, t) { const D = KIT && KIT.damage;
    return openRepairs().map((j, i) => { const A = artOf(t, j.id), z = j.area === 'power' ? 8 : 5 + (i % 3); if (!A.length) return dmgPlace(st, j, z);
      return A.map(x => x.kind === 'grime' ? (D.grime ? `<img class="s4hs-dmg dm" data-job="${j.id}" alt="" decoding="async" src="${asset(KD + D.grime.file)}" style="left:0;top:0;width:100%;height:100%;opacity:${x.a};z-index:5">` : '')
        : x.file ? `<img class="s4hs-dmg dm" data-job="${j.id}" alt="" decoding="async" src="${asset(KD + x.file)}" style="left:${P(x.box[0])};top:${P(x.box[1])};width:${P(x.box[2] - x.box[0])};height:${P(x.box[3] - x.box[1])};z-index:${x.id === 'dm_rubbish' || x.id === 'dm_boxes' ? 7 : 6}">` : '').join(''); }).join(''); }
  // the wipe: the fixed job's overlay is cleared left to right with a little dust, then removed (reduced motion: gone at once)
  function stamp(txt) { const room = document.querySelector('#rbApp .s4hh-room'); if (!room) return; const d = document.createElement('div'); d.className = 's4hs-stamp'; d.setAttribute('role', 'status'); d.textContent = txt || 'Done up'; room.appendChild(d); setTimeout(() => d.remove(), 2400); }
  function wipe(jobId) { const L = [...document.querySelectorAll(`#rbApp .s4hs-dmg[data-job="${jobId}"]`)], t = tierNow();
    // a job that swaps part of the room itself (roof, walls, floor): the old plate is laid over the new one and wiped off the same way
    const pl = document.querySelector('#rbApp .s4hh-room.in .s4hh-pl'), h = document.querySelector('#rbApp .s4hh');
    const dp = KIT && KIT.damage && KIT.damage.plates && KIT.damage.plates[t], aj = (jobOf(jobId) || {}).art || [jobId];
    if (pl && h && (artOf(t, jobId).some(x => x.kind === 'plate') || (dp && aj.some(a => dp.swap[a])))) { const c = pl.cloneNode(false); c.className = 's4hh-pl s4hs-dmg s4hs-oldpl'; c.removeAttribute('data-want'); pl.after(c);
      const p = plate(h.dataset.home, t, resolved(t)); if (p) { pl.dataset.want = p.want; if (pl.getAttribute('src') !== p.src) pl.src = p.src; }
      let n = 0; const go = () => { const k = COMP[pl.dataset.want], ok = k && k.url && pl.getAttribute('src') === k.url && pl.complete; if (!ok && ++n < 40 && c.isConnected) { setTimeout(go, 100); return; }
        if (still()) { c.remove(); return; } c.classList.add('wipe'); setTimeout(() => { try { c.remove(); } catch (x) {} }, 900); }; go(); }
    L.forEach(e => { if (still()) { e.remove(); return; } const c = e.cloneNode(true); c.classList.add('wipe'); e.replaceWith(c); setTimeout(() => { try { c.remove(); } catch (x) {} }, 900); }); }
  function unitBox(st, sl, v) { const r = 1280 / 853, a = st[sl], w = Math.min(v.w || a.w, a.w_max || 9), h = w * r * v.size[1] / v.size[0];
    if (v.floor && st.plant_floor) { const fx = a.floor_x != null ? a.floor_x : a.x; return { x0: fx - w / 2, y0: st.plant_floor.y - h, w, h, floor: 1, fx, fy: st.plant_floor.y }; }
    return { x0: a.x - w / 2, y0: a.y - h / 2, w, h }; }
  const defOf = (t, slot) => { const st = kstage(t); return (st && st.default && st.default[slot]) || ENGINE_DEF[slot] || null; };
  // placeholder prices and stages until Career's catalogue (TOPS_HOMECAT) lands: by slot, cheapest first
  const KPRICE = { board: [40, 90, 250, 600], surround: [20, 45, 120, 300], oche: [15, 30, 80, 200], light: [40, 70, 150, 400], plant_shelf: [15, 25, 35], plant_floor: [30, 45, 70, 150], rug: [30, 45, 70, 120], deco: [20, 35, 60, 90, 150], cards: [25, 45, 90, 180, 400], trophy: [40, 120, 300, 800] };
  const KSTAGE = { board: [1, 1, 3, 5], surround: [1, 1, 3, 4], oche: [1, 2, 3, 5], light: [1, 2, 4, 5], plant_shelf: [1, 1, 2], plant_floor: [1, 2, 3, 4], rug: [1, 2, 3, 4], deco: [1, 2, 2, 3, 4], cards: [1, 2, 3, 4, 6], trophy: [1, 2, 4, 6] };
  const PAINTS = { linen_white: 'Linen white', heritage_sage: 'Heritage sage', midnight_navy: 'Midnight navy', graphite: 'Graphite', tops_red: 'TOPS red' };
  const nice = id => String(id).replace(/^(board|surround|oche|light|plant|rug|deco|frame|trophy)_/, '').split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  let KCAT = null;
  function kitCat() {
    if (KCAT) return KCAT; const out = [], by = {};
    Object.entries(KIT.lib).forEach(([id, v]) => { if (v.slot === 'trophy_item') return; (by[v.slot] = by[v.slot] || []).push([id, v]); });
    Object.entries(by).forEach(([slot, L]) => L.forEach(([id, v], i) => { const P = KPRICE[slot] || [50], M = KSTAGE[slot] || [1];
      out.push({ id, slot, name: v.name || nice(id) + (slot === 'board' ? ' board' : slot === 'surround' ? ' surround' : slot === 'cards' ? ' frames' : ''), price: P[Math.min(i, P.length - 1)], minStage: M[Math.min(i, M.length - 1)], kit: id, ph: 1 }); }));
    Object.entries(KIT.paints || {}).forEach(([k, rgb]) => out.push({ id: 'paint_' + k, slot: 'paint', name: PAINTS[k] || nice(k), price: 20, minStage: 1, rgb, ph: 1 }));
    return (KCAT = out);
  }
  /* the paint: Director's shader on the bare plate, rgb = mix(plate, paint * luma(plate) / stage.wall_ref_luma, mask), once per stage and
     colour on a canvas (cached as a blob URL); the room keeps the bare plate until it's ready */
  const PAINTED = {}, IMGS = {};
  const imgOf = u => IMGS[u] || (IMGS[u] = new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = u; }));
  function painted(t, rgb) {
    const st = kstage(t); if (!st || !rgb) return null; const key = st.id + (st.reno_n ? '_r' + st.reno_n : '') + ':' + rgb.join(','); if (PAINTED[key] && PAINTED[key].url) return PAINTED[key].url;
    if (!PAINTED[key]) { PAINTED[key] = {}; Promise.all([imgOf(asset(KD + st.bare)), imgOf(asset(KD + st.paint_mask))]).then(([b, m]) => {
        const W = b.naturalWidth, Hh = b.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'); x.drawImage(m, 0, 0, W, Hh); const md = x.getImageData(0, 0, W, Hh).data;
        x.drawImage(b, 0, 0); const id = x.getImageData(0, 0, W, Hh), d = id.data, ref = Math.max(1, st.wall_ref_luma || 128);
        for (let i = 0; i < d.length; i += 4) { const k = md[i] / 255; if (k <= 0) continue; const L = (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / ref;
          d[i] = d[i] * (1 - k) + Math.min(255, rgb[0] * L) * k; d[i + 1] = d[i + 1] * (1 - k) + Math.min(255, rgb[1] * L) * k; d[i + 2] = d[i + 2] * (1 - k) + Math.min(255, rgb[2] * L) * k; }
        x.putImageData(id, 0, 0); c.toBlob(bl => { if (!bl) return; PAINTED[key].url = URL.createObjectURL(bl); const pl = document.querySelector('#rbApp .s4hh-room.in .s4hh-pl'); const h = document.querySelector('#rbApp .s4hh');
          if (pl && h && pl.dataset.want === key) pl.src = PAINTED[key].url; }, 'image/webp', .9); }).catch(() => {}); }
    return null;
  }
  // which picture the room draws for a stage: the bare plate (painted if a paint is on), or null to keep the baked plate (no kit yet)
  /* a stage with Director's run-down plates: the base (the shack's has no leak), finished-plate bands for the done swap jobs (6 px feather),
     the roof leak while that job is open (over new lining once the walls are done), then the paint: Director's primer maths on the shack's
     lining mask (observed = albedo x light, so paint x finished / primer), the stage's luma shader elsewhere. One canvas per state, cached. */
  const COMP = {}, LASTP = {};
  // at most 8 composed plates: the oldest ones not on screen (or kept as a stage's last) give their blob back (ChatGPT 8.8 P2)
  function trimComp() { const ks = Object.keys(COMP).filter(k => COMP[k].url); if (ks.length <= 8) return; const keep = new Set(Object.values(LASTP)); document.querySelectorAll('#rbApp .s4hh-pl').forEach(e => keep.add(e.getAttribute('src')));
    ks.filter(k => !keep.has(COMP[k].url)).sort((a, b) => COMP[a].at - COMP[b].at).slice(0, ks.length - 8).forEach(k => { try { URL.revokeObjectURL(COMP[k].url); } catch (e) {} delete COMP[k]; }); }
  function composed(t, st, dp, rgb) { const open = openDm(t), sw = Object.keys(dp.swap).filter(k => !open.has(k)), lk = dp.leak && open.has('dm_roof'), lined = !open.has('dm_line') && !open.has('dm_walls');
    const key = `${st.id}${st.reno_n ? '_r' + st.reno_n : ''}|${sw.join(',')}|${lk ? (lined ? 'L2' : 'L1') : ''}|${rgb ? rgb.join(',') : ''}`;
    if (COMP[key] && COMP[key].url) return { key, url: COMP[key].url };
    if (!COMP[key]) { COMP[key] = {}; const lf = lk ? (lined && dp.leak_lined ? dp.leak_lined : dp.leak) : null, paintOn = rgb && (dp.lining ? lined : true);
      Promise.all([imgOf(asset(KD + (dp.base || st.bare))), sw.length ? imgOf(asset(KD + dp.finished)) : null, lf ? imgOf(asset(KD + lf.file)) : null,
        paintOn ? imgOf(asset(KD + (dp.lining || st.paint_mask))) : null]).then(([b, f, l, m]) => {
        const W = b.naturalWidth, Hh = b.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'); x.drawImage(b, 0, 0, W, Hh);
        if (f) { const tc = document.createElement('canvas'); tc.width = W; tc.height = Hh; const y = tc.getContext('2d'); y.drawImage(f, 0, 0, W, Hh); const fe = 6 * Hh / 853;
          // one mask for all bands: draw the bands opaque on a mask canvas, then keep the finished plate only there
          const mc = document.createElement('canvas'); mc.width = W; mc.height = Hh; const z = mc.getContext('2d');
          sw.forEach(k => { const [a0, a1] = dp.swap[k], top = a0 * Hh - fe / 2, n = (a1 - a0) * Hh + fe, e = Math.min(.5, fe / n), g = z.createLinearGradient(0, top, 0, top + n);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(e, '#000'); g.addColorStop(1 - e, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = g; z.fillRect(0, top, W, n); });
          y.globalCompositeOperation = 'destination-in'; y.drawImage(mc, 0, 0); x.drawImage(tc, 0, 0); }
        if (l) { const bx = lf.box; x.drawImage(l, bx[0] * W, bx[1] * Hh, (bx[2] - bx[0]) * W, (bx[3] - bx[1]) * Hh); }
        if (m) { const mc = document.createElement('canvas'); mc.width = W; mc.height = Hh; const z = mc.getContext('2d'); z.drawImage(m, 0, 0, W, Hh); const md = z.getImageData(0, 0, W, Hh).data;
          const id = x.getImageData(0, 0, W, Hh), d = id.data, pr = dp.lining ? dp.primer || [236, 228, 214] : null, ref = Math.max(1, st.wall_ref_luma || 128);
          for (let i = 0; i < d.length; i += 4) { const k = md[i] / 255; if (k <= 0) continue;
            if (pr) { d[i] = d[i] * (1 - k) + Math.min(255, rgb[0] * d[i] / pr[0]) * k; d[i + 1] = d[i + 1] * (1 - k) + Math.min(255, rgb[1] * d[i + 1] / pr[1]) * k; d[i + 2] = d[i + 2] * (1 - k) + Math.min(255, rgb[2] * d[i + 2] / pr[2]) * k; continue; }
            const L = (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / ref; d[i] = d[i] * (1 - k) + Math.min(255, rgb[0] * L) * k; d[i + 1] = d[i + 1] * (1 - k) + Math.min(255, rgb[1] * L) * k; d[i + 2] = d[i + 2] * (1 - k) + Math.min(255, rgb[2] * L) * k; }
          x.putImageData(id, 0, 0); }
        c.toBlob(bl => { if (!bl) { delete COMP[key]; return; } COMP[key].url = URL.createObjectURL(bl); COMP[key].at = Date.now(); trimComp(); const pl = document.querySelector('#rbApp .s4hh-room.in .s4hh-pl');
          if (pl && pl.dataset.want === key) { pl.src = COMP[key].url; LASTP[t] = COMP[key].url; } }, 'image/webp', .92); }).catch(() => { delete COMP[key]; }); }
    return { key, url: null }; }
  function plate(id, t, eq) { loadKit(); const st = kstage(t); if (!st) return null; eq = eq || resolved(t); const it = eq.paint && itemOf(eq.paint);
    const sty = styleOf(t, eq); if (sty && styleReady(t)) return { src: asset(KD + sty.plate), want: 'style:' + sty.id };   /* a style is the whole finished room */
    const dp = !st.reno_n && KIT && KIT.damage && KIT.damage.plates && KIT.damage.plates[t];   /* renovated = repaired: no damage layer */
    if (dp) { const r = composed(t, st, dp, it && it.rgb ? it.rgb : null); if (r.url) LASTP[t] = r.url; return { src: r.url || LASTP[t] || asset(KD + (dp.base || st.bare)), want: r.key }; }
    if (it && it.rgb) { const u = painted(t, it.rgb); return { src: u || asset(KD + st.bare), want: st.id + ':' + it.rgb.join(',') }; }
    return { src: asset(KD + st.bare), want: '' }; }
  // what's on each slot at this stage: your equipped item, else the stage's own
  function resolved(t, prev) { const h = hs(), eq = {}; groups().forEach(g => g[2].forEach(([sl]) => { const e = h.equipped[sl]; const it = e && itemOf(e); eq[sl] = it ? it.id : sl === 'paint' ? null : defOf(t, sl); }));
    if (prev) eq[prev.slot] = prev.id || (prev.slot === 'paint' ? null : defOf(t, prev.slot)); return eq; }
  // the four objects' boxes on this stage's kit (for the markers and their glow), as fractions of the plate
  // the big items on show (one per spot) and where one stands, in plate fractions (compose.py 'feature')
  function featOf(eq) { const F = {}; ['trophy', 'deco', 'entertainment', 'furniture'].forEach(sl => { const y = kitOf(eq, sl); if (y && y[1].slot === 'feature') F[y[1].corner ? 'corner' : 'fwd'] = [sl, y]; }); return F; }
  function featGeom(st, v) { const a = st.feature || { x: .285, y: st.plant_floor ? st.plant_floor.y : .74, w_max: .24, ppm: .33 }, fy = a.y + (v.fwd || 0), sc = v.scale || 1, ar = v.size[0] / v.size[1], R0 = 1280 / 853;
    let h = v.h_m * (a.ppm || .33) * sc; if (v.h_max) h = Math.min(h, v.h_max); let w = h * ar / R0; const wm = v.w_max || a.w_max; if (w > wm) { h *= wm / w; w = wm; }
    let cx = v.x != null ? v.x : a.x;
    /* Producer 22:15 (big items frame 4): nothing touches the dartboard. A wide piece whose box reaches the board's surround shrinks about its
       bottom-left corner (feet stay on the floor, it never slides further out of the 390 crop) just enough to clear it, above or to the left,
       with .012 of the plate of air. Never below 70% of its size. */
    const b = st.board; if (b) { const bh = b.d * R0 * .5, bx0 = b.x - b.d * .62, by1 = b.y + bh * 1.24, bx1 = b.x + b.d * .62, m = .012, x0 = cx - w / 2;
      if (x0 < bx1 && x0 + w > bx0 - m && fy - h < by1 + m) { const k = Math.max(.7, Math.min(1, Math.max((fy - by1 - m) / h, (bx0 - m - x0) / w))); h *= k; w *= k; cx = x0 + w / 2; } }
    return { cx, fy, w, h }; }
  function kitBoxes(t, eq) { const st = kstage(t); if (!st) return null; const r = 1280 / 853, L = KIT.lib; eq = eq || resolved(t);
    const b = st.board, bh = b.d * r * .5; const board = [b.x - b.d * .62, b.y - bh * 1.24, b.x + b.d * .62, b.y + bh * 1.24];
    const C = st.cards, fr = (kitOf(eq, 'cards') || [0, L.frame_matte_black])[1], fh = C.w * r * fr.size[1] / fr.size[0];
    const cards = [Math.min(...C.cols) - C.w / 2, Math.min(...C.rows) - fh / 2, Math.max(...C.cols) + C.w / 2, Math.max(...C.rows) + fh / 2];
    const U = unitBox(st, 'trophy', (kitOf(eq, 'trophy') || [0, L.trophy_timber_shelf])[1]), shelf = [U.x0, U.y0, U.x0 + U.w, U.y0 + U.h];
    /* Director (BIG-TICKET r5): a piece that hides the plate's phone (home bar, TV stand: covers_phone) carries the phone marker on its top */
    const F = featOf(eq).fwd; let phone = st.phone.box; if (F && F[1][1].covers_phone) { const G = featGeom(st, F[1][1]), top = G.fy - G.h; phone = [G.cx - .06, top + .02, G.cx + .02, top + .08]; }
    return { board, cards, shelf, phone }; }
  /* SETS (doc 135/136): a set is a pseudo item in the 'sets' slot: price is what you would pay now (parts you own come off), parts come from Career's bundleView */
  const setItem = id => { try { const HI = window.TOPS_HOMEITEMS, b = HI.BUNDLES.find(x => x.id === id); if (!b) return null; const v = HI.bundleView(career(), b); return { id: b.id, slot: 'sets', name: b.name, price: v.price, isSet: true, set: v, enabled: true, minStage: 1, category: 'set', homes: [b.home], area: 'room' }; } catch (e) { return null; } };
  const itemOf = id => allItems().find(x => x.id === id) || setItem(id);

  // ---------- slots per stage ----------
  // Director's manifests (home_int_<id>.slots.json) are fetched only once listed here
  const HAVE = {}; const MAN = {};
  function loadMan(id) { if (!HAVE[id] || MAN[id]) return; MAN[id] = 'loading'; fetch(asset('s3/town/art/home/home_int_' + id + '.slots.json')).then(r => r.ok ? r.json() : null).then(j => { MAN[id] = j && j.slots ? j : null; if (MAN[id]) renderLate(); }).catch(() => { MAN[id] = null; }); }
  // same-plot rooms: the slots follow the board, the cards and the shelf (from the hotspot sidecar); the oche line drops a little as the floor grows
  const OCHE_Y = [.715, .745, .76, .775, .775, .78, .78];
  function slotsFor(id, tier) {
    const M = MAN[id]; if (M && M.slots) return M.slots;
    const sp = (window.__s4hhHot && window.__s4hhHot(id)) || {}; const bx = (sp.board && sp.board.box) || [.375, .24, .495, .42], cb = (sp.cards && sp.cards.box) || [.55, .16, .67, .31], sb = (sp.shelf && sp.shelf.box) || [.645, .29, .825, .39];
    const bw = bx[2] - bx[0], bh = bx[3] - bx[1], cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2; const oy = OCHE_Y[tier] || .76;
    return {
      paint: { x: 0, y: .1, w: 1, h: .47, cut: [[.13, .14, .345, .53], [bx[0] - .045, bx[1] - .035, bx[2] + .035, bx[3] + .035], [cb[0] - .01, cb[1] - .01, cb[2] + .01, cb[3] + .01], [sb[0] - .01, sb[1] - .03, sb[2] + .01, sb[3] + .01]] },
      rug: { x: .14, y: .8, w: .36, h: .13 }, oche: { x: cx - .1, y: oy, w: .2, h: .03 },
      surround: { x: cx - bw * .72, y: cy - bh * .72, w: bw * 1.44, h: bh * 1.44 }, board: { x: cx - bw * .4, y: cy - bh * .4, w: bw * .8, h: bh * .8 },
      deco: { x: cx - .045, y: Math.max(.03, bx[1] - .15), w: .09, h: .12 }, plant: { x: .29, y: .49, w: .075, h: .25 },
      frames: { x: cb[0] + .005, y: cb[1] + .01, w: cb[2] - cb[0] - .01, h: cb[3] - cb[1] - .02 },   /* your cards, framed, where the room keeps its cards */ trophy: { x: sb[0], y: sb[1] - .02, w: sb[2] - sb[0], h: sb[3] - sb[1] + .04 },
      light: { x: cx - .05, y: 0, w: .1, h: .09 } };
  }

  // ---------- the save ----------
  function hs() { const c = career(); const h = c.home || (c.home = {}); if (!Array.isArray(h.owned)) h.owned = []; if (!h.equipped || typeof h.equipped !== 'object') h.equipped = {}; return h; }
  const tierNow = () => { try { return H.view(career()).tier; } catch (e) { return 0; } };
  /* Career's catalogue rules when they're in (car-s4-living2 tc/homeitems.js: TOPS_HOME.buyCosmetic / resetCosmetic / spendCosmetic, the
     reserve with tonight's entry); the hub's own fallback until then */
  function spendable() { const c = career(), bank = Math.floor(c.bank || 0);
    try { if (typeof H.spendCosmetic === 'function') { const r = H.spendCosmetic(c); if (r) return { bank, reserve: r.reserve, spend: r.spend, for: r.for }; return { bank, reserve: 0, spend: 0, unknown: 1 }; } } catch (e) {}
    const rs = H.reserve(c.circuit) || 0; return { bank, reserve: rs, spend: Math.max(0, bank - rs) }; }
  /* ONE fit check with the purchase path (tc/homeitems.js canFit): new rooms have no tour-level or house-stage gate, so an ordinary item is money only. Locked = a reward
     (earned by its card set) or an item that comes with a house stage. Old hub: the house stage rule as before. The sheet and buyEquip ask the same function. */
  const fitOf = it => { try { const HI = window.TOPS_HOMEITEMS; if (HI && HI.canFit) return HI.canFit({ id: it.id, cat: it.category, minStage: (it.minStage | 0) - 1, comes: it.comes, reward: it.reward }, { tier: tierNow(), newRooms: NHZ(), ups: shelfN() }); } catch (e) {} return { ok: !(it.comes || it.reward), kind: it.reward ? 'reward' : it.comes ? 'comes' : 'open' }; };
  /* shelf styles (doc 123): each one owned adds a step of Career's ladder; at the top (11 trophies) another style adds nothing, so it is not for sale */
  const shelfN = () => { try { return window.TOPS_HOMEITEMS && TOPS_HOMEITEMS.shelfUps ? TOPS_HOMEITEMS.shelfUps(career()) : 0; } catch (e) { return 0; } };
  const shelfCapAt = n => { try { return TOPS_S4TVIEW.shelfSlots(n); } catch (e) { return 3; } };
  /* doc 132: even steps 3,5,7,9,11,13,15. The wall holds the slots of the HIGHEST stage you own; the next stage is the only upgrade on sale, a lower unowned look is a Look (no slots). */
  const shelfStageOf = it => { try { return TOPS_HOMEITEMS.shelfStage(it.id); } catch (e) { return 0; } };
  const shelfKind = it => { const st = shelfStageOf(it), n = shelfN(); return !st ? 'plain' : st === n + 1 ? 'next' : st > n + 1 ? 'wait' : 'look'; };
  const shelfNextNm = it => { try { return TOPS_HOMEITEMS.shelfNextName(it.id, shelfN()); } catch (e) { return ''; } };
  const shelfGain = () => Math.max(0, shelfCapAt(shelfN() + 1) - shelfCapAt(shelfN()));
  const shelfPill = it => { const k = shelfKind(it); return k === 'next' ? '+' + shelfGain() + ' slots \u00b7 ' + money(it.price) : k === 'wait' ? 'Stage ' + shelfStageOf(it) + ' \u00b7 ' + money(it.price) : 'Look \u00b7 ' + money(it.price); };
  const shelfWait = it => !!(NHZ() && it && it.slot === 'tro_style' && shelfKind(it) === 'wait');
  function state(it) {   // 'equipped' | 'owned' | 'buy' | 'short' | 'locked'
    const h = hs(); if (!it) return h.equipped[SEL.slot] ? 'owned' : 'equipped';
    if (it.isSet) { const v = it.set; if (v.owned) return v.parts.every(p => h.equipped[p.slot] === p.id) ? 'equipped' : 'owned'; return spendable().spend >= v.price ? 'buy' : 'short'; }
    if (h.equipped[it.slot] === it.id) return 'equipped'; if (h.owned.indexOf(it.id) >= 0) return 'owned';
    if (it.preview) return 'soon';   // Director's style before Career's shop has it: try it on only
    { const ft = fitOf(it); if (!ft.ok) return 'locked'; }   /* a shelf style two steps ahead is 'locked' too: shelfWait gives it the 'Buy X first' label */
      /* the shared check: reward, comes-with-a-stage, or (old hub only) the house stage */
    return spendable().spend >= it.price ? 'buy' : 'short';
  }
  function buyEquip(it) {
    if (it && it.isSet) { const r = window.TOPS_HOME && TOPS_HOME.buyBundleCosmetic ? TOPS_HOME.buyBundleCosmetic(career(), it.id, { lvl: true }) : { ok: false, why: 'The shop is closed for a moment' }; try { persist(); } catch (e) {} return r; }
    if (window.TOPS_HOME && typeof TOPS_HOME.buyCosmetic === 'function') { const g = gateFor(it), r = TOPS_HOME.buyCosmetic(career(), it.id, g ? { fix: true } : NHZ() ? { lvl: true, any: it.slot === 'tro_style' } : undefined); try { persist(); } catch (e) {} if (r && r.ok && g) { (g.jobs && g.jobs.length ? g.jobs : [g.id]).forEach(wipe); refreshStrip(); } return r; }   // Career's (Fix + buy: one charge)
    if (Array.isArray(window.TOPS_HOMECAT) && window.TOPS_HOMECAT.length) return { ok: false, why: 'The shop is closed for a moment' };   /* Career's catalogue without its buy: never charge with the hub's own code */
    const h = hs(), c = career(), s = state(it);
    if (s === 'locked') return { ok: false, why: 'Unlocks at stage ' + it.minStage }; if (s === 'equipped') return { ok: true };
    if (s === 'buy') { c.bank = Math.floor(c.bank || 0) - it.price; h.owned.push(it.id); LOG('s4hs_buy', { id: it.id, price: it.price, bank: c.bank }); }
    else if (s === 'short') return { ok: false, why: 'You need ' + money(it.price - spendable().spend) + ' more (your tour money stays)' };
    h.equipped[it.slot] = it.id; try { persist(); } catch (e) {} return { ok: true };
  }
  function unequip(slot) { try { if (typeof H.resetCosmetic === 'function') { H.resetCosmetic(career(), slot); try { persist(); } catch (e) {} return; } } catch (e) {} const h = hs(); delete h.equipped[slot]; try { persist(); } catch (e) {} }

  // ---------- drawing ----------
  const pc = v => (v * 100).toFixed(2) + '%';
  const box = (r, extra) => `left:${pc(r.x)};top:${pc(r.y)};width:${pc(r.w)};height:${pc(r.h)};${extra || ''}`;
  function maskFor(r) {   // the wall's paint mask (alpha): the wall rect with holes for the window and the painted objects, one even-odd path (Director's alpha masks replace it)
    const R = (x0, y0, x1, y1) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
    const holes = (r.cut || []).map(b => R((b[0] - r.x) / r.w * 100, (b[1] - r.y) / r.h * 100, (b[2] - r.x) / r.w * 100, (b[3] - r.y) / r.h * 100)).join('');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path fill-rule='evenodd' fill='white' d='${R(0, 0, 100, 100)}${holes}'/></svg>`;
    return `url(data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
  }
  function boardSvg(a, b) { let s = ''; for (let i = 0; i < 20; i++) { const a0 = (i * 18 - 99) * Math.PI / 180, a1 = ((i + 1) * 18 - 99) * Math.PI / 180, f = i % 2 ? '#f1e6cf' : '#151515', r = i % 2 ? b : a;
      const arc = (R, q0, q1) => `${(50 + R * Math.cos(q0)).toFixed(2)},${(50 + R * Math.sin(q0)).toFixed(2)}`; s += `<path d='M50,50 L${arc(40, a0)} A40,40 0 0 1 ${arc(40, a1)} Z' fill='${f}'/><path d='M${arc(40, a0)} A40,40 0 0 1 ${arc(40, a1)} L${arc(36, a1)} A36,36 0 0 0 ${arc(36, a0)} Z' fill='${r}'/><path d='M${arc(25, a0)} A25,25 0 0 1 ${arc(25, a1)} L${arc(22, a1)} A22,22 0 0 0 ${arc(22, a0)} Z' fill='${r}'/>`; }
    return `<svg viewBox='0 0 100 100'><circle cx='50' cy='50' r='49' fill='#111'/>${s}<circle cx='50' cy='50' r='5' fill='${b}'/><circle cx='50' cy='50' r='2.4' fill='${a}'/></svg>`; }
  function look(it, r, nm) {
    const L = it.look || {}; const cls = `s4hs-it s4hs-${it.slot}`;
    if (it.asset && !L.k) return `<img class="${cls}" alt="" src="${asset('s3/town/art/home/' + it.asset)}" style="${box(r)}">`;   // Director's overlay
    switch (L.k) {
      case 'paint': { const st = box(r, `background:${L.c};-webkit-mask-image:${maskFor(r)};mask-image:${maskFor(r)}`); return `<span class="${cls}" style="${st}"></span><span class="s4hs-it s4hs-paint hue" style="${st}"></span>`; }
      case 'board': return `<span class="${cls}" style="${box(r)}">${boardSvg(L.a, L.b)}</span>`;
      case 'ring': return `<span class="${cls}" style="${box(r, `--c:${L.c}`)}"></span>`;
      case 'oche': return `<span class="${cls}" style="${box(r, `--c:${L.c};--e:${L.e}`)}">${L.name ? `<b>${esc(String(nm || '').toUpperCase().slice(0, 12))}</b>` : ''}</span>`;
      case 'rug': return `<span class="${cls}" style="${box(r, `--c:${L.c};--e:${L.e}`)}"></span>`;
      case 'plant': return `<span class="${cls}${L.big ? ' hs-big' : ''}" style="${box(r, `--c:${L.c};--p:${L.p}`)}"><svg viewBox='0 0 40 100' preserveAspectRatio='xMidYMax meet'><path d='M12 78h16l-2 20H14z' fill='${L.p}'/>${L.big ? `<path d='M20 78C6 66 2 50 8 36c8 4 12 16 12 42zM20 78c14-14 18-30 12-44-8 4-12 18-12 44zM20 78c-2-22 0-40 6-52 6 10 2 30-6 52z' fill='${L.c}'/>` : `<path d='M20 78c-8-10-10-22-4-30 4 8 4 18 4 30zm0 0c8-10 10-22 4-30-4 8-4 18-4 30z' fill='${L.c}'/>`}</svg></span>`;
      case 'flag': return `<span class="${cls} hs-flag" style="${box(r)}"><svg viewBox='0 0 60 40'><rect width='60' height='40' fill='#111'/><path d='M30 6c8 6 10 16 6 28-2-8-6-14-6-28zM30 6c-8 6-10 16-6 28 2-8 6-14 6-28z' fill='#e8e8e8'/></svg></span>`;
      case 'mirror': return `<span class="${cls} mirror" style="${box(r)}"><i>TOPS</i></span>`;
      case 'neon': return `<span class="${cls} neon" style="${box(r, `--c:${L.c}`)}"><b>180</b></span>`;
      case 'light': { const rr = L.f === 'strip' ? { x: r.x - .08, y: r.y + r.h + .03, w: r.w + .16, h: .012 } : r; return `<span class="s4hs-wash ${L.f}" style="--c:${L.c}"></span><span class="${cls} ${L.f}" style="${box(rr, `--c:${L.c}`)}"></span>`; }
      case 'frames': { const cards = (window.__s4hhCards && window.__s4hhCards()) || []; return `<span class="${cls}" style="${box(r)}">${Array.from({ length: L.n || 3 }, (x, i) => `<i style="background-image:url(${asset(cards[i] ? 'assets/cards/art/' + cards[i].id + '.webp' : 'assets/cards/back.webp')})"></i>`).join('')}</span>`; }
      case 'shelf': return `<span class="${cls} lit" style="${box(r)}"></span>`;
      case 'glass': return `<span class="${cls} glass" style="${box(r)}"></span>`;
    }
    return '';
  }
  // ---------- the kit's layers: Director's compositor, in DOM (all boxes in % of the plate; 1cqw = 1% of the plate's width) ----------
  const R = 1280 / 853, P = v => (v * 100).toFixed(3) + '%', Q = v => (v * 100).toFixed(3) + 'cqw';
  const SHC = 'rgba(20,12,6,';
  const dsh = sh => sh ? `drop-shadow(${Q(sh.dx)} ${Q(sh.dy / R)} ${Q(sh.blur * 2)} ${SHC}${sh.a}))` : '';
  const kimg = (cls, file, x, y, w, h, z, filt, extra) => `<img data-sl="${cls.split(' ')[0].replace('s4hs-', '')}" class="s4hs-k ${cls}" alt="" decoding="async" src="${asset(KD + file)}" style="left:${P(x)};top:${P(y)};width:${P(w)};height:${P(h)};z-index:${z};${filt ? 'filter:' + filt + ';' : ''}${extra || ''}">`;
  const glowAt = (x, y, rW, a, rgb, z) => `<span class="s4hs-kg" style="left:${P(x - rW)};top:${P(y - rW * R)};width:${P(rW * 2)};height:${P(rW * 2 * R)};z-index:${z};background:radial-gradient(closest-side,rgba(${(rgb || [255, 214, 150]).join(',')},${(Math.min(1, a) * .36).toFixed(3)}),rgba(${(rgb || [255, 214, 150]).join(',')},0))"></span>`;
  const contactAt = (cx, by, w, a, z) => `<span class="s4hs-kc" style="left:${P(cx - w / 2)};top:${P(by - w * .07 * R)};width:${P(w)};height:${P(w * .14 * R)};z-index:${z};--a:${a}"></span>`;
  const CUPS = ['cup_bronze', 'cup_silver_dart', 'cup_gold_cup', 'cup_crystal', 'cup_champion'];
  function trophyCups() { try { const t = TC_API.st(), L = TC_API.D.TROPHIES; const won = L.filter(x => (t.troph || []).some(y => y.id === x.id));
      return won.slice(-8).map((x, i) => CUPS[Math.min(CUPS.length - 1, (x.lv != null ? x.lv : x.tier != null ? x.tier : i) | 0)]); } catch (e) { return []; } }
  function kitLayers(id, t, prev) {
    const st = kstage(t), L = KIT.lib, Z = KIT.z || {}, S = KIT.shadow || {}, eq = resolved(t, prev); if (!st) return '';
    const g = st.grade, gid = 's4hsG' + t, gf = g ? `url(#${gid})` : '', out = [];
    const fx = sl => prev && prev.fx && prev.slot === sl ? ' fx' : '';
    const lib = sl => kitOf(eq, sl);
    if (t === tierNow()) out.push(dmgLayers(st, t));   /* move-in damage: above the plate, below every item */
    let x;
    if ((x = lib('rug'))) { const [k, v] = x, a = st.rug, w = a.w, h = w * R * v.size[1] / v.size[0]; out.push(contactAt(a.x, a.y + h / 2, w * 1.02, .35, (Z.rug || 10) - 1), kimg('s4hs-rug' + fx('rug'), v.file, a.x - w / 2, a.y - h / 2, w, h, Z.rug || 10, [gf, `drop-shadow(0 ${Q(.004 / R)} ${Q(.004)} ${SHC}.45))`].join(' '))); }
    if ((x = lib('oche'))) { const [k, v] = x, a = st.oche, w = a.w, h = w * R * v.size[1] / v.size[0]; out.push(contactAt(a.x, a.y + h / 2, w * 1.02, .35, (Z.oche || 20) - 1), kimg('s4hs-oche' + fx('oche'), v.file, a.x - w / 2, a.y - h / 2, w, h, Z.oche || 20, [gf, v.desat ? `saturate(${1 - v.desat}) brightness(.88)` : ''].join(' '))); }
    if ((x = lib('surround'))) { const [k, v] = x, b = st.board, dc = v.disc || [.5, .5, .3], kk = (b.d * 1.04) / (2 * dc[2]), w = kk, h = kk * R * v.size[1] / v.size[0];
      out.push(kimg('s4hs-surround' + fx('surround'), v.file, b.x - dc[0] * w, b.y - dc[1] * h, w, h, Z.surround || 30, [gf, dsh(S.wall_contact), dsh(S.wall)].join(' '))); }
    if ((x = lib('board'))) { const [k, v] = x, b = st.board, w = b.d, h = w * R * v.size[1] / v.size[0]; out.push(kimg('s4hs-board' + fx('board'), v.file, b.x - w / 2, b.y - h / 2, w, h, Z.board || 31, [gf, dsh(S.wall_small)].join(' '))); }
    if ((x = lib('light')) && x[1].mount === 'floor' && st.plant_floor) { const [k, v] = x, fy = st.plant_floor.y, h = Math.min((v.h_m || 1.5) * (KIT.px_per_m_H || .35), .42), w = h / R * v.size[0] / v.size[1], lx = st.lamp_x != null ? st.lamp_x : .31;
      /* a standing lamp (compose.py): left of the oche, feet on the floor line, a contact shadow, the glow at the shade */
      out.push(contactAt(lx, fy, w * .6, .55, (Z.light || 35) - 1), kimg('s4hs-light' + fx('light'), v.file, lx - w / 2, fy - h, w, h, Z.plant_floor || 60, ''));
      out.push(glowAt(lx, fy - h * .86, .06 * .95, v.glow || .6, null, (Z.plant_floor || 60) + 1)); x = null; }
    if ((x = x || lib('light')) && x[1].mount !== 'floor') { const [k, v] = x, kind = v.mount || 'wall_above', a = st.light[kind], w = v.w, h = w * R * v.size[1] / v.size[0];
      const y0 = kind === 'ring' ? a.y - h / 2 : kind === 'ceiling' ? a.y : a.y - h; out.push(kimg('s4hs-light' + fx('light'), v.file, a.x - w / 2, y0, w, h, Z.light || 35, kind === 'ring' ? dsh(S.wall_small) : [kind === 'ceiling' ? gf : gf, kind === 'ceiling' ? '' : dsh(S.wall_small)].join(' ')));
      out.push(glowAt(st.board.x, st.board.y, st.board.d * .95, (v.glow || .5) * .6, null, (Z.board || 31) + 1));
      if (kind !== 'ring') out.push(glowAt(a.x, kind === 'ceiling' ? a.y + .05 : a.y - .02, .05 * .95, .45, null, (Z.light || 35) + 1)); }
    if ((x = lib('cards'))) { const [k, v] = x, C = st.cards, fw = C.w, fh = fw * R * v.size[1] / v.size[0], win = v.window || [.12, .09, .89, .91]; const cards = (window.__s4hhCards && window.__s4hhCards()) || [], PR = KIT.prints || [], top = !!v.art_on_top, zc = Z.cards || 30; let n = 0;
      /* Director's ChatGPT P2: when an earned card has replaced a print since the wall was last drawn, that frame glows once */
      let seen = cards.length; try { const v0 = localStorage.getItem('tops_s4hh_cards'); seen = v0 == null ? cards.length : +v0 || 0; if (!prev) localStorage.setItem('tops_s4hh_cards', String(cards.length)); } catch (e) {}
      const fresh = i => !prev && i >= seen && i < cards.length && i < C.rows.length * C.cols.length;
      /* earned cards fill the frames from the first; the rest show Director's starter prints in order (slots.json cards.empty 'prints');
         a frame with its own backing (art_on_top, the corkboard) draws under the art */
      C.rows.forEach(cy => C.cols.forEach(cx => { const x0 = cx - fw / 2, y0 = cy - fh / 2, i = n++, card = cards[i], pr = !card && C.empty === 'prints' ? PR[i - cards.length] : null;
        const src = card ? asset('assets/cards/art/' + card.id + '.webp') : pr ? asset(KD + pr.file) : asset('assets/cards/back.webp');
        out.push(`<span class="s4hs-kart${card ? (fresh(i) ? ' nw' : '') : pr ? ' pr' : ' bk'}" style="left:${P(x0 + win[0] * fw)};top:${P(y0 + win[1] * fh)};width:${P((win[2] - win[0]) * fw)};height:${P((win[3] - win[1]) * fh)};z-index:${top ? zc + 1 : zc};background-image:url(${src})${g ? `;filter:${gf}` : ''}"></span>`);
        out.push(kimg('s4hs-cards' + fx('cards'), v.file, x0, y0, fw, fh, top ? zc : zc + 1, [gf, dsh(S.wall_small)].join(' '))); })); }
    /* the big items (compose.py 'feature'): Career's Games and Furniture slots, and a TV or trophy cabinet bought as wall art / trophy
       display. Tall ones stand in the right-hand corner (x .79, capped at .34 of the plate), wide ones forward on the floor by the left wall;
       one in each spot (Furniture wins the forward spot, then Games, then the wall/trophy pick). A corner item moves the floor plant. */
    const FEAT = featOf(eq);
    const featSl = new Set(Object.values(FEAT).map(f => f[0]));
    let gf0 = out.length;
    Object.entries(FEAT).sort((a, b) => (a[0] === 'corner') - (b[0] === 'corner')).forEach(([spot, [sl, [k, v]]]) => { if (spot === 'corner') gf0 = out.length; const { cx, fy, w, h } = featGeom(st, v), zf = (Z.feature || 45);
      out.push(contactAt(cx, fy, w * .62, .5, zf - 1), contactAt(cx, fy - h * .03, w * .42, .42, zf - 1));
      out.push(kimg('s4hs-feature' + fx(sl), v.file, cx - w / 2, fy - h, w, h, zf, [gf, v.wall ? dsh(S.wall_contact) : ''].join(' ')));
      if (v.glow) out.push(glowAt(cx, fy - h * .55, .07, v.glow, v.glow_rgb, zf + 1)); });
    /* the corner item is a group, so the room's phone fit (fitKit) pans or slides it into view like the trophy unit */
    if (FEAT.corner && out.length > gf0) out.push(`<div class="s4hs-grp" data-grp="feature">${out.splice(gf0).join('')}</div>`);
    let gs = out.length;
    if ((x = lib('deco')) && !featSl.has('deco')) { const [k, v] = x, a = st.deco, w = Math.min(v.w || a.w, a.w_max || 9), h = w * R * v.size[1] / v.size[0];
      out.push(kimg('s4hs-deco' + fx('deco'), v.file, a.x - w / 2, a.y - h / 2, w, h, Z.deco || 30, [v.glow ? '' : gf, dsh(S.wall_small)].join(' ')));
      if (v.glow) out.push(glowAt(a.x, a.y, w * .8, v.glow, v.glow_rgb, (Z.deco || 30) + 1)); }
    if (out.length > gs) out.push(`<div class="s4hs-grp" data-grp="deco">${out.splice(gs).join('')}</div>`); gs = out.length;
    if ((x = lib('trophy')) && !featSl.has('trophy')) { const [k, v] = x, U = unitBox(st, 'trophy', v), w = U.w, h = U.h, x0 = U.x0, y0 = U.y0, zt = U.floor ? (Z.plant_floor || 60) - 2 : Z.trophy || 30;
      if (U.floor) out.push(contactAt(U.fx, U.fy, w * .9, .5, zt - 1));
      out.push(kimg('s4hs-trophy' + fx('trophy'), v.file, x0, y0, w, h, zt, [gf, dsh(S.wall_contact), dsh(S.wall)].join(' ')));
      const cups = trophyCups(), lines = v.shelf_lines || [], tops = v.shelf_tops || [];
      lines.forEach((ly, li) => { const row = cups.filter((c, j) => j % lines.length === li); row.forEach((cid, j) => { const ci = L[cid]; if (!ci) return;   /* cup height: Director's h x the unit's width, capped by the shelf's clear height */
          const ch = Math.max(.01, Math.min(ci.h * w * R, (ly - (tops[li] != null ? tops[li] : ly - .3)) * h * .92)), cw = ch / R * ci.size[0] / ci.size[1], cx = x0 + w * (.12 + .76 * (j + .5) / row.length);
          out.push(kimg('s4hs-cup', ci.file, cx - cw / 2, y0 + ly * h - ch + .001, cw, ch, zt + 1, [gf, dsh(S.wall_small)].join(' '))); }); }); }
    if (out.length > gs) out.push(`<div class="s4hs-grp" data-grp="trophy">${out.splice(gs).join('')}</div>`);
    ['plant_shelf', 'plant_floor'].forEach(sl => { const y = lib(sl); if (!y) return; const [k, v] = y, a = sl === 'plant_floor' && FEAT.corner ? Object.assign({}, st[sl], { x: st.plant_floor_alt_x != null ? st.plant_floor_alt_x : .37 }) : st[sl], h = Math.min((v.h_m || .6) * (KIT.px_per_m_H || .35), a.max_h || .3), w = h / R * v.size[0] / v.size[1];
      if (sl === 'plant_floor') out.push(contactAt(a.x, a.y, w * .42, .62, (Z[sl] || 60) - 1), contactAt(a.x, a.y + .002, w * .25, .5, (Z[sl] || 60) - 1));
      out.push(kimg('s4hs-' + sl + fx(sl), v.file, a.x - w / 2, a.y - h, w, h, Z[sl] || (sl === 'plant_floor' ? 60 : 40), [gf, sl === 'plant_shelf' ? dsh(S.wall_small) : ''].join(' '))); });
    const svg = g ? `<svg class="s4hs-gsvg" aria-hidden="true" width="0" height="0"><filter id="${gid}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${g.map(v => Math.min(1.6, Math.max(.4, v)).toFixed(3)).map((v, i) => i === 0 ? `${v} 0 0 0 0` : i === 1 ? `0 ${v} 0 0 0` : `0 0 ${v} 0 0`).join(' ')} 0 0 0 1 0"/></filter></svg>` : '';
    if (eq.paint) out.push(`<i data-sl="paint" hidden></i>`);   /* the paint is on the plate itself (a marker for QA) */
    return `<div class="s4hs-lay kit" aria-hidden="true" data-stage="${t}">${svg}${out.join('')}</div>`;
  }
  // the layers for a stage: what's equipped (or a preview of one slot)
  function layers(id, tier, prev) {
    loadKit(); if (KIT) return kitLayers(id, tier | 0, prev);
    loadMan(id); const S = slotsFor(id, tier), h = hs(), eq = Object.assign({}, h.equipped); if (prev) { if (prev.id) eq[prev.slot] = prev.id; else delete eq[prev.slot]; }
    let nm = ''; try { nm = save.name || ''; } catch (e) {}
    const order = ['paint', 'rug', 'oche', 'surround', 'board', 'frames', 'deco', 'plant', 'trophy', 'light'];
    return `<div class="s4hs-lay" aria-hidden="true">${order.map(sl => { const it = eq[sl] && itemOf(eq[sl]); return it && S[sl] ? look(it, S[sl], nm).replace('class="s4hs-it', `data-sl="${sl}" class="s4hs-it${prev && prev.slot === sl && prev.fx ? ' fx' : ''}`) : ''; }).join('')}</div>`;
  }
  /* the phone's crop can cut the right-hand display zone (Director's phone-safe layout assumes a 3:2 crop of x .165-.835 at 390; the hub's
     room is taller there, so it shows ~.21-.79). First the whole room pans (the plate's spare width either side of the cover crop, so
     nothing moves against the wall), then, only if that isn't enough, the trophy unit / wall deco slide back inside as before (and the
     shelf marker with them). Runs after a draw and on resize, in the hub only. */
  function fitKit() { const room = document.querySelector('#rbApp .s4hh-room.in'); if (!room) return; if (room.classList.contains('cz') && SH) { frameRoom(); return; }   /* customising: the slot framing owns the pan */
    const stg = room.querySelector('.s4hh-stage'); if (stg) { stg.style.transition = 'none'; stg.style.removeProperty('--hs-pan'); requestAnimationFrame(() => requestAnimationFrame(() => { stg.style.transition = ''; })); }   /* measured and set at once: no transition mid-measure */
    const R0 = room.getBoundingClientRect(), M = 6, span = g => { let r = null; g.querySelectorAll('img').forEach(i => { const b = i.getBoundingClientRect(); if (!b.width) return; r = r ? { l: Math.min(r.l, b.left), r: Math.max(r.r, b.right) } : { l: b.left, r: b.right }; }); return r; };
    const gs = [...room.querySelectorAll('.s4hs-grp')]; gs.forEach(g => { g.style.transform = ''; });
    let need = 0; gs.forEach(g => { const r = span(g); if (r && r.r > R0.right - M) need = Math.min(need, R0.right - M - r.r); });
    if (need && stg) { const S0 = stg.getBoundingClientRect(), slack = Math.max(0, S0.right - R0.right);
      let ml = Infinity; room.querySelectorAll('.s4hh-mk').forEach(m => { const b = m.getBoundingClientRect(); if (b.width) ml = Math.min(ml, b.left - R0.left - M); });   /* no marker may leave the room */
      const pan = Math.max(need, -slack, -Math.max(0, ml));   /* pan left by what's needed, never past the plate's own edge or a marker */
      if (pan) stg.style.setProperty('--hs-pan', pan.toFixed(1) + 'px'); }
    gs.forEach(g => { const r = span(g); let dx = 0; if (r && r.r > R0.right - M) dx = R0.right - M - r.r; if (r && r.l + dx < R0.left + M) dx = R0.left + M - r.l; if (Math.abs(dx) >= .5) { g.style.transform = `translateX(${dx.toFixed(1)}px)`; LOG('s4hs_slide', { grp: g.dataset.grp, dx: Math.round(dx), w: innerWidth }); } else dx = 0;   /* the last-resort slide: logged so it shows up if it ever becomes routine */
      if (g.dataset.grp === 'trophy') { const m = room.querySelector('.s4hh-shelf'); if (m) { m.style.translate = dx ? `${dx.toFixed(1)}px 0` : ''; } } }); }
  addEventListener('resize', () => { try { fitKit(); } catch (e) {} });
  function redraw(prev) { const st = document.querySelector('#rbApp .s4hh-stage'), h = document.querySelector('#rbApp .s4hh'); if (!st || !h) return;
    if (NHZ() && TOPS_NHCZ.redraw(st, h, prev)) return; const old = st.querySelector('.s4hs-lay');
    if (!st.closest('.s4hh-room.in')) { if (old) old.remove(); return; }   /* the room's slots draw on the interior only, never on the outside picture */
    if (KIT && st.closest('.s4hh-room.in')) { const pl = st.querySelector('.s4hh-pl'), p = plate(h.dataset.home, +h.dataset.stage || 0, resolved(+h.dataset.stage || 0, prev)); if (pl && p) { pl.dataset.want = p.want; if (pl.getAttribute('src') !== p.src) pl.src = p.src; pl.classList.toggle('fx', !!(prev && prev.fx && prev.slot === 'paint')); } }
    const tmp = document.createElement('div'); tmp.innerHTML = layers(h.dataset.home, +h.dataset.stage || 0, prev); const n = tmp.firstChild; if (old) old.replaceWith(n); else st.querySelector('.s4hh-pl').after(n); try { fitKit(); } catch (e) {} }

  // ---------- the sheet ----------
  const SEL = { tab: 'cz', grp: 'darts', slot: 'board', pick: undefined, view: 'int', cmp: 'new', mini: false };
  function tile(it) {
    const s = state(it), L = (it && it.look) || {};
    /* the room's own, on the kit: the stage's default item's own picture and name (none: an empty slot); paint: the plate's wall */
    const dflt = !it && KIT ? (() => { const id = SEL.slot === 'paint' ? null : defOf(tierNow(), SEL.slot); return id && KIT.lib[id] ? { id, v: KIT.lib[id] } : null; })() : null;
    const ownNm = !it && KIT ? (dflt ? DEF_NAME[dflt.id] || (itemOf(dflt.id) || {}).name || nice(dflt.id) : SEL.slot === 'paint' ? 'Original walls' : 'None') : 'Room\u2019s own';
    if (dflt) return tileHtml(`<i class="sw im"><img alt="" src="${asset(KD + dflt.v.file)}"></i>`, s, null, ownNm);
    if (SEL.slot === 'room_style') {   /* a style's tile is its own room (the plate, cropped to the back wall); the room's own = the stage's default finish */
      const L0 = styleList(tierNow()), d0 = L0.find(x => x.id === 'st_default'), sy = it ? L0.find(x => x.id === (it.kit || it.id)) : d0;
      const sw2 = sy ? `<i class="sw im sty" style="background:url('${asset(KD + sy.plate)}') 4% 62% / 300% auto no-repeat"></i>` : `<i class="sw stock"></i>`;
      return tileHtml(sw2, s, it, it ? null : (d0 ? d0.label : 'Room\u2019s own')); }
    const kk = it && KIT && (KIT.lib[it.kit] ? it.kit : KIT.lib[it.id] ? it.id : null);   /* kit art by Career's kit map, or a library entry under the item's own id */
    const sw = kk ? `<i class="sw im"><img alt="" src="${asset(KD + KIT.lib[kk].file)}"></i>` : it && it.rgb ? `<i class="sw" style="background:rgb(${it.rgb.join(',')})"></i>` : !it ? `<i class="sw stock"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M3 11l9-7 9 7'/><path d='M5 10v10h14V10'/></svg></i>` : L.k === 'paint' ? `<i class="sw" style="background:${L.c}"></i>` : L.k === 'board' ? `<i class="sw bd">${boardSvg(L.a, L.b)}</i>` : `<i class="sw ${L.k === 'flag' ? 'hs-flag' : esc(L.k || '')}" style="--c:${L.k === 'light' ? 'rgb(' + L.c + ')' : L.c || '#888'};--e:${L.e || '#555'}">${L.k === 'neon' ? '180' : ''}</i>`;
    return tileHtml(sw, s, it, ownNm);
  }
  function tileHtml(sw, s, it, ownNm) {
    const sel = SEL.pick === (it ? it.id : null);
    const tag = !it ? (s === 'equipped' ? (NHZ() && SEL.pick ? 'Current' : 'Equipped') : sel ? 'Previewing' : NHZ() ? 'Reset' : 'Room\u2019s own') : s === 'equipped' ? 'Equipped' : sel && s !== 'locked' ? 'Previewing' : s === 'owned' ? 'Owned' : s === 'locked' ? (shelfWait(it) ? shelfPill(it) : it.reward ? 'Reward' : NHZ() ? 'Comes free' : (it.comes ? 'Free at stage ' : 'Stage ') + it.minStage) : s === 'soon' ? 'Soon' : it.isSet ? 'Set \u00b7 ' + money(it.price) : (NHZ() && it.slot === 'tro_style' && it.price) ? shelfPill(it) : it.price ? money(it.price) : 'Free';
    const nm = it ? it.name : ownNm;
    return `<button type="button" class="hs-tl hs-${s}${sel ? ' sel' : ''}${it ? '' : ' own'}" role="option" aria-selected="${sel}" data-it="${it ? esc(it.id) : ''}" aria-label="${esc(nm)}, ${s === 'locked' ? 'locked, ' : ''}${esc(tag)}">${sw}<span class="nm">${esc(nm)}</span><small>${esc(tag)}</small></button>`;
  }
  function action() {   // one button: what it does on top, what it means underneath (the bank after, or why not)
    const it = SEL.pick ? itemOf(SEL.pick) : null, s = SEL.pick === undefined ? null : state(it), sp = spendable();
    const B = (t, sub, go) => `<button type="button" class="ok"${go ? ' data-buy' : ' disabled'}><b>${t}</b><small class="af">${sub}</small></button>`;
    const it0 = SEL.pick ? itemOf(SEL.pick) : null, pv = SEL.pick !== undefined && !(it0 && state(it0) === 'equipped') && !(SEL.pick === null && s === 'equipped');
    /* previewing: just the item's name (Hayden 18:30: 'Charcoal weave r...' truncated); otherwise what you can spend */
    const line = pv ? `<p class="hs-ln pvl"><b class="pv">Preview</b><span>${esc(it0 ? it0.name : 'The room\u2019s own')}${(() => { try { const Z = window.TOPS_CZ2; return it0 && Z && Z.on('penthouse') && (it0.slot === 'rug' || it0.slot === 'oche') && !Z.has('penthouse', it0) ? ' · temporary look, art coming' : (window.TOPS_CAB ? TOPS_CAB.note(it0) : ''); } catch (e) { return ''; } })()}</span></p>` : `<p class="hs-ln"><span></span><small>${money(sp.spend)} to spend · ${money(sp.reserve)} kept for entries</small></p>`;
    return line + act(it, s, sp, B);
  }
  const gateFor = it => { const R = HREP(); if (!R || !R.gateOf || !it) return null; try { const g = R.gateOf(career(), it.id, it.slot); return g && g.id ? g : null; } catch (e) { return null; } };
  const saveBtn = (it, s) => { try { const HI = window.TOPS_HOMEITEMS; if (!NHZ() || !it || !HI || !HI.setTarget || s !== 'short') return ''; const t = HI.target(career()), on = t && t.id === it.id; return `<button type="button" class="hs-save${on ? ' on' : ''}" data-save="${esc(it.id)}" aria-pressed="${on ? 'true' : 'false'}">${on ? 'Saving up for this \u00b7 tap to stop' : 'Save up for this'}</button>`; } catch (e) { return ''; } };
  const setAct = (it, s, sp, B) => { const v = it.set, no = v.parts.filter(p => p.owned).length, parts = `<details class="hs-pd"><summary>${v.parts.length} matching items${no ? ' \u00b7 ' + no + ' owned (taken off the price)' : ''}</summary><ul class="hs-parts">${v.parts.map(p => `<li class="${p.owned ? 'own' : ''}"><span>${esc(p.name)}</span><small>${p.owned ? 'Owned' : money(p.price)}</small></li>`).join('')}</ul></details>`;
    if (s === 'equipped') return B('Set on', 'Every part is on') + parts; if (s === 'owned') return B('Equip set \u00b7 free', 'You own every part', 1) + parts;
    if (s === 'short') return B('Need ' + money(it.price - sp.spend) + ' more', 'Your tour money (' + money(sp.reserve) + ') always stays') + parts;
    return B('BUY SET \u00b7 ' + money(it.price), (v.save ? 'Save ' + money(v.save) + ' on the parts. ' : 'The whole room in one go. ') + 'Bank after: ' + money(sp.bank - it.price), 1) + parts; };
  function act(it, s, sp, B) {
    if (it && it.isSet && SEL.pick !== undefined) return setAct(it, s, sp, B) + saveBtn(it, s);
    return act0(it, s, sp, B) + saveBtn(it, s); }
  function act0(it, s, sp, B) {
    if (SEL.pick === undefined) return B('Tap one to try it', 'It shows in the room before you buy');
    if (!it) return s === 'equipped' ? B('The room\u2019s own', 'As the room came') : B('Use the room\u2019s own', 'Free · you keep what you bought', 1);
    if (s === 'equipped') return NHZ() && it.slot === 'tro_style' ? B('Shelf upgraded', 'Your wall holds ' + shelfCapAt(shelfN()) + ' trophies') : B('Equipped', esc(it.name));
    if (s === 'owned') return NHZ() && it.slot === 'tro_style' ? B('Equip look · free', 'Your wall still holds ' + shelfCapAt(shelfN()) + ' trophies', 1) : B('Equip · free', 'You own it', 1);
    if (it.slot === 'room_style' && !styleReady(tierNow())) return B('Finish the inside repairs first', 'A style is the whole finished room');
    if (s === 'soon') return B('Preview only', 'Coming soon · nothing is charged or saved');
    if (shelfWait(it)) return B('Buy ' + shelfNextNm(it) + ' first', 'Shelf styles unlock one step at a time');
    if (s === 'locked' && it.reward) return B('A reward', 'Earned by completing its card set. It is not for sale.');
    if (s === 'locked' && NHZ()) return B('Comes with your home', 'Included with your room. It is not for sale.');
    if (s === 'locked') return it.comes ? B('Comes with stage ' + it.minStage, 'Free when the house gets there') : B('Unlocks at stage ' + it.minStage, NHZ() ? 'Upgrade your house to stage ' + it.minStage + ' to fit this' : 'Renovate to stage ' + it.minStage + ' to fit this');
    if (s === 'short') return B('Need ' + money(it.price - sp.spend) + ' more', 'Your tour money (' + money(sp.reserve) + ') always stays');
    const g = gateFor(it); if (g) { const tot = g.replaces ? Math.max(it.price, g.price) : it.price + g.price; return sp.spend >= tot ? `<button type="button" class="ok" data-buy data-fixbuy><b>Fix + buy · ${money(tot)}</b><small class="af">${esc(g.n)} first (${money(g.price)}) · bank after ${money(sp.bank - tot)}</small></button>` : B('Need ' + money(tot - sp.spend) + ' more', esc(g.n) + ' first (' + money(g.price) + ')'); }
    if (NHZ() && it.slot === 'tro_style') return shelfKind(it) === 'next' ? B('BUY UPGRADE · ' + money(it.price), 'Your wall holds ' + shelfCapAt(shelfN() + 1) + ' trophies. Bank after: ' + money(sp.bank - it.price), 1) : B('Buy look · ' + money(it.price), 'Your wall still holds ' + shelfCapAt(shelfN()) + ' trophies. Bank after: ' + money(sp.bank - it.price), 1);
    return B('Buy &amp; equip · ' + money(it.price), 'Bank after purchase: ' + money(sp.bank - it.price), 1);
  }
  function repBody() { const R = HREP(), c = career(); if (!R) return '<p>Nothing to fix.</p>'; let L = [], cd = null; try { L = R.repairs(c, { tonight: tonightCost(), view: 'int' }); cd = R.condition(c); } catch (e) {}
    if (cd && cd.inside) { const i = cd.inside, p = i.total ? i.done / i.total : 1; cd = Object.assign({}, cd, { done: i.done, total: i.total, pct: Math.round(p * 100), word: p >= 1 ? 'Done up' : i.done === 0 ? 'Rundown' : p < .5 ? 'Getting there' : 'Tidy' }); }   /* this sheet is the inside; the outside has Career's own sheet */
    if (!L.length) return `<p class="hs-ok">${cd && cd.total ? 'Done up. Every repair here is finished.' : 'Nothing to fix in this house.'}</p>`;
    const open = L.filter(x => !x.done); if (!SEL.job || !L.some(x => x.id === SEL.job && !x.done)) SEL.job = open[0] ? open[0].id : null;
    const j = L.find(x => x.id === SEL.job), sp = spendable(), IC = { clutter: '🗑', walls: '🧱', floor: '🪵', window: '🪟', power: '💡', ceiling: '🏚' };
    const meter = `<div class="hs-cond" role="img" aria-label="House condition: ${esc(cd.word)}, ${cd.done} of ${cd.total} repairs"><b>${esc(cd.word)}</b><span><i style="width:${cd.pct}%"></i></span><small>${cd.done}/${cd.total} repairs</small></div>`;
    const tiles = L.map(x => `<button type="button" class="hs-tl hs-job${x.done ? ' hs-done' : ''}${x.id === SEL.job ? ' sel' : ''}" role="option" aria-selected="${x.id === SEL.job}" data-job="${x.id}" ${x.done ? 'disabled' : ''} aria-label="${esc(x.n)}, ${x.done ? 'done' : money(x.price)}"><i class="sw ic" aria-hidden="true">${IC[x.area] || '🔧'}</i><span class="nm">${esc(x.n)}</span><small>${x.done ? 'Done' : money(x.price)}</small></button>`).join('');
    const btn = !j ? `<button type="button" class="ok" disabled><b>All fixed</b><small class="af">Time to make it yours</small></button>` : j.canBuy ? `<button type="button" class="ok" data-fix="${j.id}"><b>Fix · ${money(j.price)}</b><small class="af">Bank after: ${money(sp.bank - j.price)}</small></button>` : `<button type="button" class="ok" disabled><b>Not yet</b><small class="af">${esc(j.why || 'Not yet')}</small></button>`;
    return `${meter}<div class="rw" role="listbox" aria-label="Repairs">${tiles}</div><div class="hs-ac"><p class="hs-ln"><span></span><small>${money(sp.spend)} to spend · ${money(sp.reserve)} kept for entries</small></p>${btn}</div>`; }
  /* FREE CLEANUP (Hayden 7:21pm, v5.03: 'got another free cleanup card and can't find where to use it'): the button sits at the top of the sheet on
     every tab, with the count. It does the dearest open job the voucher covers (TOPS_S4HOUSE.bee, the same call the hub chip makes). */
  function beeBar() { const R = HREP(), c = career(); let v = null, ok = false; try { v = R && R.vouchers && R.vouchers(c); ok = v && v.held && (R.repairs(c, { tonight: tonightCost() }) || []).some(x => x.voucher && !x.done); } catch (e) {}
    if (!v || !v.held) return ''; const n = v.held, w = n + ' free cleanup' + (n > 1 ? 's' : '');
    return ok ? `<button type="button" class="ok hs-bee" data-bee><b>Use free cleanup · ${n} left</b><small class="af">Your mates do one quick repair, free</small></button>`
      : `<p class="hs-note hs-bee0">${w} ready. They cover small jobs${v.cap ? ' up to ' + money(v.cap) : ''}, and none that small is left in this house.</p>`; }
  /* ---------- three phases: Repairs > Renovate > Furnish ---------- */
  const repairsDone = () => { if (!HREP()) return true; try { return openRepairs().length === 0; } catch (e) { return true; } };
  const repCount = () => { try { const cd = HREP().condition(career()), i = cd.inside || cd; return [i.done | 0, i.total | 0]; } catch (e) { return [0, 0]; } };
  const furnCount = () => { try { const h = hs(); const slots = groups().flatMap(g => g[2]).length; return [Object.keys(h.equipped).filter(k => h.equipped[k]).length, slots]; } catch (e) { return [0, 1]; } };
  const RN_STEPS = [['Knock through', 'Take out the wall. The room gets wider.'], ['Window and ceiling', 'A bigger window and a raised ceiling.'], ['Extension', 'A second area, with room for a pool table or a bar.']];
  /* Career sets the prices: TOPS_HOME.renoStepPrice(career, stageId, n) when it lands; until then a share of the next house's price */
  function renoPrice(id, n) { try { if (typeof H.renoStepPrice === 'function') { const p = H.renoStepPrice(career(), id, n); if (p > 0) return Math.round(p); } } catch (e) {}
    let base = 1500; try { const hm = H.HOMES || [], t = tierNow(); base = (hm[t + 1] || hm[t] || {}).price || base; } catch (e) {} return Math.max([150, 300, 500][n - 1], Math.round(base * [.12, .2, .3][n - 1] / 10) * 10); }
  function phaseBar() { const [rd, rt] = repCount(), rn = renoSaved((kbase(tierNow()) || {}).id), [fd, ft] = furnCount(), rdone = repairsDone();
    const seg = (k, label, a, b, on, lock) => `<div class="hs-ph${on ? ' on' : ''}${lock ? ' lk' : ''}" role="img" aria-label="${label}: ${a} of ${b}${lock ? ', locked until the repairs are done' : ''}"><b>${lock ? '🔒 ' : ''}${label}</b><span><i style="width:${b ? Math.round(100 * a / b) : 100}%"></i></span><small>${a}/${b}</small></div>`;
    return `<div class="hs-phs" role="group" aria-label="House progress: repairs, renovate, furnish">${seg('rp', 'Repairs', rd, rt, SEL.tab === 'rp', false)}${seg('rv', 'Renovate', rn, 3, SEL.tab === 'rv', !rdone)}${seg('cz', 'Furnish', fd, ft, SEL.tab === 'cz', false)}</div>`; }
  function renoBody() { const b = kbase(tierNow()); if (!b) return '<p>Loading the house.</p>'; const id = b.id, done = renoSaved(id), sp = spendable();
    if (!repairsDone()) { const [rd, rt] = repCount(); return `${phaseBar()}<div class="hs-lockp"><p><b>Locked.</b> Finish the repairs first. ${rd} of ${rt} done.</p><button type="button" class="ok" data-tb="rp"><b>Go to Repairs</b></button></div>`; }
    if (SEL.rvPick != null && SEL.rvPick > done + 1) SEL.rvPick = undefined; const sel = SEL.rvPick != null ? SEL.rvPick : Math.min(3, done + 1);
    const cards = RN_STEPS.map(([n, d], i) => { const k = i + 1, st = k <= done ? 'done' : k === done + 1 ? 'next' : 'lock', has = !!(b.reno && b.reno[i]);
      return `<button type="button" class="hs-tl hs-rv ${st}${k === sel ? ' sel' : ''}" data-rvp="${k}" ${st === 'lock' ? 'disabled' : ''} role="option" aria-selected="${k === sel}" aria-label="Step ${k}, ${n}, ${st === 'done' ? 'done' : st === 'lock' ? 'locked until step ' + (k - 1) : money(renoPrice(id, k))}"><i class="sw ic" aria-hidden="true">${['🧱', '🪟', '🏠'][i]}</i><span class="nm">${k}. ${esc(n)}</span><small>${st === 'done' ? 'Done' : st === 'lock' ? 'After step ' + (k - 1) : has ? money(renoPrice(id, k)) : 'Plate coming'}</small></button>`; }).join('');
    const k = Math.min(3, done + 1), has = !!(b.reno && b.reno[k - 1]), price = renoPrice(id, k);
    const btn = done >= 3 ? '<button type="button" class="ok" disabled><b>Fully renovated</b><small class="af">Furnish it next</small></button>'
      : !has ? `<button type="button" class="ok" disabled><b>Coming soon</b><small class="af">${esc(RN_STEPS[k - 1][0])}: the new room is being drawn</small></button>`
      : sp.spend >= price ? `<button type="button" class="ok" data-rvbuy="${k}"><b>${esc(RN_STEPS[k - 1][0])} · ${money(price)}</b><small class="af">Bank after: ${money(sp.bank - price)}</small></button>`
      : `<button type="button" class="ok" disabled><b>Not yet</b><small class="af">${money(price)} needed · ${money(sp.spend)} to spend</small></button>`;
    return `${phaseBar()}<div class="rw" role="listbox" aria-label="Renovation steps">${cards}</div><div class="hs-ac"><p class="hs-ln"><span></span><small>${esc(RN_STEPS[sel - 1] ? RN_STEPS[sel - 1][1] : '')}</small></p>${btn}</div>`; }
  function buyReno(n) { const b = kbase(tierNow()); if (!b) return { ok: false, why: 'Not yet' }; const id = b.id, done = renoSaved(id);
    if (!repairsDone()) return { ok: false, why: 'Finish the repairs first' }; if (n !== done + 1 || n > 3) return { ok: false, why: 'Not that step yet' }; if (!(b.reno && b.reno[n - 1])) return { ok: false, why: 'Coming soon' };
    const price = renoPrice(id, n), sp = spendable(); if (sp.spend < price) return { ok: false, why: 'Not enough yet' };
    const c = career(), h = hs(); c.bank = Math.floor(c.bank || 0) - price; if (!h.reno || typeof h.reno !== 'object') h.reno = {}; h.reno[id] = n; try { persist(); } catch (e) {} LOG('s4hs_reno', { stage: id, step: n, price }); return { ok: true, n, price }; }
  function body() { return (NHZ() ? '' : beeBar()) + body0(); }   /* the new rooms arrive done: no repair banner in Customise */
  function body0() {
    if (SEL.tab === 'rv') return renoBody();
    if (SEL.tab === 'rp') return phaseBar() + repBody();
    if (SEL.tab === 'rn') { const r = window.TOPS_S4HOUSE && TOPS_S4HOUSE.renoPanel ? TOPS_S4HOUSE.renoPanel() : ''; return r || '<p>Fully renovated.</p>'; }
    if (NHZ()) return TOPS_NHCZ.body({ SEL, tileHtml, state, action });
    const GG = groups(), g = GG.find(x => x[0] === SEL.grp) || GG[0]; if (!g[2].some(x => x[0] === SEL.slot)) SEL.slot = g[2][0][0];
    const own = KIT ? defOf(tierNow(), SEL.slot) : null, items = catalogue().filter(x => x.slot === SEL.slot && (x.slot !== 'room_style' || styleList(tierNow()).some(y => y.id === (x.kit || x.id))) && x.id !== own && (x.kit || x.id) !== own)   /* the stage's own item is the first tile, free */.sort((a, b) => (a.sortOrder != null && b.sortOrder != null ? a.sortOrder - b.sortOrder : 0) || (a.minStage || 1) - (b.minStage || 1) || a.price - b.price);
    /* Hayden 18:30: a shorter sheet, so the room keeps its height. One chip row: the groups, with the open group's slots inline after it
       (a one-slot group like Lighting shows none) */
    const styOn = SEL.slot === 'paint' && styleOf(tierNow(), resolved(tierNow())) && styleReady(tierNow());
    const sls = g[2].length > 1 ? `<span class="sl" role="tablist" aria-label="${esc(g[1])}">${g[2].map(x => `<button type="button" role="tab" aria-selected="${x[0] === SEL.slot}" data-sl="${x[0]}">${esc(x[1])}</button>`).join('')}</span>` : '';
    return `<div class="gp one" role="tablist" aria-label="Groups">${GG.map(x => `<button type="button" role="tab" aria-selected="${x[0] === g[0]}" data-gp="${x[0]}">${esc(x[1])}</button>${x[0] === g[0] ? sls : ''}`).join('')}</div>
      ${styOn ? `<p class="hs-note">This room style has its own finish. Switch the style back to the room's own to paint.</p>` : `<div class="rw" role="listbox" aria-label="${esc(slotName(SEL.slot))}">${tile(null)}${items.map(tile).join('')}</div><div class="hs-ac">${action()}</div>`}`;
  }
  let SH = null;
  /* Customise value work (7 Dec, Experience): a collapse handle so the whole room can be seen, a Current / New toggle so the change is judged before buying,
     and the picked tile / chip always fully on screen. Presentation only: nothing here touches save, ownership or the bank. */
  function syncPv() { if (!SH) return; const bx = SH.querySelector('.bx'); if (!bx) return; const tb = bx.querySelector('.tb');
    const can = SEL.tab === 'cz' && !!SEL.pick, rn = SEL.tab === 'rn' || SEL.tab === 'rv' || SEL.tab === 'rp';
    SH.classList.toggle('mini', !!SEL.mini && !rn); if (!can) SEL.cmp = 'new';
    const mv = tb && tb.querySelector('[data-tb="rn"]'); if (mv) { mv.setAttribute('aria-label', 'Move house'); mv.classList.add('mvi'); }
    let g = tb && tb.querySelector('.hs-grab'); if (tb && !g) { g = document.createElement('button'); g.type = 'button'; g.className = 'hs-grab'; g.setAttribute('data-mini', ''); const x = tb.querySelector('[data-x]'); tb.insertBefore(g, x || null); }
    if (g) { g.hidden = rn; g.setAttribute('aria-expanded', String(!SEL.mini)); g.innerHTML = `<i aria-hidden="true"></i>${SEL.mini ? 'Options' : 'See room'}`; }
    const cmp = `<span class="hs-cmp" role="group" aria-label="Preview"><button type="button" data-cmp="cur" aria-pressed="${SEL.cmp === 'cur'}">Current</button><button type="button" data-cmp="new" aria-pressed="${SEL.cmp !== 'cur'}">New</button></span>`;
    bx.querySelectorAll('.hs-cmp,.hs-pv').forEach(e => e.remove());
    if (can) { const pvl = bx.querySelector('.pvl'); if (SEL.mini) { const pv = document.createElement('div'); pv.className = 'hs-pv'; const tl = bx.querySelector(`[data-it="${String(SEL.pick).replace(/"/g, '')}"] .nm`), nm = tl ? tl.textContent : ''; pv.innerHTML = `<b>Preview${nm ? ' <u>' + nm.replace(/[<&]/g, '') + '</u>' : ''}</b>${cmp}`; if (tb && tb.nextSibling) bx.insertBefore(pv, tb.nextSibling); else bx.appendChild(pv); } else if (pvl) pvl.insertAdjacentHTML('beforeend', cmp); }
    try { const row = bx.querySelector('.gp.one .sl'), on = row && row.querySelector('[aria-selected="true"]'); if (row && on) { const a = on.offsetLeft - 14, z = on.offsetLeft + on.offsetWidth + 14; if (a < row.scrollLeft) row.scrollLeft = a; else if (z > row.scrollLeft + row.clientWidth) row.scrollLeft = z - row.clientWidth; } } catch (e) {}
    try { const rw = bx.querySelector('.rw'), t = rw && (rw.querySelector('.hs-tl.sel,.hs-tl[aria-selected="true"]')); if (rw && t) { const a = t.offsetLeft - 14, z = t.offsetLeft + t.offsetWidth + 14; if (a < rw.scrollLeft) rw.scrollLeft = a; else if (z > rw.scrollLeft + rw.clientWidth) rw.scrollLeft = z - rw.clientWidth; } } catch (e) {} }
  function draw() { if (!SH) return; const b = SH.querySelector('.bd'); const sx = (b.querySelector('.rw') || {}).scrollLeft || 0; b.innerHTML = (SEL.tab === 'cz' ? phaseBar() : '') + body(); const rw = b.querySelector('.rw'); if (rw) rw.scrollLeft = sx; if (rw) { const t = rw.querySelector('.hs-tl.sel'); if (t) { const pad = Math.max(16, rw.clientWidth * .1), l = t.offsetLeft - rw.offsetLeft; if (l < rw.scrollLeft + 4) rw.scrollLeft = Math.max(0, l - 4); else if (l + t.offsetWidth > rw.scrollLeft + rw.clientWidth - pad) rw.scrollLeft = l + t.offsetWidth - rw.clientWidth + pad; } }   /* the picked tile is always fully in view (the row fades at its right edge) */
    { const row = b.querySelector('.gp.one'), on = row && (row.querySelector('.sl [aria-selected="true"]') || row.querySelector('[data-gp][aria-selected="true"]')); if (row && on) { const g = row.querySelector('[data-gp][aria-selected="true"]') || on, R = on.offsetLeft + on.offsetWidth + 24; let x = g.offsetLeft - 8; if (R - x > row.clientWidth) x = R - row.clientWidth; row.scrollLeft = Math.max(0, x); } }   /* the open group and its chosen slot in view */
    SH.querySelectorAll('.tb [data-tb]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tb === SEL.tab))); { const rv = SH.querySelector('.tb [data-tb="rv"]'); if (rv) rv.textContent = 'Renovate' + (repairsDone() ? '' : ' \u{1F512}'); } SH.classList.toggle('rn', SEL.tab === 'rn' || SEL.tab === 'rv'); SH.classList.toggle('nh', NHZ()); { const z = SH.querySelector('.tb [data-tb="cz"]'); if (z && NHZ()) z.textContent = 'Customise'; } try { syncPv(); } catch (e) {} fit(); frameRoom(); }
  /* Hayden 18:30 ('I can't see the rug because I can't see the floor'): while the sheet is open the room reframes on the slot being edited.
     The plate moves (and if it must, zooms out, never below covering the room's width) so that slot's band sits in the room left above the
     sheet: the floor for rug / oche / floor plant / a floor lamp, the wall for the rest; the player and the tap markers fade out meanwhile.
     Bands are fractions of the plate from Director's anchors. Undone on close (fitKit pans the room back). */
  const repSlot = () => { if (SEL.tab !== 'rp' || !SEL.job) return null; const x = jobOf(SEL.job); return x ? (x.area === 'ceiling' ? 'ceiling' : BAND[x.area] || 'paint') : null; };
  function bandOf(sl) { if (NHZ()) { const nb = TOPS_NHCZ.band(sl); if (nb) return nb.y; } if (sl === 'ceiling') return [0, .58]; const st = KIT ? kstage(tierNow()) : null, eq = resolved(tierNow()), wall = [.1, .62], floor = [.5, .96];
    if (!st) return /^(rug|oche|plant_floor)$/.test(sl) ? floor : wall;
    const y = (a, d) => [Math.max(0, a - d), Math.min(1, a + d)], kl = sl === 'light' ? kitOf(eq, 'light') : null;
    if (sl === 'rug' && st.rug) return [st.rug.y - .16, Math.min(1, st.rug.y + .1)];
    if (sl === 'oche' && st.oche) return [st.oche.y - .16, Math.min(1, st.oche.y + .08)];
    if (sl === 'plant_floor' && st.plant_floor) return [st.plant_floor.y - (st.plant_floor.max_h || .34) - .03, Math.min(1, st.plant_floor.y + .05)];
    if (sl === 'light' && kl && kl[1].mount === 'floor' && st.plant_floor) return [st.plant_floor.y - .45, Math.min(1, st.plant_floor.y + .05)];
    if ((sl === 'board' || sl === 'surround') && st.board) return y(st.board.y, Math.max(.16, st.board.d * .75));
    if (sl === 'cards' && st.cards) return [Math.min(...st.cards.rows) - .1, Math.max(...st.cards.rows) + .1];
    if (sl === 'trophy' && st.trophy) { const U = unitBox(st, 'trophy', (kitOf(eq, 'trophy') || [0, KIT.lib.trophy_timber_shelf])[1]); return [U.y0 - .05, U.y0 + U.h + .05]; }
    if (sl === 'deco' && st.deco) return y(st.deco.y, .1);
    if (sl === 'plant_shelf' && st.plant_shelf) return [st.plant_shelf.y - (st.plant_shelf.max_h || .17) - .03, st.plant_shelf.y + .05];
    if (sl === 'light' && st.light) return [.05, Math.max(st.board ? st.board.y + .12 : .5, .45)];
    return wall; }
  function bandX(sl) { if (NHZ()) { const nb = TOPS_NHCZ.band(sl); if (nb) return nb.x; } const st = KIT ? kstage(tierNow()) : null; if (!st) return .5; const a = st[sl === 'surround' ? 'board' : sl === 'paint' ? 'board' : sl];
    if (sl === 'cards' && st.cards) return (Math.min(...st.cards.cols) + Math.max(...st.cards.cols)) / 2; return a && a.x != null ? a.x : .5; }
  function frameRoom() { const room = document.querySelector('#rbApp .s4hh-room.in'), stg = room && room.querySelector('.s4hh-stage'); if (!room || !stg) return;
    if (!SH || SEL.tab === 'rn' || SEL.tab === 'rv' || (SEL.tab === 'rp' && !repSlot())) { unframe(); return; }
    const bx = SH.querySelector('.bx'); if (!bx) return; room.classList.add('cz'); room.querySelectorAll('.s4hh-mk,.s4hh-hit').forEach(m => { m.inert = true; });   /* out of the focus order too */
    if (!FRO && window.ResizeObserver) { FRO = new ResizeObserver(() => { if (FRAF) return; FRAF = requestAnimationFrame(() => { FRAF = 0; if (SH) frameRoom(); }); }); }   /* resize / rotation / the sheet's height: re-frame on the next frame */
    if (FRO && FRO._r !== room) { FRO.disconnect(); FRO.observe(room); FRO.observe(bx); FRO._r = room; } ['--hs-pan', '--hs-cy', '--hs-cz'].forEach(v => stg.style.removeProperty(v));
    const R = room.getBoundingClientRect(), sw = stg.offsetWidth, sh = stg.offsetHeight, S0 = { width: sw, height: sh, left: R.left + R.width / 2 - sw / 2, top: R.top + R.height / 2 - sh / 2 } /* untransformed (a transition may be running) */, top = Math.max(R.top, 0), bot = Math.min(R.bottom, bx.getBoundingClientRect().top), Hv = bot - top; if (Hv < 40) return;
    const fsl = repSlot() || SEL.slot, [b0, b1] = bandOf(fsl), bm = (b0 + b1) / 2, kmin = Math.max(R.width / S0.width, Hv / S0.height);
    const k = Math.max(kmin, Math.min(1, Hv * .92 / Math.max(1, (b1 - b0) * S0.height))), W = S0.width * k, Hh = S0.height * k, cx = S0.left + S0.width / 2, cy = S0.top + S0.height / 2;
    let ty = (top + Hv / 2) - (cy - Hh / 2) - bm * Hh; ty = Math.min(ty, top - (cy - Hh / 2)); ty = Math.max(ty, bot - (cy + Hh / 2));   /* the plate always covers the window */
    let tx = (R.left + R.width / 2) - (cx - W / 2) - bandX(fsl) * W; tx = Math.min(tx, R.left - (cx - W / 2)); tx = Math.max(tx, R.right - (cx + W / 2));
    let P = [tx.toFixed(1) + 'px', ty.toFixed(1) + 'px', k < .999 ? k.toFixed(4) : ''];
    /* Current / New: the camera is locked, so before and after line up exactly (the lock holds only while slot, room height and collapse state are unchanged) */
    const key = SEL.slot + '|' + Math.round(R.height) + '|' + (SEL.mini ? 1 : 0); if (SEL.camLock && SEL.camLock.key === key) P = SEL.camLock.P; else SEL.camLock = null;
    stg.style.setProperty('--hs-pan', P[0]); stg.style.setProperty('--hs-cy', P[1]); if (P[2]) stg.style.setProperty('--hs-cz', P[2]); }
  let FRO = null, FRAF = 0;
  function unframe() { if (FRO) { FRO.disconnect(); FRO._r = null; } const room = document.querySelector('#rbApp .s4hh-room'); if (!room) return; const stg = room.querySelector('.s4hh-stage'); room.classList.remove('cz'); room.querySelectorAll('.s4hh-mk,.s4hh-hit').forEach(m => { m.inert = false; });
    if (stg) ['--hs-cy', '--hs-cz'].forEach(v => stg.style.removeProperty(v)); try { fitKit(); } catch (e) {} }
  // the sheet sits under the room; on a short phone it may rise over the room's floor (never above 60% of the room) so the button stays on screen
  function fit() { if (!SH) return; const room = document.querySelector('#rbApp .s4hh-room'), bx = SH.querySelector('.bx'); if (!room || !bx) return;
    /* collapsed: the home band (name row, event card) steps aside and the room takes the freed space, down to the bar */
    const hh = document.querySelector('#rbApp .s4hh'), mini = SH.classList.contains('mini'); if (hh) hh.classList.toggle('hs-mini', mini); room.style.height = '';
    if (mini) { SH.style.setProperty('--top', '0px'); const t = room.getBoundingClientRect().top; room.style.height = Math.max(240, Math.round(innerHeight - bx.scrollHeight - t)) + 'px'; }
    const R = room.getBoundingClientRect();
    SH.style.setProperty('--top', '0px'); const need = bx.scrollHeight; const top = Math.max(R.top + R.height * .6, Math.min(R.bottom, innerHeight - need)); SH.style.setProperty('--top', Math.round(Math.max(100, top)) + 'px'); }
  function open(tab, view) {
    const app = $id('rbApp'); if (!app || SH) return; SEL.view = view === 'ext' && extReady() ? 'ext' : 'int'; if (SEL.view === 'ext') { SEL.grp = GROUPS_EXT[0][0]; SEL.slot = ''; } else if (EXT_SLOTS.has(SEL.slot)) { SEL.grp = 'darts'; SEL.slot = ''; }
    const work = SEL.view === 'int' && openRepairs().length > 0, tk = 'tops_s4hs_tab_' + tierNow(); let last = null; try { last = localStorage.getItem(tk); } catch (e) {}
    /* Repairs first on the first visit to a stage with work; after that, the tab you last used there (ChatGPT P2: not a nagging landlord) */
    SEL.tab = tab || (last && (last !== 'rp' || work) && last !== 'rv' ? last : work ? 'rp' : (HREP() && renoSaved((kbase(tierNow()) || {}).id) < 3 && ((kbase(tierNow()) || {}).reno || []).length) ? 'rv' : 'cz'); SEL.pick = undefined; SEL.job = null; SEL.rvPick = undefined;
    if (NHZ() && SEL.tab !== 'cz' && SEL.tab !== 'rn') SEL.tab = 'cz';   /* the new homes arrive done: no repairs, no renovation steps */
    try { const m = $id('rbMain') || document.scrollingElement; if (m) m.scrollTop = 0; } catch (e) {}
    const room = document.querySelector('#rbApp .s4hh-room'), rb = room ? room.getBoundingClientRect().bottom : innerHeight * .45;
    const d = document.createElement('div'); d.className = 's4hh-sh s4hs-sh'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Your house');
    d.style.setProperty('--top', Math.round(Math.max(120, rb)) + 'px');
    d.innerHTML = `<div class="bx"><div class="tb four" role="tablist"><button type="button" role="tab" data-tb="rp">Repairs</button><button type="button" role="tab" data-tb="rv">Renovate${repairsDone() ? '' : ' 🔒'}</button><button type="button" role="tab" data-tb="cz">Furnish</button><button type="button" role="tab" data-tb="rn">Move</button><button type="button" class="x" data-x aria-label="Close">×</button></div><div class="bd"></div></div>`;
    app.appendChild(d); SH = d; const prevF = document.activeElement; draw();
    const close = () => { if (!SH) return; SH.remove(); SH = null; SEL.camLock = null; SEL.mini = false; { const rm = document.querySelector('#rbApp .s4hh-room'), hh = document.querySelector('#rbApp .s4hh'); if (rm) rm.style.height = ''; if (hh) hh.classList.remove('hs-mini'); } SEL.rvPick = undefined; document.removeEventListener('keydown', key, true); redraw(null); unframe(); try { const g = document.querySelector('#rbApp .s4hh-go[data-hh="book"] small'), t = g && window.TOPS_S4HOUSE && TOPS_S4HOUSE.tonight(); if (t && t.after != null) g.textContent = 'Bank after entry: $' + Math.round(t.after).toLocaleString('en-US'); } catch (e) {}   /* a purchase in the sheet changed the bank: the home card's 'Bank after entry' must follow (ChatGPT, 7 Dec) */ try { prevF && prevF.focus && prevF.focus(); } catch (e) {} };
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } };
    document.addEventListener('keydown', key, true);
    d.addEventListener('click', ev => {
      if (SH !== d) return;   // Q&D P1: a closed sheet's buttons do nothing (a double tap's second click lands on the detached sheet)
      const t = ev.target; if (t === d || t.closest('[data-x]')) { close(); return; }
      const tb = t.closest('[data-tb]'); if (tb) { SEL.tab = tb.dataset.tb; SEL.rvPick = undefined; try { localStorage.setItem('tops_s4hs_tab_' + tierNow(), SEL.tab); } catch (e) {} SEL.pick = undefined; redraw(null); draw(); return; }
      if (t.closest('[data-mini]')) { SEL.mini = !SEL.mini; SEL.camLock = null; syncPv(); fit(); frameRoom(); LOG('s4hs_mini', { on: SEL.mini }); return; }
      const cm = t.closest('[data-cmp]'); if (cm) { { const g = document.querySelector('#rbApp .s4hh-stage'), r = document.querySelector('#rbApp .s4hh-room'); if (g && r && !SEL.camLock) SEL.camLock = { key: SEL.slot + '|' + Math.round(r.getBoundingClientRect().height) + '|' + (SEL.mini ? 1 : 0), P: ['--hs-pan', '--hs-cy', '--hs-cz'].map(v => g.style.getPropertyValue(v)) }; } SEL.cmp = cm.dataset.cmp; if (SEL.cmp === 'cur') redraw(null); else { const pi = SEL.pick ? itemOf(SEL.pick) : null; if (pi && pi.isSet) { const mp = {}; pi.set.parts.forEach(q => { mp[q.slot] = q.id; }); redraw({ slot: 'sets', id: SEL.pick, set: mp }); } else redraw({ slot: SEL.slot, id: SEL.pick }); } syncPv(); LOG('s4hs_cmp', { v: SEL.cmp }); return; }
      const gp = t.closest('[data-gp]'); if (gp) { SEL.grp = gp.dataset.gp; SEL.slot = ''; SEL.pick = undefined; redraw(null); draw(); return; }
      const sl = t.closest('.sl [data-sl]'); if (sl) { SEL.slot = sl.dataset.sl; SEL.pick = undefined; redraw(null); draw(); return; }
      const jb = t.closest('[data-job]'); if (jb && !jb.disabled) { SEL.job = jb.dataset.job; draw(); return; }
      const bz = t.closest('[data-bee]'); if (bz) { if (bz.disabled) return; bz.disabled = true; try { TOPS_S4HOUSE.bee(); } catch (e) {} try { refreshStrip(); } catch (e) {} SEL.job = null; setTimeout(() => { if (SH === d) draw(); }, 300); return; }
      const fx = t.closest('[data-fix]'); if (fx) { if (fx.disabled) return; fx.disabled = true; const R = HREP(); let r = null; try { r = R.repair(career(), fx.dataset.fix, { tonight: tonightCost() }); } catch (e) { r = { ok: false }; }
        if (!r || !r.ok) { draw(); toast((r && r.why) || 'Not yet'); return; } try { persist(); } catch (e) {} LOG('s4hs_repair', { job: r.job, price: r.charged });
        const jn = (jobOf(r.job) || {}).n || 'Fixed'; wipe(r.job); refreshStrip(); SEL.job = null; setTimeout(() => { if (SH === d) draw(); }, 700);
        if (r.doneUp) { stamp(); toast((TOPS_S4HOUSE && TOPS_S4HOUSE.STAGE ? TOPS_S4HOUSE.STAGE[tierNow()] : 'The house') + ' · done up'); } else if (r.charged) toast(jn + ' · done'); return; }
      const sv = t.closest('[data-save]'); if (sv) { const HI = window.TOPS_HOMEITEMS, cur = HI && HI.target(career()), id = sv.dataset.save; const r = HI.setTarget(career(), cur && cur.id === id ? null : id); try { persist(); } catch (e) {} draw(); toast(r.ok ? (cur && cur.id === id ? 'Stopped saving' : 'Saving for ' + (itemOf(id) || { name: 'this' }).name) : (r.why || 'Not yet')); return; }
      const sc = t.closest('[data-save-clear]'); if (sc) { try { TOPS_HOMEITEMS.setTarget(career(), null); persist(); } catch (e) {} draw(); return; }
      const ti = t.closest('[data-it]'); if (ti) { const id = ti.dataset.it || null; SEL.pick = id; SEL.cmp = 'new'; const pi = id ? itemOf(id) : null; if (pi && pi.isSet) { const mp = {}; pi.set.parts.forEach(p => { mp[p.slot] = p.id; }); redraw({ slot: 'sets', id: pi.set.plate || id, set: mp }); } else redraw({ slot: SEL.slot, id }); draw(); LOG('s4hs_try', { id: id || 'stock', slot: SEL.slot }); return; }
      if (t.closest('[data-buy]')) { const it = SEL.pick ? itemOf(SEL.pick) : null;
        if (!it) { unequip(SEL.slot); redraw(null); draw(); return; }
        const was = state(it), r = buyEquip(it); if (!r || !r.ok) { draw(); toast((r && r.why) || 'Not yet'); return; }
        redraw(still() || it.isSet ? null : { slot: it.slot, id: it.id, fx: 1 }); draw(); if (was !== 'buy') toast(it.name + ' · on'); refreshStrip(); return; }   /* a purchase has its own Installed moment (tc/s4housewow.js): no second toast on top */
      const rp = t.closest('[data-rvp]'); if (rp) { if (rp.disabled) return; SEL.rvPick = +rp.dataset.rvp; redraw(null); draw(); LOG('s4hs_rv_try', { n: SEL.rvPick }); return; }
      const rb = t.closest('[data-rvbuy]'); if (rb) { if (rb.disabled) return; rb.disabled = true; const r = buyReno(+rb.dataset.rvbuy); SEL.rvPick = undefined; redraw(null); draw(); refreshStrip(); if (!r.ok) toast(r.why || 'Not yet'); else { stamp('Renovated'); toast(RN_STEPS[r.n - 1][0] + ' · done'); } return; }
      const rv = t.closest('[data-reno]'); if (rv) { if (rv.disabled) return; rv.disabled = true; const forTier = +rv.dataset.reno; close(); try { TOPS_S4HOUSE.renovate(isNaN(forTier) ? undefined : forTier); } catch (e) {} }
    });
    try { d.tabIndex = -1; d.focus({ preventScroll: true }); } catch (e) {}   /* 8 Dec: focus the sheet, not the Customise tab (its focus ring read as a button) */
    LOG('s4hs_open', { tab: SEL.tab }); return d;
  }
  function toast(m) { try { if (window.TOPS_S4HOUSE && TOPS_S4HOUSE.toast) return TOPS_S4HOUSE.toast(m); } catch (e) {} }
  function refreshStrip() { try { const e = document.querySelector('#rbApp .s4hh-strip .cond'), R = HREP(), cd = R && R.condition(career()); if (e && cd) e.textContent = cd.total ? ` · ${cd.word} ${cd.done}/${cd.total}` : ''; } catch (x) {}
    refreshBank(); }
  function refreshBank() { /* the money in the header follows the bank (no re-render: the sheet stays open) */ try { const bk = $id('rbBank'), i = bk && bk.querySelector('i'); if (bk) { bk.textContent = money(Math.floor(career().bank || 0)); if (i) bk.prepend(i); } } catch (e) {} }

  /* a hub re-render while the sheet is open (the bank, a message) rebuilds the room from what is saved: put the try-on back (new homes) */
  function reapply() { try { if (SH && NHZ() && SEL.tab === 'cz' && SEL.pick !== undefined && SEL.cmp !== 'cur') redraw({ slot: SEL.slot, id: SEL.pick }); } catch (e) {} }
  window.TOPS_HSLOT = { reapply, reno: { n: id => renoSaved(id), steps: RN_STEPS.length, price: renoPrice, buy: buyReno, repairsDone, base: kbase }, extReady, EXT: GROUPS_EXT, fit: () => { try { fitKit(); } catch (e) {} }, kit: () => KIT, plate: (id, t) => KIT ? plate(id, t) : null, boxes: (t) => KIT ? kitBoxes(t | 0) : null, resolved: t => KIT ? resolved(t | 0) : null, load: loadKit, equipped: slot => { try { const id = hs().equipped[slot]; return id && itemOf(id) ? id : null; } catch (e) { return null; } }, layers, open, close: () => { if (SH) SH.querySelector('[data-x]').click(); }, slotsFor, catalogue, state, buyEquip, GROUPS, _sel: SEL, HAVE };
})();
