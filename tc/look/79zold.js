/* TOPS LOOK · 79 old pictures: the last net. Sheets and cards written before the look still name the painted rooms and toy people of Seasons 2 to 4 (s3/plates, assets/rb, assets/ui,
   img). Whatever puts one on a menu, it is swapped for the new picture of the same thing before it is painted. Only when the new file is in the build. Not during a match: the match
   has its own (10light, 11venues). TOPS_OLDART.to(url) answers with the new path, or '' when there is none. Off: ?look=0. */
(function () {
  if (!window.TOPS_LOOK || !window.TOPS_ART) return;
  const K = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'], room = i => 'venues/' + K[Math.max(0, Math.min(6, +i || 0))] + '_card.webp';
  const T = [
    [/plates\/(?:mb\/)?(pub|club|opens|dpnz|tt|tc|palace)_(walk|oche)\.webp/, m => 'venues/' + m[1] + '_' + m[2] + '.webp'],
    [/assets\/rb\/(?:venue_t|tn_t|w_win_t|w_loss_t)(\d)f?\.(?:jpg|webp)/, m => room(m[1])], [/(?:^|\/)img\/v(\d)\.jpg/, m => room(m[1])],
    [/assets\/ui\/(?:bg_pub|th_local)\.webp|assets\/rb\/result_loss\.jpg/, () => room(0)], [/assets\/ui\/bg_club\.webp/, () => room(1)], [/assets\/ui\/bg_stage\.webp|assets\/rb\/result_win\.jpg|cards\/exh_poster\.webp/, () => room(6)],
    [/assets\/ui\/th_practice\.webp/, () => 'title/tile_practice.webp'], [/assets\/ui\/th_backroom\.webp|assets\/rb\/backroom\.jpg/, () => 'title/tile_mate.webp'],
    [/img\/(?:menu(?:_\d)?|splash)\.jpg/, () => 'title/kauri_tall.webp'], [/assets\/rb\/(?:t_arena|t_hero)\.webp|title_tunnel\.webp/, () => 'title/palace_tall.webp'],
    [/assets\/ui\/ic_gear_(board|coach|case)\.webp/, m => 'props/gear/' + m[1] + '.webp'], [/cheeky\/hm_(\w+)\.webp/, m => 'rest/mom_' + m[1] + '.webp'], [/assets\/rb\/w_rw_cash\.jpg/, () => 'props/misc/cash.webp']
  ];
  const HINT = /assets\/(?:rb|ui|cards\/exh|s4)|plates\/|img\/|title_tunnel/;
  const to = u => { if (!u || !HINT.test(u) || /s4\/look\//.test(u)) return ''; for (const [r, f] of T) { const m = r.exec(u); if (m) return TOPS_ART(f(m)); } return ''; };
  const URL_ = /url\((["']?)([^"')]+)\1\)/g;
  function fix(e) {
    if (e.tagName === 'IMG') { const n = to(e.getAttribute('src')); if (n) e.setAttribute('src', n); return; }
    const s = e.getAttribute && e.getAttribute('style'); if (!s || !HINT.test(s)) return; let hit = 0; const t = s.replace(URL_, (a, q, u) => { const n = to(u); if (!n) return a; hit = 1; return `url(${n})`; }); if (hit) e.setAttribute('style', t); }
  const live = () => { try { return !!S && !S.done; } catch (e) { return false; } };
  const run = n => { if (n.nodeType !== 1) return; fix(n); if (n.firstElementChild) n.querySelectorAll('img,[style*="url("]').forEach(fix); };
  const go = () => { new MutationObserver(L => { if (live()) return; for (const m of L) m.addedNodes.forEach(run); }).observe(document.body, { childList: true, subtree: true }); run(document.body); };
  document.body ? go() : document.addEventListener('DOMContentLoaded', go);
  window.TOPS_OLDART = { to };
})();
