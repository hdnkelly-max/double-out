/* TOPS LOOK · 72 what pops up over the home: money match, exhibition night, moved up, new look, first night back. Each keeps the game's own words, numbers and buttons;
   the picture is new (TOPS_REST.art) and the people in it are the real ones. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_REST) return; const R = TOPS_REST, esc = R.esc;
  const venue = i => { for (const k of [['pub', '0'], ['club', 'rsa'], ['opens', 'regional'], ['dpnz'], ['tt', 'tasman'], ['tour', 'tc'], ['palace']][i] || []) if (window.TOPS_ART && TOPS_ART.has('venues/' + k + '_card.webp')) return TOPS_ART('venues/' + k + '_card.webp'); return `s3/assets/rb/venue_t${i}.jpg`; };
  const bg = (box, u) => { const b = box.querySelector('.bg'); if (b && u) b.style.backgroundImage = `url(${u})`; };
  const duo = (a, b, cls) => `<div class="lkv ${cls || ''}">${R.face(a, 'hero', 'free a')}${R.face(b, 'hero', 'free b')}</div>`;
  /* the regular who turns up for a money match: someone from the pub, the same man all week */
  const regular = () => { const L = ['Big Mal', 'Shazza', 'Pete Dalton', 'Dave Rudd']; let w = 0; try { w = career().circuit.week | 0; } catch (e) {} return L[w % L.length]; };
  R.on('#s4mm', d => { if (d.dataset.lk) return; d.dataset.lk = 1; d.classList.add('lkp', 'mm'); bg(d, R.art('vs')); const v = d.querySelector('.mmv'), b = d.querySelector('.bg'); b.insertAdjacentHTML('afterend', duo(save.name || 'You', regular())); if (v) v.remove(); R.fill(d); });
  R.on('.tc-poster', d => { setTimeout(() => { if (d.dataset.lk) return; const n = d.querySelector('.s5nm'); if (!n) return; d.dataset.lk = 1; d.classList.add('lkp'); bg(d, R.art('vs') || venue(6)); d.querySelector('.bg').insertAdjacentHTML('afterend', `<div class="lkv one">${R.face(save.name || 'You', 'hero', 'free a')}</div>`);   /* the legend stays a name: no model of ours is him */ R.fill(d); }, 0); });
  /* the promotion page is look-moments' (tc/look/60moments.js: the new venue on its base); this older dressing is only for a build without it */
  if (!window.TOPS_MO) R.on('#s3Sheet.s3-promo', d => { setTimeout(() => { if (d.dataset.lk || !d.classList.contains('s5promo')) return; d.dataset.lk = 1; d.classList.add('lkp', 'lkp-up'); let l = 0; try { l = career().circuit.level | 0; } catch (e) {} bg(d, venue(l)); d.querySelector('.bg').insertAdjacentHTML('afterend', `<div class="lkv one">${R.face(save.name || 'You', 'win', 'free a')}</div>`); R.fill(d); }, 0); });
  /* the 'New look' card was about the last redesign: season 5 opens with its own (tc/look/65season.js) */
  R.on('#s3V3New', d => { try { save.v3NewLook = 1; } catch (e) {} const b = d.querySelector('.s3-v3nlgo'); if (b) b.click(); if (d.isConnected) d.remove(); });
  R.on('.s4l-first', d => { const u = R.art('wall'), b = d.querySelector('.bg'), p = d.querySelector('.plaque'); d.classList.add('lkn'); if (u && b) b.style.backgroundImage = `url(${u})`; if (p) { const h = p.querySelector('.hd'); if (h) h.outerHTML = `<span class="lkfr gold">${R.face(save.name || 'You', 'bust')}<i style="background-image:url(${R.art('frame_gold')})"></i></span>`; R.fill(d); } });
})();
