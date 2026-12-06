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
  const S = {
    rug_pub_runner: { px: [421, 153], at: [0.2883, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    mat_rubber_practice: { px: [417, 153], at: [0.2898, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug'] },
    mat_precision_oche: { px: [424, 153], at: [0.2867, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    oche_timber_raised: { px: [432, 167], at: [0.2836, 0.7491], q: { fl: [0.3536, 0.7503], fr: [0.5526, 0.7503], nr: [0.6094, 0.9261], nl: [0.2969, 0.9261] }, occ: ['rug', 'oche'] },
    rail_aluminium_toe: { px: [262, 24], at: [0.3492, 0.7409], q: { fl: [0.3536, 0.7433], fr: [0.5526, 0.7597], nr: [0.5526, 0.7597], nl: [0.3536, 0.7433] }, occ: ['oche'] },
    bar_led_toe: { px: [614, 164], at: [0.2133, 0.6741], q: { fl: [0.3536, 0.7433], fr: [0.5526, 0.7597], nr: [0.5526, 0.7597], nl: [0.3536, 0.7433] }, occ: ['oche'] },
    line_painted_throw: { px: [259, 13], at: [0.3516, 0.7444], q: { fl: [0.3536, 0.7468], fr: [0.5526, 0.7562], nr: [0.5526, 0.7562], nl: [0.3536, 0.7468] }, occ: ['oche'] } };
  /* Career's catalogue id (Penthouse) -> sprite. Stand-ins until Career adds the final rows (Engine's call, to be confirmed). */
  const MAP = { ru_tour: 'rug_pub_runner', ru_slim: 'mat_rubber_practice', ru_oche: 'mat_precision_oche', oc_inlay: 'oche_timber_raised', oc_alu: 'rail_aluminium_toe', oc_led: 'bar_led_toe', oc_paint: 'line_painted_throw' };
  const SLOTS = { rug: 1, oche: 1 };
  const on = id => FLAG && id === 'penthouse';
  const file = sid => asset(DIR + 'items/' + sid + '_penthouse.webp');
  const plate = () => asset(DIR + PLATE_FILE);
  const has = (id, it) => on(id) && !!it && !!MAP[it.id];
  const spriteOf = catId => (catId && MAP[catId]) || null;
  const enable = () => { try { const H = HI(); if (FLAG && H && H.setArt) H.setArt(Object.keys(MAP)); } catch (e) {} };
  /* what the floor shows: equipped state, with one slot's preview laid over it. Returns the sprites to draw, back to front. */
  function resolve(prev) {
    let c = null; try { c = root.career(); } catch (e) { return []; } const H = HI(); if (!H) return [];
    const eq = {}; Object.keys(SLOTS).forEach(sl => { try { eq[sl] = spriteOf(H.on(c, sl)); } catch (e) { eq[sl] = null; } });
    if (prev && SLOTS[prev.slot]) { eq[prev.slot] = spriteOf(prev.id);
      /* a combined item sitting in the OTHER slot that also covers this one is displaced by what is being tried on */
      Object.keys(SLOTS).forEach(o => { if (o !== prev.slot && eq[o] && S[eq[o]].occ.indexOf(prev.slot) >= 0 && prev.id) eq[o] = null; }); }
    /* an equipped combined item hides the separate oche item beneath it */
    if (eq.rug && S[eq.rug].occ.indexOf('oche') >= 0) eq.oche = null;
    return [eq.rug, eq.oche].filter(Boolean); }
  const imgHtml = sid => { const d = S[sid]; return `<img class="s4cz2-i" data-sp="${sid}" alt="" src="${file(sid)}" decoding="async" style="left:${(d.at[0] * 100).toFixed(3)}%;top:${(d.at[1] * 100).toFixed(3)}%;width:${(d.px[0] / PLATE_W * 100).toFixed(3)}%">`; };
  const layerHtml = ids => `<span class="s4cz2-l" aria-hidden="true" data-ids="${ids.join(',')}">${ids.map(imgHtml).join('')}</span>`;
  /* first paint (the house render): drawn straight from the equipped state */
  function layers(id) { if (!on(id)) return ''; return layerHtml(resolve(null)); }
  /* a try-on or a restore: decode every sprite first, then swap, and only if this is still the latest request (selection token) */
  let TOK = 0; const DEC = {};
  const decode = sid => DEC[sid] || (DEC[sid] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { try { im.decode ? im.decode().then(() => res(true), () => res(true)) : res(true); } catch (e) { res(true); } }; im.onerror = () => { delete DEC[sid]; res(false); }; im.src = file(sid); }));
  function redraw(st, prev) {
    if (!st) return false; const my = ++TOK, ids = resolve(prev);
    const cur = st.querySelector('.s4cz2-l'); if (cur && cur.dataset.ids === ids.join(',')) return true;   /* nothing to change */
    Promise.all(ids.map(decode)).then(ok => { if (my !== TOK) return;   /* a later pick replaced this one: drop the late load */
      if (ok.some(x => !x)) return;   /* a sprite failed to load: keep what is showing, never a hole */
      const tmp = document.createElement('div'); tmp.innerHTML = layerHtml(ids); const n = tmp.firstChild, old = st.querySelector('.s4cz2-l');
      if (old) old.replaceWith(n); else { const pl = st.querySelector('.s4hh-pl'); if (pl) pl.after(n); } });
    return true; }
  const css = `#rbApp .s4cz2-l{position:absolute;inset:0;pointer-events:none;display:block;overflow:hidden}#rbApp .s4cz2-l .s4cz2-i{position:absolute;display:block;height:auto;pointer-events:none;user-select:none}`;
  try { if (typeof document !== 'undefined' && FLAG && !document.getElementById('s4cz2Css')) { const s = document.createElement('style'); s.id = 's4cz2Css'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } } catch (e) {}
  root.TOPS_CZ2 = { flag: FLAG, on, has, plate, layers, redraw, resolve, enable, MAP, SPRITES: S, file, PLATE_W, PLATE_H };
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
    ['display', 'Trophies', [['tro_back', 'Backdrop'], ['tro_plate', 'Name plates'], ['tro_light', 'Lighting'], ['tro_major', 'Spotlight'], ['tro_style', 'Shelf']]]];
  const CZ = id => root.TOPS_CZ2 && root.TOPS_CZ2.on(id) ? root.TOPS_CZ2 : null;   /* Customise 2.0 (flag): rug and oche offer the sprite items AND the tint-only ones (nobody loses an item, 7 Dec); the tint-only ones draw inside the true rug / throw-line quad until Director's sprites land */
  const itemsAll = id => { let C = []; try { C = root.TOPS_HOMECAT || []; } catch (e) {} const cz = CZ(id); return C.filter(x => x && (x.enabled !== false || x.slot === 'tro_style') && x.area === 'room' && (x.homes || []).includes(id) && (cz && (x.slot === 'rug' || x.slot === 'oche') ? (cz.has(id, x) || (x.render === 't' && DRAWN_T.has(x.slot))) : (x.slot === 'tro_style' || x.render === 'g' || (x.render === 't' && DRAWN_T.has(x.slot))))); };   // shelf styles are bought for the slots they add (Career's ladder), whether or not the sprite is drawn yet
  const itemsOf = (id, slot) => itemsAll(id).filter(x => x.slot === slot).sort((a, b) => (a.minStage - b.minStage) || (a.price - b.price));
  // the groups this home can show: a slot with nothing to pick is left out, so is a group with no slots
  function groups() { const id = homeId(); if (!id) return GROUPS; const out = GROUPS.map(g => [g[0], g[1], g[2].filter(s => itemsOf(id, s[0]).length)]).filter(g => g[2].length); return out.length ? out : GROUPS; }
  /* swatches: a tint is its own colour in the shape of the thing it recolours; a glow is the light itself */
  function swatch(it) {
    { const cz = CZ(homeId()); if (cz && cz.has(homeId(), it)) return `<i class="sw im fl"><img alt="" src="${esc(cz.file(cz.MAP[it.id]))}"></i>`; }
    const GL = FX() && FX().GL && FX().GL[it.id];
    if (it.render === 'g') { const c = (GL && GL.c || [255, 214, 140]).join(','); return `<i class="sw nhg" style="--g:${c}"><b></b></i>`; }
    if (it.slot === 'tro_style') return `<i class="sw nhsoon"><b>Look<br>coming</b></i>`;   /* the shelf look arrives with Director's art: say so instead of a grey chip */
    const c = (it.rgb || [120, 116, 108]).join(','), k = it.slot;
    return `<i class="sw nht nht-${esc(k)}" style="--c:rgb(${c});background:rgb(${c})"><b></b></i>`;
  }
  const ownSw = `<i class="sw stock"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M3 11l9-7 9 7'/><path d='M5 10v10h14V10'/></svg></i>`;
  const hint = { wall: 'Recolours the back wall. The board, cards and door stay as drawn.', floor: 'Recolours the floor round the rug.', rug: 'Recolours the rug.', oche: 'The throw line.', ceil: 'A warm wash from the ceiling.',
    tro_back: 'The wall behind your trophies.', tro_plate: 'The plate under each trophy.', tro_light: 'How your trophies are lit.', tro_major: 'A spotlight on your Major wins.', tro_style: 'A new shelf style holds more trophies on the wall.' };
  /* the shelf upgrade adds slots (Hayden 6 Dec, doc 121/123): say what the wall holds now and what the next style adds. The numbers are Career's pure ladder, the count is Engine's shelfUps. */
  function shelfBar() {
    try { const V = window.TOPS_S4TVIEW, I = window.TOPS_HOMEITEMS; if (!V || !V.shelfSlots || !I || !I.shelfUps) return '';
      const n = I.shelfUps(career()), L = V.SHELF_LADDER, now = V.shelfSlots(n), nx = V.shelfSlots(n + 1), max = L[L.length - 1];
      const dots = L.map((v, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
      return `<div class="nh-shelf" role="status"><div class="hd"><b>${nx > now ? `${now} to ${nx} trophy slots` : `${now} trophy slots, the most`}</b><span>${nx > now ? `Next stage: +${nx - now}` : `MAX CAPACITY · ${now} TROPHIES`}</span></div><div class="dots" aria-hidden="true">${dots}</div><small>Wall now holds ${now}. Your newest trophies stand there and the rest stay safe in the cabinet. Each new shelf stage adds 2 slots, one step at a time.</small></div>`; } catch (e) { return ''; }
  }
  function body(c) {
    const id = homeId(), G = groups(), S = c.SEL, g = G.find(x => x[0] === S.grp) || G[0]; S.grp = g[0]; if (!g[2].some(x => x[0] === S.slot)) S.slot = g[2][0][0];
    const items = itemsOf(id, S.slot), sls = g[2].length > 1 ? `<span class="sl" role="tablist" aria-label="${esc(g[1])}">${g[2].map(x => `<button type="button" role="tab" aria-selected="${x[0] === S.slot}" data-sl="${x[0]}">${esc(x[1])}</button>`).join('')}</span>` : '';
    const nm = (g[2].find(x => x[0] === S.slot) || [0, S.slot])[1];
    return `<div class="nhg" role="tablist" aria-label="Groups">${G.map(x => `<button type="button" role="tab" aria-selected="${x[0] === g[0]}" data-gp="${x[0]}">${esc(x[1])}</button>`).join('')}</div>
      <div class="gp one nhs" role="tablist" aria-label="${esc(g[1])}"><span class="sl">${g[2].map(x => `<button type="button" role="tab" aria-selected="${x[0] === S.slot}" data-sl="${x[0]}">${esc(x[1])}</button>`).join('')}</span></div>
      ${S.slot === 'tro_style' ? shelfBar() : ''}
      <div class="rw" role="listbox" aria-label="${esc(nm)}">${c.tileHtml(ownSw, c.state(null), null, 'Room’s own')}${items.map(it => c.tileHtml(swatch(it), c.state(it), it)).join('')}</div>
      <div class="hs-ac">${c.action()}</div>`;
  }
  // the try-on: redraw this home's fit-out layer with the previewed item in place of what is equipped (tc/s4homefx.js layers(id, T, prev))
  function redraw(st, h, prev) {
    const id = homeId(); if (!id || h.dataset.home !== id || !FX()) return false;
    let T = null, html = ''; try { T = S4H().tz(id); } catch (e) {} try { html = FX().layers(id, T, prev ? { slot: prev.slot, id: prev.id || null } : null) || ''; } catch (e) {}
    const old = st.querySelector('.s4fx-l'), tmp = document.createElement('div'); tmp.innerHTML = html; const n = tmp.firstChild;
    if (old) { if (n) old.replaceWith(n); else old.remove(); } else if (n) { const pl = st.querySelector('.s4hh-pl'); if (pl) pl.after(n); }
    { const cz = CZ(id); if (cz) cz.redraw(st, prev ? { slot: prev.slot, id: prev.id || null } : null); }
    try { root.TOPS_SHELFX && root.TOPS_SHELFX.redraw(st, id, prev ? { slot: prev.slot, id: prev.id || null } : null); } catch (e) {}   /* shelf try-on: the capacity made visible (tc/s4shelf.js) */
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
