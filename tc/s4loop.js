/* TOPS S4 · THE LOOP SLICE (proof, flag ?bench=1 or localStorage tops_bench=1). Hayden 10 Dec: the in-between should feel like playing.
   1. SETUP BENCH: barrel, shaft, flight, point from what you own; the three readouts are the REAL throwParams() for the setup on screen (it is
      evaluated against a throwaway match stub, then everything is put back). Grip position (front to rear) is a small, bounded VISUAL release
      angle: +/-0.04 rad on the 6 degree arrival slope in dartStuckDir/fly (game4.js, window.TOPS_GRIPD). It never reaches scoring, aim or throwParams.
   2. THROW 3: three practice darts in the existing scoring drill (no XP, no best, no season flag), then back to the bench with the result.
   Nothing here runs without the flag. No scoring, aim, throw-maths, economy or reward code is changed. */
(function () {
  'use strict';
  let on = false; try { on = /[?&]bench=1/.test(location.search) || localStorage.getItem('tops_bench') === '1'; if (/[?&]bench=1/.test(location.search)) localStorage.setItem('tops_bench', '1'); if (/[?&]bench=0/.test(location.search)) { localStorage.removeItem('tops_bench'); on = false; } } catch (e) {}
  if (!on && !/[?&]scene=1/.test(location.search)) { try { if (localStorage.getItem('tops_scene') !== '1') return; } catch (e) { return; } }
  window.TOPS_BENCH = 1;
  const GRIP_MAX = 0.04;
  const gripOf = () => { const g = (save && save.grip) || {}; return { pos: Math.max(0, Math.min(1, g.pos == null ? .5 : g.pos)), spread: g.spread || 'mid' }; };
  const applyGrip = () => { window.TOPS_GRIPD = (gripOf().pos - .5) * 2 * GRIP_MAX; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tick = setInterval(() => { try { if (typeof save !== 'undefined' && save) { applyGrip(); clearInterval(tick); } } catch (e) {} }, 400);

  /* ---- real params for any setup ---- */
  function params(b, sh, fl, pt) {
    const sv = { barrel: save.barrel, setup: save.setup }, sS = S;
    try {
      save.barrel = b.id; save.setup = { shaft: sh.id, flight: fl.id, point: pt.id };
      S = { done: true, practice: true, mp: null, barrel: b, aim: { x: 0, y: 0 }, cur: 0, adren: 0, dart: 1 };
      return throwParams();
    } catch (e) { return null; } finally { S = sS; save.barrel = sv.barrel; save.setup = sv.setup; }
  }
  const cur = () => { const sp = setupParts(); return [barrel(), sp.shaft, sp.fl, sp.pt]; };
  let range = null;
  function ranges() {
    if (range) return range; const r = { s0: [1e9, -1e9], A: [1e9, -1e9], P: [1e9, -1e9] };
    BARRELS.forEach(b => SHAFTS.forEach(sh => FSHAPES.forEach(fl => POINTS.forEach(pt => { const p = params(b, sh, fl, pt); if (!p) return; ['s0', 'A', 'P'].forEach(k => { r[k][0] = Math.min(r[k][0], p[k]); r[k][1] = Math.max(r[k][1], p[k]); }); }))));
    return (range = r);
  }
  const ownB = b => (save.owned || []).includes(b.id);
  const ownS = (k, id) => (save.ownedSetup || []).includes(k + ':' + id);
  const TABS = [['barrel', 'Barrel'], ['shaft', 'Shaft'], ['flight', 'Flight'], ['point', 'Point']];
  let tab = 'barrel', base = null, last = null, root = null;

  function lines(item, k) {
    if (k === 'barrel') return `${item.base.toFixed(1)} base · sway ${item.sway.toFixed(2)}`;
    if (k === 'shaft') return `${Math.round(item.len * 1000)} mm · sway ${item.sway >= 0 ? '+' : ''}${Math.round(item.sway * 100)}% · window ${item.tol >= 0 ? '+' : ''}${Math.round(item.tol * 100)}%`;
    if (k === 'flight') return `spread ${item.base >= 0 ? '+' : ''}${Math.round(item.base * 100)}% · window ${item.tol >= 0 ? '+' : ''}${Math.round(item.tol * 100)}%`;
    return `spread ${item.base >= 0 ? '+' : ''}${Math.round(item.base * 100)}%`;
  }
  function items() {
    if (tab === 'barrel') return BARRELS.map(b => ({ it: b, own: ownB(b), on: save.barrel === b.id, k: 'barrel' }));
    const L = tab === 'shaft' ? SHAFTS : tab === 'flight' ? FSHAPES : POINTS, sv = (save.setup || {})[tab];
    return L.map(x => ({ it: x, own: ownS(tab, x.id), on: sv === x.id, k: tab }));
  }
  function equip(o) {
    if (!o.own) { try { showShop(o.k === 'barrel' ? 'barrel' : o.k); } catch (e) {} close(); return; }
    if (o.k === 'barrel') save.barrel = o.it.id; else { save.setup = save.setup || {}; save.setup[o.k] = o.it.id; }
    try { persist(); } catch (e) {} draw();
  }
  const bar = (v, r, lowGood) => { const f = (v - r[0]) / Math.max(1e-6, r[1] - r[0]); return Math.round((lowGood ? 1 - f : f) * 100); };
  function arrow(d, lowGood) { if (Math.abs(d) < .05) return ''; const better = lowGood ? d < 0 : d > 0; return `<i class="${better ? 'up' : 'dn'}">${better ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}</i>`; }

  /* side view of the tip path, same formula as fly(): linear rise plus a sine arc whose height is solved from the arrival slope (0.105 rad + grip offset) */
  function arcSvg(pos) {
    const L = 2.37, W = 300, H = 56, pts = g => { const a = (.105 + g), A = Math.max(0, (L * Math.tan(a)) / Math.PI); let d = ''; for (let i = 0; i <= 24; i++) { const k = i / 24, y = Math.sin(k * Math.PI) * A; d += (i ? 'L' : 'M') + (k * W).toFixed(1) + ' ' + (H - 6 - y * 330).toFixed(1); } return d; };
    return `<svg class="s4b-arc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${pts(-GRIP_MAX)}" class="g"/><path d="${pts(GRIP_MAX)}" class="g"/><path d="${pts((pos - .5) * 2 * GRIP_MAX)}" class="c"/></svg>`;
  }
  /* Engine's kit effects lines (TOPS_KITFX, s4kit): one line, only for the selected part, trade-off wording as written. Absent when the kit flag is off. */
  function fxLine() {
    try {
      const F = window.TOPS_KITFX; if (!F || !window.TOPS_S4KIT) return '';
      const on = items().find(o => o.on); if (!on) return '';
      const t = on.k === 'barrel' ? F.barrel : (F[on.k] || {})[on.it.id];
      return typeof t === 'string' ? t : '';
    } catch (e) { return ''; }
  }
  /* the dead lower half: your real barrel large on a bench mat, shaft / flight / point as three icon rows */
  function showcase(img, sp) {
    try {
      const ic = {
        shaft: '<svg viewBox="0 0 24 24"><path d="M3 12h18M7 9v6M11 9v6M15 9v6"/></svg>',
        flight: '<svg viewBox="0 0 24 24"><path d="M4 12l8-7 8 7-8 7z"/></svg>',
        point: '<svg viewBox="0 0 24 24"><path d="M3 12h13l5-1v2l-5-1"/></svg>'
      };
      const F = window.TOPS_KITFX, kit = !!(F && window.TOPS_S4KIT), sv = save.setup || {};
      const nm = (L, id) => { const x = (L || []).find(y => y.id === id) || (L || [])[0]; return x ? x.n : ''; };
      const rows = [['Shaft', 'shaft', nm(SHAFTS, sv.shaft)], ['Flight', 'flight', nm(FSHAPES, sv.flight)], ['Point', 'point', nm(POINTS, sv.point)]].map(([t, k, n]) => {
        let ln = ''; try { const v = kit && F[k] ? F[k][sv[k]] : ''; ln = typeof v === 'string' ? v : ''; } catch (e) {}
        return `<li data-k="${k}">${ic[k]}<span><b>${esc(n)}</b>${ln ? `<small>${esc(ln)}</small>` : ''}</span><em>${t}</em></li>`;
      }).join('');
      return `<section class="s4b-show" aria-label="Your dart on the bench"><div class="s4b-mat"><img alt="" src="${img}"></div><ul>${rows}</ul></section>`;
    } catch (e) { return ''; }
  }
  function draw() {
    if (!root) return;
    const R = ranges(), p = params(...cur()), g = gripOf(); if (!p) return;
    if (!base) base = p;
    const sp = setupParts();
    let img = ''; try { img = V.dartShot(save.flight, Object.assign({ barrel: barrel() }, sp)); } catch (e) {}
    const rows = [['Spread', 's0', 'mm', true, 1, 'Your barrel, flight and point'], ['Drift', 'A', 'mm', true, 0, 'Set by your Control stat'], ['Timing window', 'P', 'ms', false, 1, 'Set by your Rhythm stat']];
    const cards = items().map((o, i) => `<button type="button" class="s4b-c${o.on ? ' on' : ''}${o.own ? '' : ' lock'}" data-i="${i}" aria-pressed="${o.on}"><b>${esc(o.it.n)}</b><small>${esc(lines(o.it, o.k))}</small><span>${o.on ? 'Equipped' : o.own ? 'Tap to equip' : '$' + o.it.price + ' · in the shop'}</span></button>`).join('');
    const gl = g.pos < .34 ? 'Front grip: flatter flight' : g.pos > .66 ? 'Rear grip: nose-down flight' : 'Middle grip: the standard 6° arrival';
    const TK = { shaft: 'shaft', flight: 'fl', point: 'pt' };
    const tile = o => { let im = ''; try { const o2 = Object.assign({ barrel: barrel() }, sp); if (o.k === 'barrel') o2.barrel = o.it; else o2[TK[o.k]] = o.it; im = V.dartShot(save.flight, o2); } catch (e) {} return im; };
    const tiles = items().map((o, i) => `<button type="button" class="s4b-t${o.on ? ' on' : ''}${o.own ? '' : ' lock'}${tab === 'barrel' ? '' : ' wide'}" data-i="${i}" aria-pressed="${o.on}" aria-label="${esc(o.it.n)}${o.own ? '' : ', $' + o.it.price + ' in the shop'}"><img alt="" src="${tile(o)}"><b>${esc(o.it.n)}</b>${o.on ? '<i class="eq">Equipped</i>' : ''}${o.own ? '' : `<em>$${o.it.price}</em>`}</button>`).join('');
    const gw = g.pos < .34 ? 'Front' : g.pos > .66 ? 'Rear' : 'Middle';
    root.innerHTML = `
    <header class="s4b-h"><button type="button" class="s4b-x" id="s4bX" aria-label="Back">‹</button><h2>Setup bench</h2></header>
    <div class="s4b-body">
      <section class="s4b-dart"><div class="s4b-img"><img alt="" src="${img}"><div class="s4b-track" id="s4bTrack"><i class="s4b-pt" style="left:${12 + g.pos * 76}%"></i><i class="s4b-pt d" style="left:${12 + Math.max(0, g.pos - .12) * 76}%"></i><i class="s4b-pt d" style="left:${12 + Math.min(1, g.pos + .12) * 76}%"></i></div></div>
        ${arcSvg(g.pos)}<p class="s4b-cap">Dashed: front and rear limits. Red: your grip.</p><p class="s4b-gl"><b>Grip</b> ${gw}</p>
        <div class="s4b-sp" role="group" aria-label="Grip position">${[['.12', 'Front', 'flatter flight'], ['.5', 'Middle', 'standard 6°'], ['.88', 'Rear', 'nose-down']].map(([v, n, h]) => `<button type="button" data-gp="${v}" aria-pressed="${gw === n}"><span>${n}</span><small>${h}</small></button>`).join('')}</div>
        ${last ? `<p class="s4b-l3" aria-label="Your last 3 darts"><small>Last 3</small>${last.map(d => `<span>${esc(d.l)}</span>`).join('')}</p>` : ''}</section>
      <section class="s4b-ro" aria-label="Readout"><span><b>${p.s0.toFixed(1)}</b>Spread mm</span><span><b>${p.A.toFixed(0)}</b>Drift mm</span><span><b>${p.P.toFixed(0)}</b>Window ms</span></section>
      <nav class="s4b-tabs" role="tablist">${TABS.map(([k, n]) => { let im = ''; try { const o2 = Object.assign({ barrel: barrel() }, sp); im = V.dartShot(save.flight, o2); } catch (e) {} return `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}"><i class="tl" data-k="${k}"><img alt="" src="${im}"></i><span>${n}</span></button>`; }).join('')}</nav>
      <div class="s4b-row" data-tab="${tab}">${tiles}</div>
      ${showcase(img, sp)}
      ${fxLine() ? `<p class="s4b-fx">${esc(fxLine())}</p>` : ''}
    </div>
    <footer class="s4b-f"><button type="button" class="s4b-go" id="s4bGo">Throw 3 darts</button></footer>`;
    root.querySelector('#s4bX').onclick = close;
    root.querySelector('#s4bGo').onclick = throw3;
    root.querySelectorAll('.s4b-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
    root.querySelectorAll('.s4b-c').forEach(b => b.onclick = () => equip(items()[+b.dataset.i]));
    root.querySelectorAll('.s4b-t').forEach(b => b.onclick = () => equip(items()[+b.dataset.i]));
    root.querySelectorAll('.s4b-sp button').forEach(b => b.onclick = () => { save.grip = Object.assign({ spread: 'mid' }, save.grip, { pos: +b.dataset.gp }); applyGrip(); try { persist(); } catch (e) {} draw(); });
    const tr = root.querySelector('#s4bTrack'); let drag = false;
    const mv = e => { const r = tr.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width * 100 - 12) / 76; save.grip = Object.assign({ spread: 'mid' }, save.grip, { pos: Math.max(0, Math.min(1, x)) }); applyGrip(); root.querySelectorAll('.s4b-pt').forEach((el, i) => { const gp = gripOf().pos; el.style.left = (12 + (i === 0 ? gp : i === 1 ? Math.max(0, gp - .12) : Math.min(1, gp + .12)) * 76) + '%'; }); const gl2 = root.querySelector('.s4b-gl'); const q = gripOf().pos; gl2.innerHTML = '<b>Grip</b> ' + (q < .34 ? 'Front' : q > .66 ? 'Rear' : 'Middle'); };
    tr.addEventListener('pointerdown', e => { drag = true; try { tr.setPointerCapture(e.pointerId); } catch (x) {} mv(e); });
    tr.addEventListener('pointermove', e => { if (drag) mv(e); });
    tr.addEventListener('pointerup', () => { drag = false; try { persist(); } catch (e) {} });
  }
  function open(res) {
    if (root) return; base = null; if (res) last = res;
    root = document.createElement('div'); root.id = 's4bench'; root.className = 's4b'; document.body.appendChild(root); draw();
    try { const c = career(); } catch (e) {}
  }
  function close() { if (root) { root.remove(); root = null; } }
  window.TOPS_BENCH_OPEN = open;

  function throw3() {
    try {
      close();
      startDrill('scoring');
      if (!S || !S.drill) return;
      S.drill.max = 3; S.drill.noXP = true; S.drill.rewarded = false; S.drill.bench = 1;
      const t = $('introStakes'); if (t) t.textContent = 'Three darts with this setup';
      drillBar();
    } catch (e) { open(); }
  }
  /* finish: skip the drill result screen (no best, no XP, no season flag), go back to the bench with what happened */
  try {
    const _ed = endDrill;
    endDrill = function () {
      if (S && S.drill && S.drill.bench) {
        const D = S.drill, res = D.darts.slice(0, 3).map(d => ({ l: d.l, v: d.v, tm: d.tm }));
        S.done = true; try { $('drillBar').hidden = true; } catch (e) {} S = null;
        try { showHub('play'); } catch (e) {}
        setTimeout(() => open(res), 60); return;
      }
      return _ed.apply(this, arguments);
    };
  } catch (e) {}


  /* ================= 2. POST-MATCH DEBRIEF (same flag). Reads the match the game already finished; changes nothing. ================= */

  /* scatter + insight from the engine's own S.log (x,y in mm from the bull, hit label, score, scoreBefore). Nothing recorded here, nothing invented. */
  function myDarts(p0) { try { return (S.log || []).filter(r => r.player === p0.name && isFinite(r.x) && isFinite(r.y)); } catch (e) { return []; } }
  function scatterSvg(ds, hi) {
    const R = 170, wires = []; for (let i = 0; i < 20; i++) { const a = (i * 18 - 9) * Math.PI / 180; wires.push(`<line x1="${(15.9 * Math.sin(a)).toFixed(1)}" y1="${(-15.9 * Math.cos(a)).toFixed(1)}" x2="${(R * Math.sin(a)).toFixed(1)}" y2="${(-R * Math.cos(a)).toFixed(1)}"/>`); }
    const dots = ds.map(r => { const miss = !(r.score > 0), on = hi && r.scoreBefore === hi * 2; const cx = Math.max(-205, Math.min(205, r.x)), cy = Math.max(-205, Math.min(205, r.y)); return miss ? `<circle class="m" cx="${cx}" cy="${cy}" r="${on ? 6 : 4.8}"/>` : `<circle class="h${on ? ' on' : ''}" cx="${cx}" cy="${cy}" r="${on ? 6 : 4.8}"/>`; }).join('');
    let nums = ''; try { for (let i = 0; i < 20; i++) { const c = (90 - i * 18) * Math.PI / 180; nums += `<text class="nm" x="${(191 * Math.cos(c)).toFixed(1)}" y="${(-191 * Math.sin(c) + 6).toFixed(1)}" text-anchor="middle">${ORDER[i]}</text>`; } } catch (e) {}
    let wedge = ''; try { if (hi) { const i = ORDER.indexOf(hi), c = (90 - i * 18) * Math.PI / 180, a0 = c - 9 * Math.PI / 180, a1 = c + 9 * Math.PI / 180, P = (r, a) => (r * Math.cos(a)).toFixed(1) + ' ' + (-r * Math.sin(a)).toFixed(1); wedge = `<path class="wd" d="M${P(162, a0)} A162 162 0 0 0 ${P(162, a1)} L${P(170, a1)} A170 170 0 0 1 ${P(170, a0)}Z"/>`; } } catch (e) {}
    return `<svg viewBox="-210 -210 420 420" role="img" aria-label="Where your darts landed"><circle r="170" class="bd"/><circle r="166" class="dr"/><circle r="103" class="tr"/><circle r="99" class="bd2"/><g class="wr">${wires.join('')}</g><circle r="15.9" class="ob"/><circle r="6.35" class="ib"/>${nums}${wedge}${dots}</svg>`;
  }
  function insight(ds) {
    const by = {}; ds.forEach(r => { const b = r.scoreBefore; if (b >= 2 && b <= 40 && b % 2 === 0) (by[b / 2] = by[b / 2] || []).push(r); });
    let best = 0; Object.keys(by).forEach(k => { if (!best || by[k].length > by[best].length) best = +k; });
    if (!best || by[best].length < 3) return null;
    const a = by[best], hit = a.filter(r => r.score === r.scoreBefore && /^D/i.test(String(r.hit))).length, out = a.filter(r => Math.hypot(r.x, r.y) > 170).length;
    return { d: best, n: a.length, hit, out, text: `${hit} of your ${a.length} darts at D${best} hit the double` + (out ? `, ${out} went outside the wire.` : '.') };
  }
  /* TOPS_DEBRIEF.data(): what the last debrief found (worst double and its counts); the hub's Practise pin reads it. Local to this phone, presentation only. */
  const DEBK = 'tops_lastdeb';
  const retInfo = () => { try { if (!/[?&]spret=1/.test(location.search)) return null; const CI = window.TOPS_CIRCUIT, c = career(), r = CI && CI.retainer && c && c.circuit ? CI.retainer(c.circuit) : null; return r && r.on && r.id && r.perWeek > 0 ? r : null; } catch (e) { return null; } };
  const RETREC = { amount: 0, at: 0 }; try { window.addEventListener('tops-retainer-paid', e => { const d = e && e.detail; if (d && d.amount > 0) { RETREC.amount = d.amount; RETREC.at = Date.now(); } }); } catch (e) {}
    const retPaid = () => { if (RETREC.amount > 0 && Date.now() - RETREC.at < 120000) { const a = RETREC.amount; RETREC.amount = 0; return a; } return 0; };
    const debData = () => { try { const o = JSON.parse(localStorage.getItem(DEBK) || 'null'); return o && o.d >= 1 && o.d <= 20 ? o : null; } catch (e) { return null; } };
  window.TOPS_DEBRIEF = { data: debData };
  const SIL = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="7"/><path d="M6 38c0-8 6-13 14-13s14 5 14 13z"/></svg>';
  const TRF = { DAVID: 1, LEE: 1, GENE: 1 };
  const money0 = v => '$' + Math.round(v || 0);
  function debrief() {
    try {
      if (document.getElementById('s4deb') || !S || S.practice) return;
      const p0 = S.p[0], p1 = S.p[1]; if (!p0 || !p1) return;
      const won = p0.legs > p1.legs, c = career();
      let xp = null; try { xp = window.C3 && C3.s3MatchXP ? C3.s3MatchXP() : null; } catch (e) {}
      const v3 = (() => { try { return C3.V3(); } catch (e) { return null; } })();
      const need = v3 ? C3.lvNeed(v3.lv) : 1, aft = xp ? xp.after : v3 ? { lv: v3.lv, xp: v3.xp } : null, bef = xp ? xp.before : aft;
      const up = xp && xp.ups && xp.ups.length ? 1 : 0;
      const fl = S.formLog || {}; let top = null; try { const A = TOPS_ST2_API; Object.keys(fl).forEach(id => { if (!top || fl[id] > fl[top]) top = id; }); if (top) { const st = A.STATS.find(x => x.id === top); top = { id: top, n: st ? st.n : top, gain: fl[top], size: 100 * (1 + (save.st2 ? save.st2.v[top] : 20) / 60), now: save.st2 ? save.st2.form[top] : 0 }; } } catch (e) { top = null; }
      const lit = (S.formLit || []).filter(x => x && x.up);
      const co = a => a.coAtt ? Math.round(a.coHit / a.coAtt * 100) + '%' : '–';
      const av = a => { try { return avg(a).toFixed(1); } catch (e) { return '–'; } };
      const oppTripo = !!TRF[String(p1.name || '').toUpperCase()];
      const initials = String(p1.disp || p1.name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
      const rows = [['3-dart average', av(p0), av(p1)], ['180s', p0.t180 || 0, p1.t180 || 0], ['Doubles hit', co(p0), co(p1)]];
      const ds = myDarts(p0), ins = insight(ds), canDrill = !!(c && !c.run && ins); try { if (ins) localStorage.setItem(DEBK, JSON.stringify({ d: ins.d, n: ins.n, hit: ins.hit, out: ins.out, t: Date.now() })); } catch (e) {}
      const nxt = c && c.next && c.next.oppName ? c.next.oppName : '';
      const d = document.createElement('div'); d.id = 's4deb'; d.className = 's4d' + (won ? '' : ' s4lost'); try { if (document.documentElement.classList.contains('s4scene')) { const mt = S.opts && S.opts.tier, e3 = mt == null && S.s3 && window.TOPS_CIRCUIT && TOPS_CIRCUIT.eventOf ? TOPS_CIRCUIT.eventOf(S.s3.id) : null, vt = Math.max(0, Math.min(6, ((mt != null ? mt : e3 && e3.level != null ? e3.level : S.s3 && S.s3.level) | 0))), pl = 's3/assets/venue/dbr_t' + vt + '.webp', h = (window.TOPS_S3V || {})[pl]; d.dataset.vt = vt; d.style.setProperty('--vp', 'url(' + pl + (h ? '?v=' + h : '') + ')'); } } catch (e) {}
      d.innerHTML = `
      <div class="s4d-body s4d-v3">
        <div class="s4d-hero"><h1 class="s4d-h ${won ? 'w' : 'l'}">${won ? 'Match won' : 'Match lost'}</h1><span class="s4d-big">${oppTripo ? `<span class="s4d-oa">${(() => { try { return portraitImg(p1.look, p1.name, ui.tier, '', won ? 'defeated' : 'celebrate'); } catch (e) { return ''; } })()}</span>` : `<span class="s4d-oa sil">${SIL}</span>`}${p0.legs}<i>–</i>${p1.legs}</span>${ins ? `<p class="s4d-in">${esc(ins.text)}</p>` : ''}${scatterSvg(ds, ins ? ins.d : 0)}<p class="s4d-lg"><i class="h"></i>Hit<i class="m"></i>Miss${ins ? `<i class="d"></i>D${ins.d}` : ""}</p></div>
        <div class="s4d-prize"><span class="s4d-wf"><img alt="" src="s3/town/art/home/s4char/${won ? 'B_pump' : 'B_waist'}.webp"></span><span class="s4d-me">${(() => { try { return portraitImg(save.look, save.name, ui.tier, '', won ? 'smile' : 'frown'); } catch (e) { return ''; } })()}</span><div class="s4d-pz"><b>${money0(S.earned)}</b><span>${[aft ? 'Level ' + aft.lv + (xp ? ' · +' + xp.xp + ' XP' : '') : '', won && p0.hf ? 'Out ' + p0.hf : ''].filter(Boolean).join(' · ')}</span>${(() => { const a = retPaid(); return a ? `<em class="s4d-rt">Plus ${money0(a)} sponsor retainer</em>` : ''; })()}</div></div>
        <div class="s4d-chips" hidden>
          <span class="ch cash"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1-1.6 2.5-1.6s2.5.6 2.5 1.6-1 1.4-2.5 1.7-2.5.7-2.5 1.7 1 1.6 2.5 1.6 2.5-.6 2.5-1.6"/></svg>${money0(S.earned)}</span>
          <span class="ch${up ? ' up' : ''}"><svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>${aft ? 'LV ' + aft.lv : ''}${xp ? ' · +' + xp.xp + ' XP' : ''}</span>
          ${top ? `<span class="ch"><svg viewBox="0 0 24 24"><path d="M4 18l5-6 4 3 7-9"/></svg>${esc(top.n)} +${lit.length ? '1' : Math.round(top.gain)}</span>` : ''}
          ${won && p0.hf ? `<span class="ch"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>Out ${p0.hf}</span>` : ''}
        </div>
        <button type="button" class="s4d-dt" id="s4dDt" aria-expanded="false">Details</button>
        <div class="s4d-det" hidden>
          <div class="s4d-sc"><div class="s4d-p"><span class="s4d-pt s4d-fr"><img alt="" src="s3/town/art/home/s4char/C_bust.webp"></span><b>${esc(p0.disp || p0.name)}</b></div>
            <div class="s4d-l"><em>${p0.legs}</em><i>–</i><em>${p1.legs}</em></div>
            <div class="s4d-p">${oppTripo ? `<span class="s4d-pt">${(() => { try { return portraitImg(p1.look, p1.name, ui.tier, '', won ? 'defeated' : 'celebrate'); } catch (e) { return ''; } })()}</span>` : `<span class="s4d-plate">${SIL}</span>`}<b>${esc(p1.disp || p1.name)}</b></div></div>
          <div class="s4d-st">${rows.map(([n, a2, b2]) => `<div><b>${a2}</b><span>${n}</span><b>${b2}</b></div>`).join('')}</div>
        </div>
      </div>
      <div class="s4d-f"><div class="s4d-bt">${canDrill ? `<button type="button" class="s4d-pr" id="s4dPr">Practise D${ins.d}</button>` : ''}<button type="button" class="s4d-go" id="s4dGo">Next match</button></div></div>`;
      document.body.appendChild(d);
      d.querySelector('#s4dGo').onclick = () => { d.remove(); const b = document.getElementById('btnResultNext'); if (b) b.click(); };
      d.querySelector('#s4dDt').onclick = e => { const dt = d.querySelector('.s4d-det'); dt.hidden = !dt.hidden; e.currentTarget.setAttribute('aria-expanded', String(!dt.hidden)); e.currentTarget.textContent = dt.hidden ? 'Details' : 'Hide details'; };
      const pr = d.querySelector('#s4dPr'); if (pr) pr.onclick = () => { d.remove(); const b = document.getElementById('btnResultNext'); if (b) b.click(); let n = 0; const t = setInterval(() => { n++; try { if (!S || S.done) { clearInterval(t); startDrill('doubles'); } } catch (e) {} if (n > 25) clearInterval(t); }, 300); };
    } catch (e) {}
  }
  try {
    const rs = document.getElementById('result');
    if (rs) new MutationObserver(() => { if (!rs.hidden) setTimeout(debrief, 50); else { const d = document.getElementById('s4deb'); if (d) d.remove(); } }).observe(rs, { attributes: true, attributeFilter: ['hidden'] });
    else document.addEventListener('DOMContentLoaded', () => { const r2 = document.getElementById('result'); if (r2) new MutationObserver(() => { if (!r2.hidden) setTimeout(debrief, 50); else { const d = document.getElementById('s4deb'); if (d) d.remove(); } }).observe(r2, { attributes: true, attributeFilter: ['hidden'] }); });
  } catch (e) {}


  /* ================= 3. SCENE AS MENU (hub test, flag ?scene=1): the room is the screen; objects are the buttons. ================= */
  let SCN = false; try { SCN = /[?&]scene=1/.test(location.search) || localStorage.getItem('tops_scene') === '1'; if (/[?&]scene=1/.test(location.search)) localStorage.setItem('tops_scene', '1'); if (/[?&]scene=0/.test(location.search)) { localStorage.removeItem('tops_scene'); SCN = false; } } catch (e) {}
  if (SCN) {
    document.documentElement.classList.add('s4scene');
    const WRENCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>';
    const BOARDIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>';
    const PIN = { board: [.409, .295], phone: [.262, .468], shelf: [.186, .53], cards: [.60, .14], bench: [.352, .55], prac: [.215, .79] };
    const snapNow = () => { try { const c = career(), v = C3.V3(), f = (save.st2 && save.st2.form) ? Object.keys(save.st2.form).reduce((t, k) => t + (save.st2.form[k] || 0), 0) : 0; return { bank: (c && c.bank) || 0, lv: v ? v.lv : 0, m: save.matches || 0, f: Math.round(f), t: Date.now() }; } catch (e) { return null; } };
    const saveSnap = () => { try { const n = snapNow(); if (n) localStorage.setItem('tops_s4snap', JSON.stringify(n)); } catch (e) {} };
    addEventListener('pagehide', saveSnap); document.addEventListener('visibilitychange', () => { if (document.hidden) saveSnap(); });
    window.TOPS_SNAPSAVE = saveSnap;
    const changed = () => { try { const o = JSON.parse(localStorage.getItem('tops_s4snap') || 'null'), n = snapNow(); if (!o || !n) return null; const it = [];
      if (n.bank !== o.bank) it.push([n.bank > o.bank ? 'Earned' : 'Spent', (n.bank > o.bank ? '+$' : '-$') + Math.abs(n.bank - o.bank), n.bank > o.bank ? 'up' : '']);
      if (n.lv > o.lv) it.push(['Level', o.lv + ' to ' + n.lv, 'gd']); if (n.m > o.m) it.push(['Matches', '+' + (n.m - o.m), '']); if (n.f > o.f) it.push(['Form', '+' + (n.f - o.f), '']);
      return it.length ? it.slice(0, 3) : null; } catch (e) { return null; } };
    const fix = () => {
      try {
        const hh = document.querySelector('#rbApp .s4hh'); if (!hh) return;
        const go = hh.querySelector('.s4hh-go'), board = hh.querySelector('.s4hh-board'), phone = hh.querySelector('.s4hh-phone'), stage = hh.querySelector('.s4hh-room.in .s4hh-stage');
        if (stage && hh.dataset.home === 'shed' && !stage.querySelector('.s4hh-fig')) { const cs = document.createElement('i'); cs.className = 's4hh-cs'; const f = document.createElement('img'); f.className = 's4hh-fig'; f.alt = ''; f.decoding = 'async'; f.src = 's3/town/art/home/s4char/A_full.webp'; stage.appendChild(cs); stage.appendChild(f); }
        const put = (m, k) => { if (m && PIN[k]) { m.style.left = (PIN[k][0] * 100) + '%'; m.style.top = (PIN[k][1] * 100) + '%'; m.dataset.ty = PIN[k][1]; } };
        if (board && !board.dataset.sc) {
          board.dataset.sc = '1';
          if (go) { board.dataset.hh = go.dataset.hh; const b = go.querySelector('b'); const tg = board.querySelector('.tg'); if (tg && b) tg.textContent = b.textContent; board.setAttribute('aria-label', b ? b.textContent : 'Play'); }
          board.classList.add('s4sc-play'); put(board, 'board');
        }
        { const cm = hh.querySelector('.s4hh-cards'), ht = hh.querySelector('.s4hh-hit[data-hh="cards"]'); if (cm && ht && !cm.dataset.cp) { const f = v => parseFloat(v) / 100, L = f(ht.style.left), T = f(ht.style.top), W = f(ht.style.width), H = f(ht.style.height); if (isFinite(L + T + W + H)) { cm.dataset.cp = '1'; cm.style.left = ((L + W / 2) * 100).toFixed(2) + '%'; cm.style.top = ((T + H / 2) * 100).toFixed(2) + '%'; cm.dataset.ty = (T + H / 2).toFixed(4); } }
          if (cm.dataset.cp && ht) { try { const R = hh.querySelector('.s4hh-room').getBoundingClientRect(), hr = ht.getBoundingClientRect(); cm.style.marginLeft = '0px'; const r = cm.getBoundingClientRect(); let tx = (Math.max(hr.left, R.left) + Math.min(hr.right, R.right)) / 2; tx = Math.min(tx, R.right - 8 - r.width / 2); const d = tx - (r.left + r.width / 2); cm.style.marginLeft = d.toFixed(1) + 'px'; } catch (e) {} } }
        { const rm = hh.querySelector('.s4hh-room'); if (rm) { const R = rm.getBoundingClientRect(), vw = Math.min(R.right, innerWidth), M = 12; hh.querySelectorAll('.s4hh-mk .tg').forEach(t => { t.style.setProperty('--tgx', '0px'); const r = t.getBoundingClientRect(); if (!r.width) return; let d = 0; if (r.right > vw - M) d = vw - M - r.right; else if (r.left < Math.max(R.left, 0) + M) d = Math.max(R.left, 0) + M - r.left; if (d) t.style.setProperty('--tgx', d.toFixed(1) + 'px'); }); } }
        if (phone && !phone.dataset.sc) { phone.dataset.sc = '1'; const tg = phone.querySelector('.tg'); if (tg) tg.textContent = 'Circuit'; phone.setAttribute('aria-label', 'Circuit and phone'); put(phone, 'phone'); }
        const sh = hh.querySelector('.s4hh-shelf'); if (sh && !sh.dataset.sc && stage) { sh.dataset.sc = '1'; sh.style.display = 'none'; const m = sh.cloneNode(true); m.className = 's4hh-mk s4hh-trp'; m.dataset.sc = '1'; m.style.cssText = 'left:' + PIN.shelf[0] * 100 + '%;top:' + PIN.shelf[1] * 100 + '%'; m.style.removeProperty('margin-left'); const tg = m.querySelector('.tg'); if (tg) tg.textContent = 'Trophies'; stage.appendChild(m); }
        const cr = hh.querySelector('.s4hh-cards'); if (cr && !cr.dataset.sc) { cr.dataset.sc = '1'; const ct = cr.querySelector('.tg'); if (ct) ct.textContent = 'Cards'; put(cr, 'cards'); }
        if (stage && !stage.querySelector('.s4hh-bench')) {
          const m = document.createElement('button'); m.type = 'button'; m.className = 's4hh-mk s4hh-bench'; m.dataset.hh = 'bench'; m.setAttribute('aria-label', 'Setup bench'); m.style.cssText = 'left:' + PIN.bench[0] * 100 + '%;top:' + PIN.bench[1] * 100 + '%;--gl:72px';
          m.innerHTML = '<span class="gl" aria-hidden="true"></span><span class="rg" aria-hidden="true">' + WRENCH + '</span><span class="tg" aria-hidden="true">Setup</span>';
          stage.appendChild(m);
        }
        { const dd = debData(), lab = dd ? 'Practise D' + dd.d : 'Practise doubles'; let pm = stage && stage.querySelector('.s4hh-prac');
          if (stage && !pm) { pm = document.createElement('button'); pm.type = 'button'; pm.className = 's4hh-mk s4hh-prac'; pm.dataset.hh = 'prac'; const pp = stage.clientHeight < 500 ? [.25, .7] : PIN.prac; pm.style.cssText = 'left:' + pp[0] * 100 + '%;top:' + pp[1] * 100 + '%;--gl:72px'; pm.dataset.ty = pp[1];
            pm.innerHTML = '<span class="gl" aria-hidden="true"></span><span class="rg" aria-hidden="true">' + BOARDIC + '</span><span class="tg" aria-hidden="true"></span>'; stage.appendChild(pm); }
          if (pm) { const t = pm.querySelector('.tg'); if (t && t.textContent !== lab) t.textContent = lab; pm.setAttribute('aria-label', dd ? lab + ': your worst double last match, ' + dd.hit + ' of ' + dd.n + ' darts hit' : lab); } }
        const tn = hh.querySelector('.s4hh-tn');
        if (tn && !tn.dataset.sc && go) { tn.dataset.sc = '1'; const sm = go.querySelector('small'), bb = go.querySelector('b'); const p = document.createElement('p'); p.className = 's4sc-hint'; p.textContent = (bb ? bb.textContent.replace('Play tonight', 'Tap the board to play') : '') + (sm ? ' · ' + sm.textContent : ''); tn.querySelector('.hd').appendChild(p); }
        if (tn && !hh.querySelector('.s4sc-ch')) { const it = changed(); if (it) { const d = document.createElement('div'); d.className = 's4sc-ch'; d.innerHTML = '<p>Since your last visit</p><div>' + it.map(([k, v, c]) => `<span title="${k} since your last visit"><b class="${c}"><small>${k}</small>${v}</b></span>`).join(''); tn.after(d); } }
        if (stage && tn) { try { const v3 = C3.V3(), need = C3.lvNeed(v3.lv), R = window.TOPS_LVREW, c0 = career(), tz = R && R.teaser ? R.teaser(v3.lv, c0 && c0.tier) : null, nx = tz && tz.next, pct = Math.max(0, Math.min(100, Math.round((v3.xp || 0) / (need || 1) * 100)));
          let xb = hh.querySelector('.s4sc-xp'); const k = [v3.lv, v3.xp, nx && nx.n].join('|');
          if (!xb || xb.dataset.k !== k) { if (xb) xb.remove(); xb = document.createElement('div'); xb.className = 's4sc-xp'; xb.dataset.k = k; xb.setAttribute('aria-label', 'Level ' + v3.lv + ', ' + (v3.xp || 0) + ' of ' + need + ' XP' + (nx ? ', next unlock ' + nx.n : ''));
            xb.innerHTML = '<div class="t"><b>Lv ' + v3.lv + '</b><i><u style="width:' + pct + '%"></u></i><span>' + (v3.xp || 0) + '/' + need + '</span></div>' + (nx ? '<small>Lv ' + nx.lv + ': ' + String(nx.n || '').replace(/[<>&]/g, '') + '</small>' : ''); const room = hh.querySelector('.s4hh-room'); (room || hh).appendChild(xb); } } catch (e) {} }
        { const F = window.TOPS_S4FEED; if (F && tn) { let fx = null, pn = null; try { const c = typeof career === 'function' ? career() : null; fx = F.fixtures(c); pn = F.pins(c); } catch (e) {}
          const money = n => '$' + Number(n || 0).toLocaleString('en-NZ'), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
          hh.classList.toggle('s4rt', !!retInfo()); let card = hh.querySelector('.s4sc-fx'); const ev = fx && fx.show ? (fx.live || (fx.board || []).find(x => x.id === fx.recommended) || (fx.board || [])[0]) : null;
          const key = (ev ? [ev.id, ev.opponent && ev.opponent.name, ev.opponent && ev.opponent.roundName].join('|') : 'q') + '|' + (retInfo() ? retInfo().perWeek : 0);
          if (!card || card.dataset.k !== key) { if (card) card.remove(); card = document.createElement('div'); card.className = 's4sc-fx'; card.dataset.k = key;
            if (ev) { const s = ev.stakes || {}, o = ev.opponent; card.innerHTML = '<div class="l"><p>' + (fx.live ? 'Tonight' : 'This week') + '</p><b>' + esc(ev.name) + '</b><small>' + (o ? 'v ' + esc(o.name) + ' · ' + esc(o.roundName) : esc(ev.venue && ev.venue.name) + (ev.format && ev.format.label ? ' · ' + esc(ev.format.label) : '')) + '</small>' + (retInfo() ? '<em><img alt="" src="s3/sponsors/' + retInfo().id + '.webp" onerror="this.remove()">Retainer ' + money(retInfo().perWeek) + ' on a win</em>' : '') + '</div><div class="r">' + '<span><small>Win</small><b>' + money(s.winnerPrize) + '</b></span><span><small>XP</small><b>+' + (s.xp && s.xp.ifWin || 0) + '</b></span>' + '</div>'; }
            else card.innerHTML = '<p>This week</p><b>' + esc((fx && fx.text) || 'Quiet week') + '</b>';
            const ch = hh.querySelector('.s4sc-ch'); (ch || tn).after(card); }
          if (pn) { const tg = hh.querySelector('.s4hh-trp .tg'); if (tg && pn.trophy && !pn.trophy.promo) { const t = String(pn.trophy.name || '').slice(0, 22); if (tg.textContent !== t) tg.textContent = t; }
            const bt = hh.querySelector('.s4hh-bench .tg'); if (bt && pn.darts) { const d = String(pn.darts.brand || (pn.darts.name || '').split(' ')[0] || 'Setup').slice(0, 12); const bm = hh.querySelector('.s4hh-bench'); if (bm && pn.darts.name) bm.setAttribute('aria-label', 'Setup bench: ' + pn.darts.name + (pn.darts.grams ? ' ' + pn.darts.grams + 'g' : '')); if (bt.textContent !== d) bt.textContent = d; } } } }
      } catch (e) {}
    };
    setInterval(fix, 600);
    window.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.s4hh-bench'); if (b) { saveSnap(); e.stopPropagation(); e.preventDefault(); open(); return; } const pr = e.target.closest && e.target.closest('.s4hh-prac'); if (pr) { e.stopPropagation(); e.preventDefault(); try { saveSnap(); startDrill('doubles'); } catch (x) {} } }, true);
  }

  /* entry points: a Setup bench button on the hub, and window.TOPS_BENCH_OPEN() */
  function entry() {
    try {
      const hub = document.getElementById('hub'); if (!hub || hub.hidden || document.getElementById('s4benchBtn')) return;
      const b = document.createElement('button'); b.type = 'button'; b.id = 's4benchBtn'; b.className = 's4b-entry'; b.textContent = 'Setup bench'; b.onclick = () => open();
      hub.appendChild(b);
    } catch (e) {}
  }
  setInterval(entry, 1200);
})();
