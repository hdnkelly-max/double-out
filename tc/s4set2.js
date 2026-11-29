/* S4 older screens, set 2 (Experience wip/s4/redesign/set2, ChatGPT 9.2): Match result, Creator, Level-up reward, Achievement tiers, built in
   by Engine behind the S4 test flag (?s4=1). The look only: every button is the game's own element and keeps its own handler, so data,
   actions and flows are unchanged.
   1 Match result (TOPS_RB.showResult): the venue win/loss art full-bleed with the event and round and a giant WON / LOST; the legs table in
     the match screen's score-bug style (the winner's legs cell white); Average / Checkout / third stat (NONE when there's nothing); prize and
     career XP (and Circuit points when the event is over); the level unlock with the game's own render (C3.rIco: the dart in your new flights,
     you in the new shirt); one red CONTINUE that says what's next. */
(function () {
  'use strict';
  const FLAG = (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1'; } catch (e) { return false; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const gS = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };

  /* ---------- 1 Match result ---------- */
  const avgOf = x => x && x.darts ? (x.pts / x.darts * 3).toFixed(1) : '0.0';
  const roundName = r => (window.TOPS_S3_ROUND ? TOPS_S3_ROUND(r) : r);
  // what the button leads to: the next round and where, or back to the Circuit; null when this isn't a Circuit match
  function nextLine(s) {
    if (!s || !s.s3) return null; const r = s.s3res || {}, E = window.TOPS_CIRCUIT;
    try { const c = career(), k = c && c.circuit; if (r.next && k && k.live && E) { const o = E.nextOpp(k), e = E.eventOf(k.live.id); if (o) return `${o.round === 'G' ? 'Next group match' : roundName(o.round) + ' next'}${e && e.where ? ' · ' + e.where : ''}`; } } catch (e) {}
    return r.done ? 'Event over · back to the Circuit' : 'Back to the Circuit';
  }
  function legsTable(s) {
    const me = s.p[0], op = s.p[1] || {}, z = s.s4 && s.s4.sets, won = !!s.won, col = z ? 'Sets' : 'Legs';
    const n = i => z ? ((z.won && z.won[i]) || 0) : ((s.p[i] && s.p[i].legs) || 0);
    const row = (p, i, w) => `<div class="s4rs-r${w ? ' w' : ''}"><span class="s4rs-mk">${w ? '<i></i>' : ''}</span><span class="s4rs-nm"><b>${esc(p.disp || p.name || (i ? 'Opponent' : 'You'))}</b><small>Avg ${avgOf(p)} · 180s ${p.t180 || 0}</small></span>${i ? '<span></span>' : `<span class="s4rs-lb">${col}</span>`}<span class="s4rs-n">${n(i)}</span></div>`;
    return `<div class="s4rs-bug" role="table" aria-label="${col}">${row(me, 0, won)}${row(op, 1, !won)}</div>`;
  }
  function reshapeResult(app) {
    const sc = app.querySelector('#rbMain .rb-scr'), s = gS(); if (!sc || sc.dataset.s4rs || !s || !s.p) return;
    sc.dataset.s4rs = '1'; sc.classList.add('s4rs-scr');
    const hero = sc.querySelector('.rbw-hero');
    if (hero) { const res = hero.querySelector('.rbw-res'); if (res) res.textContent = s.won ? 'WON' : 'LOST';
      // a loss at the pub: the loss art (the Kauri Arms, head in hand) in place of the darkened win photo; other levels keep theirs
      const im = hero.querySelector('.rb-im'); let t = 0; try { t = career().tier | 0; } catch (e) {}
      if (!s.won && t === 0 && im) { let u = 'assets/rb/result_loss.jpg'; try { if (typeof window.TOPS_S3_IMG === 'function') u = TOPS_S3_IMG(u); } catch (e) {} im.style.backgroundImage = `url(${u})`; hero.classList.remove('rbw-dim'); hero.classList.add('s4rs-lossart'); }
      hero.insertAdjacentHTML('afterend', legsTable(s)); }
    // stat cells: the number first, the label under it, NONE when there's nothing
    sc.querySelectorAll('.rbw-t').forEach(t => { const b = t.querySelector('b'), sm = t.querySelector('small'); if (!b || !sm) return;
      const best = sm.querySelector('i'); if (best) { best.remove(); b.insertAdjacentHTML('beforeend', '<i class="s4rs-pb">Best</i>'); }
      if (/^[–-]?$/.test(b.textContent.trim())) { b.textContent = 'None'; t.classList.add('s4rs-none'); }
      t.appendChild(sm); });
    // rewards: one figure per cell; the level goes in the XP label (the bar lives on the level-up screen)
    const xpB = sc.querySelector('#rbRXp'), xpS = xpB && xpB.parentNode.querySelector('small');
    if (xpB) { xpB.textContent = xpB.textContent.replace(/\s*XP$/, ''); try { const v = C3.V3(); if (xpS && v) xpS.textContent = `Career XP · level ${v.lv}`; } catch (e) {} }
    sc.querySelectorAll('.rbw-cash,.rbw-xp').forEach(c => { const sm = c.querySelector('small'); if (sm) c.appendChild(sm); });
    // a round mid-event: the prize isn't nothing, it's not paid yet (ChatGPT r1 P2-1)
    const cashB = sc.querySelector('#rbRCash'), cashS = cashB && cashB.parentNode.querySelector('small');
    if (cashB && cashS && /paid at the end/i.test(cashS.textContent) && /^\+\$0$/.test(cashB.textContent.trim())) { cashB.textContent = 'Pending'; cashB.classList.add('s4rs-pend'); }
    const r3 = s.s3 && s.s3res, rw = sc.querySelector('.rbw-rw');
    if (rw && r3 && r3.done && r3.pts) rw.insertAdjacentHTML('beforeend', `<div class="s4rs-pts"><b class="rb-num">+${r3.pts}</b><small>Circuit points</small></div>`);
    // the level unlock: the game's own render of the thing you unlocked
    const uc = sc.querySelector('#rbRUnl');
    if (uc) { uc.classList.add('s4rs-unl'); const usm = uc.querySelector('small'), m = /Level (\d+)/.exec((usm || {}).textContent || ''); let ic = '';
      // '+2 more' easy to miss: brighter (ChatGPT r1 P2-4; 'more rewards' wrapped at 360, so the count alone)
      if (usm) { const mm = /^(.*?)\s*·\s*\+(\d+) more$/.exec(usm.textContent.trim()); if (mm) usm.innerHTML = `${esc(mm[1])} <span class="s4rs-more">· +${mm[2]} more</span>`; }
      try { if (m && window.C3 && C3.rewardAt && C3.rIco) ic = C3.rIco(C3.rewardAt(+m[1])); } catch (e) {}
      uc.insertAdjacentHTML('afterbegin', `<span class="s4rs-ic">${ic}</span>`); if (ic) uc.classList.add('s4rs-has'); }
    // the quieter cards: a thumbnail; the next dart is the game's own render of that barrel with your flights
    sc.querySelectorAll('.rbw-uc.rbw-sec').forEach(c => { c.classList.add('s4rs-sec'); let th = '';
      if (/^Next dart$/i.test(((c.querySelector('small') || {}).textContent || '').trim())) try { const nm = ((c.querySelector('b') || {}).textContent || '').trim();
        const bx = BARRELS.find(x => x.n.replace(/ \d+g$/, '').replace(new RegExp('^' + x.brand + ' '), '') === nm);
        const src = bx && V.dartShot ? V.dartShot(save.flight, Object.assign({}, setupParts(), { barrel: bx })) : ''; if (src) th = `<img src="${src}" alt="">`; } catch (e) {}
      c.insertAdjacentHTML('afterbegin', `<span class="s4rs-th${th ? ' s4rs-dart' : ''}">${th}</span>`);
      // a dart you can already afford isn't 'next' (ChatGPT r1 P2-5)
      const k = c.querySelector('small'), sp = c.querySelector('.rbw-x span'); if (k && sp && /^Next dart$/i.test(k.textContent.trim()) && /buy it now/i.test(sp.textContent)) k.textContent = 'Now available'; });
    // a Circuit match: the round line goes into the button (the points, when the event is over, are a reward cell)
    const nl = nextLine(s), row = sc.querySelector('.rbw-row'); if (nl && row && !sc.querySelector('.s3-rp')) row.hidden = true;
    const go = sc.querySelector('#rbRGo'); if (go && nl && !go.querySelector('small')) go.insertAdjacentHTML('beforeend', `<small>${esc(nl)}</small>`);
    const pin = sc.querySelector('.rbw-pin'); if (pin) pin.insertAdjacentHTML('beforebegin', '<div class="s4rs-sp"></div>');
    sc.scrollTop = 0;
  }
  function onMain() {
    const app = $id('rbApp'); if (!app) return; const on = app.classList.contains('rb-resmode');
    app.classList.toggle('s4rs', on); document.body.classList.toggle('s4rs-on', on);
    if (on) try { reshapeResult(app); } catch (e) { console.warn('s4 set2 result', e); }
  }
  // #rbApp is made the first time the hub opens; its #rbMain is replaced on every render, the Result included (nothing here runs while throwing)
  function hook() {
    const main = $id('rbMain'), app = $id('rbApp'); if (!main || !app) return false;
    new MutationObserver(onMain).observe(main, { childList: true });
    new MutationObserver(() => { if (!app.classList.contains('rb-resmode') && app.classList.contains('s4rs')) { app.classList.remove('s4rs'); document.body.classList.remove('s4rs-on'); } }).observe(app, { attributes: true, attributeFilter: ['class'] });
    onMain(); return true;
  }
  if (!hook()) { const bo = new MutationObserver(() => { if (hook()) bo.disconnect(); }); const go = () => bo.observe(document.body, { childList: true }); if (document.body) go(); else document.addEventListener('DOMContentLoaded', () => { if (!hook()) go(); }); }

  window.TOPS_S4SET2 = { reshapeResult: () => { const a = $id('rbApp'); if (a) reshapeResult(a); } };
})();
