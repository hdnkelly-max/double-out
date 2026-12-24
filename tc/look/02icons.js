/* TOPS LOOK · 02 icons and art lookups. One drawing style: 24 px grid, 1.75 stroke, round ends, no fills except a dot.
     TOPS_ICON('shop')            -> '<svg class="lk-ic">…</svg>'   (add a class: TOPS_ICON('lock', 'my-class'))
     TOPS_ART('venues/3_card.webp', fallbackUrl) -> 's4/look/venues/3_card.webp' when that file is in the build, else the fallback ('' if none) */
(function () {
  if (!window.TOPS_LOOK) return;
  const P = {
    home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    circuit: '<path d="M4 20h4v-4h4v-4h4V8h4"/><path d="M15 4h5v5"/>',
    mate: '<circle cx="9" cy="8.5" r="3.25"/><path d="M3.5 19c.3-3.3 2.5-5 5.500-5s5.200 1.700 5.500 5"/><path d="M15.500 5.700a3 3 0 0 1 0 5.600M17.300 14.400c1.900.7 3 2.300 3.200 4.600"/>',
    shop: '<path d="M3 21l8.500-8.500"/><path d="M11 10l3 3 3.500-3.500-3-3z"/><path d="M14.500 6.500 16 3l2 2 3 1-3.500 3.500"/>',
    locker: '<path d="M8.500 4 4 6.500l1.700 4L8 9.500V20h8V9.500l2.300 1 1.700-4L15.500 4c-.6 1.500-1.900 2.300-3.500 2.300S9.100 5.500 8.500 4z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>', back: '<path d="M14.500 5 7.500 12l7 7"/>', next: '<path d="M9.500 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', down: '<path d="M5 9l7 7 7-7"/>',
    lock: '<rect x="5.500" y="11" width="13" height="9" rx="1.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', check: '<path d="M5 12.500 10 17.500 19.500 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    money: '<circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.200c-.5-1-1.500-1.500-2.800-1.500-1.700 0-2.900.8-2.900 2.100 0 3 5.900 1.400 5.900 4.400 0 1.300-1.300 2.100-3 2.100-1.500 0-2.600-.6-3-1.700M12 6v12"/>',
    calendar: '<rect x="4" y="5.500" width="16" height="14.500" rx="1.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.500H4.500c0 2.700 1.300 4.300 3.700 4.700M16 5.500h3.500c0 2.700-1.300 4.300-3.700 4.700M12 13v4M8.500 20h7M10 17h4"/>',
    cards: '<rect x="8.500" y="4" width="11" height="15" rx="1.500"/><path d="M8.500 7 4.500 8.200 7.700 20l5-1"/>', board: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle class="f" cx="12" cy="12" r="1.400"/>',
    star: '<path d="m12 4 2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z"/>', news: '<path d="M4.500 5h12v14h-11a1 1 0 0 1-1-1z"/><path d="M16.500 9h3v8.500a1.500 1.500 0 0 1-3 0M7.500 8.500h6v3.500h-6zM7.500 15h6"/>',
    ticket: '<path d="M4 7h16v3.500a1.500 1.500 0 0 0 0 3V17H4v-3.500a1.500 1.500 0 0 0 0-3z"/><path d="M14.500 7v1.500M14.500 11.300v1.400M14.500 15.500V17"/>',
    rivals: '<path d="M4 20 15 9M13.500 7.500l3 3L20 7l-3-3z"/><path d="M20 20 9 9M10.500 7.500l-3 3L4 7l3-3z"/>',
    flight: '<path d="M4 20 14 10"/><path d="M14 10V5.500L17 3l1 3 3 1-2.500 3z"/>', shaft: '<path d="M5 19 19 5"/><path d="m9 13 2 2M12 10l2 2"/>', point: '<path d="m4 20 8-8"/><path d="m11 10 3 3 5.500-5.500-3-3z"/>', gear: '<rect x="4" y="8" width="16" height="11" rx="1.500"/><path d="M9 8V5.500h6V8M4 13h16M12 12v2.500"/>',
    sound: '<path d="M4.500 9.500v5h3.500l4 3.500V6L8 9.500z"/><path d="M15.500 9.500a3.500 3.500 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>', mute: '<path d="M4.500 9.500v5h3.500l4 3.500V6L8 9.500z"/><path d="m16 10 4 4M20 10l-4 4"/>',
    mic: '<rect x="9.500" y="3.500" width="5" height="10" rx="2.500"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500v3"/>', play: '<path d="M8 5.500 18.500 12 8 18.500z"/>', cloud: '<path d="M7 18.500h10a3.700 3.700 0 0 0 .4-7.400 5.600 5.600 0 0 0-10.700 1.300A3.100 3.100 0 0 0 7 18.500z"/>',
    user: '<circle cx="12" cy="8.500" r="3.750"/><path d="M4.500 20c.5-3.700 3.300-5.700 7.500-5.700s7 2 7.500 5.700"/>', edit: '<path d="m4.500 19.500 1-4L16 5l3 3L8.500 18.500z"/><path d="m14 7 3 3"/>', travel: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.250"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', fall: '<path d="M12 5v14M6 13l6 6 6-6"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', bolt: '<path d="M13 3 5.500 13.500H12L11 21l7.500-10.500H12z"/>', gift: '<path d="M4.500 11h15v9h-15zM3.500 7.500h17V11h-17zM12 7.500V20M12 7.500c-4 0-5-1-5-2.300C7 3 11 3 12 7.500c1-4.500 5-4.500 5-2.300 0 1.300-1 2.300-5 2.300z"/>',
    info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5"/><circle class="f" cx="12" cy="8" r="1.100"/>', medal: '<circle cx="12" cy="15" r="5"/><path d="M9 10.500 6 4h4l2 4 2-4h4l-3 6.500"/>', deal: '<path d="M5 4h14v16H5z"/><path d="M8.500 8.500h7M8.500 12h7M8.500 16c1.500-1.500 2.500 1 4 0s1.500-.500 3-.500"/>', share: '<path d="M12 15V4M8 7.500 12 4l4 3.500M5 13v7h14v-7"/>'
  };
  window.TOPS_ICON = (n, cls) => `<svg class="lk-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.board}</svg>`;
  window.TOPS_ICON.names = Object.keys(P);
  const F = new Set(window.TOPS_LOOK_FILES || []);
  window.TOPS_ART = (p, fb) => { if (!F.has(p)) return fb || ''; const u = 's4/look/' + p, h = (window.TOPS_S3V || {})[u]; return h ? u + '?v=' + h : u; };
  window.TOPS_ART.has = p => F.has(p);
  /* canvas text (board numbers, name plates, shirts) draws once: ask for its faces now, so they are in before the first draw */
  try { for (const f of ['700 20px "Barlow Condensed"', '500 20px "Barlow Condensed"', '800 20px "Saira Condensed"', '400 20px "Bebas Neue"', '700 20px Arial', '600 20px Barlow', '700 20px Barlow', '600 20px Inter', '700 20px Inter', '700 20px Manrope', '400 20px Impact']) document.fonts.load(f).catch(() => {}); } catch (e) {}
})();
