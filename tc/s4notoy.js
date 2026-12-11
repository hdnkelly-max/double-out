/* S4 NO TOY (Hayden 12 Dec: only Tripo-model characters appear anywhere; no toy/vinyl/old-style character art). Default ON.
   ONE module, ONE kill switch: ?oldart=1 restores the old art (sticky per tab, sessionStorage tops_oldart), ?oldart=0 goes back to the new.
   The module installs a flag and a few CSS rules; each exposure site asks TOPS_NOTOY.on() at the moment it draws (so the flag is read late,
   after every other layer has loaded). If this file is missing every site falls back to the old behaviour (window.TOPS_NOTOY undefined).
   LOAD ORDER: build.js puts this token right after the body, before every layer that draws: the title is drawn mid-load (s4set1's 500 ms tick fires
   between scripts), so a flag defined at the end of the page let the toy fan and th_local be fetched first.
   Sites (the S list of audit-old-style-characters-12dec):
     1 title tiles  tc/s4set1.js title() + online() ; the Run fan is not built, Play a mate and the Run tile get a people-free plate (CSS here)
     2 Big Stage    tc/bigstage.js: crowd atlases and the MC are not loaded or drawn; plates, lights, banners and the caption stay
     3 Circuit tab  rb/s4hub.js art(): venue_t*.jpg plates (people-free) instead of the tn_t* back-view toy figure
     4 pub loss     tc/s4set2.js reshapeResult + tc/s4first.js: no result_loss.jpg (first-match loss uses venue_t0)
     5 3D crowd     game4.js makeCrowd(): no sprite crowd, no primitive crowd (the venue stays lit and seated, nobody in it)
     6 house moment tc/s4cheeky.js: hm_telly and the Boys' Trip crew fallback are never used; a moment without art is the written gag with its icon
     7 venue extras game4.js addExtra(): returns null (it built the leonard toy from a null name)
   Not here: trading-card art, the Helicopter (default off), s3Rigged else-branch (wk-wave2 / wk-faces own it), tc/s4cast.js. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the default; ?oldart=1 / ?oldart=0 in the page override it for a test (sticky per tab)
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('oldart'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_oldart', q); } catch (e) {} return q === '0'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_oldart'); if (s === '1' || s === '0') return s === '0'; } catch (e) {} return DEFAULT_ON; };
  let ON = readFlag();
  const on = () => ON;
  // plates used where a toy picture was (only the ALLOW list below: each was viewed full size)
  /* ALLOWLIST of images reviewed full size and found people-free: venue_t0..t3, walkon_pub, walkway_palace, stage_palace, w_win_t0. NOT clean (seated people or crowd heads): bg_pub, pub_walk, bg_stage, venue_t4..t6, th_backroom. */
  const PLATE = { mate: 's3/assets/rb/venue_t0.jpg', run: 's3/assets/rb/venue_t2.jpg', band: 's3/assets/rb/venue_t0.jpg', loss: 's3/assets/rb/venue_t0.jpg', ladder: i => 'assets/rb/venue_t' + Math.max(0, Math.min(3, i | 0)) + '.jpg' };
  const ALLOW = ['s3/assets/rb/venue_t0.jpg', 's3/assets/rb/venue_t1.jpg', 's3/assets/rb/venue_t2.jpg', 's3/assets/rb/venue_t3.jpg', 's3/s4stage/art/walkon_pub.webp', 's3/s4stage/art/walkway_palace.webp', 's3/s4stage/art/stage_palace.webp', 's3/assets/rb/w_win_t0.jpg'];
  const CSS = 'html.s4nt #rbApp #s4Hm .pc.ic{background:linear-gradient(180deg,#1b1d23,#0d0e11);color:#f2f2f2;border:1px solid #2b2d34;box-shadow:0 18px 44px rgba(0,0,0,.6),0 0 0 1px rgba(225,38,45,.25)}'
    + 'html.s4nt #rbApp #s4Hm .pc.ic .ph.ic{background:radial-gradient(60% 80% at 50% 45%,rgba(225,38,45,.34),rgba(10,11,14,.96)),repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 7px,transparent 7px 14px);border-bottom:3px solid #e1262d;border-radius:6px 6px 2px 2px}'
    + 'html.s4nt #rbApp #s4Hm .pc.ic .k{color:#ff5a62}html.s4nt #rbApp #s4Hm .pc.ic .go{background:#e1262d}'
    + 'html.s4nt #title.s4r .s4r-fan{display:none!important}'
    + 'html.s4nt #title.s4r .s4r-mmMate{background-image:url(' + PLATE.mate + ')!important}'
    + 'html.s4nt #title.s4r .s4r-mmRun{background-image:url(' + PLATE.run + ')!important}';
  function paint() { try { const h = root.document && root.document.documentElement; if (h) h.classList.toggle('s4nt', ON); } catch (e) {} }
  function ui() { if (typeof document === 'undefined') return; const st = document.createElement('style'); st.id = 's4ntCss'; st.textContent = CSS; document.head.appendChild(st); paint(); }
  const API = { DEFAULT_ON, PLATE, ALLOW, on, setOn: v => { ON = !!v; paint(); return ON; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_NOTOY = API;
  if (document.head) ui(); else document.addEventListener('DOMContentLoaded', ui);
})(typeof window !== 'undefined' ? window : this);
