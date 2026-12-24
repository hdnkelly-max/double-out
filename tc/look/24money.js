/* TOPS LOOK · 24 Money: one number, how far it goes, and the season's nights as money in and out. */
(function () {
  const X = window.TOPS_LOOK_UI; if (!X) return; const { esc, money, IC, h, bar, facts } = X;
  let all = false;
  const K = () => { try { const k = window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; if (k) k.bank = (career() || {}).bank || 0; return k; } catch (e) { return null; } };
  window.TOPS_LOOK_VIEWS.money = () => {
    const C = window.TOPS_CIRCUIT, c = K(); if (!C || !c || !C.LEVELS[c.level]) return '';
    const L = C.LEVELS[c.level], avg = L.events.reduce((s, e) => s + C.cost(e), 0) / L.events.length, trips = avg ? Math.max(0, Math.floor(c.bank / avg)) : 0, hs = (c.history || []).slice(), tin = hs.reduce((s, x) => s + (x.prize || 0), 0), tout = hs.reduce((s, x) => s + (x.cost || 0), 0);
    let sp = null, tg = null; try { sp = TOPS_HOMEITEMS.spendable(career()); } catch (e) {} try { tg = TOPS_HOMEITEMS.target && TOPS_HOMEITEMS.target(career()); } catch (e) {}
    const N = hs.slice(-12), mi = Math.max(1, ...N.map(x => x.prize || 0)), mo = Math.max(1, ...N.map(x => x.cost || 0)), sh = Math.max(.22, Math.min(.78, mi / (mi + mo)));
    const chart = N.length ? `<div class="lk-flow" style="--up:${sh.toFixed(3)}fr;--dn:${(1 - sh).toFixed(3)}fr" role="img" aria-label="Prize money up, entry and travel down, your last ${N.length} events">${N.map(x => `<span><i class="in" style="height:${((x.prize || 0) / mi * 100).toFixed(1)}%"></i><i class="out" style="height:${((x.cost || 0) / mo * 100).toFixed(1)}%"></i></span>`).join('')}</div><div class="lk-cols-x"><span class="k"><i class="in"></i>Prize money</span><span class="k"><i class="out"></i>Entry and travel</span></div>` : '';
    const rows = hs.slice().reverse().slice(0, all ? 30 : 6).map(x => { const net = (x.prize || 0) - (x.cost || 0); return `<li class="lk-row"><span class="lk-row-t"><b>${esc(x.n)}</b><small>Week ${x.week}, ${esc(String(C.FIN_NAME[x.fin] || x.fin).toLowerCase())}. Cost ${money(x.cost)}, won ${money(x.prize || 0)}</small></span><b class="net ${net < 0 ? 'neg' : 'pos'}">${net < 0 ? '−' : '+'}${money(Math.abs(net))}</b></li>`; }).join('');
    return `<div class="lk-v lk-money"><div class="lk-2c"><div><div class="lk-cash"><small>Tour budget</small><b>${money(c.bank)}</b><p>${trips ? `Enough for <b>${trips} trip${trips === 1 ? '' : 's'}</b> at this level.` : 'Not enough for a trip at this level.'}</p></div>
      <div class="lk-trips" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i class="${i < trips ? 'on' : ''}"></i>`).join('')}</div>
      ${sp ? facts([[money(sp.spend), 'free to spend', 'is-green'], [money(sp.reserve), 'kept for your next entries']]) : ''}${c.debt ? `<p class="lk-note bad">You owe ${money(c.debt)}. Half of each prize pays it back.</p>` : ''}
      ${tg ? `<div class="lk-need"><div class="r"><b>Saving for ${esc(tg.name)}</b><span>${money(tg.price)}</span></div>${bar(tg.pct, 'is-green')}<small>${tg.ready ? 'You can afford it now' : tg.events ? `About ${tg.events} event${tg.events === 1 ? '' : 's'} away` : 'Win some events to get there'}</small></div>` : ''}</div>
      <div>${hs.length ? h('This season', `<span>${tin - tout < 0 ? 'Down' : 'Up'} ${money(Math.abs(tin - tout))}</span>`) + chart + `<ul class="lk-list">${rows}</ul>${hs.length > 6 && !all ? `<button type="button" class="lk-btn is-q" data-lkall>All ${hs.length} events</button>` : ''}` : `<div class="lk-empty">${IC('money')}<b>No money moved yet</b><p>Entry and travel come out when you book. Prize money comes in when you finish.</p><button type="button" class="lk-btn" data-go="circuit"><span>Find an event</span></button></div>`}</div></div></div>`;
  };
  X.wire.money = (r, M, api) => { const b = r.querySelector('[data-lkall]'); if (b) b.onclick = () => { all = true; api.render(); }; };
})();
