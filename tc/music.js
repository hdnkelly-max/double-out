// Music (Engine): the menus play the venue's own track. Six original tracks, one per venue, made in code (tools/music/gen.py,
// ours outright): your Circuit level's venue first, then the other five in a fresh shuffle, round and round. Replaces Lee's
// two-track menu loop (v09 stands down while TOPS_MUSIC is set). On for everyone; its own switch is tops_music ('0' = off:
// ?music=0 on a device brings the old loop back there, ?music=1 turns this back on).
// Streamed through one <audio> element (nothing decoded into memory), only on menus, fading in and out exactly like the old loop.
// Nothing here runs during a match: it fades out when a match starts and its 150 ms check does nothing in a match.
// Anything else that plays music (a walk-on preview) sets window.TOPS_MUSIC_HOLD while it does, and this fades out for it.
(function () {
  'use strict';
  const on = (() => { try { const q = new URLSearchParams(location.search).get('music'); if (q === '1' || q === '0') localStorage.setItem('tops_music', q); return localStorage.getItem('tops_music') !== '0'; } catch (e) { return true; } })();
  if (!on) return;
  window.TOPS_MUSIC = true;
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };
  // hook: where the track's big section starts (s), for anything that wants the best 10 seconds of it
  const TRACKS = {
    pub: { n: 'The Kauri Arms', file: 'pub', hook: 10 },
    club: { n: 'Club night', file: 'club', hook: 27.7 },
    opens: { n: 'The Opens', file: 'opens', hook: 30 },
    dpnz: { n: 'DPNZ Tour', file: 'dpnz', hook: 63 },
    tt: { n: 'Trans-Tasman', file: 'tt', hook: 25.7 },
    palace: { n: 'The Palace', file: 'palace', hook: 30 }
  };
  const BY_LEVEL = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tt', 'palace'];
  const url = k => { const p = 's3/music/' + TRACKS[k].file + '.mp3', h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  const level = () => { try { const k = window.TOPS_S3 && TOPS_S3._circ && TOPS_S3._circ(); if (k && k.level != null) return k.level | 0; } catch (e) {} try { const c = career(); return c ? (c.tier | 0) : 0; } catch (e) { return 0; } };
  const venue = () => BY_LEVEL[Math.max(0, Math.min(6, level()))];
  // your venue first, then the others in a fresh shuffle each time round
  function playlist() { const first = venue(), rest = Object.keys(TRACKS).filter(k => k !== first); for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; } return [first, ...rest]; }

  const MP = { el: null, list: [], i: 0, vol: 0, armed: false, venueAt: null, errs: 0 };
  const MAXV = .32;   // the old loop's level
  function el() {
    if (MP.el) return MP.el; const a = MP.el = new Audio(); a.preload = 'none'; a.volume = 0;
    a.onended = () => next();
    a.onplaying = () => { MP.errs = 0; };
    // a track that won't load: try the next one; after six in a row (offline) stay quiet until the next tap
    a.onerror = () => { if (++MP.errs < 6) setTimeout(next, 3000); else { MP.armed = false; MP.errs = 0; MP.venueAt = null; } };
    return a;
  }
  function next() { if (!MP.list.length || MP.i >= MP.list.length - 1) { MP.list = playlist(); MP.i = 0; } else MP.i++; const a = el(); a.src = url(MP.list[MP.i]); a.currentTime = 0; if (onMenu()) a.play().catch(() => {}); LOG('music_track', { track: MP.list[MP.i] }); }
  function onMenu() { try { const inMatch = typeof S !== 'undefined' && S && !S.done; return !inMatch && AU.on && !document.hidden && !window.__walkOut && !window.TOPS_MUSIC_HOLD && !document.body.classList.contains('s4-cer'); } catch (e) { return false; } }
  // a tap starts it inside the tap (iOS only lets a media element play later if a tap started it once)
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => { MP.armed = true; try { if (onMenu()) { const a = el(); if (!a.src || MP.venueAt !== venue()) { MP.venueAt = venue(); MP.list = []; MP.i = 0; next(); } else if (a.paused) a.play().catch(() => {}); } } catch (x) {} }, { passive: true }));
  setInterval(() => {
    try {
      if (!MP.armed) return; const want = onMenu(), a = el();
      // a promotion or a new career: that venue's track starts at the next menu
      if (want && MP.venueAt !== venue()) { MP.venueAt = venue(); MP.list = []; MP.i = 0; next(); }
      if (want && a.paused && a.src) a.play().catch(() => {});
      MP.vol += want ? .04 : -.08; MP.vol = Math.max(0, Math.min(MAXV, MP.vol)); a.volume = MP.vol; if (!want && MP.vol <= 0 && !a.paused) a.pause();
    } catch (e) {}
  }, 150);

  window.TOPS_MUSIC_API = { TRACKS, venue, playlist, url, _el: el, state: () => ({ track: MP.list[MP.i] || null, vol: +MP.vol.toFixed(2), src: MP.el && MP.el.src, paused: !MP.el || MP.el.paused, list: MP.list.slice() }) };
})();
