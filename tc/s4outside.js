/* S4 HOUSE · THE OUTSIDE VIEW (Career; Producer 30 Nov 20:03: Engine is the bottleneck, so Career builds the outside itself). Behind ?s4=1.
   Hayden 19:17: "there should be outside fixes and renovation and customisation options too".
   Slice 1: the hub's Outside picture is Director's exterior (dir-s4-art s4/house/exterior, copied to s3/town/art/home/ext): the rundown plate
   with every FIXED job's region swapped to the repaired (bare) plate, then the stage's own fence, door, letterbox and colour (Director's
   per-stage defaults) and anything equipped from Career's outside catalogue (tc/homeitems.js, slots ext_*). A port of Director's reference
   renderer (tools/ext.py render): feathered job masks, the shack's weathered roof, the albedo paint model for house colour and path, sprite
   placement with contact and cast shadows.
   An "Outside repairs" button on the Outside view opens a sheet (Engine's sheet styles, reused) with the outside jobs: TOPS_HOME.repairs(c,
   {view:'ext'}) and repair(c, id, {tonight}) - one job, one charge, the tour reserve and tonight's entry kept. A fix cross-fades the
   picture from before to after. Engine's own files are untouched: this module finds the hub's outside picture and swaps its source.
   Slice 2: outside customise in Engine's sheet (see 'slice 2' below).
   Stages without Director's exterior yet (Lifestyle, Beach, Mansion) keep today's picture. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const MAN = [{"stage":1,"name":"shack","exclude":[[0.565,0.36,0.68,0.5]],"albedo":{"house":null,"path":[205,180,160]},"plates":{"rundown":"shack_rundown","bare":"shack_bare_w"},"jobs":[{"id":"ex_lawn","rects":[[0,0.6,1,0.735]],"minus":[[0.37,0.6,0.56,0.735],[0.135,0.58,0.76,0.64],[0.17,0.6,0.31,0.73]]},{"id":"ex_rubbish","rects":[[0.15,0.45,0.4,0.625]]},{"id":"ex_path","poly":[[0.395,0.66],[0.535,0.66],[0.565,0.74],[0.37,0.74]]},{"id":"ex_fence","rects":[[0,0.725,1,0.985],[0.17,0.6,0.31,0.73]]},{"id":"ex_paint","rects":[[0.135,0.3,0.76,0.6],[0.135,0.58,0.76,0.64],[0.39,0.6,0.535,0.675],[0.553,0.345,0.69,0.52]],"minus":[[0.15,0.45,0.4,0.625]]},{"id":"ex_roof","poly":[[0.11,0.335],[0.11,0.295],[0.2,0.15],[0.72,0.15],[0.8,0.295],[0.8,0.335]]}],"slots":{"colour":{"region":[0.143,0.338,0.748,0.6]},"door":{"rect":[0.405,0.355,0.497,0.612]},"lights":{"xs":[0.389,0.513],"y":0.43,"h":0.07},"festoon":{"x0":0.16,"x1":0.53,"y":0.335,"h":0.05},"porch":{"x":0.26,"feet":0.638,"h":0.135},"garden":[{"x0":0.16,"x1":0.39,"bottom":0.678,"h":0.07},{"x0":0.54,"x1":0.735,"bottom":0.678,"h":0.07}],"fence":{"bottom":0.958,"gate_cx":0.466},"letterbox":{"x":0.3,"feet":0.975,"h":0.2},"feature":{"x":0.64,"feet":0.8},"feature_x":{"ft_flag":0.09},"path":{"poly":[[0.4,0.66],[0.535,0.66],[0.585,0.96],[0.355,0.96]]}},"paints":{"heritage_sage":[118,136,104],"cream":[236,226,200],"navy":[46,58,86],"charcoal":[62,64,68],"terracotta":[176,92,62],"duck_egg":[158,184,180]},"path_finishes":{"concrete":null,"brick":[168,86,62],"charcoal":[118,116,116],"sandstone":[214,186,140]},"defaults":{"door":"door_timber","fence":"rail","letterbox":"lb_rustic"},"mask_exclude":[[0.565,0.36,0.68,0.5]]},{"stage":2,"name":"flat","exclude":[[0.565,0.36,0.68,0.5]],"weather_poly":[[0.125,0.325],[0.125,0.3],[0.205,0.165],[0.715,0.165],[0.79,0.3],[0.79,0.325]],"albedo":{"house":null,"path":[205,180,160]},"plates":{"rundown":"flat_rundown","bare":"flat_bare"},"jobs":[{"id":"ex_rubbish","rects":[[0.64,0.58,0.9,0.735],[0,0.6,1,0.735]],"minus":[[0.37,0.6,0.56,0.735],[0.135,0.58,0.76,0.64],[0.17,0.6,0.31,0.73]]},{"id":"ex_path","poly":[[0.395,0.66],[0.535,0.66],[0.565,0.74],[0.37,0.74]]},{"id":"ex_fence","rects":[[0,0.725,1,0.985],[0.17,0.6,0.31,0.73]]},{"id":"ex_paint","rects":[[0.135,0.3,0.76,0.6],[0.135,0.58,0.76,0.64],[0.39,0.6,0.535,0.675],[0.553,0.345,0.69,0.52]],"minus":[]}],"slots":{"colour":{"region":[0.143,0.338,0.748,0.6]},"door":{"rect":[0.405,0.355,0.497,0.612]},"lights":{"xs":[0.389,0.513],"y":0.43,"h":0.07},"festoon":{"x0":0.16,"x1":0.53,"y":0.335,"h":0.05},"porch":{"x":0.26,"feet":0.638,"h":0.135},"garden":[{"x0":0.16,"x1":0.39,"bottom":0.678,"h":0.07},{"x0":0.54,"x1":0.735,"bottom":0.678,"h":0.07}],"fence":{"bottom":0.958,"gate_cx":0.466},"letterbox":{"x":0.3,"feet":0.975,"h":0.2},"feature":{"x":0.64,"feet":0.8},"feature_x":{"ft_flag":0.09},"path":{"poly":[[0.4,0.66],[0.535,0.66],[0.585,0.96],[0.355,0.96]]}},"paints":{"heritage_sage":[118,136,104],"cream":[236,226,200],"navy":[46,58,86],"charcoal":[62,64,68],"terracotta":[176,92,62],"duck_egg":[158,184,180]},"path_finishes":{"concrete":null,"brick":[168,86,62],"charcoal":[118,116,116],"sandstone":[214,186,140]},"defaults":{"door":"door_villa_white","fence":"picket","letterbox":"lb_classic"},"mask_exclude":[[0.565,0.36,0.68,0.5]],"garden_job":"ex_rubbish"},{"stage":3,"name":"villa","albedo":{"house":[118,136,104],"path":[205,180,160]},"plates":{"rundown":"villa_rundown","bare":"villa_bare"},"jobs":[{"id":"ex_rubbish","rects":[[0.69,0.64,0.92,0.75]]},{"id":"ex_lawn","rects":[[0,0.595,1,0.735]],"minus":[[0.37,0.595,0.56,0.735],[0.13,0.58,0.545,0.628],[0.69,0.64,0.92,0.75],[0.16,0.615,0.28,0.73]]},{"id":"ex_path","poly":[[0.395,0.655],[0.535,0.655],[0.565,0.74],[0.37,0.74]]},{"id":"ex_fence","rects":[[0,0.725,1,0.985],[0.16,0.615,0.28,0.73]]},{"id":"ex_paint","rects":[[0.13,0.3,0.78,0.6],[0.13,0.58,0.545,0.628],[0.39,0.595,0.535,0.665],[0.555,0.345,0.71,0.53],[0.12,0.15,0.81,0.345]],"minus":[]}],"slots":{"colour":{"region":[0.148,0.328,0.768,0.6],"base_rgb":null},"door":{"rect":[0.404,0.352,0.498,0.594]},"lights":{"xs":[0.389,0.513],"y":0.42,"h":0.075},"festoon":{"x0":0.175,"x1":0.53,"y":0.39,"h":0.055},"porch":{"x":0.27,"feet":0.62,"h":0.135},"garden":[{"x0":0.085,"x1":0.385,"bottom":0.672,"h":0.088},{"x0":0.535,"x1":0.79,"bottom":0.666,"h":0.088}],"fence":{"bottom":0.958,"gate_cx":0.466},"letterbox":{"x":0.3,"feet":0.975,"h":0.2},"feature":{"x":0.64,"feet":0.8},"feature_x":{"ft_flag":0.09},"path":{"poly":[[0.395,0.655],[0.535,0.655],[0.585,0.96],[0.355,0.96]]}},"paints":{"heritage_sage":[118,136,104],"cream":[236,226,200],"navy":[46,58,86],"charcoal":[62,64,68],"terracotta":[176,92,62],"duck_egg":[158,184,180]},"path_finishes":{"concrete":null,"brick":[168,86,62],"charcoal":[118,116,116],"sandstone":[214,186,140]},"defaults":{"colour":"heritage_sage","door":"door_villa_white","fence":"picket","letterbox":"lb_classic"},"mask_exclude":[[0.566,0.357,0.699,0.518]]},{"stage":4,"name":"bungalow","albedo":{"house":null,"path":[205,180,160]},"plates":{"rundown":"bungalow_rundown","bare":"bungalow_bare"},"jobs":[{"id":"ex_lawn","rects":[[0,0.595,1,0.735],[0.69,0.55,0.93,0.76]],"minus":[[0.37,0.595,0.56,0.735],[0.13,0.58,0.545,0.628],[0.69,0.55,0.93,0.76],[0.16,0.615,0.28,0.73]]},{"id":"ex_path","poly":[[0.395,0.655],[0.535,0.655],[0.565,0.74],[0.37,0.74]]},{"id":"ex_fence","rects":[[0,0.725,1,0.985],[0.16,0.615,0.28,0.73]]},{"id":"ex_paint","rects":[[0.13,0.3,0.78,0.6],[0.13,0.58,0.545,0.628],[0.39,0.595,0.535,0.665],[0.555,0.345,0.71,0.53],[0.12,0.15,0.81,0.345]],"minus":[]}],"slots":{"colour":{"region":[0.148,0.328,0.768,0.6],"base_rgb":null},"door":{"rect":[0.413,0.36,0.487,0.603]},"lights":{"xs":[0.352,0.505],"y":0.42,"h":0.075},"festoon":{"x0":0.175,"x1":0.53,"y":0.39,"h":0.055},"porch":{"x":0.27,"feet":0.62,"h":0.135},"garden":[{"x0":0.085,"x1":0.385,"bottom":0.672,"h":0.088},{"x0":0.535,"x1":0.79,"bottom":0.666,"h":0.088}],"fence":{"bottom":0.958,"gate_cx":0.466},"letterbox":{"x":0.3,"feet":0.975,"h":0.2},"feature":{"x":0.64,"feet":0.8},"feature_x":{"ft_flag":0.09},"path":{"poly":[[0.395,0.655],[0.535,0.655],[0.585,0.96],[0.355,0.96]]}},"paints":{"heritage_sage":[118,136,104],"cream":[236,226,200],"navy":[46,58,86],"charcoal":[62,64,68],"terracotta":[176,92,62],"duck_egg":[158,184,180]},"path_finishes":{"concrete":null,"brick":[168,86,62],"charcoal":[118,116,116],"sandstone":[214,186,140]},"defaults":{"door":"door_timber","fence":"picket","letterbox":"lb_classic"},"mask_exclude":[[0.566,0.357,0.699,0.518]]},{"stage":5,"name":"lifestyle","baked":1,"plates":{"rundown":"lifestyle_rundown","bare":"lifestyle_bare"},"jobs":[{"id":"ex_lawn","rects":[[0,0.55,1,0.712]],"minus":[[0.36,0.62,0.6,0.8],[0.185,0.575,0.315,0.75]]},{"id":"ex_path","poly":[[0.425,0.625],[0.535,0.625],[0.585,0.955],[0.375,0.955]]},{"id":"ex_paint","rects":[[0.03,0.0,0.77,0.615]]},{"id":"ex_fence","rects":[[0,0.715,1,0.955],[0.195,0.585,0.305,0.74]],"minus":[[0.385,0.7,0.565,0.96]]}],"shared":[{"ids":["ex_fence","ex_path"],"rects":[[0.385,0.7,0.565,0.96]]}]},{"stage":6,"name":"beach","baked":1,"plates":{"rundown":"beach_rundown","bare":"beach_bare"},"jobs":[{"id":"ex_rubbish","rects":[[0,0.56,1,0.8]],"minus":[[0.4,0.6,0.58,0.8]]},{"id":"ex_fence","rects":[[0,0.725,1,0.96],[0.185,0.59,0.29,0.76]],"minus":[[0.385,0.7,0.565,0.96]]},{"id":"ex_path","poly":[[0.425,0.605],[0.545,0.605],[0.565,0.785],[0.405,0.785]]},{"id":"ex_paint","rects":[[0,0.0,0.79,0.625]]}],"shared":[{"ids":["ex_fence","ex_path"],"rects":[[0.385,0.785,0.565,0.96]]}]},{"stage":7,"name":"mansion","baked":1,"plates":{"rundown":"mansion_rundown","bare":"mansion_bare"},"jobs":[{"id":"ex_lawn","rects":[[0,0.555,1,0.74],[0.72,0.53,0.97,0.62]],"minus":[[0.27,0.6,0.62,0.8]]},{"id":"ex_fence","rects":[[0,0.74,1,0.985]],"minus":[[0.37,0.74,0.6,0.985]]},{"id":"ex_path","poly":[[0.3,0.595],[0.585,0.595],[0.62,0.8],[0.26,0.8]]},{"id":"ex_paint","rects":[[0,0.0,0.99,0.62]],"minus":[[0.72,0.53,0.97,0.62]]}],"shared":[{"ids":["ex_fence","ex_path"],"rects":[[0.37,0.8,0.6,0.985]]}]}];   // Director's exterior_stage1..7.json (labels dropped; Career's job names come from tc/home.js)
  const asset = u => { try { return window.TOPS_S3_IMG ? TOPS_S3_IMG(u) : u; } catch (e) { return u; } };
  const H = () => window.TOPS_HOME, I = () => window.TOPS_HOMEITEMS;
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const persistSafe = () => { try { if (typeof persist === 'function') persist(); } catch (e) {} };
  const man = t => MAN[t] || null;   // tier 0..6 = shack, flat, villa, bungalow, lifestyle, beach, mansion
  /* stages 5-7 (Director's exterior_stage5..7, 'baked'): the finished plate is the whole done house; job swaps only, no customise
     overlays at launch; a 'shared' region (the gate over the drive/boardwalk) stays run-down while EITHER of its jobs is undone */
  // ---------- images ----------
  const IMG = {};
  const load = name => IMG[name] || (IMG[name] = new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = asset('s3/town/art/home/ext/' + name + '.webp'); }));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // ---------- masks (plate fractions; a soft edge like Director's GaussianBlur(f)) ----------
  let FILTER_OK = null; const filterOk = () => { if (FILTER_OK != null) return FILTER_OK; try { const c = cv(4, 4).getContext('2d'); c.filter = 'blur(1px)'; FILTER_OK = c.filter === 'blur(1px)'; } catch (e) { FILTER_OK = false; } return FILTER_OK; };
  function mask(W, Hh, job, f) { const m = cv(W, Hh), x = m.getContext('2d'); x.fillStyle = '#fff';
    (job.rects || []).forEach(r => x.fillRect(r[0] * W, r[1] * Hh, (r[2] - r[0]) * W, (r[3] - r[1]) * Hh));
    if (job.poly) { x.beginPath(); job.poly.forEach((p, i) => i ? x.lineTo(p[0] * W, p[1] * Hh) : x.moveTo(p[0] * W, p[1] * Hh)); x.closePath(); x.fill(); }
    (job.minus || []).forEach(r => x.clearRect(r[0] * W, r[1] * Hh, (r[2] - r[0]) * W, (r[3] - r[1]) * Hh));
    if (!f) return m; const o = cv(W, Hh), y = o.getContext('2d');
    if (filterOk()) { y.filter = 'blur(' + f + 'px)'; y.drawImage(m, 0, 0); return o; }
    const s = Math.max(2, Math.round(f / 2)), sm = cv(Math.ceil(W / s), Math.ceil(Hh / s)), z = sm.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(m, 0, 0, sm.width, sm.height); y.imageSmoothingQuality = 'high'; y.drawImage(sm, 0, 0, W, Hh); return o; }
  // draw src onto dst through a mask (dst = dst*(1-m) + src*m)
  function through(dst, src, m) { const W = dst.canvas.width, Hh = dst.canvas.height, t = cv(W, Hh), x = t.getContext('2d'); x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.drawImage(src, 0, 0, W, Hh); dst.drawImage(t, 0, 0); }
  // ---------- the albedo paint model (observed = albedo x light): colour = rgb * pixel / reference ----------
  function paintRegion(ctx, mk, ref, rgb) { const W = ctx.canvas.width, Hh = ctx.canvas.height, d = ctx.getImageData(0, 0, W, Hh), md = mk.getContext('2d').getImageData(0, 0, W, Hh).data, p = d.data;
    for (let i = 0; i < p.length; i += 4) { const a = md[i + 3] / 255 * (md[i] / 255); if (a <= 0) continue;
      for (let k = 0; k < 3; k++) { const v = p[i + k], c = Math.min(255, rgb[k] * v / Math.max(1, ref[k])); p[i + k] = v * (1 - a) + c * a; } }
    ctx.putImageData(d, 0, 0); }
  // the weatherboards inside the colour region: the body colour, minus white trim, timber, glass (Director's house_mask)
  function houseMask(bare, region, excl) { const W = bare.width, Hh = bare.height, c = cv(W, Hh), x = c.getContext('2d'); x.drawImage(bare, 0, 0, W, Hh);
    const x0 = Math.round(region[0] * W), y0 = Math.round(region[1] * Hh), x1 = Math.round(region[2] * W), y1 = Math.round(region[3] * Hh), sw = x1 - x0, sh = y1 - y0;
    const sub = x.getImageData(x0, y0, sw, sh).data, n = sw * sh, R = [], G = [], B = [];
    for (let i = 0; i < n; i += 7) { R.push(sub[i * 4]); G.push(sub[i * 4 + 1]); B.push(sub[i * 4 + 2]); }
    const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; }, ref = [med(R), med(G), med(B)];
    const rsat = (Math.max(...ref) - Math.min(...ref)) / Math.max(Math.max(...ref), 1), Lr = (ref[0] + ref[1] + ref[2]) / 3;
    const out = cv(W, Hh), y = out.getContext('2d'), od = y.createImageData(sw, sh), o = od.data;
    for (let i = 0; i < n; i++) { const r = sub[i * 4], g = sub[i * 4 + 1], b = sub[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = (mx - mn) / Math.max(mx, 1), L = (r + g + b) / 3;
      const trim = L > Lr * 1.3 && sat < rsat * .9, wood = sat > .5 && r > g * 1.45 && g > b; const v = trim || wood ? 0 : 255; o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = 255; o[i * 4 + 3] = v; }
    y.putImageData(od, x0, y0); (excl || [[.566, .357, .699, .518]]).forEach(r => y.clearRect(r[0] * W, r[1] * Hh, (r[2] - r[0]) * W, (r[3] - r[1]) * Hh));
    const s = cv(W, Hh), z = s.getContext('2d'); if (filterOk()) z.filter = 'blur(1px)'; z.drawImage(out, 0, 0); return { m: s, ref }; }
  // the shack's bare roof: weathered (duller, darker, faint rust streaks), Director's weather_roof
  function weather(bctx, S) { const W = bctx.canvas.width, Hh = bctx.canvas.height, r = S.weather_roof; const x0 = Math.round(r[0] * W), y0 = Math.round(r[1] * Hh), sw = Math.round((r[2] - r[0]) * W), sh = Math.round((r[3] - r[1]) * Hh);
    const g = cv(W, Hh), gx = g.getContext('2d'); gx.drawImage(bctx.canvas, 0, 0); const d = gx.getImageData(x0, y0, sw, sh), p = d.data; let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const st = new Float32Array(sw); for (let k = 0; k < 14; k++) { const xx = Math.floor(rnd() * sw), a = .04 + rnd() * .08; for (let q = Math.max(0, xx - 3); q < Math.min(sw, xx + 3); q++) st[q] += a; }
    for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) { const i = (yy * sw + xx) * 4, m = (p[i] + p[i + 1] + p[i + 2]) / 3, s = Math.min(1, st[xx]), T = [.93, .9, .86], RU = [120, 84, 50];
      for (let k = 0; k < 3; k++) { const v = (p[i + k] * .55 + m * .45) * T[k]; p[i + k] = v * (1 - s) + RU[k] * s; } }
    gx.putImageData(d, x0, y0); through(bctx, g, mask(W, Hh, S.weather_poly ? { poly: S.weather_poly } : { rects: [S.weather_roof] }, 4)); }
  // sprites: contact shadow, warm grade (fences), flip
  function contact(x, cx, by, w, a) { x.save(); x.fillStyle = 'rgba(20,14,8,' + a + ')'; if (filterOk()) x.filter = 'blur(' + Math.max(1, w * .07) + 'px)'; x.beginPath(); x.ellipse(cx, by - w * .01, w / 2, w * .07, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  function warm(im) { const c = cv(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] *= .97; p[i + 1] *= .92; p[i + 2] *= .82; } x.putImageData(d, 0, 0); return c; }
  const flip = im => { const c = cv(im.width, im.height), x = c.getContext('2d'); x.translate(im.width, 0); x.scale(-1, 1); x.drawImage(im, 0, 0); return c; };
  // ---------- what to draw: the stage's defaults, then what's equipped (catalogue -> Director's option via XKIT) ----------
  const XSL = { ext_colour: 'colour', ext_door: 'door', ext_fence: 'fence', ext_letterbox: 'letterbox', ext_plants: 'garden', ext_path: 'path', ext_porch: 'porch', ext_light: 'lights', ext_flag: 'feature' };
  function picks(t, prev) { const S = man(t), pk = Object.assign({}, S.defaults || {}); try { const HI = I(), c = career(); if (HI) Object.keys(XSL).forEach(sl => { let id = HI.on(c, sl); if (prev && prev.slot === sl) id = prev.id; const k = id && HI.XKIT && HI.XKIT[id]; if (k) pk[k[0]] = k[1]; }); } catch (e) {} return pk; }
  function fixedSet(t) { const s = new Set(); try { const L = H().repairs(career(), { view: 'ext' }); L.forEach(j => { if (j.done) s.add(j.id); }); const all = new Set(L.map(j => j.id)); man(t).jobs.forEach(j => { if (!all.has(j.id)) s.add(j.id); }); } catch (e) { man(t).jobs.forEach(j => s.add(j.id)); } return s; }   /* a job not in your list (an old save, art landed later) counts as fixed */
  const PORCH_AT = { po_firepit: { x: .67, feet: .80, yard: 1 } };   // Director: the fire pit stands on the lawn (no cast onto the house)
  const PATH_TEX = { gravel: 'path_gravel', board: 'path_board' };
  // striped lawn: alternating mown bands on the lawn only (not the path or the beds), in perspective (Director's P2 strengths)
  function stripes(x, W, Hh, sl) { const lm = mask(W, Hh, { rects: [[0, .60, 1, .735]], minus: [[.36, .6, .58, .74]].concat(sl.garden.map(g => [g.x0, g.bottom - g.h - .01, g.x1, g.bottom + .01])) }, 3);
    const y0 = Math.floor(.58 * Hh), y1 = Math.ceil(.75 * Hh), d = x.getImageData(0, y0, W, y1 - y0), p = d.data, md = lm.getContext('2d').getImageData(0, y0, W, y1 - y0).data, A = [1.065, 1.075, 1.015], B = [.925, .945, .925];
    for (let yy = 0; yy < y1 - y0; yy++) { const Y = yy + y0, k = 1 + (.74 * Hh - Y) / Hh * .8; for (let xx = 0; xx < W; xx++) { const i = (yy * W + xx) * 4, a = md[i + 3] / 255 * (md[i] / 255); if (a <= 0) continue;
      const G = (Math.floor((xx - W / 2) * k / (W * .055)) % 2 + 2) % 2 === 1 ? A : B; for (let c = 0; c < 3; c++) { const v = p[i + c]; p[i + c] = v * (1 - a) + Math.min(255, v * G[c]) * a; } } }
    x.putImageData(d, 0, y0); }
  // a path texture into the path's 4-point poly (TL, TR, BR, BL): row by row, the texture's row stretched across the poly's span
  function warpPath(x, W, Hh, poly, t, fenceDone) { const [tl, tr, br, bl] = poly.map(q => [q[0] * W, q[1] * Hh]), ya = Math.min(tl[1], tr[1]), yb = Math.max(br[1], bl[1]), n = Math.max(1, Math.round(yb - ya)), tw = t.naturalWidth, th = t.naturalHeight;
    const c = cv(W, Hh), y = c.getContext('2d'); for (let r = 0; r < n; r++) { const f = r / n, xl = tl[0] + (bl[0] - tl[0]) * f, xr = tr[0] + (br[0] - tr[0]) * f, sy = Math.min(th - 1, Math.floor(f * th)); y.drawImage(t, 0, sy, tw, 1, xl, ya + r, xr - xl, 1.5); }
    if (!fenceDone) { y.globalCompositeOperation = 'destination-out'; y.drawImage(mask(W, Hh, { rects: [[0, .725, 1, .985]] }, 6), 0, 0); }
    x.drawImage(c, 0, 0); }
  // ---------- the render (Director's ext.py render, in canvas) ----------
  async function render(t, fixed, pick) { const S = man(t); if (!S) return null; const [R, B] = await Promise.all([load(S.plates.rundown), load(S.plates.bare)]); if (!R || !B) return null;
    const W = B.naturalWidth, Hh = B.naturalHeight; const bc = cv(W, Hh), bx = bc.getContext('2d'); bx.drawImage(B, 0, 0, W, Hh); if (S.weather_roof) weather(bx, S);
    const out = cv(W, Hh), x = out.getContext('2d'); x.drawImage(bc, 0, 0);
    S.jobs.forEach(j => { if (!fixed.has(j.id)) through(x, R, mask(W, Hh, j, 10)); });
    if (S.baked) { (S.shared || []).forEach(z => { if (z.ids.some(id => !fixed.has(id))) through(x, R, mask(W, Hh, z, 10)); }); return out; }
    const sl = S.slots, P = S.paints || {}, PF = S.path_finishes || {};
    if (fixed.has('ex_paint') && pick.colour && P[pick.colour]) { const hm = houseMask(bc, sl.colour.region, S.mask_exclude || S.exclude); paintRegion(x, hm.m, (S.albedo && S.albedo.house) || hm.ref, P[pick.colour]); }
    const gj = S.garden_job || 'ex_lawn';
    if (fixed.has('ex_path') && pick.path && PF[pick.path]) { const pm = mask(W, Hh, { poly: sl.path.poly }, 2); if (!fixed.has('ex_fence')) { const px = pm.getContext('2d'); px.globalCompositeOperation = 'destination-out'; px.drawImage(mask(W, Hh, { rects: [[0, .725, 1, .985]] }, 6), 0, 0); }
      paintRegion(x, pm, S.albedo.path, PF[pick.path]); }
    if (fixed.has(gj) && pick.garden === 'gd_lawn') stripes(x, W, Hh, sl);   // Director's striped lawn (procedural)
    if (fixed.has('ex_path') && PATH_TEX[pick.path]) { const t = await load(PATH_TEX[pick.path]); if (t) warpPath(x, W, Hh, sl.path.poly, t, fixed.has('ex_fence')); }
    const sp = async n => n ? await load(n) : null;
    if (fixed.has('ex_paint')) {
      if (pick.door) { const d = await sp(pick.door), r = sl.door.rect; if (d) x.drawImage(d, r[0] * W, r[1] * Hh, (r[2] - r[0]) * W, (r[3] - r[1]) * Hh); }
      const lt = pick.lights;
      if (lt === 'lt_lantern' || lt === 'lt_brass') { const L = sl.lights, s = await sp(lt + '_one'); if (s) { const h = L.h * Hh, w = s.naturalWidth * h / s.naturalHeight; L.xs.forEach((cx, k) => { x.save(); x.fillStyle = 'rgba(255,190,110,.27)'; if (filterOk()) x.filter = 'blur(18px)'; x.beginPath(); x.arc(cx * W, L.y * Hh, 40, 0, Math.PI * 2); x.fill(); x.restore(); x.drawImage(k ? flip(s) : s, cx * W - w / 2, L.y * Hh - h / 2, w, h); }); } }
      else if (lt === 'lt_festoon') { const f = sl.festoon, s = await sp(lt); if (s) x.drawImage(s, f.x0 * W, f.y * Hh, (f.x1 - f.x0) * W, f.h * Hh); }
      else if (lt === 'lt_facade') { const f = sl.festoon, s = await sp(lt); if (s) { x.save(); x.globalAlpha = .68; x.drawImage(s, f.x0 * W, (f.y - .03) * Hh, (f.x1 - f.x0) * W, .032 * Hh); x.restore(); } }
      if (pick.porch) { const p = Object.assign({}, sl.porch, PORCH_AT[pick.porch] || {}), s = await sp(pick.porch); if (s) { const h = ({ porch_wicker: .155, porch_bench: .15, porch_sofa: .175, porch_deck: .16, po_chilly: .13, po_bbq: .213, po_firepit: .17 }[pick.porch] || .16) * Hh, w = s.naturalWidth * h / s.naturalHeight, px = p.x * W - w / 2, py = p.feet * Hh - h;
        contact(x, p.x * W, p.feet * Hh, w * .95, .6); contact(x, p.x * W, p.feet * Hh - 2, w * .7, .35);
        if (filterOk() && !p.yard) { x.save(); x.filter = 'blur(7px) brightness(0)'; x.globalAlpha = .42; x.drawImage(s, px + 10, py - 6, w, h); x.restore(); } x.drawImage(s, px, py, w, h); } } }
    if (fixed.has(gj)) {
      if (pick.garden === 'gd_pohutu' || pick.garden === 'gd_nikau') { const s = await sp(pick.garden); if (s) { const h = (pick.garden === 'gd_pohutu' ? .34 : .3) * Hh, w = s.naturalWidth * h / s.naturalHeight;
          [[.075, 0], [.93, 1]].forEach(([cx, fl]) => { contact(x, cx * W, .74 * Hh, w * .85, .55); contact(x, cx * W, .742 * Hh, w * .28, .6); x.drawImage(fl ? flip(s) : s, cx * W - w / 2, .74 * Hh - h, w, h); }); } }
      else if (pick.garden === 'gd_vege') { const s = await sp('gd_vege'); if (s) sl.garden.forEach(g => { const h = g.h * Hh * 1.6, w0 = s.naturalWidth * h / s.naturalHeight, span = (g.x1 - g.x0) * W, n = Math.max(1, Math.round(span / w0)), w = span / n; for (let k = 0; k < n; k++) x.drawImage(s, g.x0 * W + k * w, g.bottom * Hh - h, w, h); }); }
      else if (pick.garden && pick.garden !== 'gd_lawn') { const s = await sp(pick.garden); if (s) sl.garden.forEach(g => { const w = (g.x1 - g.x0) * W, h = g.h * Hh, w2 = w * .9, h2 = h * .88; x.drawImage(flip(s), g.x0 * W + w * .06, g.bottom * Hh - h2 - 4, w2, h2); x.drawImage(s, g.x0 * W, g.bottom * Hh - h, w, h); }); }
      if (pick.lights === 'lt_spots') { const s = await sp('lt_spots'); if (s) { const h = .1 * Hh, w = s.naturalWidth * h / s.naturalHeight; [.12, .80].forEach(cx => { contact(x, cx * W, .735 * Hh, w * .6, .35); x.drawImage(s, cx * W - w / 2, .735 * Hh - h, w, h); }); } }
      if (pick.lights === 'lt_solar') { const s = await sp('lt_solar'); if (s) { const h = .055 * Hh, w = s.naturalWidth * h / s.naturalHeight; [[.375, .725], [.552, .725]].forEach(([cx, fy]) => x.drawImage(s, cx * W - w / 2, fy * Hh - h, w, h)); } }
      if (pick.feature === 'ft_neon') { const s = await sp('ft_neon'); if (s) { const h = .085 * Hh, w = s.naturalWidth * h / s.naturalHeight, cx = .30 * W, cy = .40 * Hh; x.save(); x.fillStyle = 'rgba(255,150,90,.27)'; if (filterOk()) x.filter = 'blur(16px)'; x.beginPath(); x.ellipse(cx, cy, w * .7, h * .8, 0, 0, Math.PI * 2); x.fill(); x.restore(); x.drawImage(s, cx - w / 2, cy - h / 2, w, h); } }
      else if (pick.feature) { const s = await sp(pick.feature); if (s) { const fx = (sl.feature_x && sl.feature_x[pick.feature]) || sl.feature.x, h = ({ ft_flag: .42, ft_sign: .15, ft_bunting: .13, ft_lamp: .28 }[pick.feature] || .2) * Hh, w = s.naturalWidth * h / s.naturalHeight;
        contact(x, fx * W, sl.feature.feet * Hh, Math.max(w * .6, 40), .5); x.drawImage(s, fx * W - w / 2, sl.feature.feet * Hh - h, w, h); } } }
    if (fixed.has('ex_fence')) { const fz = sl.fence, kind = pick.fence || 'picket', bot = fz.bottom * Hh, top = bot - ({ picket: .19, slat: .17, brick: .15, alu: .165, rail: .15, wire: .13, paling: .2, gates: .17 }[kind] || .17) * Hh, fh = bot - top;
      const [fs, gs] = await Promise.all([sp('fence_' + kind), sp('gate_' + kind)]);
      if (fs && gs) { const F = warm(fs), G = warm(gs), gw = Math.max(G.width * fh / G.height, (kind === 'gates' ? .32 : .17) * W), cx = fz.gate_cx * W, g0 = cx - gw / 2, g1 = cx + gw / 2;
        x.save(); x.fillStyle = 'rgba(20,14,8,.35)'; if (filterOk()) x.filter = 'blur(5px)'; x.fillRect(0, bot - 6, W, 10); x.restore();
        const fw = F.width * fh / F.height, bay = fw / 3; const strip = (x0, x1) => { x.save(); x.beginPath(); x.rect(x0, top, x1 - x0, fh); x.clip(); for (let xx = x0; xx < x1; xx += bay) x.drawImage(F, 0, 0, F.width / 3 + 2, F.height, xx, top, bay + 2, fh); x.restore(); };
        strip(0, g0 + 4); strip(g1 - 4, W); x.drawImage(G, g0, top, g1 - g0, fh); }
      if (pick.letterbox) { const l = sl.letterbox, s = await sp(pick.letterbox); if (s) { const h = l.h * Hh, w = s.naturalWidth * h / s.naturalHeight; contact(x, l.x * W, l.feet * Hh, w * 1.1, .5); x.drawImage(s, l.x * W - w / 2, l.feet * Hh - h, w, h); } } }
    return out; }
  // ---------- the hub: swap the Outside picture for the composite ----------
  const CACHE = new Map(); let BUSY = 0;
  const stateKey = (t, fixed, pk) => t + '|' + [...fixed].sort().join(',') + '|' + JSON.stringify(pk);
  async function picture(t, prev) { const fixed = fixedSet(t), pk = picks(t, prev);
    if (prev && prev.id) { try { const g = H().gateOf(career(), prev.id, prev.slot); if (g && g.jobs) g.jobs.forEach(j => fixed.add(j)); } catch (e) {} }   /* a preview shows what Fix + buy gives */
    const k = stateKey(t, fixed, pk); if (CACHE.has(k)) return CACHE.get(k);
    const p = render(t, fixed, pk).then(c => c ? c.toDataURL('image/jpeg', .9) : null).catch(() => null); CACHE.set(k, p); if (CACHE.size > 12) CACHE.delete(CACHE.keys().next().value); return p; }
  const tierNow = () => { try { return H().view(career()).tier; } catch (e) { return -1; } };
  async function paint(opts) { const room = document.querySelector('#rbApp .s4hh-room.out'); if (!room) return; const t = tierNow(); if (!man(t)) return;
    const pl = room.querySelector('.s4hh-pl'); if (!pl) return; const my = ++BUSY; const url = await picture(t, opts && opts.prev); if (!url || my !== BUSY) return;
    if (opts && opts.fade && pl.src) { const ghost = pl.cloneNode(); ghost.className = 's4hh-pl s4xo-ghost'; ghost.removeAttribute('data-want'); pl.after(ghost); pl.src = url; requestAnimationFrame(() => { ghost.style.opacity = '0'; }); setTimeout(() => ghost.remove(), 900); }
    else if (pl.getAttribute('src') !== url) pl.src = url;
    pl.dataset.ext = '1'; button(room); }
  // ---------- outside repairs: a button on the Outside view, and its sheet (Engine's sheet styles) ----------
  const tonightCost = () => { try { const t = window.TOPS_S4HOUSE && TOPS_S4HOUSE.tonight && TOPS_S4HOUSE.tonight(); return t && !t.live && !t.none && !t.rest ? t.cost || 0 : 0; } catch (e) { return 0; } };
  const jobs = () => { try { return H().repairs(career(), { view: 'ext', tonight: tonightCost() }); } catch (e) { return []; } };
  function button(room) { let b = room.querySelector('.s4xo-btn'); const L = jobs(), open = L.filter(j => !j.done).length;
    if (!L.length) { if (b) b.remove(); return; }
    const txt = open ? 'Fix up outside · ' + (L.length - open) + '/' + L.length : 'Outside done up';
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 's4xo-btn'; b.addEventListener('click', ev => { ev.stopPropagation(); openSheet(); }); room.appendChild(b); }
    b.classList.toggle('done', !open); b.innerHTML = '<span aria-hidden="true">🔨</span><b>' + esc(txt) + '</b>'; b.setAttribute('aria-label', open ? 'Outside repairs: ' + open + ' to do' : 'Outside repairs: all done'); }
  let SH = null, JOB = null;
  const IC = { yard: '🗑', lawn: '🌿', fence: '🚧', facade: '🎨', path: '🧱', roof: '🏚', window: '🪟' };
  function spend() { try { const s = I() && I().spendable(career(), { tonight: tonightCost() }); return s || { spend: 0, reserve: 0 }; } catch (e) { return { spend: 0, reserve: 0 }; } }
  function sheetBody() { const L = jobs(), c = career(); let cd = null; try { cd = H().condition(c); } catch (e) {}
    if (!L.length) return '<p class="hs-ok">Nothing to fix outside.</p>';
    const open = L.filter(x => !x.done); if (!JOB || !L.some(x => x.id === JOB && !x.done)) JOB = open[0] ? open[0].id : null;
    const done = L.length - open.length, j = L.find(x => x.id === JOB), sp = spend(), word = !open.length ? 'Done up' : done === 0 ? 'Rundown' : done / L.length < .5 ? 'Getting there' : 'Tidy';
    const meter = '<div class="hs-cond" role="img" aria-label="Outside: ' + esc(word) + ', ' + done + ' of ' + L.length + ' repairs"><b>Outside · ' + esc(word) + '</b><span><i style="width:' + Math.round(done / L.length * 100) + '%"></i></span><small>' + done + '/' + L.length + '</small></div>';
    const tiles = L.map(x => '<button type="button" class="hs-tl hs-job' + (x.done ? ' hs-done' : '') + (x.id === JOB ? ' sel' : '') + '" role="option" aria-selected="' + (x.id === JOB) + '" data-xjob="' + x.id + '" ' + (x.done ? 'disabled' : '') + ' aria-label="' + esc(x.n) + ', ' + (x.done ? 'done' : money(x.price)) + '"><i class="sw ic" aria-hidden="true">' + (IC[x.area] || '🔧') + '</i><span class="nm">' + esc(x.n) + '</span><small>' + (x.done ? 'Done' : money(x.price)) + '</small></button>').join('');
    const vb = j && j.voucher ? '<button type="button" class="ok s4xo-vb" data-xbee="' + j.id + '"><b>Use a working bee</b><small class="af">Your mates do it, free</small></button>' : '';
    const btn = !j ? '<button type="button" class="ok" disabled><b>All fixed outside</b><small class="af">Customise it from Upgrade</small></button>' : j.canBuy ? '<button type="button" class="ok" data-xfix="' + j.id + '"><b>Fix · ' + money(j.price) + '</b><small class="af">' + money(sp.spend - j.price) + ' left to spend</small></button>' : '<button type="button" class="ok" disabled><b>Not yet</b><small class="af">' + esc(j.why || 'Not yet') + '</small></button>';
    return meter + '<div class="rw" role="listbox" aria-label="Outside repairs">' + tiles + '</div><div class="hs-ac"><p class="hs-ln"><span></span><small>' + money(sp.spend) + ' to spend · ' + money(sp.reserve) + ' kept for entries' + (cd && cd.total ? ' · whole house ' + cd.done + '/' + cd.total : '') + '</small></p>' + vb + btn + '</div>'; }
  function draw() { if (!SH) return; const b = SH.querySelector('.s4xo-body'); if (b) b.innerHTML = sheetBody(); }
  function closeSheet() { if (!SH) return; SH.remove(); SH = null; }
  function openSheet() { const app = document.getElementById('rbApp'); if (SH && !SH.isConnected) SH = null; if (!app || SH) return; JOB = null;
    const room = document.querySelector('#rbApp .s4hh-room'), rb = room ? room.getBoundingClientRect().bottom : innerHeight * .45;
    const d = document.createElement('div'); d.className = 's4hh-sh s4hs-sh s4xo-sh'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Outside repairs');
    d.style.setProperty('--top', Math.round(Math.max(120, rb)) + 'px');
    d.innerHTML = '<div class="bx"><div class="tb" role="tablist"><button type="button" role="tab" aria-selected="true">Outside repairs</button><button type="button" class="x" data-x aria-label="Close">✕</button></div><div class="s4xo-body"></div></div>';
    app.appendChild(d); SH = d; draw(); LOG('s4xo_open', { tier: tierNow() });
    d.addEventListener('click', ev => { if (SH !== d) return; const t = ev.target;
      if (t === d || t.closest('[data-x]')) { closeSheet(); return; }
      const jb = t.closest('[data-xjob]'); if (jb && !jb.disabled) { JOB = jb.dataset.xjob; draw(); return; }
      const fx = t.closest('[data-xfix],[data-xbee]'); if (fx) { if (fx.disabled) return; fx.disabled = true; const bee = !!fx.dataset.xbee, id = fx.dataset.xfix || fx.dataset.xbee; let r = null;
        try { r = bee ? H().useVoucher(career(), id) : H().repair(career(), id, { tonight: tonightCost() }); } catch (e) { r = { ok: false }; }
        if (!r || !r.ok) { draw(); toast((r && r.why) || 'Not yet'); return; }
        persistSafe(); LOG('s4xo_repair', { job: id, price: r.charged || 0, bee }); const jn = (jobs().find(x => x.id === id) || {}).n || 'Fixed';
        paint({ fade: true }); refreshStrip(); JOB = null; draw();
        if (r.doneUp) { stamp(); toast(((window.TOPS_S4HOUSE && TOPS_S4HOUSE.STAGE) ? TOPS_S4HOUSE.STAGE[tierNow()] : 'The house') + ' · done up'); } else toast(jn + ' · done'); } }); }
  function toast(m) { try { if (window.TOPS_S4HOUSE && TOPS_S4HOUSE.toast) TOPS_S4HOUSE.toast(m); } catch (e) {} }
  function stamp() { const room = document.querySelector('#rbApp .s4hh-room'); if (!room) return; const d = document.createElement('div'); d.className = 's4hs-stamp'; d.setAttribute('role', 'status'); d.textContent = 'Done up'; room.appendChild(d); setTimeout(() => d.remove(), 2400); }
  function refreshStrip() { try { const e = document.querySelector('#rbApp .s4hh-strip .cond'), cd = H().condition(career()); if (e && cd) e.textContent = cd.total ? ' · ' + cd.word + ' ' + cd.done + '/' + cd.total : ''; } catch (x) {} }
  /* ---------- slice 2: outside customise in Engine's sheet ----------
     Engine's sheet already has the outside groups (GROUPS_EXT, slots ext_*) and opens them from the Outside view once outside items are
     drawn (extReady). Career makes them drawn: each outside catalogue item with Director's option is set as art; its tile gets Director's
     sprite (added to Engine's kit library under 'ext:<option>', pointing at s3/town/art/home/ext) or the paint colour; the catalogue rows
     carry them (TOPS_HOMECAT, wrapped). Tapping a tile previews it on the outside picture; buying uses Career's rules (Fix + buy, a new
     fence or path replaces the broken one). */
  const SPRITE = { door: 1, fence: 1, letterbox: 1, garden: 1, porch: 1, lights: 1, feature: 1 }, isSprite = o => SPRITE[o[0]] || (o[0] === 'path' && PATH_TEX[o[1]]);
  const optRgb = o => { for (const S of MAN) { if (o[0] === 'colour' && S.paints && S.paints[o[1]]) return S.paints[o[1]]; if (o[0] === 'path' && S.path_finishes && S.path_finishes[o[1]]) return S.path_finishes[o[1]]; } return null; };
  const thumb = o => o[0] === 'fence' ? 'fence_' + o[1] : o[0] === 'path' && PATH_TEX[o[1]] ? PATH_TEX[o[1]] : o[1];
  let WRAPPED = false;
  function enable() { const HI = I(); if (!HI || !HI.XKIT) return false;
    if (!WRAPPED) { try { const base = Object.getOwnPropertyDescriptor(window, 'TOPS_HOMECAT'), get = base && base.get; if (get) { Object.defineProperty(window, 'TOPS_HOMECAT', { configurable: true, get: () => get().map(r => { const o = HI.XKIT[r.id]; if (!o) return r; return Object.assign({}, r, isSprite(o) ? { kit: 'ext:' + thumb(o) } : { rgb: optRgb(o) }); }) }); WRAPPED = true; } } catch (e) {}
      try { HI.setArt(Object.keys(HI.XKIT)); } catch (e) {} }
    try { const K = window.TOPS_HSLOT && TOPS_HSLOT.kit && TOPS_HSLOT.kit(); if (K && K.lib && !K.lib['ext:door_red']) Object.values(HI.XKIT).forEach(o => { if (isSprite(o)) K.lib['ext:' + thumb(o)] = { file: '../ext/' + thumb(o) + '.webp', view: 'ext' }; }); } catch (e) {}
    return WRAPPED; }
  // the tile you're on previews on the picture (Engine's sheet draws the inside only); closing the sheet shows what you have
  let PREV = null;
  function onSheetClick() { setTimeout(() => { const sh = document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)'); if (!sh || !document.querySelector('#rbApp .s4hh-room.out')) return; enable();
      const t = sh.querySelector('.rw [data-it][aria-selected="true"]'), slot = (sh.querySelector('.sl [data-sl][aria-selected="true"]') || sh.querySelector('[data-gp][aria-selected="true"]') || {}).dataset;
      const HI = I(), id = t ? t.dataset.it || null : null, it = id && HI && HI.BY[id], sl = it ? it.slot : (slot && (slot.sl || null));
      PREV = t && sl && sl.indexOf('ext_') === 0 ? { slot: sl, id } : null; paint({ prev: PREV }); }, 0); }
  document.addEventListener('click', ev => { if (ev.target && ev.target.closest && ev.target.closest('#rbApp .s4hs-sh:not(.s4xo-sh)')) onSheetClick(); }, true);
  // the hub re-renders its own HTML: watch for the Outside view and paint it (cheap: the composite is cached by state)
  let MO = null, RAF = 0;
  function watch() { const app = document.getElementById('rbApp'); if (!app || MO) return; MO = new MutationObserver(() => { if (RAF) return; RAF = requestAnimationFrame(() => { RAF = 0; enable(); const room = document.querySelector('#rbApp .s4hh-room.out'); if (room && !room.querySelector('.s4hh-pl[data-ext]')) paint({ prev: PREV }); if (!room && SH) closeSheet();
      if (PREV && !document.querySelector('#rbApp .s4hs-sh:not(.s4xo-sh)')) { PREV = null; paint(); } }); }); MO.observe(app, { childList: true, subtree: true }); }
  /* the outside jobs go live with Director's exterior art (stages 1-4). Career registers it here, merged with whatever the hub registered
     (Engine's inside art): the inside jobs too, as Engine treats every inside job as drawn (Director's art or its placeholder), so a career
     started before the hub's kit loads still gets both views. Before any career is made: at boot. */
  let ARTED = false;
  function registerArt() { if (ARTED) return true; const HM = H(); if (!HM || !HM.setRepairArt || !HM.HOMES || !HM.REPAIRS) return false;
    const m = {}; MAN.forEach((S, t) => { const sid = HM.HOMES[t] && HM.HOMES[t].id; if (!sid) return; m[sid] = { classic: S.jobs.map(j => j.id).concat((HM.REPAIRS[sid] || []).filter(x => x[6] === 'inside').map(x => x[0])) }; });
    try { HM.setRepairArt(m, { merge: true }); ARTED = true; } catch (e) {} return ARTED; }
  registerArt();
  const boot = () => { registerArt(); watch(); enable(); if (!MO || !WRAPPED || !ARTED) setTimeout(boot, 800); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.TOPS_S4OUT = { render, picture, paint, open: openSheet, man, picks, fixedSet, MAN, enable, prev: () => PREV };
})();
