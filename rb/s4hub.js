/* S4 hub redesign (Experience's wip/s4/hub, ChatGPT 9.4), built in by Engine behind the S4 test flag (?s4=1, kept in tops_s4).
   Piece 1: the top bar, the tab bar at the bottom, and the Circuit tab (career card with the level ladder, event posters, Results).
   It keeps every rule, number and action of the menus it dresses: the Circuit's own HTML (rb/s3.js) is reshaped before it goes on the
   page, every button keeps its data-s3* attribute, and rb/s3.js's wire() hooks them up exactly as before. Flag off: nothing installs. */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  const UI = window.TOPS_S3UI; if (!FLAG || !UI) return;
  window.TOPS_S4FLAG = true;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const CI = () => window.TOPS_CIRCUIT, ST = () => { try { return window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; } catch (e) { return null; } };
  const SHORT = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tas', 'Tour Card', 'Palace'];
  const art = i => `assets/rb/tn_t${Math.max(0, Math.min(6, i | 0))}.jpg`;
  // the level accent, the same ladder as the match screen's score bug: Pub white, then bronze, red, silver, red, gold (Palace)
  const ACC = ['#f2f2f2', '#c98b4f', '#e1262d', '#c9ced6', '#e1262d', '#d7dbe2', '#e9c46a'];
  const PLAYS = (a, lv) => { try { return window.TOPS_OPP_SHIFT ? TOPS_OPP_SHIFT(a, lv, true) : a; } catch (e) { return a; } };
  const SVG = (d, extra) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra || ''}>${d}</svg>`;
  const ICON = {
    circuit: SVG('<path d="M4 20V14M9 20V10M14 20V6M19 20V3"/>'),
    money: SVG('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9v.01M17.5 15v.01"/>'),
    shop: SVG('<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    locker: SVG('<path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c-.6 1.6-2.2 2.6-4 2.6S8.6 4.6 8 3z"/>'),
    practice: SVG('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>'),
    lock: SVG('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    cup: SVG('<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.5 4M17 6h2.5a2.5 2.5 0 0 1-2.5 4M12 13v4M8.5 20h7"/>'),
    trophy: SVG('<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M12 13v4M8.5 20h7"/>')
  };

  /* ---------- the Circuit tab: reshape rb/s3.js's HTML (same data, same buttons) ---------- */
  function careerCard(c, C, old) {
    const L = C.LEVELS[c.level], have = c.pts[L.id] || 0, need = L.need, best = C.BEST_N[L.id];
    const nextN = C.LEVELS[c.level + 1] ? SHORT[c.level + 1] : null, pct = need ? Math.max(0, Math.min(1, have / need)) : 1;
    const acc = ACC[c.level] || '#f2f2f2';
    const steps = C.LEVELS.map((x, i) => { const h = 38 + Math.round((112 - 38) * i / 6), you = i === c.level, lk = i > c.level, pal = i === 6;
      return `<li class="s4h-st${you ? ' you' : ''}${lk ? ' lk' : ''}${i < c.level ? ' done' : ''}${pal ? ' pal' : ''}" style="--h:${h}px;--f:${you ? Math.round(pct * 100) : 0}%"><i style="background-image:url(${art(i)})">${you ? '<em>You</em>' : lk && !pal ? ICON.lock : pal ? ICON.cup : ''}</i><span>${esc(SHORT[i])}</span></li>`; }).join('');
    const extras = ['.s3-qs', '.s3-warn', '.s3-trchip'].map(s => { const e = old && old.querySelector(s); return e ? e.outerHTML : ''; }).join('');
    return `<section class="s4h-car" style="--acc:${acc}">
      <div class="s4h-carhd"><div><span class="s4h-k">Your career · ${c.level + 1} of 7</span><b class="s4h-lvn">${esc(SHORT[c.level] === 'Trans-Tas' ? 'Trans-Tasman' : L.n)}</b></div>
        ${need ? `<div class="s4h-pts"><span class="s4h-k">Points to ${esc(nextN || 'the top')}</span><b>${have}<small>/${need}</small></b><div class="s4h-bar"><i style="width:${Math.round(pct * 100)}%"></i></div></div>` : ''}</div>
      <p class="s4h-where">${esc(L.s)}</p>
      <ol class="s4h-lad" aria-label="The seven levels, you're on ${esc(L.n)}">${steps}</ol>
      <div class="s4h-rule"><b>${esc(L.up)}</b>${best && best < 50 ? `<span>Your best ${best === 6 ? 'six' : best} nights count.</span>` : '<span>Every result counts.</span>'}${extras}</div>
    </section>`;
  }
  const FMT = (e) => e.kind === 'groupko' ? `group of 4, then ${e.size / 2}-player knockout` : `${e.size} players`;
  // the recommended event: the cheapest you can afford this week, unless a move-up event is affordable and your form beats its field
  function recommend(c, C, cal) { const ok = cal.filter(e => e.canAfford && !e.invite); if (!ok.length) return null;
    let form = null; try { const f = window.TOPS_TOWN && TOPS_TOWN.form && TOPS_TOWN.form(); form = f && f.avg; } catch (e) {}
    const jump = ok.find(e => e.jump && form != null && form > PLAYS(C.LEVELS[e.level].avg + (e.field || 0), e.level)); if (jump) return jump.id;
    return ok.slice().sort((a, b) => a.cost - b.cost || a.size - b.size)[0].id; }
  function reason(c, C, e, rec, cal, form) {
    if (e.card) return 'Semi-final or better earns your Tour Card.';
    if (e.jump) return `Win it and you go straight to the ${esc(C.LEVELS[Math.min(6, c.level + 1)].n)}.`;
    const others = cal.filter(x => x.id !== e.id && !x.invite);
    if (e.id === rec) { const cheaper = others.every(x => e.cost <= x.cost), smaller = others.every(x => e.size <= x.size);
      const a = cheaper && smaller && others.length ? 'The cheaper night and a smaller field.' : cheaper && others.length ? 'The cheapest night this week.' : smaller && others.length ? 'The smaller field this week.' : 'Your best bet this week.';
      return a + (form == null ? ' Your first average comes tonight.' : ''); }
    const r = others.find(x => x.id === rec); if (r && e.size > r.size) return `A bigger field and ${money(C.prizeFor(e, 'W'))} to the winner.`;
    return e.invite ? 'An invitation: played at your level.' : '';
  }
  function posters(frag, c, C) {
    const arts = [...frag.querySelectorAll('article.s3-post')]; if (!arts.length) return;
    const cal = C.calendar(c); if (cal.length !== arts.length) return;   // a shape we don't know: leave the Circuit's own posters
    let form = null; try { const f = window.TOPS_TOWN && TOPS_TOWN.form && TOPS_TOWN.form(); form = f && f.avg; } catch (e) {}
    const rec = recommend(c, C, cal);
    arts.forEach((a, i) => { const e = cal[i], L = C.LEVELS[e.level], btn = a.querySelector('button'), win = C.prizeFor(e, 'W'), pts = C.pointsFor(e, 'W'), isRec = e.id === rec;
      const tags = [isRec ? '<span class="s4h-tag w">Recommended</span>' : '', e.jump ? '<span class="s4h-tag g">Win it to move up</span>' : '', e.card ? '<span class="s4h-tag g">Tour Card on the line</span>' : '', e.invite ? '<span class="s4h-tag">Invitation</span>' : ''].join('');
      const why = reason(c, C, e, rec, cal, form);
      const cells = e.card ? `<div><b>${e.funded && !e.cost ? 'Paid' : money(e.cost)}</b><span>Entry</span></div><div><b>SF+</b><span>Tour Card</span></div><div><b>Once</b><span>a year</span></div>`
        : `<div><b>${e.funded && !e.cost ? 'Paid' : money(e.cost)}</b><span>${e.travel ? 'Entry + travel' : 'Entry'}</span></div><div><b>${money(win)}</b><span>Winner</span></div><div><b>${pts ? '+' + pts : 'OOM'}</b><span>${pts ? 'Win pts' : 'Prize money'}</span></div>`;
      let b = '';
      if (btn) { btn.removeAttribute('class'); btn.className = isRec ? 's4h-book main' : btn.disabled ? 's4h-book off' : 's4h-book';
        btn.innerHTML = btn.disabled ? `<b>Need ${money(e.cost)}</b><small>you have ${money(c.bank)}</small>` : isRec ? `<b>Book it · ${e.funded && !e.cost ? 'trip paid' : money(e.cost)}</b><small>leaves ${money(c.bank - e.cost)}</small>` : `<b>Book · ${e.funded && !e.cost ? 'paid' : money(e.cost)}</b>`;
        b = btn.outerHTML; }
      const art0 = a.querySelector('.s3-part'), bg = art0 ? art0.getAttribute('style') : '';
      a.className = 's4h-post' + (isRec ? ' rec' : '');
      a.innerHTML = `<div class="s4h-pbg" style="${esc(bg)}"></div><div class="s4h-psh"></div><div class="s4h-pin">
        <div class="s4h-tags">${tags}</div><h3>${esc(e.n)}</h3>
        <span class="s4h-meta">${esc(FMT(e))} · best of ${L.legs} · field avg ${PLAYS(L.avg + (e.field || 0), e.invite ? c.level : e.level)}</span>
        ${why ? `<p class="s4h-why${e.jump || e.card ? ' g' : ''}">${why}</p>` : ''}
        <div class="s4h-row${isRec || !btn || btn.disabled ? ' full' : ''}"><div class="s4h-cells">${cells}</div>${isRec || !btn || btn.disabled ? '' : b}</div>${isRec || (btn && btn.disabled) ? b : ''}</div>`; });
  }
  function reshapeCircuit(html) {
    const C = CI(), c = ST(); if (!C || !c || !html) return html;
    const t = document.createElement('template'); t.innerHTML = html; const f = t.content;
    const lv = f.querySelector('.s3-lv'), prog = f.querySelector('.s3-prog');
    if (lv && prog) { const box = document.createElement('div'); box.innerHTML = careerCard(c, C, prog); lv.replaceWith(box.firstElementChild); prog.remove(); }
    const seg = f.querySelector('.rb-seg'), sh = f.querySelector('.rb-sh');
    if (seg) { const row = document.createElement('div'); row.className = 's4h-secrow'; const k = document.createElement('span'); k.className = 's4h-k';
      k.textContent = sh ? sh.textContent.trim() : ''; if (innerWidth < 380 && /pick one/i.test(k.textContent)) k.textContent = 'Pick an event'; if (sh && sh.parentNode) sh.remove(); seg.replaceWith(row); row.appendChild(k); row.appendChild(seg); }
    try { posters(f, c, C); } catch (e) { console.warn('s4 hub posters', e); }
    return t.innerHTML;
  }
  const _view = UI.view;
  UI.view = function (tab) { const h = _view.apply(this, arguments); if (tab !== 'circuit') return h; try { return reshapeCircuit(h); } catch (e) { console.warn('s4 hub', e); return h; } };

  /* ---------- the shell: top bar and the tab bar at the bottom (after every render: rb.js redraws the tabs each time) ---------- */
  function shell() { const a = $id('rbApp'); if (!a) return; a.classList.add('s4h');
    const c = ST(), C = CI(), sub = $id('s4hSub');
    if (c && C) { const t = `${SHORT[c.level] === 'Trans-Tas' ? 'Trans-Tasman' : C.LEVELS[c.level].n.split(' ')[0]} · Week ${c.week}`; if (sub) sub.textContent = t; else { const nm = $id('rbName'); if (nm) { const s = document.createElement('small'); s.id = 's4hSub'; s.textContent = t; nm.insertAdjacentElement('afterend', s); } } }
    const rg = $id('rbRing'); if (rg && !rg.querySelector('.s4h-ring')) { const lv = ((rg.textContent || '').match(/\d+/) || ['1'])[0], bar = rg.querySelector('.rb-lvb i'), p = bar ? Math.max(0, Math.min(100, parseFloat(bar.style.width) || 0)) : 0, C2 = 2 * Math.PI * 17;
      rg.innerHTML = `<span class="s4h-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="3"/><circle cx="20" cy="20" r="17" fill="none" stroke="var(--acc,#fff)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(C2 * p / 100).toFixed(1)} ${C2.toFixed(1)}" transform="rotate(-90 20 20)"/></svg><b>${lv}</b></span>`; rg.setAttribute('aria-label', 'Level ' + lv + ', ' + Math.round(p) + '% to the next'); }
    const b = $id('rbBank'); if (b && !b.querySelector('i')) b.insertAdjacentHTML('afterbegin', '<i aria-hidden="true"></i>');
    document.querySelectorAll('#rbTabs button[data-t]').forEach(x => { if (!x.querySelector('svg')) x.insertAdjacentHTML('afterbegin', ICON[x.dataset.t] || ''); });
    a.style.setProperty('--acc', ACC[c ? c.level : 0] || '#f2f2f2'); }
  const _wire = UI.wire;
  UI.wire = function () { const r = _wire.apply(this, arguments); try { shell(); } catch (e) { console.warn('s4 hub shell', e); } return r; };
  window.TOPS_S4HUB = { reshapeCircuit, shell, recommend };
})();
