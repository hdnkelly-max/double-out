/* S4 hub redesign (Experience's wip/s4/hub, ChatGPT 9.4), built in by Engine behind the S4 test flag (?s4=1, kept in tops_s4).
   Piece 1: the top bar, the tab bar at the bottom, and the Circuit tab (career card with the level ladder, event posters, Results).
   Piece 2: Money (the same numbers in the new skin) and Practice (rb.js's drill rows reshaped in place). Shop and Locker wait for kit looks-only.
   It keeps every rule, number and action of the menus it dresses: the Circuit's own HTML (rb/s3.js) is reshaped before it goes on the
   page, every button keeps its data-s3* attribute, and rb/s3.js's wire() hooks them up exactly as before. Flag off: nothing installs. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  const UI = window.TOPS_S3UI; if (!FLAG || !UI) return;
  window.TOPS_S4FLAG = true;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const CI = () => window.TOPS_CIRCUIT, ST = () => { try { return window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; } catch (e) { return null; } };
  const SHORT = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tas', 'Tour Card', 'Palace'];
  const art = i => (window.TOPS_NOTOY && TOPS_NOTOY.on()) ? TOPS_NOTOY.PLATE.ladder(i) : `assets/rb/tn_t${Math.max(0, Math.min(6, i | 0))}.jpg`;   /* s4notoy: people-free venue plates, not the toy back-view figure */
  // the level accent, the same ladder as the match screen's score bug: Pub white, then bronze, red, silver, red, gold (Palace)
  const ACC = ['#f2f2f2', '#c98b4f', '#e1262d', '#c9ced6', '#e1262d', '#d7dbe2', '#e9c46a'];
  const PLAYS = (a, lv) => { try { return window.TOPS_OPP_SHIFT ? TOPS_OPP_SHIFT(a, lv, true) : a; } catch (e) { return a; } };
  const SVG = (d, extra) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra || ''}>${d}</svg>`;
  const ICON = {
    circuit: SVG('<path d="M4 20V14M9 20V10M14 20V6M19 20V3"/>'),
    mate: SVG('<circle cx="9" cy="9" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="10" r="2.4"/><path d="M16 14.2c2.7-.3 4.5 1.5 4.5 4.3"/>'),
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
  // what kind of night it is, in one line: Killer and Cricket by their rules, pairs and sets by theirs, the rest by field and legs
  const META = (e, L, c) => { const f = e.format || {}; const pairs = (typeof TOPS_FORMATS !== 'undefined' && TOPS_FORMATS.isPairs) ? TOPS_FORMATS.isPairs(e, c && c.week) : !!f.pairs && f.pairs !== 'even';
    if (f.kind === 'killer') return `Killer · ${f.players || e.size} players · ${f.lives || 3} lives`;
    if (f.kind === 'cricket') return `Cricket · first to ${f.legs || 2} legs`;
    const lg = f.sets ? `first to ${f.sets} sets of ${f.legs} legs` : f.legs ? `first to ${f.legs} legs` : `best of ${L.legs}`;
    return `${pairs ? 'Pairs · ' : ''}${FMT(e)} · ${lg}`; };
  const FMT = (e) => e.kind === 'groupko' ? `group of 4, then ${e.size / 2}-player knockout` : `${e.size} players`;
  // the recommended event: the cheapest you can afford this week, unless a move-up event is affordable and your form beats its field
  function recommend(c, C, cal) { if (C.recommend) return C.recommend(c, cal);   // S5: one rule for Play, the hub and this screen (tc/circuit.js)
    const ok = cal.filter(e => e.canAfford && !e.invite); if (!ok.length) return null;
    let form = null; try { const f = window.TOPS_TOWN && TOPS_TOWN.form && TOPS_TOWN.form(); form = f && f.avg; } catch (e) {}
    const jump = ok.find(e => e.jump && form != null && form > PLAYS(C.LEVELS[e.level].avg + (e.field || 0), e.level)); if (jump) return jump.id;
    const big = ok.find(e => e.every >= 52 || e.span); if (big) return big.id;   // a big night (a Premier League night, a major) on this week leads it
    // a ranking night first (it earns points to move up); a novelty night (Killer, Cricket, no points) only when nothing else is affordable
    const rank = ok.filter(e => !e.noRank && C.pointsFor(e, 'W') > 0 && !(e.format && /killer|cricket/.test(e.format.kind)));
    return (rank.length ? rank : ok).slice().sort((a, b) => a.cost - b.cost || a.size - b.size)[0].id; }
  function reason(c, C, e, rec, cal, form) {
    if (e.card) { const bar = C.cardBar ? C.cardBar() : null; return bar ? `${bar.short.charAt(0).toUpperCase() + bar.short.slice(1)} or better earns your Tour Card.` : 'Semi-final or better earns your Tour Card.'; }   /* Q&D: S4 = the last 16 (Career's cardBar) */
    if (e.id === rec && (e.every >= 52 || e.span)) return e.span ? 'Premier League night: this week’s big night.' : 'This week’s big night. Once a year.';
    if (e.jump) return `Win it and you go straight to the ${esc(C.LEVELS[Math.min(6, c.level === 4 ? 6 : c.level + 1)].n.replace(/^The /, ''))}.`;
    const others = cal.filter(x => x.id !== e.id && !x.invite);
    { const f = e.field || 0, soft = others.some(x => (x.field || 0) >= f + 3), hard = others.some(x => (x.field || 0) <= f - 3), rich = others.every(x => e.purse > x.purse), seen = (c.history || []).some(h => h.id === e.id), dear = others.some(x => x.cost <= e.cost - 100), W = String(e.where || '').split(' · ').pop();
      const a = e.invite && e.funded ? 'Your place is paid for.' : soft && dear ? 'A long way to go, and a softer draw when you get there.' : soft ? 'The softer draw this week.' : hard && rich ? 'The big money, and everybody turns up for it.' : hard ? 'The tougher field this week.' : rich && others.length ? 'The bigger purse this week.' : c.level >= 2 && !seen && W ? `You have not played ${W} yet.` : others.length && others.every(x => e.cost <= x.cost) ? 'The cheap one.' : e.id === rec ? 'Your best bet this week.' : '';
      if (a) return a + (e.id === rec && form == null && !(c.history || []).length ? ' Your first average comes tonight.' : ''); }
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
      const cells = e.card ? `<div><b>${e.funded && !e.cost ? 'Paid' : money(e.cost)}</b><span>Entry</span></div><div><b>${C.cardBar ? (C.cardBar().round === 'L16' ? 'L16+' : 'SF+') : 'SF+'}</b><span>Tour Card</span></div><div><b>Once</b><span>a year</span></div>`
        : `<div><b>${e.funded && !e.cost ? 'Paid' : money(e.cost)}</b><span>${e.travel ? 'Entry + travel' : 'Entry'}</span></div><div><b>${money(win)}</b><span>Winner</span></div><div><b>${pts ? '+' + pts : e.noRank ? '–' : 'OOM'}</b><span>${pts ? 'Win pts' : e.noRank ? 'No points' : 'Ranking'}</span></div>`;
      let b = '';
      if (btn) { btn.removeAttribute('class'); btn.className = isRec ? 's4h-book main' : btn.disabled ? 's4h-book off' : 's4h-book';
        btn.innerHTML = btn.disabled ? `<b>Need ${money(e.cost)}</b><small>you have ${money(c.bank)}</small>` : isRec ? `<b>Book it · ${e.funded && !e.cost ? 'trip paid' : money(e.cost)}</b><small>leaves ${money(c.bank - e.cost)}</small>` : `<b>Book · ${e.funded && !e.cost ? 'paid' : money(e.cost)}</b>`;
        b = btn.outerHTML; }
      const art0 = a.querySelector('.s3-part'), bg = art0 ? art0.getAttribute('style') : '';
      a.className = 's4h-post' + (isRec ? ' rec' : '');
      a.innerHTML = `<div class="s4h-pbg" style="${esc(bg)}"></div><div class="s4h-psh"></div><div class="s4h-pin">
        <div class="s4h-tags">${tags}</div><h3>${esc(e.n)}</h3>
        <span class="s4h-meta">${esc(META(e, L, c))} · field avg ${PLAYS(L.avg + (e.field || 0), e.invite ? c.level : e.level)}</span>
        ${(() => { try { const pl = window.TOPS_FORMATS && TOPS_FORMATS.pairsLine && TOPS_FORMATS.pairsLine(c, e); return pl && e.id === 'pub_night' ? `<p class="s4h-pairs">${esc(pl)}</p>` + (window.TOPS_PICK ? TOPS_PICK.row(c, e) : '') : ''; } catch (x) { return ''; } })()}
        ${why ? `<p class="s4h-why${e.jump || e.card ? ' g' : ''}">${why}</p>` : ''}
        <div class="s4h-row${isRec || !btn || btn.disabled ? ' full' : ''}"><div class="s4h-cells">${cells}</div>${isRec || !btn || btn.disabled ? '' : b}</div>${isRec || (btn && btn.disabled) ? b : ''}</div>`; });
    // the recommended event goes first, so its Book button is on the first screen however many events the week has
    try { const sk = skipButton(c, C, cal), host = (arts.find(a => a.classList.contains('rec')) || arts[0]).querySelector('.s4h-pin'); if (sk && host) host.insertAdjacentHTML('beforeend', sk); } catch (e) { console.warn('s4 hub skip', e); }
    const r0 = arts.find(a => a.classList.contains('rec')); if (r0 && r0 !== arts[0] && arts[0].parentNode) arts[0].parentNode.insertBefore(r0, arts[0]);
  }
  /* ---------- the Palace's "Skip to {next big night}" (Experience wip/s4/palace-season; Career's skipPlan / skipTo own the rules) ----------
     At the top level, on a week with only routine tour events: one quiet button under the hero's Book, to the next big night (a Premier
     League night, the World Cup, the Grand Slam, the Worlds). The plan says if it can (else its reason shows on the disabled button) and
     what it passes; a skip that passes a big night or a play-off chance asks first, a routine-only one goes. Rest weeks only: nothing is
     booked, played or paid on the way (Career). */
  const BIGN = { pl_night: 'Premier League', wc_pairs: 'World Cup', grand_slam: 'Grand Slam', worlds: 'Worlds' };
  const SN = { pl_night: 'the next Premier League night', wc_pairs: 'the World Cup', grand_slam: 'the Grand Slam', worlds: 'the Worlds' };
  const sName = e => SN[e.id] || 'the ' + bigName(e);
  const isBig = e => e.every >= 52 || !!e.span, wk = w => (w - 1) % 52 + 1, bigName = e => BIGN[e.id] || String(e.n || '').split(' · ')[0];
  function skipTarget(c, C, cal) {
    if (!C.skipPlan || c.live || c.level !== C.LEVELS.length - 1 || (cal || C.calendar(c)).some(isBig)) return null;
    for (let w = c.week + 1; w <= c.week + 52; w++) { const x = C.calendar(Object.assign({}, c, { week: w })).find(isBig); if (x) return { e: x, plan: C.skipPlan(c, x.id) }; }
    return null;
  }
  const plural = (n, a) => n + ' ' + a + (n === 1 ? '' : 's');
  function missLine(m) { const b = []; if (m.premierLeague) b.push(plural(m.premierLeague, 'Premier League night')); (m.majors || []).forEach(x => b.push(bigName(x)));
    if (m.playoffs === 'qualified') b.push('your play-off place'); else if (m.playoffs === 'possible') b.push('the play-offs'); return b; }
  // Career's reason, shorter where it's the Worlds-budget guard (else as Career wrote it)
  const whyShort = w => { const m = /^Play on: the Worlds trip is (\$[\d,]+) and the tour budget is (\$[\d,]+)/.exec(w || ''); return m ? `Keep ${m[1]} for the Worlds trip. Your budget: ${m[2]}.` : (w || ''); };
  function skipButton(c, C, cal) {
    const t = skipTarget(c, C, cal); if (!t) return '';
    const p = t.plan, lab = `Skip to ${esc(bigName(t.e))}${p.to ? ' · week ' + wk(p.to) : ''}`;
    if (!p.ok) return `<button type="button" class="s4h-skip off" disabled aria-describedby="s4hSkipWhy"><b>${lab}</b><small id="s4hSkipWhy">${esc(whyShort(p.why))}</small></button>`;
    const ms = missLine(p.missed || {});
    return `<button type="button" class="s4h-skip" data-s4skip="${esc(t.e.id)}"><b>${lab}</b><small>${plural(p.weeks, 'rest week')}, nothing to pay${ms.length ? ' · passes ' + esc(ms.join(', ')) : ''}</small></button>`;
  }
  function skipToast(msg) { const app = document.getElementById('rbApp'); if (!app) return; const old = app.querySelector('.s4h-sktoast'); if (old) old.remove();
    const t = document.createElement('div'); t.className = 's4h-sktoast'; t.setAttribute('role', 'status'); t.textContent = msg; app.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2800); }
  function doSkip(id) {
    const C = CI(), c = ST(); if (!C || !c) return; const e = C.eventOf(id), r = C.skipTo(c, id);   // skipTo re-checks the plan at the tap
    if (!r.ok) skipToast(r.why || 'Can’t skip right now'); else { try { persist(); } catch (x) {} { const n = sName(e).replace(/^the next /, 'the '); skipToast(`Week ${wk(r.to)}. ${n[0].toUpperCase() + n.slice(1)} ${e.id === 'worlds' ? 'are' : 'is'} on.`); } }
    try { TOPS_RB.render(); } catch (x) {}
    if (r.ok) setTimeout(() => { try { const rp = document.querySelector('#rbMain .s4h-post.rec'); if (rp) rp.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } catch (x) {} }, 60);
  }
  function skipAsk(id, p) {
    const C = CI(), c = ST(), e = C.eventOf(id), app = document.getElementById('rbApp'); if (!app || !e) return;
    const rows = []; if (p.missed.premierLeague) rows.push([plural(p.missed.premierLeague, 'Premier League night'), 'played without you, no points']);
    (p.missed.majors || []).forEach(x => rows.push([String(x.n).split(' · ')[0], 'week ' + x.week]));
    if (p.missed.playoffs === 'qualified') rows.push(['Your play-off place', 'given up']); else if (p.missed.playoffs === 'possible') rows.push(['The play-offs', 'decided without you']);
    if (p.missed.routine) rows.push(['Tour weeks skipped', String(p.missed.routine)]); rows.push(['Cost', '$0']);
    const prevFocus = document.activeElement, d = document.createElement('div'); d.className = 's4h-skc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 's4hSkcH');
    d.innerHTML = `<div class="s4h-skbox"><span class="s4h-k">Skip ahead · week ${wk(c.week)} to ${wk(p.to)}</span><h3 id="s4hSkcH">Skip to ${esc(sName(e))}?</h3>
      <p>${p.warn ? `Rest until week ${wk(p.to)}.` : `Rest for ${plural(p.weeks, 'week')}.`} No events played or money spent.</p><span class="s4h-k">${p.warn ? 'You’ll miss' : 'The skip'}</span>
      <ul>${rows.map(r => `<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('')}</ul>
      <button type="button" class="s4h-skgo"><b>Skip to week ${wk(p.to)}</b></button><button type="button" class="s4h-skno">Stay in week ${wk(c.week)}</button></div>`;
    const close = () => { d.remove(); document.removeEventListener('keydown', key, true); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch (x) {} };
    const key = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } else if (ev.key === 'Tab') { const f = [...d.querySelectorAll('button')], i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
    d.addEventListener('click', ev => { if (ev.target === d) close(); });
    d.querySelector('.s4h-skno').onclick = close; d.querySelector('.s4h-skgo').onclick = () => { close(); doSkip(id); };
    app.appendChild(d); document.addEventListener('keydown', key, true); d.querySelector('.s4h-skno').focus();   // the safe choice has the focus: Enter never advances the season
  }
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('[data-s4skip]'); if (!b || b.disabled) return; ev.preventDefault(); ev.stopPropagation();
    const C = CI(), c = ST(); if (!C || !c) return; const p = C.skipPlan(c, b.dataset.s4skip);
    if (!p.ok) { skipToast(p.why || 'Can’t skip right now'); try { TOPS_RB.render(); } catch (x) {} return; }
    skipAsk(b.dataset.s4skip, p); }, true);   // every skip asks (ChatGPT: weeks are irreversible even when nothing big is missed)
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
  /* ---------- the Money tab (piece 2): the same numbers as rb/s3.js moneyTab(), in the new skin ---------- */
  const TICKET = SVG('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>');
  /* doc 133 pass 4: the same spendable() Customise uses, so the two screens agree by construction. Reserve = the larger of two cheapest trips and tonight's entry. */
  function spendBlock(c, next, avg) {
    try { const HI = window.TOPS_HOMEITEMS, HM = window.TOPS_HOME; if (!HI || !HI.spendable || !HM || !HM.reserveOf) return '';
      const sp = HI.spendable(window.career()); if (!sp) return ''; const r = HM.reserveOf(c, { tonight: next && next.cost ? next.cost : avg }), per = r.base / 2;
      const why = r.for === 'tonight' ? `Reserved for your next entry (${money(r.tonight)}).` : `Two ${money(per)} trips reserved for upcoming entries.`;
      return `<div class="s4h-sp"><span><small>Spendable</small><b>${money(sp.spend)}</b></span><span><small>Kept for entries</small><b>${money(sp.reserve)}</b></span></div><p class="s4h-spw">${why} Shop and room purchases leave it untouched.</p>`; } catch (e) { return ''; }
  }
  function moneyView() {
    const C = CI(), c = ST(); if (!C || !c) return null;
    const L = C.LEVELS[c.level], avg = L.events.reduce((t, e) => t + C.cost(e), 0) / L.events.length, run = avg ? c.bank / avg : 0, trips = Math.max(0, Math.floor(run));
    const hs = (c.history || []).slice().reverse().slice(0, 30), tin = hs.reduce((t, h) => t + (h.prize || 0), 0), tout = hs.reduce((t, h) => t + (h.cost || 0), 0);
    let next = null; try { const cal = C.calendar(c), r = recommend(c, C, cal); next = cal.find(e => e.id === r) || null; } catch (e) {}
    const tix = Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.min(10, trips) ? 'on' : ''}"></i>`).join('');
    const tiles = [[TICKET, 'Pay to play', 'Pay entry and travel when you book.'], [ICON.cup, 'Win it back', 'Prizes grow the further you go.'], [SVG('<path d="M12 20V5M6 11l6-6 6 6"/>'), 'Move up', 'Get a travel grant at each new level.']]
      .map(([ic, b, t]) => `<div class="s4h-mt">${ic}<b>${b}</b><span>${t}</span></div>`).join('');
    const rows = hs.map((h, i) => `<li${i > 2 ? ' class="more"' : ''}><i></i><span><b>${esc(h.n)}</b><small>Week ${h.week} · ${esc(C.FIN_NAME[h.fin])}</small></span><em class="neg">−${money(h.cost)}</em><em class="pos">${h.prize ? '+' + money(h.prize) : '$0'}</em></li>`).join('');
    const tgt = (() => { try { const t = window.TOPS_HOMEITEMS && TOPS_HOMEITEMS.target && TOPS_HOMEITEMS.target(window.career()); if (!t) return ''; const when = t.ready ? 'You can afford it now' : t.events ? 'About ' + t.events + ' event' + (t.events === 1 ? '' : 's') + ' away' : 'Win some events to get there';
      return `<section class="s4h-tgt" aria-label="Saving for ${esc(t.name)}"><span class="s4h-k">Saving for</span><b>${esc(t.name)}</b><div class="s4h-tbar" aria-hidden="true"><i style="width:${t.pct}%"></i></div><small>${money(t.spend)} of ${money(t.price)} \u00b7 ${when}</small></section>`; } catch (e) { return ''; } })();
    return tgt + `<section class="s4h-bank"><span class="s4h-k">Tour budget</span><b class="s4h-huge">${money(c.bank)}</b>${spendBlock(c, next, avg)}
      <span class="s4h-k s4h-tixk">Next entry</span>${(() => { const need = next && next.cost ? next.cost : avg, ok = c.bank >= need; return `<div class="s4h-aff${ok ? '' : ' short'}"><div class="s4h-afl" aria-hidden="true"><span>Your bank ${money(c.bank)}</span><span>${next ? esc(next.n) : 'Entry'} ${money(need)}</span></div><div class="s4h-affb" aria-hidden="true"><i style="width:${Math.max(4, Math.min(100, need ? c.bank / need * 100 : 100)).toFixed(0)}%"></i></div><span>${ok ? `Covers ${next ? esc(next.n) : 'a trip'} (${money(need)}) with ${money(c.bank - need)} left after entry` : `${money(need - c.bank)} short of ${next ? esc(next.n) : 'a trip'} (${money(need)})`}</span></div>`; })()}
      <div class="s4h-run"><span><b>${run < 1 ? 'Not enough for a trip' : `About ${trips} trip${trips === 1 ? '' : 's'}`}</b> at this level<i class="s4h-cv"> (costs vary)</i></span><span>Avg trip <b>${Math.abs(avg - Math.round(avg)) < .005 ? money(avg) : '$' + avg.toFixed(2)}</b></span></div>
      ${c.debt ? `<p class="s4h-debt">You owe ${money(c.debt)}. Half of each prize goes to it until it's clear.</p>` : ''}
      </section>
      <p class="s4h-mcap">Entry and travel are paid when you book. Prizes grow the further you go. Each new level pays a travel grant.</p>
      <section class="s4h-io"><div class="s4h-iohd"><span class="s4h-k">Money in &amp; out</span><span class="s4h-k">${hs.length ? `<em class="pos">+${money(tin)}</em> · <em class="neg">−${money(tout)}</em>` : `Week ${c.week}`}</span></div>
        <div class="s4h-net"><span><small>In</small><b class="pos">+${money(tin)}</b></span><span><small>Out</small><b class="neg">−${money(tout)}</b></span><span><small>Net</small><b class="${tin - tout < 0 ? 'neg' : 'pos'}">${tin - tout < 0 ? '−' : '+'}${money(Math.abs(tin - tout))}</b></span></div>
        ${rows ? `<ol class="s4h-tl">${rows}</ol>${hs.length > 3 ? `<button type="button" class="s4h-hist" data-s4hist aria-expanded="false">View all ${hs.length} transactions</button>` : ''}` : c.live ? `<div class="s4h-empty"><b>Event in progress</b><p>You're in ${esc((C.eventOf(c.live.id) || {}).n || 'an event')}. Its entry cost and winnings show here when it's done.</p></div>` : `<div class="s4h-empty"><b>No events yet</b><p>Your first event's entry cost and winnings show here.</p><button type="button" class="s4h-book" data-go="circuit"><b>Book on the Circuit</b></button></div>`}</section>`;
  }
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('[data-s4hist]'); if (!b) return; const ol = b.parentNode.querySelector('.s4h-tl'); if (!ol) return; const o = ol.classList.toggle('open'); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Show last 3' : 'View all ' + ol.children.length + ' transactions'; });
  const _view = UI.view;
  UI.view = function (tab) { const h = _view.apply(this, arguments);
    try { if (tab === 'circuit') return reshapeCircuit(h); if (tab === 'money') return moneyView() || h; } catch (e) { console.warn('s4 hub', e); }
    return h; };
  /* ---------- the Practice tab (piece 2): rb.js draws it; reshape its rows in place (their click handlers stay on the same buttons) ---------- */
  const DICON = { Finishing: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="12" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="3"/><path d="M20 8a12 12 0 0 1 11.3 8" fill="none" stroke="#e1262d" stroke-width="3" stroke-linecap="round"/></svg>',
    Scoring: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="12" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/><path d="M20 9l3 5h-6z" fill="#fff"/><circle cx="20" cy="22" r="2" fill="rgba(255,255,255,.5)"/></svg>',
    Consistency: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 21h8l3-6 4 12 3-6h10" fill="none" stroke="#e9c46a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  const PLAY = '<span class="s4h-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 7l8 5-8 5z" fill="currentColor"/></svg></span>';
  function practice() { const scr = document.querySelector('#rbMain .rb-scr'); if (!scr) return; const rows = [...scr.querySelectorAll('button.rb-row[data-drill]')]; if (!rows.length || scr.dataset.s4h) return; scr.dataset.s4h = '1';
    const hero = scr.querySelector('.rb-hero'); if (hero) { hero.classList.add('s4h-dhero'); const k = hero.querySelector('.rb-kick'); if (k) k.remove(); hero.querySelectorAll('.rb-chips span').forEach(x => { if (/earns XP/i.test(x.textContent)) x.textContent = 'One drill earns XP this week'; }); }
    const darts = rows.map(b => (b.querySelector('small') || {}).textContent || '').map(t => (t.match(/(\d+) darts/) || [])[1]).filter(Boolean);
    if (darts.length === rows.length && darts.every(d => d === darts[0])) { const k = document.createElement('span'); k.className = 's4h-k s4h-sec'; k.textContent = darts[0] + ' darts each'; rows[0].before(k); }
    const xp = !!(hero && /earns XP/i.test(hero.textContent));
    rows.forEach((b, i) => { const sm = b.querySelector('small'), kick = sm ? sm.textContent.split('·')[0].trim() : '', n = (b.querySelector('.rb-t2') || {}).textContent || '', line = (b.querySelector('.rb-sub') || {}).textContent || '',
        chips = b.querySelector('.rb-chips'), best = chips ? [...chips.children].map(x => x.textContent.trim()).join(' · ') : '';
      b.className = 's4h-drill' + (xp && i === 0 ? ' xp' : ''); b.innerHTML = `<span class="s4h-dic">${DICON[kick] || DICON.Finishing}</span><span class="s4h-dtx"><span class="s4h-k">${esc(kick)}${xp && i === 0 ? '<i class="s4h-xpk">Earns XP</i>' : ''}</span><b>${esc(n)}</b><span>${esc(line.replace(/^\d+ darts\.\s*/, ''))}</span>${best ? `<em>${esc(best)}</em>` : ''}</span>${PLAY}`; }); }

  /* ---------- Shop and Locker (piece 3): rb.js draws them; reshape in place, every button keeps its own handler ----------
     Kit is looks only (Career, item 9: TOPS_KIT_NEUTRAL), so the copy says so; the words only change when that rule is on. */
  const neutral = () => !!window.TOPS_KIT_NEUTRAL;
  function shopShape() { const scr = document.querySelector('#rbMain .rb-scr'), th = scr && scr.querySelector('#rbThumbs'); if (!th || scr.dataset.s4h) return; scr.dataset.s4h = '1';
    const hero = [...scr.children].find(e => e.classList.contains('rb-card') && e.querySelector('.rb-big')); if (hero) { hero.classList.add('s4h-shero'); const ch = hero.querySelector('.rb-chips'); if (ch) ch.classList.add('s4h-stag'); }
    const grid = th.closest('.rb-card'); if (grid) { grid.classList.add('s4h-dcard'); const h = grid.querySelector('.rb-sh h3'); if (h) h.textContent = 'All darts'; }
    th.classList.add('s4h-dgrid');
    th.querySelectorAll('.rb-th[data-bid]').forEach(bt => { const x = (typeof BARRELS !== 'undefined' ? BARRELS : []).find(d => d.id === bt.dataset.bid); if (!x || bt.querySelector('.s4h-dn')) return;
      const wt = (x.n.match(/(\d+)g$/) || [])[1], nm = x.n.replace(/ \d+g$/, '').replace(new RegExp('^' + (x.brand || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' '), '');
      const sm = bt.querySelector('small'); const d = document.createElement('span'); d.className = 's4h-dn'; d.innerHTML = `<b>${esc(nm)}</b><span>${esc(x.brand || '')}${wt ? ' · ' + wt + ' g' : ''}</span>`; if (sm) sm.before(d); else bt.appendChild(d); });
    const note = [...scr.children].find(e => e.classList.contains('rb-card') && /every dart throws the same|trades something/i.test(e.textContent));
    const go = scr.querySelector('.rb-link[data-go="tonight"]'); if (go) { go.textContent = 'Play on the Circuit ›'; go.classList.add('s4h-golink'); const lab = go.parentNode && go.parentNode.querySelector('.rb-mlab'); if (lab && lab.firstElementChild) { const m = lab.textContent.match(/level (\d+)[\s\S]*?(\d+) levels? to go/i); if (m) lab.firstElementChild.textContent = `Level ${m[1]} of ${+m[1] + +m[2]}`; } }
    if (note && neutral()) { note.className = 's4h-note'; note.innerHTML = window.TOPS_S4KIT ? '<span class="s4h-k">Trade-offs</span><p>Every part gives a little and costs a little. None of them is an upgrade.</p>' : '<span class="s4h-k">Looks only</span><p>Every set throws the same. Pick the one you like the look of.</p>'; if (grid) grid.before(note); } }
  function lockerShape() { const scr = document.querySelector('#rbMain .rb-scr'), hero = scr && scr.querySelector('#rbLkHero'); if (!hero || scr.dataset.s4h) return; scr.dataset.s4h = '1';
    const hc = hero.closest('.rb-hero'); if (hc) hc.classList.add('s4h-lhero');
    const ring = scr.querySelector('.rb-ring'), lv = ring && ring.closest('.rb-card'); if (lv) { lv.classList.add('s4h-lvl'); const bi = ring.querySelector('.rb-lvb i'), t2 = lv.querySelector('.rb-t2');
      if (bi && t2 && !lv.querySelector('.s4h-xpbar')) t2.insertAdjacentHTML('afterend', `<span class="s4h-xpbar" aria-hidden="true"><i style="width:${esc(bi.style.width || '0%')}"></i></span>`); }
    const game = [...scr.querySelectorAll('.rb-card')].find(e => { const h = e.querySelector('.rb-sh h3'); return h && /your game/i.test(h.textContent); });
    if (game) { game.classList.add('s4h-game'); game.querySelector('.rb-sh h3').textContent = 'How you throw';
      const lab = game.querySelector('.rb-mlab'); if (lab && neutral()) { const cap = [...lab.children].map(x => x.textContent).find(x => /^Cap /.test(x)) || ''; const m = cap.match(/^Cap (\d+) at (.+)$/); lab.innerHTML = `<span>Skills grow with XP and practice${m ? ` · ${esc(m[2])} cap: ${m[1]}` : ''}</span>`; } }
    if (neutral() && !window.TOPS_S4KIT) scr.querySelectorAll('.rb-g2 > .rb-card').forEach(t => { const box = t.lastElementChild; if (box && !t.querySelector('.s4h-lo')) box.insertAdjacentHTML('beforeend', '<span class="s4h-lo">Looks only</span>'); }); }

  /* ---------- the shell: top bar and the tab bar at the bottom (after every render: rb.js redraws the tabs each time) ---------- */
  function shell() { const a = $id('rbApp'); if (!a) return; a.classList.add('s4h');
    const c = ST(), C = CI(), sub = $id('s4hSub');
    if (c && C) { const t = `${['Kauri Arms', 'RSA', 'Opens', 'DPNZ', 'Trans-Tasman', 'Pro Tour', 'Palace'][c.level]} · Week ${c.week}`; if (sub) sub.textContent = t; else { const nm = $id('rbName'); if (nm) { const s = document.createElement('small'); s.id = 's4hSub'; s.textContent = t; nm.insertAdjacentElement('afterend', s); } } }
    const rg = $id('rbRing'); if (rg && !rg.querySelector('.s4h-ring')) { const lv = ((rg.textContent || '').match(/\d+/) || ['1'])[0], bar = rg.querySelector('.rb-lvb i'), p = bar ? Math.max(0, Math.min(100, parseFloat(bar.style.width) || 0)) : 0, C2 = 2 * Math.PI * 17;
      rg.innerHTML = `<span class="s4h-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="3"/><circle cx="20" cy="20" r="17" fill="none" stroke="var(--acc,#fff)" stroke-width="3" stroke-linecap="${p > 0 ? 'round' : 'butt'}"${p > 0 ? '' : ' stroke-opacity="0"'} stroke-dasharray="${(C2 * p / 100).toFixed(1)} ${C2.toFixed(1)}" transform="rotate(-90 20 20)"/></svg><b>${lv}</b></span>`; rg.setAttribute('aria-label', 'Level ' + lv + ', ' + Math.round(p) + '% to the next'); }
    const b = $id('rbBank'); if (b && !b.querySelector('i')) b.insertAdjacentHTML('afterbegin', '<i aria-hidden="true"></i>');
    document.querySelectorAll('#rbTabs button[data-t]').forEach(x => { if (!x.querySelector('svg')) x.insertAdjacentHTML('afterbegin', ICON[x.dataset.t] || ''); });
    a.style.setProperty('--acc', ACC[c ? c.level : 0] || '#f2f2f2');
    try { const sel = document.querySelector('#rbTabs [aria-selected="true"]'), t = sel ? sel.dataset.t : ''; a.dataset.s4t = t;
      if (t === 'practice') practice(); else if (t === 'shop') shopShape(); else if (t === 'locker') lockerShape(); } catch (e) { console.warn('s4 hub ' , e); } }
  const _wire = UI.wire;
  UI.wire = function () { const r = _wire.apply(this, arguments); try { shell(); } catch (e) { console.warn('s4 hub shell', e); } return r; };
  window.TOPS_S4HUB = { reshapeCircuit, shell, recommend, moneyView, practice, skipTarget, skipButton };
})();
