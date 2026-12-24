/* TOPS LOOK · 50 STUDIO 6 of 7: your own flights on the real darts. game4.js makeDart() asks TOPS_FLIGHT.dress() once per dart it builds: it swaps the print, the outline and the
   finish of the flight for the design in save.s5.fd (your darts, and the shop picture of them) or a mate's (their darts, online). The flight you bought still sets the numbers:
   this file is never read by the throw.
     .key()  a string that changes with your design ('' when it is off)     .canvas(d)  the print, 512 x 384     .texture(d)     .shape(id)  a THREE.Shape     .icon(d, w)  a picture of the whole flight */
(function () {
  'use strict';
  if (!window.TOPS_STUDIO_ON) return;
  const T = window.THREE, D = window.TOPS_STUDIO, L = window.TOPS_LED; if (!T || !D || !L) return;
  const W = 512, H = 384, X1 = .0352, Y0 = -.0058, Y1 = .0206, SX = W / X1, SY = H / (Y1 - Y0);   /* the print covers a little more than the biggest outline, in metres along and out from the shaft */
  const OUT = {
    std: s => { s.moveTo(0, 0); s.lineTo(.0165, .0150); s.quadraticCurveTo(.0195, .0176, .0245, .0172); s.quadraticCurveTo(.0325, .0166, .0330, .0100); s.lineTo(.0318, -.003); s.lineTo(.02, -.005); },
    slim: s => { s.moveTo(0, 0); s.lineTo(.0190, .0100); s.quadraticCurveTo(.0240, .0122, .0300, .0108); s.quadraticCurveTo(.0335, .0096, .0332, .0050); s.lineTo(.0315, -.003); s.lineTo(.02, -.004); },
    pear: s => { s.moveTo(0, 0); s.bezierCurveTo(.0050, .0090, .0130, .0186, .0215, .0186); s.quadraticCurveTo(.0300, .0180, .0322, .0095); s.quadraticCurveTo(.0330, .0040, .0312, -.003); s.lineTo(.018, -.005); },
    kite: s => { s.moveTo(0, 0); s.lineTo(.0135, .0184); s.lineTo(.0170, .0186); s.lineTo(.0336, .0052); s.lineTo(.0318, -.003); s.lineTo(.016, -.005); },
    vapor: s => { s.moveTo(0, 0); s.lineTo(.0220, .0108); s.quadraticCurveTo(.0330, .0150, .0342, .0128); s.quadraticCurveTo(.0300, .0066, .0322, .0010); s.lineTo(.0305, -.003); s.lineTo(.02, -.004); },
    shot: s => { s.moveTo(0, 0); s.lineTo(.0165, .0158); s.quadraticCurveTo(.0200, .0180, .0336, .0176); s.lineTo(.0282, .0085); s.lineTo(.0330, -.001); s.lineTo(.0312, -.004); s.lineTo(.02, -.005); },
    ar: s => { s.moveTo(0, 0); s.bezierCurveTo(.0060, .0120, .0100, .0188, .0195, .0190); s.bezierCurveTo(.0290, .0188, .0330, .0110, .0322, .0020); s.lineTo(.0312, -.003); s.lineTo(.018, -.005); }
  };
  const shape = id => { const s = new T.Shape(); (OUT[id] || OUT.std)(s); s.lineTo(0, 0); return s; };
  const pt = (x, y) => [x * SX, H - (y - Y0) * SY];
  /* the print. x runs from the front of the flight to the tail, the shaft is near the bottom edge */
  function canvas(d, c) { d = D.fd(d); c = c || L.mk(W, H); const x = c.getContext('2d'), A = d.c1, B = L.apart(d.c1, d.c2), by = pt(0, 0)[1]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = A; x.fillRect(0, 0, W, H);
    const t = d.pat === 'plain' ? null : L.tile(d.pat, A, B), put = (s, ox, oy, rot) => { x.save(); x.translate(ox || 0, oy || 0); if (rot) { x.translate(W / 2, H / 2); x.rotate(rot); x.translate(-W / 2, -H / 2); } for (let i = -2; i < 6; i++) for (let j = -2; j < 5; j++) x.drawImage(t, i * s, j * s, s, s); x.restore(); };
    if (d.pat === 'half') { x.fillStyle = B; x.beginPath(); x.moveTo(W * .30, 0); x.lineTo(W * .62, H); x.lineTo(W, H); x.lineTo(W, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.moveTo(W * .285, 0); x.lineTo(W * .605, H); x.lineTo(W * .625, H); x.lineTo(W * .305, 0); x.fill(); }
    else if (d.pat === 'chev') { x.fillStyle = B; for (let k = 0; k < 4; k++) { const q = W * (.18 + k * .21); x.beginPath(); x.moveTo(q + 90, -10); x.lineTo(q + 142, -10); x.lineTo(q + 26, by); x.lineTo(q + 142, H + 90); x.lineTo(q + 90, H + 90); x.lineTo(q - 26, by); x.fill(); } }
    else if (d.pat === 'flame') { x.save(); x.translate(W, 0); x.rotate(Math.PI / 2); x.drawImage(t, 0, -20, H, W * .98); x.restore(); }
    else if (d.pat === 'rays') { x.save(); x.translate(W * .60, by - H * .30); x.drawImage(t, -W * .62, -W * .62, W * 1.24, W * 1.24); x.restore(); }
    else if (d.pat === 'gold') { x.drawImage(t, 0, -W * .15, W, W); x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(232,184,74,.35)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
    else if (d.pat === 'bolt') { x.save(); x.translate(W * .5, H * .5); x.rotate(-Math.PI / 2 + .30); x.drawImage(t, -W * .60, -W * .66, W * 1.2, W * 1.2); x.restore(); }
    else if (t) put({ stripe: 190, check: 176, tartan: 210, koru: 250, tui: 190, stars: 270, scale: 170 }[d.pat] || 200, 20, 10, { tartan: .5, stripe: .12, scale: .3 }[d.pat] || 0);
    /* the fold along the shaft, and a printed edge that follows the outline */
    const g = x.createLinearGradient(0, by - 60, 0, by); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(0, by - 60, W, 60); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, by, W, H - by);
    const P = shape(d.shape).getPoints(14); x.lineJoin = 'round'; const edge = (col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); P.forEach((q, i) => { const [u, v] = pt(q.x, q.y); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.stroke(); }; edge('rgba(0,0,0,.35)', 20); edge(B, 11);
    if (d.text) { const n = Array.from(d.text).length, tw = Math.min(W * (d.shape === 'kite' ? .46 : .53), n * 78), fh = d.shape === 'slim' || d.shape === 'vapor' ? 62 : 92, cx = W * (d.shape === 'kite' ? .49 : d.shape === 'slim' || d.shape === 'vapor' ? .64 : .60), cy = by - (d.shape === 'slim' || d.shape === 'vapor' ? 52 : 78), dk = D.luma(d.ct) > .3; L.put(x, d.text.toUpperCase(), cx, cy, tw, fh, d.ct, dk ? 'rgba(8,8,10,.88)' : 'rgba(244,240,232,.92)', 12); L.put(x, d.text.toUpperCase(), cx, cy, tw, fh, d.ct); }
    return c; }
  /* one texture per design; the last few are kept, because every dart you throw asks for it */
  const TX = new Map();
  function texture(d) { d = D.fd(d); const k = D.fkey(d); let t = TX.get(k); if (t) { TX.delete(k); TX.set(k, t); return t; } t = new T.CanvasTexture(canvas(d)); t.encoding = T.sRGBEncoding; if (!window.GFX_LIN) t.encoding = T.LinearEncoding; t.anisotropy = 8; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1 / X1, 1 / (Y1 - Y0)); t.offset.set(0, -Y0 / (Y1 - Y0)); try { V._qa.kept && window.TOPS_LKCTX && TOPS_LKCTX.keep && TOPS_LKCTX.keep(t); } catch (e) {} t.userData = { sw: 1 }; TX.set(k, t); while (TX.size > 6) { const k0 = TX.keys().next().value; TX.get(k0).dispose(); TX.delete(k0); } return t; }
  /* a photo of the flight on its own, for tiles and lists */
  function icon(d, w) { d = D.fd(d); const c = L.mk(w, Math.round(w * .75)), x = c.getContext('2d'), k = w / W; x.save(); x.scale(k, k * (w * .75) / (H * k)); x.beginPath(); shape(d.shape).getPoints(14).forEach((q, i) => { const [u, v] = pt(q.x, q.y); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.closePath(); x.clip(); x.drawImage(canvas(d), 0, 0); const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore(); return c; }
  const FIN = { matte: [.86, 0, .25], gloss: [.20, .05, .9], clear: [.12, 0, 1], foil: [.26, .92, 1.5], holo: [.22, .75, 1.6] };
  /* rainbow foil: the colour turns with the angle, as a grating does. One small addition to the standard material */
  const holo = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float an=dot(normalize(vViewPosition),normal)*7.+vUv.x*38.+vUv.y*22.; vec3 hc=.5+.5*cos(an+vec3(0.,2.1,4.2)); float hl=dot(diffuseColor.rgb,vec3(.3,.6,.1)); totalEmissiveRadiance+=hc*(.10+.42*hl)*pow(1.-abs(dot(normalize(vViewPosition),normal))*.55,1.5); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*hc*1.6,.45); }'); }; m.customProgramCacheKey = () => 'sw-holo'; };
  /* the board team's dart builder sets its own flight roughness after this; a finish the player chose wins, so these are fixed on the material */
  const pin = (m, k, v) => Object.defineProperty(m, k, { get: () => v, set: () => {}, enumerable: true, configurable: true });
  function design(setup) { try { if (setup.fd) return D.fd(setup.fd); if (window.TOPS_FLIGHT_TRY && setup.mine) return D.fd(TOPS_FLIGHT_TRY); if (setup.mine || setup.fk) { const d = D.flight(); return d.on ? d : null; } if (setup.opp && S && S.online && D.mate) { const p = S.p.find(q => q !== S.p[0] && q.name === setup.opp), u = p && (p.swFd !== undefined ? p.swFd : (p.swFd = (D.mate(p) || {}).fd || null)); return u && u.on ? u : null; } } catch (e) {} return null; }
  function dress(setup, s, m) { const d = design(setup); if (!d) return false; try { s.curves = shape(d.shape).curves; s.currentPoint.set(0, 0); m.map = texture(d); const f = FIN[d.fin]; pin(m, 'roughness', f[0]); pin(m, 'metalness', f[1]); pin(m, 'envMapIntensity', f[2]); if (d.fin === 'clear') { m.transparent = true; m.opacity = .72; m.depthWrite = true; } if (d.fin === 'holo') holo(m); return d.shape; } catch (e) { console.warn('flight', e); return false; } }
  const key = () => { const d = D.flight(); return d.on ? D.fkey(d) : ''; };
  window.TOPS_FLIGHT = { key, canvas, texture, shape, icon, dress, FIN, W, H };
  /* a new design: the player's darts are rebuilt the way a new flight colour does it, never in a live match */
  window.addEventListener('tops:flight', () => { try { if (S && !S.done) return; V.setPlayerLook(save.look, save.flight, save.name, career() ? career().tier : 0); } catch (e) {} document.dispatchEvent(new Event('tops-avatars')); });
})();
