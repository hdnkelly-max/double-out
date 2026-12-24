/* TOPS LOOK · 60 MOMENTS (branch look-moments, 24 Dec): every payoff screen plays on one small stage system.
   THE STAGE  room picture (with its light layers when the venue has them) > beams > giant type > the player > trophy > dust and confetti > content.
              The type stands BEHIND the player, so the picture has real depth and still reads at arm's length.
   SCREENS    match result (won, lost, event won) · level up · promotion · card pack and card finish · message from an opponent.
   ART        rooms   s4/look/venues/<key>_card|walk|oche.webp + _a/_b light layers, else s3/img/v<n>.jpg
              people  window.TOPS_CASTART (branch look-cast) win / hero / bust, else the game's own render of the same figure (V.homeShot, V.heroShot)
              cups    s4/look/props/trophies/<event>.webp (branch look-props), else s4/home/trophies/tr_ev_<event>.webp
              rewards s4/look/moments/*.webp (blender/jobs/moments.py): shirts and flights are one neutral picture tinted here to the exact colour that was won
   RULES      presentation only: nothing here pays, saves or decides. Every beat ends on its own and on a tap. Reduced motion: the end picture, no particles, no sweep.
              One canvas pair, one frame loop, pooled pieces; it stops when the screen goes or nothing moves. */
(function () {
  if (!window.TOPS_LOOK) return;
  const S4 = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : !!(window.TOPS_S4FLAG || document.documentElement.classList.contains('s4')); if (!S4) return;
  const DE = document.documentElement, $id = id => document.getElementById(id), D = 's4/look/moments/';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const G = { S: () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } }, c: () => { try { return career(); } catch (e) { return null; } }, sv: () => { try { return save; } catch (e) { return {}; } }, V: () => { try { return V; } catch (e) { return null; } } };
  const clampT = t => Math.max(0, Math.min(6, t | 0));
  const KEYS = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'];
  const tierNow = () => { const s = G.S(), c = G.c(); try { const lv = s && s.s3 && s.s3.level; if (lv != null) return clampT(lv); } catch (e) {} try { if (c && c.circuit) return clampT(c.circuit.level); } catch (e) {} return clampT(c && c.tier); };

  /* ---------- pictures: the first of a list that loads (remembered, so a missing file is asked for once) ---------- */
  const SEEN = {};
  const load = u => SEEN[u] || (SEEN[u] = new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(u); i.onerror = () => no(u); i.src = u; }));
  const first = async list => { for (const u of list) { if (!u || !there(u)) continue; try { return await load(u); } catch (e) {} } return ''; };
  const ver = u => { const h = (window.TOPS_S3V || {})[u] || (window.TOPS_LV || {})[u.replace(/^s4\/look\//, '')] || (window.TOPS_LV || {})[u]; return h ? u + '?v=' + h : u; };
  /* the build lists every file under s4/look: a picture that is not in it is not asked for */
  const there = u => { const L = window.TOPS_LOOK_FILES; return !L || !/^s4\/look\//.test(u) || L.includes(u.slice(8).split('?')[0]); };
  /* a phone-shaped view first. The Palace is the Great Hall from the walkway (venues-c, palace_title), with its light in the picture */
  const roomURLs = t => { const k = 's4/look/venues/' + KEYS[t]; return (t === 6 ? [ver('s4/look/moments/hall.webp')] : []).concat([ver(k + '_walk.webp'), ver(k + '_card.webp'), ver('s3/img/v' + t + '.jpg')]); };
  const prop = (k, id, z) => { try { return (window.TOPS_PROPS && TOPS_PROPS.url(k, id, z)) || ''; } catch (e) { return ''; } };
  const cupURLs = id => [prop('trophies', 'ev_' + id), 's4/home/trophies/tr_ev_' + (({ matchplay: 'grand_slam', champ_inv: 'pl_playoffs' })[id] || id) + '.webp'].filter(Boolean);

  /* ---------- people ---------- */
  const CA = () => window.TOPS_CASTART || null, sv = () => G.sv() || {};
  const oppKey = (n, look) => { try { const C = CA(), k = C && C.keyFor ? C.keyFor(n, look || null) : null; return k || (window.TOPS_CASTPIN ? TOPS_CASTPIN.key(n, null) : null); } catch (e) { return null; } };
  const meKey = () => { try { return window.TOPS_TRME ? TOPS_TRME() : null; } catch (e) { return null; } };
  const cast = async (key, kind, look) => { const C = CA(); if (!C || !key || !C.has(key, kind)) return null; try { const u = await C.draw(key, kind, look || null); return u ? { url: u, cast: true, full: true } : null; } catch (e) { return null; } };
  /* pose: 'win' | 'gut' | 'hero'. Returns { url, full, cast } (full = head to feet) or null while the model is still landing */
  async function meShot(pose) {
    const s = sv(), c = G.c(), v = G.V(), k = meKey(), C = CA(), a = (pose === 'gut' && C && C.has(k, 'gut') && await cast(k, 'gut', s.look)) || await cast(k, pose === 'win' ? 'win' : 'hero', s.look); if (a) return a;
    if (!v) return null; const t = clampT(c && c.tier);
    try { if (v.homeShot && pose !== 'hero') { const r = v.homeShot(s.look, s.name || 'You', t, pose); if (r && r.url) return { url: r.url, full: true }; } } catch (e) {}
    try { const u = v.heroShot && v.heroShot(s.look, s.name || 'You', t, s.flight); if (u) return { url: u, full: false }; } catch (e) {} return null; }
  async function oppShot(name, look) {
    const a = await cast(oppKey(name, look), 'hero', null); if (a) return a;
    const v = G.V(), c = G.c(); try { const u = v && v.heroShot && v.heroShot(look, name, clampT(c && c.tier)); if (u) return { url: u, full: false }; } catch (e) {} return null; }
  /* read a studio still once: where the neck is (the narrowest row under the head) and where the raised left-hand fist is. Percent of the picture; null when it cannot tell */
  const READ = {}; function read(img, u) { if (READ[u] !== undefined) return READ[u]; let o = null; try { const W = 120, H = Math.round(W * img.naturalHeight / img.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, on = (i, j) => d[(j * W + i) * 4 + 3] > 120;
      /* the head: start from the widest opaque run in the top quarter of the figure, follow it down */
      let top = 0; const runAt = (j, cx) => { if (!on(cx, j)) return null; let a = cx, b = cx; while (a > 0 && on(a - 1, j)) a--; while (b < W - 1 && on(b + 1, j)) b++; return [a, b]; };
      let cx = -1; for (let j = 0; j < H && cx < 0; j++) { let best = 0, m = -1; for (let i = 0; i < W; i++) { const q = on(i, j) ? runAt(j, i) : null; if (q) { if (q[1] - q[0] > best) { best = q[1] - q[0]; m = (q[0] + q[1]) >> 1; } i = q[1]; } } if (best > 6) { cx = m; top = j; } }
      if (cx > 0) { let L = cx, R = cx, nk = -1, nw = 1e9, wide = 0; for (let j = top; j < top + H * .42; j++) { const q = runAt(j, cx); if (!q) break; const w = q[1] - q[0]; if (j < top + H * .16) { wide = Math.max(wide, w); L = Math.min(L, q[0]); R = Math.max(R, q[1]); cx = (q[0] + q[1]) >> 1; } else if (w < nw && w < wide * .85) { nw = w; nk = j; } }
        let fx = -1, fy = -1; const lim = L - 1; for (let j = top; j < H * .55 && fy < 0; j++) { let n = 0, sx = 0; for (let i = 0; i < lim; i++) if (on(i, j)) { n++; sx += i; } if (n > 2) { fy = j; } } if (fy >= 0) { let n = 0, sx = 0; for (let j = fy; j < fy + H * .05; j++) for (let i = 0; i < lim; i++) if (on(i, j)) { n++; sx += i; } fx = sx / n; }
        if (nk > top + H * .30) nk = -1;   /* long hair over the shoulders: no clean neck, so no bobble */ o = { neck: nk > 0 ? nk / H * 100 : null, cx: cx / W * 100, l: Math.max(0, (L - 1.5) / W * 100), r: Math.min(100, (R + 2.5) / W * 100), top: top / H * 100, fist: fy >= 0 && fy < (nk > 0 ? nk + H * .06 : H * .5) ? [fx / W * 100, fy / H * 100] : null }; } } catch (e) { o = null; } return (READ[u] = o); }
  /* a model that has not landed yet: ask again when the game says so (tops-avatars) and on a slow clock, for 12 s */
  function figure(box, get) { const inn = box.querySelector('.in'), im = inn.querySelectorAll('img.p'); let done = false, n = 0; const t0 = Date.now();
    const show = r => { const i0 = im[0]; box.classList.toggle('full', !!r.full); box.classList.toggle('bust', !r.full); box.classList.toggle('cast', !!r.cast); inn.style.aspectRatio = i0.naturalWidth + '/' + i0.naturalHeight; const q = r.full ? read(i0, r.url) : null;
      if (q && q.neck) { inn.style.setProperty('--nx', q.cx + '%'); inn.style.setProperty('--ny', q.neck + '%'); const h = `${q.l}% 0,${q.r}% 0,${q.r}% ${q.neck + .4}%,${q.l}% ${q.neck + .4}%`; im[1].style.clipPath = `polygon(${h})`; im[0].style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${q.l}% 0,${q.l}% ${q.neck}%,${q.r}% ${q.neck}%,${q.r}% 0,${q.l}% 0)`; box.classList.add('bob'); } else im[1].remove();
      if (q && q.fist) { inn.style.setProperty('--fx', q.fist[0] + '%'); inn.style.setProperty('--fy', q.fist[1] + '%'); } box.classList.toggle('grip', !!(q && q.fist)); box.classList.add('on');
      const st = box.closest('.mo-st'); if (st) st._head = () => { const a = inn.getBoundingClientRect(), b = st.getBoundingClientRect(), k = b.width / (st.offsetWidth || b.width) || 1, f = q || { l: 24, r: 76, top: 4, neck: 58 }; return [(a.left - b.left + a.width * f.l / 100) / k - 12, (a.top - b.top + a.height * f.top / 100) / k - 10, (a.left - b.left + a.width * f.r / 100) / k + 12, (a.top - b.top + a.height * (f.neck || f.top + 27) / 100) / k + 4]; }; };
    const go = async () => { if (done || !box.isConnected && n) return; n++; const r = await get(); if (done) return; if (r && r.url) { done = true; off(); im[0].onload = () => { try { show(r); } catch (e) { box.classList.add('on'); } }; im[1].src = r.url; im[0].src = r.url; } else if (Date.now() - t0 > 12000) off(); };
    const iv = setInterval(go, 450), off = () => { clearInterval(iv); document.removeEventListener('tops-avatars', go); }; document.addEventListener('tops-avatars', go); go(); }

  /* ---------- particles: dust in the beam, confetti at three depths, phone flashes in the crowd ---------- */
  const SPR = {}; const soft = (r, g, b) => { const k = r + ',' + g + ',' + b; if (SPR[k]) return SPR[k]; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, `rgba(${k},1)`); q.addColorStop(.35, `rgba(${k},.42)`); q.addColorStop(1, `rgba(${k},0)`); x.fillStyle = q; x.fillRect(0, 0, 32, 32); return (SPR[k] = c); };
  const COL = { win: [[226, 35, 42], [244, 240, 232], [150, 18, 24], [250, 250, 250]], gold: [[232, 184, 74], [255, 232, 168], [226, 35, 42], [244, 240, 232]] };
  function FX(st) {
    const mk = c => { const e = document.createElement('canvas'); e.className = 'mo-fx ' + c; e.setAttribute('aria-hidden', 'true'); return e; }, back = mk('bk'), front = mk('ft'); st.insertBefore(back, st.querySelector('.mo-fig,.nb')); st.appendChild(front);
    const gb = back.getContext('2d'), gf = front.getContext('2d'); let W = 0, H = 0, d = 1, raf = 0, last = 0, T = 0, HB = null, hbT = 0; const P = [], M = [], F = [];
    const size = () => { const r = st.getBoundingClientRect(); W = Math.round(r.width) || innerWidth; H = Math.round(r.height) || innerHeight; d = Math.min(1.5, devicePixelRatio || 1); [back, front].forEach(c => { c.width = W * d; c.height = H * d; }); };
    size();
    const dust = (n, warm) => { for (let i = 0; i < n; i++) M.push({ x: Math.random() * W, y: Math.random() * H * .8, z: .4 + Math.random() * .85, a: Math.random() * 6.28, s: .15 + Math.random() * .5, w: warm }); run(); };
    const confetti = (n, gold, o) => { o = o || {}; const C = gold ? COL.gold : COL.win; for (let i = 0; i < n; i++) { const L = i % 2, z = i % 17 === 0 ? 2 : i % 3 === 0 ? 0 : 1, a = o.rain ? 1.4 + Math.random() * .3 : L ? -(1.12 + Math.random() * .36) : -(3.14 - 1.12 - Math.random() * .36), sp = o.rain ? 40 + Math.random() * 60 : (640 + Math.random() * 620) * Math.sqrt(H / 844);
        P.push({ x: o.rain ? Math.random() * W : L ? -8 : W + 8, y: o.rain ? -20 - Math.random() * H * .5 : H * (.72 + Math.random() * .1), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z, r: Math.random() * 6.28, vr: (Math.random() - .5) * 9, f: Math.random() * 6.28, vf: 4 + Math.random() * 7, w: (z ? 5 : 3.5) + Math.random() * (z ? 6 : 3), h: (z ? 7 : 5) + Math.random() * (z ? 11 : 5), k: (Math.random() - .5) * 1.5, ribbon: Math.random() < .14, c: C[(Math.random() * C.length) | 0], t: -(o.delay || 0) - Math.random() * .18, life: 3.4 + Math.random() * 1.6 }); } run(); };
    const flashes = (n, y0, y1, span) => { for (let i = 0; i < n; i++) F.push({ x: Math.random() * W, y: H * (y0 + Math.random() * (y1 - y0)), t: -Math.random() * (span || 1.6), s: 5 + Math.random() * 13 }); run(); };
    function step(now) { raf = 0; if (!st.isConnected) { P.length = M.length = F.length = 0; return; } const dt = Math.min(.034, (now - (last || now)) / 1000); last = now; T += dt;
      [gb, gf].forEach(g => { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); }); if (P.length && now - hbT > 180) { hbT = now; try { HB = st._head ? st._head() : null; } catch (e) {} }
      gb.globalCompositeOperation = 'lighter';
      for (const m of M) { m.x += Math.sin(T * .3 + m.a) * 6 * dt; m.y -= m.s * 7 * dt; if (m.y < -6) { m.y = H * .8; m.x = Math.random() * W; } const k = .10 + .20 * (.5 + .5 * Math.sin(T * m.s * 2 + m.a)); const g = m.z > 1.3 ? gf : gb; if (g === gf) g.globalCompositeOperation = 'lighter'; g.globalAlpha = m.z > 1.3 ? k * .5 : k; const s = m.z > 1.3 ? m.z * 9 : m.z * 3; g.drawImage(soft.apply(0, m.w), m.x - s / 2, m.y - s / 2, s, s); }
      for (let i = F.length; i--;) { const f = F[i]; f.t += dt; if (f.t < 0) continue; if (f.t > .3) { F.splice(i, 1); continue; } gb.globalAlpha = f.t < .05 ? f.t / .05 : 1 - (f.t - .05) / .25; const s = f.s * 2.4; gb.drawImage(soft(235, 242, 255), f.x - s, f.y - s, s * 2, s * 2); gb.fillStyle = '#fff'; gb.fillRect(f.x - f.s * .9, f.y - .5, f.s * 1.8, 1); gb.fillRect(f.x - .5, f.y - f.s * .5, 1, f.s); }
      gb.globalCompositeOperation = gf.globalCompositeOperation = 'source-over';
      for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t < 0) continue; if (p.t > p.life || p.y > H + 40) { P.splice(i, 1); continue; }
        p.vy += 560 * dt; const dr = Math.pow(.18, dt); p.vx *= dr; p.vy = p.vy > 150 ? 150 + (p.vy - 150) * dr : p.vy * (p.vy < 0 ? Math.pow(.32, dt) : 1); p.x += (p.vx + Math.sin(p.t * 2.6 + p.f) * 34) * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += p.vf * dt;
        const inHead = HB && p.x > HB[0] && p.x < HB[2] && p.y > HB[1] && p.y < HB[3]; if (inHead && p.z === 2) continue; const g = p.z === 0 || inHead ? gb : gf, k = p.z === 0 ? .62 : p.z === 1 ? 1 : 2.3, c = Math.cos(p.f), l = .42 + .62 * Math.abs(c), hot = Math.abs(c) > .965 ? 70 : 0; g.globalAlpha = (p.t > p.life - .7 ? (p.life - p.t) / .7 : 1) * (p.z === 2 ? .34 : p.z === 0 ? .8 : 1);
        g.fillStyle = `rgb(${Math.min(255, p.c[0] * l + hot) | 0},${Math.min(255, p.c[1] * l + hot) | 0},${Math.min(255, p.c[2] * l + hot) | 0})`;
        if (p.z === 2) { const s = p.w * k * 1.5; g.drawImage(soft(p.c[0], p.c[1], p.c[2]), p.x - s, p.y - s * (.4 + .6 * Math.abs(c)), s * 2, s * 2 * (.4 + .6 * Math.abs(c))); continue; }   // the near ones are out of focus
        const cr = Math.cos(p.r) * d, sr = Math.sin(p.r) * d; const sk = p.k * Math.sin(p.f * .7), hh = Math.max(1, p.h * k * Math.abs(c)), w2 = p.w * k * (.35 + .65 * Math.abs(Math.cos(p.f * .43 + p.k * 3)));   /* it turns on two axes, so no two show the same shape */
        g.setTransform(cr, sr, -sr + cr * sk, cr + sr * sk, p.x * d, p.y * d); if (p.ribbon) { g.lineWidth = 2.4 * k; g.strokeStyle = g.fillStyle; g.beginPath(); for (let q = 0; q <= 8; q++) { const yy = (q / 8 - .5) * p.h * 2.6 * k, xx = Math.sin(q * .95 + p.f) * 5 * k; q ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } else { g.fillRect(-w2 / 2, -hh / 2, w2, hh); if (hh > 5) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-w2 / 2, hh * .12, w2, hh * .38); } } g.setTransform(d, 0, 0, d, 0, 0); }
      gb.globalAlpha = gf.globalAlpha = 1; if (P.length || M.length || F.length) run(); else last = 0; }
    const run = () => { if (!raf && !RM()) raf = requestAnimationFrame(step); };
    return { dust, confetti, flashes, size, count: () => P.length }; }

  /* ---------- numbers in milled metal (blender: digits). dg(180) steel, dg(15, 'b') brass; the text stays for a screen reader ---------- */
  const DW = [138, 96, 135, 136, 152, 136, 138, 136, 142, 138];
  const dg = (n, m) => `<span class="mo-dg d${String(n).length}" data-n="${esc(n)}">${String(n).split('').map(c => /\d/.test(c) ? `<i style="aspect-ratio:${DW[+c]}/298;background-image:url(s4/look/moments/dg/${m || 's'}${c}.webp)"></i>` : '').join('')}</span>`;

  /* ---------- the stage ---------- */
  const WARM = [[255, 206, 140], [255, 214, 160], [255, 232, 200], [255, 220, 200], [240, 255, 214], [226, 238, 255], [255, 226, 180]];
  // o: { tier, mood: 'win'|'loss'|'gold'|'msg', type: [left, right] | word, get: fn -> figure, cup: event id }
  function stage(host, o) {
    const t = clampT(o.tier), st = document.createElement('div'); st.className = `mo-st m-${o.mood} t${t}`; st.setAttribute('aria-hidden', 'true');
    const type = Array.isArray(o.type) ? `<div class="mo-type pair${String(o.type[0]).length + String(o.type[1]).length > 2 ? ' wide' : ''}">${dg(o.type[0])}${dg(o.type[1])}</div>` : o.type ? `<div class="mo-type num">${dg(o.type, o.mood === 'gold' ? 'b' : 's')}</div>` : '';
    st.innerHTML = `<div class="mo-rm"><i class="r0"></i><i class="ra"></i><i class="rb"></i></div><i class="mo-bm b1"></i><i class="mo-bm b2"></i>${type}<div class="mo-fig"><i class="sh"></i><div class="in">${o.cup ? '<div class="mo-cup"><i class="gl"></i><img alt=""><i class="sw"></i></div>' : ''}<img class="p" alt=""><img class="p hd" alt=""></div></div><i class="mo-vg"></i>`;
    host.prepend(st); const rm = st.querySelector('.mo-rm');
    first(roomURLs(t)).then(u => { if (!u) return; rm.style.setProperty('--r', `url("${u}")`); rm.classList.add('on'); if (!/s4\/look/.test(u)) rm.classList.add('old'); else ['a', 'b'].forEach(k => first([u.replace('.webp', `_${k}.webp`)]).then(x => { if (x) { rm.style.setProperty('--r' + k, `url("${x}")`); rm.classList.add('has-' + k); } })); });
    if (o.get) figure(st.querySelector('.mo-fig'), o.get);
    if (o.cup) first(cupURLs(o.cup)).then(u => { const c = st.querySelector('.mo-cup'); if (!u || !c) return; c.querySelector('img').src = u; c.style.setProperty('--c', `url("${u}")`); c.classList.add('on'); });
    const fx = FX(st); if (!RM()) fx.dust(o.mood === 'loss' ? 14 : 26, WARM[t]); st._fx = fx; requestAnimationFrame(() => requestAnimationFrame(() => st.classList.add('go')));
    return st; }
  const cue = (st, name, ms) => { st.classList.remove('c-' + name); void st.offsetWidth; st.classList.add('c-' + name); setTimeout(() => st.classList.remove('c-' + name), ms || 1600); };

  /* ---------- reward objects ---------- */
  const OBJ = { cash: 'cash', pick: 'cards', pack: 'cards', title: 'title', voucher: 'bee', cel: 'cel', job: 'bee', point: 'point', item: 'box' };
  const hex = h => /^#[0-9a-f]{6}$/i.test(h || '') ? h : '#8a8d94';
  /* near-black cloth keeps its folds: the tint never goes under a floor, the gloss layer does the rest */
  const cloth = h => { h = hex(h); const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return `rgb(${c.map(v => Math.round(14 + v * .945)).join(',')})`; };
  function art(r) { if (!r) return ''; const k = r.k;
    if (k === 'shirt' || (k === 'cos' && /shirt|outfit/i.test(r.n || ''))) return `<span class="ri mo-ob shirt" style="--t:${cloth(k === 'shirt' ? r.v : '#8f1219')}"><i></i></span>`;
    if (k === 'flight' || (k === 'cos' && /dart|flight/i.test(r.n || ''))) return `<span class="ri mo-ob darts" style="--t:${hex(k === 'flight' ? r.v : '#E8B84A')}"><i class="b"></i><i class="f"></i></span>`;
    if (k === 'title') return `<span class="ri mo-ob title"><i></i><b>${esc(String(r.v || r.n || '').replace(/^Title: /, ''))}</b></span>`;
    const o = OBJ[k] || (k === 'cos' ? 'cel' : ''); return o ? `<span class="ri mo-ob ${o}"><i></i></span>` : ''; }

  /* ================= 1. MATCH RESULT ================= */
  const st0 = { scr: null };
  const nm = x => (x && (x.disp || x.name)) || '';
  function evInfo(s) { try { const e = TOPS_CIRCUIT.eventOf(s.s3.id); return e || null; } catch (e) { return null; } }
  function result() {
    const app = $id('rbApp'); if (!app || !app.classList.contains('s4rs')) return; const sc = app.querySelector('#rbMain .s4rs-scr'), s = G.S(); if (!sc || sc.dataset.mo || !s || !s.p) return;
    const hero = sc.querySelector('.rbw-hero'); if (!hero) return; sc.dataset.mo = '1'; st0.scr = sc;
    const won = !!s.won, r = s.s3res || {}, e = s.s3 ? evInfo(s) : null, champ = won && r.done && r.fin === 'W' && !!e, big = champ && ((e.level | 0) >= 4 || e.id === 'worlds'), z = s.s4 && s.s4.sets, n = i => z ? ((z.won && z.won[i]) || 0) : ((s.p[i] && s.p[i].legs) || 0), t = tierNow(), opp = nm(s.p[1]) || 'your opponent';
    DE.classList.toggle('mo-loss', !won); sc.classList.add(champ ? 'mo-champ' : won ? 'mo-won' : 'mo-lost');
    const stg = stage(hero, { tier: t, mood: champ ? 'gold' : won ? 'win' : 'loss', type: champ ? null : [n(0), n(1)], get: () => meShot(won ? 'win' : 'gut'), cup: champ ? e.id : '' });
    const rn = s.s3 ? (window.TOPS_S3_ROUND ? TOPS_S3_ROUND(s.s3.round) : s.s3.round) : '';
    const head = champ ? 'Champion' : won ? `Beat ${opp}` : r.done && r.fin === 'F' ? 'Runner-up' : `Lost to ${opp}`;
    const sub = champ ? `${esc(e.n)}<br>Beat ${esc(opp)} ${n(0)}–${n(1)} in the final` : '';
    hero.querySelector('.rbw-lt').insertAdjacentHTML('beforeend', `<h1 class="mo-h${head.length > 18 ? ' long' : head.length > 13 ? ' mid' : ''}">${esc(head)}</h1>${sub ? `<p class="mo-sub">${sub}</p>` : ''}`);
    /* the opponent's average sits under yours: one glance, no second table */
    const a = sc.querySelector('.rbw-tiles .rbw-t'), av = s.p[1] && s.p[1].darts ? (s.p[1].pts / s.p[1].darts * 3).toFixed(1) : ''; if (a && av) a.insertAdjacentHTML('beforeend', `<em class="mo-vs">${esc(opp.length > 14 ? opp.split(' ').pop() : opp)} ${av}</em>`);
    xpBar(sc); const uc = sc.querySelector('#rbRUnl'), ic = uc && uc.querySelector('.s4rs-ic'); if (ic) { const o = unlockArt(uc); if (o) { ic.insertAdjacentHTML('beforeend', o); uc.classList.add('mo-obj'); } }
    open(sc, stg, { won, champ, big, tier: t, event: e, player: nm(s.p[0]) || sv().name || 'You', opponent: opp, score: `${n(0)}–${n(1)}`, hero }); }
  function unlockArt(uc) { try { const m = /Level (\d+)/.exec((uc.querySelector('small') || {}).textContent || ''), v = C3.V3(), L = m ? +m[1] : 0, u = (v.unl || []).filter(x => x.lv === L), name = ((uc.querySelector('b') || {}).textContent || '').toLowerCase(); const r = u.find(x => x.k === 'shirt' && name.includes('shirt')) || u.find(x => x.k === 'flight' && name.includes('flight')) || u[0] || C3.rewardAt(L); return art(r); } catch (e) { return ''; } }
  // the XP bar is drawn from the same numbers the cell already shows; a level gained fills to the end, then from nothing
  function xpBar(sc) { try { const rw = sc.querySelector('.rbw-rw'), b = rw && rw.querySelector('.rbw-bar em'), g = rw && rw.querySelector('.rbw-gain'), v = C3.V3(), need = C3.lvNeed(v.lv); if (!rw || !v || sc.querySelector('.mo-xp')) return; const p0 = b ? parseFloat(b.style.width) || 0 : 0, pn = Math.min(100, v.xp / need * 100);
      const el = document.createElement('div'); el.className = 'mo-xp'; el.innerHTML = `<span>Level ${v.lv}</span><i><u style="width:${pn}%"></u><s style="width:${p0}%"></s></i><span>${Math.max(0, Math.round(need - v.xp))} XP to ${v.lv + 1}</span>`; el.style.setProperty('--p0', p0 + '%'); el.style.setProperty('--p1', pn + '%'); rw.after(el); } catch (e) {} }
  /* THE LIVING MINIATURE. After a title the camera pulls back and up: the whole room is a handmade set on a walnut base, engraved. TOPS_DIORAMA.reveal (branch look-diorama) does it in 3D;
     a venue whose set is not in the game yet gets the plain ending: the cup on its engraved base. The result screen then keeps that as its picture. */
  const today = () => { try { return new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
  /* the walnut base with its engraved brass plate, and the prize standing on it. Nothing is shown until both pictures are there; a missing file shows nothing */
  function plinth(host, o) { const w = document.createElement('div'); w.className = 'mo-pl'; w.innerHTML = `<i class="wd"></i><div class="en"><b>${esc(o.a)}</b><small>${esc(o.b)}</small></div>`; host.appendChild(w); const en = w.querySelector('b'); en.style.setProperty('--fs', Math.max(12, Math.min(21, 21 * 21 / Math.max(21, String(o.a).length))).toFixed(1) + 'px');
    load(ver(D + 'plinth.webp')).then(() => { w.classList.add('has'); w.closest('.rbw-hero,.mo-set') && w.closest('.rbw-hero,.mo-set').classList.add('has-pl'); }, () => w.remove());
    if (o.cup) first(o.cup).then(u => { if (!u || !w.isConnected) return; const c = document.createElement('div'); c.className = 'cp'; c.style.setProperty('--c', `url("${u}")`); c.innerHTML = `<i class="cs"></i><img alt="" src="${u}"><i class="sw"></i>`; w.prepend(c); });
    return w; }
  function reveal(sc, stg, o, next) {
    let called = false; const go = () => { if (called) return; called = true; next(); };
    try { const R = window.TOPS_DIORAMA && TOPS_DIORAMA.reveal; if (R && !RM()) { const p = R({ host: o.hero, tier: o.tier, key: KEYS[o.tier], event: o.event.n, eventId: o.event.id, player: o.player, opponent: o.opponent, score: o.score, date: today(), look: sv().look, big: o.big, keep: true }); if (p && p.then) { sc.classList.add('mo-dio3'); p.then(go, () => { sc.classList.remove('mo-dio3'); o.hero.querySelectorAll('.dio').forEach(e => e.remove()); if (sc.isConnected) mini(sc, stg, o); setTimeout(go, called ? 0 : o.big ? 3600 : 2600); }); setTimeout(go, 14000); return; } } } catch (e) { sc.classList.remove('mo-dio3'); console.warn('look diorama', e); }
    mini(sc, stg, o); setTimeout(go, RM() ? 0 : o.big ? 3600 : 2600); }
  /* until that venue's set is in the game: the room falls dark and the cup is set down on its engraved base in front of him */
  function mini(sc, stg, o) { if (o.hero.querySelector('.mo-pl')) return; plinth(o.hero, { a: o.event.n, b: `${o.player} beat ${o.opponent} ${o.score} · ${today()}`, cup: cupURLs(o.event.id) }); requestAnimationFrame(() => requestAnimationFrame(() => sc.classList.add('mo-dio'))); try { typeof thump === 'function' && !RM() && setTimeout(() => { sc.isConnected && thump(52, .3, .35); }, 820); } catch (e) {} }

  /* the opening: the picture fills the screen for a beat, then the numbers rise. The money, NEW BEST and level chain waits for it by the same switch Big Stage uses (html.bs-hold).
     A title has two beats (the celebration, the miniature). A tap moves on one beat; every beat also ends by itself. */
  function open(sc, stg, o) {
    const cer = (() => { try { return performance.now() - TOPS_S4._last.started < 40000; } catch (e) { return false; } })();   /* he has just lifted the cup in the room (tc/s4.js): the poster beat is short */
    if (o.won && !RM()) { stg._fx.confetti(o.champ ? 150 : 46, o.champ); if (o.champ) { stg._fx.flashes(o.big ? 170 : 60, .05, .42, o.big ? 3.6 : 2.2); setTimeout(() => stg.isConnected && stg._fx.confetti(o.big ? 130 : 60, true, { rain: true }), 1100); } cue(stg, o.champ ? 'title' : 'win', o.champ ? 4200 : 1400); }
    if (DE.classList.contains('bs-hold') || RM() || !o.won) { if (o.champ) { mini(sc, stg, o); } sc.classList.add('mo-in'); return; }
    const beats = o.champ ? [n => setTimeout(n, cer ? 1700 : o.big ? 4200 : 3000), n => reveal(sc, stg, o, n)] : [n => setTimeout(n, 950)]; let i = -1, done = false, at = 0;
    sc.classList.add('mo-open'); DE.classList.add('mo-hold', 'bs-hold'); try { o.champ && typeof sfxCheer === 'function' && G.S() && G.S().tier && sfxCheer(true); } catch (e) {}
    const end = () => { if (done) return; done = true; clearInterval(iv); document.removeEventListener('pointerdown', tap, true); DE.classList.remove('mo-hold', 'bs-hold'); if (o.champ && !sc.classList.contains('mo-dio3')) mini(sc, stg, o); sc.classList.remove('mo-open'); sc.classList.add('mo-in'); };
    const next = () => { if (done) return; i++; at = performance.now(); if (i >= beats.length) return end(); const me = i; beats[i](() => { if (i === me) next(); }); };
    const tap = ev => { if (ev.target.closest && ev.target.closest('#rbRGo,#rbRKeep')) return end(); if (performance.now() - at > 250) next(); };
    const iv = setInterval(() => { if (!sc.isConnected || !$id('rbApp').classList.contains('rb-resmode')) end(); }, 120); document.addEventListener('pointerdown', tap, true); next(); }

  /* ================= 2. LEVEL UP (tc/s4lvup.js builds it and runs its clock; this puts it on the stage) ================= */
  function level(el, o) { const st = stage(el, { tier: tierNow(), mood: o.mile ? 'gold' : 'win', get: () => meShot('win') }); el.classList.add('mo-lv'); const num = el.querySelector('.lv-num'); if (num) { const w = document.createElement('div'); w.className = 'mo-type num'; st.insertBefore(w, st.querySelector('.mo-fx.bk')); const put = () => { w.innerHTML = dg(num.textContent, o.mile ? 'b' : 's'); }; put(); new MutationObserver(put).observe(num, { childList: true, characterData: true, subtree: true }); }
    const tl = el.querySelector('.lv-tiles'); if (tl) { const n = tl.children.length; tl.classList.add(n > 4 ? 'rail' : 'row'); } el._st = st; }
  function burst(el, mile) { const st = el._st; if (!st || RM()) return; st._fx.confetti(mile ? 130 : 60, mile); if (mile) setTimeout(() => st.isConnected && st._fx.confetti(50, true, { rain: true }), 900); st._fx.flashes(mile ? 40 : 14, .04, .4, 1.4); cue(st, mile ? 'title' : 'win', 2600); }
  /* the old first-ever level-up card (v11.js) showed a second level-up screen on top of this one: one moment per level-up */
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.id === 'lvFirst' && window.TOPS_S4LVUP) { n.style.display = 'none'; setTimeout(() => { try { n.click(); } catch (e) {} n.remove(); }, 0); } }).observe(document.body, { childList: true });

  /* ================= 3. PROMOTION (tc/s4set5.js + s4promo.js) ================= */
  /* the next venue is lowered on to its base like a new set (TOPS_DIORAMA.lower); without that set the room stands dark and its lights come up round him. A drop down a level keeps it quiet: no set, no particles */
  function promo(d) { if (!d || d.dataset.mo || !d.classList.contains('s5promo')) return; const box = d.querySelector('.s3-sbox'), lad = [...d.querySelectorAll('.lad>div')]; if (!box || !lad.length) return; d.dataset.mo = '1'; const to = Math.max(0, lad.findIndex(x => x.classList.contains('now'))), down = !/promot/i.test((d.querySelector('.tagp') || {}).textContent || '');
    const w = document.createElement('div'); w.className = 'mo-set'; box.prepend(w); const st = stage(w, { tier: to, mood: down ? 'loss' : to === 6 ? 'gold' : 'win', get: () => meShot(down ? 'hero' : 'win') }); d.classList.add(down ? 'mo-down' : 'mo-up'); const low = box.querySelector('.low'), fit = () => { if (!low || !w.isConnected) return; const h = low.getBoundingClientRect().top - box.getBoundingClientRect().top; if (h > 180) w.style.height = Math.round(h + 2) + 'px'; }; if (!down) { fit(); requestAnimationFrame(fit); try { document.fonts.ready.then(fit); new ResizeObserver(fit).observe(low); } catch (e) {} }   /* the picture ends where the words begin, on any phone */
    if (down) return; let v = '', bits = ''; try { v = (typeof TIERS !== 'undefined' && TIERS[to] && TIERS[to].venue) || ''; const h = (career().circuit.history || []).filter(Boolean), n = h.filter(x => x.level === to - 1 && x.fin === 'W').length; bits = h.length ? ` · ${h.length} event${h.length > 1 ? 's' : ''} played${n ? `, ${n} win${n > 1 ? 's' : ''} at the last level` : ''}` : ''; } catch (e) {}
    d.querySelectorAll('h1 br').forEach(b => b.replaceWith(' '));
    const plain = () => { if (!w.querySelector('.mo-pl')) plinth(w, { a: v || 'Level ' + (to + 1), b: `Level ${to + 1} of 7${bits}` }); };
    if (RM()) { plain(); d.classList.add('mo-land'); return; }
    const go = () => { if (d.dataset.moB) return; d.dataset.moB = 1; let p = null; try { p = window.TOPS_DIORAMA && TOPS_DIORAMA.lower && TOPS_DIORAMA.lower({ venue: KEYS[to], tier: to, title: v, line: `Level ${to + 1} of 7`, host: w }); } catch (e) {}
      if (p && p.then) { d.classList.add('mo-dio3'); p.catch(() => { d.classList.remove('mo-dio3'); w.querySelectorAll('.dio').forEach(e => e.remove()); if (d.isConnected) land(); }); } else land(); };
    const land = () => { plain(); d.classList.add('mo-land'); try { typeof thump === 'function' && setTimeout(() => thump(48, .34, .4), 700); } catch (e) {} setTimeout(() => { if (!st.isConnected) return; st._fx.confetti(to === 6 ? 120 : 60, to === 6); st._fx.flashes(to >= 3 ? 90 : 20, .04, .4, 2.4); cue(st, to === 6 ? 'title' : 'win', 3400); }, 760); };
    const mo = new MutationObserver(() => { if (d.classList.contains('s4pm-slam')) { mo.disconnect(); go(); } }); mo.observe(d, { attributes: true, attributeFilter: ['class'] }); setTimeout(go, 2600); }

  /* ================= 4. CARD PACK (tc/cards.js + s4rip.js) ================= */
  function pack(ov) { if (ov.dataset.mo) return; ov.dataset.mo = '1'; const st = stage(ov, { tier: tierNow(), mood: 'pack' }); st.querySelector('.mo-fig').remove();
    const n = (ov.querySelector('.tcpk__count') || {}).textContent || '', m = /of\s+(\d+)/.exec(n); ov.classList.toggle('mo-one', !m || +m[1] < 2);
    const dress = () => { const pk = ov.querySelector('.s4rip .pk'); if (!pk || pk.querySelector('.mo-pk')) return !!pk; const c = m ? +m[1] : 1; pk.insertAdjacentHTML('beforeend', `<i class="mo-pk in"></i><i class="mo-pk body"></i><i class="mo-pk top"></i><i class="mo-pk foil"></i>${c > 1 ? `<span class="mo-ct"><b>${c}</b> picks inside</span>` : ''}`); return true; };
    if (!dress()) { let k = 0; const iv = setInterval(() => { if (dress() || ++k > 20 || !ov.isConnected) clearInterval(iv); }, 50); }
    ov.addEventListener('click', ev => { if (ev.target.closest('.s4rip') && !RM()) { cue(st, 'win', 1500); } }, true);
    /* a rare pull gets the room: flashes for a rare, the lot for a legendary */
    new MutationObserver(() => { const b = ov.querySelector('.tc.is-hero.is-flipped'); if (!b || b.dataset.moR) return; b.dataset.moR = 1; const r = b.dataset.r; if (RM()) return; if (r === 'legendary') { st._fx.confetti(90, true, { delay: .5 }); st._fx.flashes(90, .04, .5, 2.2); cue(st, 'title', 3600); } else if (r === 'epic' || r === 'rare') { st._fx.flashes(r === 'epic' ? 36 : 12, .04, .5, 1.2); cue(st, 'win', 1600); } }).observe(ov, { subtree: true, attributes: true, attributeFilter: ['class'] }); }

  /* ================= THE BIG THROWS: a ton-plus out, the big fish (your 180 is look-hud's TOPS_180; tc/s4max.js keeps the queue, the sound and the clean-up) =================
     100 ms freeze · 250 ms push in 4% · 300 ms the number lands, in metal · 900 ms hold, the crowd's phones go off · 300 ms out. 1.85 s. Under the darts, never over them. */
  function big(d, o) { const k = o.kind; d.classList.add('mo-big', 'k-' + k); d.setAttribute('role', 'presentation');
    d.innerHTML = `<span class="vh">${esc([o.tag, o.n].concat((o.labels || []).slice(0, 3)).filter(Boolean).join(' '))}</span>${o.g && o.g.pad ? '<i class="mx-pf"></i>' : ''}<i class="hush"></i><i class="wash"></i><i class="fl"></i><div class="nb">${dg(o.n)}<i class="run"></i></div>${o.tag ? `<div class="tg" aria-hidden="true"><b>${esc(o.tag)}</b>${(o.labels || []).slice(0, 3).map(l => `<em>${esc(l)}</em>`).join('')}</div>` : ''}`;
    try { window.dispatchEvent(new CustomEvent('tops:lightcue', { detail: { cue: k === 'fish' ? 'fish' : 'out', at: 350, ms: 1200, freeze: 100, push: 250 } })); } catch (e) {}
    if (!RM()) { const sc = $id('scene'); if (sc && !window.TOPS_FEEL_PUMP) { sc.classList.add('mo-push'); setTimeout(() => sc.classList.remove('mo-push'), 1550); }
      setTimeout(() => { if (d.isConnected) { const f = FX(d); f.flashes(k === 'out' ? 24 : 70, .06, .46, 1.1); } }, 330); }
    return 1880; }

  /* ================= 5. A MESSAGE (#msg, showMsg) ================= */
  const ORG = /^(DPNZ|PDC|Entry desk|Travel|TOPS|Season|The )/i;
  function message() { const m = $id('msg'); if (!m || m.hidden) return; const from = ($id('msgFrom') || {}).textContent || ''; if (m.dataset.mo === from && m.querySelector('.mo-st')) return; m.dataset.mo = from; m.querySelectorAll('.mo-st').forEach(e => e.remove());
    let look = null; const phone = /^(jonno|kev)/i.test(from); try { if (typeof RIVAL !== 'undefined' && from === RIVAL.name) look = RIVAL.look; } catch (e) {} if (!look && !phone && window.TOPS_CASTPIN && TOPS_CASTPIN.key(from, null)) look = {};
    const w = from.split(/\s+/), rival = !!look, name = rival && w.length === 2 ? w : [from];
    const st = stage(m, { tier: tierNow(), mood: 'msg', get: rival ? () => oppShot(from, look) : null }); if (!rival) st.querySelector('.mo-fig').remove(); m.classList.toggle('mo-rival', rival);
    st.insertBefore(Object.assign(document.createElement('div'), { className: 'mo-nm n' + Math.max(...name.map(x => x.length)), innerHTML: name.map(x => `<b>${esc(x)}</b>`).join('') }), st.querySelector('.mo-fx.bk') || st.lastChild); }

  /* ---------- wiring ---------- */
  const app0 = () => { const a = $id('rbApp'), main = $id('rbMain'); if (!a || !main) return setTimeout(app0, 400); const go = () => { try { result(); } catch (e) { console.warn('look result', e); } }; new MutationObserver(go).observe(main, { childList: true }); new MutationObserver(go).observe(a, { attributes: true, attributeFilter: ['class'] }); go(); };
  app0();
  const kid = n => { if (n.nodeType !== 1) return; try { if (n.classList.contains('tcpk')) setTimeout(() => pack(n), 0); if (n.id === 's3Sheet') setTimeout(() => promo(n), 0); } catch (e) { console.warn('look moment', e); } };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(kid))).observe(document.body, { childList: true, subtree: true });
  const mw = () => { const m = $id('msg'); if (!m) return setTimeout(mw, 400); const go = () => { try { message(); } catch (e) { console.warn('look message', e); } }; new MutationObserver(go).observe(m, { attributes: true, attributeFilter: ['hidden'] }); const f = $id('msgFrom'); f && new MutationObserver(go).observe(f, { childList: true, characterData: true, subtree: true }); go(); };
  mw();
  window.TOPS_MO = { art, level, burst, big, dg, stage, cue, meShot, oppShot, result, promo, pack, message };
})();
