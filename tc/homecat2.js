/* TOPS Season 4 · HOME CATALOGUE 2 (Career, Hayden 5 Dec: 'a large amount of upgrades and customisation for the dart/trophy room and the Card
   Room' in the Shed, Penthouse and Lodge). GAME DATA ONLY, never in the save. tc/homeitems.js appends these categories to its own CATS, so
   buy / equip / reset / view / the reserve rule / old-save normalisation all apply unchanged. Cosmetic and prestige only: nothing here is read
   by the throw, the timing window, opponents, cards, odds or any chance (Hayden 21 Nov).
   Item line:  id | name | stage 0-6 | size 1-4 | homes | render | rgb (tints only: explicit r,g,b, never read from the name)
     stage   the house stage it needs (0 = stage 1 of 7). Never a career level.
     size    1 small, 2 medium, 3 big, 4 statement. Price = the stage's band, placed by size (below), so the price is a pure function of (stage, size).
     homes   '*' all three new homes, or letters S shed, P penthouse, L lodge (SP, PL ...). An item for a home you aren't in is not shown.
     render  how Engine draws it (and how much art Director owes): 't' tint = recolour of the slot's own pixels by rgb (NO new art);
             'g' glow = a light/colour wash over the slot (a shared gradient, NO per-item art); 's' sprite = one overlay sprite per HOME at the
             slot anchor (art needed); 'u' unit = a whole display unit swapped in (the biggest art job).
   Price bands by stage (the pacing harness bands the existing catalogue uses): 0 $10-60 · 1 $50-250 · 2 $150-750 · 3 $500-3k · 4 $1.5k-8k ·
   5 $5k-25k · 6 $15k-100k. size 1 = low end, size 4 = high end, geometric steps, rounded to a tidy figure. */
(function (root) {
  'use strict';
  const BAND = [[10, 60], [50, 250], [150, 750], [500, 3000], [1500, 8000], [5000, 25000], [15000, 100000]];
  const tidy = x => { const st = x < 100 ? 5 : x < 1000 ? 10 : x < 10000 ? 50 : 250; return Math.max(5, Math.round(x / st) * st); };
  const price = (stage, size) => { const [lo, hi] = BAND[stage]; return tidy(lo * Math.pow(hi / lo, (size - 1) / 3)); };
  /* stage ladder the display scales with (7 stages): trophy slots on the room wall (Overseer 5 Dec: 3,4,7,8,9,11,11), cards on the hub wall
     (always the 6 rarest you choose), frames in the Card Room, binders (72 cards each; the game has 144 cards plus the Home Sweet Home set). */
  const STAGES = [
    { stage: 1, trophy: 3, hubFrames: 6, roomFrames: 6, binders: 1 }, { stage: 2, trophy: 4, hubFrames: 6, roomFrames: 8, binders: 1 },
    { stage: 3, trophy: 7, hubFrames: 6, roomFrames: 12, binders: 2 }, { stage: 4, trophy: 8, hubFrames: 6, roomFrames: 14, binders: 2 },
    { stage: 5, trophy: 9, hubFrames: 6, roomFrames: 18, binders: 3 }, { stage: 6, trophy: 11, hubFrames: 6, roomFrames: 22, binders: 3 },
    { stage: 7, trophy: 11, hubFrames: 6, roomFrames: 24, binders: 4 } ];
  // category: [cat id, label, slot, area, anchor (a key of home_new.json), render default, lines]
  const D = [
  ['tro_style', 'Shelf style', 'tro_style', 'room', 'trophy.boxes', [
    'ts_ply|Plywood shelf boards|0|1|S|u', 'ts_pine|Oiled pine planks|0|2|S|u', 'ts_crate|Painted milk-crate cubes|0|2|S|s', 'ts_scaff|Scaffold-board shelves|1|2|S|u', 'ts_pipe|Black iron pipe brackets|2|3|S|u', 'ts_rata|Reclaimed rātā shelves|3|3|S|u',
    'ts_glassf|Floating glass shelves|1|2|P|u', 'ts_brassl|Brass-edged shelves|2|2|P|u', 'ts_marble|Black marble ledges|3|3|P|u', 'ts_onyx|Backlit onyx shelves|4|4|P|u', 'ts_vitr|Floor-to-ceiling vitrine|5|3|P|u', 'ts_gallery|Museum-glass gallery wall|6|4|P|u',
    'ts_rimu|Rimu plank shelves|0|2|L|u', 'ts_slate|Schist slab shelves|2|2|L|u', 'ts_antler|Antler-bracket shelves|3|3|L|u', 'ts_beam|Hand-hewn beam mantel|4|3|L|u', 'ts_stone|Stone alcove display|5|3|L|u', 'ts_hall|Lodge trophy-hall panelling|6|4|L|u']],
  ['tro_light', 'Display lighting', 'tro_light', 'room', 'trophy.zone', [
    'tl_clip|Clip-on shelf lamps|0|1|*|g', 'tl_strip|Warm shelf strip|1|1|*|g', 'tl_spot|Picture spotlights|2|2|*|g', 'tl_rail|Track spot rail|3|2|*|g', 'tl_cool|Cool white under-shelf LED|3|1|*|g', 'tl_amber|Amber display wash|3|2|*|g',
    'tl_lantern|Hurricane lanterns|1|1|SL|s', 'tl_fire|Firelight glow|4|3|L|g', 'tl_neon|Blue-edge neon lining|4|3|P|g', 'tl_halo|A spotlit halo per trophy|5|3|*|g', 'tl_gold|Gold gallery lighting|6|4|*|g', 'tl_pulse|Slow colour-shift lighting|6|3|P|g']],
  ['tro_world', 'World Champion plinth', 'tro_world', 'room', 'trophy.plinth', [
    'tw_timber|Plain timber plinth|4|1|*|t|150,106,66', 'tw_keg|Beer-keg plinth|4|2|S|s', 'tw_anvil|Workshop anvil base|5|2|S|s', 'tw_crate|Tui crate tower|5|3|S|s',
    'tw_glass|Glass cube plinth|4|2|P|s', 'tw_marble|Black marble plinth|5|3|P|t|38,38,42', 'tw_turn|Rotating turntable plinth|6|4|P|s',
    'tw_log|Cut-log plinth|4|2|L|s', 'tw_bould|Boulder base|5|3|L|s', 'tw_oak|Carved oak plinth|6|4|L|s']],
  ['tro_major', 'Major bay', 'tro_major', 'room', 'trophy.boxes', [
    'tm_ledge|Open picture ledge|1|1|*|t|120,116,108', 'tm_glass|Glass-fronted bay|2|2|*|u', 'tm_ped|Twin pedestals|3|2|*|s', 'tm_arch|Arched alcove|4|3|*|u', 'tm_spot|Spotlit Major bay|5|3|*|g', 'tm_royal|Royal-blue velvet bay|6|4|P|u', 'tm_green|Baize-green velvet bay|6|4|L|u', 'tm_red|Tavern-red velvet bay|6|4|S|u']],
  ['tro_plate', 'Name plates', 'tro_plate', 'room', 'trophy.slots', [
    'tp_tape|Label-maker tape|0|1|*|t|190,190,184', 'tp_enamel|Enamel name tags|1|1|*|t|190,190,184', 'tp_brass|Brass plates|2|2|*|t|200,160,78', 'tp_chalk|Chalk-slate tags|1|1|SL|t|92,98,104', 'tp_black|Black glass plates|3|2|P|t|38,38,42', 'tp_burl|Burl-wood plaques|4|2|L|t|150,106,66', 'tp_silver|Engraved silver plates|4|3|*|t|190,192,198', 'tp_gold|Gold-leaf plates|5|3|*|t|200,160,78', 'tp_crest|Crest and ribbon plates|6|4|*|s']],
  ['tro_back', 'Display backdrop', 'tro_back', 'room', 'trophy.boxes', [
    'tb_felt|Green felt backing|0|1|*|t|58,96,70', 'tb_cork|Cork backing|0|1|SL|t|168,132,96', 'tb_navy|Navy velvet backing|1|2|*|t|46,78,140', 'tb_ply|Whitewashed ply backing|0|1|S|t|226,222,214', 'tb_brick|Painted brick|2|2|S|t|138,48,42', 'tb_mirror|Smoked mirror backing|3|3|P|t|92,98,104', 'tb_silk|Charcoal silk panels|4|3|P|t|38,38,42',
    'tb_timber|Timber boards|2|2|L|t|150,106,66', 'tb_stone|Stone-wall backing|4|3|L|t|120,116,108', 'tb_tartan|Tartan backing|3|2|L|t|138,48,42', 'tb_royal|Royal red velvet|5|3|*|t|138,48,42', 'tb_gold|Gold leaf backing|6|4|*|t|200,160,78']],
  ['floor', 'Flooring', 'floor', 'room', 'floor_join', [
    'fl_slab|Sealed concrete slab|0|1|S|t|92,98,104', 'fl_ply|Painted ply boards|0|1|S|t|150,106,66', 'fl_checker|Black and white checker|1|2|S|t|38,38,42', 'fl_carpet|Hall carpet tiles|1|1|SL|t|120,116,108', 'fl_lino|Retro lino|0|1|S|t|120,116,108',
    'fl_concrete|Polished concrete|1|2|P|t|92,98,104', 'fl_oakp|Pale oak parquet|2|2|P|t|226,222,214', 'fl_herring|Walnut herringbone|3|3|P|t|150,106,66', 'fl_marble|Marble inlay|5|4|P|t|226,222,214', 'fl_black|Black resin|4|3|P|t|38,38,42',
    'fl_rimu|Rimu boards|1|2|L|t|150,106,66', 'fl_slate|Slate flags|2|2|L|t|92,98,104', 'fl_oakw|Wide oak planks|3|3|L|t|150,106,66', 'fl_flag|Stone flagstones|4|3|L|t|120,116,108', 'fl_tartan|Tartan carpet|3|2|L|t|138,48,42']],
  ['rug', 'Rug', 'rug', 'room', 'rug', [
    'ru_oche|Precision oche mat|1|1|*|t|38,38,42', 'ru_tui|Tui blue runner|0|1|S|t|46,78,140', 'ru_beer|Beer-mat rug|0|1|S|t|120,116,108', 'ru_tour|Pub carpet runner|2|2|*|t|138,48,42', 'ru_hide|Cowhide rug|3|3|L|s', 'ru_tartan|Tartan rug|2|2|L|t|138,48,42', 'ru_bear|Bearskin-look rug|5|3|L|s',
    'ru_geo|Graphite geometric|2|2|P|t|38,38,42', 'mp_rug_midnight|Midnight Club rug|4|3|P|s', 'lr_rug_rimu|Rimu Hunter’s Lodge rug|1|1|L|s', 'ls_rug_schist|Schist and Beam rug|1|1|L|s', 'lt_rug_trophy|Trophy Hall rug|1|1|L|s', 'st_rug_tidy|Tidy Workshop rug|1|1|S|s', 'sb_rug_bach|Bach Bar rug|1|1|S|s', 'sc_rug_club|Clubhouse Shed rug|1|1|S|s', 'ru_silk|Silk-weave rug|5|3|P|t|168,132,96', 'ru_brass|Brass-inlay rug|6|4|P|s', 'ru_persian|Persian wool rug|4|3|L|t|168,132,96', 'ru_champ|Champion crest rug|6|4|*|s', 'ru_slim|Rubber practice mat|0|1|P|t|52,48,44']],
  ['sign', 'Signs and neon', 'sign', 'room', 'zones', [
    'sg_tin|Tin beer sign|0|1|S|s', 'sg_enamel|Enamel pub sign|0|2|S|s', 'sg_180|Neon "180"|1|2|*|s', 'sg_oche|Lit "OCHE" sign|1|2|*|s', 'sg_tavern|Tui Tavern sign|1|2|S|s', 'sg_bull|Neon bullseye|2|3|*|s', 'sg_open|Open-all-hours neon|2|2|S|s',
    'sg_brass|Brass club plaque|2|2|P|s', 'sg_sky|Skyline neon|3|3|P|s', 'sg_led|LED "WORLD CHAMPION"|5|4|P|s', 'sg_burn|Branded timber sign|2|2|L|s', 'sg_antl|Antler sign|3|3|L|s', 'sg_lodge|Carved lodge sign|4|3|L|s', 'sg_tops|Neon TOPS sign|4|3|*|s', 'sg_slim|Slim brass number plate|0|1|P|s', 'sg_plank|Plank welcome sign|0|1|L|s']],
  ['oche', 'Oche', 'oche', 'room', 'oche', [
    'mp_oche_midnight|Midnight Club oche|4|3|P|s', 'lr_oche_rimu|Rimu Hunter’s Lodge oche|1|1|L|s', 'ls_oche_schist|Schist and Beam oche|1|1|L|s', 'lt_oche_trophy|Trophy Hall oche|1|1|L|s', 'st_oche_tidy|Tidy Workshop oche|1|1|S|s', 'sb_oche_bach|Bach Bar oche|1|1|S|s', 'sc_oche_club|Clubhouse Shed oche|1|1|S|s',
    'oc_chalk|Chalk line|0|1|S|t|190,190,184', 'oc_ply|Plywood throw board|0|1|S|t|150,106,66', 'oc_paint|Painted red throw line|1|1|*|t|138,48,42', 'oc_alu|Aluminium toe rail|2|2|P|t|92,98,104', 'oc_inlay|Raised timber oche|3|3|P|t|150,106,66', 'oc_led|Illuminated toe bar|4|3|P|s',
    'oc_oak|Oak oche board|2|2|L|t|150,106,66', 'oc_slate|Slate oche step|3|2|L|t|92,98,104', 'oc_flag|Flagstone oche|4|3|L|t|120,116,108', 'oc_champ|Champions oche, engraved|6|4|*|s']],
  ['board', 'Board and surround', 'surround', 'room', 'board', [
    'bs_beer|Beer-mat surround|0|1|S|s', 'bs_ply|Plywood catcher|0|1|S|s', 'bs_tin|Tin-sign surround|1|2|S|s', 'bs_black|Black pro catcher|1|2|*|s', 'bs_slim|Slim black ring|2|2|P|s', 'bs_light|Lit glass surround|4|3|P|s', 'bs_oak|Oak cabinet doors|2|2|L|s',
    'bs_antl|Antler surround|3|3|L|s', 'bs_stone|Carved stone surround|5|3|L|s', 'bs_gold|Gilt champion surround|6|4|*|s', 'bs_clip|Slim clip-on ring light|0|1|P|s']],
  ['window', 'Window dressing', 'window', 'room', 'window', [
    'wn_none|Bare glass|0|1|*|t|120,116,108', 'wn_net|Net curtain|0|1|S|s', 'wn_blind|Roller blind|1|1|*|s', 'wn_ven|Venetian blinds|1|2|PS|s', 'wn_sheer|Sheer drapes|2|2|P|s', 'wn_motor|Motorised blackout|4|3|P|s', 'wn_wool|Heavy wool curtains|2|2|L|s',
    'wn_tartan|Tartan drapes|3|2|L|s', 'wn_pelmet|Velvet curtains, pelmet|5|3|L|s']],
  ['ceil', 'Ceiling and rafters', 'ceil', 'room', 'zones', [
    'mp_light_midnight|Midnight Club ceiling light|4|3|P|s', 'lr_light_rimu|Rimu Hunter’s Lodge ceiling light|1|1|L|s', 'ls_light_schist|Schist and Beam ceiling light|1|1|L|s', 'lt_light_trophy|Trophy Hall ceiling light|1|1|L|s', 'st_light_tidy|Tidy Workshop ceiling light|1|1|S|s', 'sb_light_bach|Bach Bar ceiling light|1|1|S|s', 'sc_light_club|Clubhouse Shed ceiling light|1|1|S|s', 'ce_bulbs|Festoon bulbs|0|1|S|s', 'ce_flags|Club flags|0|1|S|s', 'ce_fan|Ceiling fan|1|2|*|s', 'ce_pend|Pendant lamps|2|2|*|s', 'ce_cage|Cage lights|1|1|S|s',
    'ce_track|Track lighting|3|2|P|s', 'ce_cove|Cove lighting|4|3|P|g', 'ce_chand|Crystal chandelier|5|4|P|s',
    'ce_antlers|Antler chandelier|3|3|L|s', 'ce_beams|Dark oak beams|4|3|L|s', 'ce_wheel|Cartwheel light|3|3|L|s', 'ce_clip|Clip-on spot rail|0|1|P|s', 'ce_lamp|Hanging oil lamp|0|1|L|s']],
  ['wall', 'Wall paint and panels', 'wall', 'room', 'walls', [
    'wl_tui|Tui blue paint|0|1|S|t|46,78,140', 'wl_ply|Limewashed ply|0|1|S|t|226,222,214', 'wl_brick|Whitewash brick|2|2|S|t|226,222,214', 'wl_iron|Corrugated iron cladding|2|2|S|t|38,38,42',
    'wl_slate|Slate grey|2|2|P|t|92,98,104', 'wl_char|Charcoal panels|3|3|P|t|38,38,42', 'wl_suede|Suede wall panels|5|4|P|t|168,132,96',
    'wl_green|Forest green|1|1|L|t|58,96,70', 'wl_wains|Wainscot panelling|3|3|L|t|120,116,108', 'wl_tartan|Tartan wallpaper|4|3|L|t|138,48,42', 'wl_oak|Full oak panelling|5|4|L|t|150,106,66']],
  ['phone', 'Phone table', 'phone', 'room', 'phone', [
    'pt_bench|Workbench top|0|1|S|s', 'pt_stool|Bar stool by the phone|1|1|S|s', 'pt_glass|Glass side table|2|2|P|s', 'pt_brass|Brass bar cart|3|3|P|s', 'pt_desk|Leather-top desk|3|3|L|s', 'pt_trunk|Travel trunk|2|2|L|s', 'pt_barst|Bar stool by the phone|0|1|P|s']],
  ['deco2', 'Wall decor', 'deco2', 'room', 'zones', [
    'dc_mats|Beer-mat collage|0|1|S|s', 'dc_ticket|Framed fixture tickets|1|1|*|s', 'dc_shirt|Signed shirts, framed|2|3|*|s', 'dc_dartw|Mounted champion darts|3|3|*|s', 'dc_map|Tour map with pins|2|2|*|s',
    'dc_skyline|Skyline photography|2|2|P|s', 'dc_abs|Abstract canvas triptych|3|3|P|s', 'dc_clock|Brass world-time clocks|4|3|P|s',
    'dc_deer|Mounted stag head|3|3|L|s', 'dc_fish|Mounted trophy trout|2|2|L|s', 'dc_ski|Crossed old skis|2|2|L|s', 'dc_maps|Hunting-block maps|1|1|L|s', 'dc_rifle|Vintage rifle rack, decommissioned|4|3|L|s', 'dc_print|Framed city print|0|1|P|s']],
  ['cr_frame', 'Card Room frames', 'cr_frame', 'cardroom', 'frames', [
    'cf_pin|Pinboard pins|0|1|*|t|150,106,66', 'cf_clip|Clip frames|0|1|*|t|120,116,108', 'cf_cork|Corkboard tiles|0|1|S|t|150,106,66', 'cf_black|Matte black frames|1|2|*|t|38,38,42', 'cf_white|Gallery white frames|1|2|P|t|226,222,214', 'cf_oak|Solid oak frames|2|2|*|t|150,106,66', 'cf_brass|Brass-edged frames|3|3|P|t|200,160,78',
    'cf_walnut|Walnut frames|3|2|L|t|150,106,66', 'cf_gilt|Gilt frames|4|3|*|t|200,160,78', 'cf_glass|Floating glass frames|4|3|P|s', 'cf_antler|Antler-corner frames|3|3|L|s', 'cf_museum|Museum-glass lit frames|5|4|*|s', 'cf_champ|Champion frames, engraved|6|4|*|s']],
  ['cr_hub', 'Rare-card wall (trophy room)', 'cards', 'room', 'frames', [
    'rw_tape|Tape and tacks|0|1|S|t|190,190,184', 'rw_slim|Slim black frames|1|2|*|t|38,38,42', 'rw_oak|Oak shadow boxes|2|2|*|t|150,106,66', 'rw_glass|Float-glass frames|3|3|P|s', 'rw_antl|Antler-mounted frames|3|3|L|s',
    'rw_light|Lit picture frames|4|3|*|s', 'rw_gold|Gold frames, picture lights|5|4|*|s', 'rw_case|Hero case for the rarest card|6|4|*|u']],
  ['cr_binder', 'Binders', 'cr_binder', 'cardroom', 'cardroom.shelf', [
    'bn_ring|Ring binders|0|1|*|t|120,116,108', 'bn_card|Cardboard folders|0|1|S|t|150,106,66', 'bn_black|Black pro binders|1|2|*|t|38,38,42', 'bn_canvas|Canvas binders|1|2|SL|t|168,132,96', 'bn_leather|Leather-bound binders|2|3|*|t|168,132,96', 'bn_white|White matte binders|2|2|P|t|226,222,214',
    'bn_green|Baize-green binders|3|3|L|t|58,96,70', 'bn_tui|Tui-blue binders|1|1|S|t|46,78,140', 'bn_croc|Embossed leather binders|4|3|*|t|168,132,96', 'bn_gold|Gold-stamped binders|5|4|*|t|200,160,78', 'bn_champ|Champion binders, ribbon|6|4|*|s']],
  ['cr_shelf', 'Binder shelf', 'cr_shelf', 'cardroom', 'cardroom.shelf', [
    'sh_crate|Milk-crate shelves|0|1|S|u', 'sh_ply|Plywood shelf|0|2|S|u', 'sh_scaff|Scaffold shelving|1|2|S|u', 'sh_float|Floating shelves|1|2|P|u', 'sh_steel|Steel rack|2|2|P|u', 'sh_wall|Full-height wall unit|4|3|P|u',
    'sh_pine|Pine bookcase|1|2|L|u', 'sh_oak|Oak library shelves|3|3|L|u', 'sh_ladder|Library ladder wall|5|4|L|u', 'sh_rail|Rolling library rail|6|4|*|u']],
  ['cr_table', 'Card table', 'cr_table', 'cardroom', 'cardroom.table', [
    'tb2_camp|Camp table|0|1|S|u', 'tb2_trestle|Trestle table|0|2|S|u', 'tb2_barrel|Barrel table|1|2|S|u', 'tb2_glass|Glass table|2|2|P|u', 'tb2_conc|Concrete-top table|3|3|P|u', 'tb2_marble|Marble table|5|4|P|u',
    'tb2_oak|Oak games table|2|2|L|u', 'tb2_baize|Baize-top table|3|3|L|u', 'tb2_slab|Live-edge slab table|5|4|L|u', 'tb2_champ|Champions card table|6|4|*|u']],
  ['cr_seat', 'Card Room seating', 'cr_seat', 'cardroom', 'cardroom.table', [
    'se_camp|Camp chairs|0|1|S|s', 'se_stool|Bar stools|0|2|S|s', 'se_pallet|Pallet bench|1|2|S|s', 'se_lthr|Leather chairs|2|3|P|s', 'se_egg|Egg chairs|3|3|P|s', 'se_vel|Velvet lounge chairs|4|3|P|s',
    'se_wing|Wingback chairs|2|3|L|s', 'se_chest|Chesterfield settee|4|3|L|s', 'se_fur|Fur-throw armchairs|3|3|L|s', 'se_gold|Gold-trim armchairs|6|4|*|s']],
  ['cr_light', 'Card Room lighting', 'cr_light', 'cardroom', 'cardroom.zone', [
    'cl_bulb|Hanging bulb|0|1|S|s', 'cl_clamp|Clamp lamps|0|1|S|s', 'cl_lamp|Table lamp|1|1|*|s', 'cl_pend|Pendant over the table|2|2|*|s', 'cl_strip|Warm LED strips|1|2|*|g', 'cl_track|Track spots on the walls|3|2|P|g',
    'cl_glow|Under-shelf glow|3|2|*|g', 'cl_brass|Brass reading lamps|3|2|L|s', 'cl_green|Banker lamps|4|3|L|s', 'cl_chand|Card Room chandelier|5|4|*|s', 'cl_neon|Neon card-suit sign|4|3|P|s', 'cl_fire|Open fire glow|4|3|L|g']],
  ['cr_floor', 'Card Room floor', 'cr_floor', 'cardroom', 'cardroom.floor', [
    'cg_slab|Sealed slab|0|1|S|t|120,116,108', 'cg_lino|Retro lino|0|1|S|t|120,116,108', 'cg_carpet|Carpet tiles|1|1|*|t|120,116,108', 'cg_conc|Polished concrete|2|2|P|t|92,98,104', 'cg_herr|Herringbone parquet|4|3|P|t|150,106,66', 'cg_marble|Marble floor|6|4|P|t|226,222,214',
    'cg_rimu|Rimu boards|1|2|L|t|150,106,66', 'cg_slate|Slate flags|3|2|L|t|92,98,104', 'cg_oak|Wide oak planks|4|3|L|t|150,106,66', 'cg_tartan|Tartan carpet|3|2|L|t|138,48,42']],
  ['cr_rug', 'Card Room rug', 'cr_rug', 'cardroom', 'cardroom.floor', [
    'cu_mat|Door mat|0|1|*|t|120,116,108', 'cu_beer|Beer-mat rug|0|1|S|t|120,116,108', 'cu_stripe|Striped rug|1|2|*|t|120,116,108', 'cu_geo|Geometric rug|2|2|P|t|120,116,108', 'cu_silk|Silk rug|5|3|P|s', 'cu_hide|Cowhide rug|3|3|L|s', 'cu_pers|Persian rug|4|3|L|t|168,132,96', 'cu_suit|Card-suit rug|3|3|*|s', 'cu_champ|Champion crest rug|6|4|*|s']],
  ['cr_wall', 'Card Room walls', 'cr_wall', 'cardroom', 'cardroom.walls', [
    'cw_ply|Limewashed ply|0|1|S|t|226,222,214', 'cw_tui|Tui blue paint|0|1|S|t|46,78,140', 'cw_iron|Corrugated iron|1|2|S|t|38,38,42', 'cw_grey|Slate grey|1|2|P|t|92,98,104', 'cw_char|Charcoal panels|3|3|P|t|38,38,42', 'cw_suede|Suede panels|5|4|P|t|168,132,96',
    'cw_green|Forest green|1|1|L|t|58,96,70', 'cw_wain|Wainscot panelling|3|3|L|t|120,116,108', 'cw_book|Library wallpaper|3|3|L|t|120,116,108', 'cw_oak|Full oak panelling|5|4|L|t|150,106,66', 'cw_noir|Matte black, gold trim|6|4|*|t|38,38,42']],
  ['cr_sign', 'Card Room sign', 'cr_sign', 'cardroom', 'cardroom.zone', [
    'cs_chalk|Chalkboard sign|0|1|S|s', 'cs_tin|Tin "CARD ROOM" sign|0|2|S|s', 'cs_neon|Neon "CARDS" sign|2|3|*|s', 'cs_brass|Brass door plaque|2|2|P|s', 'cs_burn|Branded timber sign|2|2|L|s', 'cs_gold|Gold-leaf lettering|5|3|*|s', 'cs_lux|Lit suite sign|6|4|P|s']],
  ['cr_case', 'Centrepiece case', 'cr_case', 'cardroom', 'cardroom.zone', [
    'cc_easel|Easel and spotlight|1|2|*|s', 'cc_stand|Acrylic stand|1|1|*|s', 'cc_dome|Glass dome|3|2|*|s', 'cc_plinth|Pedestal case|4|3|*|u', 'cc_vault|Vault-door display|5|4|P|u', 'cc_safe|Old safe display|3|3|S|u', 'cc_cab|Curio cabinet|4|3|L|u', 'cc_champ|Champions case, lit|6|4|*|u']],
  ['cr_extra', 'Card Room extras', 'cr_extra', 'cardroom', 'cardroom.zone', [
    'cx_fridge|Beer fridge|0|2|S|s', 'cx_heater|Bar heater|0|1|S|s', 'cx_cart|Drinks trolley|2|2|P|s', 'cx_globe|Antique globe|3|3|L|s', 'cx_fire|Wood burner|3|3|L|s', 'cx_bar|Mini bar|3|3|P|s', 'cx_plant|Statement plant|2|2|*|s', 'cx_rack|Cue and dart rack|2|2|*|s', 'cx_tv|Match highlights screen|4|3|*|s', 'cx_juke|Jukebox|4|3|S|s', 'cx_stag|Stag bust|5|3|L|s']],
  ];
  /* explicit tint colour: 'r,g,b' (three whole numbers 0-255) on a tint row and ONLY there; anything else is recorded in BAD and the row draws no tint (a test fails on any entry) */
  const BAD = [];
  const okRgb = (t, r) => { if (r !== 't') { if (t) BAD.push('rgb on non-tint ' + t); return null; } const v = String(t || '').split(',').map(x => (/^\d{1,3}$/.test(x.trim()) ? +x : NaN)); if (v.length === 3 && v.every(x => x >= 0 && x <= 255)) return v; BAD.push('bad tint rgb ' + t); return null; };
  const HOMES = { S: 'shed', P: 'penthouse', L: 'lodge' };
  const CATS = D.map(([cat, n, slot, area, anchor, lines]) => ({ cat: 'x_' + cat, n, slot, area, anchor, items: lines.map(l => { const [id, name, stage, size, h, r, rg] = l.split('|'); const s = +stage, z = +size;
    return { id, name, stage: s, size: z, homes: h === '*' ? ['shed', 'penthouse', 'lodge'] : h.split('').map(c => HOMES[c]), render: r, rgb: okRgb(rg, r), price: price(s, z) }; }) }));
  /* HIDDEN FROM SALE (Customise value review, doc 135/136, Hayden 7 Dec: 'nothing worth spending money on'). 41 tints that promise a material they cannot show (parquet, tartan, brick, marble, silk), tints priced above the
     basic tier, flat floor bands, and a wash priced as prestige. Unowned: not shown, not buyable. OWNED: nothing changes (still listed, equippable, no refund). The rows stay in the catalogue; this is a sale flag only. */
  const HIDDEN = new Set(['tl_gold', 'tl_pulse', 'tm_ledge', 'tp_black', 'tp_burl', 'tp_silver', 'tp_gold', 'tb_brick', 'tb_mirror', 'tb_silk', 'tb_timber', 'tb_stone', 'tb_tartan', 'tb_royal', 'tb_gold', 'fl_checker', 'fl_carpet', 'fl_lino', 'fl_rimu', 'fl_slate', 'fl_oakw', 'fl_flag', 'fl_tartan', 'ru_beer', 'ru_tartan', 'ru_persian', 'oc_slate', 'oc_flag', 'wl_brick', 'wl_iron', 'wl_char', 'wl_suede', 'wl_wains', 'wl_tartan', 'wl_oak']);
  /* SETS (Customise value review, doc 135/136): a named set of items that already exist and fit one room, sold together at a clear saving (price = the set's own, below the sum of its parts). One item per slot. Parts you already own are free to equip
     and come off the price in proportion. Tiers: basic up to about $850, premium $1,650-4,600, renovation $8,000-14,500, luxury $25,000-50,000. No $100,000 prestige set: that tier is for real art only. Cosmetic only, never read by the throw.
     Line: id | name | home | tier | price | parts (comma list of item ids) */
  /* PACK ONLY (Director's Midnight Club style pack, 7 Dec): sold only inside its set, never alone; owned parts keep working. */
  const PACK_ONLY = new Set(['mp_rug_midnight', 'mp_oche_midnight', 'mp_light_midnight', 'lr_rug_rimu', 'lr_oche_rimu', 'lr_light_rimu', 'ls_rug_schist', 'ls_oche_schist', 'ls_light_schist', 'lt_rug_trophy', 'lt_oche_trophy', 'lt_light_trophy', 'st_rug_tidy', 'st_oche_tidy', 'st_light_tidy', 'sb_rug_bach', 'sb_oche_bach', 'sb_light_bach', 'sc_rug_club', 'sc_oche_club', 'sc_light_club']);
  const BUNDLE_LINES = [
    'bn_s_garage|Garage Starter|shed|basic|50|wl_tui,fl_ply,ru_tui,oc_chalk,tb_ply,tl_clip', 'bn_s_club|Club Shed|shed|basic|600|wl_tui,fl_ply,ru_tour,oc_paint,tb_navy,tp_enamel,tl_spot', 'bn_s_trophy|Trophy Shed|shed|renovation|11500|wl_tui,fl_ply,ru_tour,oc_paint,tb_navy,tp_brass,tl_halo',
    'bn_l_snug|Lodge Snug|lodge|basic|580|wl_green,ru_tour,oc_oak,tb_cork,tp_chalk,tl_strip', 'bn_l_room|Lodge Trophy Room|lodge|premium|1650|wl_green,ru_tour,oc_oak,tb_navy,tp_brass,tl_rail', 'bn_l_fire|Firelight Lodge|lodge|renovation|14500|wl_green,ru_tour,oc_oak,tb_navy,tp_brass,tl_fire,tm_spot', 'bn_l_hall|Hall of Heroes|lodge|luxury|25000|wl_green,ru_tour,oc_oak,tb_navy,tp_brass,tl_halo,tm_spot',
    'bn_l_rimu|Rimu Hunter’s Lodge|lodge|premium|4600|lr_rug_rimu,lr_oche_rimu,lr_light_rimu|pk_rimu', 'bn_l_schist|Schist and Beam|lodge|renovation|14500|ls_rug_schist,ls_oche_schist,ls_light_schist|pk_schist', 'bn_l_trophy|Trophy Hall|lodge|luxury|25000|lt_rug_trophy,lt_oche_trophy,lt_light_trophy|pk_trophy', 'bn_s_tidy|Tidy Workshop|shed|basic|440|st_rug_tidy,st_oche_tidy,st_light_tidy|pk_tidy', 'bn_s_bach|Bach Bar|shed|premium|1650|sb_rug_bach,sb_oche_bach,sb_light_bach|pk_bach', 'bn_s_clubhouse|Clubhouse Shed|shed|premium|4600|sc_rug_club,sc_oche_club,sc_light_club|pk_club',
    'bn_p_practice|Practice Studio|penthouse|basic|450|wl_slate,fl_concrete,ru_slim,oc_paint,tb_navy,tl_strip', 'bn_p_pro|Pro Studio|penthouse|premium|2100|wl_slate,fl_concrete,ru_oche,oc_inlay,tb_navy,tp_brass,tl_spot', 'bn_p_midnight|Night Shift|penthouse|renovation|11500|wl_slate,fl_concrete,ru_oche,oc_led,ce_cove,tb_navy,tp_brass,tl_neon', 'bn_p_mclub|Midnight Club|penthouse|renovation|8000|mp_rug_midnight,mp_oche_midnight,mp_light_midnight|pk_midnight', 'bn_p_players|Players Club|penthouse|luxury|29500|wl_slate,fl_concrete,ru_oche,oc_led,ce_cove,tb_navy,tp_brass,tl_halo,tm_spot'];
  const BUNDLES = BUNDLE_LINES.map(l => { const [id, name, home, tier, pr, parts, plate] = l.split('|'); return Object.assign({ id, name, home, tier, price: +pr, parts: parts.split(',') }, plate ? { plate } : {}); });
  const API = { BAND, BAD, HIDDEN, PACK_ONLY, BUNDLES, price, STAGES, CATS, HOMES: ['shed', 'penthouse', 'lodge'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_HOMECAT2 = API;
})(typeof window !== 'undefined' ? window : globalThis);
