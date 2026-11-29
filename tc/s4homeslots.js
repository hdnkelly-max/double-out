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
  const FLAG = (() => { try { return localStorage.getItem('tops_s4') === '1' || new URLSearchParams(location.search).get('s4') === '1'; } catch (e) { return false; } })();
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
  const SLOT_NAME = Object.fromEntries(GROUPS.flatMap(g => g[2]));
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
  const catalogue = () => { const C = window.TOPS_HOMECAT; return (Array.isArray(C) && C.length ? C : PH).filter(x => x && x.enabled !== false); };
  const allItems = () => { const C = window.TOPS_HOMECAT; return Array.isArray(C) && C.length ? C : PH; };
  const itemOf = id => allItems().find(x => x.id === id) || null;

  // ---------- slots per stage ----------
  // Director's manifests (home_int_<id>.slots.json) are fetched only once listed here
  const HAVE = {}; const MAN = {};
  function loadMan(id) { if (!HAVE[id] || MAN[id]) return; MAN[id] = 'loading'; fetch(asset('s3/town/art/home/home_int_' + id + '.slots.json')).then(r => r.ok ? r.json() : null).then(j => { MAN[id] = j && j.slots ? j : null; if (MAN[id]) try { TOPS_RB.render(); } catch (e) {} }).catch(() => { MAN[id] = null; }); }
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
  function spendable() { const c = career(), rs = H.reserve(c.circuit) || 0; return { bank: Math.floor(c.bank || 0), reserve: rs, spend: Math.max(0, Math.floor(c.bank || 0) - rs) }; }
  function state(it) {   // 'equipped' | 'owned' | 'buy' | 'short' | 'locked'
    const h = hs(); if (!it) return h.equipped[SEL.slot] ? 'owned' : 'equipped';
    if (h.equipped[it.slot] === it.id) return 'equipped'; if (h.owned.indexOf(it.id) >= 0) return 'owned';
    if ((it.minStage || 1) > tierNow() + 1) return 'locked'; return spendable().spend >= it.price ? 'buy' : 'short';
  }
  function buyEquip(it) {
    if (window.TOPS_HOME && typeof TOPS_HOME.buyCosmetic === 'function') { const r = TOPS_HOME.buyCosmetic(career(), it.id); try { persist(); } catch (e) {} return r; }   // Career's, once it's in
    const h = hs(), c = career(), s = state(it);
    if (s === 'locked') return { ok: false, why: 'Unlocks at stage ' + it.minStage }; if (s === 'equipped') return { ok: true };
    if (s === 'buy') { c.bank = Math.floor(c.bank || 0) - it.price; h.owned.push(it.id); LOG('s4hs_buy', { id: it.id, price: it.price, bank: c.bank }); }
    else if (s === 'short') return { ok: false, why: 'You need ' + money(it.price - spendable().spend) + ' more (your tour money stays)' };
    h.equipped[it.slot] = it.id; try { persist(); } catch (e) {} return { ok: true };
  }
  function unequip(slot) { const h = hs(); delete h.equipped[slot]; try { persist(); } catch (e) {} }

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
  // the layers for a stage: what's equipped (or a preview of one slot)
  function layers(id, tier, prev) {
    loadMan(id); const S = slotsFor(id, tier), h = hs(), eq = Object.assign({}, h.equipped); if (prev) { if (prev.id) eq[prev.slot] = prev.id; else delete eq[prev.slot]; }
    let nm = ''; try { nm = save.name || ''; } catch (e) {}
    const order = ['paint', 'rug', 'oche', 'surround', 'board', 'frames', 'deco', 'plant', 'trophy', 'light'];
    return `<div class="s4hs-lay" aria-hidden="true">${order.map(sl => { const it = eq[sl] && itemOf(eq[sl]); return it && S[sl] ? look(it, S[sl], nm).replace('class="s4hs-it', `data-sl="${sl}" class="s4hs-it${prev && prev.slot === sl && prev.fx ? ' fx' : ''}`) : ''; }).join('')}</div>`;
  }
  function redraw(prev) { const st = document.querySelector('#rbApp .s4hh-stage'), h = document.querySelector('#rbApp .s4hh'); if (!st || !h) return; const old = st.querySelector('.s4hs-lay');
    const tmp = document.createElement('div'); tmp.innerHTML = layers(h.dataset.home, +h.dataset.stage || 0, prev); const n = tmp.firstChild; if (old) old.replaceWith(n); else st.querySelector('.s4hh-pl').after(n); }

  // ---------- the sheet ----------
  const SEL = { tab: 'cz', grp: 'darts', slot: 'board', pick: undefined };
  function tile(it) {
    const s = state(it), L = (it && it.look) || {};
    const sw = !it ? `<i class="sw stock"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M3 11l9-7 9 7'/><path d='M5 10v10h14V10'/></svg></i>` : L.k === 'paint' ? `<i class="sw" style="background:${L.c}"></i>` : L.k === 'board' ? `<i class="sw bd">${boardSvg(L.a, L.b)}</i>` : `<i class="sw ${L.k === 'flag' ? 'hs-flag' : esc(L.k || '')}" style="--c:${L.k === 'light' ? 'rgb(' + L.c + ')' : L.c || '#888'};--e:${L.e || '#555'}">${L.k === 'neon' ? '180' : ''}</i>`;
    const tag = !it ? (s === 'equipped' ? 'On' : 'Free') : s === 'equipped' ? 'On' : s === 'owned' ? 'Owned' : s === 'locked' ? 'Stage ' + it.minStage : money(it.price);
    const sel = SEL.pick === (it ? it.id : null);
    return `<button type="button" class="hs-tl hs-${s}${sel ? ' sel' : ''}" role="option" aria-selected="${sel}" data-it="${it ? esc(it.id) : ''}" aria-label="${esc(it ? it.name : 'The room’s own')}, ${esc(tag)}">${sw}<span class="nm">${esc(it ? it.name : 'Room’s own')}</span><small>${esc(tag)}</small></button>`;
  }
  function action() {   // one button: what it does on top, what it means underneath (the bank after, or why not)
    const it = SEL.pick ? itemOf(SEL.pick) : null, s = SEL.pick === undefined ? null : state(it), sp = spendable();
    const B = (t, sub, go) => `<button type="button" class="ok"${go ? ' data-buy' : ' disabled'}><b>${t}</b><small class="af">${sub}</small></button>`;
    const it0 = SEL.pick ? itemOf(SEL.pick) : null, pv = SEL.pick !== undefined && !(it0 && state(it0) === 'equipped') && !(SEL.pick === null && s === 'equipped');
    const line = `<p class="hs-ln">${pv ? `<b class="pv">Preview</b><span>${esc(it0 ? it0.name : 'The room\u2019s own')}</span>` : '<span></span>'}<small>To spend ${money(sp.spend)} · tour money ${money(sp.reserve)}</small></p>`;
    return line + act(it, s, sp, B);
  }
  function act(it, s, sp, B) {
    if (SEL.pick === undefined) return B('Tap one to try it', 'It shows in the room before you buy');
    if (!it) return s === 'equipped' ? B('The room\u2019s own', 'As the room came') : B('Use the room\u2019s own', 'Free · you keep what you bought', 1);
    if (s === 'equipped') return B('Currently on', esc(it.name));
    if (s === 'owned') return B('Equip · free', 'You own it', 1);
    if (s === 'locked') return B('Unlocks at stage ' + it.minStage, 'Renovate to stage ' + it.minStage + ' to fit this');
    if (s === 'short') return B('Need ' + money(it.price - sp.spend) + ' more', 'Your tour money (' + money(sp.reserve) + ') always stays');
    return B('Buy &amp; equip · ' + money(it.price), 'Bank after purchase: ' + money(sp.bank - it.price), 1);
  }
  function body() {
    if (SEL.tab === 'rn') { const r = window.TOPS_S4HOUSE && TOPS_S4HOUSE.renoPanel ? TOPS_S4HOUSE.renoPanel() : ''; return r || '<p>Fully renovated.</p>'; }
    const g = GROUPS.find(x => x[0] === SEL.grp) || GROUPS[0]; if (!g[2].some(x => x[0] === SEL.slot)) SEL.slot = g[2][0][0];
    const items = catalogue().filter(x => x.slot === SEL.slot).sort((a, b) => (a.sortOrder != null && b.sortOrder != null ? a.sortOrder - b.sortOrder : 0) || (a.minStage || 1) - (b.minStage || 1) || a.price - b.price);
    return `<div class="gp" role="tablist" aria-label="Groups">${GROUPS.map(x => `<button type="button" role="tab" aria-selected="${x[0] === g[0]}" data-gp="${x[0]}">${esc(x[1])}</button>`).join('')}</div>
      <div class="sl" role="tablist" aria-label="${esc(g[1])}">${g[2].map(x => `<button type="button" role="tab" aria-selected="${x[0] === SEL.slot}" data-sl="${x[0]}">${esc(x[1])}</button>`).join('')}</div>
      <div class="rw" role="listbox" aria-label="${esc(SLOT_NAME[SEL.slot])}">${tile(null)}${items.map(tile).join('')}</div><div class="hs-ac">${action()}</div>`;
  }
  let SH = null;
  function draw() { if (!SH) return; const b = SH.querySelector('.bd'); const sx = (b.querySelector('.rw') || {}).scrollLeft || 0; b.innerHTML = body(); const rw = b.querySelector('.rw'); if (rw) rw.scrollLeft = sx;
    SH.querySelectorAll('.tb [data-tb]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tb === SEL.tab))); SH.classList.toggle('rn', SEL.tab === 'rn'); fit(); }
  // the sheet sits under the room; on a short phone it may rise over the room's floor (never above 60% of the room) so the button stays on screen
  function fit() { if (!SH) return; const room = document.querySelector('#rbApp .s4hh-room'), bx = SH.querySelector('.bx'); if (!room || !bx) return; const R = room.getBoundingClientRect();
    SH.style.setProperty('--top', '0px'); const need = bx.scrollHeight; const top = Math.max(R.top + R.height * .6, Math.min(R.bottom, innerHeight - need)); SH.style.setProperty('--top', Math.round(Math.max(100, top)) + 'px'); }
  function open(tab) {
    const app = $id('rbApp'); if (!app || SH) return; SEL.tab = tab || 'cz'; SEL.pick = undefined;
    try { const m = $id('rbMain') || document.scrollingElement; if (m) m.scrollTop = 0; } catch (e) {}
    const room = document.querySelector('#rbApp .s4hh-room'), rb = room ? room.getBoundingClientRect().bottom : innerHeight * .45;
    const d = document.createElement('div'); d.className = 's4hh-sh s4hs-sh'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Your house');
    d.style.setProperty('--top', Math.round(Math.max(120, rb)) + 'px');
    d.innerHTML = `<div class="bx"><div class="tb" role="tablist"><button type="button" role="tab" data-tb="cz">Customise</button><button type="button" role="tab" data-tb="rn">Renovation</button><button type="button" class="x" data-x aria-label="Close">×</button></div><div class="bd"></div></div>`;
    app.appendChild(d); SH = d; const prevF = document.activeElement; draw();
    const close = () => { if (!SH) return; SH.remove(); SH = null; document.removeEventListener('keydown', key, true); redraw(null); try { prevF && prevF.focus && prevF.focus(); } catch (e) {} };
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } };
    document.addEventListener('keydown', key, true);
    d.addEventListener('click', ev => {
      const t = ev.target; if (t === d || t.closest('[data-x]')) { close(); return; }
      const tb = t.closest('[data-tb]'); if (tb) { SEL.tab = tb.dataset.tb; SEL.pick = undefined; redraw(null); draw(); return; }
      const gp = t.closest('[data-gp]'); if (gp) { SEL.grp = gp.dataset.gp; SEL.slot = ''; SEL.pick = undefined; redraw(null); draw(); return; }
      const sl = t.closest('.sl [data-sl]'); if (sl) { SEL.slot = sl.dataset.sl; SEL.pick = undefined; redraw(null); draw(); return; }
      const ti = t.closest('[data-it]'); if (ti) { const id = ti.dataset.it || null; SEL.pick = id; redraw({ slot: SEL.slot, id }); draw(); LOG('s4hs_try', { id: id || 'stock', slot: SEL.slot }); return; }
      if (t.closest('[data-buy]')) { const it = SEL.pick ? itemOf(SEL.pick) : null;
        if (!it) { unequip(SEL.slot); redraw(null); draw(); return; }
        const was = state(it), r = buyEquip(it); if (!r || !r.ok) { draw(); toast((r && r.why) || 'Not yet'); return; }
        redraw(still() ? null : { slot: it.slot, id: it.id, fx: 1 }); draw(); toast(was === 'buy' ? it.name + ' · bought and on' : it.name + ' · on'); refreshStrip(); return; }
      const rv = t.closest('[data-reno]'); if (rv) { close(); try { TOPS_S4HOUSE.renovate(); } catch (e) {} }
    });
    try { d.querySelector('[data-tb="' + SEL.tab + '"]').focus(); } catch (e) {}
    LOG('s4hs_open', { tab: SEL.tab }); return d;
  }
  function toast(m) { try { if (window.TOPS_S4HOUSE && TOPS_S4HOUSE.toast) return TOPS_S4HOUSE.toast(m); } catch (e) {} }
  function refreshStrip() { /* the money in the header follows the bank (no re-render: the sheet stays open) */ try { const bk = $id('rbBank'), i = bk && bk.querySelector('i'); if (bk) { bk.textContent = money(Math.floor(career().bank || 0)); if (i) bk.prepend(i); } } catch (e) {} }

  window.TOPS_HSLOT = { equipped: slot => { try { const id = hs().equipped[slot]; return id && itemOf(id) ? id : null; } catch (e) { return null; } }, layers, open, close: () => { if (SH) SH.querySelector('[data-x]').click(); }, slotsFor, catalogue, state, buyEquip, GROUPS, _sel: SEL, HAVE };
})();
