/* S4 HOUSE HUB (Producer 30 Nov 10:06, Hayden's playtest: the street felt disconnected; he loves the house and upgrading it; ChatGPT launch
   spec 9.1). Behind ?s4=1. The landing is your house: one fixed picture of the room (pre-rendered plate, no real-time 3D), your player's
   still in it, four labelled hotspots, and tonight's match one tap away.
   1 Home tab (the first tab): the room (~45-50% of the screen) and the Tonight card (always above the fold at 360 x 640: the room shrinks first).
     Tonight: PLAY TONIGHT · $entry, 'Bank after entry: $x'. One tap books tonight's event (the Circuit's own booking and payment) and plays
     it (the game's own Play next: the walk-on); the button disables on the tap; a confirm sheet only when the entry is over half the bank.
     Once booked it reads PLAY MATCH / CONTINUE EVENT. 'Change event' opens the Circuit (your Phone).
   2 Hotspots: Phone (the Circuit, with a My Phone header, shortcuts and at most one message from something real that happened), Dartboard
     (Practice), Trophy shelf (your real trophies drawn in; the cabinet), Card wall (3-6 of your cards; the binder).
   3 Renovate: the same plot in 7 stages (Director's 7 tiers, Career's home-ladder prices and rules, tc/home.js buyHome: the tour reserve
     stays). RENOVATE with progress to the next stage, a confirm sheet (now, next, cost, bank, bank after), a short before/after reveal.
     Trophies and cards carry over. No gameplay bonus (nothing here is read by a throw).
   4 Inside / Outside (the stage's exterior render). Bottom nav: Home, Phone, Money, Shop, Locker. The street is behind ?town=1.
   Perf: one plate (the current stage only, ~120-210 KB), HTML hotspots; card art loads after the room; the hub is hidden in a match. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();   /* Career's launch build decides (TOPS_LAUNCH.s4) */
  const UI = window.TOPS_S3UI; if (!FLAG || !UI || !window.TOPS_HOME) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-NZ');
  const asset = u => { try { return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const LOG = (k, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(k, d || {}); } catch (e) {} };
  const H = window.TOPS_HOME, CI = () => window.TOPS_CIRCUIT, K = () => { try { const c = career(); return c && c.circuit; } catch (e) { return null; } };
  const STAGE = ['Run-down Shack', 'Fresh Coat', 'The Do-Up', 'The Makeover', 'The Extension', 'The Showhome', 'The Mansion'];   // Experience 30 Nov (ChatGPT 9.1): each named for what its picture shows
  /* where each object's marker sits on a stage's plate (normalised to the source art: x, y in 0..1; glow = halo size in px), and where the
     game draws your cards and trophies ('at'). Each plate ships its own home_int_<id>.hot.json next to it (s3/town/art/home), so Director's
     new interiors bring their own. The room maps them through the picture's cover crop, so they don't drift on short phones.
     These are the same numbers, for the first paint before the file loads. */
  const HOT = {"shack":{"board":{"x":0.355,"y":0.23,"c":[0.435,0.33],"gr":[0.069,0.108],"box":[0.375,0.24,0.495,0.42]},"cards":{"x":0.67,"y":0.16,"c":[0.61,0.235],"gr":[0.069,0.09],"box":[0.55,0.16,0.67,0.31],"at":[0.61,0.235]},"shelf":{"x":0.645,"y":0.39,"c":[0.735,0.34],"gr":[0.103,0.06],"box":[0.645,0.29,0.825,0.39],"at":[0.735,0.34]},"phone":{"x":0.29,"y":0.54,"c":[0.255,0.565],"gr":[0.05,0.045],"box":[0.22,0.54,0.29,0.59]}},"flat":{"board":{"x":0.35,"y":0.225,"c":[0.43,0.328],"gr":[0.069,0.111],"box":[0.37,0.235,0.49,0.42]},"cards":{"x":0.635,"y":0.15,"c":[0.582,0.235],"gr":[0.06,0.102],"box":[0.53,0.15,0.635,0.32],"at":[0.582,0.235]},"shelf":{"x":0.63,"y":0.39,"c":[0.72,0.33],"gr":[0.103,0.072],"box":[0.63,0.27,0.81,0.39],"at":[0.72,0.33]},"phone":{"x":0.265,"y":0.54,"c":[0.248,0.57],"gr":[0.03,0.051],"box":[0.23,0.54,0.265,0.6]}},"villa":{"board":{"x":0.355,"y":0.23,"c":[0.428,0.325],"gr":[0.06,0.102],"box":[0.375,0.24,0.48,0.41]},"cards":{"x":0.64,"y":0.15,"c":[0.59,0.235],"gr":[0.058,0.102],"box":[0.54,0.15,0.64,0.32],"at":[0.59,0.235]},"shelf":{"x":0.63,"y":0.39,"c":[0.74,0.32],"gr":[0.126,0.084],"box":[0.63,0.25,0.85,0.39],"at":[0.74,0.32]},"phone":{"x":0.26,"y":0.54,"c":[0.248,0.57],"gr":[0.024,0.051],"box":[0.235,0.54,0.26,0.6]}},"bungalow":{"board":{"x":0.355,"y":0.235,"c":[0.43,0.328],"gr":[0.063,0.099],"box":[0.375,0.245,0.485,0.41]},"cards":{"x":0.64,"y":0.17,"c":[0.595,0.285],"gr":[0.052,0.138],"box":[0.55,0.17,0.64,0.4],"at":[0.595,0.285]},"shelf":{"x":0.655,"y":0.38,"c":[0.752,0.315],"gr":[0.112,0.078],"box":[0.655,0.25,0.85,0.38],"at":[0.752,0.315]},"phone":{"x":0.26,"y":0.54,"c":[0.248,0.572],"gr":[0.024,0.054],"box":[0.235,0.54,0.26,0.605]}},"lifestyle":{"board":{"x":0.355,"y":0.24,"c":[0.43,0.33],"gr":[0.063,0.096],"box":[0.375,0.25,0.485,0.41]},"cards":{"x":0.67,"y":0.22,"c":[0.61,0.315],"gr":[0.069,0.114],"box":[0.55,0.22,0.67,0.41],"at":[0.61,0.315]},"shelf":{"x":0.685,"y":0.39,"c":[0.818,0.315],"gr":[0.152,0.09],"box":[0.685,0.24,0.95,0.39],"at":[0.772,0.315]},"phone":{"x":0.26,"y":0.54,"c":[0.245,0.575],"gr":[0.027,0.057],"box":[0.23,0.54,0.26,0.61]}},"beach":{"board":{"x":0.355,"y":0.235,"c":[0.43,0.33],"gr":[0.063,0.102],"box":[0.375,0.245,0.485,0.415]},"cards":{"x":0.67,"y":0.22,"c":[0.61,0.315],"gr":[0.069,0.114],"box":[0.55,0.22,0.67,0.41],"at":[0.61,0.315]},"shelf":{"x":0.685,"y":0.4,"c":[0.83,0.325],"gr":[0.167,0.09],"box":[0.685,0.25,0.975,0.4],"at":[0.772,0.325]},"phone":{"x":0.26,"y":0.54,"c":[0.245,0.575],"gr":[0.027,0.057],"box":[0.23,0.54,0.26,0.61]}},"mansion":{"board":{"x":0.34,"y":0.24,"c":[0.415,0.335],"gr":[0.063,0.102],"box":[0.36,0.25,0.47,0.42]},"cards":{"x":0.68,"y":0.21,"c":[0.605,0.31],"gr":[0.086,0.12],"box":[0.53,0.21,0.68,0.41],"at":[0.605,0.31]},"shelf":{"x":0.7,"y":0.4,"c":[0.842,0.325],"gr":[0.164,0.09],"box":[0.7,0.25,0.985,0.4],"at":[0.78,0.325]},"phone":{"x":0.25,"y":0.54,"c":[0.235,0.575],"gr":[0.027,0.057],"box":[0.22,0.54,0.25,0.61]}}};

  /* NEW HOMES (Hayden 5 Dec, doc 101): Tui shed, Penthouse, Lodge. ON by default since 6 Dec (sticky opt-out in localStorage tops_homenew: ?homenew=0 turns it off on this device, ?homenew=1 back on).
     A pick (career().home.alt, tc/home.js setAlt) of which painted room the hub draws: the Shack-to-Mansion ladder, prices, repairs and kit stay as they are
     and show whenever no new home is picked. The room has no kit layers (its plate is the finished room); markers, the 3x2 card frames, the trophy spot
     and the Card Room arrow all come from per-home anchors measured on the plate (s3/town/art/home/home_new.json; the same numbers inline here for the
     first paint). Generated by tools/town/home_new.py. */
  const NH_FLAG = (() => { try { const q = new URLSearchParams(location.search).get('homenew'); if (q === '1' || q === '0') localStorage.setItem('tops_homenew', q); return localStorage.getItem('tops_homenew') !== '0'; } catch (e) { return true; } })();   /* ON by default (Hayden 6 Dec); ?homenew=0 turns it off on this device and sticks, ?homenew=1 turns it back on */
  const NH = {"penthouse":{"board":{"x":0.33,"y":0.33,"c":[0.4113,0.4328],"gr":[0.0738,0.1098],"box":[0.35,0.34,0.473,0.523]},"cards":{"x":0.6159,"y":0.3369,"c":[0.5547,0.4179],"gr":[0.0734,0.0973],"box":[0.4935,0.3369,0.6159,0.499],"at":[0.5547,0.4179]},"shelf":{"x":0.64,"y":0.4613,"c":[0.7587,0.4613],"gr":[0.1244,0.296],"box":[0.655,0.2147,0.8624,0.708],"at":[0.7587,0.4613]},"phone":{"x":0.26,"y":0.4,"c":[0.2425,0.425],"gr":[0.021,0.03],"box":[0.225,0.4,0.26,0.45]}},"shed":{"board":{"x":0.329,"y":0.226,"c":[0.4186,0.286],"gr":[0.0828,0.132],"box":[0.349,0.176,0.487,0.396]},"cards":{"x":0.6764,"y":0.1367,"c":[0.5977,0.2276],"gr":[0.0945,0.109],"box":[0.5189,0.1367,0.6764,0.3184],"at":[0.5977,0.2276]},"shelf":{"x":0.6873,"y":0.476,"c":[0.8225,0.476],"gr":[0.1442,0.2837],"box":[0.7023,0.2396,0.9427,0.7124],"at":[0.8225,0.476]},"phone":{"x":0.293,"y":0.463,"c":[0.2735,0.4825],"gr":[0.0234,0.0234],"box":[0.254,0.463,0.293,0.502]}},"lodge":{"board":{"x":0.337,"y":0.285,"c":[0.423,0.398],"gr":[0.0798,0.123],"box":[0.357,0.295,0.49,0.5]},"cards":{"x":0.6289,"y":0.3037,"c":[0.569,0.3926],"gr":[0.0719,0.1066],"box":[0.5091,0.3037,0.6289,0.4814],"at":[0.569,0.3926]},"shelf":{"x":0.6425,"y":0.4603,"c":[0.7601,0.4603],"gr":[0.1231,0.2756],"box":[0.6575,0.2306,0.8626,0.69],"at":[0.7601,0.4603]},"phone":{"x":0.23,"y":0.445,"c":[0.2075,0.46],"gr":[0.027,0.018],"box":[0.185,0.445,0.23,0.475]}}}, NH_CR = {"penthouse":[0.1351,0.383,0.21],"shed":[0.1113,0.3516,0.063],"lodge":[0.109,0.4133,0.165]}, NH_FO = {"penthouse":[0.23,0.845],"shed":[0.339,0.9427],"lodge":[0.255,0.8626]}, NH_FG = {"penthouse":{"x":0.55,"h":0.4,"feet_y":0.945,"box":[0.49,0.545,0.61,0.945]},"shed":{"x":0.55,"h":0.4,"feet_y":0.945,"box":[0.49,0.545,0.61,0.945]},"lodge":{"x":0.55,"h":0.4,"feet_y":0.945,"box":[0.49,0.545,0.61,0.945]}}, NH_TZ = {"penthouse":{"zone":[0.655,0.2147,0.8624,0.708],"boxes":{"inner":[0.6562,0.2139,0.8633,0.6709],"panes":[[0.6562,0.8633]],"rows":[{"top":0.2139,"base":0.3271},{"top":0.3381,"base":0.4385},{"top":0.4495,"base":0.5508},{"top":0.5618,"base":0.6709}],"wall":[{"x":[0.22,0.385],"top":0.5,"base":0.5781}]},"slots":[{"k":"cab","row":0,"pane":0,"x":0.7045,"base":0.3261,"w":0.053,"h":0.1064,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.7598,"base":0.3261,"w":0.053,"h":0.1064,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.815,"base":0.3261,"w":0.053,"h":0.1064,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.7045,"base":0.4375,"w":0.053,"h":0.0944,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.7598,"base":0.4375,"w":0.053,"h":0.0944,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.815,"base":0.4375,"w":0.053,"h":0.0944,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.7045,"base":0.5498,"w":0.053,"h":0.0952,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.7598,"base":0.5498,"w":0.053,"h":0.0952,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.815,"base":0.5498,"w":0.053,"h":0.0952,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.7045,"base":0.6699,"w":0.053,"h":0.1026,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.7598,"base":0.6699,"w":0.053,"h":0.1026,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.815,"base":0.6699,"w":0.053,"h":0.1026,"cls":"standard"},{"k":"wall","row":0,"x":0.2585,"base":0.5771,"w":0.0422,"h":0.0734,"cls":"premier"},{"k":"wall","row":0,"x":0.3025,"base":0.5771,"w":0.0422,"h":0.0734,"cls":"premier"},{"k":"wall","row":0,"x":0.3465,"base":0.5771,"w":0.0422,"h":0.0734,"cls":"premier"}],"plinth":{"x":0.63,"base":0.78,"w":0.045,"h":0.105,"cls":"world","k":"plinth"},"classes":{"standard":1.0,"premier":1.0,"major":1.0},"pad":0.1,"scale":0.94,"overflow":"chip"},"shed":{"zone":[0.7023,0.2396,0.9427,0.7124],"boxes":{"inner":[0.724,0.2607,0.9212,0.6865],"panes":[[0.724,0.9212]],"rows":[{"top":0.2607,"base":0.3389},{"top":0.3499,"base":0.4326},{"top":0.4436,"base":0.5273},{"top":0.5383,"base":0.623},{"top":0.634,"base":0.6865}],"wall":[]},"slots":[{"k":"cab","row":0,"pane":0,"x":0.7634,"base":0.3379,"w":0.0379,"h":0.0735,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.8029,"base":0.3379,"w":0.0379,"h":0.0735,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.8423,"base":0.3379,"w":0.0379,"h":0.0735,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.8818,"base":0.3379,"w":0.0379,"h":0.0735,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.7634,"base":0.4316,"w":0.0379,"h":0.0777,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.8029,"base":0.4316,"w":0.0379,"h":0.0777,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.8423,"base":0.4316,"w":0.0379,"h":0.0777,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.8818,"base":0.4316,"w":0.0379,"h":0.0777,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.7634,"base":0.5263,"w":0.0379,"h":0.0787,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.8029,"base":0.5263,"w":0.0379,"h":0.0787,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.8423,"base":0.5263,"w":0.0379,"h":0.0787,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.8818,"base":0.5263,"w":0.0379,"h":0.0787,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.7634,"base":0.622,"w":0.0379,"h":0.0796,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.8029,"base":0.622,"w":0.0379,"h":0.0796,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.8423,"base":0.622,"w":0.0379,"h":0.0796,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.8818,"base":0.622,"w":0.0379,"h":0.0796,"cls":"standard"}],"plinth":{"x":0.66,"base":0.8,"w":0.045,"h":0.105,"cls":"world","k":"plinth"},"classes":{"standard":1.0,"premier":1.0,"major":1.0},"pad":0.1,"scale":0.94,"overflow":"chip"},"lodge":{"zone":[0.6575,0.2306,0.8626,0.69],"boxes":{"inner":[0.6569,0.2373,0.8561,0.6709],"panes":[[0.6569,0.8561]],"rows":[{"top":0.2373,"base":0.3271},{"top":0.3391,"base":0.4443},{"top":0.4563,"base":0.5537},{"top":0.5657,"base":0.6709}],"wall":[]},"slots":[{"k":"cab","row":0,"pane":0,"x":0.7034,"base":0.3261,"w":0.051,"h":0.0844,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.7565,"base":0.3261,"w":0.051,"h":0.0844,"cls":"standard"},{"k":"cab","row":0,"pane":0,"x":0.8096,"base":0.3261,"w":0.051,"h":0.0844,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.7034,"base":0.4433,"w":0.051,"h":0.0989,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.7565,"base":0.4433,"w":0.051,"h":0.0989,"cls":"standard"},{"k":"cab","row":1,"pane":0,"x":0.8096,"base":0.4433,"w":0.051,"h":0.0989,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.7034,"base":0.5527,"w":0.051,"h":0.0916,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.7565,"base":0.5527,"w":0.051,"h":0.0916,"cls":"standard"},{"k":"cab","row":2,"pane":0,"x":0.8096,"base":0.5527,"w":0.051,"h":0.0916,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.7034,"base":0.6699,"w":0.051,"h":0.0989,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.7565,"base":0.6699,"w":0.051,"h":0.0989,"cls":"standard"},{"k":"cab","row":3,"pane":0,"x":0.8096,"base":0.6699,"w":0.051,"h":0.0989,"cls":"standard"}],"plinth":{"x":0.635,"base":0.78,"w":0.045,"h":0.105,"cls":"world","k":"plinth"},"classes":{"standard":1.0,"premier":1.0,"major":1.0},"pad":0.1,"scale":0.94,"overflow":"chip"}}, NH_FR = {"penthouse":[[0.4974,0.3444,0.5287,0.4046],[0.5422,0.3444,0.573,0.4046],[0.586,0.3444,0.6126,0.4046],[0.4974,0.4296,0.5287,0.4913],[0.5422,0.4296,0.573,0.4913],[0.586,0.4296,0.6126,0.4913]],"shed":[[0.5236,0.1448,0.5611,0.2097],[0.5807,0.1448,0.6166,0.2097],[0.636,0.1448,0.6719,0.2097],[0.5253,0.2419,0.5613,0.3099],[0.5807,0.2419,0.6166,0.3099],[0.636,0.2419,0.6719,0.3099]],"lodge":[[0.5135,0.3124,0.5483,0.3819],[0.5605,0.3176,0.5912,0.3816],[0.5985,0.3176,0.6255,0.3816],[0.5135,0.4085,0.5483,0.4733],[0.5569,0.4085,0.5909,0.4733],[0.5985,0.4085,0.6255,0.4733]]};
  Object.keys(NH).forEach(k => { HOT[k] = NH[k]; });
  const LKH = () => { const L = window.TOPS_LOOK && window.TOPS_LOOKHOME; return L && L.on() ? L : null; };   /* S5 (tc/look/40home.js): the clubhouse cutaway draws the Home tab; ?look=0, or no career yet = everything below as it was */
  const nhName = {"penthouse": "Penthouse", "shed": "Tui shed", "lodge": "Lodge"};
  const nhId = () => { if (!NH_FLAG) return null; try { let a = window.__s4homeAlt || (H.altOf && H.altOf(career())) || DEFAULT_HOME; return NH[a] ? a : null; } catch (e) { return null; } };   /* QA: __s4homeAlt */
  /* Hayden 6 Dec: NO home switcher. Everyone starts in the Tui shed (no stored move = the shed) and moves to the Lodge or the Penthouse only when a sponsor offers it (moveOffer below, one way). The stored move is career().home.alt */
  const DEFAULT_HOME = 'shed';
  const hotFor = id => HOT[id] || HOT.bungalow, HOTLOADED = {}; window.__s4hhHot = id => { let t = 0; try { t = H.view(career()).tier; } catch (e) {} return kitSpots(t) || hotFor(id); };   /* QA: the markers' boxes (the kit's, else the plate's sidecar) */
  function loadHot(id) { if (HOTLOADED[id]) return; HOTLOADED[id] = 1; try { fetch(asset('s3/town/art/home/home_int_' + id + '.hot.json')).then(r => r.ok ? r.json() : null).then(j => {
      if (j && j.spots && JSON.stringify(j.spots) !== JSON.stringify(HOT[id])) { HOT[id] = j.spots; const h = document.querySelector('#rbApp .s4hh'); if (h && h.dataset.home === id) render(); } }).catch(() => {}); } catch (e) {} }
  const IC = { phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v4a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 12v4M9 20h6M10 16h4"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="6" width="10" height="14" rx="1.5"/><path d="M9 4h9.5A1.5 1.5 0 0120 5.5V17"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><rect x="10" y="14" width="4" height="6"/><path d="M15 12.5h2"/></svg>',
    inn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18v-5a2 2 0 012-2h12a2 2 0 012 2v5"/><path d="M3 18h18M6 11V8a2 2 0 012-2h8a2 2 0 012 2v3M5 18v2M19 18v2"/></svg>',
    hammer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7L3.5 14.5a2.1 2.1 0 003 3L14 10"/></svg>' };
  UI.home = true;
  /* menu overhaul phase 1 (on by default; ?menu2=0 turns it off and is remembered): the events tab is called Circuit (the phone object stays in the Home room for messages) */
  const MENU2 = (() => { try { const q = new URLSearchParams(location.search).get('menu2'); if (q === '1' || q === '0') localStorage.setItem('tops_menu2', q); return localStorage.getItem('tops_menu2') !== '0'; } catch (e) { return true; } })(); window.TOPS_MENU2 = MENU2; if (MENU2) document.documentElement.classList.add('menu2');
  UI.TABS.splice(0, UI.TABS.length, ['home', 'Home'], ['circuit', MENU2 ? 'Circuit' : 'Phone'], ['mate', 'Mates'], ['shop', 'Shop'], ['locker', 'Locker']);   /* NAV (8 Dec): Money moves behind the bank balance, Play a Mate takes its tab */
  const _owns = UI.owns; UI.owns = t => t === 'home' || _owns(t);
  const _view = UI.view; UI.view = function (t) { if (t === 'home') { try { return house(); } catch (e) { console.warn('s4 house', e); return '<p class="rb-sub">Your house is on its way.</p>'; } } const h = _view.apply(this, arguments); if (t === 'circuit') { try { return phoneHead() + h; } catch (e) {} } return h; };

  /* ---------- tonight ---------- */
  function tonight() {
    const S3 = window.TOPS_S3, C = CI(), k = K(); if (!S3 || !C || !k) return null; const v = S3.view(); if (!v) return null;
    if (v.live) { const L = v.live, mid = (L.results || []).length > 0; return { live: true, id: L.id, label: mid ? 'Continue event' : 'Play match', ev: L.n, where: L.where, line: `${L.roundName} v ${L.opp.name}`, bank: v.bank }; }
    let id = null; try { id = window.TOPS_S4HUB && TOPS_S4HUB.recommend ? TOPS_S4HUB.recommend(k, C, C.calendar(k)) : null; } catch (e) {}
    const e = id ? v.calendar.find(x => x.id === id) : v.calendar.find(x => x.canAfford && !x.invite);
    if (!e) { /* Q&D G5: no event this week is a rest week, not 'nothing you can afford' (Career: restPlan names the next event's week) */
      if (!(v.calendar || []).length) { let nx = null; try { const rp = C.restPlan && C.restPlan(k); nx = rp ? rp.next : null; } catch (x) {} return { rest: true, next: nx, bank: v.bank, week: v.week }; }
      return { none: true, bank: v.bank, week: v.week }; }
    return { id: e.id, ev: e.n, where: e.where, cost: e.cost, bank: v.bank, after: v.bank - e.cost, size: e.size, week: v.week };
  }
  /* ---------- the phone's one message: only from something that really happened in your career ---------- */
  /* a Back Page story's headline: the paper writes { headline, ... } (rb/s4living.js); older reads used .h/.t and printed '[object Object]' */
  const hl = x => x == null ? '' : typeof x === 'string' ? x : String(x.headline || x.h || x.t || x.title || '');
  function npc() {
    try { const L = window.TOPS_LIVING; const t = tonight();
      if (L && !L.off && t && t.live) { const nm = (t.line.split(' v ')[1] || '').trim(), r = nm && L.rivalFor && L.rivalFor(nm); if (r && r.met) return { from: 'Back Page', t: `You and ${nm} again: ${r.won || 0}–${r.lost || 0} so far.` }; }
      if (L && !L.off && L.latest) { const ed = L.latest(); if (ed && ed.lead && K() && K().gazetteNew) return { from: 'Back Page', t: hl(ed.lead).slice(0, 110) }; }
      const k = K(); if (k && !(k.history || []).length && !k.live) return { from: 'Jonno', t: 'We’re one short at the Kauri tonight. 501, knockout. You in? First beer’s on me.' };
    } catch (e) {}
    return null; }
  function phoneHead() {
    const m = npc(), latest = (() => { try { return window.TOPS_LIVING && !TOPS_LIVING.off && TOPS_LIVING.latest(); } catch (e) { return null; } })();
    return `<div class="s4ph"><div class="s4ph-hd"><span class="s4ph-ic">${IC.phone}</span><b>My Phone</b></div>
      <div class="s4ph-sc" role="group" aria-label="Shortcuts"><button type="button" data-hh="ph-events">Events</button><button type="button" data-hh="ph-tab"${window.TOPS_TAB_SHUT ? ' aria-disabled="true" class="off"' : ''}>Bets${window.TOPS_TAB_SHUT ? '<small>Soon</small>' : ''}</button><button type="button" data-hh="ph-rivals">Rivals</button><button type="button" data-hh="ph-back">News${latest ? '' : '<small>Soon</small>'}</button></div>
      ${m ? `<div class="s4ph-msg"><span class="av" aria-hidden="true">${esc(m.from[0])}</span><span><small>${esc(m.from)}</small>${esc(m.t)}</span></div>` : ''}</div>`;
  }
  /* ---------- the house ---------- */
  function trophiesHtml(n) { try { const t = TC_API.st(), L = TC_API.D.TROPHIES; const won = window.TOPS_S4TROPH && TOPS_S4TROPH.newest ? TOPS_S4TROPH.newest(t, L, n || 3) : L.filter(x => (t.troph || []).some(y => y.id === x.id)).slice(-(n || 3));   // the newest n (was: the n highest levels)
      return won.length ? won.map(x => `<img alt="" src="${(window.TOPS_PROPS && TOPS_PROPS.url('trophies', x.img, 't')) || asset('assets/cards/' + x.img + '.webp')}">`).join('') : ''; } catch (e) { return ''; } }
  function cardsOwned() { try { const t = TC_API.st(), D = TC_API.D; const own = Object.keys(t.own || {}).filter(id => t.own[id] > 0); const ids = own.slice(-6);
      return ids.map(id => { const c = D.CARDS.find(x => (x.id || x[0]) === id); return { id, r: c ? (c.rarity || c[4] || 'common') : 'common' }; }); } catch (e) { return []; } }
  let IO = 'int', VIS = 0;
  // home visits (one per page load): the hotspot names show on the first two
  function visits() { if (!VIS) { let n = 0; try { n = (+localStorage.getItem('tops_s4hh_v') || 0) + 1; localStorage.setItem('tops_s4hh_v', String(n)); } catch (e) { n = 1; } VIS = n; } return VIS; }
  // the markers on the kit: the same corner rules as the plates' sidecars (tools/town/house_spots.py), from the kit's own object boxes
  function kitSpots(t) { try { const B = window.TOPS_HSLOT && TOPS_HSLOT.boxes && TOPS_HSLOT.boxes(t); if (!B) return null; const out = {};
      const CORNER = { board: [0, 1], cards: [1, 1], shelf: [0, 1], phone: [2, 1] }, OFF = { board: [-.02, -.01], shelf: [0, -.01] };   /* Director's 3x2 card wall sits close to the trophy unit: both markers top centre; the trophy unit's clear of the player's cap */
      Object.keys(CORNER).forEach(k => { const b = B[k]; if (!b) return; const [xi, yi] = CORNER[k], o = OFF[k] || [0, 0];
        const bx = k === 'shelf' || k === 'cards' ? (b[0] + b[2]) / 2 : b[xi];   /* the trophy unit and the card wall: top centre (clear of each other and of the Practice label at 360) */
        out[k] = { lr: k === 'shelf', x: +(bx + o[0]).toFixed(4), y: +(b[yi] + o[1]).toFixed(4), c: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], gr: [(b[2] - b[0]) * .59, (b[3] - b[1]) * .59], box: b }; });
      return out; } catch (e) { return null; } }
  /* ---------- at home: the player relaxed in the room (Director s4/house/home-poses r3; Producer 22:15) ----------
     A pose per visit (beer or cuppa, relaxed if a prop pose can't render), V.homeShot draws the whole figure; here it is graded to the room's
     light (Director room_light.json: tint x gain, a warm key from the window on the left, floor bounce on the legs), the contact shadow is
     baked under the feet (mansion: a faint floor reflection), and it stands at Director's spot: feet x .635, y .945, .50 of the plate tall,
     right of the dartboard and below the card wall on every stage (a guard nudges it right if a board or card wall ever reaches it). */
  const RL = { 1: [[1.348, 1.003, .65], .845, [1.459, 1.121, .42], .16, [1.839, .839, .323]], 2: [[1.132, 1.039, .829], .94, [1.353, 1.081, .566], .16, [1.725, .92, .355]],
    3: [[1.394, 1.018, .588], .891, [1.255, 1.046, .699], .16, [1.85, .9, .25]], 4: [[1.312, 1.006, .682], .896, [1.178, 1.041, .781], .16, [1.689, .923, .388]],
    5: [[1.381, 1.011, .608], .82, [1.386, 1.136, .477], .16, [1.848, .882, .27]], 6: [[1.22, 1.005, .774], 1.035, [1.354, 1.075, .571], .28, [1.539, .955, .506]],
    7: [[1.374, 1.026, .601], .82, [1.376, 1.147, .477], .16, [1.674, .932, .395]] };
  const HPOSES = ['beer', 'cuppa']; let POSE = null; const FIGC = new Map();
  /* ?homenew=1: the player in a new home is the Tripo character's THROW still (tools/town/home_char: hayden.glb posed by hand, side-on to the board, dart at the cheek, warm front-left key,
     soft contact shadow baked in a 5% pad under the feet, same pad convention as the old still). He stands on the oche strip under the board (home_new.json anchors.oche), 1.4x the old
     figure (h .56 of the plate, was .40), feet centred on the strip. 'throw' is the default frame, 'release' (arm out) is there for a later idle swap (QA: __s4homePose = 'release').
     If the webp fails to load the old still (V.homeShot) draws as before. Not graded per room: it is lit once to match all three plates. */
  const HC_PAD = .05, HCF = new Map(), HC_FEET = { throw: .4794, release: .3605, relaxed: .5 };   /* feet centre as a share of the still's width (tools/town/home_char/bake.py) */
  const hcAt = id => { try { if (id !== 'penthouse' && window.TOPS_CZ2 && TOPS_CZ2.on(id)) return HC_AT.penthouse; } catch (e) {} return HC_AT[id]; };   /* a Lodge or Shed pack has the Penthouse's floor: the player stands on its oche platform */
  const HC_AT = { penthouse: { x: .50, y: .913, h: .42 }, shed: { x: .265, y: .9315, h: .42 }, lodge: { x: .27, y: .8585, h: .42 } };   /* feet x, y on the oche strip, figure height: fractions of the plate */
  function tripoFig() { /* doc 17 (6 Dec): the home pose is a relaxed three-quarter front stand with the dart low, no throw; one frame per Tripo player; the throw still stays as the fallback and for QA (__s4homePose = 'throw'|'release') */
    const q = window.__s4homePose, who = (() => { try { return window.TOPS_TRME ? (window.TOPS_TRME() || 'hayden') : 'hayden'; } catch (e) { return 'hayden'; } })();
    if (q === 'release' || q === 'throw') return tripoPose(q);
    return tripoPose('relaxed_' + who).then(o => o || tripoPose('throw')); }
  function tripoPose(pose) { if (HCF.has(pose)) return HCF.get(pose);
    const pr = new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 8 && im.naturalHeight > 8 ? { src: im.src, ar: im.naturalWidth / (im.naturalHeight / (1 + HC_PAD)), pad: HC_PAD, pose: 'tripo-' + pose, hc: true, feet: HC_FEET[pose.split('_')[0]] } : null); im.onerror = () => res(null);
      try { im.src = asset('s3/town/art/home/home_char_' + pose + '.webp'); } catch (e) { res(null); } });
    HCF.set(pose, pr); pr.then(o => { if (!o) HCF.delete(pose); }); return pr; }
  function homeFig(tier, inside) {  if (inside && nhId()) return tripoFig().then(o => o || homeFigOld(tier, inside)); return homeFigOld(tier, inside); }
  function homeFigOld(tier, inside) { let s = null; const look = save.look, nm = save.name || 'You', lv = career().tier | 0;
    try { if (V.homeShot) { s = V.homeShot(look, nm, lv, POSE); if (!s && POSE !== 'relaxed') s = V.homeShot(look, nm, lv, 'relaxed'); } } catch (e) { s = null; }
    if (!s || !s.url) return Promise.resolve(null); const key = s.url.length + ':' + s.url.slice(-48) + '|' + (inside ? tier : 'out');
    if (FIGC.has(key)) return FIGC.get(key);
    const pr = new Promise(res => { const im = new Image(); im.onload = () => { try { const w = im.naturalWidth, h = im.naturalHeight, mans = inside && tier === 6, pad = Math.round(h * (mans ? .2 : .04));
      const c = document.createElement('canvas'); c.width = w; c.height = h + pad; const x = c.getContext('2d');
      const f = document.createElement('canvas'); f.width = w; f.height = h; const y = f.getContext('2d'); y.drawImage(im, 0, 0);
      const L = inside && RL[tier + 1]; if (L) { const id = y.getImageData(0, 0, w, h), d = id.data, [ti, ga, ky, ks, bo] = L;
        for (let j = 0; j < h; j++) { const yb = Math.max(0, Math.min(1, (j / h - .7) / .3)); for (let i = 0; i < w; i++) { const o = (j * w + i) * 4; if (!d[o + 3]) continue; const xs = 1 - i / Math.max(1, w - 1);
          for (let ch = 0; ch < 3; ch++) d[o + ch] = Math.max(0, Math.min(255, d[o + ch] * ti[ch] * ga * (1 + ks * xs * (ky[ch] - 1) + .10 * (xs - .5)) * (1 + .12 * yb * (bo[ch] - 1)))); } }
        y.putImageData(id, 0, 0); }
      if (inside) { const cx = w / 2, fy = h, ew = .84 * w; x.save(); x.filter = `blur(${Math.max(2, h * .006).toFixed(1)}px)`; x.fillStyle = 'rgba(12,7,4,.65)'; x.beginPath(); x.ellipse(cx, fy, ew / 2, h * .025, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(12,7,4,.8)'; x.beginPath(); x.ellipse(cx, fy, ew * .32, h * .012, 0, 0, 7); x.fill(); x.restore();
        if (mans) { x.save(); x.translate(0, 2 * h); x.scale(1, -1); x.globalAlpha = .12; x.drawImage(f, 0, 0); x.restore(); x.save(); x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, h, 0, h + .2 * h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, h + 1, w, pad); x.restore(); x.drawImage(f, 0, 0); } else x.drawImage(f, 0, 0); }
      else x.drawImage(f, 0, 0);
      c.toBlob(bl => res(bl ? { src: URL.createObjectURL(bl), ar: w / h, pad: pad / h, pose: s.pose } : null), 'image/webp', .9); } catch (e) { res(null); } }; im.onerror = () => res(null); im.src = s.url; });
    FIGC.set(key, pr); if (FIGC.size > 6) FIGC.delete(FIGC.keys().next().value); return pr; }
  // sets the figure on the room: Director's spot, nudged right of the board / card wall if either ever reaches it
  function placeFig(tier, inside, n) { if (inside && nhId() && LKH()) return; const f = document.querySelector('#rbApp .s4hh-me'); try { (window.__s4figLog = window.__s4figLog || []).push([Math.round(performance.now()), 'place', n, !!f]); if (window.__s4figLog.length > 40) window.__s4figLog.shift(); } catch (e) {} if (!f) { if (n < 12) setTimeout(() => placeFig(tier, inside, n + 1), 150); return; }   /* the markup is not in the page yet (a slow phone paints later than the 30 ms this was scheduled for): ask again, never leave the room empty */
    homeFig(tier, inside).then(o => { const g = document.querySelector('#rbApp .s4hh-me'); try { window.__s4figLog.push([Math.round(performance.now()), 'got', !!o, !!g, o && o.pose]); } catch (e) {} if (!g) return; if (!o) { if (n < 8) setTimeout(() => placeFig(tier, inside, n + 1), 900); return; }   /* the rig is still loading */ const na = inside && nhId(), hc = o.hc && na && hcAt(na), fg = hc || (na && NH_FG[na]); let x = fg ? fg.x : .635; const H0 = fg ? fg.h : .5, w = H0 * o.ar / 1.5; if (hc) x = hc.x + (.5 - o.feet) * w;   /* the throw still stands ON the oche: feet at the strip, no nudge */
      try { const na = nhId(), B = inside && na ? { board: HOT[na].board.box, cards: HOT[na].cards.box } : inside && window.TOPS_HSLOT && TOPS_HSLOT.boxes && TOPS_HSLOT.boxes(tier); if (B && !hc) { const top = .945 - H0; [B.board, B.cards].forEach(b => { if (b && top < b[3] + .01 && x - w / 2 < b[2] + .01) x = Math.max(x, b[2] + .01 + w / 2); }); } } catch (e) {}
      if (hc) { /* a phone shows a window of the plate: keep the whole still inside it (the oche end of the strip can sit past the left edge) */
        const st = g.closest('.s4hh-stage'), rm = g.closest('.s4hh-room'); if (st && rm) { const S = st.getBoundingClientRect(), R = rm.getBoundingClientRect(); if (S.width > 0) { const vl = (R.left - S.left) / S.width, vr = (R.right - S.left) / S.width, l0 = x - o.feet * w; const hang = 0; /* the whole player stays in the window (6 Dec: he was half off the left edge) */ if (l0 < vl + .012 - hang) x += vl + .012 - hang - l0; if (x + (1 - o.feet) * w > vr - .01) x = vr - .01 - (1 - o.feet) * w; } } }
      if (!inside) { /* outside, the picture is wider than the phone (cover crop): stand him at 80% of what you can SEE, on the lawn, not at 80% of the picture (Q&D v4.86 live check: half off the right edge) */
        const st = g.closest('.s4hh-stage'), rm = g.closest('.s4hh-room'); if (st && rm) { const S = st.getBoundingClientRect(), R = rm.getBoundingClientRect(); if (S.width > 0) x = Math.max(.5, Math.min(.92, (R.left + R.width * .8 - S.left) / S.width)); } }
      g.classList.add('hp'); g.style.setProperty('--hx', (x * 100).toFixed(2) + '%'); g.style.setProperty('--hr', (1 + o.pad).toFixed(4)); if (fg) g.style.setProperty('--hz', (H0 / .5).toFixed(3)); else g.style.removeProperty('--hz'); g.style.setProperty('--hb', o.pad.toFixed(4)); if (hc) g.style.setProperty('--hy', ((1 - hc.y) * 100).toFixed(2) + '%'); else g.style.removeProperty('--hy'); g.dataset.pose = o.pose || ''; g.addEventListener('load', () => { try { fitNew(); fitMarks(); } catch (e) {} }, { once: true }); g.src = o.src; g.hidden = false; }); }
  /* the six wall-card frames of a new home: your cards go IN the frames (doc 101: up to 6 wall cards; the auto-pick is your newest six until the rarity pick lands) */
  /* the trophy zone of a new home: ONE data rectangle (home_new.json trophy.zone, in % of the plate) the trophies are laid out in, `cols` across, each sized to its cell;
     a larger lit cabinet in the final art is a change of that rectangle only */
  /* the owned trophies, newest first (Career's recency: the latest real win, ties to the higher level): TOPS_S4TROPH.newest returns the n newest oldest-first, so reverse it */
  function troRanked() { try { const t = TC_API.st(), L = TC_API.D.TROPHIES; if (window.TOPS_S4TROPH && TOPS_S4TROPH.newest) return TOPS_S4TROPH.newest(t, L, L.length).reverse(); } catch (e) {} return troList(); }
  function troList() { try { const t = TC_API.st(), L = TC_API.D.TROPHIES; return L.filter(x => (t.troph || []).some(y => y.id === x.id)); } catch (e) { return []; } }
  /* the trophy slots (home_new.json trophy.slots, generated from the measured shelf lines): every trophy is an <img> boxed to ITS slot (base ON the shelf line, height capped to the gap above, width to the slot),
     so it can never cross a shelf or leave the display. Fill: cabinet rows top-down, then the wall shelves; a trophy of class 'world' takes the lit plinth; a trophy asks for a size class (standard / premier / major)
     and takes the first free slot of it, else the first free one. More than the slots hold: a '+K more' chip inside the display opens the cabinet. */
  // wall-shelf capacity: 3, then the slots of the highest shelf stage you own (3,5,7,9,11,13,15) (TOPS_S4TVIEW.shelfSlots, doc 123); any failure = the old 3
  function shelfCap() { try { const n = window.TOPS_S4TVIEW && TOPS_S4TVIEW.shelfSlots && window.TOPS_HOMEITEMS && TOPS_HOMEITEMS.shelfUps ? TOPS_S4TVIEW.shelfSlots(TOPS_HOMEITEMS.shelfUps(career())) : 3; return n > 0 ? n : 3; } catch (e) { return 3; } }
  function trophyZone(id) { const T = NH_TZ[id], P = v => (v * 100).toFixed(2) + '%'; if (!T || !T.slots) return ''; const won = troRanked(); if (!won.length) return '';
    const used = new Set(); let imgs = '', over = 0; const wallIdx = T.slots.map((sl, j) => sl.k === 'wall' ? j : -1).filter(j => j >= 0); const CABP = window.TOPS_CAB && TOPS_CAB.on(id) ? TOPS_CAB.plan() : null; let shelfLeft = CABP ? wallIdx.length : shelfCap();   /* the Penthouse cabinet ladder (Director doc 21): the wall ledge holds 3, the cabinet opens bay by bay, bottom first; a trophy past the open slots is '+N more' */   /* Career's live model (doc 123): your newest N stand on the open wall shelf (a room without one: first in the cabinet), the rest in the cabinet, newest first */ const box = (sl, x, j) => { const w = sl.w, h = sl.h, up = CABP && sl.k === 'cab' ? CABP.raise : 0, nw = CABP && CABP.newIx && CABP.newIx.has(j); return `<img class="tr${nw ? ' cab-nw' : ''}" alt="" data-slot="${esc(sl.k)}" src="${(window.TOPS_PROPS && TOPS_PROPS.url('trophies', x.img, 't')) || asset('assets/cards/' + x.img + '.webp')}" style="left:${P(sl.x - w / 2)};top:${P(sl.base - up - h)};width:${P(w)};height:${P(h)}${nw ? ';--d:' + (.8 + .1 * ((j * 7) % 3)).toFixed(2) + 's' : ''}">`; };
    won.forEach(x => { const cls = x.cls || (x.id === 'palace' ? 'world' : 'standard');   /* the catalogue carries no class: the World Champion (the Palace) is the lit plinth's trophy */ if (cls === 'world' && T.plinth && !used.has('p')) { used.add('p'); imgs += box(T.plinth, x); return; }
      let i = -1; if (wallIdx.length && shelfLeft > 0) { i = wallIdx.find(j => !used.has(j)); if (i === undefined) i = -1; else shelfLeft--; }
      if (i < 0 && CABP) { i = CABP.open.find(j => !used.has(j)); if (i === undefined) i = -1; }
      else { if (i < 0) i = T.slots.findIndex((sl, j) => !used.has(j) && sl.cls === cls); if (i < 0) i = T.slots.findIndex((sl, j) => !used.has(j)); }
      if (i < 0) { over++; return; } used.add(i); imgs += box(T.slots[i], x, i); });
    const pl = used.has('p') ? `<span class="pl" style="left:${P(T.plinth.x - T.plinth.w * .7)};top:${P(T.plinth.base - .004)};width:${P(T.plinth.w * 1.4)}"></span>` : '', I = T.boxes.inner;
    const chip = over ? `<button type="button" class="more" data-hh="shelf" aria-label="${over} more trophies" style="left:${P((I[0] + I[2]) / 2)};top:${P(CABP ? I[3] + .022 : I[3] - .03)};max-width:${P(I[2] - I[0])}">+${over} more</button>` : '';
    return `<span class="s4hh-tz s4hh-at-shelf">${pl}<span class="tro">${imgs}</span>${chip}</span>`; }
  function wallCards(id, cards) { const F = NH_FR[id], P = v => (v * 100).toFixed(2) + '%'; if (!F || !cards.length) return '';
    return cards.slice(0, 6).map((x, i) => { const b = F[i]; return b ? `<i class="s4hh-wc" aria-hidden="true" data-r="${esc(x.r)}" data-card="${esc(x.id)}" style="left:${P(b[0])};top:${P(b[1])};width:${P(b[2] - b[0])};height:${P(b[3] - b[1])}"></i>` : ''; }).join(''); }
  /* the Card Room arrow (doc 101): an engine overlay, not painted; large, 44 px minimum, by the left door; opens the existing card screen (the binder)
     until the Card Room itself is built */
  function cardRoomArrow(id) { const a = NH_CR[id]; if (!a) return '';
    return `<button type="button" class="s4hh-cr" data-hh="cardroom" aria-label="Card Room" data-ty="${a[1]}" data-py="${a[2]}" style="left:${(a[0] * 100).toFixed(2)}%;top:${(a[1] * 100).toFixed(2)}%"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7"/><path d="M7 12h13"/></svg><span>Card Room</span></button>`; }
  /* choose a home: your own stage, or one of the new rooms (free, looks only) */
  function homesSheet() { const c = career(), cur = nhId(), P = k => asset('s3/town/art/home/home_int_' + k + '.webp'), hv = H.view(c);
    const row = (k, n, sub) => `<button type="button" class="s4hh-hrow${(cur || '') === k ? ' on' : ''}" data-nh="${k}"><span class="th" style="background-image:url(${P(k || hv.home.id)})"></span><span class="tx"><b>${esc(n)}</b><small>${esc(sub)}</small></span></button>`;
    const d = sheet(`<span class="k">Your home</span><h3>Choose your home</h3><div class="s4hh-hl">${row('', STAGE[hv.tier], 'Your renovation stage')}${(H.NEWHOMES || Object.keys(nhName)).filter(k => nhName[k]).map(k => row(k, nhName[k], 'New room')).join('')}</div><button type="button" class="no" data-x>Done</button>`, () => {}); if (!d) return;
    d.addEventListener('click', ev => { const b = ev.target.closest('[data-nh]'); if (!b) return; ev.stopPropagation(); pickHome(b.dataset.nh || null); d.querySelector('[data-x]').click(); }); }
  /* the sponsor's move-in offer (one way): ONE popup from tour level 2 (Opens), the Lodge and the Penthouse side by side, the player picks the route. Only from the Tui shed.
     Asked at most once per page load; Not yet asks again next visit. Only the player's move (career().home.alt) is saved, exactly as the old chooser did. */
  const MOVE_LV = 2, MOVES = [{ id: 'lodge', line: 'Timber, a stone fire, a real card room and a proper bar' }, { id: 'penthouse', line: 'Marble and gold, a city view and room for the whole trophy cabinet' }];
  let ASKED = false;
  function moveOffer() { try { const ra = $id('rbApp'); if (window.TOPS_LOOK && ra && (ra.classList.contains('rb-resmode') || typeof S !== 'undefined' && S && !S.done)) return void setTimeout(moveOffer, 1500);   /* the hub builds behind the result: the offer waits until you are home */
      const here = nhId(); const MO = window.TOPS_MOVEOFFER; let moKey = null;
      if (MO && MO.due) { let sid = null; try { sid = window.TOPS_SPONSORS && TOPS_SPONSORS.state && (TOPS_SPONSORS.state() || {}).id || null; } catch (e) {} const cc = career(), r = MO.due({ here, io: IO, level: (cc.circuit && cc.circuit.level) | 0, sponsorId: sid, sheetOpen: !!document.querySelector('.s4hh-sh'), midMatch: false }); if (!r.offer) return; moKey = r.key; }
      else { if (ASKED || here !== 'shed' || IO !== 'int' || document.querySelector('.s4hh-sh')) return; const c0 = career(), lv0 = (c0.circuit && c0.circuit.level) | 0; if (lv0 < MOVE_LV) return; }
      ASKED = true; let brand = 'A sponsor'; try { const k = window.TOPS_SPONSORS && TOPS_SPONSORS.kit && TOPS_SPONSORS.kit(); if (k && k.brand) brand = k.brand; } catch (e) {}
      const d = sheet(`<span class="k">Sponsor offer</span><h3>${esc(brand)} will move you up</h3><p>Pick your new home. It is yours for good and you can’t go back to the shed.</p><div class="s4hh-mv">${MOVES.map(m => `<button type="button" class="mv" data-mv="${m.id}" aria-label="Move into the ${esc(nhName[m.id])}. ${esc(m.line)}"><span class="th" style="background-image:url(${asset('s3/town/art/home/home_int_' + m.id + '.webp')})"></span><b>${esc(nhName[m.id])}</b><small>${esc(m.line)}</small></button>`).join('')}</div><button type="button" class="no" data-x>Not yet</button>`, () => {});
      if (d && moKey) MO.shown(moKey);
      if (d) d.addEventListener('click', ev => { const b = ev.target.closest('[data-mv]'); if (!b) return; ev.stopPropagation(); const id = b.dataset.mv; d.querySelector('[data-x]').click(); pickHome(id); }); } catch (e) {} }
  function pickHome(k) { const c = career(), before = nhId(); if (window.__s4homeAlt !== undefined) window.__s4homeAlt = k; const r = H.setAlt(c, k); if (!r.ok) return;
    const f0 = window.TOPS_PERSIST_FAIL ? window.TOPS_PERSIST_FAIL.n || 0 : 0; try { persist(); } catch (e) {}
    if ((window.TOPS_PERSIST_FAIL ? window.TOPS_PERSIST_FAIL.n || 0 : 0) > f0) { H.setAlt(c, before); if (window.__s4homeAlt !== undefined) window.__s4homeAlt = before; toast('Couldn’t save that. Your home stays as it was.'); return; }
    LOG('s4hh_home', { to: k }); IO = 'int'; render(); }
  function house() {
    const c = career(), hv = H.view(c), alt = nhId(), id = alt || hv.home.id, tier = hv.tier, sp = alt ? hotFor(id) : kitSpots(tier) || hotFor(id), t = tonight(), nx = hv.homes.find(h => h.state === 'next');
    /* Director's slot kit: the bare plate (painted if a paint is on) with the kit drawn over it; the baked plate until the kit file is in */
    const kp = !alt && IO !== 'ext' && window.TOPS_HSLOT && TOPS_HSLOT.plate ? TOPS_HSLOT.plate(id, tier) : null;
    if (alt) IO = 'int';   /* the new homes have no outside plate */
    if (alt) try { window.TOPS_S4FX && TOPS_S4FX.enable(); } catch (e) {}   if (alt) try { window.TOPS_CZ2 && TOPS_CZ2.enable(); } catch (e) {}   /* the tint and glow fit-out items need no art: switch them on (tc/s4homefx.js) */
    /* the Tui shed grows with its shelf upgrades (Hayden 6 Dec, stages 1-4): 0 ups = 1 shelf, then 2, 3 and 4 glowing shelves (s4/home/stages) */
    const shedStage = () => { if (id !== 'shed' || IO === 'ext') return 0; try { const n = window.TOPS_HOMEITEMS && TOPS_HOMEITEMS.shelfUps ? TOPS_HOMEITEMS.shelfUps(career()) : 0; return n >= 5 ? 4 : n >= 3 ? 3 : n >= 1 ? 2 : 1; } catch (e) { return 1; } };
    const sg = alt ? shedStage() : 0;
    const cz2 = alt && IO !== 'ext' && window.TOPS_CZ2 && TOPS_CZ2.on(id);   /* Customise 2.0 (flag): the empty plate, the floor objects are sprites */
    const pl = cz2 ? TOPS_CZ2.plate() : kp ? kp.src : sg ? asset(`s4/home/stages/home_int_shed_s${sg}.webp`) : asset(`s3/town/art/home/home_${IO === 'ext' ? 'out' : 'int'}_${id}.webp`);
    if (!document.querySelector('#rbApp .s4hh')) POSE = window.__s4homePose || HPOSES[Math.floor(Math.random() * HPOSES.length)];   /* QA: __s4homePose */   /* a new pose each time you come home (not a throw path) */
    const homePose = typeof V !== 'undefined' && !!V.homeShot; if (homePose) { const go = () => placeFig(tier, IO !== 'ext', 0); try { requestAnimationFrame(() => setTimeout(go, 30)); } catch (e) { setTimeout(go, 0); } }   /* ChatGPT P2: the first render of a visit reads the GPU back; let the hub paint first */
    let me = ''; try { V.preview(false); } catch (e) {} if (!homePose) try { me = V.heroShot(save.look, save.name || 'You', (c.tier | 0), { stand: true, flight: save.flight || '' }) || ''; } catch (e) {}
    if (!me && !homePose) setTimeout(() => { try { const u = V.heroShot(save.look, save.name || 'You', (career().tier | 0), { stand: true, flight: save.flight || '' }), f = document.querySelector('.s4hh-me'); if (u && f) { f.src = u; f.hidden = false; } } catch (e) {} }, 900);
    const cards = cardsOwned(), tro = trophiesHtml(), msg = npc(); loadHot(id);
    /* Producer + ChatGPT (30 Nov, 9.2 plan, from Hayden's 'soft obvious clickable glow'): a 28 px marker beside each object (never over it)
       with a soft static warm glow behind it; a name beside the marker on your first two home visits (gone after 5 s or your first tap),
       or while you hold it (450 ms; a hold never opens). The phone pulses twice when a new message lands. */
    const KS = ['board', 'shelf', 'cards', 'phone'], NAMES = { board: 'Practice', shelf: 'Trophies', cards: (window.TOPS_S4CR && nhId()) ? 'Card Room' : 'Cards', phone: 'Phone' };
    const mk = (k, extra) => { const o = sp[k]; return `<button type="button" class="s4hh-mk s4hh-${k}${o.x > .8 || o.lr ? ' lr' : ''}" data-hh="${k}" aria-label="${NAMES[k]}${k === 'phone' && msg ? ', 1 new message' : ''}" style="left:${(o.x * 100).toFixed(2)}%;top:${(o.y * 100).toFixed(2)}%;--gl:${o.glow || 72}px">${o.c ? '' : '<span class="gl" aria-hidden="true"></span>'}<span class="rg" aria-hidden="true">${IC[k]}${k === 'phone' && msg ? '<em class="dot"></em>' : ''}</span><span class="tg" aria-hidden="true">${NAMES[k]}</span></button>`; };
    /* Director's ChatGPT P2: the whole card wall is one big tap target (under the markers; the marker stays the labelled, focusable one) */
    const hitWall = () => { const b = sp.cards && sp.cards.box; if (!b) return ''; const P = v => (v * 100).toFixed(2) + '%';
      return `<button type="button" class="s4hh-hit" data-hh="cards" tabindex="-1" aria-hidden="true" style="left:${P(b[0])};top:${P(b[1])};width:${P(b[2] - b[0])};height:${P(b[3] - b[1])}"></button>`; };
    const at = (k, html) => { const a = sp[k] && sp[k].at; return a && html ? `<span class="s4hh-at s4hh-at-${k}" aria-hidden="true" style="left:${(a[0] * 100).toFixed(2)}%;top:${(a[1] * 100).toFixed(2)}%">${html}</span>` : ''; };
    const msgKey = msg ? msg.from + ':' + msg.t : '', newMsg = (() => { if (!msgKey) return false; try { const o = localStorage.getItem('tops_s4hh_msg'); if (o !== msgKey) { localStorage.setItem('tops_s4hh_msg', msgKey); return true; } } catch (e) {} return false; })();
    const pct = nx ? Math.max(0, Math.min(1, hv.spendable / Math.max(1, nx.price))) : 1;
    /* Home Prestige (Career's TOPS_HOMEITEMS.prestige, read only): the rank and a thin bar to the next rank, under the home's name */
    const PZ = (() => { try { return window.TOPS_HOMEITEMS && TOPS_HOMEITEMS.prestige ? TOPS_HOMEITEMS.prestige(c) : null; } catch (e) { return null; } })();
    const pzHtml = PZ ? `<small class="pz" title="${esc(PZ.next ? PZ.toNext + ' points to ' + PZ.next : 'Top rank')}">${esc(PZ.rank)} · ${PZ.next ? PZ.toNext + ' to ' + esc(String(PZ.next).split(' ')[0]) : PZ.points + ' pts'}</small><i class="pzb" role="img" aria-label="${esc(PZ.next ? PZ.pct + '% of the way to ' + PZ.next : 'Top rank')}"><u style="width:${Math.max(0, Math.min(100, PZ.pct | 0))}%"></u></i>` : '<small>Your home</small>';
    const strip = alt ? `<div class="s4hh-strip"><div class="pr"><b>${esc(nhName[alt] || 'Your home')}</b>${pzHtml}</div>
      <button type="button" class="rn can" data-hh="renovate" aria-label="Customise your home">${IC.hammer}<span>Customise</span></button></div>` : `<div class="s4hh-strip"><div class="pr"><b>${esc(STAGE[tier])}</b><small>${(() => { try { const cd = H.condition && H.condition(c); return cd && cd.total && !MENU2 ? 'Stage ' + (tier + 1) + '/7' : 'Stage ' + (tier + 1) + ' of 7'; } catch (e) { return 'Stage ' + (tier + 1) + ' of 7'; } })()}${(() => { try { const cd = H.condition && H.condition(c); return cd && cd.total ? `<span class="cond"> · ${MENU2 ? cd.done + ' of ' + cd.total + ' fixed' : esc(cd.word) + ' ' + cd.done + '/' + cd.total}</span>` : ''; } catch (e) { return ''; } })()}</small>${nx ? `<i style="--p:${(pct * 100).toFixed(0)}%"></i>` : ''}</div>
      ${(() => { try { const v = H.vouchers && H.vouchers(c); return v && v.held ? `<button type="button" class="bee" data-hh="bee" aria-label="Use a free cleanup: your mates do one quick repair for free (${v.held} ready)"><b>Free cleanup</b><small>${v.held} ready</small></button>` : ''; } catch (e) { return ''; } })()}
      <button type="button" class="rn can" data-hh="renovate" aria-label="Upgrade your house: customise it or renovate${nx ? ' (next stage ' + money(nx.price) + ')' : ''}${(() => { try { const v = H.vouchers && H.vouchers(c); return v && v.held ? '. ' + v.held + ' free cleanup' + (v.held > 1 ? 's' : '') + ' ready inside' : ''; } catch (e) { return ''; } })()}">${IC.hammer}<span>Upgrade</span>${(() => { try { const v = H.vouchers && H.vouchers(c); return v && v.held ? `<i class="vb" aria-hidden="true">${v.held}</i>` : ''; } catch (e) { return ''; } })()}</button>
      ${alt ? '' : `<button type="button" class="vw lb" data-hh="${IO !== 'ext' ? 'ext' : 'int'}" aria-label="${IO !== 'ext' ? 'See the outside' : 'Back inside'}"><span>${IO !== 'ext' ? 'Outside' : 'Inside'}</span></button>`}</div>`;   // Experience house QA #3: a word, not a house icon that reads as Home
    const inside = IO !== 'ext';
    const tn = !t ? '' : t.rest ? `<div class="s4hh-tn"><div class="hd"><b>Rest week</b><small>${t.next != null ? 'Next event in week ' + t.next : 'No more events this season'}. Bank ${money(t.bank)}.</small></div><button type="button" class="s4hh-go" data-hh="next"><b>Play next</b><small>The Circuit finds your next match</small></button></div>`
      : t.none ? `<div class="s4hh-tn"><div class="hd"><b>Nothing you can afford tonight</b><small>Bank ${money(t.bank)}. Your phone has money matches and the rest of the week.</small></div><button type="button" class="s4hh-go" data-hh="next"><b>Play next</b><small>The Circuit finds your next match</small></button></div>`
      : t.live ? `<div class="s4hh-tn" data-ev="${esc(t.id)}"><div class="hd"><b>${esc(t.ev)}</b><small>${esc(t.line)}</small></div><button type="button" class="s4hh-go" data-hh="play"><b>${t.label}</b><small>You’re in · nothing more to pay</small></button><button type="button" class="s4hh-ch" data-hh="change" aria-label="Open the Circuit: this week's events, results, leaderboards and rivals">View Circuit</button></div>`
      : `<div class="s4hh-tn" data-ev="${esc(t.id)}"><div class="hd"><b>${esc(t.ev)}</b></div><button type="button" class="s4hh-go" data-hh="book"><b>Play tonight · ${money(t.cost)}</b><small>Bank after entry: ${money(t.after)}</small></button><button type="button" class="s4hh-ch" data-hh="change" aria-label="Open the Circuit to change event">View Circuit</button></div>`;
    if (alt && LKH() && LKH().on()) return `<div class="s4hh ypl" data-stage="${tier}" data-home="club">${LKH().room()}${tn}</div>`;   /* S5: your place, the cutaway you build room by room (tc/look/40home.js) */
    return `<div class="s4hh${visits() <= 2 ? ' lbl' : ''}${newMsg ? ' newmsg' : ''}" data-stage="${tier}" data-home="${id}">
      <div class="s4hh-room ${inside ? 'in' : 'out'}"><div class="s4hh-stage"><img class="s4hh-pl" alt="" src="${pl}" data-want="${kp ? esc(kp.want) : ''}" decoding="async">${inside && !alt && window.TOPS_HSLOT ? TOPS_HSLOT.layers(id, tier) : ''}${inside && alt && window.TOPS_S4FX ? (() => { try { return TOPS_S4FX.layers(id, NH_TZ[id]); } catch (e) { return ''; } })() : ''}${inside && cz2 ? TOPS_CZ2.layers(id) : ''}${inside && cz2 && window.TOPS_CAB ? TOPS_CAB.layers(id) : ''}${inside ? KS.filter(k => sp[k] && sp[k].c).map(k => { const o = sp[k]; return `<span class="s4hh-glow s4hh-glow-${k}" aria-hidden="true" style="left:${(o.c[0] * 100).toFixed(2)}%;top:${(o.c[1] * 100).toFixed(2)}%;width:${(o.gr[0] * 200).toFixed(2)}%;height:${(o.gr[1] * 200).toFixed(2)}%"></span>`; }).join('') : ''}
        ${inside ? `${alt ? trophyZone(id) : at('shelf', tro ? `<span class="tro">${tro}</span>` : '')}${alt ? wallCards(id, cards) : at('cards', cards.length && !(window.TOPS_HSLOT && TOPS_HSLOT.equipped('frames')) ? `<span class="cw">${cards.slice(0, 4).map(x => `<i data-r="${esc(x.r)}" data-card="${esc(x.id)}"></i>`).join('')}</span>` : '')}` : ''}
        <img class="s4hh-me" alt="" ${me ? `src="${me}"` : 'hidden'}>
        ${inside ? hitWall() + KS.map(k => mk(k)).join('') + (alt ? cardRoomArrow(id) : '') : ''}</div></div>
      ${strip}${window.TOPS_RIVALCARD ? TOPS_RIVALCARD.html() : ''}${tn}</div>`;
  }
  // the room crops the picture to fit the phone (cover): a marker the crop would cut slides back inside, next to its object
  function fitMarks() { if (nhId() && LKH()) { LKH().fit(); return; } const room = document.querySelector('#rbApp .s4hh-room'); if (!room) return; const R = room.getBoundingClientRect();
    room.querySelectorAll('.s4hh-mk, .s4hh-cr').forEach(m => { m.style.marginLeft = ''; m.style.marginTop = ''; if (m.dataset.ty) m.style.top = (m.dataset.ty * 100).toFixed(2) + '%'; let r = m.getBoundingClientRect(); let dx = 0, dy = 0;
      if (r.left < R.left + 4) { dx = R.left + 4 - r.left; if (m.dataset.py) { m.style.top = (m.dataset.py * 100).toFixed(2) + '%'; r = m.getBoundingClientRect(); } } else if (r.right > R.right - 4) dx = R.right - 4 - r.right;
      if (r.top < R.top + 4) dy = R.top + 4 - r.top; else if (r.bottom > R.bottom - 4) dy = R.bottom - 4 - r.bottom;
      if (dx) m.style.marginLeft = dx + 'px'; if (dy) m.style.marginTop = dy + 'px'; });
    /* a dot never sits on the player's face: above his head, else to his right, else to his left; never over the Card Room arrow, another dot or out of the room */
    try { const me = room.querySelector('.s4hh-me'), M = me && !me.hidden ? me.getBoundingClientRect() : null; if (!M || M.height < 20) return;
      const fc = { l: M.left + M.width * .15, r: M.right - M.width * .15, t: M.top, b: M.top + M.height * .34 }, all = [...room.querySelectorAll('.s4hh-mk, .s4hh-cr')], hit = (a, b, g) => a.left < b.right + g && a.right > b.left - g && a.top < b.bottom + g && a.bottom > b.top - g;
      all.filter(m => m.classList.contains('s4hh-mk')).forEach(m => { const r = m.getBoundingClientRect(); if (!(r.left < fc.r && r.right > fc.l && r.top < fc.b && r.bottom > fc.t)) return;
        const others = all.filter(o => o !== m).map(o => o.getBoundingClientRect()), w = r.width, h = r.height, cand = [[r.left, fc.t - 6 - h], [fc.r + 6, r.top], [fc.l - 6 - w, r.top], [fc.r + 6, fc.t - 6 - h]];
        for (const [x, y] of cand) { const q = { left: x, right: x + w, top: y, bottom: y + h }; if (q.left < R.left + 4 || q.right > R.right - 4 || q.top < R.top + 4 || q.bottom > R.bottom - 4) continue; if (others.some(o => hit(q, o, 1))) continue;
          m.style.marginLeft = ((parseFloat(m.style.marginLeft) || 0) + x - r.left).toFixed(1) + 'px'; m.style.marginTop = ((parseFloat(m.style.marginTop) || 0) + y - r.top).toFixed(1) + 'px'; return; } }); } catch (e) {} }
  /* a new home on a phone: the room shows the board, the card frames and the trophy zone (data focus_x) by panning the plate, never past its edges; the door side shows when it fits */
  function fitNew() { if (nhId() && LKH()) { LKH().fit(); return; } const hh = document.querySelector('#rbApp .s4hh'), id = hh && hh.dataset.home; if (!nhId() || !NH_FO[id]) return; const room = hh.querySelector('.s4hh-room.in'), stg = room && room.querySelector('.s4hh-stage'); if (!stg) return;
    if (room.classList.contains('cz')) return;   /* the Customise sheet is framing the room: it owns the pan (a late redraw must not re-pan) */
    stg.style.removeProperty('--hs-pan'); const Rr = room.getBoundingClientRect(), Wp = stg.getBoundingClientRect().width; if (!Wp || !Rr.width || Wp <= Rr.width + 1) return;
    const [a, b] = NH_FO[id], need = (b - a) * Wp; let c = (a + b) / 2; if (need > Rr.width) c = b - Rr.width / 2 / Wp;   /* too wide: the trophy side wins */
    { const hc = HC_AT[id], FL = hc ? hc.x - .105 : null; if (FL != null) { const left = c - Rr.width / 2 / Wp; if (left > FL - .012) c = FL - .012 + Rr.width / 2 / Wp; } }   /* the player stands inside the window, with room to spare on his left */
    const lim = (Wp - Rr.width) / 2, pan = Math.max(-lim, Math.min(lim, -(c - .5) * Wp)); stg.style.setProperty('--hs-pan', pan.toFixed(1) + 'px'); fitMarks(); }
  addEventListener('resize', () => { try { fitMarks(); setTimeout(() => { try { fitNew(); } catch (e) {} }, 0); } catch (e) {} });
  // the card wall's art loads after the room (the first paint stays one plate)
  function cardArt() { document.querySelectorAll('.s4hh-at .cw i[data-card]:not([style]), .s4hh-wc[data-card]:not([style*="background"])').forEach(i => { i.style.backgroundImage = `url(${asset('assets/cards/art/' + i.dataset.card + '.webp')})`; }); }
  /* ---------- actions ---------- */
  function sheet(html, onGo) { const app = $id('rbApp'); if (!app) return; const d = document.createElement('div'); d.className = 's4hh-sh'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div class="bx">${html}</div>`; app.appendChild(d); const prev = document.activeElement;
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); try { prev && prev.focus && prev.focus(); } catch (e) {} };
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } };
    document.addEventListener('keydown', key, true); d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-x]')) close(); const g = ev.target.closest('[data-ok]'); if (g) { close(); onGo(); } });
    try { d.querySelector('[data-x]').focus(); } catch (e) {} return d; }
  function render() { try { TOPS_RB.render(); } catch (e) {} }
  function book(btn) {
    const t = tonight(); if (!t || !t.id) return; const go = () => { if (btn) btn.disabled = true; LOG('s4hh_play', { id: t.id, cost: t.cost });
      const r = TOPS_S3.book(t.id); if (!r || !r.ok) { if (btn) btn.disabled = false; toast((r && r.why) || 'Could not enter'); render(); return; }
      try { persist(); } catch (e) {} setTimeout(() => { try { TOPS_S3.play(); } catch (e) { console.warn('s4 house play', e); render(); } }, 0); };
    if (t.cost > t.bank * .5) { sheet(`<span class="k">Tonight</span><h3>${esc(t.ev)}</h3><p>The entry is more than half your bank.</p><dl><div><dt>Entry and travel</dt><dd>${money(t.cost)}</dd></div><div><dt>Bank now</dt><dd>${money(t.bank)}</dd></div><div><dt>Bank after entry</dt><dd>${money(t.after)}</dd></div></dl><button type="button" class="ok" data-ok>Play tonight · ${money(t.cost)}</button><button type="button" class="no" data-x>Not tonight</button>`, go); return; }
    go();
  }
  /* Hayden 19:18 (live 4.57): from the Outside view, Customise drew the room's items over the exterior. Until the exterior has its own
     slots, Upgrade goes back Inside first (the sheet's items are the room's). */
  function renovate() { if (!window.TOPS_HSLOT) return; if (IO === 'ext' && TOPS_HSLOT.extReady && TOPS_HSLOT.extReady()) { TOPS_HSLOT.open(undefined, 'ext'); return; }   /* the outside's own items, once Career's exterior catalogue is in */
    if (IO === 'ext') { IO = 'int'; render(); setTimeout(() => { try { TOPS_HSLOT.open(); } catch (e) {} }, 60); return; } TOPS_HSLOT.open();   /* Repairs first while the stage has work, else Customise */ }
  // the sheet's Renovation tab: the next stage, now and next, what it costs and the bank after (the panel is the confirmation)
  function renoPanel() {
    const c = career(), hv = H.view(c), nx = hv.homes.find(h => h.state === 'next'), tier = hv.tier;
    // Experience house QA #1: the finished house keeps the sheet's shape: the room, a gold FULLY RENOVATED tag, one way on (Customise)
    if (!nx) return `<span class="k">Stage ${tier + 1} of 7</span><h3>${esc(STAGE[tier])}</h3>
      <div class="ba fin"><span style="background-image:url(${asset('s3/town/art/home/home_int_' + hv.home.id + '.webp')})"><small class="gd">Fully renovated</small></span></div>
      <button type="button" class="ok" data-tb="cz">Customise ${esc(STAGE[tier].replace(/^The /, 'the '))}</button>
      <p class="nt">Every stage is done. What you buy now is for the look of the place.</p>`;
    return `<span class="k">Stage ${tier + 2} of 7</span><h3>${esc(STAGE[tier + 1])}</h3>
      <div class="ba"><span style="background-image:url(${asset('s3/town/art/home/home_int_' + hv.home.id + '.webp')})"><small>Now</small></span><span style="background-image:url(${asset('s3/town/art/home/home_int_' + nx.id + '.webp')})"><small>Next</small></span></div>
      <dl><div><dt>Cost</dt><dd>${money(nx.price)}</dd></div>${(() => { try { const w = H.nextWork && H.nextWork(c); return w && w.jobs ? `<div><dt>Move-in work</dt><dd>${w.jobs} job${w.jobs > 1 ? 's' : ''}, ${money(w.total)}</dd></div>` : ''; } catch (e) { return ''; } })()}${nx.canBuy ? `<div><dt>Bank after</dt><dd>${money(hv.bank - nx.price)}</dd></div>` : `<div><dt>Bank now</dt><dd>${money(hv.bank)}</dd></div>`}</dl>
      ${nx.canBuy ? `<button type="button" class="ok" data-reno="${tier}">Renovate · ${money(nx.price)}</button>` : `<button type="button" class="ok" disabled>Renovate · ${money(nx.price)}</button><p class="nt why">${esc(nx.why || 'Not yet')}</p>`}
      <p class="nt">Looks only. What you've bought moves in with you; your tour money (${money(hv.reserve)}) always stays.</p>`;
  }
  /* Q&D P1: one tap = one stage (Experience's fix, merged with Engine's). Single-flight (a second call inside 1.5 s does nothing) and tied
     to the stage the button was shown for (its tier, or the next stage's id): a call for a stage you've already left does nothing.
     Money only moves through Career's TOPS_HOME.renovate (Career's flag: no fallback charge with the hub's own code when it's missing). */
  let renoBusy = 0;
  function renovateNow(forTier) {
    const now = Date.now(); if (now < renoBusy) { LOG('s4hh_renovate_dup', { why: 'busy' }); return; }
    const c = career(), hv = H.view(c), nx = hv.homes.find(h => h.state === 'next'); if (!nx) return; const tier = hv.tier;
    if (typeof forTier === 'string' && /^\d+$/.test(forTier)) forTier = +forTier;
    if (forTier != null && (typeof forTier === 'number' ? forTier !== tier : forTier !== nx.id)) { LOG('s4hh_renovate_dup', { why: 'stage', forTier, tier }); return; }
    if (typeof H.renovate !== 'function') { toast('Renovations open soon'); LOG('s4hh_reno_off', { to: nx.id }); return; }
    if (!nx.canBuy) { toast(nx.why || 'Not yet'); return; }
    renoBusy = now + 1500;
    const before = asset('s3/town/art/home/home_int_' + hv.home.id + '.webp'), tn = (() => { try { const t = tonight(); return t && !t.live && !t.none && !t.rest ? t.cost || 0 : 0; } catch (e) { return 0; } })();
    /* Career's TOPS_HOME.renovate(c, {tonight}) keeps tonight's entry too (reserve = max(2 trips, tonight)) */
    let r = null; try { r = H.renovate(career(), { tonight: tn }); } catch (e) { r = { ok: false }; } if (!r || !r.ok) { renoBusy = 0; toast((r && r.why) || 'Not yet'); return; }
    try { persist(); } catch (e) {} LOG('s4hh_renovate', { to: nx.id, price: nx.price }); IO = 'int'; render(); reveal(before, asset('s3/town/art/home/home_int_' + nx.id + '.webp'), STAGE[tier + 1]);
  }
  function reveal(a, b, name) { const room = document.querySelector('.s4hh-room'); if (!room) return; const d = document.createElement('div'); d.className = 's4hh-rv'; d.setAttribute('role', 'status');
    d.innerHTML = `<span class="a" style="background-image:url(${a})"></span><span class="b" style="background-image:url(${b})"></span><b>Renovated<small>${esc(name)}</small></b>`; room.appendChild(d);
    setTimeout(() => d.classList.add('go'), 60); setTimeout(() => d.classList.add('out'), 2100); setTimeout(() => d.remove(), 2600); }
  /* Working bee (level reward, tc/levelrewards.js): your mates do ONE quick repair free. It was only usable from one job's button inside the
     outside-repairs sheet, so most players never found it (Hayden, 4.98: 'free house upgrade, no way to use it'). The hub's Free fix chip uses
     one now: the dearest job small enough for the mates (inside or outside), done, with a line saying what they fixed. */
  function bee() { const c = career(); let list = []; try { list = (H.repairs(c) || []).filter(x => x.voucher && !x.done); } catch (e) {}
    if (!list.length) { let cap = 0; try { cap = H.vouchers(c).cap; } catch (e) {} toast(cap ? 'Your mates only do jobs up to ' + money(cap) + '. None that small is left, so the working bee waits.' : 'No working bee to use'); return; }
    list.sort((a, b) => b.price - a.price); const j = list[0]; let r = null; try { r = H.useVoucher(c, j.id); } catch (e) { r = { ok: false }; }
    if (!r || !r.ok) { toast((r && r.why) || 'Not yet'); return; }
    try { persist(); } catch (e) {} LOG('s4hh_bee', { job: j.id, price: j.price }); render(); setTimeout(() => toast('Your mates fixed it: ' + j.n + '. Free.'), 60); }
  function toast(m) { const app = $id('rbApp'); if (!app) return; const o = app.querySelector('.s4hh-toast'); if (o) o.remove(); const t = document.createElement('div'); t.className = 's4hh-toast'; t.setAttribute('role', 'status'); t.textContent = m; app.appendChild(t); setTimeout(() => t.remove(), 2600); }
  /* the TAB on the phone (it lived in the street's TAB door): tonight's prices, a stake, the return; Career's rules (tc/tab.js) do it all */
  const MKN = { match: 'Win your next match', event: 'Win the event', whitewash: 'Win without losing a leg', '180': 'Hit a 180', co100: 'Checkout over 100' };
  const TB = { pick: null, stake: 0 };
  function tabBody() {
    const T = window.TOPS_TOWN, q = T && T.betQuote ? T.betQuote() : null, open = (window.TOPS_TAB && TOPS_TAB.open ? TOPS_TAB.open() : []), last = window.TOPS_TAB && TOPS_TAB.history ? TOPS_TAB.history().slice(-1)[0] : null;
    const slips = open.length ? `<span class="k">Your slips</span><ul class="rv">${open.map(b => `<li><b>${esc(String(b.line || '').replace(/Win tonight/, MKN.match))}</b><span>$${b.stake} staked · ${money(b.pays)} potential return · ${b.inplay ? 'In play' : 'Pending'}</span></li>`).join('')}</ul>` : '';
    const prev = last ? `<p class="nt">Last slip: ${esc(String(last.line || ''))} · ${last.won ? 'won ' + money(last.pays) : last.void ? 'stake back' : 'lost'}</p>` : '';
    if (!q) return `<p>Match bets open once you’ve entered tonight’s event. They close when the match starts.</p>${slips}${prev}`;
    if (!q.markets || !q.markets.length) return `<p>No prices on this night.</p>${slips}${prev}`;
    if (!q.stake.can) return `<p>${q.stake.max <= 0 ? 'Keep your entry and travel: nothing spare to bet.' : 'The smallest bet here is $' + q.stake.min + '.'}</p>${slips}${prev}`;
    const ORD = ['match', 'event', 'whitewash', '180', 'co100'], ms = q.markets.slice().sort((a, b) => ORD.indexOf(a.id) - ORD.indexOf(b.id)), free = ms.filter(m => !m.taken);
    if (!free.length) return `<p>You’re on tonight already.</p>${slips}${prev}`;
    if (!free.find(m => m.id === TB.pick)) TB.pick = free[0].id; const chips = q.stake.chips; if (!(TB.stake >= q.stake.min && TB.stake <= q.stake.max)) TB.stake = chips[0];
    let sl = window.TOPS_TOWN.bet([TB.pick], TB.stake);
    /* over this slip's max (e.g. after a bet): the biggest chip that fits, else the max itself, shown as its own chip so a chip always matches the button */
    if (!sl.ok && sl.maxStake >= q.stake.min && TB.stake > sl.maxStake) { TB.stake = chips.filter(x => x >= q.stake.min && x <= sl.maxStake).pop() || sl.maxStake; sl = window.TOPS_TOWN.bet([TB.pick], TB.stake); }
    const chipsShown = chips.indexOf(TB.stake) >= 0 ? chips : chips.filter(x => x < TB.stake).concat([TB.stake], chips.filter(x => x > TB.stake));
    const nm = m => m.id === 'whitewash' && /set/.test(m.label || '') ? 'Win without losing a set' : MKN[m.id] || m.label;
    return `${slips}<div class="tb-m">${ms.map(m => `<button type="button" class="${m.id === TB.pick ? 'on' : ''}" data-tb="pick" data-m="${esc(m.id)}"${m.taken ? ' disabled' : ''}><b>${esc(nm(m))}${m.taken ? `<small>${m.id === 'event' ? 'You’re already on this event' : 'One slip a match: you’re on tonight'}</small>` : ''}</b><span>×${(+m.mult).toFixed(2)}</span></button>`).join('')}</div>
      <span class="k">Stake · max $${(sl.maxStake || q.stake.max).toLocaleString('en-NZ')} · ${money(q.stake.reserve)} kept for travel</span><div class="tb-s">${chipsShown.map(x => `<button type="button" class="${TB.stake === x ? 'on' : ''}" data-tb="stake" data-s="${x}"${x > (sl.maxStake || q.stake.max) ? ' disabled' : ''}>$${x.toLocaleString('en-NZ')}</button>`).join('')}</div>
      ${sl.ok ? `<dl><div><dt>Return</dt><dd>${money(sl.pays)}</dd></div><div><dt>Profit</dt><dd>${money(sl.profit)}</dd></div></dl>${sl.home && sl.home.closer > 0 ? `<p class="nt">A win gets you ${money(sl.home.closer)} closer to your next renovation.</p>` : ''}<button type="button" class="ok" data-tb="place">Place $${TB.stake.toLocaleString('en-NZ')}</button>` : `<p>${esc(sl.why || 'Not on')}</p>`}
      ${chipsShown.some(x => x > (sl.maxStake || q.stake.max)) ? `<p class="nt">Greyed stakes are over this slip’s limit (your open slips and travel money count).</p>` : ''}<p class="nt">Prices come from your recent form against his, with the house’s cut. The Circuit’s result settles it.</p>`;
  }
  function tabSheet() {
    const d = sheet(`<span class="k">My Phone · Match bets</span><h3>Match bets</h3><p class="disc">Simulated betting · game money only</p><div class="tb">${tabBody()}</div><button type="button" class="no" data-x>Back</button>`, () => {}); if (!d) return; d.classList.add('s4hh-tab');
    d.addEventListener('click', ev => { const b = ev.target.closest('[data-tb]'); if (!b || b.disabled) return; ev.stopPropagation(); const a = b.dataset.tb;
      if (a === 'pick') TB.pick = b.dataset.m; else if (a === 'stake') TB.stake = +b.dataset.s;
      else if (a === 'place') { b.disabled = true; const r = window.TOPS_TOWN.placeBet([TB.pick], TB.stake); if (!r || !r.ok) { toast((r && r.why) || 'Not placed'); } else { toast(`$${r.bet.stake} staked. Potential return ${money(r.bet.pays)}.`); try { TOPS_RB.render(); } catch (e) {} } }
      const box = d.querySelector('.tb'); if (box) box.innerHTML = tabBody(); });
  }
  function mini(title, body) { sheet(`<span class="k">My Phone</span><h3>${esc(title)}</h3>${body}<button type="button" class="no" data-x>Back</button>`, () => {}); }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#rbApp [data-hh]'); if (!b || b.disabled) return; if (HELD && HELD === b) { HELD = null; ev.preventDefault(); return; } HELD = null; const a = b.dataset.hh; LOG('s4hh_' + a, {});
    if (b.classList.contains('s4hh-mk') && !b.dataset.go) { ev.preventDefault(); ev.stopPropagation(); const h = b.closest('.s4hh'); if (h) h.classList.remove('lbl'); b.classList.add('tap'); b.dataset.go = '1';
      const still = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })(); setTimeout(() => { delete b.dataset.go;
        /* the home may have been drawn again in these 150 ms (the portrait refresh does it every 2.5 s while figures load): the pressed button is gone then and its click went nowhere. The same spot on the new drawing takes it. */
        const t = b.isConnected ? b : document.querySelector(`#rbApp:not([hidden]) .s4hh-mk[data-hh="${a}"]`); if (!t || t.disabled) return; t.dataset.go = '1'; t.click(); delete t.dataset.go; }, still ? 0 : 150); return; }
    try {
      if (a === 'book') book(b);
      else if (a === 'play' || a === 'next') { b.disabled = true; setTimeout(() => { try { if (a === 'play') TOPS_S3.play(); else window.playNext(); } catch (e) { b.disabled = false; } }, 0); }
      else if (a === 'change' || a === 'phone') TOPS_RB.open('circuit');
      else if (a === 'board') TOPS_RB.open('practice');
      else if (a === 'shelf') TC_API.cabinet();
      else if ((a === 'cardroom' || a === 'cards') && window.TOPS_S4CR && nhId() && TOPS_S4CR.open(nhId())) { /* new home: the Card Room screen */ }
      else if (a === 'cards' || a === 'cardroom') TC_API.binder();
      else if (a === 'homes') homesSheet();
      else if (a === 'renovate') renovate();
      else if (a === 'bee') bee();
      else if (a === 'int' || a === 'ext') { if (IO !== a) { IO = a; render(); } }
      else if (a === 'ph-events') { const e = document.querySelector('#rbMain .s4h-post, #rbMain [data-s3book]'); if (e) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      else if (a === 'ph-tab') { if (window.TOPS_TAB_SHUT) toast('Match bets open in an update soon'); else tabSheet(); }
      else if (a === 'ph-rivals') { const L = window.TOPS_LIVING, rs = L && !L.off && L.rivals ? L.rivals() : null, list = rs ? (Array.isArray(rs) ? rs : Object.values(rs)) : [];
        mini('Rivals', list.length ? `<ul class="rv">${list.slice(0, 6).map(r => `<li><b>${esc(r.name || r.n || '')}</b><span>${r.won || 0}–${r.lost || 0}</span></li>`).join('')}</ul>` : '<p>Play the same player twice and they go on this list, with your head-to-head.</p>'); }
      else if (a === 'ph-back') { const L = window.TOPS_LIVING, ed = L && !L.off && L.latest ? L.latest() : null;
        mini('The Back Page', ed ? `<p class="bp">${esc(hl(ed.lead))}</p>${(ed.stories || []).slice(0, 3).map(s => `<p>${esc(hl(s))}</p>`).join('')}` : '<p>The first edition prints at the end of your first week.</p>'); }
    } catch (e) { console.warn('s4 house', e); } }, true);
  // hold a hotspot: its name shows (the first two visits show them all)
  let holdT = 0, HELD = null; document.addEventListener('pointerdown', ev => { const sp = ev.target.closest && ev.target.closest('#rbApp .s4hh-mk'); if (!sp) return; clearTimeout(holdT); holdT = setTimeout(() => { HELD = sp; sp.classList.add('show'); setTimeout(() => sp.classList.remove('show'), 1800); }, 450); }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(holdT), true));
  // nav count badge hook: TOPS_NAV.badge('circuit', 3) puts a red count on that tab (0 or none clears it); survives redraws
  const NAVN = {}; function navPaint() { try { document.querySelectorAll('#rbTabs button[data-t]').forEach(b => { const n = NAVN[b.dataset.t] | 0; if (n > 0) b.dataset.n = n > 9 ? '9+' : String(n); else b.removeAttribute('data-n'); }); } catch (e) {} }
  window.TOPS_NAV = { badge(t, n) { NAVN[t] = n | 0; navPaint(); }, get: t => NAVN[t] | 0 };
  // after each draw: the Home and Phone icons in the bottom nav, the card art
  const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); try {
      navPaint(); const h = document.querySelector('#rbTabs [data-t="home"]'); if (h && !h.querySelector('svg')) h.insertAdjacentHTML('afterbegin', IC.home);
      const p = document.querySelector('#rbTabs [data-t="circuit"]'); if (p && !p.dataset.s4ph && !MENU2) { p.dataset.s4ph = '1'; const s = p.querySelector('svg'); if (s) s.outerHTML = IC.phone.replace('<svg ', '<svg aria-hidden="true" '); else p.insertAdjacentHTML('afterbegin', IC.phone); }
      if (document.querySelector('#rbMain button.rb-row[data-drill]') && window.TOPS_S4HUB && TOPS_S4HUB.practice) TOPS_S4HUB.practice();   /* Practice is off the nav now (the dartboard opens it): its S4 look still applies */
      if (document.querySelector('.s4hh')) { $id('rbApp').classList.add('s4hh-on'); setTimeout(cardArt, 400); setTimeout(moveOffer, 1200); fitMarks(); try { window.TOPS_HSLOT && TOPS_HSLOT.fit(); } catch (e) {} try { fitNew(); } catch (e) {} try { window.TOPS_HSLOT && TOPS_HSLOT.reapply && TOPS_HSLOT.reapply(); } catch (e) {} clearTimeout(window.__s4hhLbl); window.__s4hhLbl = setTimeout(() => { const h = document.querySelector('#rbApp .s4hh.lbl'); if (h) h.classList.add('lbl-out'); }, 5000); } else { const a = $id('rbApp'); if (a) a.classList.remove('s4hh-on'); }
    } catch (e) {} return r; };
  // a match starts: the room goes (its plate and card art are freed; the hub draws it again when you're back)
  if (typeof window.beginMatch === 'function') { const _bm = window.beginMatch; window.beginMatch = function () { try { const h = document.querySelector('#rbApp .s4hh'); if (h) { h.querySelectorAll('img').forEach(i => { i.removeAttribute('src'); }); h.remove(); } } catch (e) {} return _bm.apply(this, arguments); }; }
  window.__s4hhCards = () => { try { return cardsOwned(); } catch (e) { return []; } };
  /* Q&D house gates hook (G9 + the contract in tests/s4-house-gates.js): what the house hub shows right now, read from the hub itself.
     tonight.action: enter (book + pay), walkon (you're in: next round, free), recover (nothing affordable: the Circuit finds a match), rest (no event this week), none (no card).
     shelf: the trophies standing on the shelf (your own trophy cabinet, newest 3); wall: the cards pinned on the card wall (your newest owned, as drawn);
     wallKind 'prints' when framed prints are on the wall instead of your cards. own: what you have in total, so a gate can check the room only shows real ones. */
  function view() { try { const hh = document.querySelector('#rbApp .s4hh'); const t = tonight() || {}, v = window.TOPS_S3 && TOPS_S3.view(), lv = v && v.live, b = hh && hh.querySelector('[data-hh="book"],[data-hh="play"],[data-hh="next"]'), k = b && b.dataset.hh;
      const action = !b ? 'none' : k === 'play' ? 'walkon' : k === 'book' ? 'enter' : t.rest ? 'rest' : 'recover';
      const st = TC_API.st(), troph = (st.troph || []).map(x => x.id), L = TC_API.D.TROPHIES, own = Object.keys(st.own || {}).filter(id => st.own[id] > 0);
      const shelf = hh ? [...hh.querySelectorAll('.s4hh-at-shelf .tro img')].map((e, i) => { const w = (window.TOPS_S4TROPH && TOPS_S4TROPH.newest ? TOPS_S4TROPH.newest(st, L, 3) : L.filter(x => troph.includes(x.id)).slice(-3))[i]; return w ? w.id : '?'; }) : [];
      const wall = hh ? [...hh.querySelectorAll('.s4hh-at-cards .cw [data-card]')].map(e => e.dataset.card) : [];
      return { stage: hh ? +hh.dataset.stage : null, home: hh ? hh.dataset.home : null, view: IO === 'ext' ? 'outside' : 'inside',
        tonight: { label: t.ev || null, cost: action === 'walkon' ? 0 : (t.cost != null ? t.cost : null), opp: lv && lv.opp ? lv.opp.name : null, round: lv ? lv.roundName : null, action, cardText: b ? b.textContent.replace(/\s+/g, ' ').trim() : '' },
        hotspots: hh ? [...hh.querySelectorAll('.s4hh-mk')].map(e => e.dataset.hh === 'cards' ? 'wall' : e.dataset.hh) : [], shelf, wall, wallKind: window.TOPS_HSLOT && TOPS_HSLOT.equipped && TOPS_HSLOT.equipped('frames') ? 'prints' : 'cards',
        own: { trophies: troph.length, cards: own.length }, pose: (hh && (hh.querySelector('.s4hh-me') || {}).dataset || {}).pose || null }; } catch (e) { return { err: e.message }; } }
  window.TOPS_S4HOUSE = { on: true, nh: nhId, tz: id => NH_TZ[id], ranked: troRanked, trophyHtml: trophyZone, bee, tonight, npc, house, STAGE, renoPanel, renovate: renovateNow, toast, view, open: () => { try { TOPS_RB.open('home'); } catch (e) {} } };
  if (!window.TOPS_HOUSE) window.TOPS_HOUSE = { view };   /* the name Q&D's gate harness reads first */
})();
/* Hayden 18:30 (live 4.56): the header, the walk-on strap and the pre-match card said "YOU". Source: a player who never typed a name in
   the creator keeps save.name = 'You' (the creator's default), while the signed-in account has the real one. Season 4: when the save's
   name is empty or 'You' and the account has a name, the save takes the account's first name (as the game's own netUserName gives it), once;
   every screen reads save.name, so they all follow. A name the player typed is never touched. */
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG) return;
  const blank = n => !n || /^\s*you\s*$/i.test(String(n));
  /* ChatGPT 8.3 P1s: once per account (a later rename to 'You' is the player's choice and stays), only for the account that owns this save
     (the signed-in user is the save's cloud user), and nothing new is exposed: leaderboards already show the account's name (lbName). */
  function adopt() { try { if (typeof save === 'undefined' || !save || !blank(save.name)) return true;
      const u = typeof NET !== 'undefined' && NET && NET.user, id = u && u.id; if (!id) return false;
      if (save.cloudUser && save.cloudUser.id && save.cloudUser.id !== id) return false;
      /* Producer 20:03 (Experience takes it): no once-only guard. The creator turns an empty name box into 'You' again (a new career, an
         edited look), and that must not bring YOU back; a player who really wants to be called 'You' is not a case worth the bug. */
      const n = (typeof netUserName === 'function' && netUserName()) || (save.cloudUser && save.cloudUser.name) || ''; if (blank(n)) return false; save.s4nameFrom = id;
      save.name = String(n).trim().slice(0, 16); try { const Q = window.TOPS_S4SAVE && TOPS_S4SAVE.quiet; Q ? Q(() => persist()) : persist(); } catch (e) {}   /* stored here; not the player's progress, so it is never sent by itself */
      /* a match already set up with the old name (the walk-on strap and the pre-match card read the player's own entry) */
      try { if (typeof S !== 'undefined' && S && S.p && S.p[0] && !S.p[0].ai && blank(S.p[0].name)) { S.p[0].name = save.name; if (blank(S.p[0].disp)) S.p[0].disp = save.name; } } catch (e) {} try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log('s4_name_adopt', { len: save.name.length }); } catch (e) {}
      try { if (window.TOPS_RB && TOPS_RB.render && document.getElementById('rbApp') && !document.getElementById('rbApp').hidden) TOPS_RB.render(); } catch (e) {} return true; } catch (e) { return false; } }
  /* the account signs in after boot, and the creator can put 'You' back at any time: a cheap check every 2 s (it returns at once while the
     name is real), and straight away when a match is set up */
  setInterval(adopt, 2000); adopt();
  try { if (typeof beginMatch === 'function') { const _bm = beginMatch; window.beginMatch = beginMatch = function () { adopt(); const r = _bm.apply(this, arguments); adopt(); return r; }; } } catch (e) {}
  window.TOPS_S4NAME = { adopt };
})();
/* RESET MY HOUSE (Producer 21:51, Hayden: 'reset my house so I can test repairs'). A row in the Season 4 ☰ menu: after a confirm inside the
   sheet, the house you live in goes back to move-in day, every inside and outside repair job not done (Career's own move-in rule: the
   stage's repair state is cleared to 'pending' and TOPS_HOME rebuilds the job list from the art that has landed). Money, level, career,
   cards, owned and equipped items all stay. This device's save (persist), like any other change. Behind ?s4=1. */
(function () {
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { return localStorage.getItem('tops_s4') === '1' || new URLSearchParams(location.search).get('s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG) return;
  const IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M9 20v-5h6v5"/></svg>';
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  function reset() { try { const c = career(), H = window.TOPS_HOME; if (!c || !H) return false; const hv = H.view(c), sid = hv.home.id;
      c.home.repair = c.home.repair && typeof c.home.repair === 'object' ? c.home.repair : {}; c.home.repair[sid] = { pending: 1, done: [] };
      const n = (H.repairs(c) || []).length; try { persist(); } catch (e) {} LOG('s4_house_reset', { stage: sid, jobs: n });
      try { if (window.TOPS_RB && TOPS_RB.render) TOPS_RB.render(); } catch (e) {} return n; } catch (e) { return false; } }
  function add(tries) { if (window.TOPS_LOOKHOME) return; /* Your Place has no repairs to put back: the row said '6 repairs to do' about a house nobody can see (25 Dec) */ const m = document.getElementById('rbMenuSheet'); if (!m || m.querySelector('[data-s4reset]')) return;
    const rows = m.querySelector('.s4r-rows'); if (!rows && (tries | 0) < 8) { setTimeout(() => add((tries | 0) + 1), 50); return; }
    let nm = 'your house'; try { nm = (window.TOPS_S4HOUSE && TOPS_S4HOUSE.STAGE && TOPS_S4HOUSE.STAGE[TOPS_HOME.view(career()).tier]) || nm; } catch (e) {}
    const b = document.createElement('button'); b.type = 'button'; b.dataset.s4reset = '1'; b.className = rows ? 's4r-row' : '';
    b.innerHTML = rows ? `<span class="ic">${IC}</span><span class="tx"><b>Reset my house</b><small>Back to move-in day. Money and items stay</small></span><span class="ch">›</span>` : 'Reset my house';
    b.addEventListener('click', ev => { ev.stopPropagation(); if (m.querySelector('.s4rs-cf')) return;
      const cf = document.createElement('div'); cf.className = 's4rs-cf'; cf.setAttribute('role', 'alertdialog'); cf.setAttribute('aria-label', 'Reset your house?');
      cf.innerHTML = `<b>Reset ${nm.replace(/</g, '&lt;')}?</b><p>Every repair, inside and out, goes back to not done, like move-in day. Your money, level, career, cards and items all stay.</p><div><button type="button" data-no>Cancel</button><button type="button" data-yes>Reset house</button></div>`;
      b.after(cf); cf.querySelector('[data-no]').focus();
      cf.addEventListener('click', e2 => { e2.stopPropagation(); if (e2.target.closest('[data-no]')) { cf.remove(); b.focus(); return; }
        if (e2.target.closest('[data-yes]')) { const n = reset(); cf.innerHTML = n === false ? '<b>Couldn’t reset the house</b><p>Nothing was changed.</p>' : `<b>House reset</b><p>${n} repair${n === 1 ? '' : 's'} to do. Have a look on the home screen.</p>`; setTimeout(() => { try { const s = document.getElementById('rbMenuSheet'); if (s) s.remove(); } catch (x) {} }, 1600); } }); });
    (rows || m).appendChild(b); }
  const obs = () => { const app = document.getElementById('rbApp'); if (!app) return setTimeout(obs, 600); new MutationObserver(() => add(0)).observe(app, { childList: true }); };
  obs(); window.TOPS_S4RESET = { reset };
})();
