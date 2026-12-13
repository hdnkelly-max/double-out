/* S4 set 5 (Experience designs wip/s4/redesign/set5, ChatGPT 9.0; built by Experience on exp-s4-polish), behind ?s4=1.
   1 Money match offer: a new step in front of the game's own moneyMatch(). It says what's on the line before the match starts
     (the purse MM_PAY[tier], no stake, best of 3, no points) and PLAY calls the same moneyMatch() it always did. The opponent is
     drawn inside moneyMatch(), so the card names the back room, not a person, and gives his average as the range it is rolled from.
   (the in-play money identity lives in tc/s4bug.js + tc/s4polish.css) */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cash = n => '$' + Math.round(n || 0).toLocaleString('en-NZ');
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log(e, d || {}); } catch (x) {} };

  /* ---------- 1 money match offer ---------- */
  function mmData() { const c = career(); const t = Math.max(0, Math.min(6, c.tier | 0)); const purse = (typeof MM_PAY !== 'undefined' && MM_PAY[t]) || 30; const T = (typeof TIERS !== 'undefined' && TIERS[t]) || { avg: 50, venue: 'The Kauri Arms' };
    return { purse, bank: c.bank || 0, lo: Math.round(T.avg - 4), hi: Math.round(T.avg + 2), venue: T.venue || '', tier: t }; }
  function offer(go) {
    const old = $id('s4mm'); if (old) old.remove(); let d; try { d = mmData(); } catch (e) { return go(); }
    let face = ''; try { face = (typeof V !== 'undefined' && V.portrait) ? V.portrait(save.look, save.name, d.tier, 0) || '' : ''; } catch (e) {}
    const el = document.createElement('div'); el.id = 's4mm'; el.className = 's4s5 fb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 's4mmH');
    el.innerHTML = `<div class="bg" style="background-image:url(assets/rb/backroom.jpg)"></div><button type="button" class="xbtn" aria-label="Close">✕</button>
      <div class="low"><span class="tagp g">Money match · back room</span>
        <div class="pot" id="s4mmH">${cash(d.purse)}<small>to the winner</small></div>
        <div class="mmv"><div><span class="hd">${face ? `<img alt="" src="${face}">` : ''}</span><b>${esc((save.name || 'You').split(' ')[0])}</b><small>You</small></div><span class="v">VS</span>
          <div><span class="hd q"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="33" r="15"/><path d="M14 84c2-17 13-27 28-27s26 10 28 27z"/></svg></span><b>A regular</b><small>Avg about ${d.lo}–${d.hi}</small></div></div>
        <div class="cells two"><div class="gold"><small>Win</small><b>+${cash(d.purse)}</b><span>bank goes to ${cash(d.bank + d.purse)}</span></div><div><small>Lose</small><b>$0</b><span>no entry fee · bank stays ${cash(d.bank)}</span></div></div>
        <p class="ln">Best of 3 legs. No points, no promotion: just the cash.</p>
        <button type="button" class="go2" data-a="play">Play money match<small>Free to play · ${cash(d.purse)} to the winner</small></button>
        <button type="button" class="ghost2" data-a="no">Not tonight</button></div>`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
    const close = () => { el.id = ''; el.style.pointerEvents = 'none'; el.classList.remove('on'); setTimeout(() => el.remove(), 250); };
    el.querySelector('.xbtn').onclick = () => { LOG('s4_mm_offer', { a: 'close' }); close(); };
    el.querySelector('[data-a="no"]').onclick = () => { LOG('s4_mm_offer', { a: 'no' }); close(); };
    el.querySelector('[data-a="play"]').onclick = ev => { const b = ev.currentTarget; if (b.dataset.busy) return; b.dataset.busy = '1'; LOG('s4_mm_offer', { a: 'play', purse: d.purse }); el.remove(); go(); };
    try { el.querySelector('[data-a="play"]').focus({ preventScroll: true }); } catch (e) {}
  }
  if (typeof moneyMatch === 'function') { const prev = moneyMatch; let pass = false;
    moneyMatch = function () { const a = arguments, self = this; if (pass) return prev.apply(self, a); offer(() => { pass = true; try { return prev.apply(self, a); } finally { pass = false; } }); };
    // buttons bound to the old function keep working through the offer
    try { document.querySelectorAll('button').forEach(b => { if (b.onclick === prev) b.onclick = moneyMatch; }); } catch (e) {} }


  /* ---------- 2 dart compare (Shop → Darts → a dart that isn't yours): yours v this, at the same scale, and a spec table.
     Looks only (TOPS_KIT_NEUTRAL): no stat bars; the rows are the dart's own facts from BARRELS. Buy reads 'Buy & equip' (it does both). ---------- */
  const B = () => (typeof BARRELS !== 'undefined' ? BARRELS : []);
  const parts = x => { const wt = (x.n.match(/(\d+)g$/) || [])[1], nm = x.n.replace(/ \d+g$/, '').replace(new RegExp('^' + (x.brand || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' '), ''); return { wt: wt ? wt + ' g' : '–', nm }; };
  function compareShape() {
    const scr = document.querySelector('#rbMain .rb-scr'), th = scr && scr.querySelector('#rbThumbs'), hero = scr && scr.querySelector('.s4h-shero'); if (!th || !hero || hero.dataset.s5) return;
    const selB = th.querySelector('[data-bid][aria-pressed="true"]'), selId = selB && selB.dataset.bid, mine = save.barrel || (B()[0] || {}).id; hero.dataset.s5 = '1';
    const bu = document.getElementById('rbBuy'); if (bu) { const b = bu.querySelector('b'), sm = bu.querySelector('small'); const m = sm && sm.textContent.match(/→\s*(\$[\d,]+)/);
      if (b) b.textContent = b.textContent.replace(/^Buy\b/, 'Buy & equip'); if (sm && m) sm.textContent = `Leaves ${m[1]} in the bank`; }
    if (!selId || selId === mine) return;
    const a = B().find(x => x.id === mine), t = B().find(x => x.id === selId); if (!a || !t) return;
    const img = id => { const e = th.querySelector(`[data-bid="${id}"] .rb-im`); return e ? e.style.backgroundImage : ''; };
    const pa = parts(a), pt = parts(t), price = id => { const e = th.querySelector(`[data-bid="${id}"] small`); return e ? e.textContent.replace(/^[●✓]\s*/, '').trim() : ''; };
    const rows = [['Maker', a.brand, t.brand], ['Weight', pa.wt, pt.wt], ['About', a.s, t.s], ['Price', price(mine) || 'Yours', price(selId)]];
    const el = document.createElement('div'); el.className = 'rb-card s5cmp';
    el.innerHTML = `<div class="s5k">Compare · yours v this</div><div class="s5v"><div class="r"><small>Yours</small><span class="d" data-img="mine"></span><b>${esc(pa.nm)}</b></div>`
      + `<div class="r this"><small>This</small><span class="d" data-img="this"></span><b>${esc(pt.nm)}</b></div><div class="scale" aria-hidden="true"></div></div>`
      + `<table class="s5spec"><thead><tr><th></th><th>${esc(pa.nm)}</th><th>${esc(pt.nm)}</th></tr></thead><tbody>${rows.map(([k, x, y]) => `<tr><td>${k}</td><td>${esc(x)}</td><td class="${k !== 'Price' && x !== y ? 'ch' : ''}">${esc(y)}</td></tr>`).join('')}</tbody></table>`;
        el.querySelector('[data-img="mine"]').style.backgroundImage = img(mine); el.querySelector('[data-img="this"]').style.backgroundImage = img(selId);
    // the differences come before the spend (review round, set 5): the hero shrinks to a strip and the compare sits between it and
    // the action (Buy & equip, Equip or the lock card), so the dart, the compare and the button still share the first view
    hero.classList.add('s5sm'); hero.after(el); }

  /* ---------- 4+5 the two once-a-year nights on the Circuit, in the poster voice (set 5). In place, on the game's own cards:
     Trans-Tasman: a gold ONCE A YEAR · BRISBANE tag and the selling line under the title (the card's own numbers and Book stay).
     Q-School (waiting for it): the rest card becomes a Q-School poster card: art, WEEK n · IN n WEEKS, ONE TOUR CARD, the facts from
     the event (semi-final = Tour Card, played at your level, entry + travel), what you have against the cost, and the game's own button. ---------- */
  function postersShape() {
    const scr = document.querySelector('#rbMain .rb-scr'); if (!scr) return; const C = window.TOPS_CIRCUIT; let c = null; try { c = career(); } catch (e) {}
    scr.querySelectorAll('.s4h-post').forEach(p => { const h = p.querySelector('h3'); if (!h || p.dataset.s5 || !/^Trans-Tasman Championship$/i.test(h.textContent.trim())) return; p.dataset.s5 = '1';
      const tg = p.querySelector('.s4h-tags'); if (tg) tg.insertAdjacentHTML('afterbegin', '<span class="s4h-tag s5gold">Once a year · Brisbane</span>');
      h.insertAdjacentHTML('afterend', '<div class="s5sell">Reach the semis. <span>Go to the Palace.</span></div>'); const wy = p.querySelector('.s4h-why'); if (wy) wy.hidden = true;
      /* its own night: the green-and-gold Brisbane oche (s3/plates/tt_oche) instead of the generic TOPS stage, framed below the banner */
      const pb = p.querySelector('.s4h-pbg'); if (pb) { pb.style.backgroundImage = 'url(' + (window.TOPS_MBP || (u => u))('s3/plates/tt_oche.webp') + ')'; pb.classList.add('s5tt'); } });
    const rc = scr.querySelector('.s3-restback'); if (rc && !rc.dataset.s5 && /Q-School is in week (\d+)/.test(rc.textContent) && C) { rc.dataset.s5 = '1';
      const wk = +RegExp.$1, ev = C.eventOf && C.eventOf('qschool'), k = c && c.circuit, now = (k && k.week) || 0, bank = (c && c.bank) || 0;
      const cost = ev ? (ev.entry || 0) + (ev.travel || 0) : 0, togo = Math.max(0, cost - bank), pc = cost ? Math.min(100, bank / cost * 100) : 0, btn = rc.querySelector('button');
      const keep = btn ? btn : null; rc.classList.add('s5qs');
      rc.innerHTML = `<div class="s5qart" style="background-image:url(assets/cards/art/rd_qschool.webp)"><span class="tagp k">Week ${wk}${wk > now ? ' · in ' + (wk - now) + ' week' + (wk - now === 1 ? '' : 's') : ''}</span><h4>Q-School<br><em>One Tour Card.</em></h4></div>`
                + `<div class="s5qc"><div class="red"><small>Semi-final</small><b>TOUR CARD</b><span>Pro Tour, UK</span></div><div><small>Played at</small><b>YOUR LEVEL</b><span>field to match</span></div>${cost ? `<div class="gold"><small>Trip cost</small><b>${cash(cost)}</b><span>with travel</span></div>` : ''}</div>`
        + (cost ? `<div class="s5qs-sv"><span>You have ${cash(bank)} in the tour budget</span><b>${togo ? cash(togo) + ' to go' : 'Covered'}</b></div><div class="s5qs-bar"><i style="width:${pc.toFixed(0)}%"></i></div>` : '');
      if (keep) rc.appendChild(keep);
      rc.insertAdjacentHTML('beforeend', `<p class="s5ql">Optional. Reach the semi-finals${ev && ev.where ? ' in ' + esc(ev.where) : ''} and you're on the Pro Tour from a UK base. The DPNZ Tour runs every week while you wait.</p>`); }
  }
  try { const go = () => { try { compareShape(); } catch (e) { console.warn('s4 set5 compare', e); } try { postersShape(); } catch (e) { console.warn('s4 set5 posters', e); } };
    const watch = () => { const m = document.getElementById('rbMain'); if (!m || m.dataset.s5w) return; m.dataset.s5w = '1'; new MutationObserver(() => requestAnimationFrame(go)).observe(m, { childList: true, subtree: true }); go(); };
    setInterval(watch, 600); } catch (e) {}


  /* ---------- 3 promotion card: the game's own #s3Sheet.s3-promo (rb/s3.js promo()) dressed full-bleed. Its words and its button
     (#s3Ok, the same handler) stay; the level comes from the career, the facts from TOPS_CIRCUIT.LEVELS. The art is the hub's clean
     level plate s3/img/v{n} (venue_t1 carries a real local place name). ---------- */
  const SHORT = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tas', 'Tour Card', 'Palace'];
  const s3a = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  function promoShape(d) {
    if (!d || d.dataset.s5 || !d.classList.contains('s3-promo')) return; const C = window.TOPS_CIRCUIT; if (!C || !C.LEVELS) return; d.dataset.s5 = '1';
    const box = d.querySelector('.s3-sbox'), ok = d.querySelector('#s3Ok'); if (!box || !ok) return;
    let k = null; try { k = career().circuit; } catch (e) {} const toI = Math.max(0, Math.min(6, (k && k.level) | 0));
    const kick = (box.querySelector('.rb-kick') || {}).textContent || 'Promoted', down = !/promoted/i.test(kick), fromI = down ? Math.min(6, toI + 1) : Math.max(0, toI - 1);
    const to = C.LEVELS[toI], fr = C.LEVELS[fromI], subs = [...box.querySelectorAll('.rb-sub')].map(e => e.textContent), grant = (box.querySelector('.s3-grant') || {}).textContent || '';
    const g = (grant.match(/\$[\d,]+/) || [])[0];
    const words = to.n.toUpperCase().replace(/^THE /, '');
    const lad = SHORT.map((n, i) => `<div class="${i < toI ? 'done' : i === toI ? 'now' : ''}"><i></i>${n}</div>`).join('');
    const cells = [g ? `<div class="gold"><small>Travel grant</small><b>+${g}</b><span>in your bank now</span></div>` : '',
      `<div><small>Field avg</small><b>${to.avg}</b><span>${down ? 'down from' : 'up from'} ${fr.avg}</span></div>`,
      `<div><small>Matches</small><b>BEST OF ${to.legs}</b><span>legs</span></div>`].filter(Boolean);
    d.classList.add('s4s5', 'fb', 's5promo', 'on'); if (d.parentElement !== document.body) document.body.appendChild(d);   /* out of #rbApp, whose sheet styles would win */
    const okB = ok; okB.classList.add('go2'); okB.innerHTML = `See what's on<small>${esc(to.n)} · this week</small>`;
    box.innerHTML = `<div class="bg" style="background-image:url(${s3a('s3/img/v' + toI + '.jpg')})"></div><div class="low">`
      + `<span class="tagp ${down ? 'k' : ''}">${esc(kick)}</span><h1${words.length > 9 ? ' class="lg"' : ''}>${down ? '' : 'UP TO<br>'}<em>${down ? esc(words) : 'THE ' + esc(words) + '.'}</em></h1>`
      + `<p>${esc(subs[0] || to.s)}</p><div class="lad">${lad}</div><div class="cells${cells.length === 2 ? ' two' : ''}">${cells.join('')}</div>`
      + (subs[1] ? `<p class="ln">${esc(subs[1])}</p>` : '') + `</div>`;
    box.querySelector('.low').appendChild(okB);
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1 && n.id === 's3Sheet') { try { promoShape(n); } catch (e) { console.warn('s4 set5 promo', e); } } } })
    .observe(document.documentElement, { childList: true, subtree: true });


  /* ---------- 6 exhibition invite: the game's own tc-poster sheet (tc/core.js poster(ex, L)) dressed as the Season 4 poster. The nickname
     is the hero in type; the legend's card art (a photoreal likeness) is not used. Its words and numbers are the sheet's own; the game's
     Accept / Not tonight / ✕ keep their handlers. ---------- */
  function exhShape(el) {
    if (!el || el.dataset.s5 || !el.classList.contains('tc-poster')) return; const t = el.querySelector('.tc-post-t'), go = el.querySelector('#tcPGo'), no = el.querySelector('#tcPLater'), x = el.querySelector('.tc-x'); if (!t || !go) return; el.dataset.s5 = '1';
    const kick = (t.querySelector('small') || {}).textContent || 'Exhibition night', name = (t.querySelector('b') || {}).textContent || '', nick = ((t.querySelector('em') || {}).textContent || '').replace(/^"|"$/g, ''), venue = ((t.querySelector('span') || {}).textContent || '').replace(/^Live at /, '');
    const bs = [...el.querySelectorAll('.tc-post-b span')].map(e => e.textContent), blurb = bs[0] || '', facts = bs[1] || '';
    const avg = (facts.match(/near an? (\d+) average/) || [])[1] || '', tries = (facts.match(/(\d+) (?:chance|chances)/) || [])[1] || '', weeks = (facts.match(/next (\d+) weeks?/) || [])[1] || '';
    el.classList.add('s4s5', 'fb', 's5exh', 'on');
    const box = el.querySelector('.tc-sh-in');
    box.innerHTML = `<div class="bg" style="background-image:url(assets/cards/exh_poster.webp)"></div><div class="low">`
      + `<span class="tagp g">${esc(kick)} · exhibition night</span><div class="s5nm">${esc(name)}</div><h1 class="s5nick">${esc(nick)}</h1>`
      + (avg ? `<div class="s5avg"><b>${avg}</b><span>his average · ${esc(blurb)}</span></div>` : `<p>${esc(blurb)}</p>`)
      + `<div class="cells"><div><small>Match</small><b>BEST OF 3</b><span>legs</span></div>${tries ? `<div><small>Chances</small><b>${tries} ${tries === '1' ? 'TRY' : 'TRIES'}</b><span>${weeks ? 'in ' + weeks + ' weeks' : ''}</span></div>` : ''}<div class="gold"><small>Beat him</small><b>FOIL CARD</b><span>${esc(nick)}</span></div></div>`
      + `<p class="ln">No entry fee, no points. A night you tell people about.</p></div>`;
    const low = box.querySelector('.low'); go.className = 'go2'; go.innerHTML = `Accept invite<small>${venue ? 'Live at ' + esc(venue) : 'Played at your local'}</small>`; low.appendChild(go);
    if (no) { no.className = 'ghost2'; no.textContent = 'Not tonight'; low.appendChild(no); }
    if (x) x.classList.add('xbtn');
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1 && n.classList && n.classList.contains('tc-poster')) { try { exhShape(n); } catch (e) { console.warn('s4 set5 exh', e); } } } })
    .observe(document.body, { childList: true });

  window.TOPS_S4SET5 = { offer, mmData, compareShape, promoShape, exhShape };
})();
