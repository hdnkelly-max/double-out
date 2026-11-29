// Season 4 LEGENDS (Engine). Everything here is off unless ?s4=1 (sticks in tops_s4; ?s4=0 turns it off).
// SLICE 1: the final ceremony. Win a Circuit final and, after the last dart, the caller calls the championship, the camera
// comes round to you, you lift the trophy. The Pub (Kauri Cup): a pint in the other hand, a photo flash, and the photo hangs on the
// Kauri Arms wall from then on. The Palace (Sid Waddell Trophy): a two-handed lift, confetti, pyro. Every other final: the lift and
// confetti scaled to the level. Tap to skip at any point. During a final the trophy stands beside the oche, in the player pane.
// Money, points, the result and the save are decided before any of this starts (it runs after endMatch); it only holds the result
// screen back. Nothing runs on a throw frame: the in-match trophy is built once at match start (static, 2 draw calls).
window.TOPS_S4FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
(function () {
  'use strict';
  const API = { on: () => !!window.TOPS_S4FLAG };
  window.TOPS_S4 = API;
  if (!window.TOPS_S4FLAG) return;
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
    { kind: 'pub', cup: 'kauri', name: 'The Kauri Cup', line: 'Kauri Arms champion', conf: 0, pyro: 0, dur: 9400 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Club champion', conf: 260, pyro: 0, dur: 7600 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Opens champion', conf: 420, pyro: 0, dur: 7600 },
    { kind: 'mid', cup: 'silver', name: null, line: 'National champion', conf: 620, pyro: 0, dur: 8000 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Trans-Tasman champion', conf: 820, pyro: 0, dur: 8000 },
    { kind: 'mid', cup: 'silver', name: null, line: 'Tour Card champion', conf: 900, pyro: 0, dur: 8000 },
    { kind: 'palace', cup: 'sid', name: 'The Sid Waddell Trophy', line: 'World Champion', conf: 1400, pyro: 1, dur: 9600 }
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
    let n = 0; parts.forEach(p => n += p.attributes.position.count);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    parts.forEach(p => { P.set(p.attributes.position.array, o * 3); N.set(p.attributes.normal.array, o * 3); U.set(p.attributes.uv.array, o * 2); o += p.attributes.position.count; p.dispose(); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.computeBoundingSphere(); return mk(g);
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
    const hd = [[.042, .008, .16 * s, .11 + .19 * s, false], [.042, .008, -.16 * s, .11 + .19 * s, true]];
    const metal = merge([[cup, M4(0, .11, 0)], [lid, M4(0, top, 0)], [fin, M4(0, top + .1 * s + .08, 0, Math.PI)], [barrel, M4(0, top + .1 * s + .02, 0)], [trim, null],
      ...hd.map(h => handle(h[0] * s * .9, h[1] * s, h[2], h[3], h[4]))]);
    g.add(new T.Mesh(merge([[base, null]]), M.ebony), new T.Mesh(metal, M.silver)); [base, trim, cup, lid, fin, barrel].forEach(x => x.dispose());
    g.userData.h = top + .1 * s + .12; g.userData.grip = .11 + .05; g.userData.handleY = .11 + .19 * s; return g;
  }
  // a pint: glass shell (see-through), beer, head. Its own small group so it can ride the hand.
  function pint() {
    const g = new T.Group();
    const glass = mk(new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: .05, transparent: true, opacity: .22, depthWrite: false }));
    const beer = mk(new T.MeshStandardMaterial({ color: 0xd98a1c, emissive: 0x6a3400, emissiveIntensity: .55, metalness: 0, roughness: .25, transparent: true, opacity: .93 }));
    const foam = mk(new T.MeshStandardMaterial({ color: 0xfff4dc, roughness: .9, metalness: 0 }));
    const sh = mk(new T.CylinderGeometry(.043, .034, .16, 18, 1, true)), bt = mk(new T.CylinderGeometry(.034, .034, .012, 18));
    const b = new T.Mesh(mk(new T.CylinderGeometry(.039, .032, .128, 18)), beer); b.position.y = .076; const f = new T.Mesh(mk(new T.CylinderGeometry(.041, .039, .022, 18)), foam); f.position.y = .151;
    const gl = new T.Mesh(sh, glass); gl.position.y = .08; gl.renderOrder = 2; const bo = new T.Mesh(bt, glass); bo.position.y = .006;
    g.add(b, f, gl, bo); g.userData.h = .17; return g;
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
    const P = window.TOPS_S4POS || [.81, 0, OZ + 1.38]; grp.position.set(P[0], P[1], P[2]); grp.rotation.y = window.TOPS_S4ROT != null ? TOPS_S4ROT : -2.4;   /* 1.5 m behind the oche, clear of the waiting opponent (1.8, oche) */
    grp.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    Q.scene.add(grp); STAGE = { grp, stand: st, trophy: tr, pint: pt, M, cfg, lv }; return STAGE;
  }
  function stageDrop() { const s = STAGE; STAGE = null; if (!s) return; try { s.grp.parent && s.grp.parent.remove(s.grp); } catch (e) {} disposeOwn(); }

  // ---------- audio ----------
  const AUD = { buf: {}, want: {} };
  function audLoad(name, url) { try { if (AUD.buf[name] || AUD.want[name] || typeof AU === 'undefined' || !AU.ctx) return; AUD.want[name] = 1; fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(b => b ? AU.ctx.decodeAudioData(b) : null).then(x => { if (x) AUD.buf[name] = x; }).catch(() => {}); } catch (e) {} }
  function audPlay(name, vol, at, rate) { try { if (typeof AU === 'undefined' || !AU.on || !AU.ctx || !AUD.buf[name]) return null; const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = AUD.buf[name]; if (rate) s.playbackRate.value = rate; g.gain.value = vol || 1; s.connect(g); g.connect(AU.master || c.destination); s.start(c.currentTime + (at || 0)); return { s, g }; } catch (e) { return null; } }
  // a crowd take swelling over the ceremony (Lee's recordings: pub takes at the Pub, the big crowd elsewhere)
  function crowdSwell(lv, dur) { const n = lv === 0 ? 'pub' : 'crowd'; const r = audPlay(n, 0); if (!r) return null; try { const c = AU.ctx, t = c.currentTime, G = r.g.gain, top = lv === 0 ? .55 : .5 + lv * .05; G.setValueAtTime(0, t); G.linearRampToValueAtTime(top, t + .6); G.setValueAtTime(top, t + dur / 1000 - 1.2); G.linearRampToValueAtTime(0, t + dur / 1000); r.s.stop(t + dur / 1000 + .1); } catch (e) {} return r; }
  function synth(kind) {   // pyro whoosh, confetti cannon, camera shutter: short noise shapes, no files
    try { if (typeof AU === 'undefined' || !AU.on || !AU.ctx) return; const c = AU.ctx, t = c.currentTime, len = kind === 'pyro' ? 1.1 : kind === 'pop' ? .35 : .12;
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(), g = c.createGain(); s.connect(f); f.connect(g); g.connect(AU.master || c.destination);
      if (kind === 'pyro') { f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + .25); f.frequency.exponentialRampToValueAtTime(500, t + 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + 1.05); }
      else if (kind === 'pop') { f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .8; g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .32); }
      else { f.type = 'highpass'; f.frequency.value = 2500; g.gain.setValueAtTime(.0, t); g.gain.linearRampToValueAtTime(.35, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + .06); const s2 = c.createBufferSource(); s2.buffer = b; const g2 = c.createGain(); s2.connect(g2); g2.connect(AU.master || c.destination); g2.gain.setValueAtTime(0, t + .07); g2.gain.linearRampToValueAtTime(.25, t + .075); g2.gain.exponentialRampToValueAtTime(.001, t + .11); s2.start(t); s2.stop(t + len); }
      s.start(t); s.stop(t + len); } catch (e) {}
  }
  // "Game shot, and the championship!": a recorded clip when assets/voice/gsc.mp3 exists (Producer: needs recording in the caller's voice), else the device voice
  function callChampionship() {
    if (typeof AU !== 'undefined' && (!AU.caller || !AU.on)) return;
    if (audPlay('gsc', 1)) return 'clip';
    try { if (typeof speak === 'function') { speak([{ t: 'Game shot!', r: .85, p: .75 }, { t: 'And the CHAMPIONSHIP!', r: .78, p: .95 }]); return 'speech'; } } catch (e) {}
    return null;
  }
  if (typeof callVisit === 'function') {
    const _cv = callVisit; callVisit = function (total, ctx) {
      try { if (ctx === 'gameshot' && isFinal(S)) { const w = S.p[S.cur], need = Math.ceil(S.bestOf / 2); if (w && w.legs >= need) { try { V.cheer && V.cheer(1); } catch (e) {} const how = callChampionship(); LOG('s4_call', { how: how || 'off' }); if (how) return; } } } catch (e) {}
      return _cv.apply(this, arguments);
    };
  }

  // ---------- the photo on the Kauri Arms wall ----------
  // photos live in their own key (not the save: the save syncs, these are ~20 KB each); newest first, 6 kept
  const WALLK = 'tops_s4_wall';
  const wall = () => { try { const a = JSON.parse(localStorage.getItem(WALLK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  function wallAdd(p) { let a = wall(); a.unshift(p); a = a.slice(0, 6); for (let n = a.length; n > 0; n--) { try { localStorage.setItem(WALLK, JSON.stringify(a.slice(0, n))); return n; } catch (e) {} } return 0; }
  // where the newest photo hangs on the Pub plate (s3/plates/pub_walk.webp, 720 x 1280): the back wall left of the bar, over the two small
  // field paintings, above the regulars' heads; inside the band the player pane shows (plate y 340-940 at a 1.2 pane)
  const SLOT = { x: 90, y: 330, w: 112, h: 86 };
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
        return new Promise(res => c.toBlob(b => { if (!b) { res(u); return; } LOG('s4_wall', { n: wall().length }); res(URL.createObjectURL(b)); }, 'image/webp', .9)); }).catch(() => u));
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
      s.p.set(b.x + (Math.random() - .5) * .06, b.y, b.z + (Math.random() - .5) * .06); const up = s.spark ? 8 + Math.random() * 4 : 8 + Math.random() * 3.5; s.v.set((Math.random() - .5) * (s.spark ? 1.6 : .5), up, (Math.random() - .5) * (s.spark ? 1.2 : .4)); s.t0 = now + Math.random() * 750; s.life = s.spark ? 900 + Math.random() * 500 : 380 + Math.random() * 300; } }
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

  // the arm raise: upper arm (u) and forearm (f) directions, right (r) and left (l). Pub: the cup up beside the head, the pint raised to the
  // room; two-handed: both hands up over the head on the handles
  // (the toy figures' arms are short: a hand never gets above the head, so the trophy goes up beside it, held under its bowl, and rises over it)
  const ARM = { pub: { ru: [-.42, .88, .12], rf: [-.08, .98, .16], lu: [.75, -.2, .5], lf: [.3, .8, .5], lu0: [.42, -.85, .3], lf0: [.12, .25, .96] }, two: { ru: [-.42, .88, .12], rf: [-.08, .98, .16], lu: [.5, .85, .1], lf: [.1, .99, .1] } };
  // ---------- the ceremony ----------
  let CER = null;
  const tOf = (C, now) => window.TOPS_S4T != null ? +window.TOPS_S4T : now - C.t0;   // TOPS_S4T: QA holds the ceremony clock at a moment
  const CSS = `
  body.s4-cer>*:not(#scene):not(#s4Cer):not(script):not(style):not(link){visibility:hidden!important;pointer-events:none!important}
  #s4Cer{position:fixed;inset:0;z-index:2147483000;overflow:hidden;font-family:"Barlow Condensed","Arial Narrow",Impact,sans-serif;color:#f3f4f2;-webkit-user-select:none;user-select:none;touch-action:manipulation;cursor:pointer}
  #s4Cer .s4-bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s cubic-bezier(.2,.8,.2,1)}#s4Cer .s4-bar.t{top:0}#s4Cer .s4-bar.b{bottom:0}#s4Cer.cine .s4-bar{height:7vh}
  #s4Cer .s4-gs{position:absolute;left:0;right:0;top:34%;text-align:center;opacity:0;transform:scale(1.25);transition:opacity .25s,transform .45s cubic-bezier(.2,.9,.2,1.15);text-shadow:0 4px 24px rgba(0,0,0,.65)}
  #s4Cer .s4-gs small{display:block;font-size:clamp(20px,6.4vw,36px);font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-style:italic;color:#fff}
  #s4Cer .s4-gs b{display:inline-block;margin-top:.12em;padding:.04em .3em .02em;max-width:92vw;font-size:clamp(30px,9.6vw,60px);font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:.01em;line-height:1;background:#d7232d;transform:skewX(-8deg);box-shadow:0 8px 30px rgba(0,0,0,.45)}
  #s4Cer.gs .s4-gs{opacity:1;transform:none}#s4Cer.gsout .s4-gs{opacity:0;transform:translateY(-14px);transition:opacity .3s,transform .3s}
  #s4Cer .s4-low{position:absolute;left:16px;right:16px;bottom:calc(7vh + 18px + env(safe-area-inset-bottom,0px));opacity:0;transform:translateX(-24px);transition:opacity .35s,transform .5s cubic-bezier(.2,.9,.2,1)}
  #s4Cer.low .s4-low{opacity:1;transform:none}
  #s4Cer .s4-low small{display:block;font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#f2b8b8}
  #s4Cer .s4-low b{display:block;font-size:clamp(46px,15vw,84px);line-height:.9;font-weight:900;font-style:italic;text-transform:uppercase;text-shadow:0 4px 22px rgba(0,0,0,.6)}
  #s4Cer .s4-low span{display:inline-block;margin-top:6px;padding:3px 10px 2px;font-size:clamp(18px,5.4vw,26px);font-weight:800;text-transform:uppercase;letter-spacing:.06em;background:#d7232d;transform:skewX(-8deg)}
  #s4Cer .s4-low em{display:block;margin-top:8px;font-style:normal;font-size:15px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#e7b65a}
  #s4Cer .s4-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
  #s4Cer .s4-glow{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(60% 40% at 10% 100%,rgba(255,150,40,.55),transparent 70%),radial-gradient(60% 40% at 90% 100%,rgba(255,150,40,.55),transparent 70%);mix-blend-mode:screen}
  #s4Cer .s4-pol{position:absolute;left:50%;top:46%;width:min(72vw,300px);padding:10px 10px 34px;background:#f7f3ea;box-shadow:0 18px 50px rgba(0,0,0,.55);transform:translate(-50%,-50%) rotate(-4deg) scale(.6);opacity:0;transition:transform .5s cubic-bezier(.2,.9,.25,1.2),opacity .25s}
  #s4Cer .s4-pol img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;filter:brightness(2.2) saturate(.2) contrast(.6);transition:filter 1.6s ease-out;background:#ddd}
  #s4Cer .s4-pol i{position:absolute;left:12px;right:12px;bottom:8px;font:600 15px/1.2 "Segoe Print","Bradley Hand","Comic Sans MS",cursive;color:#2b2b2b;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #s4Cer.pol .s4-pol{opacity:1;transform:translate(-50%,-50%) rotate(-4deg) scale(1)}#s4Cer.dev .s4-pol img{filter:none}
  #s4Cer .s4-pol.fly{transition:all .75s cubic-bezier(.6,.05,.3,1)}
  #s4Cer .s4-note{position:absolute;left:12px;right:12px;top:calc(7vh + 20px);text-align:center;font-size:clamp(17px,5vw,22px);font-weight:800;letter-spacing:.12em;text-transform:uppercase;opacity:0;transition:opacity .4s;text-shadow:0 2px 12px rgba(0,0,0,.8)}
  #s4Cer.note .s4-note{opacity:1}
  #s4Cer .s4-skip{position:absolute;right:14px;bottom:calc(3.5vh - 13px);padding:7px 12px;font:600 13px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;color:rgba(255,255,255,.8);border:1px solid rgba(255,255,255,.28);border-radius:14px;opacity:0;transition:opacity .4s}
  #s4Cer .s4-top{position:absolute;left:0;right:0;top:calc(7vh + 18px);text-align:center;opacity:0;transform:translateY(-10px);transition:opacity .4s,transform .5s cubic-bezier(.2,.9,.2,1);text-shadow:0 3px 16px rgba(0,0,0,.7)}
  #s4Cer.top .s4-top{opacity:1;transform:none}
  #s4Cer .s4-top small{display:block;font-size:14px;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:#e7b65a}
  #s4Cer .s4-top b{display:block;margin-top:2px;font-size:clamp(30px,9.5vw,50px);line-height:.95;font-weight:900;font-style:italic;text-transform:uppercase}
  #s4Cer.cine .s4-skip{opacity:1}
  #s4Cer .s4-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s;pointer-events:none}#s4Cer.out .s4-fade{opacity:1}
  @media (prefers-reduced-motion:reduce){#s4Cer *{transition:none!important}}
  `;
  let cssOn = false; function css() { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.id = 's4Css'; st.textContent = CSS; document.head.appendChild(st); }

  // the camera shots, in the figure's frame: H = where the figure stands, facing +z (the room), the camera on the room side looking back
  const SH = {
    B: (k) => ({ pos: [-.32 + .1 * k, 1.0, 5.1 - .45 * k], look: [-.15, 1.0, 0], fov: 42 }),               // full length, the trophy on its stand beside you
    C: (k) => ({ pos: [-.25 + .25 * k, .92 + .06 * k, 4.3 - .4 * k], look: [-.12, 1.42 + .06 * k, 0], fov: 44 }),   // the lift, low and pushing in
    P: () => ({ pos: [-.08, 1.3, 4.05], look: [-.08, 1.32, 0], fov: 44 }),                              // the photo (Pub): straight on, eye level
    E: (k) => ({ pos: [-.75 * Math.sin(k * 1.1), 1.0 + .22 * k, 4.0 + .35 * k], look: [-.05, 1.48, 0], fov: 44 })   // the hold: a slow arc back
  };
  // timeline (ms after the last dart). A: the game's own board view while the caller calls it.
  function plan(cfg) {
    if (cfg.kind === 'pub') return { B: 1300, C: 3300, lift: 3500, P: 5300, flash: 5900, pol: 6050, dev: 6400, fly: 7900, end: cfg.dur };
    return { B: 1300, C: 3300, lift: 3500, burst: 3900, E: 5800, end: cfg.dur };
  }

  function start(s0) {
    const Q = q(), lv = lvOf(s0), cfg = LV[lv], tl = plan(cfg), me = Q && Q.meFig && Q.meFig();
    css(); const now = performance.now();
    const ov = document.createElement('div'); ov.id = 's4Cer'; ov.className = 's4-' + cfg.kind; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Championship ceremony. Tap to skip.');
    const nm = (s0.p[0].disp || s0.p[0].name || save.name || 'You'), ev = evName(s0);
    ov.innerHTML = `<div class="s4-glow"></div><div class="s4-bar t"></div><div class="s4-bar b"></div><div class="s4-gs"><small>Game shot</small><b>and the championship</b></div>
      <div class="s4-low"><small>${esc(ev)} · Final</small><b>Champion</b><span>${esc(nm)}</span></div>
      <div class="s4-top"><small>${esc(cfg.name || ev)}</small><b>${esc(cfg.line)}</b></div>
      <div class="s4-note"></div><div class="s4-pol"><img alt=""><i></i></div><div class="s4-flash"></div><div class="s4-skip">Tap to skip ›</div><div class="s4-fade"></div>`;
    document.body.appendChild(ov); document.body.classList.add('s4-cer');
    CER = { s0, lv, cfg, tl, t0: now, ov, me, nm, ev, stage: STAGE, did: {}, last: now, photo: null, k: 0 };
    ov.addEventListener('click', skip); ov.addEventListener('touchend', e => { e.preventDefault(); skip(); }, { passive: false });
    requestAnimationFrame(() => ov.classList.add('gs'));
    try { if (!AUD.buf.crowd) audLoad('crowd', 'assets/voice/crowd_' + (1 + (Math.random() * 4 | 0)) + '.mp3'); if (!AUD.buf.pub) audLoad('pub', 'assets/voice/pub_' + (1 + (Math.random() * 5 | 0)) + '.mp3'); } catch (e) {}
    CER.crowd = crowdSwell(lv, cfg.dur);
    LOG('s4_ceremony', { lv, kind: cfg.kind, me: !!me, v3: window.TOPS_V3FLAG === true });
    API._last = { lv, kind: cfg.kind, started: now };
    return CER;
  }

  // per frame, from the game's camera hook (frame -> TOPS_WALKFX): before 'B' the game's own camera; from 'B' we own it
  function camFx(now, v) {
    const C = CER; if (!C) return null; const t = tOf(C, now), tl = C.tl;
    if (t < tl.B || !v.me) return null;
    if (!C.did.B) { C.did.B = 1; C.ov.classList.add('gsout', 'cine'); setTimeout(() => CER === C && !C.did.lowOff && C.ov.classList.add('low'), 250); window.TOPS_WALKFULL = true; C.me = v.me; C.vis0 = !!v.me.visible; setupFigure(C, v); }
    v.me.visible = true; if (v.fpFig) v.fpFig.visible = false;
    let s; if (C.cfg.kind === 'pub' && t >= tl.P) s = SH.P(); else if (tl.E && t >= tl.E) s = SH.E(sm((t - tl.E) / (tl.end - tl.E))); else if (t >= tl.C) s = SH.C(sm((t - tl.C) / ((tl.E || tl.P) - tl.C))); else s = SH.B(sm((t - tl.B) / (tl.C - tl.B)));
    if (RM) s = SH.P(); { const o = window.TOPS_S4SH, key = C.cfg.kind === 'pub' && t >= tl.P ? 'P' : tl.E && t >= tl.E ? 'E' : t >= tl.C ? 'C' : 'B'; if (o && o[key]) s = o[key]; }   // QA: try a framing
    const H = C.H; v.pos.set(H.x + s.pos[0], s.pos[1], H.z + s.pos[2]); v.look.set(H.x + s.look[0], s.look[1], H.z + s.look[2]);
    try { const cam = q().camera; if (Math.abs(cam.fov - s.fov) > .01) { cam.fov = s.fov; cam.updateProjectionMatrix(); } } catch (e) {}
    return { fov: s.fov };
  }
  function setupFigure(C, v) {
    const me = v.me; C.H = new T.Vector3(0, me.position.y || 0, OZ + .08); C.rot0 = me.rotation.y;
    // hide everyone else near the stage (the opponent and any extras): only the champion and the trophy in shot
    C.hid = []; try { let root = me; while (root.parent) root = root.parent; const wp = new T.Vector3(); root.traverse(o => { if (!o.isBone || !/Hips$/.test(o.name)) return; let f = o; while (f.parent && !(f.userData && f.userData.ck)) f = f.parent; if (!f || f === me || (v.fpFig && f === v.fpFig) || !f.visible) return; o.getWorldPosition(wp); if (Math.hypot(wp.x - C.H.x, wp.z - C.H.z) < 4.5) { f.visible = false; C.hid.push(f); } }); } catch (e) {}
    // the stand comes with us: beside the champion, toward the camera's right
    const st = C.stage || STAGE || stageBuild(C.s0); C.stage = st; if (st) { C.standPos0 = st.grp.position.clone(); C.standRot0 = st.grp.rotation.y; st.grp.position.set(C.H.x - .8, 0, C.H.z + .1); st.grp.rotation.y = .35; /* on the champion's right (screen left): the trophy never crosses the face */ }
    C.handHid = []; try { const B = me.userData.B; [B.LeftHand, B.RightHand].forEach(h => h && h.children.forEach(c => { if (!c.isBone && c.visible && (c.userData.spare || (c.type === 'Group' && c.name !== 's3part'))) { c.visible = false; C.handHid.push(c); } })); } catch (e) {}
    C.act = clip(me, window.TOPS_S4CLIP || 'victory', true) || clip(me, 'cheer', true); C.clipAt = performance.now();
    try { if (window.TOPS_V3FLAG === true) { const Q = q(); Q.mood && Q.mood(me, 'celebrate'); } } catch (e) {}
    // confetti and pyro for this level
    const Q = q(); if (C.cfg.conf && !RM) { C.conf = confettiMake(C.cfg.conf, C.lv >= 6 ? [0xffd15c, 0xffffff, 0xd7232d, 0xffe9a8, 0xc9ced3] : [0xffffff, 0xd7232d, 0xffd15c, 0x9fc6ff]); Q.scene.add(C.conf); }
    if (C.cfg.pyro && !RM) { C.pyro = pyroMake(1200); Q.scene.add(C.pyro); }
    if (C.cfg.kind === 'pub') { C.pint = (st && st.pint) || null; if (C.pint && st.grp.parent) st.grp.parent.attach(C.pint); }
  }
  // after the game's own posing, right before the frame renders: clip time, the arm raise, the trophy and pint in hand, confetti, pyro
  function post() {
    const C = CER; if (!C || !C.did.B || !C.me) return; const me = C.me, now = performance.now(), t = tOf(C, now), tl = C.tl, dt = Math.min(.05, Math.max(0, (now - C.last) / 1000)); C.last = now;
    // the clip clock: the game doesn't tick the player figure's mixer outside its own moments; if anyone else moves this action's time
    // between our frames we stop adding ours (never twice)
    const mx = me.userData.mixer; if (mx) { const a = C.act; if (a && C.aRef === a && Math.abs(a.time - C.aLast) > 1e-4) C.mixExt = true; mx.update(C.mixExt ? 0 : dt); C.aRef = a; C.aLast = a ? a.time : 0; }
    me.position.copy(C.H); me.rotation.set(0, Math.PI, 0); me.updateMatrixWorld(true);   // facing the room (and the camera)
    // clips: victory once, then idle under the raise; the Pub ends with a drink
    if (!C.did.idle && t >= tl.C - 150) { C.did.idle = 1; C.act = clip(me, 'idle', false) || C.act; }
    if (C.cfg.kind === 'pub' && !C.did.drink && t >= tl.fly + 250) { C.did.drink = 1; C.act = clip(me, 'drink', false) || C.act; }
    const B = me.userData.B; const st = C.stage;
    const pub = C.cfg.kind === 'pub';
    if (B && B.LeftArm && B.RightArm && (t >= tl.C || pub)) {
      const w = sm((t - tl.lift) / 420), { S: Sv, U, F } = figFrame(me, B), dv = (a, b, c) => Sv.clone().multiplyScalar(a).addScaledVector(U, b).addScaledVector(F, c);
      const A = window.TOPS_S4ARM || ARM[pub ? 'pub' : 'two'];   // [S, U, F] in the figure's frame (S = its left)
      aimBone(B.RightArm, B.RightForeArm, dv(...A.ru), w); aimBone(B.RightForeArm, B.RightHand, dv(...A.rf), w);
      if (pub && A.lu0) {   // the pint: held low from the cut, raised to the room with the cup, then the drink clip takes the arm
        const mixv = (a, b) => dv(...a).lerp(dv(...b), w); const wl = C.did.drink ? Math.max(0, 1 - (t - tl.fly - 250) / 300) : 1;
        aimBone(B.LeftArm, B.LeftForeArm, mixv(A.lu0, A.lu), wl); aimBone(B.LeftForeArm, B.LeftHand, mixv(A.lf0, A.lf), wl);
      } else { aimBone(B.LeftArm, B.LeftForeArm, dv(...A.lu), w); aimBone(B.LeftForeArm, B.LeftHand, dv(...A.lf), w); }
      // the trophy: from the stand into the hands (an arc over 450 ms), then held
      if (st && st.grp.parent && t >= tl.C) { const tr = st.trophy; if (!C.trFrom) { st.grp.updateMatrixWorld(true); C.trFrom = tr.getWorldPosition(new T.Vector3()); st.grp.parent.attach(tr); } const k = sm((t - tl.lift) / 450);
        const hr = B.RightHand.getWorldPosition(new T.Vector3());
        const tgt = hr.clone().addScaledVector(U, -tr.userData.grip * tr.scale.y + .02).addScaledVector(F, .03);
        const p = C.trFrom.clone().lerp(tgt, k); p.y += Math.sin(k * Math.PI) * .18; tr.position.copy(p); tr.rotation.set(0, (1 - k) * st.grp.rotation.y, 0); tr.updateMatrixWorld(true);
      }
      if (C.pint) { const pt = C.pint, hl = B.LeftHand.getWorldPosition(new T.Vector3()); pt.position.copy(hl).addScaledVector(U, -.11).addScaledVector(F, .085).addScaledVector(Sv, .02); /* in front of the fist, gripped round its top */ pt.rotation.set(0, 0, 0); pt.updateMatrixWorld(true); }
    }
    // beats
    if (!C.did.lowOff && t >= tl.C) { C.did.lowOff = 1; C.ov.classList.remove('low'); }
    if (!C.did.lift && t >= tl.lift) { C.did.lift = 1; try { V.cheer && V.cheer(1); } catch (e) {} setTimeout(() => CER === C && !C.did.P && C.ov.classList.add('top'), 380); }
    if (tl.burst && !C.did.burst && t >= tl.burst) { C.did.burst = 1; if (C.conf) { const n = C.conf.userData.P.length; confettiFire(C.conf, C.H, now, 0, n * .45 | 0, 'cannon'); confettiFire(C.conf, C.H, now + 300, n * .45 | 0, n, 'rain'); synth('pop'); }
      if (C.pyro) { C.pyroBases = [-1.15, -.8, .8, 1.15].map(x => new T.Vector3(C.H.x + x, .05, C.H.z - 1.6)); /* behind the champion, at the frame edges */ pyroFire(C.pyro, C.pyroBases, t, 150); synth('pyro'); C.ov.querySelector('.s4-glow').style.cssText = 'opacity:1;transition:opacity .15s'; setTimeout(() => { if (CER === C) C.ov.querySelector('.s4-glow').style.cssText = 'opacity:0;transition:opacity 1.2s'; }, 700); } }
    if (C.pyro && !C.did.pyro2 && t >= tl.burst + 1900) { C.did.pyro2 = 1; pyroFire(C.pyro, C.pyroBases, t, 150); synth('pyro'); const g = C.ov.querySelector('.s4-glow'); g.style.cssText = 'opacity:.85;transition:opacity .15s'; setTimeout(() => { if (CER === C) g.style.cssText = 'opacity:0;transition:opacity 1.2s'; }, 650); }
    if (C.conf) confettiStep(C.conf, now, dt); if (C.pyro) pyroStep(C.pyro, t);
    if (C.cfg.kind === 'pub') pubBeats(C, t, now);
    if (t >= tl.end && !C.did.end) { C.did.end = 1; finish('done'); }
  }
  function pubBeats(C, t, now) {
    const tl = C.tl, ov = C.ov;
    if (!C.did.P && t >= tl.P) { C.did.P = 1; ov.classList.remove('low', 'top'); const n = ov.querySelector('.s4-note'); n.textContent = 'Photo for the wall'; ov.classList.add('note'); }
    if (!C.did.flash && t >= tl.flash) { C.did.flash = 1; ov.classList.remove('note'); shoot(C); }
    if (!C.did.pol && t >= tl.pol && C.photo) { C.did.pol = 1; const p = ov.querySelector('.s4-pol'); p.querySelector('img').src = C.photo.img; p.querySelector('i').textContent = C.photo.cap; ov.classList.add('pol'); }
    if (!C.did.dev && t >= tl.dev && C.did.pol) { C.did.dev = 1; ov.classList.add('dev'); }
    if (!C.did.fly && t >= tl.fly && C.did.pol) { C.did.fly = 1; const p = ov.querySelector('.s4-pol'); const r = slotOnScreen(), b = p.getBoundingClientRect(); const sx = r.w / b.width;
      p.classList.add('fly'); p.style.transform = `translate(${r.x + r.w / 2 - (b.left + b.width / 2)}px,${r.y + r.h / 2 - (b.top + b.height / 2)}px) translate(-50%,-50%) rotate(0deg) scale(${sx})`; p.style.left = (b.left + b.width / 2) + 'px'; p.style.top = (b.top + b.height / 2) + 'px';
      setTimeout(() => { if (CER !== C) return; loadImg(C.photo.img).then(im => { hangNow(im); p.style.opacity = '0'; const n = ov.querySelector('.s4-note'); n.textContent = 'On the wall at the Kauri Arms'; ov.classList.add('note'); }).catch(() => {}); }, 760); }
  }
  // the photo: the next frame the game draws, copied from its own canvas straight after the draw (no extra render, no new shader)
  function shoot(C) {
    const fl = C.ov.querySelector('.s4-flash'); if (!RM) { fl.style.cssText = 'opacity:1;transition:none'; requestAnimationFrame(() => requestAnimationFrame(() => { fl.style.cssText = 'opacity:0;transition:opacity .55s ease-out'; })); }
    synth('shutter'); C.wantShot = true;
  }
  function grab(C) {
    try { const R = q().renderer, cv = R.domElement, W = cv.width, H = cv.height; const sw = W, sh = Math.round(W * 3 / 4); const sy = Math.round(H * .5 - sh * .58);
      const c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'); x.drawImage(cv, 0, Math.max(0, sy), sw, sh, 0, 0, 320, 240);
      // a flash photo: lifted shadows, a touch of warmth and a soft vignette
      x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(40,30,20,.18)'; x.fillRect(0, 0, 320, 240); x.globalCompositeOperation = 'source-over';
      const g = x.createRadialGradient(160, 110, 60, 160, 120, 210); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, 320, 240);
      const wk = (() => { try { return TOPS_S3._circ().week; } catch (e) { return null; } })();
      const cap = `${C.nm} · ${LV[C.lv].name || C.ev}${wk ? ' · Wk ' + wk : ''}`;
      C.photo = { img: c.toDataURL('image/jpeg', .8), cap, ev: C.s0.s3.id, lv: C.lv, wk, name: C.nm, at: new Date().toISOString() };
      const n = wallAdd(C.photo); LOG('s4_photo', { kb: Math.round(C.photo.img.length * .75 / 1024), kept: n });
    } catch (e) { C.shotErr = String(e && e.message || e).slice(0, 120); LOG('s4_photo_err', { m: C.shotErr }); }
  }
  // skip: straight to the end. At the Pub the photo is still taken (posed at the flash, drawn once) so the wall never misses a win
  function skip() {
    const C = CER; if (!C || C.did.end) return; const t = performance.now() - C.t0;
    LOG('s4_skip', { at: Math.round(t), kind: C.cfg.kind });
    if (C.cfg.kind === 'pub' && !C.photo && !C.skipShot) { C.skipShot = true; C.t0 = performance.now() - C.tl.flash; C.ov.classList.add('out'); C.wantShot = true; C.silentShot = true; return; }
    C.did.end = 1; finish('skip');
  }
  function finish(why) {
    const C = CER; if (!C) return; C.ov.classList.add('out');
    setTimeout(() => {
      if (CER !== C) return; CER = null;
      try { if (C.photo && C.cfg.kind === 'pub' && !C.did.fly) loadImg(C.photo.img).then(hangNow).catch(() => {}); } catch (e) {}
      try { if (C.hid) C.hid.forEach(f => { f.visible = true; }); if (C.handHid) C.handHid.forEach(f => { f.visible = true; }); } catch (e) {}
      try { if (C.me) { C.me.visible = !!C.vis0; C.me.rotation.y = C.rot0 || 0; const Q = q(); Q.playClip(C.me, 'idle', { fade: .3 }); } } catch (e) {}
      try { const Q = q(); [C.conf, C.pyro].forEach(o => { if (o && o.parent) o.parent.remove(o); }); } catch (e) {}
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
  const _fx = window.TOPS_WALKFX; window.TOPS_WALKFX = function (now, v) { if (CER) { try { return camFx(now, v); } catch (e) { console.warn('s4 cam', e); finish('error'); return null; } } return _fx ? _fx.apply(this, arguments) : null; };
  const _post = window.TOPS_WALKPOST; window.TOPS_WALKPOST = function () { if (CER) { try { post(); } catch (e) { console.warn('s4 post', e); finish('error'); } return; } return _post ? _post.apply(this, arguments) : undefined; };
  // the photo: copy the frame the game just drew (same task, before the browser presents it)
  function hookRender() { const Q = q(); if (!Q || !Q.renderer || Q.renderer.__s4) return; const R = Q.renderer, r0 = R.render; R.__s4 = true;
    R.render = function (sc, cam) { const r = r0.apply(this, arguments); const C = CER; if (C && C.wantShot) C.shotErr = 'seen:' + (sc === Q.scene) + (cam === Q.camera) + !R.getRenderTarget(); if (C && C.wantShot && sc === Q.scene && cam === Q.camera && !R.getRenderTarget()) { C.wantShot = false; grab(C); if (C.silentShot) finish('skip'); } return r; }; }
  // a final: the trophy beside the oche from the first dart; the championship clip asked for (off the throw path, once)
  if (typeof beginMatch === 'function') {
    const _bm = beginMatch; window.beginMatch = beginMatch = function () {
      if (CER) { CER.did.end = 1; const C = CER; CER = null; try { C.ov.remove(); } catch (e) {} document.body.classList.remove('s4-cer'); window.TOPS_WALKFULL = false; }
      stageDrop(); const r = _bm.apply(this, arguments);
      const s1 = S; setTimeout(() => { try { if (S === s1 && isFinal(S) && !S.done) { hookRender(); stageBuild(S); audLoad('gsc', 'assets/voice/gsc.mp3'); audLoad(lvOf(S) === 0 ? 'pub' : 'crowd', lvOf(S) === 0 ? 'assets/voice/pub_' + (1 + (Math.random() * 5 | 0)) + '.mp3' : 'assets/voice/crowd_' + (1 + (Math.random() * 4 | 0)) + '.mp3'); LOG('s4_final', { lv: lvOf(S) }); } } catch (e) { console.warn('s4 final', e); } }, 0);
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
  API.wall = wall; API.skip = skip; API._cfg = LV; API._slot = SLOT;
})();
