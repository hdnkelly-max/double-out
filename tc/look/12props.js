/* TOPS LOOK · 12 props: the studio range (darts, trophies, shirts, flights, parts, packs, money), rendered in Blender (blender/jobs/props_*.py).
   TOPS_PROPS.url(kind, id, size) -> path, or '' when there is no picture (the caller keeps today's art). kinds: darts, trophies, shirts, flights, parts, gear, misc.
     darts: a barrel id ('razor'); size 'set' = three fanned, 't' = 400 px tile. trophies: 'palace', 'tr_palace', 'ev_worlds', 'tr_ev_worlds' (size 't' = 200 px).
     shirts and flights: any '#hex' (the nearest colour in the range, '' if nothing is close) or a sponsor id 'sp_harrows'.
   The manifest line below is written by tools/look/props-manifest.js from the files in s4/look/props. A file that fails to load drops out and the old art comes back. */
(function () {
  if (!window.TOPS_LOOK) return;
  const HAVE = /*MANIFEST*/{"darts":" asp asp_set asp_t assassin assassin_set assassin_t corexl corexl_set corexl_t ga ga_set ga_t iceman iceman_set iceman_t littler littler_set littler_t mvg mvg_set mvg_t neutron neutron_set neutron_t power power_set power_t razor razor_set razor_t sp_bulls sp_bulls_set sp_bulls_t sp_fatwallet sp_fatwallet_set sp_fatwallet_t sp_goldenfry sp_goldenfry_set sp_goldenfry_t sp_harrows sp_harrows_set sp_harrows_t sp_hokey sp_hokey_set sp_hokey_t sp_loosescrew sp_loosescrew_set sp_loosescrew_t sp_possum sp_possum_set sp_possum_t sp_reddragon sp_reddragon_set sp_reddragon_t sp_shank sp_shank_set sp_shank_t sp_shot sp_shot_set sp_shot_t sp_target sp_target_set sp_target_t sp_targetpro sp_targetpro_set sp_targetpro_t sp_unicorn sp_unicorn_set sp_unicorn_t sp_winmau sp_winmau_set sp_winmau_t supergrip supergrip_set supergrip_t vapor8 vapor8_set vapor8_t zen zen_set zen_t ","flights":" 00c2a8 00e5ff 0a7d46 1a1a1a 1f1f1f 2b59ff 2c8cff 36a364 3d3d3d 4cd2ff 5b2a86 7a0019 7b2fbe 9aa7a5 9be15d a0d8ef b26bff c0c0c0 c49a52 c6f36b c9554a d4af37 d8282f e0a030 e8564a e9e4d8 f0b23a f2b705 f5f5dc ff2d2d ff3ea5 ff5500 ff5c5c ff7a1a ff7b9c ff8a00 ffd400 ffffff ","gear":" board case coach ","misc":" card_back cards cash coin coins crate medal pack pack_open xp ","parts":" barrel_black barrel_gold flight_kite flight_pear flight_slim flight_standard point_black point_gold point_long point_std shaft_carbon shaft_long shaft_med shaft_short shaft_spin ","shirts":" 1c1c1c 274a7a c9a227 e0e0e0 e63946 f4f1ea shirt_sig sp_fatwallet sp_harrows sp_hokey sp_possum ","trophies":" club_champs club_champs_t club_night club_night_t dpnz dpnz_t ev_akl_open ev_akl_open_t ev_assoc_open ev_assoc_open_t ev_bop ev_bop_t ev_champ_inv ev_champ_inv_t ev_club_night ev_club_night_t ev_dpnz_akl ev_dpnz_akl_t ev_dpnz_chc ev_dpnz_chc_t ev_dpnz_dun ev_dpnz_dun_t ev_dpnz_ham ev_dpnz_ham_t ev_dpnz_rot ev_dpnz_rot_t ev_dpnz_wlg ev_dpnz_wlg_t ev_grand_slam ev_grand_slam_t ev_hb ev_hb_t ev_interclub ev_interclub_t ev_kauri_cup ev_kauri_cup_t ev_manawatu ev_manawatu_t ev_matchplay ev_matchplay_t ev_northland ev_northland_t ev_pc_hild ev_pc_hild_t ev_pc_mk ev_pc_mk_t ev_pc_wigan ev_pc_wigan_t ev_pl_night ev_pl_night_t ev_pl_playoffs ev_pl_playoffs_t ev_pt_euro ev_pt_euro_t ev_pt_floor ev_pt_floor_t ev_pub_cricket ev_pub_cricket_t ev_pub_killer ev_pub_killer_t ev_pub_night ev_pub_night_t ev_qschool ev_qschool_t ev_tt_bne ev_tt_bne_t ev_waikato ev_waikato_t ev_wc_pairs ev_wc_pairs_t palace palace_t pro_tour pro_tour_t promo_plaque promo_plaque_t regional regional_t trans_tasman trans_tasman_t ","v":"dcda72a1"}/*END*/, BASE = 's4/look/props/', V = HAVE.v || '1', dead = {};
  const has = (k, id) => !!(HAVE[k] && HAVE[k].indexOf(' ' + id + ' ') >= 0) && !dead[k + '/' + id];
  const rgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : null; };
  const near = {};
  function nearest(kind, h) { const key = kind + h; if (key in near) return near[key]; const c = rgb(h); let best = '', d = 34; if (c && HAVE[kind]) HAVE[kind].trim().split(/\s+/).forEach(id => { if (!/^[0-9a-f]{6}$/.test(id)) return; const q = rgb(id), e = Math.hypot(...q.map((v, i) => v - c[i])); if (e < d) { d = e; best = id; } }); return near[key] = best; }
  function url(kind, id, size) {
    if (!id) return ''; id = String(id).trim(); let k = kind === 'dart' ? 'darts' : kind;
    if (k === 'trophies') { id = id.replace(/^tr_/, ''); if (!has(k, id)) id = { ev_worlds: 'palace', ev_matchplay: 'ev_grand_slam', ev_champ_inv: 'ev_pl_playoffs' }[id] || id; }
    if ((k === 'shirts' || k === 'flights') && /^#?[0-9a-f]{6}$/i.test(id)) { id = id.replace('#', '').toLowerCase(); if (!has(k, id)) id = nearest(k, id); }
    const n = size === 'set' ? id + '_set' : size === 't' && has(k, id + '_t') ? id + '_t' : id;
    return id && has(k, n) ? BASE + k + '/' + n + '.webp?v=' + V : '';
  }
  const drop = u => { const m = /props\/(\w+)\/([\w-]+)\.webp/.exec(u || ''); if (m) dead[m[1] + '/' + m[2]] = 1; };
  window.TOPS_PROPS = { url, has, list: k => (HAVE[k] || '').trim().split(/\s+/).filter(Boolean) };

  /* ---------- today's pictures, swapped in place: no layout changes here ---------- */
  const safe = f => { try { return f(); } catch (e) { return ''; } };
  const memo = new Map();                                              // a picture the game drew -> what it shows
  const isDef = s => !s.custom && (!s.shaft || s.shaft.id === 'med') && (!s.fl || s.fl.id === 'standard') && (!s.pt || s.pt.id === 'std');
  safe(() => {                                                         // darts you are not holding are shown as sold; your own keeps the live render of your parts, except in the shop and locker tiles
    const _d = window.V && V.dartShot || (typeof V !== 'undefined' && V.dartShot); if (!_d) return;
    V.dartShot = function (color, setup) { const b = setup && setup.barrel && setup.barrel.id, mine = safe(() => barrel().id);
      if (b && b !== mine && !(setup && setup.custom === true)) { const u = url('darts', b, 't'); if (u) return u; }
      const r = _d.apply(this, arguments); if (typeof r === 'string') { if (memo.size > 60) memo.clear(); memo.set(r, setup && setup.custom === true ? { flight: color } : { dart: b, plain: setup ? isDef(setup) : true }); } return r; };
  });
  const BIGPX = 210, hex = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join('') : (/#[0-9a-f]{6}/i.exec(c || '') || [''])[0]; };
  function want(el, u) {                                               // -> [url, fit] or null
    let m;
    if ((m = /assets\/cards\/(tr_\w+)\.webp/.exec(u))) return url('trophies', m[1], el.clientHeight > 130 ? '' : 't');
    if ((m = /s4\/home\/trophies\/(tr_ev_\w+)\.webp/.exec(u))) return url('trophies', m[1], 't');
    if ((m = /assets\/rb\/(?:d|ds|dsq|dw)_(\w+)\.jpg/.exec(u))) return url('darts', m[1], el.clientWidth > BIGPX ? '' : 't');
    if ((m = /assets\/ui\/ic_(cash|star|trophy|shirt|flights)\.webp/.exec(u))) {
      const tile = el.closest('[data-k],.lv-tile,.c3rw-u,.rbw-uc,button,li') || el.parentNode, tx = tile ? tile.textContent : '', sw = el.parentNode && el.parentNode.querySelector('i.sw'), hx = sw && hex(sw.style.background || sw.style.backgroundColor);
      if (m[1] === 'cash') return url('misc', 'coins');
      if (m[1] === 'shirt' || m[1] === 'flights') { const r = hx && url(m[1] === 'shirt' ? 'shirts' : 'flights', hx); if (r) sw.style.display = 'none'; return r || (m[1] === 'shirt' ? shirtNow() : ''); }
      return url('misc', /card (pick|pack)/i.test(tx) ? 'pack' : /working bee|house job|parcel/i.test(tx) ? 'crate' : m[1] === 'trophy' ? 'medal' : 'xp');
    }
    if (/assets\/rb\/pack\.jpg/.test(u)) return url('misc', 'pack');
    if (/assets\/cards\/back\.webp/.test(u)) return url('misc', 'card_back');
    const k = memo.get(u); if (k && el.closest('.ri-dart') && k.flight) return url('flights', k.flight);
    return '';
  }
  const ok = {}, wait = {};
  function load(u, f) { if (ok[u]) return f(); if (wait[u]) return wait[u].push(f); wait[u] = [f]; const im = new Image(); im.decoding = 'async'; im.onload = () => { ok[u] = 1; wait[u].forEach(g => g()); delete wait[u]; }; im.onerror = () => { drop(u); delete wait[u]; }; im.src = u; }
  function put(el, u) { if (!u || el.dataset.pp === u) return; load(u, () => { if (!el.isConnected || el.dataset.pp === u) return; if (el.tagName === 'IMG') { el.src = u; el.style.objectFit = 'contain'; } else { el.style.backgroundImage = 'url("' + u + '")'; el.style.backgroundSize = /card_back/.test(u) ? 'cover' : 'contain'; el.style.backgroundRepeat = 'no-repeat'; el.style.backgroundPosition = '50% 50%'; el.style.backgroundBlendMode = 'normal'; } el.dataset.pp = u; el.classList.add('pp'); }); }
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.bottom > -400 && r.top < innerHeight + 500 && r.right > -300 && r.left < innerWidth + 400; };
  let later = null;
  function lazy(el, u) { if (!u) return; if (visible(el) || !window.IntersectionObserver) return put(el, u); if (!later) later = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { later.unobserve(e.target); put(e.target, e.target._pp); } }), { rootMargin: '400px' }); el._pp = u; later.observe(el); }
  function scan(root) {
    const tw = root.matches && root.matches('.trw-im[data-img]') ? root : root.querySelector('.trw-im[data-img]'); if (tw && !tw.classList.contains('off') && !tw.dataset.pp) { tw.dataset.pp = 'cut'; TOPS_PROPS.engraved(tw.dataset.img, safe(() => save.name)).then(u => { if (u && tw.isConnected) tw.style.setProperty('background-image', 'url("' + u + '")', 'important'); }); }
    const rv = root.matches && root.matches('.s4sp-reveal') ? root : root.querySelector('.s4sp-reveal'); if (rv && !rv.dataset.pp) { rv.dataset.pp = '1'; const s = safe(() => TOPS_SPONSORS.current().id), u = url('shirts', 'sp_' + s), b = rv.querySelector('.rv'); if (u && b) load(u, () => { b.innerHTML = '<img class="pp" alt="" src="' + u + '">'; }); }
    const app = document.getElementById('rbApp');
    if (app && (root.contains(app) || app.contains(root))) {
      app.querySelectorAll('.rb-th[data-bid]').forEach(b => { const i = b.querySelector('.rb-im'); if (i) lazy(i, url('darts', b.dataset.bid, 't')); });
      const inSetup = app.querySelector('[data-sub="setup"][aria-selected="true"]'), on = app.querySelector('.rb-th[data-bid][aria-pressed="true"]');
      if (on && !inSetup) { const h = app.querySelector('.rb-card > .rb-slot:first-child > .rb-im'); if (h && !h.closest('.rb-th')) put(h, url('darts', on.dataset.bid)); }
      const kit = app.querySelector('.rb-g2 .rb-card[data-go="shop"] .rb-im'); if (kit) put(kit, url('darts', safe(() => barrel().id), 'set') || url('darts', safe(() => barrel().id)));
      app.querySelectorAll('[style*="rb/shirt.jpg"]').forEach(i => put(i, shirtNow()));
    }
    const each = el => { if (el.dataset.pp) return; const s = el.tagName === 'IMG' ? el.getAttribute('src') : (/url\(["']?([^"')]+)/.exec(el.style.backgroundImage || '') || [])[1]; if (s) lazy(el, want(el, s)); };
    if (root.matches && root.matches('img[src],[style*="url("]')) each(root); root.querySelectorAll('img[src],[style*="url("]').forEach(each);
  }
  // the shirt on your back: a sponsor's kit, else your colour
  function shirtNow() { return safe(() => { const a = window.TOPS_SPONSORS && TOPS_SPONSORS.kit && TOPS_SPONSORS.kit(); const u = a && a.id ? url('shirts', 'sp_' + a.id) : ''; if (u) return u; const vl = save.vlook && save.vlook.shirt; return url('shirts', vl || (save.look && save.look.shirt)) || url('shirts', '1c1c1c'); }); }
  TOPS_PROPS.shirt = shirtNow;
  /* the winner's own name, cut into the clear strip on the trophy's plate: engraved('palace', 'Hayden') -> promise of a picture url ('' when there is no plate or no picture).
     HAVE.plates[id] = [x, y, w, h] of the plate, as fractions of the picture. */
  const cut = {}; TOPS_PROPS.engraved = (id, name) => { const u = url('trophies', id), k = (/trophies\/([\w-]+)\.webp/.exec(u) || [])[1], p = HAVE.plates && HAVE.plates[k]; name = String(name || '').trim().slice(0, 18).toUpperCase(); if (!u || !p || !name) return Promise.resolve(u);
    return cut[k + name] || (cut[k + name] = new Promise(done => { const im = new Image(); im.onerror = () => done(''); im.onload = () => { const go = () => { try { const c = document.createElement('canvas'), W = c.width = im.naturalWidth, H = c.height = im.naturalHeight, x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const cx = (p[0] + p[2] / 2) * W, cy = (p[1] + p[3] * .775) * H, w = p[2] * W * .7; let f = p[3] * H * .27; x.font = `400 ${f}px "Bebas Neue"`; const m = x.measureText(name).width; if (m > w) f *= w / m; x.font = `400 ${f}px "Bebas Neue"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,240,205,.45)'; x.fillText(name, cx, cy + Math.max(.7, f * .045)); x.fillStyle = 'rgba(26,19,10,.92)'; x.fillText(name, cx, cy);
        c.toBlob(b => { done(b ? URL.createObjectURL(b) : u); c.width = c.height = 0; }, 'image/webp', .92); } catch (e) { done(u); } }; document.fonts && document.fonts.load ? document.fonts.load('400 20px "Bebas Neue"').then(go, go) : go(); }; im.src = u; })); };
  const todo = new Set(); let t = 0; const flush = () => { t = 0; const L = [...todo]; todo.clear(); L.forEach(n => { if (n.isConnected) try { scan(n); } catch (e) {} }); };
  const playing = () => safe(() => typeof S !== 'undefined' && S && !S.done);   // nothing to do in a live match
  const go = () => { if (!document.body) return; new MutationObserver(ms => { if (playing()) return; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) todo.add(n); })); if (todo.size && !t) t = setTimeout(flush, 30); }).observe(document.body, { childList: true, subtree: true }); scan(document.body); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
