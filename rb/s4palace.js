/* S4 Palace season screen (Experience wip/s4/palace-season, built in by Career; Producer 09:19). Behind the S4 flag, after rb/s4hub.js.
   At the top level (the Palace), on the Circuit's "This week" with nothing in progress, the week body becomes the season screen:
   title + week of 52, the season so far (real c.history), the year at a glance (Premier League nights as one bar, the World Cup, the
   Grand Slam and the Worlds as pins, the tour as a quiet lane), the Next-up hero with the one action, the highlights and the Worlds
   countdown. Engine's "Skip to {next big night}" moves from the posters onto the hero.
   It keeps every rule and action of the Circuit it dresses: Book buttons keep data-s3book (rb/s3.js books them), the rest week keeps its
   own data-s3="rest" button, the skip keeps data-s4skip (rb/s4hub.js asks and does it). A broke week, the road back to the DPNZ Tour,
   Results and a live event are left exactly as they are. Peeking a future event (tap the year or a highlight) only changes what the hero
   shows; it never books or moves the week. */
(function () {
  'use strict';
  const UI = window.TOPS_S3UI, HUB = window.TOPS_S4HUB; if (!window.TOPS_S4FLAG || !UI || !HUB) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const kmoney = n => (n = Math.round(+n || 0)) >= 10000 ? '$' + Math.round(n / 1000) + 'k' : n >= 1000 ? '$' + (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : '$' + n;
  const CI = () => window.TOPS_CIRCUIT, ST = () => { try { return window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; } catch (e) { return null; } };
  const A = 's3/assets/cards/art/';
  const ART = { matchplay: 'rd_crowd', champ_inv: 'palace', pl_night: 'rd_bigscreen', pl_playoffs: 'rd_bigscreen', wc_pairs: 'rd_handshake', pt_floor: 'wigan', pt_euro: 'rd_travel', grand_slam: 'rd_crowd', worlds: 'palace' };
  const art = id => A + (ART[id] || 'palace') + '.webp';
  // one colour and one short name per event family (Experience)
  const FAM = { matchplay: ['gs', 'Matchplay'], champ_inv: ['wo', 'Invitational'], pl_night: ['pl', 'Premier League'], pl_playoffs: ['pl', 'Play-offs'], wc_pairs: ['wc', 'World Cup'], pt_floor: ['pt', 'Pro Tour'], pt_euro: ['eu', 'Euro Tour'], grand_slam: ['gs', 'Grand Slam'], worlds: ['wo', 'Worlds'] };
  const WHY = { matchplay: 'Blackpool in July. Sand in the flights, first to six, no hiding.', champ_inv: 'Eight world champions and a car park. You had to win the Worlds to get asked.', pl_night: 'Eight of the best, one night. Play for money and titles.', pl_playoffs: 'The top four. Semis and a final, one night at the O2.',
    wc_pairs: 'Wear the fern with a mate. Pairs, once a year.', pt_floor: '128 on the floor. Matches and money every fortnight.',
    pt_euro: '48 players in Germany. Bigger purse, same stakes.', grand_slam: 'Groups of four first. Lose one and you’re still alive.' };
  const BIG = ['pl_night', 'pl_playoffs', 'wc_pairs', 'matchplay', 'champ_inv', 'grand_slam', 'worlds'];
  const RANK = ['worlds', 'champ_inv', 'pl_playoffs', 'grand_slam', 'matchplay', 'wc_pairs', 'pl_night', 'pt_euro', 'pt_floor'];
  const rank = id => { const i = RANK.indexOf(id); return i < 0 ? 99 : i; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const SV = (d, f) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${f ? 'currentColor' : 'none'}" stroke="${f ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round">${d}</svg>`;
  const ICO = { people: SV('<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5.5"/>'),
    pair: SV('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20c0-3 2.5-5.5 5.5-5.5S13.5 17 13.5 20M10.5 20c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5"/>'),
    grid: SV('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'),
    legs: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'),
    sets: SV('<rect x="3" y="5" width="5" height="14" rx="1.5"/><rect x="10" y="5" width="5" height="14" rx="1.5"/><rect x="17" y="5" width="4" height="14" rx="1.5"/>'),
    cash: SV('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/>'),
    star: SV('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/>', true),
    flag: SV('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
    cup: SV('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>') };
  const wy = w => (w - 1) % 52 + 1, plural = (n, a) => n + ' ' + a + (n === 1 ? '' : 's');
  const nm = e => String(e.n || '').split(' · ')[0];

  // the season's model: everything the screen shows, from the real career (no demo data)
  function model(c, C) {
    const L = C.LEVELS[c.level], y0 = Math.floor((c.week - 1) / 52) * 52, w0 = c.week - y0;
    const evs = L.events.filter(e => !e.s4 || C.isS4());
    const on = (e, w) => { try { return C.onWeek(c, e, w); } catch (x) { return false; } };
    const starts = (e, w) => on(e, w) && !(w > y0 + 1 && on(e, w - 1) && !(e.every >= 52));
    const lane = Array.from({ length: 52 }, (_, k) => evs.filter(e => on(e, y0 + k + 1)).map(e => e.id));
    const cal = C.calendar(c).filter(e => !e.invite);
    const now = cal.slice().sort((a, b) => rank(a.id) - rank(b.id));
    // the next start of each event after this week, this year (the playoffs only if the calendar would offer them to you that week)
    const nextOf = e => { for (let w = c.week + 1; w <= y0 + 52; w++) if (starts(e, w) && !now.some(x => x.id === e.id && on(e, w - 1))) {
      if (e.needPl) { try { if (!C.calendar(Object.assign({}, c, { week: w })).some(x => x.id === e.id)) return null; } catch (x) { return null; } } return w; } return null; };
    const ups = evs.map(e => ({ e, w: nextOf(e) })).filter(u => u.w != null);
    // the season so far: this year's results at this level
    const done = (c.history || []).filter(h => h.level === c.level && h.week > y0 && h.week <= y0 + 52);
    const titles = done.filter(h => h.fin === 'W').length, won = done.reduce((t, h) => t + (h.prize || 0), 0);
    const best = done.slice().sort((a, b) => C.FIN.indexOf(a.fin) - C.FIN.indexOf(b.fin) || rank(a.id) - rank(b.id))[0] || null;
    const wd = C.eventOf('worlds'), ww = (() => { for (let w = c.week; w <= c.week + 52; w++) if (on(wd, w)) return w; return null; })();
    return { L, y0, w0, evs, lane, cal, now, ups, done, titles, won, best, ww, wd };
  }
  function facts(e, L, wk) { const f = e.format || {}, out = []; const pr = (window.TOPS_FORMATS && TOPS_FORMATS.isPairs) ? TOPS_FORMATS.isPairs(e, wk) : !!f.pairs && f.pairs !== 'even';
    out.push(e.kind === 'groupko' ? [ICO.grid, 'Groups', 'of 4, then KO'] : pr ? [ICO.pair, 'Pairs', 'you + a Kiwi'] : [ICO.people, e.size, 'players']);
    out.push(f.sets ? [ICO.sets, 'First to ' + f.sets, 'sets'] : [ICO.legs, 'First to ' + (f.legs || Math.ceil((L.legs || 9) / 2)), 'legs']);
    out.push([ICO.cash, kmoney(e.purse), 'prize pool']); return out; }
  const FINS = { W: 'Won', F: 'Final', SF: 'Semi', QF: 'QF', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128', G: 'Groups' };

  // the hero: an event on this week (with its real Book button), or a peeked / next one (no booking; a skip when it's a big night)
  function hero(c, C, M, e, inW, bookBtn, peeked) {
    const isW = e.id === 'worlds', cost = e.cost != null ? e.cost : C.costFor(c, e), win = C.prizeFor(e, 'W');
    const chips = `<span class="chip">${inW ? `In ${plural(inW, 'week')}` : 'This week'}</span>${isW ? '<span class="chip gd">Finale</span>' : ''}${peeked ? '<button type="button" class="chip g" data-s4pnow>Back to now ×</button>' : ''}`;
    let act = '';
    if (!inW) act = bookBtn || '';
    else { const big = BIG.includes(e.id); let sk = '';
      if (big && C.skipPlan) { const p = C.skipPlan(c, e.id);
        if (p && p.ok) { const m = p.missed || {}, ms = []; if (m.premierLeague) ms.push(plural(m.premierLeague, 'Premier League night')); (m.majors || []).forEach(x => ms.push((FAM[x.id] || [0, nm(x)])[1])); if (m.playoffs === 'qualified') ms.push('your play-off place'); else if (m.playoffs === 'possible') ms.push('the play-offs');
          sk = `<button type="button" class="s4p-btn" data-s4skip="${esc(e.id)}"><b>Skip to ${esc(FAM[e.id][1])} · week ${wy(p.to)}</b><small>${plural(p.weeks, 'rest week')}, nothing to pay${ms.length ? ' · passes ' + esc(ms.join(', ')) : ''}</small></button>`; }
        else if (p) sk = `<button type="button" class="s4p-btn off" disabled><b>Skip to ${esc(FAM[e.id][1])}</b><small>${esc(p.why || '')}</small></button>`; }
      act = sk || `<p class="s4p-note">On in ${plural(inW, 'week')}, week ${wy(c.week + inW)}.</p>`;
      if (peeked) act += `<button type="button" class="s4p-btn back" data-s4pnow><b>Back to this week${peeked !== true ? ' · ' + esc(peeked) : ''}</b></button>`; }
    return `<div class="s4p-next${isW ? ' wo' : ''}"><div class="art" style="background-image:url(${art(e.id)})"><span class="ch">${chips}</span>
      <span class="nm">${esc(nm(e))}<small>${esc(e.where)}</small></span></div>
      <div class="nb"><div class="facts">${facts(e, M.L, c.week + (inW || 0)).map(([i, b, s]) => `<div class="fact">${i}<b>${esc(b)}</b><small>${s}</small></div>`).join('')}</div>
        <div class="win">${ICO.cup}<span><b>Win it:</b> ${isW ? 'World Champion, and Champion’s Year' : 'a title for your shelf'} · <b>${kmoney(win)}</b></span></div>
        <div class="why${isW ? ' big' : ''}">${isW ? ICO.flag : ICO.star}<span>${isW ? 'Last 16 or better keeps your place. Out before that and it’s the Pro Tour floor again.' : esc(WHY[e.id] || '')}</span></div>
        <div class="cost"><span>${e.funded && !cost ? 'Trip' : 'Entry + travel'} <b>${e.funded && !cost ? 'paid' : money(cost)}</b></span><span>Leaves <b>${money(c.bank - cost)}</b></span></div>
        ${act}</div></div>`;
  }
  function yearStrip(c, C, M, sel) {
    const pct = w => ((w - 1) / 52 * 100).toFixed(2), wd = n => (n / 52 * 100).toFixed(2);
    const pl = C.eventOf('pl_night'), plA = pl && pl.span ? pl.span[0] : 0, plB = pl && pl.span ? pl.span[1] : 0;
    const pins = ['wc_pairs', 'matchplay', 'grand_slam', 'worlds'].map(id => { const e = C.eventOf(id); if (!e || (e.s4 && !C.isS4())) return null; const k = M.lane.findIndex(ids => ids.includes(id)); return { id, w: k < 0 ? (id === 'worlds' ? 52 : e.s4at || 52) : k + 1 }; }).filter(Boolean);
    const plOn = id => sel && sel.id === id;
    return `<div class="s4p-year" aria-label="The year at a glance. Tap a big night to look at it."><div class="track">
      ${plA ? `<button type="button" class="blk${plB < M.w0 ? ' past' : ''}${plOn('pl_night') ? ' sel' : ''}" style="left:${pct(plA)}%;width:${wd(plB - plA + 1)}%" data-s4pw="pl_night" aria-pressed="false" aria-label="Premier League nights, weeks ${plA} to ${plB}">PL nights</button>` : ''}
      ${pins.map(p => `<button type="button" class="pin ${FAM[p.id][0]}${p.w < M.w0 ? ' past' : ''}${plOn(p.id) ? ' sel' : ''}" style="left:${pct(p.w)}%" data-s4pw="${p.id}" aria-pressed="false" aria-label="${FAM[p.id][1]}, week ${p.w}">${p.id === 'worlds' ? ICO.cup : ''}<span>${FAM[p.id][1]}</span></button>`).join('')}
      <div class="yn" style="left:${((M.w0 - .5) / 52 * 100).toFixed(2)}%"><span>You</span></div></div>
      <div class="tour">${M.lane.map((ids, k) => `<i class="${ids.includes('pt_euro') ? 'eu' : ids.includes('pt_floor') ? 'pt' : ''}${k + 1 < M.w0 ? ' past' : ''}"></i>`).join('')}</div>
      <div class="months">${MON.map(m => `<span>${m}</span>`).join('')}</div>
      <div class="key"><span><i class="pt"></i>Pro Tour + <i class="eu"></i>Euro Tour every few weeks · tap a big night</span></div></div>`;
  }
  function screen(c, C, keep) {
    const M = model(c, C);
    const top = M.now[0] || null;
    const ups = M.ups.filter(u => !(top && u.e.id === top.id)).sort((a, b) => (BIG.includes(b.e.id) - BIG.includes(a.e.id)) || a.w - b.w);
    const nextUp = top ? null : M.ups.slice().sort((a, b) => a.w - b.w || rank(a.e.id) - rank(b.e.id))[0] || null;
    const heroE = top || (nextUp && nextUp.e), inW = top ? 0 : nextUp ? nextUp.w - c.week : 0;
    if (!heroE) return null;   // nothing on or coming this year: the Circuit's own card (and its button) stays
    const book = id => keep.book[id] || '';
    // the skip: Engine's button (its rules and dialog), now on the hero; only on a week with no big night on
    let skip = ''; try { skip = HUB.skipButton ? HUB.skipButton(c, C, M.cal) : ''; } catch (e) {}
    const others = M.now.slice(1);
    const so = `<div class="s4p-sofar"><div><b>${M.titles}</b><small>${M.titles === 1 ? 'title' : 'titles'}</small></div><div><b>${kmoney(M.won)}</b><small>won this year</small></div>
      <div><b>${M.best ? FINS[M.best.fin] || M.best.fin : '–'}</b><small>${M.best ? esc((FAM[M.best.id] || [0, nm(M.best)])[1]) : 'best finish'}</small></div></div>`;
    let heroH = '';
    if (heroE) heroH = hero(c, C, M, heroE, inW, top ? book(top.id) + skip : '', false);
    if (!top) heroH = heroH.replace(/<\/div><\/div>$/, (keep.rest || '') + (nextUp && BIG.includes(nextUp.e.id) ? '' : skip) + '</div></div>');
    const also = others.length ? `<span class="s4h-k s4p-lbl">Also this week</span><div class="s4p-also">${others.map(e => `<div class="s4p-arow" style="--c:var(--c-${FAM[e.id] ? FAM[e.id][0] : 'pt'})"><span class="th" style="background-image:url(${art(e.id)})"></span>
      <span class="tx"><b>${esc(nm(e))}</b><small>Winner ${kmoney(C.prizeFor(e, 'W'))} · ${e.funded && !e.cost ? 'trip paid' : money(e.cost)}</small></span>${book(e.id)}</div>`).join('')}</div>` : '';
    const hl = ups.filter(u => u.e.id !== 'worlds').slice(0, 3);
    const hls = hl.length ? `<div class="s4p-lbl"><span class="s4h-k">Highlights</span><span class="s4h-k">weeks away</span></div><div class="s4p-up">${hl.map(u => `<button type="button" class="s4p-row" style="--c:var(--c-${FAM[u.e.id][0]})" data-s4pw="${u.e.id}"><span class="th" style="background-image:url(${art(u.e.id)})"></span><span class="tx"><b>${esc(nm(u.e))}</b><small>Winner ${kmoney(C.prizeFor(u.e, 'W'))}${BIG.includes(u.e.id) ? ' · big night' : ''}</small></span><span class="wk">${u.w - c.week}<small>wk ${wy(u.w)}</small></span></button>`).join('')}</div>` : '';
    const wIn = M.ww != null ? M.ww - c.week : null;
    const fin = heroE && heroE.id === 'worlds' || wIn == null ? '' : `<button type="button" class="s4p-fin" data-s4pw="worlds"><span class="th" style="background-image:url(${art('worlds')})"></span><span class="tx"><b>The Worlds</b><small>Win it: World Champion</small><span class="bar"><i style="width:${Math.round(M.w0 / 52 * 100)}%"></i></span></span><span class="wk">${wIn}<small>${wIn === 1 ? 'week' : 'weeks'}</small></span></button>`;
    return `<section class="s4p" data-s4p="1"><div class="s4p-ttl"><h2><small>Your season</small>The Palace</h2><div class="wk"><small>Week</small>${M.w0}<span>/52</span></div></div>
      ${so}${yearStrip(c, C, M, heroE)}<div class="s4p-hero" data-s4phero>${heroH}</div><div class="s4p-peek" data-s4ppeek hidden></div>${also}${hls}${fin}</section>`;
  }
  // a peek: the hero shows a future event (no booking); "Back to now" restores the real hero (its wired buttons are kept, only hidden)
  function peek(id) {
    const C = CI(), c = ST(), root = document.querySelector('#rbApp .s4p'); if (!C || !c || !root) return;
    const M = model(c, C), u = M.ups.find(x => x.e.id === id), now = M.now.find(e => e.id === id);
    const h = root.querySelector('[data-s4phero]'), p = root.querySelector('[data-s4ppeek]');
    if (now || !u) return unpeek();
    p.innerHTML = hero(c, C, M, u.e, u.w - c.week, '', M.now[0] ? nm(M.now[0]) : true); p.hidden = false; h.hidden = true; root.dataset.s4pfrom = id;
    root.querySelectorAll('[data-s4pw]').forEach(b => { b.classList.toggle('sel', b.dataset.s4pw === id); b.setAttribute('aria-pressed', String(b.dataset.s4pw === id)); });
    try { p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    try { const f = p.querySelector('.nm'); f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } catch (e) {}
  }
  function unpeek() { const root = document.querySelector('#rbApp .s4p'); if (!root) return; const h = root.querySelector('[data-s4phero]'), p = root.querySelector('[data-s4ppeek]');
    p.hidden = true; p.innerHTML = ''; h.hidden = false; root.querySelectorAll('[data-s4pw]').forEach(b => { b.classList.remove('sel'); b.setAttribute('aria-pressed', 'false'); });
    // focus goes back to what opened the peek (the pin or highlight), else the hero's action
    const from = root.dataset.s4pfrom; delete root.dataset.s4pfrom; const t = (from && root.querySelector(`[data-s4pw="${from}"]`)) || h.querySelector('button'); try { t && t.focus({ preventScroll: true }); } catch (e) {} }
  document.addEventListener('click', ev => { const t = ev.target && ev.target.closest && ev.target.closest('#rbApp .s4p [data-s4pw], #rbApp .s4p [data-s4pnow]'); if (!t) return;
    ev.preventDefault(); if (t.hasAttribute('data-s4pnow')) unpeek(); else peek(t.dataset.s4pw); });

  // when it takes over: the Palace, This week, nothing live, not broke, not the road back to the DPNZ Tour (those keep the Circuit's own cards)
  function applies(c, C, f) {
    if (!C.isS4 || !C.isS4() || c.live || c.level !== C.LEVELS.length - 1 || C.LEVELS[c.level].id !== 'palace') return false;
    const tab = f.querySelector('[data-s3sub][aria-selected="true"]'); if (tab && tab.dataset.s3sub !== 'week') return false;
    if (f.querySelector('.s3-broke, .s3-bk, .s3-restback, [data-s3="rec"], [data-s3="mm"]')) return false;
    try { if (C.broke(c)) return false; } catch (e) {}
    return true;
  }
  function reshape(html) {
    const C = CI(), c = ST(); if (!C || !c || !html) return html;
    const t = document.createElement('template'); t.innerHTML = html; const f = t.content;
    if (!applies(c, C, f)) return html;
    // keep the Circuit's own action buttons (their data-s3* attributes are what rb/s3.js wires), restyled
    const keep = { book: {}, rest: '' };
    f.querySelectorAll('[data-s3book]').forEach(b => { const id = b.dataset.s3book, e = C.eventOf(id); b.removeAttribute('class'); b.className = 's4p-btn main';
      b.innerHTML = `<b>${id === 'worlds' ? 'Walk on at the Palace' : 'Play now'}</b><small>${esc(nm(e || {}))}</small>`; keep.book[id] = b.outerHTML; });
    f.querySelectorAll('article button[disabled], article .s4h-book.off').forEach(b => { const a = b.closest('article'), h = a && a.querySelector('h3'); const e = C.calendar(c).find(x => h && x.n === h.textContent.trim());
      if (e && !keep.book[e.id]) keep.book[e.id] = `<button type="button" class="s4p-btn main off" disabled><b>Need ${money(e.cost)}</b><small>you have ${money(c.bank)}</small></button>`; });
    const rest = f.querySelector('[data-s3="rest"]'); if (rest) { rest.className = 's4p-btn main'; const sm = rest.querySelector('small'); keep.rest = rest.outerHTML; }
    // the week body (everything after the tab row up to the records) becomes the season screen; the career card's ladder goes (the Palace is the top)
    const row = f.querySelector('.s4h-secrow') || f.querySelector('.rb-seg'); if (!row) return html;
    let n = row.nextSibling; const gone = [];
    while (n) { if (n.nodeType === 1 && (n.id === 's3Bl' || n.id === 's3Hi' || (n.querySelector && n.querySelector('#s3Bl, #s3Hi')))) break; gone.push(n); n = n.nextSibling; }
    gone.forEach(x => x.remove());
    const scr = screen(c, C, keep); if (!scr) return html;
    if (keep.rest && !scr.includes('data-s3="rest"')) return html;   // never lose the rest week's own way on
    const box = document.createElement('template'); box.innerHTML = scr; const sec = box.content.firstElementChild;
    // the career card (ladder, points) has nothing to climb at the top: the season title takes its place; a debt line comes along
    const card = f.querySelector('.s4h-car, .s3-lv'), ttl = sec.querySelector('.s4p-ttl');
    if (card) { const warn = card.querySelector('.s3-warn'); if (warn) ttl.after(warn); card.replaceWith(ttl); } 
    const k = row.querySelector && row.querySelector('.s4h-k'); if (k) k.textContent = '';
    row.after(sec);
    return t.innerHTML;
  }
  const _view = UI.view;
  UI.view = function (tab) { const h = _view.apply(this, arguments); if (tab !== 'circuit') return h; try { return reshape(h); } catch (e) { console.warn('s4 palace', e); return h; } };
  window.TOPS_S4PALACE = { model, reshape, applies };
})();
