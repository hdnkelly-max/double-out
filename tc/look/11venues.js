/* TOPS LOOK · 11 venues. Every screen that still asks for an old painted room (s3/plates/<key>_walk|oche.webp: level loading, walk-on backplate, promo blocks)
   gets the Blender room of the same name when it is in the build. The match itself is drawn by 10light.js from the same files. Off: ?look=0. */
(function () {
  if (!window.TOPS_LOOK) return;
  const F = new Set(window.TOPS_LOOK_FILES || []), old = window.TOPS_MBP || (p => String(p));
  window.TOPS_MBP = p => { p = String(p); const m = p.match(/s3\/plates\/(?:mb\/)?((?:pub|club|opens|dpnz|tt|tc|palace)_(?:walk|oche))\.webp/); return m && F.has('venues/' + m[1] + '.webp') ? p.replace(m[0], 's4/look/venues/' + m[1] + '.webp') : old(p); };
})();
