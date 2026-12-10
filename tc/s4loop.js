/* TOPS S4 · THE LOOP SLICE (proof, flag ?bench=1 or localStorage tops_bench=1). Hayden 10 Dec: the in-between should feel like playing.
   1. SETUP BENCH: barrel, shaft, flight, point from what you own; the three readouts are the REAL throwParams() for the setup on screen (it is
      evaluated against a throwaway match stub, then everything is put back). Grip position (front to rear) is a small, bounded VISUAL release
      angle: +/-0.04 rad on the 6 degree arrival slope in dartStuckDir/fly (game4.js, window.TOPS_GRIPD). It never reaches scoring, aim or throwParams.
   2. THROW 3: three practice darts in the existing scoring drill (no XP, no best, no season flag), then back to the bench with the result.
   Nothing here runs without the flag. No scoring, aim, throw-maths, economy or reward code is changed. */
(function () {
  'use strict';
  let on = false; try { on = /[?&]bench=1/.test(location.search) || localStorage.getItem('tops_bench') === '1'; if (/[?&]bench=1/.test(location.search)) localStorage.setItem('tops_bench', '1'); if (/[?&]bench=0/.test(location.search)) { localStorage.removeItem('tops_bench'); on = false; } } catch (e) {}
  if (!on) return;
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
  function draw() {
    if (!root) return;
    const R = ranges(), p = params(...cur()), g = gripOf(); if (!p) return;
    if (!base) base = p;
    const sp = setupParts();
    let img = ''; try { img = V.dartShot(save.flight, Object.assign({ barrel: barrel() }, sp)); } catch (e) {}
    const rows = [['Spread', 's0', 'mm', true, 1, 'Your barrel, flight and point'], ['Drift', 'A', 'mm', true, 0, 'Set by your Control stat'], ['Release window', 'P', 'ms', false, 1, 'Set by your Rhythm stat']];
    const cards = items().map((o, i) => `<button type="button" class="s4b-c${o.on ? ' on' : ''}${o.own ? '' : ' lock'}" data-i="${i}" aria-pressed="${o.on}"><b>${esc(o.it.n)}</b><small>${esc(lines(o.it, o.k))}</small><span>${o.on ? 'Equipped' : o.own ? 'Tap to equip' : '$' + o.it.price + ' · in the shop'}</span></button>`).join('');
    const gl = g.pos < .34 ? 'Front grip: flatter flight' : g.pos > .66 ? 'Rear grip: nose-down flight' : 'Middle grip: the standard 6° arrival';
    root.innerHTML = `
    <header class="s4b-h"><button type="button" class="s4b-x" id="s4bX" aria-label="Back">‹</button><h2>Setup bench</h2><span class="s4b-bank">$${(career() && career().bank) || 0}</span></header>
    <div class="s4b-body">
      <section class="s4b-dart"><div class="s4b-img"><img alt="" src="${img}"><div class="s4b-track" id="s4bTrack"><i class="s4b-pt" style="left:${12 + g.pos * 76}%"></i><i class="s4b-pt d" style="left:${12 + Math.max(0, g.pos - .12) * 76}%"></i><i class="s4b-pt d" style="left:${12 + Math.min(1, g.pos + .12) * 76}%"></i></div></div>
        ${arcSvg(g.pos)}<p class="s4b-gl"><b>Grip</b> ${gl}</p>
        <div class="s4b-sp" role="group" aria-label="Finger spread">${[['tight', 'Tight'], ['mid', 'Standard'], ['open', 'Open']].map(([k, n]) => `<button type="button" data-sp="${k}" aria-pressed="${g.spread === k}">${n}</button>`).join('')}</div></section>
      ${last ? `<section class="s4b-last"><b>Your last 3</b>${last.map(d => `<span><em>${esc(d.l)}</em>${d.tm ? Math.round(Math.abs(d.tm)) + ' ms' : ''}</span>`).join('')}<small>${last.reduce((a, d) => a + (d.v || 0), 0)} scored</small></section>` : ''}
      <section class="s4b-rd" aria-label="Readout">${rows.map(([n, k, u, lg, dp, why]) => { const fx = (R[k][1] - R[k][0]) < .05; return `<div class="s4b-r${fx ? ' fx' : ''}"><span>${n}</span><div class="s4b-b"><i style="width:${fx ? 50 : Math.max(4, bar(p[k], R[k], lg))}%"></i></div><b>${p[k].toFixed(dp)} ${u}</b>${fx ? '<span class="note">fixed</span>' : arrow(p[k] - base[k], lg)}<em>${fx ? why : ''}</em></div>`; }).join('')}<small>Tremor ${p.tr.toFixed(1)} mm · your level ${Math.round(p.L * 100)}%. Drift and spread get smaller as you improve.</small></section>
      <nav class="s4b-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</nav>
      <div class="s4b-row">${cards}</div>
    </div>
    <footer class="s4b-f"><button type="button" class="s4b-go" id="s4bGo">Throw 3 darts</button></footer>`;
    root.querySelector('#s4bX').onclick = close;
    root.querySelector('#s4bGo').onclick = throw3;
    root.querySelectorAll('.s4b-tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
    root.querySelectorAll('.s4b-c').forEach(b => b.onclick = () => equip(items()[+b.dataset.i]));
    root.querySelectorAll('.s4b-sp button').forEach(b => b.onclick = () => { save.grip = Object.assign({ pos: .5 }, save.grip, { spread: b.dataset.sp }); try { persist(); } catch (e) {} draw(); });
    const tr = root.querySelector('#s4bTrack'); let drag = false;
    const mv = e => { const r = tr.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width * 100 - 12) / 76; save.grip = Object.assign({ spread: 'mid' }, save.grip, { pos: Math.max(0, Math.min(1, x)) }); applyGrip(); root.querySelectorAll('.s4b-pt').forEach((el, i) => { const gp = gripOf().pos; el.style.left = (12 + (i === 0 ? gp : i === 1 ? Math.max(0, gp - .12) : Math.min(1, gp + .12)) * 76) + '%'; }); const gl2 = root.querySelector('.s4b-gl'); const q = gripOf().pos; gl2.innerHTML = '<b>Grip</b> ' + (q < .34 ? 'Front grip: flatter flight' : q > .66 ? 'Rear grip: nose-down flight' : 'Middle grip: the standard 6° arrival'); };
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
