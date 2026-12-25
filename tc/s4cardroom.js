/* TOPS Season 4 · THE CARD ROOM SCREEN (Engine, 6 Dec 2026; Producer: 'the Card Room screen reusing the existing card wall').
   The room behind the arrow in the new homes (?homenew=1, a new home picked): Director's Card Room plate (s4/home/cardroom, shipped as s3/s4home/cardroom
   by tools/house/ship_s4home.js) with your cards in its 4 x 3 wall frames, the binders on the shelf (tap: your collection) and the door (tap: back to
   the house). Boxes are fractions of the plate: [x0,y0,x1,y1] (Director's cardroom.json, embedded here and checked against it by tests/s4-cardroom.js).
   Cards on the wall: your best twelve (rarity, then newest). Nothing here reads or writes the save; the collection screen is the existing binder.
   Item fit-out for this room (tints, glows, sprites from catalogue 2) is a later slice. */
(function (root) {
  'use strict';
  const PW = 1280, PH = 853;
  /*CR-DATA*/ const CR = {
    shed: { frames: [0.336, 0.129, 0.663, 0.547], binders: [0.725, 0.222, 0.953, 0.773], table: [0.280, 0.600, 0.720, 0.830], door: [0.077, 0.196, 0.245, 0.762], floor: [0.0, 0.80, 1.0, 1.0] },
    penthouse: { frames: [0.340, 0.234, 0.600, 0.574], binders: [0.703, 0.210, 0.894, 0.680], table: [0.300, 0.560, 0.700, 0.800], door: [0.094, 0.220, 0.234, 0.680], floor: [0.0, 0.80, 1.0, 1.0] },
    lodge: { frames: [0.328, 0.205, 0.647, 0.563], binders: [0.715, 0.199, 0.963, 0.762], table: [0.248, 0.610, 0.734, 0.862], door: [0.074, 0.307, 0.217, 0.762], floor: [0.0, 0.80, 1.0, 1.0] },
    grid: { cols: 4, rows: 3, cardAspect: 0.72 } }; /*END-CR-DATA*/
  /* v5.9x: the real frames are a uniform grid with gutters, measured from the plate pixels (the json 'frames' box was by eye, so cards sat off-centre). cells = box whose 4 x 3 equal cells centre on the real frames; ch = card height as a fraction of a cell so a card sits inside its frame */
  const CELLS = { penthouse: { box: [.3310, .2305, .6113, .5814], ch: .70 }, lodge: { box: [.3204, .2034, .6542, .5657], ch: .84 }, shed: { box: [.3250, .1228, .6750, .5536], ch: .78 } };
  const RANK = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $id = id => document.getElementById(id);
  const asset = u => { try { return root.TOPS_S3_IMG ? root.TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const pc = v => (v * 100).toFixed(3) + '%';
  /* your best twelve: rarity first, then the one you got last (own is filled in the order you collect) */
  function best(n) {
    try { const t = root.TC_API.st(), D = root.TC_API.D, own = Object.keys(t.own || {}).filter(id => t.own[id] > 0);
      return own.map((id, i) => { const c = D.CARDS.find(x => (x.id || x[0]) === id); const r = c ? (c.rarity || c[4] || 'common') : 'common'; return { id, r, i, n: c ? (c.n || c.name || c[1] || id) : id }; })
        .sort((a, b) => (RANK[b.r] || 1) - (RANK[a.r] || 1) || b.i - a.i).slice(0, n); } catch (e) { return []; } }
  const css = `#rbApp .s4cr{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#0b0c0f;color:#f1f2f4;opacity:0;transition:opacity .16s ease;font-family:inherit}
    #rbApp .s4cr.in{opacity:1}
    #rbApp .s4cr-top{flex:none;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 14px 8px}
    #rbApp .s4cr-back{min-width:44px;min-height:44px;display:inline-flex;align-items:center;gap:6px;padding:0 14px 0 10px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#f1f2f4;font:700 14px/1 inherit}
    #rbApp .s4cr-back svg{width:18px;height:18px}
    #rbApp .s4cr-ti{flex:1;min-width:0}#rbApp .s4cr-ti b{display:block;font:800 17px/1.1 inherit;letter-spacing:.04em}#rbApp .s4cr-ti small{display:block;margin-top:3px;font:600 12px/1.2 inherit;color:#a3a6ad}
    #rbApp .s4cr-view{flex:1;min-height:0;position:relative;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
    #rbApp .s4cr-st{position:relative}
    #rbApp .s4cr-pl{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-drag:none}
    #rbApp .s4cr-fr{position:absolute;display:grid;pointer-events:none}#rbApp .s4cr-c{pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}#rbApp .s4cr-c:focus-visible{outline:3px solid #f1f2f4;outline-offset:2px}
    #rbApp .s4cr-zm{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:max(16px,env(safe-area-inset-top)) 20px max(20px,env(safe-area-inset-bottom));background:rgba(8,9,12,.92);opacity:0;transition:opacity .16s ease}#rbApp .s4cr-zm.in{opacity:1}
    #rbApp .s4cr-zm .cd{flex:0 1 auto;min-height:0;max-height:calc(100% - 150px);aspect-ratio:.72;width:min(78vw,340px);border-radius:10px;background:#2a2c33 center/cover no-repeat;box-shadow:0 10px 30px rgba(0,0,0,.6),0 0 0 2px var(--rc,#8b8f99)}
    #rbApp .s4cr-zm b{font:800 20px/1.15 inherit;text-align:center;letter-spacing:.02em}#rbApp .s4cr-zm em{font:800 12px/1 inherit;font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:var(--rc,#a3a6ad)}
    #rbApp .s4cr-zm button{min-height:44px;padding:0 22px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#f1f2f4;font:700 14px/1 inherit}
    #rbApp .s4cr-ce{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0}
    #rbApp .s4cr-c{height:var(--ch,88%);aspect-ratio:.72;display:block;border-radius:2px;background:#2a2c33 center/cover;box-shadow:0 1px 3px rgba(0,0,0,.6);box-sizing:border-box}
    #rbApp .s4cr-c[data-r="uncommon"]{box-shadow:0 0 0 1px #6fae8a,0 1px 3px rgba(0,0,0,.6)}#rbApp .s4cr-c[data-r="rare"]{box-shadow:0 0 0 1px #b9b4d8,0 1px 3px rgba(0,0,0,.6)}
    #rbApp .s4cr-c[data-r="epic"],#rbApp .s4cr-c[data-r="legendary"]{box-shadow:0 0 0 1px #e9c46a,0 1px 4px rgba(0,0,0,.65)}
    #rbApp .s4cr-hit{position:absolute;display:block;border:0;background:transparent;padding:0;border-radius:6px}
    #rbApp .s4cr-hit:focus-visible,#rbApp .s4cr-back:focus-visible{outline:3px solid #f1f2f4;outline-offset:2px}
    #rbApp .s4cr-hit span{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);padding:5px 10px;border-radius:999px;background:rgba(11,12,15,.82);border:1px solid rgba(255,255,255,.2);font:700 12px/1 inherit;letter-spacing:.05em;white-space:nowrap;pointer-events:none}
    #rbApp .s4cr-bot{flex:none;display:flex;align-items:center;gap:12px;padding:8px 16px max(14px,env(safe-area-inset-bottom));font:600 13px/1.35 inherit;color:#a3a6ad}
    #rbApp .s4cr-bot p{flex:1;margin:0}#rbApp .s4cr-col{min-height:44px;padding:0 16px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#f1f2f4;font:700 14px/1 inherit}#rbApp .s4cr-col:focus-visible{outline:3px solid #f1f2f4;outline-offset:2px}
    @media (prefers-reduced-motion:reduce){#rbApp .s4cr{transition:none}}`;
  function inject() { try { if (document.getElementById('s4crCss')) return; const s = document.createElement('style'); s.id = 's4crCss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); } catch (e) {} }
  let open_ = null;
  /* the stage is the plate sized so the wall of frames fills most of the width (the plate is wider than a phone: drag to look around); it opens centred on the frames */
  const cardsN = d => d.querySelectorAll('.s4cr-c').length;
  function fit(d, id) {
    const v = d.querySelector('.s4cr-view'), st = d.querySelector('.s4cr-st'); if (!v || !st) return; const C = CR[id], vw = v.clientWidth, vh = v.clientHeight; if (!vw || !vh) return;
    const fw = C.frames[2] - C.frames[0]; let W = Math.max(vw * .5, Math.min(vw * .86 / fw, 1500)); const wide = vw / (C.binders[2] - Math.min(C.frames[0], C.door[0]) + .06);   /* a wide screen shows door to binders at once */
    if (wide > W) W = Math.min(wide, vh * PW / PH, 1500); if (W < vw && W * PH / PW > vh) W = vh * PW / PH;
    if (vw >= 900) W = Math.min(vw, vh * PW / PH);   /* a desktop shows the whole room */
    const H = W * PH / PW; st.style.width = W.toFixed(1) + 'px'; st.style.height = H.toFixed(1) + 'px'; st.style.margin = `${Math.max(0, (vh - H) / 2).toFixed(1)}px ${Math.max(0, (vw - W) / 2).toFixed(1)}px`;
    const f = C.frames; v.scrollLeft = Math.max(0, ((f[0] + f[2]) / 2) * W - vw / 2); v.scrollTop = Math.max(0, ((f[1] + f[3]) / 2) * H - vh / 2); }
  const TK = id => root.TOPS_CARD && root.TOPS_CARD.on ? root.TOPS_CARD : null;   /* the real card, frame and all, on the wall */
  function html(id, cards) {
    const C = CR[id], CE = CELLS[id] || { box: C.frames, ch: .88 }, G = CR.grid, f = C.frames, hit = (k, b, label, txt) => `<button type="button" class="s4cr-hit" data-cr="${k}" aria-label="${esc(label)}" style="left:${pc(b[0])};top:${pc(b[1])};width:${pc(b[2] - b[0])};height:${pc(b[3] - b[1])}">${txt ? `<span>${esc(txt)}</span>` : ''}</button>`;
    const cell = i => { const c = cards[i]; return `<span class="s4cr-ce">${c ? `<i class="s4cr-c${TK(c.id) ? ' has-tk' : ''}" data-cr="card" data-card="${esc(c.id)}" data-r="${esc(c.r)}" data-n="${esc(c.n)}" role="button" tabindex="${i ? -1 : 0}" aria-label="${esc(c.n)}, ${esc(c.r)}. Tap to see it" ${TK(c.id) ? '>' + TK(c.id).html(c.id) : `style="background-image:url(${asset('assets/cards/art/' + c.id + '.webp')})">`}</i>` : ''}</span>`; };
    const n = G.cols * G.rows;
    return `<div class="s4cr-top"><button type="button" class="s4cr-back" data-cr="back" aria-label="Back to the house"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>Back</button>
      <div class="s4cr-ti"><b>Card Room</b><small>${cards.length ? cards.length + ' of your best on the wall' : 'Your wall is empty'}</small></div></div>
      <div class="s4cr-view"><div class="s4cr-st"><img class="s4cr-pl" alt="" decoding="async" src="${asset('s3/s4home/cardroom/home_cardroom_' + id + '.webp')}">
        <span class="s4cr-fr" style="--ch:${CE.ch * 100}%;left:${pc(CE.box[0])};top:${pc(CE.box[1])};width:${pc(CE.box[2] - CE.box[0])};height:${pc(CE.box[3] - CE.box[1])};grid-template-columns:repeat(${G.cols},1fr);grid-template-rows:repeat(${G.rows},1fr)">${Array.from({ length: n }, (_, i) => cell(i)).join('')}</span>
        ${hit('binders', C.binders, 'Your binders: open your collection', 'Binders')}${hit('door', C.door, 'The door: back to the house', '')}</div></div>
      <div class="s4cr-bot"><p>${cards.length ? 'Tap a card to see it.' : 'Open packs and win cards to fill the wall.'}</p><button type="button" class="s4cr-col" data-cr="binders">Open your collection</button></div>`;
  }
  const RC = { legendary: '#e9c46a', epic: '#e9c46a', rare: '#b9b4d8', uncommon: '#6fae8a', common: '#a3a6ad' };
  /* tap a card: it opens big with its name and rarity (read only; nothing is saved) */
  function zoom(d, c) { try { const old = d.querySelector('.s4cr-zm'); if (old) old.remove(); const r = c.dataset.r || 'common', z = document.createElement('div'); z.className = 's4cr-zm'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', c.dataset.n || 'Card'); z.style.setProperty('--rc', RC[r] || RC.common);
      z.innerHTML = `<div class="cd"></div><b>${esc(c.dataset.n || '')}</b><em>${esc(r)}</em><button type="button" data-z="x">Close</button>`;
      const tk = TK(c.dataset.card); if (tk) { const cd = z.querySelector('.cd'); cd.classList.add('has-tk'); tk.render(cd, c.dataset.card, 0, { live: true }); z.querySelector('b').hidden = z.querySelector('em').hidden = true; } else z.querySelector('.cd').style.backgroundImage = c.style.backgroundImage;
      const x = () => { z.classList.remove('in'); setTimeout(() => { try { z.remove(); } catch (e) {} }, 170); try { c.focus({ preventScroll: true }); } catch (e) {} };
      z.addEventListener('click', ev => { ev.stopPropagation(); x(); }); z.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); x(); } }, true);
      d.appendChild(z); requestAnimationFrame(() => z.classList.add('in')); try { z.querySelector('button').focus({ preventScroll: true }); } catch (e) {} } catch (e) {} }
  function close(d, prev) { try { d.classList.remove('in'); } catch (e) {} setTimeout(() => { try { d.remove(); } catch (e) {} }, 170); document.removeEventListener('keydown', open_ && open_.key, true); removeEventListener('resize', open_ && open_.rs); open_ = null; try { prev && prev.focus && prev.focus(); } catch (e) {} }
  /* open the Card Room of a new home; returns true when it opened (the caller falls back to the binder otherwise) */
  function open(id) {
    try { if (!CR[id] || open_) return !!open_; const app = $id('rbApp'); if (!app) return false; inject();
      const cards = best(CR.grid.cols * CR.grid.rows), d = document.createElement('div'); d.className = 's4cr'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Card Room'); d.dataset.home = id; d.innerHTML = html(id, cards);
      const prev = document.activeElement; app.appendChild(d);
      const key = ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('s4cr-c') && d.contains(ev.target)) { ev.preventDefault(); zoom(d, ev.target); return; }   /* a card is a button: the keyboard opens it as a tap does */
        if (/^Arrow/.test(ev.key) && ev.target.classList && ev.target.classList.contains('s4cr-c') && d.contains(ev.target)) { const L = [...d.querySelectorAll('.s4cr-c')], i = L.indexOf(ev.target), n = i + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -CR.grid.cols, ArrowDown: CR.grid.cols }[ev.key] || 0);
          ev.preventDefault(); if (n !== i && L[n]) { L[i].tabIndex = -1; L[n].tabIndex = 0; L[n].focus(); } return; }   /* the wall is one stop for Tab; the arrows walk along it, so the binders and the door are never twelve presses away */
        if (ev.key === 'Escape') { if (d.querySelector('.s4cr-zm')) return; ev.preventDefault(); close(d, prev); return; }
        if (ev.key === 'Tab') { const z = d.querySelector('.s4cr-zm'), f = [...(z || d).querySelectorAll(z ? 'button' : 'button,.s4cr-c[tabindex="0"]')].filter(b => b.getClientRects().length);   /* the cards on the wall take the focus too; an open card keeps it */ if (!f.length) return; const i = f.indexOf(document.activeElement);   /* a modal keeps Tab inside it */
          if (i < 0 || (ev.shiftKey && i === 0) || (!ev.shiftKey && i === f.length - 1)) { ev.preventDefault(); f[ev.shiftKey ? f.length - 1 : 0].focus(); } } }, rs = () => fit(d, id);
      open_ = { key, rs }; document.addEventListener('keydown', key, true); addEventListener('resize', rs);
      const pl = d.querySelector('.s4cr-pl'); pl.addEventListener('error', () => { /* the plate did not load: never leave a blank room, go to the collection */ close(d, prev); try { root.TC_API.binder(); } catch (e) {} });
      /* a wall card is also a [data-card] the binder screen wires to open the collection: take the tap first (capture) so it zooms instead */
      d.addEventListener('click', ev => { const c = ev.target.closest && ev.target.closest('.s4cr-c'); if (c && d.contains(c)) { ev.stopPropagation(); ev.preventDefault(); zoom(d, c); } }, true);
      d.addEventListener('click', ev => { const b = ev.target.closest('[data-cr]'); if (!b) return; const k = b.dataset.cr;
        if (k === 'card') zoom(d, b); else if (k === 'back' || k === 'door') close(d, prev); else if (k === 'binders') { close(d, prev); try { root.TC_API.binder(); } catch (e) {} } });
      fit(d, id); requestAnimationFrame(() => { fit(d, id); d.classList.add('in'); }); try { d.querySelector('.s4cr-back').focus({ preventScroll: true }); } catch (e) {}
      return true; } catch (e) { try { console.warn('s4 cardroom', e); } catch (x) {} return false; } }
  root.TOPS_S4CR = { open, best, CR, isOpen: () => !!open_ };
})(typeof window !== 'undefined' ? window : globalThis);
