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
    const n = ups(), now = v.shelfSlots(n), nx = owned ? now : v.shelfSlots(n + 1);
    const w0 = walls[0], sw = w0.w, sh = w0.h, pitch = walls.length > 1 ? Math.abs(walls[1].x - walls[0].x) : sw * 1.1, cx = walls.reduce((a, s) => a + s.x, 0) / walls.length, base = w0.base;
    const COLS = 3, cols = Math.min(COLS, nx), rows = Math.ceil(nx / COLS), rowH = sh + .014, art = ART[prev.id] && ART[prev.id][id];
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
