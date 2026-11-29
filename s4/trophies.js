// TOPS Season 4 · trophies (Director, 29 Nov). One distinct trophy per event family, built in code (no glb, ~1-4k triangles each).
// Engine wires behind ?s4=1. Plain script: defines window.TOPS_TROPHY = { EVENTS, LIST, build(THREE, id, opts), spec(id) }.
//   build(THREE, id, { name, line2, w3?: false }) -> THREE.Group, base on y=0, front facing +z, height in metres (real-world size).
//   name / line2 engrave the front plate (e.g. 'H. KELLY', 'WK 12 · S4'). Materials are MeshStandardMaterial (r128); they want an env map.
//   Vinyl look: thick rounded profiles, soft bevels, glossy plastic-y metal (roughness .18-.45), no thin wire detail that aliases on a phone.
(function () {
  const EVENTS = {   // tc/circuit.js event id -> trophy id
    pub_night: 'kauri_league', kauri_cup: 'kauri_cup',
    club_night: 'rsa_shield', interclub: 'interclub', assoc_open: 'waitakere_open',
    northland: 'opens', waikato: 'opens', bop: 'opens', manawatu: 'opens', hb: 'opens', akl_open: 'opens_akl',
    dpnz_wlg: 'dpnz', dpnz_ham: 'dpnz', dpnz_akl: 'dpnz', dpnz_rot: 'dpnz', dpnz_chc: 'dpnz', dpnz_dun: 'dpnz', dpnz_oom: 'dpnz_oom',
    tt_bne: 'tt_shield', qschool: 'tour_card', pc_wigan: 'players_champ', pc_mk: 'players_champ', pc_hild: 'players_champ', palace: 'sid_waddell'
  };
  const LIST = {   // h = real height in metres; the ladder runs ~0.3 m at the Pub to ~0.95 m at the Palace (Sid Waddell ~3x the pub cups)
    kauri_league:   { n: 'Kauri Arms League Night shield', h: .36, tier: 0, plate: 'KAURI ARMS · LEAGUE NIGHT' },
    kauri_cup:      { n: 'The Kauri Cup', h: .27, tier: 0, plate: 'THE KAURI CUP' },
    rsa_shield:     { n: 'RSA Club Night shield', h: .38, tier: 1, plate: 'HENDERSON RSA' },
    interclub:      { n: 'Interclub Cup', h: .26, tier: 1, plate: 'INTERCLUB · AUCKLAND' },
    waitakere_open: { n: 'Waitākere Open chalice', h: .28, tier: 1, plate: 'WAITĀKERE OPEN' },
    opens:          { n: 'Regional Open cup (enamel collar per region)', h: .44, tier: 2, plate: 'OPEN' },
    opens_akl:      { n: 'Auckland Open urn', h: .62, tier: 2, plate: 'AUCKLAND OPEN' },
    dpnz:           { n: 'DPNZ Tour trophy', h: .55, tier: 3, plate: 'DPNZ TOUR' },
    dpnz_oom:       { n: 'DPNZ Order of Merit salver', h: .3, tier: 3, plate: 'ORDER OF MERIT' },
    tt_shield:      { n: 'Trans-Tasman Shield', h: .57, tier: 4, plate: 'TRANS-TASMAN' },
    tour_card:      { n: 'PDC Tour Card in its mount', h: .19, tier: 5, plate: 'Q-SCHOOL' },
    players_champ:  { n: 'Players Championship crystal', h: .47, tier: 5, plate: 'PLAYERS CHAMPIONSHIP' },
    sid_waddell:    { n: 'The Sid Waddell Trophy', h: .95, tier: 6, plate: 'WORLD CHAMPION' }
  };

  function M(T) {   // shared palette, made once per THREE
    if (M._c && M._t === T) return M._c;
    const S = (c, m, r, o) => { const k = new T.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o || {})); if (k.color.convertSRGBToLinear) k.color.convertSRGBToLinear(); return k; };
    M._t = T; M._c = {
      gold: S(0xe6b44c, .95, .22), goldDeep: S(0xc8922e, .95, .3), silver: S(0xdde2e8, 1, .24), pewter: S(0x8f8b82, .85, .42),
      brass: S(0xcfa552, .85, .32), wood: S(0x6d3b1f, .05, .48), woodDark: S(0x3f2213, .05, .45), black: S(0x141416, .05, .5),
      glass: S(0xf2f6f2, .05, .04, { transparent: true, opacity: .32 }), beer: S(0xc2701a, 0, .25), glassEdge: S(0xf8fbf8, .1, .05, { transparent: true, opacity: .3 }),
      foam: S(0xf4ead2, 0, .7), red: S(0xc8102e, .1, .35), green: S(0x0f7a44, .2, .35), crystal: S(0xdff2ff, .2, .05, { transparent: true, opacity: .45 }),
      card: S(0xffffff, 0, .5), white: S(0xf2f2f2, .1, .4),
      amber: S(0x70391a, 0, .36), walnut: S(0x4a2816, 0, .4), poppy: S(0xd1182f, .15, .26), leaf: S(0x2f7d32, .15, .3), charcoal: S(0x24272c, .2, .3),
      silverBright: S(0xeef1f5, 1, .2), silverSatin: S(0xb9bfc7, 1, .38), goldSat: S(0xffb300, 1, .2, { emissive: 0x2a1600 }), glint: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, depthWrite: false }), enamelBlack: S(0x15171b, .15, .18), enamelGreen: S(0x0d7a45, .15, .2), starGold: S(0xffc928, .6, .25), navy: S(0x0f2c66, .2, .3),
      glassFacet: S(0xf4f8f4, .05, .03, { transparent: true, opacity: .2, flatShading: true }),
      crystalFacet: S(0x86b6e6, .2, .0, { emissive: 0x081a2e, transparent: true, opacity: .3, flatShading: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.6 }),
      crystalCore: S(0x3f78b8, .05, .1, { transparent: true, opacity: .2, flatShading: true, depthWrite: false, envMapIntensity: 2 })
    };
    M._c.beer = S(0xb5640a, 0, .2, { flatShading: true });
    return M._c;
  }
  M.enamel = (T, c) => { M._en = M._en || {}; if (!M._en[c]) { const k = new T.MeshStandardMaterial({ color: c, metalness: .15, roughness: .22 }); k.color.convertSRGBToLinear && k.color.convertSRGBToLinear(); M._en[c] = k; } return M._en[c]; };
  const V2 = (T, a) => a.map(([x, y]) => new T.Vector2(x, y));
  function lathe(T, pts, mat, seg) { const g = new T.LatheGeometry(V2(T, pts), seg || 48); g.computeVertexNormals(); return new T.Mesh(g, mat); }
  // a rounded profile helper: [[r,y],...] with each corner softened by k (Vinyl bevel)
  function soft(pts, k) {
    k = k == null ? .006 : k; const o = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
      const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]); const t1 = Math.min(k, d1 / 2) / d1, t2 = Math.min(k, d2 / 2) / d2;
      const p = [b[0] + (a[0] - b[0]) * t1, b[1] + (a[1] - b[1]) * t1], q = [b[0] + (c[0] - b[0]) * t2, b[1] + (c[1] - b[1]) * t2];
      for (let s = 0; s <= 3; s++) { const t = s / 3, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); }
    }
    o.push(pts[pts.length - 1]); return o;
  }
  function box(T, w, h, d, mat, bev) {   // rounded box (extruded rounded rect)
    bev = bev == null ? Math.min(w, h, d) * .12 : bev; const s = new T.Shape(), x = w / 2 - bev, y = h / 2 - bev, r = bev;
    s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
    s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r * .6), bevelEnabled: true, bevelSize: r * .6, bevelThickness: r * .6, bevelSegments: 3, curveSegments: 6 });
    g.center(); g.computeVertexNormals(); return new T.Mesh(g, mat);
  }
  function plinth(T, w, h, d, mat, y0) { const m = box(T, w, h, d, mat); m.position.y = (y0 || 0) + h / 2; return m; }
  function roundPlinth(T, r1, r2, h, mat, y0) { const m = lathe(T, soft([[0, 0], [r1, 0], [r1, h * .15], [r2, h * .85], [r2, h], [0, h]], .008), mat); m.position.y = y0 || 0; return m; }
  // a chunky ear handle in the x/y plane: joins the wall at (x0,yTop) and (x0,yBot), bulges out by `out`; s = +1 right, -1 left
  function ear(T, mat, s, x0, yTop, yBot, out, tube) {
    const h = yTop - yBot, P = [[x0 - tube * .6, yTop], [x0 + out * .55, yTop + h * .14], [x0 + out, yTop - h * .3], [x0 + out * .78, yBot + h * .18], [x0 - tube * .4, yBot]];
    const c = new T.CatmullRomCurve3(P.map(([x, y]) => new T.Vector3(s * x, y, 0))); const m = new T.Mesh(new T.TubeGeometry(c, 40, tube, 12, false), mat);
    [P[0], P[4]].forEach(([x, y]) => { const b = new T.Mesh(new T.SphereGeometry(tube * 1.25, 12, 10), mat); b.position.set(s * x, y, 0); m.add(b); }); return m;
  }
  function earPair(T, mat, x0, yTop, yBot, out, tube) { const g = new T.Group(); g.add(ear(T, mat, 1, x0, yTop, yBot, out, tube), ear(T, mat, -1, x0, yTop, yBot, out, tube)); return g; }
  // an extruded silver-fern frond silhouette (for the DPNZ handles), spine from (0,0) curling up to the tip
  function frond(T, mat, len, wid, dep) {
    const N = 60, L = [], Rr = [], A = Math.PI * .95;
    for (let i = 0; i <= N; i++) { const t = i / N, sx = Math.sin(t * A) * len * .32, sy = t * len, dx = Math.cos(t * A) * .32 * A, dy = 1, n = Math.hypot(dx, dy);
      const w = wid * Math.sin(Math.PI * Math.min(1, t * 1.08)) * (1 - t * .45) * (.62 + .38 * Math.abs(Math.sin(t * Math.PI * 9)));
      L.push([sx - dy / n * w, sy + dx / n * w]); Rr.push([sx + dy / n * w, sy - dx / n * w]); }
    const sh = new T.Shape(); sh.moveTo(L[0][0], L[0][1]); L.forEach(p => sh.lineTo(p[0], p[1])); for (let i = N; i >= 0; i--) sh.lineTo(Rr[i][0], Rr[i][1]); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: true, bevelSize: dep * .5, bevelThickness: dep * .5, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -dep / 2); g.computeVertexNormals(); return new T.Mesh(g, mat);
  }
  function handle(T, r, tube, mat, arc) { const g = new T.TorusGeometry(r, tube, 12, 28, arc || Math.PI * 1.3); return new T.Mesh(g, mat); }
  // engraved plate: canvas text on brass, readable at card size
  function plate(T, w, h, lines, opts) {
    opts = opts || {}; const cv = document.createElement('canvas'), W = 512, H = Math.round(512 * h / w); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, opts.c1 || '#e9c877'); g.addColorStop(.5, opts.c2 || '#c99a3e'); g.addColorStop(1, opts.c1 || '#e3bd68');
    x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(70,45,10,.55)'; x.lineWidth = Math.max(4, H * .06); x.strokeRect(x.lineWidth / 2 + 4, x.lineWidth / 2 + 4, W - x.lineWidth - 8, H - x.lineWidth - 8);
    x.fillStyle = opts.ink || '#3d2608'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (opts.badge) { const r = H * .36, cx = H * .55; x.fillStyle = opts.badge[0]; x.beginPath(); x.arc(cx, H / 2, r, 0, 7); x.fill(); x.lineWidth = H * .06; x.strokeStyle = '#3d2608'; x.stroke();
      x.fillStyle = '#fff'; x.font = `900 ${r * .95}px "Arial Black", Arial`; x.fillText(opts.badge[1], cx, H / 2 + r * .05); x.translate(H * 1.02, 0); x.scale((W - H * 1.08) / W, 1); }
    const L = lines.filter(Boolean), n = L.length;
    L.forEach((t, i) => { const fs = Math.min(H / (n + .9) * (i === 0 ? .78 : .62), W / Math.max(6, t.length) * 1.55); x.font = `${i === 0 ? 800 : 700} ${fs}px "Arial Black", Arial, sans-serif`; x.fillText(t, W / 2, H * (i + 1) / (n + 1)); });
    const tex = new T.CanvasTexture(cv); tex.anisotropy = 4; if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, metalness: .6, roughness: .35 })); m.userData.plate = true; return m;
  }
  function dartboard(T, r) {   // flat painted dartboard disc (medallion)
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), c = 128;
    x.fillStyle = '#111'; x.beginPath(); x.arc(c, c, 128, 0, 7); x.fill();
    for (let i = 0; i < 20; i++) { const a0 = (i - .5) / 20 * Math.PI * 2 - Math.PI / 2, a1 = a0 + Math.PI / 10;
      [[100, 108, i % 2 ? '#0f7a44' : '#c8102e'], [62, 100, i % 2 ? '#f3e6c4' : '#151515'], [56, 62, i % 2 ? '#0f7a44' : '#c8102e'], [14, 56, i % 2 ? '#f3e6c4' : '#151515']].forEach(([r0, r1, col]) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, r1, a0, a1); x.arc(c, c, r0, a1, a0, true); x.fill(); }); }
    x.fillStyle = '#0f7a44'; x.beginPath(); x.arc(c, c, 14, 0, 7); x.fill(); x.fillStyle = '#c8102e'; x.beginPath(); x.arc(c, c, 6, 0, 7); x.fill();
    const tex = new T.CanvasTexture(cv); if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    return new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshStandardMaterial({ map: tex, roughness: .55, metalness: 0 }));
  }
  function emblem(T, r, draw) {   // round canvas emblem (fern, Southern Cross, poppy)
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; draw(cv.getContext('2d'), 256);
    const tex = new T.CanvasTexture(cv); if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    return new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .3, metalness: .5 }));
  }
  function fernPath(x, cx, cy, len, ang, col) {   // simple silver-fern frond
    x.save(); x.translate(cx, cy); x.rotate(ang); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = len * .035; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .08, -len * .5, 0, -len); x.stroke();
    for (let i = 1; i < 16; i++) { const t = i / 16, y = -len * t, w = len * .26 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * .35);
      [1, -1].forEach(s => { x.beginPath(); x.ellipse(s * w * .5, y - w * .12, w * .5, len * .022, s * .5, 0, 7); x.fill(); }); }
    x.restore();
  }
  function star(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }

  // ---- round 2 kit: chunky shared parts ----
  function gadroons(T, mat, r, y, n, s) { const g = new T.Group(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(s, 12, 10), mat); b.scale.set(.75, 1.6, .75); b.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.add(b); } return g; }
  function ring(T, mat, r, t, y) { const m = new T.Mesh(new T.TorusGeometry(r, t, 12, 64), mat); m.rotation.x = Math.PI / 2; m.position.y = y; return m; }
  function ext(T, shape, mat, dep, bev, seg) { const g = new T.ExtrudeGeometry(shape, { depth: dep, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: seg || 3, curveSegments: 18 }); g.translate(0, 0, -dep / 2); g.computeVertexNormals(); return new T.Mesh(g, mat); }
  function lens(T, len, wid) { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(wid, len * .45, 0, len); s.quadraticCurveTo(-wid, len * .45, 0, 0); return s; }
  function starShape(T, r) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * .45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath(); return s; }
  function heater(T, w, h, top) {   // heraldic shield outline, centred on 0, rounded shoulders when top>0
    const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a, b - top); s.quadraticCurveTo(-a, b, -a + top, b); s.lineTo(a - top, b); s.quadraticCurveTo(a, b, a, b - top);
    s.lineTo(a, -b * .05); s.bezierCurveTo(a, -b * .6, a * .4, -b * .85, 0, -b); s.bezierCurveTo(-a * .4, -b * .85, -a, -b * .6, -a, -b * .05); s.closePath(); return s;
  }
  function fernHandle(T, mat, s) {   // a thick sweeping fern frond: tube spine + rounded extruded leaflets, in the x/y plane; s = +1 right, -1 left
    const g = new T.Group(), P = [[.07, .25], [.14, .29], [.165, .37], [.15, .45], [.105, .5]].map(([x, y]) => new T.Vector3(x, y, 0)), c = new T.CatmullRomCurve3(P);
    g.add(new T.Mesh(new T.TubeGeometry(c, 48, .011, 10, false), mat)); const tip = new T.Mesh(new T.SphereGeometry(.013, 12, 10), mat); tip.position.copy(P[4]); g.add(tip);
    for (let i = 0; i < 9; i++) { const t = .09 + i / 9 * .84, p = c.getPointAt(t), d = c.getTangentAt(t), nrm = new T.Vector3(-d.y, d.x, 0), side = i % 2 ? 1 : -1;
      const L = .07 * (1 - t * .5), lf = ext(T, lens(T, L, L * .5), mat, .006, .004, 3), ang = Math.atan2(d.y, d.x) - Math.PI / 2 + side * .95;
      lf.position.set(p.x, p.y, 0); lf.rotation.z = ang; g.add(lf); }
    g.scale.x = s; return g;
  }
  function fernFlat(T, mat, len, wid, dep) {   // an embossed silver fern: gently curved flat spine + paired rounded leaflets, base at (0,0), tip at (~0,len)
    const g = new T.Group(), c = new T.QuadraticBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(len * .12, len * .55, 0), new T.Vector3(-len * .02, len, 0));
    const tb = new T.Mesh(new T.TubeGeometry(c, 40, wid * .09, 8, false), mat); tb.scale.z = .5; g.add(tb);
    const n = 13; for (let i = 0; i < n; i++) { const t = .06 + i / n * .9, p = c.getPointAt(t), d = c.getTangentAt(t), base = Math.atan2(d.y, d.x) - Math.PI / 2;
      const L = wid * (1 - t * .7) * (t < .12 ? .7 : 1); [1, -1].forEach(sd => { const lf = ext(T, lens(T, L, L * .26), mat, dep * .5, dep * .35, 2); lf.position.set(p.x, p.y, 0); lf.rotation.z = base + sd * 1.15; g.add(lf); }); }
    const tip = ext(T, lens(T, wid * .35, wid * .1), mat, dep * .5, dep * .35, 2); const pe = c.getPointAt(.97); tip.position.set(pe.x, pe.y, 0); g.add(tip); return g;
  }
  function raised(T, w, h, lines, opts) {   // plate on a raised brass/silver tablet
    opts = opts || {}; const g = new T.Group(), back = box(T, w + .01, h + .01, .007, opts.silver ? M(T).silver : M(T).brass, .003); g.add(back);
    const f = plate(T, w, h, lines, opts); f.position.z = .0037; g.add(f); return g;
  }
  function faceTex(T, W, H, draw) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; draw(cv.getContext('2d'), W, H); const t = new T.CanvasTexture(cv); t.anisotropy = 4; if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; return t; }
  const REGION = { northland: ['NORTHLAND', 0x12a39a, 'N'], waikato: ['WAIKATO', 0xd4232f, 'W'], bop: ['BAY OF PLENTY', 0xf2a900, 'B'], manawatu: ['MANAWATŪ', 0x2e6fd0, 'M'], hb: ["HAWKE'S BAY", 0x8c3fb8, 'H'] };

  const B = {
    kauri_league(T, o) {   // the pub shield: thick bevelled amber-wood heater, a raised dartboard medallion, brass plate
      const m = M(T), g = new T.Group();
      const sh = ext(T, heater(T, .23, .25, .03), m.amber, .03, .014, 5); sh.position.set(0, .17, 0); g.add(sh);
      const my = .285, med = new T.Mesh(new T.CylinderGeometry(.067, .069, .022, 48), m.brass); med.rotation.x = Math.PI / 2; med.position.set(0, my, .024); g.add(med);
      const db = dartboard(T, .058); db.position.set(0, my, .0355); g.add(db); const rim = new T.Mesh(new T.TorusGeometry(.062, .008, 10, 48), m.brass); rim.position.set(0, my, .035); g.add(rim);
      const p = raised(T, .15, .045, [o.title || LIST.kauri_league.plate, o.name, o.line2]); p.position.set(0, .15, .026); g.add(p);
      g.add(plinth(T, .21, .035, .09, m.woodDark)); return g;
    },
    kauri_cup(T, o) {   // a chunky panelled pint stein in clear glass, golden beer, a fat foam cap, gold rim, on a rimu plinth with a gold dart
      const m = M(T), g = new T.Group(); g.add(plinth(T, .17, .035, .16, m.woodDark)); g.add(plinth(T, .135, .028, .13, m.wood, .035));
      const y0 = .063, gl = lathe(T, [[0, .004], [.06, 0], [.07, .01], [.072, .16], [.068, .17], [.062, .168], [.062, .02], [0, .02]], m.glassFacet, 10); gl.position.y = y0; gl.rotation.y = Math.PI / 10; g.add(gl);
      const beer = lathe(T, [[0, .021], [.06, .021], [.061, .145], [0, .145]], m.beer, 10); beer.position.y = y0; beer.rotation.y = Math.PI / 10; g.add(beer);
      const foam = lathe(T, soft([[0, .14], [.066, .14], [.076, .16], [.074, .178], [.05, .195], [0, .2]], .008), m.foam); foam.position.y = y0; g.add(foam);
      g.add(ring(T, m.gold, .071, .005, y0 + .158));
      g.add(ear(T, m.glassEdge, 1, .07, y0 + .148, y0 + .04, .052, .017));
      const dart = new T.Group(), bar = lathe(T, soft([[0, -.024], [.006, -.019], [.0075, .0], [.006, .021], [0, .025]], .002), m.gold, 16); dart.add(bar);
      const tp = new T.Mesh(new T.ConeGeometry(.0026, .032, 8), m.silver); tp.position.y = -.04; tp.rotation.x = Math.PI; dart.add(tp);
      const fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(.019, .012); fs.lineTo(.019, .034); fs.lineTo(0, .04); fs.closePath();
      for (let k = 0; k < 4; k++) { const f = new T.Mesh(new T.ExtrudeGeometry(fs, { depth: .002, bevelEnabled: false }), m.green); f.position.y = .028; f.rotation.y = k * Math.PI / 2; dart.add(f); }
      dart.position.set(-.066, .112, .045); dart.rotation.set(.25, 0, .55); g.add(dart);
      const p = raised(T, .11, .028, [o.title || 'THE KAURI CUP', o.name]); p.position.set(0, .049, .0685); g.add(p); return g;
    },
    rsa_shield(T, o) {   // club shield: broad stepped walnut heater, big raised enamel poppy, brass name plaques
      const m = M(T), g = new T.Group();
      const back = ext(T, heater(T, .3, .32, .06), m.walnut, .03, .012, 4); back.position.set(0, .215, -.006); g.add(back);
      const face = ext(T, heater(T, .255, .275, .048), m.woodDark, .014, .008, 3); face.position.set(0, .218, .02); g.add(face);
      const edge = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(heater(T, .272, .292, .054).getSpacedPoints(80).map(p => new T.Vector3(p.x, p.y, 0)), true), 120, .006, 8, true), m.brass); edge.position.set(0, .218, .022); g.add(edge);
      const pg = new T.Group(); pg.position.set(0, .29, .046); g.add(pg);
      for (let i = 0; i < 4; i++) { const pe = ext(T, (() => { const s = new T.Shape(); s.absellipse(0, .03, .033, .03, 0, Math.PI * 2); return s; })(), m.poppy, .008, .006, 3); pe.rotation.z = i * Math.PI / 2 + .3; pe.position.z = i % 2 * .003; pg.add(pe); }
      const ctr = new T.Mesh(new T.SphereGeometry(.017, 18, 12), m.black); ctr.scale.z = .6; ctr.position.z = .012; pg.add(ctr);
      const lf = ext(T, lens(T, .05, .016), m.leaf, .005, .003); lf.position.set(.01, -.035, .004); lf.rotation.z = -2.6; pg.add(lf);
      for (let i = 0; i < 6; i++) { const pl = box(T, .07, .019, .006, m.brass, .003); pl.position.set(i % 2 ? .055 : -.055, .215 - Math.floor(i / 2) * .029, .038); g.add(pl); }
      const p = raised(T, .17, .042, [o.title || 'HENDERSON RSA', o.name, o.line2]); p.position.set(0, .12, .039); g.add(p);
      g.add(plinth(T, .25, .035, .1, m.black)); return g;
    },
    interclub(T, o) {   // squat bulbous satin-pewter cup, rolled lip, thick C handles, dark walnut drum base
      const m = M(T), g = new T.Group(); g.add(roundPlinth(T, .092, .083, .055, m.walnut)); g.add(ring(T, m.pewter, .084, .005, .055));
      g.add(lathe(T, soft([[0, .055], [.045, .055], [.036, .07], [.026, .095], [.04, .11], [.085, .16], [.092, .2], [.082, .24], [.074, .25], [0, .25]], .01), m.pewter, 56));
      g.add(ring(T, m.pewter, .078, .011, .25));
      g.add(earPair(T, m.pewter, .085, .235, .14, .06, .014));
      const p = raised(T, .1, .028, [o.title || 'INTERCLUB', o.name]); p.position.set(0, .028, .0865); p.rotation.x = -.11; g.add(p); return g;
    },
    waitakere_open(T, o) {   // compact open gold chalice: wide round bowl, short stem with a kauri-cone knot, no lid
      const m = M(T), g = new T.Group(); g.add(plinth(T, .15, .045, .15, m.black));
      g.add(lathe(T, soft([[0, .045], [.055, .045], [.045, .06], [.024, .08], [.024, .105], [.034, .12], [.085, .15], [.112, .2], [.116, .25], [.108, .265], [0, .265]], .01), m.gold, 56));
      g.add(ring(T, m.gold, .111, .0115, .262));
      const cone = lathe(T, soft([[0, .075], [.03, .08], [.036, .092], [.03, .104], [0, .11]], .005), m.goldDeep); g.add(cone);
      for (let i = 0; i < 3; i++) g.add(ring(T, m.goldDeep, .034 - Math.abs(i - 1) * .004, .004, .083 + i * .01));
      const p = raised(T, .1, .03, [o.title || 'WAITĀKERE OPEN', o.name]); p.position.set(0, .0225, .079); g.add(p); return g;
    },
    opens(T, o) {   // Regional Opens: a wide gold bell cup, oversized loop handles, a coloured enamel collar per region
      const m = M(T), g = new T.Group(), rg = REGION[o.region] || ['REGIONAL', 0x2e6fd0, 'R'], en = M.enamel(T, rg[1]);
      g.add(plinth(T, .17, .05, .17, m.black)); g.add(plinth(T, .13, .04, .13, m.black, .05));
      const stripe = box(T, .173, .017, .173, en, .005); stripe.position.y = .03; g.add(stripe);
      g.add(lathe(T, soft([[0, .09], [.05, .09], [.04, .1], [.024, .14], [.024, .2], [.04, .22], [.072, .25], [.098, .3], [.114, .36], [.122, .405], [.127, .43], [.119, .435], [0, .435]], .01), m.gold, 56));
      g.add(ring(T, m.gold, .124, .011, .43)); const col = ring(T, en, .05, .019, .226); g.add(col);
      g.add(earPair(T, m.gold, .095, .4, .26, .085, .015));
      const p = raised(T, .12, .034, [rg[0] + ' OPEN', o.name], { badge: ['#' + rg[1].toString(16).padStart(6, '0'), rg[2]] }); p.position.set(0, .07, .066); g.add(p); return g;
    },
    opens_akl(T, o) {   // Auckland Open: a tall deep-gold urn, stepped shoulder, domed lid, high sweeping handles
      const m = M(T), g = new T.Group(); g.add(plinth(T, .2, .06, .2, m.black)); g.add(plinth(T, .155, .05, .155, m.black, .06));
      const band = box(T, .202, .014, .202, m.goldDeep, .004); band.position.y = .05; g.add(band);
      g.add(lathe(T, soft([[0, .11], [.06, .11], [.048, .125], [.028, .16], [.028, .22], [.06, .25], [.1, .29], [.12, .35], [.115, .4], [.09, .43], [.1, .44], [.104, .46], [0, .46]], .01), m.goldDeep, 56));
      g.add(ring(T, m.goldDeep, .121, .009, .35)); g.add(gadroons(T, m.goldDeep, .062, .262, 18, .012));
      g.add(lathe(T, soft([[0, .46], [.105, .46], [.09, .49], [.05, .52], [.03, .54], [.04, .565], [0, .58]], .008), m.goldDeep, 56));
      const ball = new T.Mesh(new T.SphereGeometry(.025, 20, 14), m.gold); ball.position.y = .595; g.add(ball);
      [1, -1].forEach(s => { const c = new T.CatmullRomCurve3([[.1, .31], [.16, .34], [.175, .42], [.15, .5], [.105, .49]].map(([x, y]) => new T.Vector3(s * x, y, 0))); const t = new T.Mesh(new T.TubeGeometry(c, 40, .014, 12, false), m.goldDeep); g.add(t);
        const k = new T.Mesh(new T.SphereGeometry(.019, 12, 10), m.gold); k.position.set(s * .15, .5, 0); g.add(k); });
      const p = raised(T, .13, .04, [o.title || 'AUCKLAND OPEN', o.name]); p.position.set(0, .03, .1035); g.add(p); return g;
    },
    dpnz(T, o) {   // DPNZ Tour: broad polished silver cup, two big sweeping silver-fern handles, black plinth with a silver band
      const m = M(T), g = new T.Group(); g.add(plinth(T, .19, .075, .19, m.black));
      const band = box(T, .192, .016, .192, m.silver, .004); band.position.y = .066; g.add(band);
      g.add(lathe(T, soft([[0, .075], [.06, .075], [.05, .09], [.026, .13], [.026, .19], [.05, .21], [.1, .29], [.115, .4], [.106, .415], [0, .415]], .01), m.silver, 56));
      g.add(ring(T, m.silver, .112, .01, .41));
      g.add(lathe(T, soft([[0, .415], [.11, .415], [.085, .44], [.035, .455], [.026, .48], [.034, .5], [0, .52]], .008), m.silver, 56));
      const fin = ext(T, lens(T, .06, .022), m.silver, .006, .004); fin.position.y = .505; g.add(fin);   // a little fern-leaf finial
      g.add(fernHandle(T, m.silver, 1), fernHandle(T, m.silver, -1));
      const p = raised(T, .13, .04, [o.title || 'DPNZ TOUR', o.name, o.line2]); p.position.set(0, .036, .0985); g.add(p); return g;
    },
    dpnz_oom(T, o) {   // Order of Merit: a thick commemorative silver disc, two raised rims, a charcoal enamel ring, a big embossed fern
      const m = M(T), g = new T.Group(), d = new T.Group(); d.position.set(0, .165, -.005); d.rotation.x = -.62; g.add(d);
      const disc = new T.Mesh(new T.CylinderGeometry(.15, .15, .026, 64), m.silverSatin); disc.rotation.x = Math.PI / 2; d.add(disc);
      [.148, .1].forEach((r, i) => { const t = new T.Mesh(new T.TorusGeometry(r, i ? .007 : .011, 12, 72), m.silver); t.position.z = .014; d.add(t); });
      const cr = new T.Mesh(new T.RingGeometry(.104, .143, 72), m.charcoal); cr.position.z = .0135; d.add(cr);
      const txt = new T.Mesh(new T.RingGeometry(.104, .143, 72), new T.MeshStandardMaterial({ map: faceTex(T, 512, 512, (x, W) => { x.translate(W / 2, W / 2); x.fillStyle = '#dfe4ea'; x.font = '800 40px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
        const s = '★ DPNZ ORDER OF MERIT ★ ' + (o.name || '').toUpperCase() + ' ★ '; const n = s.length; for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * Math.PI * 2); x.fillText(s[i], 0, -W * .41); x.restore(); } }), transparent: true, metalness: .8, roughness: .3 }));
      txt.position.z = .0137; d.add(txt);
      const fern = fernFlat(T, m.silverBright, .17, .075, .022); fern.position.set(-.005, -.085, .02); fern.rotation.z = .08; d.add(fern);
      const cradle = box(T, .08, .07, .05, m.black, .012); cradle.position.set(0, .075, -.06); cradle.rotation.x = -.62; g.add(cradle);
      g.add(plinth(T, .2, .04, .1, m.black));
      const p = raised(T, .13, .026, [o.title || 'ORDER OF MERIT', o.name]); p.position.set(0, .02, .0535); g.add(p); return g;
    },
    tt_shield(T, o) {   // Trans-Tasman Shield: thick silver frame, two recessed glossy enamel halves, raised silver ridge, extruded fern and stars
      const m = M(T), g = new T.Group(), c = new T.Group(); c.position.set(0, .29, 0); g.add(c);
      const back = new T.Mesh(new T.CylinderGeometry(.22, .22, .035, 64), m.woodDark); back.rotation.x = Math.PI / 2; back.position.z = -.03; c.add(back);
      const disc = new T.Mesh(new T.CylinderGeometry(.19, .19, .02, 64), m.silver); disc.rotation.x = Math.PI / 2; disc.position.z = -.005; c.add(disc);
      [[m.enamelBlack, 0], [m.enamelGreen, 1]].forEach(([mat, k]) => { const s = new T.Shape(); s.absarc(0, 0, .165, Math.PI / 2 + k * Math.PI, Math.PI * 1.5 + k * Math.PI, false); s.closePath();
        const h = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: false, curveSegments: 48 }), mat); h.position.z = .005; c.add(h); });
      const frame = new T.Mesh(new T.TorusGeometry(.18, .022, 16, 80), m.silver); frame.position.z = .008; c.add(frame);
      const ridge = box(T, .022, .34, .028, m.silver, .009); ridge.position.z = .012; c.add(ridge);
      const fern = fernFlat(T, m.silverBright, .27, .07, .01); fern.position.set(-.085, -.135, .016); fern.rotation.z = .05; c.add(fern);
      [[.09, .07, .028], [.055, .01, .024], [.125, .0, .024], [.088, -.075, .03], [.12, -.04, .012]].forEach(([x, y, r]) => { const st = ext(T, starShape(T, r), m.starGold, .006, .003, 2); st.position.set(x, y, .016); c.add(st); });
      const arc = new T.Shape(); arc.absarc(0, 0, .262, Math.PI * .22, Math.PI * .78, false); arc.absarc(0, 0, .2, Math.PI * .78, Math.PI * .22, true); arc.closePath();
      const ab = ext(T, arc, m.silver, .018, .007, 3); ab.position.z = .0; c.add(ab);   // the name arc sits on the upper rim like a crest
      const at = new T.Mesh(new T.RingGeometry(.2, .262, 64, 1, Math.PI * .22, Math.PI * .56), new T.MeshStandardMaterial({ transparent: true, metalness: .6, roughness: .3, map: faceTex(T, 1024, 1024, (x, W) => {
        x.translate(W / 2, W / 2); x.fillStyle = '#18222e'; x.font = '900 64px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; const s = 'TRANS-TASMAN', span = Math.PI * .5;
        for (let i = 0; i < s.length; i++) { x.save(); x.rotate(-span / 2 + span * (i + .5) / s.length); x.fillText(s[i], 0, -W / 2 * .885); x.restore(); } }) }));
      at.position.z = .0165; c.add(at);
      g.add(plinth(T, .3, .05, .1, m.black));
      const p = raised(T, .15, .032, [o.title || 'TRANS-TASMAN', o.name], { silver: true, c1: '#eef1f5', c2: '#b9c0ca', ink: '#1d2430' }); p.position.set(0, .025, .0535); g.add(p); return g;
    },
    tour_card(T, o) {   // Q-School: a thick rounded navy Tour Card standing in a black-and-gold presentation mount
      const m = M(T), g = new T.Group(); g.add(plinth(T, .23, .045, .1, m.black)); const gb = box(T, .232, .008, .102, m.gold, .003); gb.position.y = .045; g.add(gb);
      const k = new T.Group(); k.position.set(0, .04, 0); k.rotation.x = -.14; g.add(k);
      const card = box(T, .2, .125, .01, m.navy, .008); card.position.y = .0625 + .01; k.add(card);
      const tex = faceTex(T, 640, 400, (x, W, H) => { const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0b2350'); gr.addColorStop(1, '#173f8e'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 18; for (let i = -4; i < 10; i++) { x.beginPath(); x.moveTo(i * 90, H); x.lineTo(i * 90 + 300, 0); x.stroke(); }
        const sg = x.createLinearGradient(0, 40, 0, 120); sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#aab6c8'); x.fillStyle = sg; x.font = '900 64px Arial Black, Arial'; x.fillText('TOUR CARD', 40, 108);
        x.fillStyle = '#f2c54a'; x.fillRect(40, 140, 560, 6); x.font = '900 50px Arial Black, Arial'; const gg = x.createLinearGradient(0, 190, 0, 250); gg.addColorStop(0, '#ffe08a'); gg.addColorStop(1, '#c9922e'); x.fillStyle = gg; x.fillText((o.name || 'YOUR NAME').toUpperCase(), 40, 240);
        x.fillStyle = '#c9d6ea'; x.font = '700 28px Arial'; x.fillText(o.line2 || 'Q-SCHOOL GRADUATE · 2-YEAR CARD', 40, 300); x.fillStyle = '#f2c54a'; x.beginPath(); x.arc(560, 330, 40, 0, 7); x.fill(); x.fillStyle = '#0b2350'; x.font = '900 28px Arial Black, Arial'; x.textAlign = 'center'; x.fillText('PDC', 560, 340); });
      const face = new T.Mesh(new T.PlaneGeometry(.19, .115), new T.MeshStandardMaterial({ map: tex, roughness: .2, metalness: .25 })); face.position.set(0, .0725, .0055); k.add(face);
      const chip = box(T, .028, .022, .004, m.gold, .003); chip.position.set(.06, .088, .0075); k.add(chip);
      return g;
    },
    players_champ(T, o) {   // Players Championship: a chunky faceted ice-blue crystal (octagonal, tapered, pointed) with a gold dart suspended inside, on satin black with silver trim
      const m = M(T), g = new T.Group(); g.add(roundPlinth(T, .1, .092, .055, m.black)); g.add(ring(T, m.silver, .093, .006, .055));
      const xtal = (k, mat) => { const gg = new T.Group(); const body = new T.Mesh(new T.CylinderGeometry(.068 * k, .088 * k, .3, 8, 1, true), mat); body.position.y = .15; gg.add(body);
        const cap = new T.Mesh(new T.ConeGeometry(.068 * k, .1 * k + .02, 8, 1), mat); cap.position.y = .3 + (.1 * k + .02) / 2; gg.add(cap); gg.scale.z = .62; gg.rotation.y = Math.PI / 8; return gg; };
      const outer = xtal(1, m.crystalFacet); outer.position.y = .055; outer.traverse(c => c.renderOrder = 4); g.add(outer);
      const inner = xtal(.78, m.crystalCore); inner.position.y = .07; inner.scale.y = .95; inner.traverse(c => c.renderOrder = 3); g.add(inner);   // a denser core fakes optical depth
      const d = new T.Group(), bar = lathe(T, soft([[0, -.04], [.009, -.034], [.011, .0], [.009, .034], [0, .04]], .003), m.goldSat, 20); d.add(bar); d.scale.setScalar(1.3);
      const tip = new T.Mesh(new T.ConeGeometry(.0035, .05, 10), m.silver); tip.position.y = .065; d.add(tip);
      const sh = new T.Mesh(new T.CylinderGeometry(.0035, .0035, .035, 8), m.black); sh.position.y = -.057; d.add(sh);
      const fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(.024, -.015); fs.lineTo(.024, -.045); fs.lineTo(0, -.052); fs.closePath();
      for (let k = 0; k < 4; k++) { const f = new T.Mesh(new T.ExtrudeGeometry(fs, { depth: .0025, bevelEnabled: false }), m.goldSat); f.position.y = -.05; f.rotation.y = k * Math.PI / 2; d.add(f); }
      d.position.set(0, .215, 0);
      [[-1, .72], [1, .45]].forEach(([sd, op]) => { const gm = m.glint.clone(); gm.opacity = op; const e = new T.Mesh(new T.PlaneGeometry(.006, .29), gm); const a = Math.PI / 8 + (sd < 0 ? Math.PI * 1.25 : Math.PI * 1.75), r = .079; e.position.set(Math.sin(a) * r, .205, Math.cos(a) * r * .62 + .002); e.rotation.z = sd * -.065; e.renderOrder = 5; g.add(e); });   /* two bright bevel edges */
      { const sp = m.glint.clone(); sp.opacity = .35; const e = new T.Mesh(new T.PlaneGeometry(.014, .2), sp); e.position.set(-.035, .2, .05); e.rotation.z = .06; e.renderOrder = 5; g.add(e); }   /* a narrow specular streak down one face */
      d.rotation.z = -.38; g.add(d);
      const p = raised(T, .12, .028, [o.title || 'PLAYERS CHAMPIONSHIP', o.name], { silver: true, c1: '#eef1f5', c2: '#b9c0ca', ink: '#1d2430' }); p.position.set(0, .028, .0915); p.rotation.x = -.13; g.add(p); return g;
    },
    sid_waddell(T, o) {   // The Sid Waddell Trophy: monumental. Spherical silver bowl, double-scroll handles, layered dome, a silver dart finial, three-tier plinth with winners' plaques
      const m = M(T), g = new T.Group(); g.add(plinth(T, .32, .09, .32, m.black)); g.add(plinth(T, .25, .08, .25, m.black, .09));
      const band = box(T, .322, .02, .322, m.silver, .005); band.position.y = .08; g.add(band);
      for (let side = 0; side < 4; side++) for (let i = 0; i < 3; i++) { if (side === 0 && i === 1) continue; const pl = box(T, .06, .026, .005, m.silver, .002), a = side * Math.PI / 2, off = (i - 1) * .078;
        pl.position.set(Math.sin(a) * .127 + Math.cos(a) * off, .13, Math.cos(a) * .127 - Math.sin(a) * off); pl.rotation.y = a; g.add(pl); }
      g.add(roundPlinth(T, .1, .082, .04, m.black, .17)); g.add(ring(T, m.silver, .084, .007, .21));
      g.add(lathe(T, soft([[0, .21], [.075, .21], [.062, .23], [.03, .27], [.036, .3], [.028, .33], [.032, .36], [.076, .38], [.153, .43], [.191, .52], [.185, .6], [.163, .645], [.168, .66], [0, .66]], .01), m.silver, 72));
      g.add(ring(T, m.silver, .036, .008, .3)); g.add(gadroons(T, m.silver, .095, .4, 22, .018)); g.add(ring(T, m.silver, .19, .011, .53)); g.add(ring(T, m.silver, .166, .014, .658));
      g.add(lathe(T, soft([[0, .66], [.163, .66], [.14, .69], [.085, .715], [.09, .73], [.07, .76], [.03, .78], [0, .79]], .01), m.silver, 72));
      g.add(ring(T, m.silver, .088, .008, .72));
      const orb = new T.Mesh(new T.SphereGeometry(.034, 24, 18), m.silver); orb.position.y = .815; g.add(orb);
      const dt = new T.Group(); dt.add(lathe(T, soft([[0, -.035], [.013, -.03], [.016, 0], [.013, .03], [0, .036]], .003), m.silver, 20));
      const tp = new T.Mesh(new T.ConeGeometry(.0055, .05, 10), m.silver); tp.position.y = .06; dt.add(tp);
      const fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(.026, -.016); fs.lineTo(.026, -.046); fs.lineTo(0, -.052); fs.closePath();
      for (let k = 0; k < 4; k++) { const f = new T.Mesh(new T.ExtrudeGeometry(fs, { depth: .003, bevelEnabled: false }), m.silver); f.position.y = -.032; f.rotation.y = k * Math.PI / 2 + Math.PI / 4; dt.add(f); }
      dt.position.y = .885; g.add(dt);
      [1, -1].forEach(s => { const c1 = new T.CatmullRomCurve3([[.175, .6], [.25, .64], [.285, .56], [.265, .47], [.205, .44], [.165, .46]].map(([x, y]) => new T.Vector3(s * x, y, 0)));
        g.add(new T.Mesh(new T.TubeGeometry(c1, 60, .0236, 14, false), m.silver));
        const c2 = new T.CatmullRomCurve3([[.25, .64], [.285, .68], [.265, .71], [.24, .69]].map(([x, y]) => new T.Vector3(s * x, y, 0))); g.add(new T.Mesh(new T.TubeGeometry(c2, 24, .0142, 10, false), m.silver));
        [[.24, .69, .019], [.165, .46, .026], [.175, .6, .026]].forEach(([x, y, r]) => { const k = new T.Mesh(new T.SphereGeometry(r, 14, 10), m.silver); k.position.set(s * x, y, 0); g.add(k); }); });
      const p = raised(T, .19, .05, [o.title || 'WORLD CHAMPION', o.name, o.line2], { silver: true, c1: '#eef1f5', c2: '#b9c0ca', ink: '#1d2430' }); p.position.set(0, .045, .1635); g.add(p); return g;
    }
  };

  function build(T, id, opts) {
    opts = Object.assign({}, opts || {}); if (REGION[id] && !opts.region) opts.region = id; const f = B[id] || B[EVENTS[id]]; if (!f) return null; const g = f(T, opts); g.name = 'trophy_' + (B[id] ? id : EVENTS[id]);
    g.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); g.userData.trophy = { id: B[id] ? id : EVENTS[id], h: (LIST[id] || LIST[EVENTS[id]]).h }; return g;
  }
  function spec(id) { return LIST[id] || LIST[EVENTS[id]] || null; }
  const api = { EVENTS, LIST, build, spec };
  if (typeof window !== 'undefined') window.TOPS_TROPHY = api; if (typeof module !== 'undefined') module.exports = api;
})();
