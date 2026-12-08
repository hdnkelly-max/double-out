// Season 4 LEGENDS (Engine). SLICE 1: the final ceremony. ON for everyone; it has its own switch, tops_s4cer ('0' = off; ?s4cer=0
// turns it off on this device, ?s4cer=1 back on). It doesn't read or write the shared S4 test flag (tops_s4), which is only for
// S4 work still in testing.
// Win a Circuit final and, after the last dart, the caller calls the championship, the camera
// comes round to you, you lift the trophy. The Pub (Kauri Cup): a pint in the other hand, a photo flash, and the photo hangs on the
// Kauri Arms wall from then on. The Palace (Sid Waddell Trophy): a two-handed lift, confetti, pyro. Every other final: the lift and
// confetti scaled to the level. Tap to skip at any point. During a final the trophy stands beside the oche, in the player pane.
// Money, points, the result and the save are decided before any of this starts (it runs after endMatch); it only holds the result
// screen back. Nothing runs on a throw frame: the in-match trophy is built once at match start
// (static: 5 draw calls at the Pub = table 1, cup 2, pint 2; 4 elsewhere = plinth 2, trophy 2; measured by tests/s4-final.js).
window.TOPS_S4CER = (() => { try { const q = new URLSearchParams(location.search).get('s4cer'); if (q === '1' || q === '0') localStorage.setItem('tops_s4cer', q); return localStorage.getItem('tops_s4cer') !== '0'; } catch (e) { return true; } })();
(function () {
  'use strict';
  const API = { _calls: [], on: () => !!window.TOPS_S4CER, state: () => ({ idle: true, off: true, stage: false }), wall: () => [] };
  window.TOPS_S4 = API;
  API.l2 = () => null;   // Director doc 100: the two-hand lift's numbers while it is up (set below)
  if (!window.TOPS_S4CER) return;
  const T = window.THREE; if (!T) return;
  const OZ = 2.37;   // the oche line (game4 OCHE_Z)
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };
  const q = () => (typeof V !== 'undefined' && V && V._qa) || null;   // V is a top-level const (not on window)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---------- per level ----------
  // kind: pub (cup + pint + photo), mid (silver cup, confetti scaled), palace (big two-handed lift, confetti, pyro)
  const LV = [
    { kind: 'pub', cup: 'kauri', name: 'The Kauri Cup', line: 'Kauri Arms Champion', conf: 0, pyro: 0, dur: 10300 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Club Champion', conf: 260, pyro: 0, dur: 8400 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Opens Champion', conf: 420, pyro: 0, dur: 8400 },
    { kind: 'mid', cup: 'silver', name: null, line: 'National Champion', conf: 620, pyro: 0, dur: 8400 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Trans-Tasman Champion', conf: 820, pyro: 0, dur: 8400 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Tour Card Champion', conf: 900, pyro: 0, dur: 8400 },
    { kind: 'palace', cup: 'sid', name: 'The Sid Waddell Trophy', line: 'World Champion', conf: 1400, pyro: 1, dur: 9400 }
  ];
  const lvOf = s0 => Math.max(0, Math.min(6, (s0 && s0.s3 && s0.s3.level) | 0));
  const isFinal = s0 => !!(s0 && s0.s3 && s0.s3.round === 'F' && !s0.practice && !s0.online && !s0.drill && typeof ui !== 'undefined' && ui.mode === 'career');
  const evName = s0 => { try { const C = window.TOPS_S3 && TOPS_S3._circ && window.TOPS_CIRCUIT; const e = C && C.eventOf ? C.eventOf(s0.s3.id) : null; if (e && e.n) return e.n; } catch (e) {} try { return (s0.tier && s0.tier.venue) || ''; } catch (e) { return ''; } };

  // ---------- models (built in code, shared by the in-match plinth and the ceremony) ----------
  const own = [];   // geometries/materials/textures we made, disposed when the match's models go
  const mk = o => { own.push(o); return o; };
  function lathe(pts, seg) { return mk(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 28)); }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = mk(new T.CanvasTexture(c)); t.encoding = T.sRGBEncoding; t.anisotropy = 2; return t; }
  // one geometry per material: merge non-indexed copies (position, normal, uv), so a trophy is one draw call per material
  function merge(list) {
    const parts = list.map(([g, m]) => { let x = g.index ? g.toNonIndexed() : g.clone(); if (m) x.applyMatrix4(m); if (!x.attributes.uv) x.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); return x; });
    let n = 0; parts.forEach(p => n += p.attributes.position.count); const col = list.some(l => l[2] != null);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), K = col ? new Float32Array(n * 3) : null; let o = 0; const c = new T.Color();
    parts.forEach((p, i) => { const k = p.attributes.position.count; P.set(p.attributes.position.array, o * 3); N.set(p.attributes.normal.array, o * 3); U.set(p.attributes.uv.array, o * 2);
      if (K) { c.set(list[i][2] != null ? list[i][2] : 0xffffff); for (let v = 0; v < k; v++) { K[(o + v) * 3] = c.r; K[(o + v) * 3 + 1] = c.g; K[(o + v) * 3 + 2] = c.b; } }
      o += k; p.dispose(); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); if (K) g.setAttribute('color', new T.BufferAttribute(K, 3)); g.computeBoundingSphere(); return mk(g);
  }
  const M4 = (x, y, z, rx, ry, rz, s) => { const m = new T.Matrix4(); m.compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(s || 1, s || 1, s || 1)); return m; };
  const handle = (r, tube, x, y, flip) => [mk(new T.TorusGeometry(r, tube, 8, 18, Math.PI * 1.1)), M4(x, y, 0, 0, flip ? Math.PI : 0, flip ? Math.PI * .95 : -Math.PI * .05)];
  function mats() {
    const env = (q() && q().scene && q().scene.environment) || null;
    return {
      gold: mk(new T.MeshStandardMaterial({ color: 0xffcf6a, metalness: 1, roughness: .22, envMap: env, envMapIntensity: 1.3 })),
      silver: mk(new T.MeshStandardMaterial({ color: 0xe8ecef, metalness: 1, roughness: .16, envMap: env, envMapIntensity: 1.35 })),
      brass: mk(new T.MeshStandardMaterial({ color: 0xd8a24a, metalness: 1, roughness: .3, envMap: env, envMapIntensity: 1.2 })),
      kauri: mk(new T.MeshStandardMaterial({ color: 0x7a3f1d, metalness: 0, roughness: .45, envMap: env, envMapIntensity: .6 })),
      ebony: mk(new T.MeshStandardMaterial({ color: 0x141414, metalness: .2, roughness: .35, envMap: env, envMapIntensity: .8 }))
    };
  }
  // the cup shape: foot, stem, knop, bowl; s = scale, w = bowl width
  function cupProfile(s, w) { return [[0, 0], [.07, 0], [.07, .01], [.05, .018], [.022, .034], [.016, .07], [.03, .08], [.017, .094], [.018, .106], [.035, .118], [.072 * w, .148], [.094 * w, .19], [.1 * w, .232], [.106 * w, .238], [.1 * w, .238], [.09 * w, .19], [0, .165]].map(p => [p[0] * s, p[1] * s]); }
  // The Kauri Cup: a brass two-handled cup on a turned kauri base with a brass band (≈ 0.34 m)
  function kauriCup(M) {
    const g = new T.Group(); const base = lathe([[0, 0], [.085, 0], [.085, .012], [.078, .016], [.078, .05], [.07, .056], [.06, .062], [0, .062]]);
    const band = lathe([[.0795, .028], [.081, .028], [.081, .04], [.0795, .04]]);
    const cup = lathe(cupProfile(1.05, 1), 30);
    const metal = merge([[cup, M4(0, .062, 0)], handle(.036, .006, .1, .062 + .19, false), handle(.036, .006, -.1, .062 + .19, true), [band, null]]);
    g.add(new T.Mesh(merge([[base, null]]), M.kauri), new T.Mesh(metal, M.brass)); base.dispose(); band.dispose(); cup.dispose();
    g.userData.h = .062 + .25; g.userData.grip = .062 + .02; g.userData.handleY = .062 + .19; return g;
  }
  // a silver two-handled cup on a black base (the levels between)
  function silverCup(M, s) {
    const g = new T.Group(); const base = lathe([[0, 0], [.09, 0], [.09, .05], [.075, .058], [.075, .07], [0, .07]].map(p => [p[0] * s, p[1] * s]));
    const cup = lathe(cupProfile(1.15 * s, 1.05), 30);
    g.add(new T.Mesh(merge([[base, null]]), M.ebony), new T.Mesh(merge([[cup, M4(0, .07 * s, 0)], handle(.04 * s, .007 * s, .115 * s, (.07 + .22) * s, false), handle(.04 * s, .007 * s, -.115 * s, (.07 + .22) * s, true)]), M.silver));
    base.dispose(); cup.dispose(); g.userData.h = .36 * s; g.userData.grip = .09 * s; g.userData.handleY = (.07 + .22) * s; return g;
  }
  // The Sid Waddell Trophy (our own design): a big silver lidded cup, tall flared handles, a dart finial, on a stepped black base (≈ 0.62 m)
  function sidTrophy(M) {
    const g = new T.Group(); const s = 1.55;
    const base = lathe([[0, 0], [.13, 0], [.13, .045], [.115, .05], [.115, .09], [.1, .098], [.1, .11], [0, .11]]);
    const trim = lathe([[.1155, .062], [.118, .062], [.118, .074], [.1155, .074]]);
    const cup = lathe(cupProfile(s, 1.02), 36);
    const lid = lathe([[0, 0], [.105, 0], [.105, .008], [.085, .02], [.04, .05], [.016, .062], [.026, .072], [.012, .084], [0, .1]].map(p => [p[0] * s, p[1] * s]), 30);
    const top = .11 + .238 * s;
    const fin = mk(new T.ConeGeometry(.012, .07, 10)), barrel = mk(new T.CylinderGeometry(.01, .012, .06, 10));
    const hr_ = .042 * s * .9, hx_ = .094 * 1.02 * s + hr_ * .62; const hd = [[.042, .008, hx_, .11 + .19 * s, false], [.042, .008, -hx_, .11 + .19 * s, true]];   /* ChatGPT r2: the handles sat off the bowl */
    const metal = merge([[cup, M4(0, .11, 0)], [lid, M4(0, top, 0)], [fin, M4(0, top + .1 * s + .08, 0, Math.PI)], [barrel, M4(0, top + .1 * s + .02, 0)], [trim, null],
      ...hd.map(h => handle(h[0] * s * .9, h[1] * s, h[2], h[3], h[4]))]);
    g.add(new T.Mesh(merge([[base, null]]), M.ebony), new T.Mesh(metal, M.silver)); [base, trim, cup, lid, fin, barrel].forEach(x => x.dispose());
    g.userData.h = top + .1 * s + .12; g.userData.grip = .11 + .05; g.userData.handleY = .11 + .19 * s; return g;
  }
  // a pint: glass shell (see-through), beer, head. Its own small group so it can ride the hand.
  // two draw calls (Q&D: it was five): the beer, its head and the rim in one opaque mesh (vertex colours), the glass in one see-through mesh
  function pint() {
    const g = new T.Group();
    const glass = mk(new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: .05, transparent: true, opacity: .2, depthWrite: false }));
    const fill = mk(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .35 }));
    const beer = mk(new T.CylinderGeometry(.039, .032, .118, 18)), foam = mk(new T.CylinderGeometry(.042, .039, .034, 18)), rim = mk(new T.TorusGeometry(.043, .0025, 6, 24));
    const sh = mk(new T.CylinderGeometry(.043, .034, .16, 18, 1, true)), bt = mk(new T.CylinderGeometry(.034, .034, .012, 18));
    g.add(new T.Mesh(merge([[beer, M4(0, .071, 0), 0xb85a08], [foam, M4(0, .147, 0), 0xfff4dc], [rim, M4(0, .16, 0, Math.PI / 2), 0xf4f6f8]]), fill));
    const gl = new T.Mesh(merge([[sh, M4(0, .08, 0)], [bt, M4(0, .006, 0)]]), glass); gl.renderOrder = 2; g.add(gl);
    g.userData.h = .17; return g;
  }
  // what the trophy stands on during the final: a round pub table (Pub), a stepped black plinth with a lit gold band (Palace), a plinth (others)
  function stand(M, kind) {
    const g = new T.Group();
    if (kind === 'pub') {
      const top = lathe([[0, 0], [.3, 0], [.3, .035], [0, .035]], 32), post = mk(new T.CylinderGeometry(.04, .05, .96, 12)), foot = lathe([[0, 0], [.22, 0], [.2, .03], [.06, .05], [0, .05]], 24);   /* a tall bar leaner */
      g.add(new T.Mesh(merge([[top, M4(0, .99, 0)], [post, M4(0, .51, 0)], [foot, null]]), M.kauri)); [top, foot].forEach(x => x.dispose()); g.userData.top = 1.025;
    } else {
      const tall = kind === 'palace'; const H = tall ? 1.0 : .92;
      const p1 = mk(new T.BoxGeometry(.5, .08, .5)), p2 = mk(new T.CylinderGeometry(.19, .22, H - .16, 24)), p3 = mk(new T.CylinderGeometry(.24, .24, .08, 28));
      g.add(new T.Mesh(merge([[p1, M4(0, .04, 0)], [p2, M4(0, .08 + (H - .16) / 2, 0)], [p3, M4(0, H - .04, 0)]]), M.ebony));
      const ring = mk(new T.TorusGeometry(.241, .008, 6, 40)); g.add(new T.Mesh(merge([[ring, M4(0, H - .06, 0, Math.PI / 2)]]), tall ? M.gold : M.silver));
      g.userData.top = H;
    }
    return g;
  }
  function trophyFor(M, cfg, lv) { return cfg.cup === 'kauri' ? kauriCup(M) : cfg.cup === 'sid' ? sidTrophy(M) : silverCup(M, .9 + lv * .05); }
  function disposeOwn() { while (own.length) { const o = own.pop(); try { o.dispose(); } catch (e) {} } }

  // ---------- the trophy beside the oche during a final ----------
  // static: built once at match start, placed where the player pane (and the opponent's) sees it, never touched on a throw
  const TSC = 1.5, PSC = 1.35;   // the toy figures' scale: a real-size cup reads as an egg cup in their hands
  let STAGE = null;   // {grp, stand, trophy, pint, M, cfg, lv}
  function stageBuild(s0) {
    const Q = q(); if (!Q || !Q.scene) return null; const lv = lvOf(s0), cfg = LV[lv];
    const M = mats(), grp = new T.Group(); grp.name = 's4_final_stand';
    const st = stand(M, cfg.kind === 'palace' ? 'palace' : cfg.kind === 'pub' ? 'pub' : 'plinth'), tr = trophyFor(M, cfg, lv); tr.scale.setScalar(window.TOPS_S4TS || TSC); tr.position.y = st.userData.top; grp.add(st, tr);
    let pt = null; if (cfg.kind === 'pub') { pt = pint(); pt.scale.setScalar(window.TOPS_S4PS || PSC); pt.position.set(-.19, st.userData.top, .1); grp.add(pt); tr.position.x = .07; }
    // beside and behind the thrower, toward the pane's right edge (face cam: from the board side, 2.3 m out); the board pane never sees it
    const P = window.TOPS_S4POS || [1.13, 0, OZ + 1.77]; grp.position.set(P[0], P[1], P[2]); grp.rotation.y = window.TOPS_S4ROT != null ? TOPS_S4ROT : -2.4;   /* 1.5 m behind the oche, clear of the waiting opponent (1.8, oche) */
    grp.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    Q.scene.add(grp); STAGE = { grp, stand: st, trophy: tr, pint: pt, M, cfg, lv }; return STAGE;
  }
  function stageDrop() { const s = STAGE; STAGE = null; if (!s) return; try { s.grp.parent && s.grp.parent.remove(s.grp); } catch (e) {} disposeOwn(); }

  // ---------- audio ----------
  const AUD = { buf: {}, want: {} };
  function audLoad(name, url) { try { if (AUD.buf[name] || AUD.want[name] || typeof AU === 'undefined' || !AU.ctx) return; AUD.want[name] = 1; fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(b => b ? AU.ctx.decodeAudioData(b) : null).then(x => { if (x) AUD.buf[name] = x; }).catch(() => {}); } catch (e) {} }
  /* FREEZE: the ceremony's crowd takes are decoded at boot with the caller clips, not on the match's last leg */
  /* 9 Dec (Engine, slow-network run): these takes are for the ceremony at a leg's end, but the boot asked for them first, so on a slow line (0.7 Mbps) they took the bandwidth
     the opponent's figure needed (0.85 MB of crowd takes landed just before the opponent and delayed the first playable throw by about ten seconds). Wait for the first dart
     of this page (or 40 s) and load them then; the ceremony asks for them itself if they are still missing. */
  let preWait = 0;
  window.TOPS_S4PRE = () => { try {
    const go = () => { try { if (!AUD.buf.crowd) audLoad('crowd', 'assets/voice/crowd_' + (1 + (Math.random() * 4 | 0)) + '.mp3'); if (!AUD.buf.pub) audLoad('pub', 'assets/voice/pub_' + (1 + (Math.random() * 5 | 0)) + '.mp3'); } catch (e) {} };
    if (preWait) return; preWait = 1; const d0 = (typeof save !== 'undefined' && save && save.darts) | 0, cap = (+window.TOPS_S4PRE_CAP || 40), t0 = Date.now();
    const iv = setInterval(() => { try { const d = (typeof save !== 'undefined' && save && save.darts) | 0; if (d > d0 || Date.now() - t0 > cap * 1000) { clearInterval(iv); go(); } } catch (e) { clearInterval(iv); go(); } }, 500);
  } catch (e) {} };
  function audPlay(name, vol, at, rate) { try { if (typeof AU === 'undefined' || !AU.on || !AU.ctx || !AUD.buf[name]) return null; const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = AUD.buf[name]; if (rate) s.playbackRate.value = rate; g.gain.value = vol || 1; s.connect(g); g.connect(AU.master || c.destination); s.start(c.currentTime + (at || 0)); return { s, g }; } catch (e) { return null; } }
  // a crowd take swelling over the ceremony (Lee's recordings: pub takes at the Pub, the big crowd elsewhere)
  function crowdSwell(lv, dur) { const n = lv === 0 ? 'pub' : 'crowd'; const r = audPlay(n, 0); if (!r) return null; try { const c = AU.ctx, t = c.currentTime, G = r.g.gain, top = lv === 0 ? .55 : .5 + lv * .05; G.setValueAtTime(0, t); G.linearRampToValueAtTime(top, t + .6); G.setValueAtTime(top, t + dur / 1000 - 1.2); G.linearRampToValueAtTime(0, t + dur / 1000); r.s.stop(t + dur / 1000 + .1); } catch (e) {} return r; }
  function synth(kind) {   // pyro whoosh, confetti cannon, camera shutter: short noise shapes, no files
    try { if (typeof AU === 'undefined' || !AU.on || !AU.ctx) return; const c = AU.ctx, t = c.currentTime, len = kind === 'pyro' ? 1.1 : kind === 'pop' || kind === 'lamp' ? .35 : .12;
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(), g = c.createGain(); s.connect(f); f.connect(g); g.connect(AU.master || c.destination);
      if (kind === 'pyro') { f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + .25); f.frequency.exponentialRampToValueAtTime(500, t + 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + 1.05); }
      else if (kind === 'click') { f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 4; g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .045); }
      else if (kind === 'lamp') { f.type = 'lowpass'; f.frequency.value = 260; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .3); }
      else if (kind === 'pop') { f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .8; g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .32); }
      else { f.type = 'highpass'; f.frequency.value = 2500; g.gain.setValueAtTime(.0, t); g.gain.linearRampToValueAtTime(.35, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + .06); const s2 = c.createBufferSource(); s2.buffer = b; const g2 = c.createGain(); s2.connect(g2); g2.connect(AU.master || c.destination); g2.gain.setValueAtTime(0, t + .07); g2.gain.linearRampToValueAtTime(.25, t + .075); g2.gain.exponentialRampToValueAtTime(.001, t + .11); s2.start(t); s2.stop(t + len); }
      s.start(t); s.stop(t + len); } catch (e) {}
  }
  /* "Game shot, and the championship!": the caller's recorded clip once it is on main (voice name gsc, beside gsm "game shot and the
     match"; Producer: needs recording in the caller's voice). Until then HAVE_GSC stays false, nothing is fetched (no 404 per final)
     and the line is spoken by the device voice. Voice paths are built like v04's, from the clip name. */
  const HAVE_GSC = false, vpath = n => 'assets/voice/' + n + '.mp3';
  function callChampionship() {
    if (typeof AU !== 'undefined' && (!AU.caller || !AU.on)) return;
    if (audPlay('gsc', 1)) return 'clip';
    try { if (typeof speak === 'function') { speak([{ t: 'Game shot!', r: .85, p: .75 }, { t: 'And the CHAMPIONSHIP!', r: .78, p: .95 }]); return 'speech'; } } catch (e) {}
    return null;
  }
  if (typeof callVisit === 'function') {
    // only the player's own winning double in a final (Q&D: an opponent's match double in a lost final got the cheer and the
    // championship call, and skipped the normal one). Everything else, the opponent's game shot included, is the normal call.
    const _cv = callVisit; callVisit = function (total, ctx) {
      let champ = false;
      try { if (ctx === 'gameshot' && isFinal(S)) { const w = S.p[S.cur], need = Math.ceil(S.bestOf / 2); champ = !!(w && S.cur === 0 && !w.ai && w === S.p[0] && w.legs >= need); } } catch (e) { champ = false; }
      if (ctx === 'gameshot') API._calls.push(champ ? 'champ' : 'gameshot');
      if (champ) { try { V.cheer && V.cheer(1); } catch (e) {} const how = callChampionship(); LOG('s4_call', { how: how || 'off' }); if (how) return; }
      return _cv.apply(this, arguments);
    };
  }

  // ---------- the photo on the Kauri Arms wall ----------
  // photos live in their own key (not the save: the save syncs, these are ~20 KB each); newest first, 6 kept
  const WALLK = 'tops_s4_wall';
  const wall = () => { try { const a = JSON.parse(localStorage.getItem(WALLK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  function wallAdd(p) { let a = wall(); if (a[0] && p.key && a[0].key === p.key) a[0] = p; else a.unshift(p);   /* the same win's photo replaces its first take */ a = a.slice(0, 6); for (let n = a.length; n > 0; n--) { try { localStorage.setItem(WALLK, JSON.stringify(a.slice(0, n))); return n; } catch (e) {} } return 0; }
  // where the newest photo hangs on the Pub plate (s3/plates/pub_walk.webp, 720 x 1280): the back wall left of the bar, over the two small
  // field paintings, above the regulars' heads; inside the band the player pane shows (plate y 340-940 at a 1.2 pane)
  const SLOT = { x: 96, y: 318, w: 104, h: 80 };
  function drawFramed(x, img, R, cap) {   // dark kauri frame, cream mat, the photo, a soft warm wash so it sits in the painting's light
    const { x: X, y: Y, w: W, h: H } = R; x.save();
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(X + 3, Y + 4, W, H);   // shadow on the wall
    x.fillStyle = '#3a2112'; x.fillRect(X, Y, W, H); x.fillStyle = '#5a341c'; x.fillRect(X + 2, Y + 2, W - 4, H - 4);
    const fb = 6, mb = 4; x.fillStyle = '#efe3c8'; x.fillRect(X + fb, Y + fb, W - fb * 2, H - fb * 2);
    const ix = X + fb + mb, iy = Y + fb + mb, iw = W - (fb + mb) * 2, ih = H - (fb + mb) * 2;
    if (img) { const s = Math.max(iw / img.width, ih / img.height), sw = iw / s, sh = ih / s; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, ix, iy, iw, ih); }
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(255,214,160,.55)'; x.fillRect(ix, iy, iw, ih); x.globalCompositeOperation = 'source-over';
    const g = x.createLinearGradient(X, Y, X + W, Y + H); g.addColorStop(0, 'rgba(255,236,200,.18)'); g.addColorStop(.5, 'rgba(255,236,200,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(X, Y, W, H);
    if (cap) { x.fillStyle = '#c89a4a'; x.fillRect(X + W / 2 - 14, Y + H + 3, 28, 6); }   // a little brass plaque under it
    x.restore();
  }
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  // the plate loads through TOPS_S3IMG (game4): give it back with the newest photo hung, so every view of the Kauri Arms has it
  if (typeof window.TOPS_S3IMG === 'function') {
    const _img = window.TOPS_S3IMG; window.TOPS_S3IMG = function (url) {
      const p = _img.apply(this, arguments); if (!/plates\/pub_walk\./.test(String(url))) return p; const ph = wall()[0]; if (!ph || !ph.img) return p;
      return p.then(u => Promise.all([loadImg(u), loadImg(ph.img)]).then(([pl, im]) => { const c = document.createElement('canvas'); c.width = pl.width; c.height = pl.height; const x = c.getContext('2d'); x.drawImage(pl, 0, 0);
        const k = pl.width / 720; drawFramed(x, im, { x: SLOT.x * k, y: SLOT.y * k, w: SLOT.w * k, h: SLOT.h * k }, true);
        return new Promise(res => c.toBlob(b => { if (!b) { res(u); return; } API._hung = (API._hung || 0) + 1; LOG('s4_wall', { n: wall().length }); res(URL.createObjectURL(b)); }, 'image/webp', .9)); }).catch(() => u));
    };
  }
  // during the ceremony the Pub plate is already on screen: hang the new photo on that texture straight away (one re-upload, same texture)
  function hangNow(img) {
    try { const Q = q(); let back = null; Q.camera.traverse(o => { if (!back && o.isMesh && o.renderOrder === -1e4) back = o; }); const map = back && back.material && back.material.map; if (!map || !map.image || !map.image.width) return false;
      const pl = map.image, c = document.createElement('canvas'); c.width = pl.width; c.height = pl.height; const x = c.getContext('2d'); x.drawImage(pl, 0, 0); const k = pl.width / 720;
      drawFramed(x, img, { x: SLOT.x * k, y: SLOT.y * k, w: SLOT.w * k, h: SLOT.h * k }, true); map.image = c; map.needsUpdate = true; return true; } catch (e) { return false; }
  }
  // where SLOT lands on screen under the main camera (the plate covers the view, 9:16, centred)
  function slotOnScreen() {
    const W = innerWidth, H = innerHeight; const ph = Math.max(H, W * 16 / 9), pw = ph * 9 / 16, k = pw / 720; const ox = (W - pw) / 2, oy = (H - ph) / 2;
    return { x: ox + SLOT.x * k, y: oy + SLOT.y * k * (1280 / 1280), w: SLOT.w * k, h: SLOT.h * k };
  }

  // ---------- confetti: one instanced mesh ----------
  function confettiMake(n, cols) {
    const g = mk(new T.PlaneGeometry(.03, .018)); const m = mk(new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }));
    const im = new T.InstancedMesh(g, m, n); im.frustumCulled = false; const c = new T.Color();
    const P = []; for (let i = 0; i < n; i++) { c.set(cols[i % cols.length]).multiplyScalar(.75 + Math.random() * .35); im.setColorAt(i, c); P.push({ p: new T.Vector3(), v: new T.Vector3(), ax: new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), a: Math.random() * 6, w: 4 + Math.random() * 8, ph: Math.random() * 6, t0: 0, live: false }); }
    if (im.instanceColor) im.instanceColor.needsUpdate = true; im.count = 0; im.userData.P = P; return im;
  }
  const _q = new T.Quaternion(), _m = new T.Matrix4(), _s = new T.Vector3(1, 1, 1);
  function confettiFire(im, H, now, n0, n1, mode) {   // mode: 'cannon' (from both sides, up and in) or 'rain' (from above, staggered)
    const P = im.userData.P; for (let i = n0; i < Math.min(n1, P.length); i++) { const p = P[i]; p.live = true;
      if (mode === 'cannon') { const sd = i % 2 ? 1 : -1; p.p.set(H.x + sd * (1.3 + Math.random() * .3), .3 + Math.random() * .2, H.z + .2 + Math.random() * .6); p.v.set(-sd * (1.2 + Math.random() * 2.2), 5.6 + Math.random() * 2.6, (Math.random() - .3) * 1.6); p.t0 = now + Math.random() * 140; }
      else { p.p.set(H.x + (Math.random() - .5) * 3.2, 3.1 + Math.random() * 1.8, H.z + (Math.random() - .2) * 2.2); p.v.set((Math.random() - .5) * .3, -(.2 + Math.random() * .4), 0); p.t0 = now + Math.random() * 2200; } }
    im.count = Math.max(im.count, Math.min(n1, P.length));
  }
  function confettiStep(im, now, dt) {
    const P = im.userData.P; for (let i = 0; i < im.count; i++) { const p = P[i]; if (!p.live || now < p.t0) { _m.makeScale(0, 0, 0); im.setMatrixAt(i, _m); continue; }
      // gravity with heavy air drag: a fast launch, then a slow flutter down with a side-to-side sway
      p.v.y -= 9.8 * dt; const drag = Math.exp(-dt * 2.6); p.v.multiplyScalar(drag); if (p.v.y < -.85) p.v.y = -.85;
      p.p.addScaledVector(p.v, dt); p.p.x += Math.sin(now * .002 * p.w * .3 + p.ph) * .25 * dt; p.p.z += Math.cos(now * .0017 * p.w * .3 + p.ph) * .15 * dt; p.a += p.w * dt;
      if (p.p.y < 0) { p.p.y = 0; p.v.set(0, 0, 0); p.w = 0; }
      _q.setFromAxisAngle(p.ax, p.a); _m.compose(p.p, _q, _s); im.setMatrixAt(i, _m); }
    im.instanceMatrix.needsUpdate = true;
  }

  // ---------- pyro: one Points object, additive, its own little shader ----------
  function pyroMake(n) {
    const g = mk(new T.BufferGeometry()); const P = new Float32Array(n * 3), C = new Float32Array(n * 3), Z = new Float32Array(n); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('size', new T.BufferAttribute(Z, 1));
    const m = mk(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, uniforms: { k: { value: 300 } },
      vertexShader: 'attribute float size;varying vec3 vC;uniform float k;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k/-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;float a=(1.-r);gl_FragColor=vec4(vC*a*a,1.);}' }));
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.userData.S = Array.from({ length: n }, () => ({ p: new T.Vector3(), v: new T.Vector3(), t0: 0, life: 0, live: false, spark: false })); return pts;
  }
  function pyroFire(pts, bases, now, each) { const S_ = pts.userData.S; let i = 0; for (const b of bases) for (let k = 0; k < each; k++) { while (i < S_.length && S_[i].live && now < S_[i].t0 + S_[i].life) i++; if (i >= S_.length) return; const s = S_[i++]; s.live = true; s.spark = Math.random() < .3;
      s.p.set(b.x + (Math.random() - .5) * .03, b.y, b.z + (Math.random() - .5) * .03); const up = s.spark ? 8.5 + Math.random() * 3.5 : 7.5 + Math.random() * 3; s.v.set((Math.random() - .5) * (s.spark ? .9 : .22), up, (Math.random() - .5) * (s.spark ? .7 : .18)); s.t0 = now + Math.random() * 1000; s.life = s.spark ? 900 + Math.random() * 500 : 380 + Math.random() * 300; } }
  // analytic, from each particle's age on the ceremony clock: frame-rate independent (a slow phone gets the same plume, just fewer frames)
  function pyroStep(pts, now) {
    try { pts.material.uniforms.k.value = q().renderer.domElement.height / .85; } catch (e) {} const S_ = pts.userData.S, P = pts.geometry.attributes.position.array, C = pts.geometry.attributes.color.array, Z = pts.geometry.attributes.size.array;
    for (let i = 0; i < S_.length; i++) { const s = S_[i]; const k = s.live ? (now - s.t0) / s.life : 2; if (k < 0 || k > 1) { Z[i] = 0; if (k > 1) s.live = false; continue; }
      const a = Math.max(0, now - s.t0) / 1000, c = s.spark ? .8 : 1.3, g = s.spark ? 9 : 4, e = (1 - Math.exp(-c * a)) / c;
      P[i * 3] = s.p.x + s.v.x * e; P[i * 3 + 1] = s.p.y + s.v.y * e - .5 * g * a * a * .7; P[i * 3 + 2] = s.p.z + s.v.z * e;
      if (s.spark) { C[i * 3] = 1; C[i * 3 + 1] = .85 - .3 * k; C[i * 3 + 2] = .5 - .4 * k; Z[i] = .035 * (1 - k * .6); }
      else { const f = 1 - k; C[i * 3] = 1 * f + .2; C[i * 3 + 1] = (.75 - .55 * k) * f; C[i * 3 + 2] = (.25 - .25 * k) * f; Z[i] = .1 + .2 * k; } }
    pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true; pts.geometry.attributes.size.needsUpdate = true;
  }

  // ---------- figure helpers (the arm raise is the walk-on's aimBone, own copy) ----------
  function figFrame(me, B) { const a = new T.Vector3(), c = new T.Vector3(); B.LeftArm.getWorldPosition(a); (B.Spine2 || B.Spine || me).getWorldPosition(c); const Sv = a.sub(c); Sv.y = 0; if (Sv.lengthSq() < 1e-8) Sv.set(1, 0, 0); Sv.normalize(); const U = new T.Vector3(0, 1, 0); return { S: Sv, U, F: new T.Vector3().crossVectors(Sv, U) }; }
  function aimBone(bone, child, dir, w) { if (!bone || !child || w <= 0) return; bone.updateMatrixWorld(true); const bp = bone.getWorldPosition(new T.Vector3()), cp = child.getWorldPosition(new T.Vector3()); const cur = cp.sub(bp).normalize();
    const dq = new T.Quaternion().setFromUnitVectors(cur, dir.clone().normalize()); const wq = bone.getWorldQuaternion(new T.Quaternion()), pq = bone.parent.getWorldQuaternion(new T.Quaternion()); const lq = pq.invert().multiply(dq.multiply(wq)); bone.quaternion.slerp(lq, w); bone.updateMatrixWorld(true); }
  // play a Mixamo clip, retargeting track names to the bones this figure has (as the walk-on's clipOn)
  function clip(me, name, once) {
    try { const Q = q(); const r = Q.playClip(me, name, { fade: .25, once }); if (!r) return null; let hip = null; me.traverse(o => { if (!hip && o.isBone && /Hips$/.test(o.name)) hip = o.name; });
      const want = hip ? hip.slice(0, -4) : '', have = (me.userData.ck || '') + '_'; if (!hip || want === have) return r;
      const src = r._clip; r.stop(); const key = name + '@' + want; me.userData.tcClips = me.userData.tcClips || {};
      const c = me.userData.tcClips[key] || (me.userData.tcClips[key] = new T.AnimationClip(key, src.duration, src.tracks.filter(t => !/Hips\.position$/.test(t.name)).map(t => { const x = t.clone(); x.name = x.name.replace(have, want); return x; })));
      const a = me.userData.mixer.clipAction(c); if (CER && CER.act && CER.act !== a) CER.act.fadeOut(.25); a.reset(); a.setLoop(once ? T.LoopOnce : T.LoopRepeat); a.clampWhenFinished = !!once; a.fadeIn(.25).play(); return a; } catch (e) { return null; }
  }

  // poses over the clip: upper arm (u) and forearm (f) directions, right (r) and left (l), in the figure's frame [S (its left), U, F (towards
  // the camera)]; hb: head back (rad); tw: torso turn towards the trophy (rad). The toy figures' arms are short (a hand never gets above the
  // head), so a trophy goes up beside the head, gripped under its bowl, and towers over it.
  const POSE = {
    disbelief: { r: [[-.5, .1, .85], [.45, .85, .25]], l: [[.5, .1, .85], [-.45, .85, .25]], hb: .3 },   // both fists clenched at the chin, head back: "YES"
    pintLow: { l: [[.42, -.85, .3], [.12, .25, .96]] },                                                   // his pint, held at the hip
    cup: { r: [[-.25, .95, .15], [.1, .98, .1]], l: [[.58, -.25, .62], [.18, .78, .6]], tw: .2, hb: .14, hr: .13 },             // the cup up over his shoulder, the pint to the room
    chest: { r: [[-.45, -.65, .6], [.3, .1, .95]], l: [[.2, -.6, .78], [-.75, .15, .65]], hb: .05 },    // both hands on it, at the chest
    hoist: { r: [[-.25, .95, .15], [.1, .98, .1]], l: [[.5, .85, .1], [.1, .99, .1]], tw: .22, hb: .14, hr: .13 },          // up over the shoulder, the other fist up
    lift2: { hb: .04 },   // Director doc 100: two hands over the head (arms by l2Pose), torso square to the room
  };
  // ---------- the ceremony ----------
  let CER = null;
  const tOf = (C, now) => window.TOPS_S4T != null ? +window.TOPS_S4T : now - C.t0;   // TOPS_S4T: QA holds the ceremony clock at a moment
  const CSS = `
  body.s4-cer>*:not(#scene):not(#s4Cer):not(script):not(style):not(link){visibility:hidden!important;pointer-events:none!important}
  #s4Cer{position:fixed;inset:0;z-index:2147483000;overflow:hidden;font-family:"Barlow Condensed","Arial Narrow",Impact,sans-serif;color:#f3f4f2;-webkit-user-select:none;user-select:none;touch-action:manipulation;cursor:pointer}
  #s4Cer .s4-gs{position:absolute;left:0;right:0;top:34%;text-align:center;opacity:0;transform:scale(1.25);transition:opacity .25s,transform .45s cubic-bezier(.2,.9,.2,1.15);text-shadow:0 4px 24px rgba(0,0,0,.65)}
  #s4Cer .s4-gs small{display:block;font-size:clamp(20px,6.4vw,36px);font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-style:italic;color:#fff}
  #s4Cer .s4-gs b{display:inline-block;margin-top:.12em;padding:.04em .3em .02em;max-width:92vw;font-size:clamp(30px,9.6vw,60px);font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:.01em;line-height:1;background:#d7232d;transform:skewX(-8deg);box-shadow:0 8px 30px rgba(0,0,0,.45)}
  #s4Cer.gs .s4-gs{opacity:1;transform:none}#s4Cer.gsout .s4-gs{opacity:0;transform:translateY(-14px);transition:opacity .3s,transform .3s}
  #s4Cer .s4-shade{position:absolute;left:0;right:0;top:0;height:30%;background:linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,0));opacity:0;transition:opacity .6s}
  #s4Cer.ttl .s4-shade{opacity:1}
  #s4Cer .s4-ttl{position:absolute;left:12px;right:12px;top:calc(6vh + env(safe-area-inset-top,0px));text-align:center;opacity:0;transform:translateY(-12px) scale(.97);transition:opacity .5s,transform .7s cubic-bezier(.2,.9,.2,1)}
  #s4Cer.ttl .s4-ttl{opacity:1;transform:none}
  /* the Pub: warm, intimate, a brass plate in a serif */
  #s4Cer.s4-pub .s4-ttl small{display:block;font:600 13px/1.2 Georgia,"Times New Roman",serif;letter-spacing:.3em;text-transform:uppercase;color:#f3e6c8;text-shadow:0 2px 10px rgba(0,0,0,.8)}
  #s4Cer.s4-pub .s4-ttl b{display:block;margin-top:6px;font:italic 700 clamp(34px,10.5vw,54px)/1 Georgia,"Times New Roman",serif;color:#f0c66a;text-shadow:0 2px 0 #6b3d12,0 6px 24px rgba(0,0,0,.7)}
  #s4Cer.s4-pub .s4-ttl span{display:block;margin-top:8px;font:600 clamp(15px,4.6vw,20px)/1 Georgia,serif;letter-spacing:.18em;text-transform:uppercase;color:#f3e6c8;text-shadow:0 2px 10px rgba(0,0,0,.8)}
  /* the stage: big condensed white, gold rules */
  #s4Cer .s4-ttl em{display:flex;align-items:center;justify-content:center;gap:10px;font-style:normal;font-size:13px;font-weight:700;letter-spacing:.28em;text-transform:uppercase;color:#f0c66a}
  #s4Cer .s4-ttl em:before,#s4Cer .s4-ttl em:after{content:"";height:2px;width:34px;background:linear-gradient(90deg,transparent,#f0c66a)}#s4Cer .s4-ttl em:after{transform:scaleX(-1)}
  #s4Cer:not(.s4-pub) .s4-ttl b{display:block;margin-top:4px;font-size:clamp(46px,15vw,80px);line-height:.88;font-weight:900;font-style:italic;text-transform:uppercase;text-shadow:0 4px 0 rgba(0,0,0,.25),0 8px 30px rgba(0,0,0,.65)}
  #s4Cer:not(.s4-pub) .s4-ttl span{display:inline-block;margin-top:10px;padding:3px 12px 2px;font-size:clamp(17px,5.2vw,24px);font-weight:800;text-transform:uppercase;letter-spacing:.08em;background:#d7232d;transform:skewX(-8deg)}
  #s4Cer .s4-dim{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(42% 30% at 55% 50%,rgba(0,0,0,0) 0,rgba(0,0,0,.2) 45%,rgba(0,0,0,.74) 100%);transition:opacity .5s}
  #s4Cer.dim .s4-dim{opacity:1}#s4Cer.undim .s4-dim{opacity:0;transition:opacity .25s}
  #s4Cer .s4-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
  #s4Cer .s4-glow{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(55% 45% at 8% 100%,rgba(255,150,40,.6),transparent 70%),radial-gradient(55% 45% at 92% 100%,rgba(255,150,40,.6),transparent 70%),radial-gradient(70% 50% at 50% 40%,rgba(255,225,150,.35),transparent 70%);mix-blend-mode:screen}
  #s4Cer .s4-note{position:absolute;left:12px;right:12px;top:calc(7vh + env(safe-area-inset-top,0px));text-align:center;font:600 13px/1.2 Georgia,serif;letter-spacing:.3em;text-transform:uppercase;color:#f3e6c8;opacity:0;transition:opacity .4s;text-shadow:0 2px 12px rgba(0,0,0,.85)}
  #s4Cer.note .s4-note{opacity:1}
  #s4Cer .s4-pol{position:absolute;left:50%;top:46%;width:min(72vw,300px);padding:10px 10px 34px;background:#f7f3ea;box-shadow:0 18px 50px rgba(0,0,0,.55);transform:translate(-50%,-50%) rotate(-4deg) scale(.6);opacity:0;transition:transform .5s cubic-bezier(.2,.9,.25,1.2),opacity .25s;z-index:3}
  #s4Cer .s4-pol img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;filter:brightness(2.2) saturate(.2) contrast(.6);transition:filter 1.4s ease-out;background:#ddd}
  #s4Cer .s4-pol i{position:absolute;left:12px;right:12px;bottom:8px;font:600 15px/1.2 "Segoe Print","Bradley Hand","Comic Sans MS",cursive;color:#2b2b2b;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #s4Cer.pol .s4-pol{opacity:1;transform:translate(-50%,-50%) rotate(-4deg) scale(1)}#s4Cer.dev .s4-pol img{filter:none}
  #s4Cer .s4-pol.fly{transition:transform .7s cubic-bezier(.55,.05,.3,1),opacity .2s,background-color .6s,box-shadow .6s;background-color:rgba(247,243,234,0);box-shadow:none}#s4Cer .s4-pol.fly i{opacity:0;transition:opacity .3s}   /* r2: the white card shouldn't land in the frame: it sheds as it flies */
  /* the wall: its own shot, a crop of the painted pub around the photo's frame */
  #s4Cer .s4-wall{position:absolute;inset:0;opacity:0;transition:opacity .45s;background:#1a110b;overflow:hidden;z-index:2}
  #s4Cer.wall .s4-wall{opacity:1}
  #s4Cer .s4-wall canvas{position:absolute;inset:0;width:100%;height:100%;transform-origin:var(--ox,50%) var(--oy,40%);transition:transform 3s cubic-bezier(.3,.1,.2,1)}
  #s4Cer.push .s4-wall canvas,#s4Cer.push .s4-lamp,#s4Cer.push .s4-plq{transform:scale(1.07)}
  #s4Cer .s4-lamp,#s4Cer .s4-plq{position:absolute;inset:0;pointer-events:none;transform-origin:var(--ox,50%) var(--oy,40%);transition:transform 3s cubic-bezier(.3,.1,.2,1),opacity .6s;opacity:0}
  #s4Cer .s4-lamp{background:radial-gradient(var(--lw,120px) var(--lh,110px) at var(--lx,50%) var(--ly,40%),rgba(255,214,140,.3),rgba(255,190,110,.1) 55%,transparent 75%);mix-blend-mode:screen}
  #s4Cer.lit .s4-lamp,#s4Cer.lit .s4-plq{opacity:1}
  #s4Cer .s4-plq b{position:absolute;left:0;right:0;text-align:center;top:var(--py,60%);font:italic 700 clamp(18px,5.6vw,26px)/1.1 Georgia,serif;color:#f0c66a;text-shadow:0 2px 0 #4a2a0c,0 4px 18px rgba(0,0,0,.8)}
  #s4Cer .s4-plq small{position:absolute;left:0;right:0;text-align:center;top:calc(var(--py,60%) + 34px);font:600 12px/1.2 Georgia,serif;letter-spacing:.28em;text-transform:uppercase;color:#f3e6c8;text-shadow:0 2px 10px rgba(0,0,0,.85)}
  #s4Cer .s4-skip{position:absolute;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));font:600 12px/1 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.62);text-shadow:0 1px 6px rgba(0,0,0,.8);opacity:0;transition:opacity .4s;z-index:4}
  #s4Cer.cine .s4-skip{opacity:1}
  #s4Cer .s4-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s;pointer-events:none;z-index:5}#s4Cer.out .s4-fade{opacity:1}
  @media (prefers-reduced-motion:reduce){#s4Cer *{transition:none!important}}
  `;
  let cssOn = false; function css() { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.id = 's4Css'; st.textContent = CSS; document.head.appendChild(st); }

  // the camera shots, in the figure's frame: H = where the figure stands, facing +z (the room), the camera on the room side looking back.
  // The phone is 9:16, so a shot that holds the figure and the trophy beside its head is never tighter than about 1.3 m wide.
  const SH = {
    B: (k) => ({ pos: [-.2 + .08 * k, 1.1, 4.6 - .4 * k], look: [-.14, 1.05, 0], fov: 40 }),                 // the reaction, the trophy waiting beside you
    C: (k) => ({ pos: [-.2 + .14 * k, .78 + .1 * k + .12 * l2c(), 3.95 - .45 * k + .55 * l2c()], look: [-.1, 1.45 + .26 * l2c(), 0], fov: 44 }),        // the lift: low, pushing in
    E: (k) => ({ pos: [-.12 - .45 * Math.sin(k * 1.1), .88 + .16 * k + .12 * l2c(), 3.5 + .3 * k + .55 * l2c()], look: [-.08, 1.5 + .26 * l2c(), 0], fov: 44 }),   // l2c: Director doc 100, framed for the trophy over the head   // the hero hold: a slow arc
    P: (k) => ({ pos: [-.06, 1.3, 4.05 - .15 * k], look: [-.06, 1.34, 0], fov: 44 })                            // the photo (Pub): straight on
  };
  // the beats (ms after the last dart). Before B: the game's own board view while the caller calls it.
  function plan(cfg) {
    if (cfg.kind === 'pub') return { B: 1300, pump: 1950, C: 3100, lift: 3150, title: 3650, P: 5200, flash: 5650, pol: 5800, dev: 6100, W: 7450, fly: 7850, click: 8550, lit: 8650, end: cfg.dur };
    return { B: 1300, pump: 1950, C: 3100, chest: 3150, up: 3950, peak: 4400, title: 4650, E: 4400, pyro2: 6300, end: cfg.dur };
  }
  // which pose holds when (null = the clip alone), blended over 280 ms
  function poseAt(C, t) {
    const tl = C.tl, pub = C.cfg.kind === 'pub';
    if (pub) { if (t < tl.pump) return 'pubDisbelief'; if (t < tl.lift) return 'pintLow'; return 'cup'; }
    if (t < tl.pump) return 'disbelief'; if (t < tl.chest) return null; if (t < tl.up) return 'chest'; return L2ON && !(C.l2 && C.l2.off) ? 'lift2' : 'hoist';
  }
  POSE.pubDisbelief = { r: POSE.disbelief.r, l: POSE.pintLow.l, hb: .3 };   // one hand to the face, the pint stays down

  function start(s0) {
    const Q = q(), lv = lvOf(s0), cfg = LV[lv], tl = plan(cfg), me = Q && Q.meFig && Q.meFig();
    css(); const now = performance.now();
    const ov = document.createElement('div'); ov.id = 's4Cer'; ov.className = 's4-' + cfg.kind; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Championship ceremony. Tap to skip.');
    const nm = (s0.p[0].disp || s0.p[0].name || save.name || 'You'), ev = evName(s0);
    const ttl = cfg.kind === 'pub' ? `<small>${esc(cfg.name)}</small><b>${esc(cfg.line)}</b><span>${esc(nm)}</span>` : `<em>${esc(cfg.name || ev)}</em><b>${esc(cfg.line)}</b><span>${esc(nm)}</span>`;
    ov.innerHTML = `<div class="s4-dim"></div><div class="s4-glow"></div><div class="s4-shade"></div><div class="s4-gs"><small>Game shot</small><b>and the championship</b></div>
      <div class="s4-ttl">${ttl}</div><div class="s4-note"></div>
      <div class="s4-wall"><canvas></canvas><div class="s4-lamp"></div><div class="s4-plq"><b></b><small></small></div></div>
      <div class="s4-pol"><img alt=""><i></i></div><div class="s4-flash"></div><div class="s4-skip">Skip ›</div><div class="s4-fade"></div>`;
    document.body.appendChild(ov); document.body.classList.add('s4-cer');
    CER = { key: (s0.s3 && s0.s3.id || '') + '@' + Date.now(), s0, lv, cfg, tl, t0: now, ov, me, nm, ev, stage: STAGE, did: {}, last: now, photo: null, k: 0, pose: { cur: undefined, prev: null, at: 0 } };
    ov.addEventListener('click', skip); ov.addEventListener('touchend', e => { e.preventDefault(); skip(); }, { passive: false });
    requestAnimationFrame(() => ov.classList.add('gs'));
    try { if (!AUD.buf.crowd) audLoad('crowd', vpath('crowd_' + (1 + (Math.random() * 4 | 0)))); if (!AUD.buf.pub) audLoad('pub', vpath('pub_' + (1 + (Math.random() * 5 | 0)))); } catch (e) {}
    CER.crowd = crowdSwell(lv, cfg.dur);
    LOG('s4_ceremony', { lv, kind: cfg.kind, me: !!me, v3: window.TOPS_V3FLAG === true });
    API._last = { lv, kind: cfg.kind, started: now };
    return CER;
  }

  // per frame, from the game's camera hook (frame -> TOPS_WALKFX): before 'B' the game's own camera; from 'B' we own it
  function camFx(now, v) {
    const C = CER; if (!C) return null; const t = tOf(C, now), tl = C.tl;
    if (t < tl.B || !v.me) return null;
    if (!C.did.B) { C.did.B = 1; C.ov.classList.add('gsout', 'cine'); window.TOPS_WALKFULL = true; C.me = v.me; C.vis0 = !!v.me.visible; setupFigure(C, v); }
    v.me.visible = true; if (v.fpFig) v.fpFig.visible = false;
    let s, key; const pub = C.cfg.kind === 'pub';
    if (pub && t >= tl.P) { key = 'P'; s = SH.P(sm((t - tl.P) / (tl.W - tl.P))); }
    else if (tl.E && t >= tl.E) { key = 'E'; s = SH.E(sm((t - tl.E) / (tl.end - tl.E))); }
    else if (t >= tl.C) { key = 'C'; s = SH.C(sm((t - tl.C) / ((tl.E || tl.P) - tl.C))); }
    else { key = 'B'; s = SH.B(sm((t - tl.B) / (tl.C - tl.B))); }
    if (RM) s = SH.C(1); { const o = window.TOPS_S4SH; if (o && o[key]) s = o[key]; }   // QA: try a framing
    const H = C.H; v.pos.set(H.x + s.pos[0], s.pos[1], H.z + s.pos[2]); v.look.set(H.x + s.look[0], s.look[1], H.z + s.look[2]);
    try { const cam = q().camera; if (Math.abs(cam.fov - s.fov) > .01) { cam.fov = s.fov; cam.updateProjectionMatrix(); } } catch (e) {}
    return { fov: s.fov };
  }
  function setupFigure(C, v) {
    const me = v.me; C.H = new T.Vector3(0, me.position.y || 0, OZ + .08); C.rot0 = me.rotation.y;
    // hide everyone else near the stage (the opponent and any extras): only the champion and the trophy in shot
    C.hid = []; try { let root = me; while (root.parent) root = root.parent; const wp = new T.Vector3(); root.traverse(o => { if (!o.isBone || !/Hips$/.test(o.name)) return; let f = o; while (f.parent && !(f.userData && f.userData.ck)) f = f.parent; if (!f || f === me || (v.fpFig && f === v.fpFig) || !f.visible) return; o.getWorldPosition(wp); if (Math.hypot(wp.x - C.H.x, wp.z - C.H.z) < 4.5) { f.visible = false; C.hid.push(f); } }); } catch (e) {}
    // the stand comes with us: on the champion's right (screen left), so the trophy never crosses the face
    const st = C.stage || STAGE || stageBuild(C.s0); C.stage = st; if (st) { st.grp.position.set(C.H.x - .8, 0, C.H.z + .1); st.grp.rotation.y = .35; }
    C.handHid = []; try { const B = me.userData.B; [B.LeftHand, B.RightHand].forEach(h => h && h.children.forEach(c => { if (!c.isBone && c.visible && (c.userData.spare || (c.type === 'Group' && c.name !== 's3part'))) { c.visible = false; C.handHid.push(c); } })); const dt = me.userData.dt; if (dt && dt.visible) { dt.visible = false; C.handHid.push(dt); } } catch (e) {}   /* and the dart it holds between throws */
    C.fpv0 = me.userData.fpv; me.userData.fpv = true;   /* the arm-clearance pass (v2PostClear) would push a hand at the face or a raised trophy away from the head; the ceremony's poses are placed by hand */
    C.act = clip(me, 'idle', false);   // under the disbelief; the fist pump comes at 'pump'
    try { if (window.TOPS_V3FLAG === true) { const Q = q(); Q.mood && Q.mood(me, 'celebrate'); } } catch (e) {}
    const Q = q(); if (C.cfg.conf && !RM) { C.conf = confettiMake(C.cfg.conf, C.lv >= 6 ? [0xffd15c, 0xffffff, 0xd7232d, 0xffe9a8, 0xc9ced3] : [0xffffff, 0xd7232d, 0xffd15c, 0x9fc6ff]); C.conf.name = 's4_confetti'; Q.scene.add(C.conf); }
    if (C.cfg.pyro && !RM) { C.pyro = pyroMake(1400); C.pyro.name = 's4_pyro'; Q.scene.add(C.pyro); }
    if (C.cfg.kind === 'pub') { C.pint = (st && st.pint) || null; if (C.pint && st.grp.parent) st.grp.parent.attach(C.pint); }   // his pint, in hand from the cut
    try { const tint = C.cfg.kind === 'pub' ? '34,14,4' : C.lv >= 6 ? '12,6,22' : '10,10,14'; C.shadow = new T.Group(); C.shadow.name = 's4_shadow'; const a = blob(tint, .62); a.scale.set(.95, .62, 1); a.position.set(C.H.x, .006, C.H.z); C.shadow.add(a);
      if (st) { const b2 = blob(tint, .5); b2.scale.set(.62, .5, 1); b2.position.set(st.grp.position.x, .005, st.grp.position.z); C.shadow.add(b2); } Q.scene.add(C.shadow); } catch (e) {}
    if (C.cfg.kind === 'palace' && !RM) C.ov.classList.add('dim');   // the Palace goes dark around the champion until the lift
  }
  // a soft contact shadow on the painted floor (r2: the figure looked a little suspended): one textured quad, venue-tinted
  function blob(rgb, a) { const t = canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.55, `rgba(${rgb},${a * .55})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const m = new T.Mesh(mk(new T.PlaneGeometry(1, 1)), mk(new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; }
  const _v1 = new T.Vector3(), _v2 = new T.Vector3(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion();
  // a turn on top of the clip. A bone the clip doesn't drive keeps last frame's turn, so it is put back first (never accumulates)
  const TQ = new WeakMap();
  function turnBone(bone, axis, ang) { if (!bone) return; const m = TQ.get(bone); if (m && bone.quaternion.equals(m.after)) bone.quaternion.copy(m.before); if (!ang) { TQ.delete(bone); return; }
    const before = bone.quaternion.clone(); bone.updateMatrixWorld(true); const wq = bone.getWorldQuaternion(_q1), pq = bone.parent.getWorldQuaternion(_q2); const dq = new T.Quaternion().setFromAxisAngle(axis, ang); bone.quaternion.copy(pq.invert().multiply(dq.multiply(wq))); bone.updateMatrixWorld(true); TQ.set(bone, { before, after: bone.quaternion.clone() }); }
  function gripPoint(B, side) { const h = B[side + 'HandMiddle1'] || B[side + 'HandIndex1'] || B[side + 'Hand']; return h.getWorldPosition(new T.Vector3()); }

  // ---------- Director doc 100: the two-hand overhead lift (TOPS_LIFT2H rules), behind the S4 test flag (?s4=1, read only) ----------
  // Both fists on the two ends of the plinth, the trophy upright and centred over the head, a strip of clear air above the hair, the
  // fists forward of the face. The toy arms can't reach over the toy head, so for this pose only the forearm and hand bones are pushed
  // out along the arm (the smallest stretch that reaches, k <= 2.4; most of the arm is hidden behind the head). Two-bone IK, elbows out.
  // TOPS_LIFT2H_CER=0 turns it off (Engine's one-hand hoist); C.l2.reset() puts the bones back (done in finish()).
  API.l2 = () => (CER && CER.l2 && CER.l2.last) || null;
  const L2ON = (() => { try { return (window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : localStorage.getItem('tops_s4') === '1') && window.TOPS_LIFT2H_CER !== 0; } catch (e) { return false; } })();   // the launch decision wins (Career)
  const L2HAIR = { quiff: .06, spiky: .09, mohawk: .09, swept: .04, short: .03, curly: .05, buzz: .015, bald: .01, horseshoe: .01, mullet: .03, ponytail: .03, bun: .08 };
  function l2Half(tr) {   // the plinth half-width (trophy units): widest point of the bottom 8% of the trophy
    if (tr.userData.l2half) return tr.userData.l2half; const h = tr.userData.h || .3, v = new T.Vector3(); let m = 0; tr.updateMatrixWorld(true); const inv = new T.Matrix4().copy(tr.matrixWorld).invert();
    tr.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const a = o.geometry.attributes.position, M = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); if (v.y < .08 * h) m = Math.max(m, Math.abs(v.x), Math.abs(v.z)); } });
    return (tr.userData.l2half = m || .08); }
  function l2Hair(me) { let L = null; me.traverse(o => { if (!L && o.isMesh && o.material && o.material.userData && o.material.userData.v3m) L = o.material.userData.v3m.L; }); const k = L && (L.cap ? 'buzz' : L.hair || 'bald'); return L2HAIR[k] != null ? L2HAIR[k] : .03; }
  function l2Top(B, U) {   // the top of the head as drawn: the highest vertex of the visible head, hair and cap meshes on the Head bone (the toy head is far bigger than the bone); measured once in head space
    const H = B.Head; H.updateMatrixWorld(true); if (!H.userData.l2top) { const inv = new T.Matrix4().copy(H.matrixWorld).invert(), v = new T.Vector3(), up = U.clone().transformDirection(inv); let best = null, bd = -1e9;
      H.traverse(o => { if (!o.isMesh || !o.visible || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return; let vis = true; for (let p = o; p && p !== H; p = p.parent) if (!p.visible) vis = false; if (!vis) return;
        const a = o.geometry.attributes.position, M = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); const d = v.dot(up); if (d > bd) { bd = d; best = v.clone(); } } });
      H.userData.l2top = best || false; }
    return H.userData.l2top ? H.userData.l2top.clone().applyMatrix4(H.matrixWorld) : null; }
  const l2c = () => (L2ON && CER && CER.cfg && CER.cfg.kind !== 'pub' ? 1 : 0);
  function l2Setup(C, B) {   // once: the bone offsets to stretch, and their rest
    if (C.l2) return C.l2; const O = {}, part = b => b.children.find(c => c.name === 's3part');   // the toy arm is a rigid part per bone: it stretches with the bone, so no gap opens at the elbow or wrist
    ['Right', 'Left'].forEach(sd => { O[sd + 'F'] = B[sd + 'ForeArm'].position.clone(); O[sd + 'H'] = B[sd + 'Hand'].position.clone(); ['Arm', 'ForeArm'].forEach(n => { const p = part(B[sd + n]); if (p) O[sd + n + 'P'] = [p, p.scale.clone()]; }); });
    const setK = k => { ['Right', 'Left'].forEach(sd => { B[sd + 'ForeArm'].position.copy(O[sd + 'F']).multiplyScalar(k); B[sd + 'Hand'].position.copy(O[sd + 'H']).multiplyScalar(k);
      ['Arm', 'ForeArm'].forEach(n => { const q = O[sd + n + 'P']; if (q) { const lb = (n === 'Arm' ? O[sd + 'F'] : O[sd + 'H']).clone().normalize(); q[0].scale.set(q[1].x * (1 + (k - 1) * Math.abs(lb.x)), q[1].y * (1 + (k - 1) * Math.abs(lb.y)), q[1].z * (1 + (k - 1) * Math.abs(lb.z))); } }); }); };
    return (C.l2 = { setK, reset: () => setK(1), hair: l2Hair(C.me), k: 1 }); }
  // w: 0..1 blend in. Returns the point between the fists (world) once posed
  function l2Pose(C, B, fr, tr, s, w) {
    const { S: Sv, U, F } = fr, L2 = l2Setup(C, B), W = n => B[n].getWorldPosition(new T.Vector3());
    const h = tr.userData.h || .3, half = l2Half(tr) * s, gripY = .035 * h * s, top = l2Top(B, U) || W(B.HeadTop_End ? 'HeadTop_End' : 'Head');
    const ctr = top.clone().addScaledVector(U, .05 + gripY).addScaledVector(F, .12);   // fists' line: clear air + hair above the head top, forward of the face
    const want = half + .022;   // each fist centre just outside a plinth end
    const tgt = { Right: ctr.clone().addScaledVector(Sv, -want), Left: ctr.clone().addScaledVector(Sv, want) };
    L2.setK(1); B.RightArm.parent.updateMatrixWorld(true);
    const a = W('RightForeArm').distanceTo(W('RightArm')), b = W('RightHand').distanceTo(W('RightForeArm')), g = gripPoint(B, 'Right').distanceTo(W('RightHand'));
    let need = 1; ['Right', 'Left'].forEach(sd => { const d = W(sd + 'Arm').distanceTo(tgt[sd]); need = Math.max(need, (d / .97 - g) / (a + b)); });
    const k = 1 + (Math.min(2.4, need) - 1) * w; L2.k = k; L2.setK(k); B.RightArm.parent.updateMatrixWorld(true);
    const A = a * k, Bl = b * k + g;
    ['Right', 'Left'].forEach(sd => { const sh = W(sd + 'Arm'), G = tgt[sd], d = Math.min(A + Bl - 1e-4, sh.distanceTo(G)), dir = G.clone().sub(sh).normalize();
      const out = Sv.clone().multiplyScalar(sd === 'Right' ? -1 : 1).addScaledVector(F, -.35).addScaledVector(U, -.25);   // elbows out, a little back and down
      const pole = out.addScaledVector(dir, -out.dot(dir)).normalize(), ca = Math.max(-1, Math.min(1, (A * A + d * d - Bl * Bl) / (2 * A * d))), sa = Math.sqrt(1 - ca * ca);
      const E = sh.clone().addScaledVector(dir, A * ca).addScaledVector(pole, A * sa);
      aimBone(B[sd + 'Arm'], B[sd + 'ForeArm'], E.clone().sub(sh), w); aimBone(B[sd + 'ForeArm'], B[sd + 'Hand'], G.clone().sub(W(sd + 'ForeArm')), w); });
    const gR = gripPoint(B, 'Right'), gL = gripPoint(B, 'Left'), mid = gR.clone().add(gL).multiplyScalar(.5), hd = W('Head');
    L2.last = { k: +k.toFixed(2), w: +w.toFixed(2), sep: +gR.distanceTo(gL).toFixed(3), want: +(2 * want).toFixed(3), clear: +(mid.y - gripY - top.y).toFixed(3), pad: .05, off: +Math.abs(mid.clone().sub(hd).dot(Sv)).toFixed(3), fwd: +mid.clone().sub(top).dot(F).toFixed(3), miss: +Math.max(gR.distanceTo(tgt.Right), gL.distanceTo(tgt.Left)).toFixed(3) };   // for QA (TOPS_S4.l2())
    return mid.addScaledVector(U, -gripY); }
  // after the game's own posing, right before the frame renders: clip time, the pose, the trophy and pint in hand, confetti, pyro
  function post() {
    const C = CER; if (!C || !C.did.B || !C.me) return; const me = C.me, now = performance.now(), t = tOf(C, now), tl = C.tl, dt = Math.min(.05, Math.max(0, (now - C.last) / 1000)); C.last = now;
    // the clip clock: the game doesn't tick the player figure's mixer outside its own moments; if anyone else moves this action's time
    // between our frames we stop adding ours (never twice)
    const mx = me.userData.mixer; if (mx) { const a = C.act; if (a && C.aRef === a && Math.abs(a.time - C.aLast) > 1e-4) C.mixExt = true; mx.update(C.mixExt ? 0 : dt); C.aRef = a; C.aLast = a ? a.time : 0; }
    me.position.copy(C.H); me.rotation.set(0, Math.PI, 0); me.updateMatrixWorld(true);   // facing the room (and the camera)
    const pub = C.cfg.kind === 'pub';
    // clips: a fist pump after the disbelief, idle under the lift, a drink at the end of the Pub
    if (!C.did.pump && t >= tl.pump) { C.did.pump = 1; C.act = clip(me, 'pump', true) || clip(me, 'cheer', true) || C.act; }
    if (!C.did.idle && t >= tl.C - 150) { C.did.idle = 1; C.act = clip(me, 'idle', false) || C.act; }
    const B = me.userData.B, st = C.stage;
    if (B && B.LeftArm && B.RightArm) {
      const { S: Sv, U, F } = figFrame(me, B), dv = a => Sv.clone().multiplyScalar(a[0]).addScaledVector(U, a[1]).addScaledVector(F, a[2]);
      // pose blend: from the last pose to this one over 280 ms; a limb with no pose on one side fades in/out over the clip
      const PS = window.TOPS_S4POSE || POSE, name = poseAt(C, t), P = C.pose; if (name !== P.cur) { P.prev = P.cur; P.cur = name; P.at = t; }
      const k = window.TOPS_S4T != null ? 1 : sm((t - P.at) / 280), A = P.cur ? PS[P.cur] : null, A0 = P.prev ? PS[P.prev] : null;
      const limb = (side, up, fore, hand) => { const a = A && A[side], b = A0 && A0[side]; if (!a && !b) return;
        const w = a && b ? 1 : a ? k : 1 - k, d0 = a || b, d1 = b || a; aimBone(up, fore, dv(d1[0]).lerp(dv(d0[0]), a && b ? k : 1), w); aimBone(fore, hand, dv(d1[1]).lerp(dv(d0[1]), a && b ? k : 1), w); };
      const ex = key => lerp(A0 && A0[key] || 0, A && A[key] || 0, k);
      turnBone(B.Spine2 || B.Spine1 || B.Spine, U, -ex('tw')); turnBone(B.Head, Sv, -ex('hb')); turnBone(B.Neck, F, -ex('hr'));   /* hr: the head tips towards the trophy (its right) */   // the torso and head first: the arms hang off them
      limb('r', B.RightArm, B.RightForeArm, B.RightHand); limb('l', B.LeftArm, B.LeftForeArm, B.LeftHand);
      let l2p = null; if (L2ON && !pub && st && t >= tl.up && B.RightForeArm && B.LeftForeArm && B.RightHand && B.LeftHand) { try { l2p = l2Pose(C, B, { S: Sv, U, F }, st.trophy, st.trophy.scale.y, sm((t - tl.up) / 450)); } catch (e) { l2p = null; if (C.l2) { C.l2.reset(); C.l2.off = 1; } } }
      // the trophy: from the stand to the chest (both hands) and up beside the head, or (Pub) straight up in the right hand; an arc, then held
      if (st && st.grp.parent && t >= tl.C) { const tr = st.trophy, s = tr.scale.y;
        if (!C.trFrom) { st.grp.updateMatrixWorld(true); C.trFrom = tr.getWorldPosition(new T.Vector3()); st.grp.parent.attach(tr); }
        const gr = gripPoint(B, 'Right'), up = gr.clone().addScaledVector(U, -tr.userData.grip * s - .02).addScaledVector(F, .07).addScaledVector(Sv, -.04);
        let p, tilt;
        if (!pub && t < tl.up) { const gl = gripPoint(B, 'Left'), mid = gl.add(gr).multiplyScalar(.5).addScaledVector(F, .08).addScaledVector(Sv, -.16); mid.y -= tr.userData.handleY * s + .06; const kk = sm((t - tl.chest) / 520); p = C.trFrom.clone().lerp(mid, kk); p.y += Math.sin(kk * Math.PI) * .12; tilt = 0; C.trChest = mid; }
        else if (!pub && l2p) { const kk = sm((t - tl.up) / 450); p = (C.trChest || C.trFrom).clone().lerp(l2p, kk); tilt = 0; }   // Director doc 100: centred between the fists, upright
        else if (!pub) { const kk = sm((t - tl.up) / 450); p = (C.trChest || C.trFrom).clone().lerp(up, kk); p.y += Math.sin(kk * Math.PI) * .08; tilt = .14 * kk; }
        else { const kk = sm((t - tl.lift) / 450); p = C.trFrom.clone().lerp(up, kk); p.y += Math.sin(kk * Math.PI) * .18; tilt = .12 * kk; }
        tr.position.copy(p); tr.rotation.set(0, 0, tilt); tr.updateMatrixWorld(true); }
      if (C.pint) { const pt = C.pint, hl = gripPoint(B, 'Left'); pt.position.copy(hl).addScaledVector(U, -.12).addScaledVector(F, .07).addScaledVector(Sv, .015); pt.rotation.set(0, 0, 0); pt.updateMatrixWorld(true); }   // in front of the fist, gripped round its top
    }
    // beats
    if (!C.did.lift && t >= (tl.lift || tl.chest)) { C.did.lift = 1; try { V.cheer && V.cheer(1); } catch (e) {} }
    if (!C.did.title && t >= tl.title && !C.did.P) { C.did.title = 1; C.ov.classList.add('ttl'); }
    if (tl.peak && !C.did.peak && t >= tl.peak) { C.did.peak = 1; C.ov.classList.add('undim'); if (C.stage) { C.stage.stand.visible = false; if (C.shadow && C.shadow.children[1]) C.shadow.children[1].visible = false; }
      if (C.conf) { const n = C.conf.userData.P.length; confettiFire(C.conf, C.H, now, 0, n * .45 | 0, 'cannon'); confettiFire(C.conf, C.H, now + 300, n * .45 | 0, n, 'rain'); synth('pop'); }
      if (C.pyro) { C.pyroBases = [-1.1, -.82, .82, 1.1].map(x => new T.Vector3(C.H.x + x, .05, C.H.z - 1.6)); pyroFire(C.pyro, C.pyroBases, t, 170); synth('pyro'); }
      const g = C.ov.querySelector('.s4-glow'); g.style.cssText = 'opacity:1;transition:opacity .12s'; setTimeout(() => { if (CER === C) g.style.cssText = 'opacity:0;transition:opacity 1.4s'; }, 380); }
    if (C.pyro && tl.pyro2 && !C.did.pyro2 && t >= tl.pyro2) { C.did.pyro2 = 1; pyroFire(C.pyro, C.pyroBases, t, 170); synth('pyro'); const g = C.ov.querySelector('.s4-glow'); g.style.cssText = 'opacity:.7;transition:opacity .15s'; setTimeout(() => { if (CER === C) g.style.cssText = 'opacity:0;transition:opacity 1.2s'; }, 500); }
    if (C.conf) confettiStep(C.conf, now, dt); if (C.pyro) pyroStep(C.pyro, t);
    if (pub) pubBeats(C, t, now);
    if (t >= tl.end && !C.did.end) { C.did.end = 1; finish('done'); }
  }
  function pubBeats(C, t, now) {
    const tl = C.tl, ov = C.ov;
    if (!C.did.early && t >= tl.lift + 650 && !C.photo) { C.did.early = 1; C.take = 'lift'; C.wantShot = true; }   /* Q&D: kept from the lift on, not only from the flash */
    if (!C.did.P && t >= tl.P) { C.did.P = 1; ov.classList.remove('ttl'); const n = ov.querySelector('.s4-note'); n.textContent = 'One for the wall'; ov.classList.add('note'); }
    if (!C.did.flash && t >= tl.flash) { C.did.flash = 1; ov.classList.remove('note'); shoot(C); }
    if (!C.did.pol && t >= tl.pol && C.photo && (C.photo.take === 'flash' || t >= tl.pol + 400)) { C.did.pol = 1; const p = ov.querySelector('.s4-pol'); p.querySelector('img').src = C.photo.img; p.querySelector('i').textContent = C.photo.cap; ov.classList.add('pol'); }
    if (!C.did.dev && t >= tl.dev && C.did.pol) { C.did.dev = 1; ov.classList.add('dev'); }
    if (!C.did.W && t >= tl.W && C.did.pol) { C.did.W = 1; wallShot(C); }
    if (!C.did.fly && t >= tl.fly && C.wall) { C.did.fly = 1; const p = ov.querySelector('.s4-pol'), r = C.wall.slot, b = p.getBoundingClientRect(); const sx = r.w / b.width;
      p.classList.add('fly'); p.style.transform = `translate(${r.x + r.w / 2 - (b.left + b.width / 2)}px,${r.y + r.h / 2 - (b.top + b.height / 2)}px) translate(-50%,-50%) rotate(0deg) scale(${sx})`; p.style.left = (b.left + b.width / 2) + 'px'; p.style.top = (b.top + b.height / 2) + 'px'; }
    if (!C.did.click && t >= tl.click && C.wall) { C.did.click = 1; synth('click'); const p = ov.querySelector('.s4-pol'); p.style.opacity = '0';
      loadImg(C.photo.img).then(im => { if (CER !== C) return; C.wall.draw(im); hangNow(im); }).catch(() => {}); }
    if (!C.did.lit && t >= tl.lit && C.wall) { C.did.lit = 1; ov.classList.add('lit', 'push'); synth('lamp'); }
  }
  // the wall shot: a crop of the painted pub around the photo's frame, fills the phone; the polaroid flies into the frame, a click, the
  // picture light comes on, a brass line under it. 2D only (the plate's own pixels), so no camera move on a camera-locked backdrop.
  function wallShot(C) {
    try { const Q = q(); let back = null; Q.camera.traverse(o => { if (!back && o.isMesh && o.renderOrder === -1e4) back = o; }); const pl = back && back.material && back.material.map && back.material.map.image; if (!pl || !pl.width) return;
      const W = innerWidth, H = innerHeight, k = pl.width / 720, sc = SLOT, cx = (sc.x + sc.w / 2) * k, cy = (sc.y + sc.h / 2) * k;
      const cw = Math.min(pl.width, 250 * k), ch = Math.min(pl.height, cw * H / W), x0 = Math.max(0, Math.min(pl.width - cw, cx - cw / 2)), y0 = Math.max(0, Math.min(pl.height - ch, cy - ch * .46));
      const cv = C.ov.querySelector('.s4-wall canvas'), dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); const x = cv.getContext('2d');
      const paint = () => { x.drawImage(pl, x0, y0, cw, ch, 0, 0, cv.width, cv.height); x.fillStyle = 'rgba(30,14,4,.22)'; x.fillRect(0, 0, cv.width, cv.height); };   // a touch darker: the picture light does the work
      paint(); const f = W / cw, slot = { x: (sc.x * k - x0) * f, y: (sc.y * k - y0) * f, w: sc.w * k * f, h: sc.h * k * f };
      C.wall = { slot, draw: im => { paint(); drawFramed(x, im, { x: slot.x * dpr, y: slot.y * dpr, w: slot.w * dpr, h: slot.h * dpr }, true); } };
      const w = C.ov.querySelector('.s4-wall'); const ox = ((slot.x + slot.w / 2) / W * 100) + '%', oy = ((slot.y + slot.h / 2) / H * 100) + '%';
      [w.querySelector('canvas'), w.querySelector('.s4-lamp'), w.querySelector('.s4-plq')].forEach(e => { e.style.setProperty('--ox', ox); e.style.setProperty('--oy', oy); });
      const lamp = w.querySelector('.s4-lamp'); lamp.style.setProperty('--lx', ox); lamp.style.setProperty('--ly', ((slot.y + slot.h * .4) / H * 100) + '%'); lamp.style.setProperty('--lw', (slot.w * 1.1) + 'px'); lamp.style.setProperty('--lh', (slot.h * 1.2) + 'px');
      const plq = w.querySelector('.s4-plq'); plq.style.setProperty('--py', ((slot.y + slot.h + 26) / H * 100) + '%'); plq.querySelector('b').textContent = LV[C.lv].line; plq.querySelector('small').textContent = `${C.nm}${C.photo.wk ? ' · Week ' + C.photo.wk : ''}`;
      C.ov.classList.remove('note'); C.ov.classList.add('wall');
    } catch (e) { LOG('s4_wall_err', { m: String(e && e.message || e).slice(0, 80) }); }
  }
  // the photo: the next frame the game draws, copied from its own canvas straight after the draw (no extra render, no new shader)
  function shoot(C) {
    const fl = C.ov.querySelector('.s4-flash'); if (!RM) { fl.style.cssText = 'opacity:1;transition:none'; requestAnimationFrame(() => requestAnimationFrame(() => { fl.style.cssText = 'opacity:0;transition:opacity .55s ease-out'; })); }
    synth('shutter'); C.take = 'flash'; C.wantShot = true;
  }
  function grab(C) {
    try { const R = q().renderer, cv = R.domElement, W = cv.width, H = cv.height; const sw = W, sh = Math.round(W * 3 / 4); const sy = Math.round(H * .5 - sh * .58);
      const c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'); x.drawImage(cv, 0, Math.max(0, sy), sw, sh, 0, 0, 320, 240);
      // a flash photo: lifted shadows, a touch of warmth and a soft vignette
      x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(40,30,20,.18)'; x.fillRect(0, 0, 320, 240); x.globalCompositeOperation = 'source-over';
      const g = x.createRadialGradient(160, 110, 60, 160, 120, 210); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, 320, 240);
      const wk = (() => { try { return TOPS_S3._circ().week; } catch (e) { return null; } })();
      const cap = `${C.nm} · ${LV[C.lv].name || C.ev}${wk ? ' · Wk ' + wk : ''}`;
      C.photo = { img: c.toDataURL('image/jpeg', .8), cap, ev: C.s0.s3.id, lv: C.lv, wk, name: C.nm, at: new Date().toISOString(), key: C.key, take: C.take || 'flash' };
      const n = wallAdd(C.photo); LOG('s4_photo', { kb: Math.round(C.photo.img.length * .75 / 1024), kept: n });
    } catch (e) { C.shotErr = String(e && e.message || e).slice(0, 120); LOG('s4_photo_err', { m: C.shotErr }); }
  }
  // skip: straight to the end. At the Pub the photo is still taken (posed at the flash, drawn once) so the wall never misses a win
  function skip() {
    const C = CER; if (!C || C.did.end) return; const t = performance.now() - C.t0;
    LOG('s4_skip', { at: Math.round(t), kind: C.cfg.kind });
    if (C.cfg.kind === 'pub' && !C.photo && !C.skipShot) { C.take = 'skip'; C.skipShot = true; C.t0 = performance.now() - C.tl.flash; C.ov.classList.add('out'); C.wantShot = true; C.silentShot = true; return; }
    C.did.end = 1; finish('skip');
  }
  function finish(why) {
    const C = CER; if (!C) return; C.ov.classList.add('out');
    setTimeout(() => {
      if (CER !== C) return; CER = null;
      try { if (C.photo && C.cfg.kind === 'pub' && !C.did.click) loadImg(C.photo.img).then(hangNow).catch(() => {}); } catch (e) {}
      try { if (C.hid) C.hid.forEach(f => { f.visible = true; }); if (C.handHid) C.handHid.forEach(f => { f.visible = true; }); } catch (e) {}
      try { if (C.l2) C.l2.reset(); } catch (e) {}
      try { if (C.me) { C.me.userData.fpv = C.fpv0; C.me.visible = !!C.vis0; C.me.rotation.y = C.rot0 || 0; const Q = q(); Q.playClip(C.me, 'idle', { fade: .3 }); } } catch (e) {}
      try { [C.conf, C.pyro, C.shadow].forEach(o => { if (o && o.parent) o.parent.remove(o); }); } catch (e) {}
      try { const st = C.stage; if (st) { if (st.trophy.parent !== st.grp) st.grp.attach(st.trophy); if (st.pint && st.pint.parent !== st.grp) st.grp.attach(st.pint); } } catch (e) {}
      stageDrop();
      window.TOPS_WALKFULL = false; document.body.classList.remove('s4-cer'); C.ov.remove();
      try { if (C.crowd) { const c = AU.ctx; C.crowd.g.gain.cancelScheduledValues(c.currentTime); C.crowd.g.gain.setTargetAtTime(0, c.currentTime, .5); } } catch (e) {}
      LOG('s4_ceremony_end', { why, ms: Math.round(performance.now() - C.t0), photo: !!C.photo });
      API._last = Object.assign(API._last || {}, { end: why, photo: !!C.photo });
      try { window.dispatchEvent(new CustomEvent('tops:s4cer', { detail: { why, lv: C.lv } })); } catch (e) {}
    }, 360);
  }

  // ---------- wiring ----------
  // the camera hook (frame -> TOPS_WALKFX) and the pre-render hook (TOPS_WALKPOST): ours while the ceremony runs, the walk-on's otherwise
  const COST = API._cost = { ms: 0, n: 0, max: 0 };   /* our own main-thread time per ceremony frame (QA reads it) */
  const _fx = window.TOPS_WALKFX; window.TOPS_WALKFX = function (now, v) { if (CER) { try { const c0 = performance.now(), r = camFx(now, v); COST.ms += performance.now() - c0; return r; } catch (e) { console.warn('s4 cam', e); finish('error'); return null; } } return _fx ? _fx.apply(this, arguments) : null; };
  const _post = window.TOPS_WALKPOST; window.TOPS_WALKPOST = function () { if (CER) { try { const c0 = performance.now(); post(); const d = performance.now() - c0; COST.ms += d; COST.n++; if (d > COST.max) COST.max = d; } catch (e) { console.warn('s4 post', e); finish('error'); } return; } return _post ? _post.apply(this, arguments) : undefined; };
  // the photo: copy the frame the game just drew (same task, before the browser presents it)
  function hookRender() { const Q = q(); if (!Q || !Q.renderer || Q.renderer.__s4) return; const R = Q.renderer, r0 = R.render; R.__s4 = true;
    R.render = function (sc, cam) { const r = r0.apply(this, arguments); const C = CER; if (C && C.wantShot) C.shotErr = 'seen:' + (sc === Q.scene) + (cam === Q.camera) + !R.getRenderTarget(); if (C && C.wantShot && sc === Q.scene && cam === Q.camera && !R.getRenderTarget()) { C.wantShot = false; grab(C); if (C.silentShot) finish('skip'); } return r; }; }
  // a final: the trophy beside the oche from the first dart; the championship clip asked for (off the throw path, once)
  if (typeof beginMatch === 'function') {
    const _bm = beginMatch; window.beginMatch = beginMatch = function () {
      if (CER) { CER.did.end = 1; const C = CER; CER = null; try { if (C.l2) C.l2.reset(); } catch (e) {} try { C.ov.remove(); } catch (e) {} document.body.classList.remove('s4-cer'); window.TOPS_WALKFULL = false; }
      stageDrop(); const r = _bm.apply(this, arguments);
      const s1 = S; setTimeout(() => { try { if (S === s1 && isFinal(S) && !S.done) { hookRender(); stageBuild(S); if (HAVE_GSC) audLoad('gsc', vpath('gsc')); audLoad(lvOf(S) === 0 ? 'pub' : 'crowd', vpath(lvOf(S) === 0 ? 'pub_' + (1 + (Math.random() * 5 | 0)) : 'crowd_' + (1 + (Math.random() * 4 | 0)))); LOG('s4_final', { lv: lvOf(S) }); } } catch (e) { console.warn('s4 final', e); } }, 0);
      return r;
    };
  }
  // after the match is decided (money, points, titles, save all done inside endMatch): a won final gets its ceremony
  if (typeof endMatch === 'function') {
    const _em = endMatch; window.endMatch = endMatch = function () {
      const s0 = S, fin = isFinal(s0); const r = _em.apply(this, arguments);
      try { if (fin && s0 === S && s0.won && s0.s3res && s0.s3res.fin === 'W') { hookRender(); start(s0); } else if (fin) stageDrop(); } catch (e) { console.warn('s4 start', e); try { finish('error'); } catch (x) {} }
      return r;
    };
  }
  const r2 = v => v ? v.toArray().map(x => +x.toFixed(2)) : null;
  API.state = () => CER ? { t: Math.round(tOf(CER, performance.now())), kind: CER.cfg.kind, lv: CER.lv, did: Object.keys(CER.did), photo: !!CER.photo, ext: !!CER.mixExt, shot: CER.shotErr || null,
    dbg: (() => { try { const Q = q(), me = CER.me, B = me && me.userData.B; return { me: me ? r2(me.position) : null, head: B && B.Head ? r2(B.Head.getWorldPosition(new T.Vector3())) : null, cam: r2(Q.camera.position), fov: +Q.camera.fov.toFixed(1), st: !!CER.stage, tr: CER.stage ? r2(CER.stage.trophy.getWorldPosition(new T.Vector3())) : null, act: CER.act ? CER.act.getClip().name + '@' + CER.act.time.toFixed(2) : null, hooked: !!(Q.renderer && Q.renderer.__s4), pyro: CER.pyro ? (() => { const Z = CER.pyro.geometry.attributes.size.array; let n = 0, i0 = -1; for (let i = 0; i < Z.length; i++) if (Z[i] > 0) { n++; if (i0 < 0) i0 = i; } return { n, k: Math.round(CER.pyro.material.uniforms.k.value), p0: i0 >= 0 ? Array.from(CER.pyro.geometry.attributes.position.array.slice(i0 * 3, i0 * 3 + 3)).map(x => +x.toFixed(2)) : null, inScene: !!CER.pyro.parent }; })() : null }; } catch (e) { return String(e.message); } })() } : { idle: true, last: API._last || null, stage: !!STAGE };
  API.wall = wall; API.skip = skip; API._cfg = LV; API._slot = SLOT; API._POSE = POSE;
})();
