/* TOPS LOOK · 40 HOME (branch look-home, 24 Dec). The Home tab as a living room: three real sets (blender/jobs/home_rooms.py), 7 stages each, plus the 9 room packs.
   Geometry: every plate is shot with ONE camera, so one projection (below) places the trophies, cards, buttons and the player for all of them. The hub's
   .s4hh-stage stays the 3:2 coordinate box the overlays are written in (0..1); the picture runs past it, from T to B of its height, so a tall phone gets more ceiling
   and more floor instead of a bigger crop.
   Light: <plate>.webp is the finished room. _a and _b are two of its light groups on black, _d is depth. A small GL quad takes a and b out or pushes them in linear light
   (contract curve: out = pow(1 - exp(-x), .5)), shifts by depth around the wall (so nothing drawn on the wall ever slides), and floats dust where there is light.
   No GL, reduced motion, or a hidden page: the plain picture. Nothing here reads or writes a throw, a price or a save. */
(function () {
  'use strict';
  if (!window.TOPS_LOOK || !window.TOPS_S4HOUSE || !TOPS_S4HOUSE.tables) return;
  const H4 = TOPS_S4HOUSE, TB = H4.tables, DIR = 's4/look/home/', HOMES = ['shed', 'lodge', 'penthouse'], PACKS = { pk_tidy: 'shed', pk_bach: 'shed', pk_club: 'shed', pk_rimu: 'lodge', pk_schist: 'lodge', pk_trophy: 'lodge', pk_midnight: 'penthouse', pk_gallery: 'penthouse', pk_players: 'penthouse' };
  const V = '1', RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  /* ---------- the set, in metres (blender/lib/homekit.py holds the same numbers) ---------- */
  const W = 5, D = 4.6, AR = 853 / 1280, VX = .4531, VH = .442, FJ = .703, PH = W * AR, CH = (FJ - VH) * PH, T = -.35, B = 1.20;
  const pj = (x, y, z) => { const k = D / (D + y); return [VX + x / W * k, VH + (CH - z) / PH * k]; }, X = px => (px - VX) * W;
  const CAB = [.705, .892], CX0 = X(CAB[0]), CX1 = X(CAB[1]), CM = (CX0 + CX1) / 2, SZ = [1.36, .98, .60, .22];
  const FILL = [[0, 3, 0, 0], [0, 3, 2, 0], [0, 4, 3, 0], [3, 3, 3, 0], [4, 4, 3, 0], [4, 3, 3, 3], [4, 4, 4, 3]];
  const r4 = v => +v.toFixed(4);
  function slots(st) { const S = []; FILL[st].forEach((n, r) => { const pitch = (CX1 - CX0 - .07) / (n > 2 ? 4 : 3); for (let k = 0; k < n; k++) { const p = pj(CM + (k - (n - 1) / 2) * pitch, -.11, SZ[r]); S.push({ k: 'cab', row: r, pane: 0, x: r4(p[0]), base: r4(p[1]), w: .044, h: .094, cls: 'standard' }); } });
    /* the newest win takes the best spot: the middle of the highest open shelf, then out from the middle, then the next shelf down */
    const mid = pj(CM, -.11, 1)[0]; return S.sort((a, b) => a.row - b.row || Math.abs(a.x - mid) - Math.abs(b.x - mid) || a.x - b.x); }
  const BOARD = [.4531, .30, .075], bx = [BOARD[0] - BOARD[2], BOARD[1] - BOARD[2] / AR, BOARD[0] + BOARD[2], BOARD[1] + BOARD[2] / AR].map(r4);
  const FR = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x0 = .545 + c * .048, y0 = .185 + r * .1085, k = (D - .046) / D, m = .012; /* the opening inside the frame, on its backing */
    const w = (v, d) => (v - VX) * W * (D - d) / D, z = (v, d) => CH - (v - VH) * PH * (D - d) / D; const a = pj(w(x0, .046) + m, -.031, z(y0, .046) - m), b = pj(w(x0 + .042, .046) - m, -.031, z(y0 + .0945, .046) + m); FR.push([a[0], a[1], b[0], b[1]].map(r4)); }
  const cards = [.545, .185, .683, .388], i0 = pj(CX0, -.03, 1.74), i1 = pj(CX1, -.03, .22), inner = [i0[0], i0[1], i1[0], i1[1]].map(r4), shelf = [.703, .135, .912, .70];
  const PHONE = { shed: [.402, .50], lodge: [.43, .50], penthouse: [.418, .487] };
  const spot = (b, x) => Object.assign({ x: r4((b[0] + b[2]) / 2), y: r4((b[1] + b[3]) / 2), c: [r4((b[0] + b[2]) / 2), r4((b[1] + b[3]) / 2)], gr: [r4((b[2] - b[0]) * .6), r4((b[3] - b[1]) * .6)], box: b }, x || {});
  const TZ = {}, rowsOf = st => FILL[st].map((n, r) => n ? { top: r4(pj(0, -.05, SZ[r] + .35)[1]), base: r4(pj(0, -.05, SZ[r])[1]) } : null).filter(Boolean);
  const DIO = (() => { const p = pj(X(.628) * (D - .24) / D, -.30, .34); return { x: r4(p[0]), base: r4(p[1]), w: .118, h: .148 }; })();   /* the low table under the cards: the newest venue diorama stands on it, in its own light */
  const tz = st => TZ[st] || (TZ[st] = { zone: shelf, boxes: { inner, panes: [[inner[0], inner[2]]], rows: rowsOf(st), wall: [] }, slots: slots(st), plinth: null, classes: { standard: 1, premier: 1, major: 1 }, pad: .1, scale: .94, overflow: 'chip' });

  /* ---------- which room: the stage you have built, or a pack ---------- */
  let PREV = null;
  const car = () => { try { return career(); } catch (e) { return null; } };
  const ups = () => { try { return Math.max(0, Math.min(6, TOPS_HOMEITEMS.shelfUps(car()) | 0)); } catch (e) { return 0; } };
  const packOf = (id, prev) => { if (prev && prev.id && PACKS[prev.id] === id) return prev.id; try { const q = (car().home || {}).equipped || {}; return Object.keys(q).map(k => q[k]).find(v => PACKS[v] === id) || null; } catch (e) { return null; } };
  const stageOf = (id, prev) => { const pk = packOf(id, prev); if (pk) return 6; const n = ups(); if (prev && prev.slot === 'tro_style' && prev.id) { try { return Math.max(n, Math.min(6, TOPS_HOMEITEMS.shelfStage(prev.id) | 0)); } catch (e) {} } return window.__lkStage != null ? window.__lkStage : n; };   /* QA: __lkStage 0..6 */
  const nameOf = (id, prev) => { const pk = packOf(id, prev); return pk ? 'home_' + pk : 'home_' + id + '_s' + (stageOf(id, prev) + 1); };
  const ver = f => { try { const h = (window.TOPS_S3V || {})[f]; return f + (h ? '?v=' + h : '?v=' + V); } catch (e) { return f; } };
  const file = (n, x) => ver(DIR + n + (x || '') + '.webp');
  const plate = (id, prev) => file(nameOf(id, prev === undefined ? PREV : prev)), thumb = id => ver(DIR + 'thumb_' + id + '.webp');

  /* the hub's own tables take the new numbers (tc/s4house.js reads them on every draw) */
  HOMES.forEach(id => { const p = PHONE[id], n = { board: spot(bx), cards: spot(cards, { at: [r4((cards[0] + cards[2]) / 2), r4((cards[1] + cards[3]) / 2)] }), shelf: spot(shelf, { at: [.80, .42] }), phone: spot([p[0] - .035, p[1] - .035, p[0] + .035, p[1] + .025]) }; TB.HOT[id] = TB.NH[id] = n;
    TB.NH_FR[id] = FR; TB.NH_FO[id] = [.30, .915]; Object.defineProperty(TB.NH_TZ, id, { configurable: true, get: () => tz(stageOf(id, PREV)) }); });
  try { const F = TOPS_S4FX.FX; HOMES.forEach(id => { const f = F[id]; Object.assign(f, { fj: FJ, board: bx, cards, cab: [.70, .13, .915, .72], phone: [PHONE[id][0] - .05, .43, PHONE[id][0] + .05, .56], rug: [.297, .7503, .6094, .9261], oche: [.29, .957, .625, .966], win: id === 'shed' ? [0, .1, .02, .5] : [0, -.35, 1, .115], door: [.075, .23, .19, .703] }); }); } catch (e) {}
  /* the cabinet is in the picture now: the old dust sheets, doors and crown stay out of it */
  try { if (window.TOPS_CAB) { TOPS_CAB.on = () => false; TOPS_CAB.layers = () => ''; TOPS_CAB.redraw = () => {}; } } catch (e) {}

  /* ---------- a picture you can never fall through: a 20 px blur of the room is in the page itself, the last good plate stands in for a missing one ---------- */
  const LQ = /*LQ*/{}/*LQ*/;
  function guard(st, id) { const pl = st.querySelector('.s4hh-pl'); if (LQ[id] && !st.style.getPropertyValue('--lq')) st.style.setProperty('--lq', `url(data:image/webp;base64,${LQ[id]})`); if (!pl || pl.dataset.lk) return pl; pl.dataset.lk = '1'; pl.decoding = 'sync'; try { pl.fetchPriority = 'high'; } catch (e) {}
    pl.addEventListener('error', () => { const n = (+pl.dataset.miss || 0) + 1; pl.dataset.miss = n; if (n === 1) pl.src = file('home_' + id + '_s1'); else if (n === 2) pl.src = 's3/town/art/home/home_int_' + id + '.webp'; }); return pl; }
  try { const w = () => { const id = H4.nh(); if (id) { const i = new Image(); i.src = plate(id, null); } }; (window.requestIdleCallback || (f => setTimeout(f, 1500)))(w); } catch (e) {}

  /* ---------- layout: the room is as tall as the screen allows; the wall (board to trophies) always fits the width ---------- */
  const $ = q => document.querySelector('#rbApp ' + q); let GEO = null, FIG = null, RO = null, KEY = '';
  const S_FIG = .80;   /* the player's height in metres */
  function fit() {
    const hh = $('.s4hh'), room = $('.s4hh-room.in'), st = room && room.querySelector('.s4hh-stage'), id = hh && hh.dataset.home; if (!st || HOMES.indexOf(id) < 0) return;
    guard(st, id); if (window.ResizeObserver) { if (!RO) RO = new ResizeObserver(() => requestAnimationFrame(fit)); if (RO._r !== room) { RO.disconnect(); RO.observe(room); RO._r = room; } }
    if (room.classList.contains('cz')) { live(false); return; }
    const w = room.clientWidth, h = room.clientHeight; if (w < 40 || h < 40) return; const app = document.getElementById('rbApp'), hd = app.querySelector('.rb-hd'), wide = matchMedia('(min-width:1000px) and (min-height:560px)').matches;
    const hb = !wide && hd ? hd.getBoundingClientRect().bottom - room.getBoundingClientRect().top + ($('.rb-scr') ? $('.rb-scr').scrollTop : 0) : 12, tn = $('.s4hh-tn'), pad = wide && tn ? Math.max(0, tn.getBoundingClientRect().right - room.getBoundingClientRect().left) + 28 : 0;
    const [a, b] = [.30, .915], aw = w - pad; let sw = aw / (b - a), sh = sw * AR; const need = h / (B - T); if (sh < need) { sh = need; sw = sh / AR; }
    if (wide) { const cap = (h + 0) / .98; if (sh > cap * 1.18) { sh = cap * 1.18; sw = sh / AR; } sw = Math.max(sw, w); sh = sw * AR; }
    let x0 = pad + (aw - (b - a) * sw) / 2 - a * sw; x0 = Math.min(pad ? pad * .55 : 0, Math.max(w - sw, x0));
    const lap = wide ? 0 : 18; let y0 = Math.max(hb - .135 * sh, Math.min(.30 * sh, h - lap - 1.05 * sh)); y0 = Math.max(h - B * sh, Math.min(-T * sh, y0));
    const fy = Math.min(1.04, (h - lap - y0 - Math.max(10, h * .02)) / sh), fh = S_FIG / CH * (fy - VH) * sh, fx = wide ? .515 : .505;
    st.style.cssText = st.style.cssText.replace(/(^|;)\s*(left|top|width|height)\s*:[^;]+/g, '') + `;width:${sw.toFixed(1)}px;height:${sh.toFixed(1)}px;left:${(x0 + sw / 2).toFixed(1)}px;top:${(y0 + sh / 2).toFixed(1)}px`;
    ['--hs-pan', '--hs-cy', '--hs-cz'].forEach(v => st.style.removeProperty(v));
    GEO = { id, w, h, sw, sh, x0, y0, fy, fh, fx }; hh.style.setProperty('--fh', fh.toFixed(1) + 'px'); hh.style.setProperty('--fx', (fx * 100).toFixed(2) + '%'); hh.style.setProperty('--fy', (fy * 100).toFixed(2) + '%');
    marks(room, id); live(true); }

  /* ---------- the buttons ARE the objects: the board, the frames, the cabinet, the phone. A small light on each; its name shows on your first visits or while you hold it ---------- */
  function marks(room, id) { const g = GEO, S = TB.HOT[id]; room.querySelectorAll('.s4hh-mk').forEach(m => { const o = S[m.dataset.hh]; if (!o) return; const b = o.box, mw = Math.max(46, (b[2] - b[0]) * g.sw), mh = Math.max(46, (b[3] - b[1]) * g.sh);
      const x = (b[0] + b[2]) / 2 * g.sw, y = (b[1] + b[3]) / 2 * g.sh; m.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${mw.toFixed(1)}px;height:${mh.toFixed(1)}px`; m.classList.add('lkh-ob'); });
    const hit = room.querySelector('.s4hh-hit'); if (hit) hit.hidden = true; }

  /* ---------- the player: the studio figure standing on this floor, lit by this room ---------- */
  function box() { const room = $('.s4hh-room.in'), me = room && room.querySelector('.s4hh-me'); if (!me) return null; let f = me.closest('.lkh-fig'); if (!f) { f = document.createElement('span'); f.className = 'lkh-fig'; f.setAttribute('aria-hidden', 'true'); me.before(f); f.innerHTML = '<i class="ct"></i><img class="sh" alt=""><img class="rf" alt="">'; f.appendChild(me); f.insertAdjacentHTML('beforeend', '<i class="lt"></i><i class="fi"></i>'); } return f; }
  function put(src, k) { const f = box(); if (!f) return; const me = f.querySelector('.s4hh-me'); f.classList.toggle('cast', !!k.cast); f.style.setProperty('--ih', k.ih); f.style.setProperty('--iy', k.iy); f.style.setProperty('--ix', k.ix); f.style.setProperty('--mk', `url("${src}")`);
    me.className = 's4hh-me hp'; me.dataset.pose = k.pose; if (me.getAttribute('src') !== src) me.src = src; me.hidden = false; const rf = f.querySelector('.rf'); if (rf.getAttribute('src') !== src) rf.src = src; const sh = f.querySelector('.sh'); if (k.shadow) { if (sh.getAttribute('src') !== k.shadow) sh.src = k.shadow; sh.hidden = false; } else sh.hidden = true; f.classList.add('on'); }
  function figure(n) { const CA = window.TOPS_CASTART; let k = null; try { k = TOPS_TRME(); } catch (e) {}
    try { if (CA && k && CA.has(k, 'hero')) { const u = CA.me('hero') || CA.url(k, 'hero'); put(u, { cast: 1, pose: 'cast-hero', ih: 1350 / 1221, iy: 32 / 1350, ix: .494, shadow: CA.shadow(k, 'hero') }); return; } } catch (e) {}
    if (!$('.s4hh-me')) { if (n < 12) setTimeout(() => figure(n + 1), 150); return; }
    H4.tripo().then(o => { if (!o) { if (n < 8) setTimeout(() => figure(n + 1), 900); return; } put(o.src, { pose: o.pose, ih: 1.05, iy: .05 / 1.05, ix: o.feet || .5, shadow: '' }); }); }
  document.addEventListener('tops-avatars', () => { if ($('.s4hh-room.in')) figure(0); });

  /* ---------- the living picture ---------- */
  const VS = 'attribute vec2 p;varying vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 q;uniform sampler2D P,A,Bm,Z;uniform vec4 R;uniform vec2 M;uniform float ka,kb,t,wz,hm,ar;uniform vec4 fire;
  float h1(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}
  float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  vec3 un(vec3 v){return -log(max(1.-v*v,vec3(3e-3)));}
  void main(){vec2 u=vec2(R.x+q.x*R.z,R.y+(1.-q.y)*R.w);
    float z=texture2D(Z,u).r;vec2 o=M*(z-wz);z=texture2D(Z,u+o).r;o=M*(z-wz);vec2 v=u+o;
    if(hm>.5&&hm<1.5){vec2 f=(v-fire.xy)/(fire.zw-fire.xy);if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){float up=1.-f.y,e=smoothstep(0.,.1,f.x)*smoothstep(1.,.9,f.x)*smoothstep(0.,.12,up)*smoothstep(1.,.75,up);float n=ns(vec2(f.x*5.,f.y*4.+t*2.6))-.5,m=ns(vec2(f.x*9.+7.,f.y*7.+t*4.4))-.5;v+=vec2(n*.16+m*.06,(n+m)*.13)*e*(.35+up)*(fire.zw-fire.xy);}}
    vec3 p=texture2D(P,v).rgb,a=un(texture2D(A,v).rgb),b=un(texture2D(Bm,v).rgb);float B=kb;
    if(hm>1.5){vec2 c=floor(v*vec2(210.,210./ar));float g=smoothstep(.10,.5,max(b.r,b.g)-.6*b.b+.06);B*=1.+g*(.55*sin(t*(.25+h1(c)*1.1)+h1(c+3.)*6.28)*step(.62,h1(c+9.)));}
    if(hm<.5){float l=smoothstep(.10,.34,b.b);float d=ns(vec2(v.x*90.,v.y*26.-t*1.7))*ns(vec2(v.x*150.+4.,v.y*40.-t*2.9));B*=1.+l*(d-.22)*1.1;}
    vec3 x=un(p)+(ka-1.)*a+(B-1.)*b;
    vec3 li=a*ka+b*B;float s=0.;for(int i=0;i<3;i++){float k=9.+float(i)*6.;vec2 g=vec2(u.x*k,u.y*k/ar)+vec2(t*(.018+.008*float(i)),-t*(.012+.006*float(i))+float(i)*7.3)+M*float(i)*8.;vec2 c=floor(g),f=fract(g)-.5;float r=h1(c+float(i)*17.);vec2 j=vec2(h1(c+2.7),h1(c+8.1))-.5;float dd=length((f-j*.7)*vec2(1.,1.));s+=smoothstep(.035+.03*r,0.,dd)*step(.55,r)*(.4+.6*sin(t*.7+r*30.));}
    x+=max(s,0.)*(.010+li*.16)*(1.-smoothstep(.70,.95,u.y*1.55-.35));
    vec3 c=sqrt(1.-exp(-max(x,0.)));c+=(h1(q*R.zw*1900.+fract(t)*7.)-.5)*.011;gl_FragColor=vec4(c,1.);}`;
  const L = { cv: null, gl: null, on: 0, name: '', tex: {}, raf: 0, t0: 0, ready: 0, fail: 0 };
  const FIRE = (() => { const X0 = (.31 - VX) * W * (D - .30) / D, y = -.5135, a = pj(X0 - .145, y, .66), b = pj(X0 + .145, y, .36), m = v => (v - T) / (B - T); return [a[0], m(a[1]), b[0], m(b[1])]; })();
  const ZW = (() => { const n = 1 / 1.15, f = 1 / 16; return (1 / D - f) / (n - f); })();
  function gl() { if (L.gl || L.fail) return L.gl; try { const c = document.createElement('canvas'); c.className = 'lkh-gl'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!g) { L.fail = 1; return null; }
      const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('link'); g.useProgram(p);
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); L.u = {}; ['P', 'A', 'Bm', 'Z', 'R', 'M', 'ka', 'kb', 't', 'wz', 'hm', 'ar', 'fire'].forEach(n => L.u[n] = g.getUniformLocation(p, n)); ['P', 'A', 'Bm', 'Z'].forEach((n, i) => g.uniform1i(L.u[n], i));
      c.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); L.gl = null; L.cv && L.cv.remove(); L.cv = null; L.name = ''; }); L.cv = c; L.gl = g; } catch (e) { console.warn('home light', e); L.fail = 1; L.gl = null; } return L.gl; }
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(u)); i.src = u; });
  function load(n) { const g = L.gl; if (L.name === n || !g) return; L.name = n; L.ready = 0; if (L.cv) L.cv.classList.remove('on'); Promise.all(['', '_a', '_b', '_d'].map(x => img(file(n, x)))).then(a => { if (L.name !== n || !L.gl) return; a.forEach((im, i) => { g.activeTexture(g.TEXTURE0 + i); if (L.tex[i]) g.deleteTexture(L.tex[i]); const t = L.tex[i] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); }); L.ready = 1; go(); }, () => { L.name = ''; L.fail = 1; stop(); }); }
  const PT = { x: 0, y: 0, tx: 0, ty: 0 }; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { PT.tx = e.clientX / innerWidth * 2 - 1; PT.ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const PULSE = { a: 0, b: 0 };
  function light(id, t) { const n = (s, k) => .5 + .25 * Math.sin(t * s + k) + .15 * Math.sin(t * s * 2.3 + k * 1.7) + .10 * Math.sin(t * s * 5.1 + k); let a = 1, b = 1;
    if (id === 'lodge') { a = .80 + .42 * n(2.1, 1) + .10 * Math.sin(t * 13.7) * n(.9, 4); b = 1; }
    else if (id === 'shed') { const buzz = Math.sin(t * .37) > .985 || Math.sin(t * .23 + 2) > .992; a = 1 + .03 * Math.sin(t * .8); if (buzz) a *= .62 + .38 * (Math.sin(t * 41) > 0 ? 1 : 0); b = .86 + .28 * n(.16, 3); }
    else { a = 1 + .02 * Math.sin(t * .3); b = 1; }
    return [a + PULSE.a, b + PULSE.b]; }
  let lastF = 0, slow = 0;
  function frame(now) { L.raf = 0; if (!L.on || !L.gl || !GEO) return; if (document.hidden || !L.cv.isConnected) { L.on = 0; return; } L.raf = requestAnimationFrame(frame); if (now - lastF < 31) return; const dt = now - lastF; lastF = now; if (dt > 90 && dt < 1000) { if (++slow > 40 && L.q > .6) { L.q *= .75; slow = 0; size(); } } else if (slow) slow--;
    const g = L.gl, G = GEO, t = (now - L.t0) / 1000, [ka, kb] = light(G.id, t); PT.x += (PT.tx - PT.x) * .04; PT.y += (PT.ty - PT.y) * .04; const mx = (Math.sin(t * .21) * .7 + PT.x) * 10 / G.sw, my = (Math.sin(t * .16 + 1) * .4 + PT.y * .5) * 6 / (G.sh * (B - T));
    g.uniform4f(L.u.R, -G.x0 / G.sw, (-G.y0 / G.sh - T) / (B - T), G.w / G.sw, G.h / G.sh / (B - T)); g.uniform2f(L.u.M, mx, my); g.uniform1f(L.u.ka, ka); g.uniform1f(L.u.kb, kb); g.uniform1f(L.u.t, t % 600); g.uniform1f(L.u.wz, ZW); g.uniform1f(L.u.hm, { shed: 0, lodge: 1, penthouse: 2 }[G.id]); g.uniform1f(L.u.ar, 1 / (AR * (B - T))); g.uniform4f(L.u.fire, FIRE[0], FIRE[1], FIRE[2], FIRE[3]); g.drawArrays(g.TRIANGLES, 0, 3); if (!L.cv.classList.contains('on')) L.cv.classList.add('on');
    const f = $('.lkh-fig'); if (f) { const zf = (1 / (CH * D / ((G.fy - VH) * PH)) - 1 / 16) / (1 / 1.15 - 1 / 16); f.style.transform = `translate(${(-mx * (zf - ZW) * G.sw).toFixed(2)}px,${(-my * (zf - ZW) * G.sh * (B - T)).toFixed(2)}px)`; f.style.setProperty('--ka', ka.toFixed(3)); } }
  function size() { if (!L.cv || !GEO) return; const q = Math.min(devicePixelRatio || 1, 2) * (L.q = L.q || 1), w = Math.round(GEO.w * q), h = Math.round(GEO.h * q); if (L.cv.width !== w || L.cv.height !== h) { L.cv.width = w; L.cv.height = h; L.gl.viewport(0, 0, w, h); } }
  function go() { if (!L.on || !L.ready || L.raf) return; if (!L.t0) L.t0 = performance.now() - 5000; L.raf = requestAnimationFrame(frame); }
  function stop() { L.on = 0; if (L.raf) cancelAnimationFrame(L.raf); L.raf = 0; }
  function live(y) { const room = $('.s4hh-room.in'); if (!y || !room || RM() || L.fail || packMissing) { stop(); if (L.cv) L.cv.classList.remove('on'); return; } if (!gl()) return; const st = room.querySelector('.s4hh-stage'); if (L.cv.parentNode !== room) { L.cv.classList.remove('on'); room.insertBefore(L.cv, st); } size(); L.on = 1; load(nameOf(GEO.id, null)); go(); }
  let packMissing = false; document.addEventListener('visibilitychange', () => { if (!document.hidden && $('.s4hh-room.in')) { L.on = 1; go(); } });

  /* ---------- trying a room on in Customise: the whole picture changes, trophies and all ---------- */
  function preview(st, id, prev) { const p = prev && (prev.slot === 'tro_style' || (prev.id && PACKS[prev.id])) ? { slot: prev.slot, id: prev.id } : null; const was = JSON.stringify(PREV), now = JSON.stringify(p); PREV = p; const pl = st.querySelector('.s4hh-pl'), want = plate(id, p); if (was === now && pl && pl.getAttribute('src') === want) return;
    img(want).then(() => { if (JSON.stringify(PREV) !== now || !pl.isConnected) return; if (pl.getAttribute('src') !== want) { const g = pl.cloneNode(); g.removeAttribute('data-want'); g.className = 's4hh-pl lkh-ghost'; pl.after(g); pl.src = want; requestAnimationFrame(() => { g.style.opacity = '0'; }); setTimeout(() => g.remove(), 420); } const o = st.querySelector('.s4hh-tz'), d = document.createElement('div'); d.innerHTML = H4.trophyHtml(id); if (o && d.firstChild) o.replaceWith(d.firstChild); }, () => {}); }

  /* ---------- tonight: the place you are going, who is in the way, what is on it, one red button ---------- */
  const VK = [['pub'], ['club'], ['opens'], ['dpnz'], ['tt'], ['tc'], ['palace']];
  const venue = () => { let i = 0; try { i = TOPS_S3.view().level | 0; } catch (e) {} try { i = car().circuit.level | 0; } catch (e) {} i = Math.max(0, Math.min(6, i)); const f = 's4/look/venues/' + VK[i][0] + '_card.webp', old = `s3/assets/rb/venue_t${Math.min(i, 3)}.jpg`; let has = true; try { has = !window.TOPS_ART || !TOPS_ART.has || TOPS_ART.has('venues/' + VK[i][0] + '_card.webp'); } catch (e) {} return [has ? f : old, old]; };
  const faceOf = n => { try { if (window.TOPS_CASTART) { const u = (TOPS_CASTART.img(n, 'face', '').match(/src="([^"]+)"/) || [])[1]; if (u) return u; } const L = oppLookFor({ oppName: n, oppKey: n }); return portrait(L, n, car().tier | 0) || ''; } catch (e) { return ''; } };
  function panel(hh) { const tn = hh.querySelector('.s4hh-tn'); if (!tn || tn.dataset.lk) return; tn.dataset.lk = '1'; const [u, old] = venue(), v = document.createElement('span'); v.className = 'lkh-ven'; v.setAttribute('aria-hidden', 'true'); v.innerHTML = `<img alt="" src="${u}">`; const im = v.firstChild; im.onerror = () => { im.onerror = null; im.src = old; }; tn.prepend(v);
    let nm = ''; try { nm = H4.view().tonight.opp || ''; } catch (e) {} const k = document.createElement('span'); k.className = 'lkh-k'; const go = tn.querySelector('[data-hh]'), t = go && go.dataset.hh; k.textContent = t === 'play' ? 'Next match' : t === 'book' ? 'Tonight' : 'This week'; const hd = tn.querySelector('.hd'); if (hd) hd.prepend(k);
    if (nm) { const f = document.createElement('img'); f.className = 'lkh-opp'; f.alt = ''; tn.insertBefore(f, v.nextSibling); let n = 0; const ask = () => { const s = faceOf(nm); if (s) { f.src = s; tn.classList.add('opp'); } else if (++n < 24) setTimeout(ask, 300); }; ask(); } }

  const _w = TOPS_S3UI.wire; TOPS_S3UI.wire = function () { const r = _w.apply(this, arguments); try { const hh = $('.s4hh'), app = document.getElementById('rbApp'), on = !!(hh && HOMES.indexOf(hh.dataset.home) >= 0 && hh.querySelector('.s4hh-room.in')); if (app) app.classList.toggle('lkh', on);
      if (on) { panel(hh); fit(); figure(0); requestAnimationFrame(() => requestAnimationFrame(fit)); const sc = $('.rb-scr'); if (sc && !sc.dataset.lkh) { sc.dataset.lkh = '1'; sc.addEventListener('scroll', () => app.classList.toggle('lkh-sc', sc.scrollTop > 24), { passive: true }); } if (app) app.classList.remove('lkh-sc'); } else stop(); } catch (e) { console.warn('look home', e); } return r; };
  if (typeof window.beginMatch === 'function') { const _b = window.beginMatch; window.beginMatch = function () { stop(); try { if (L.gl) { const x = L.gl.getExtension('WEBGL_lose_context'); L.cv.remove(); L.gl = null; L.cv = null; L.name = ''; L.tex = {}; x && x.loseContext(); } } catch (e) {} return _b.apply(this, arguments); }; }
  window.TOPS_LOOKHOME = { plate, thumb, figure, fit, preview, stageOf, tz, slots, geo: () => GEO, live: L, pulse: (g, k, ms) => { ['a', 'b'].forEach(x => { if (g === x || g === 'all') PULSE[x] = k; }); setTimeout(() => { PULSE.a = PULSE.b = 0; }, ms || 200); } };
})();
