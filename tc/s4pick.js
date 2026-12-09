/* S4 Kauri Arms partner picker (Experience, doc 150). Behind the s4 flag. Optional: booking never waits on it (Tama plays by default).
   A row under the pairs line on the league night card ("Your partner: Tama · Change") opens a bottom sheet with the three locals.
   Strength is shown in words, never numbers. The lock and its refusal copy come from TOPS_FORMATS (choosePartner / partnerOptions); this file only draws. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return false; } })();
  if (!FLAG) return;
  const F = () => window.TOPS_FORMATS;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = n => String(n || '').replace(/ '.*?'/, '').split(/\s+/)[0];
  const full = n => String(n || '').replace(/ '.*?'/, '');
  const WORDS = { tama: 'Steady', shazza: 'Slow to score', gaz: 'Big swings' };
  const face = (name, avg) => { try { const L = typeof oppLookFor === 'function' ? oppLookFor({ oppName: name, oppKey: name, oppAvg: avg }) : null; return L && typeof V !== 'undefined' && V.portrait ? (u => u ? (/^\s*</.test(u) ? u : '<img alt="" src="' + esc(u) + '">') : '')(V.portrait(L, name, 0, 0)) : ''; } catch (e) { return ''; } };
  const circ = () => { try { return window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : (career() || {}).circuit; } catch (e) { return null; } };
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const state = c => { const f = F(); if (!f || !f.partnerOptions || !c) return null; const o = f.partnerOptions(c), pf = f.partnerFor(c); return { o, p: pf.partner, chosen: pf.chosen }; };

  /* the row under the pairs line (pairs nights at the Kauri Arms only) */
  function row(c, e) {
    try { const f = F(); if (!f || !e || e.id !== 'pub_night' || !f.isPairs(e, c && c.week)) return ''; const s = state(c); if (!s) return '';
      const n = first(s.p.name);
      return s.o.locked
        ? `<p class="s4pk-row lk"><span>Your partner: <b>${esc(n)}</b></span><em>Locked until week ${s.o.swapFrom}</em></p>`
        : `<p class="s4pk-row"><span>Your partner: <b>${esc(n)}</b></span><button type="button" class="s4pk-chg" data-s4pick="1">Change</button></p>`;
    } catch (x) { return ''; }
  }

  let el = null, sel = null;
  function close() { if (!el) return; const e = el; el = null; e.classList.add('out'); setTimeout(() => e.remove(), 240); }
  function card(p, on) {
    return `<button type="button" class="s4pk-c${on ? ' on' : ''}" data-id="${esc(p.id)}" aria-pressed="${on}">
      <i class="ph" data-nm="${esc(full(p.name))}" data-av="${p.avg}">${face(full(p.name), p.avg)}</i>
      <span class="tx"><b>${esc(first(p.name))}</b><span class="st">${esc(p.style)}</span>${WORDS[p.id] && WORDS[p.id].toLowerCase() !== String(p.style).toLowerCase() && String(p.line).toLowerCase().indexOf(WORDS[p.id].toLowerCase()) < 0 ? `<span class="wd">${esc(WORDS[p.id])}</span>` : ''}<span class="ln">${esc(p.line)}</span></span></button>`;
  }
  function draw() {
    const c = circ(), s = state(c); if (!el || !s) return;
    const cur = sel || s.p.id, nm = first((s.o.options.find(x => x.id === cur) || s.p).name), ro = s.o.locked;
    el.querySelector('.s4pk-in').innerHTML = `<div class="hd"><div class="gr"></div><h3>Pick your partner</h3>
      <p class="sub">You take turns throwing and share one score. Your pick stays for the 12-week league season.</p></div>
      <div class="cs">${s.o.options.map(p => card(p, p.id === cur)).join('')}${ro ? `<p class="lkd">Locked until week ${s.o.swapFrom}.</p>` : ''}</div>
      <div class="ft"><button type="button" class="s4pk-go" id="s4pkGo"${ro ? ' disabled' : ''}><b>Play with ${esc(nm)}</b></button>
      <button type="button" class="s4pk-no" id="s4pkNo">Not now</button><p class="msg" id="s4pkMsg" role="status"></p></div>`;
  }
  /* the 3D head renders a moment after the sheet opens: ask again until it is there (the same wait the versus card uses) */
  function fill(n) { if (!el) return; let miss = 0; el.querySelectorAll('.ph').forEach(h => { if (h.firstChild) return; const f = face(h.dataset.nm, +h.dataset.av); if (f) h.innerHTML = f; else miss++; }); if (miss && n < 24) setTimeout(() => fill(n + 1), 250); }
  function open() {
    const c = circ(), s = state(c); if (!s || el) return; sel = s.p.id;
    el = document.createElement('div'); el.className = 's4pk'; el.innerHTML = '<div class="bd"></div><div class="s4pk-in" role="dialog" aria-label="Pick your partner"></div>';
    document.body.appendChild(el); draw(); fill(0); LOG('s4_partner_open', { cur: s.p.id, locked: s.o.locked });
    el.addEventListener('click', ev => {
      const t = ev.target; if (t.classList && t.classList.contains('bd')) return close();
      if (t.closest('#s4pkNo')) return close();
      const cd = t.closest('.s4pk-c'); if (cd) { const st = state(circ()); if (st && st.o.locked) { const m = el.querySelector('#s4pkMsg'); if (m) m.textContent = cd.dataset.id === st.p.id ? '' : 'You can swap partners when the league season ends (week ' + st.o.swapFrom + ')'; return; } sel = cd.dataset.id; draw(); fill(0); return; }
      if (t.closest('#s4pkGo')) { const k = circ(), r = F().choosePartner(k, sel); const m = el.querySelector('#s4pkMsg');
        if (!r.ok) { if (m) m.textContent = r.why; return; }
        try { persist(); } catch (x) {} LOG('s4_partner_pick', { id: sel, until: r.until }); close();
        try { window.TC && TC.toast && TC.toast('Partner', first(r.partner.name) + ' is your partner', 'Until week ' + r.until + '.'); } catch (x) {}
        try { if (document.querySelector('#rbMain .s4pk-row') && window.TOPS_RB && TOPS_RB.open) TOPS_RB.open('circuit'); } catch (x) {} } });
  }
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-s4pick]'); if (b) { ev.preventDefault(); ev.stopPropagation(); open(); } }, true);
  window.TOPS_PICK = { row, open, close };
})();
