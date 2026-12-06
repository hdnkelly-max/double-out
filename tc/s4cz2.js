/* TOPS Season 4 · CUSTOMISE 2.0 renderer, Penthouse vertical slice (Engine, 6 Dec; doc director/19, engine/126). BEHIND A FLAG: ?cz2=1 or localStorage tops_cz2=1,
   and only inside the Penthouse with the new rooms on (?homenew=1). Off = nothing here runs and no existing path changes.
   What it does: the room uses Director's EMPTY plate (no rug, mat or oche baked in), and the floor objects are separate sprites over it, so a replacement
   never leaves the original underneath and never paints a grey patch (that was the tint path on a baked rug).
   Rules (doc 19, Preview rules):
     - preview state is its own thing: redraw(st, prev) only ever draws, it never touches save, ownership or the bank. Closing the sheet redraws the equipped state.
     - a swap happens only after every sprite of the new state has decoded; a selection token drops a late load whose pick has been replaced.
     - combined kits: an item that `occupies` rug AND oche (a mat with an oche built in, a raised oche platform) hides the separate oche item;
       previewing a separate oche item while a combined item is equipped shows the combined one displaced for that preview.
   Sprites are pre-rendered in perspective by Director, so a mat needs no live warp: each sprite sits at its origin (fractions of the plate, 780x1688) and
   its width is spritePx / 780 of the plate. floorCorners are kept in the table for the tests and for any later live (four-corner) mat.
   The catalogue is Career's (tc/homecat2.js): MAP below says which catalogue id each of Director's seven floor objects stands in for (bare floor = the room's
   own, no sprite). The stand-ins are Engine's; Career/Producer give the final rows. */
(function (root) {
  'use strict';
  const DIR = 's3/town/art/home/cz2/';
  const FLAG = (() => { try { return new URLSearchParams(location.search).get('cz2') === '1' || localStorage.getItem('tops_cz2') === '1'; } catch (e) { return false; } })();
  const asset = u => { try { return root.TOPS_S3_IMG ? root.TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const HI = () => root.TOPS_HOMEITEMS || null;
  /* PER-HOME TABLE: swapping the plate or the anchors is a change here and nothing else. plate = file in s3/town/art/home/cz2/, w/h = its pixel size (the sprite sizes below are px at that size),
     sprites: id -> size px, origin on the plate (0-1), the floor quad (kept for tests), and the slots it occupies */
  const PLATE_FILE = 'penthouse_empty.webp', PLATE_W = 780, PLATE_H = 1688;   /* current Director plate (portrait); the live room is the 3:2 home_int_penthouse.webp: waiting for Director's re-anchor */
  const S = {
    rug_pub_runner: { px: [411, 473], at: [.2064, .654], q: { fl: [.3586, .655], fr: [.5822, .655], nr: [.73, .93], nl: [.21, .93] }, occ: ['rug'] },
    mat_rubber_practice: { px: [406, 474], at: [.209, .654], q: { fl: [.3625, .655], fr: [.5775, .655], nr: [.73, .93], nl: [.21, .93] }, occ: ['rug'] },
    mat_precision_oche: { px: [414, 474], at: [.2038, .654], q: { fl: [.3606, .655], fr: [.5785, .655], nr: [.73, .93], nl: [.21, .93] }, occ: ['rug', 'oche'] },
    oche_timber_raised: { px: [418, 474], at: [.2013, .654], q: { fl: [.3623, .655], fr: [.5802, .655], nr: [.73, .93], nl: [.21, .93] }, occ: ['rug', 'oche'] },
    rail_aluminium_toe: { px: [172, 18], at: [.359, .6558], q: { fl: [.3629, .6564], fr: [.5781, .6564], nr: [.5785, .663], nl: [.3606, .663] }, occ: ['oche'] },
    bar_led_toe: { px: [473, 139], at: [.1667, .6315], q: { fl: [.3632, .6572], fr: [.5755, .6572], nr: [.5785, .663], nl: [.3606, .663] }, occ: ['oche'] },
    line_painted_throw: { px: [174, 11], at: [.3577, .66], q: { fl: [.3603, .6611], fr: [.5782, .6611], nr: [.5782, .6647], nl: [.3603, .6647] }, occ: ['oche'] } };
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
