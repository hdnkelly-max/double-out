/* TOPS LOOK · 28 Calendar: the season as one line down the page. What you did, the week you are in, the big nights ahead. The sheet itself (open, close, focus)
   is tc/s4objhub.js; this redraws what is inside it. Reads the Circuit's own calendar on a copy, writes nothing. */
(function () {
  const X = window.TOPS_LOOK_UI; if (!X) return; const { esc, money, IC } = X;
  const FIN = { W: 'Won', F: 'Lost the final', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128', G: 'Group stage' };
  function draw(box) {
    const C = window.TOPS_CIRCUIT, c0 = career(), k = c0 && c0.circuit; if (!C || !k || !C.LEVELS[k.level]) return; const c = Object.assign({}, k, { bank: +c0.bank || 0, live: null }), now = c.week;
    const at = w => { try { return C.calendar(Object.assign({}, c, { week: w })) || []; } catch (e) { return []; } }, here = at(now), seen = new Set(here.map(e => e.id)), next = [];
    for (let w = now + 1; w <= now + 16 && next.length < 6; w++) for (const e of at(w)) { if (seen.has(e.id) || next.length >= 6) continue; seen.add(e.id); next.push([w, e]); }
    const past = (k.history || []).slice(-4), low = here.length ? Math.min(...here.map(e => e.cost || 0)) : 0, live = k.live && C.eventOf(k.live.id);
    const tag = e => e.card ? 'Tour Card' : e.jump ? 'Win it and move up' : e.every >= 52 ? 'Once a year' : '';
    const li = (cls, w, b, s, r) => `<li class="${cls}"><span class="wk">${w}</span><i></i><span class="nm"><b>${b}</b><small>${s}</small></span>${r ? `<span class="r">${r}</span>` : ''}</li>`;
    const h = `<ol class="lk-weeks">${past.map(x => li('past' + (x.fin === 'W' ? ' won' : ''), x.week, esc(x.n), FIN[x.fin] || esc(x.fin), x.prize ? money(x.prize) : '')).join('')}
      <li class="now"><span class="wk">${now}</span><i></i><div><small>This week</small><b>${live ? esc(live.n) : here.length ? `${here.length} night${here.length === 1 ? '' : 's'} on` : 'Rest week'}</b><p>${live ? 'You are in. Next match when you are ready.' : here.length ? `${esc(here[0].n)}${here.length > 1 ? ` and ${here.length - 1} more` : ''}. From ${low ? money(low) : 'free'} to enter.` : 'Nothing at your level. Skip ahead from the Circuit.'}</p><button type="button" class="lk-btn is-2 is-sm" data-lkcirc>${live ? 'Go to the match' : 'See the nights'}</button></div></li>
      ${next.map(([w, e]) => li('next' + (tag(e) ? ' gold' : ''), w, esc(e.n), tag(e) || esc(e.where || ''), money(e.cost))).join('') || li('next', now + 1, 'The tour rolls on', 'The same nights run every week', '')}</ol>`;
    const secs = [...box.querySelectorAll('.s4oc-sec')]; if (!secs.length) return; secs[0].insertAdjacentHTML('beforebegin', h); secs.forEach(e => e.remove());
    box.querySelector('[data-lkcirc]').onclick = () => { const d = box.closest('.s4oc'), x = d && d.querySelector('.s4oc-x'); if (x) x.click(); if (window.TOPS_LOOK_GO) TOPS_LOOK_GO('circuit'); };
    const g = box.querySelector('.s4oc-goal .ic'); if (g) g.innerHTML = IC('up'); const n = box.querySelector('.now'); if (n && past.length) box.scrollTop = 0;
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList && n.classList.contains('s4oc')) { const b = n.querySelector('.s4oc-box'); try { if (b) draw(b); } catch (e) { console.warn('look calendar', e); } } }).observe(document.body, { childList: true, subtree: true });
})();
