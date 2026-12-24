/* S4 HUB FIRST + NIGHT SETTLEMENT (backlog 47 and 53). DEFAULT ON, kill switch ?hubsettle=0 (remembered for the tab; ?hubsettle=1 turns it back on).
   Off = src: this file installs nothing (no wrapper, no observer, no class, no timer).
   Display and ordering only. No money maths, no save, no auth, no boot code: every figure shown is read from a value the game already holds.

   47  HUB INFORMATION HIERARCHY. The Home tab read: room, house strip, rival card, then tonight's card with a bare Play button.
       Now: room, tonight's card (event, what you can win, Play, then what to do first), then everything else, the house strip last.
       Stakes (tc/s4feed.js fixtures(), read only): prize for a win, XP for a win, and what is on the line (Move up / Tour Card) or the event's points.
       Preparation (two chips at most): spend stat points (proxies the existing Spend row) and practise (the last match's weakest double, else a warm-up).
       Taps from Home to the next match: Play tonight is one tap (the confirm sheet, only when the entry is over half the bank, makes two). Nothing here adds a tap.
   53  NIGHT-END SETTLEMENT. When an event ends the result screen showed one prize figure; the entry fee went out at booking, the retainer and sponsor pay came in on
       other screens and the bank was never on the same screen. Now one block under the prize: entry (out), prize (in), debt repaid (out), sponsor (in), bonus,
       then the bank before the night and now with the change. Every line is a value the game already holds:
         entry   history row .cost (what booking took out of the bank; a recovery entry goes on the debt, so 0 here)
         prize   history row .prize (includes the Pub catch-up pay when ?pace is on)
         retainer history row .ret, brand .retBy
         debt    the circuit's debt before and after the result call
         sponsor the bank movement of the sponsor module's own per-match pay (measured around the tops:s3 event, kept per event in our own storage key)
         bonus   whatever else moved the bank at the finish (a promotion grant), so the lines always add up to the change.
       The change is bank now minus bank before the night, and it equals the sum of the lines by construction; tests/s4-hubsettle*.js assert it against a bank
       captured independently before booking.
   Reward queue (backlog 60): this adds no overlay, toast or notice. The block is inline on the result screen, fades in after the prize count-up has finished
   (TOPS_S4CASH s4cash:done, or at once when there is no count-up), so it never overlaps a celebration. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the one line a release flips. ?hubsettle=1 / ?hubsettle=0 in the page still override it for a test
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('hubsettle'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_hubsettle', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_hubsettle'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const NIGHT = 'tops_hs_night', TOP_LEVEL = 4;   /* gold only for winning an event at level 4 (Trans-Tasman) or above */
  const money = n => '$' + Math.round(Math.abs(+n || 0)).toLocaleString('en-NZ');
  const signed = n => (n < 0 ? '−' : '+') + money(n);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- pure: the night's lines. o = { rec, bankPre, debtPre, debtPost, recovery, bankNow, sponsor, up } ---------- */
  function ledger(o) {
    const rec = o.rec || {}, prize = rec.prize | 0, ret = rec.ret | 0, bar = Math.max(0, rec.bar | 0);   /* bar: S5, your place's takings for the week (tc/club.js) */
    const entry = o.recovery ? 0 : (rec.cost | 0);
    const repaid = Math.max(0, (o.debtPre | 0) - (o.debtPost | 0));
    const prior = Math.max(0, o.sponsorPrior | 0), sponsor = Math.max(0, o.sponsor | 0) + prior;   /* the sponsor line is the whole night: earlier matches (kept per booking) plus this one */
    const exact = o.bank0 != null && isFinite(o.bank0);
    const before = exact ? (o.bank0 | 0) : (o.bankPre | 0) + entry - prior;   /* exact: the bank read at booking. Without it (a recovery entry, a booking made before this page): worked back from the bank at the result call, so it is labelled an estimate */
    const bank = o.bankNow | 0, change = bank - before, grant = Math.max(0, o.grant | 0);
    const lines = (-entry) + prize - repaid + ret + bar + sponsor + grant, other = change - lines;   /* other = anything the game moved that is not itemised here (a shop buy between rounds, a level cash reward): shown as it is, never hidden */
    const rows = [];
    if (entry > 0) rows.push({ k: 'entry', amt: -entry });
    if (prize > 0) rows.push({ k: 'prize', amt: prize, pace: rec.pace | 0, fin: rec.fin, level: rec.level | 0 });
    if (ret > 0) rows.push({ k: 'retainer', amt: ret, by: rec.retBy || '' });
    if (bar > 0) rows.push({ k: 'bar', amt: bar });
    if (sponsor > 0) rows.push({ k: 'sponsor', amt: sponsor });
    if (grant > 0) rows.push({ k: 'promo', amt: grant });
    if (repaid > 0) rows.push({ k: 'debt', amt: -repaid });
    if (other) rows.push({ k: 'other', amt: other });
    return { rows, before, bank, change, exact, sum: rows.reduce((s, r) => s + r.amt, 0), entry, prize, ret, bar, repaid, sponsor, grant, other };
  }

  /* ---------- per-booking notes in our own key (never the save): the bank at booking and sponsor pay from earlier matches (a page reload sits between matches).
     Namespaced by owner (guest or account uid, and the save slot) and booking (event id + week); a new booking overwrites; a finished one is dropped;
     at most MAXB are kept and anything older than MAXAGE goes. Every storage call is wrapped: a throwing localStorage costs the note, never the game. */
  const MAXB = 6, MAXAGE = 14 * 864e5;
  const store = () => (API.localStorage || root.localStorage);
  const ownerNow = () => { try { if (typeof NET !== 'undefined' && NET && NET.user && NET.user.id) return 'u:' + NET.user.id + '/' + slotNow(); } catch (e) {} return 'guest/' + slotNow(); };
  const slotNow = () => { try { return (typeof save !== 'undefined' && save && save.slot) || 'career'; } catch (e) { return 'career'; } };
  const ownerKey = () => (API.owner ? API.owner() : ownerNow());
  const bkey = (c, lv) => ownerKey() + '|' + lv.id + '|' + (c.week | 0);
  const rdAll = () => { try { const o = JSON.parse(store().getItem(NIGHT) || 'null'); return o && o.v === 2 && o.b && typeof o.b === 'object' ? o : { v: 2, b: {} }; } catch (e) { return { v: 2, b: {} }; } };
  const wrAll = o => { try { const now = Date.now(); let ks = Object.keys(o.b).filter(k => !(o.b[k] && now - o.b[k].t < MAXAGE)); ks.forEach(k => delete o.b[k]);
      ks = Object.keys(o.b).sort((x, y) => o.b[y].t - o.b[x].t); ks.slice(MAXB).forEach(k => delete o.b[k]); store().setItem(NIGHT, JSON.stringify(o)); } catch (e) {} };
  const bookGet = k => { try { return rdAll().b[k] || null; } catch (e) { return null; } };
  const bookSet = (k, rec) => { try { const o = rdAll(); o.b[k] = Object.assign({ t: Date.now(), bank0: null, sp: 0 }, rec); wrAll(o); } catch (e) {} };
  const bookDrop = k => { try { const o = rdAll(); if (o.b[k]) { delete o.b[k]; wrAll(o); } } catch (e) {} };
  const nightGet = k => { const r = bookGet(k); return r ? r.sp | 0 : 0; };

  /* ---------- raw: the figures only the result call can see (bank and debt before and after it), kept in memory for the screen ---------- */
  const RAW = { last: null, n: 0 };
  const fault = w => { try { if (API._fault) API._fault(w); } catch (e) { throw e; } };   /* test seam: lets a test make the capture step throw */
  /* Sponsor pay is read from the sponsor module's own record (the contract's `earned` total, and its history entry if the contract ended), never from bank movement: a shop buy,
     another listener or any other cash cannot be mistaken for it. A snapshot is taken at booking, at the result call, and again when the screen is drawn. */
  const takeSp = () => { try { if (typeof save === 'undefined' || !save || !save.sp || !save.sp.id) return null; const sp = save.sp, c = sp.c;
      return { sid: sp.id, f: c ? [c.id, c.lv, c.cap, c.boost, c.small ? 1 : 0].join('|') : '', e: c ? c.earned | 0 : 0, h: Array.isArray(sp.hist) ? sp.hist.length : 0 }; } catch (e) { return null; } };
  const spDelta = (a, b) => { try { if (!b) return 0; if (!a) return Math.max(0, b.e | 0);   /* no sponsor when the night was booked: whatever the new contract has earned since it was signed */
      if (a.f === b.f) return Math.max(0, (b.e | 0) - (a.e | 0));
      if (b.h > a.h) { const x = save.sp.hist[a.h]; return x && x.id === a.sid ? Math.max(0, (x.earned | 0) - (a.e | 0)) + (b.h === a.h + 1 ? b.e | 0 : 0) : 0; }   /* the contract ended or was replaced meanwhile: its history entry holds its final total */
      return 0; } catch (e) { return 0; } };
  /* Both wrappers call the engine function exactly once, outside every try, with the same this and arguments, and return its value untouched; an exception from it
     passes straight through. Everything of ours runs before or after in its own try/catch and can only lose the note. */
  function wrap(E) {
    if (!E || typeof E.result !== 'function' || E.__hs) return false;
    E.__hs = true;
    const orig = E.result, ob = typeof E.book === 'function' ? E.book : null;
    const w = function (c, won) {
      let pre = null; try { fault('capture'); const lv = c && c.live; if (c && lv) { const key = bkey(c, lv), nb = bookGet(key); pre = { key, bank: c.bank | 0, debt: c.debt | 0, recovery: !!lv.recovery, bank0: nb ? nb.bank0 : null, sp0: nb && nb.sp0 ? nb.sp0 : null, sp: takeSp(), owner: ownerKey(), cref: c }; } } catch (e) { pre = null; }
      const r = orig.apply(this, arguments);
      try { fault('after'); if (pre && r) { const h = c.history || [], rec = r.done ? h[h.length - 1] : null;
          if (r.done && rec) { RAW.n++; RAW.last = { n: RAW.n, key: pre.key, id: rec.id, week: rec.week, bankPre: pre.bank, debtPre: pre.debt, debtPost: c.debt | 0, bankPost: c.bank | 0, recovery: pre.recovery, bank0: pre.bank0, owner: pre.owner, cref: pre.cref, hn: h.length, spAt: pre.sp, prior: spDelta(pre.sp0 || pre.sp, pre.sp), up: !!r.up, grant: r.up ? r.up.grant | 0 : 0, rec: Object.assign({}, rec) }; bookDrop(pre.key); }
          } } catch (e) {}
      return r; };
    Object.keys(orig).forEach(k => { try { w[k] = orig[k]; } catch (e) {} }); w._hs = 1; E.result = w;
    if (ob) { const wb = function (c, id) {
        let b0 = null; try { fault('book'); b0 = c ? c.bank | 0 : null; } catch (e) { b0 = null; }
        const r = ob.apply(this, arguments);
        try { if (r && r.ok && b0 != null && c && c.live) { bookSet(bkey(c, c.live), { bank0: b0, sp0: takeSp() }); RAW.last = null; } } catch (e) {}
        return r; };
      Object.keys(ob).forEach(k => { try { wb[k] = ob[k]; } catch (e) {} }); wb._hs = 1; E.book = wb; }
    return true; }

  /* ---------- the result screen block ---------- */
  const I = {
    entry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2.4"/></svg>',
    prize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/></svg>',
    sponsor: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
    bar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h10l-1 15H7zM16 8h3v7h-3.4M7 9h8.6"/></svg>',
    debt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    other: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>',
    bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>'
  };
  const brandOf = id => { try { const s = root.TOPS_SPONSORS && TOPS_SPONSORS.BY && TOPS_SPONSORS.BY[id]; return s ? s.brand : ''; } catch (e) { return ''; } };
  const finName = f => { try { return (root.TOPS_CIRCUIT && TOPS_CIRCUIT.FIN_NAME && TOPS_CIRCUIT.FIN_NAME[f]) || ''; } catch (e) { return ''; } };
  const LAB = { entry: 'Entry fee', prize: 'Prize', retainer: 'Sponsor retainer', bar: 'Over your bar', sponsor: 'Sponsor pay', promo: 'Promotion grant', debt: 'Debt repaid', other: 'Other change' };
  function rowHtml(r) {
    const dir = r.amt < 0 ? 'out' : 'in', gold = r.k === 'prize' && r.fin === 'W' && r.level >= TOP_LEVEL;
    let sub = '';
    if (r.k === 'prize') sub = [finName(r.fin), r.pace ? 'incl. ' + money(r.pace) + ' catch-up' : ''].filter(Boolean).join(' · ');
    else if (r.k === 'retainer') sub = brandOf(r.by);
    else if (r.k === 'sponsor') { try { sub = brandOf((typeof save !== 'undefined' && save && save.sp && save.sp.id) || ''); } catch (e) { sub = ''; } }
    else if (r.k === 'bar') { try { sub = (S && S.barTake && S.barTake.line) || ''; } catch (e) { sub = ''; } }
    else if (r.k === 'other') sub = 'Not itemised';
    const logo = (r.k === 'retainer' && r.by) ? `<img alt="" src="s3/sponsors/${String(r.by).replace(/[^a-z0-9_-]/gi, '')}.webp" onerror="this.remove()">` : '';
    const ic = r.k === 'retainer' ? I.sponsor : I[r.k];
    return `<li class="hs-r ${dir}${gold ? ' gold' : ''}" data-k="${r.k}" data-amt="${r.amt}"><span class="hs-i">${ic}${logo}</span><span class="hs-l">${LAB[r.k]}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b class="hs-a">${signed(r.amt)}</b></li>`; }
  function blockHtml(L) {
    const up = L.change > 0;
    return `<h3 class="hs-h">Tonight’s money</h3><ul class="hs-lines">${L.rows.map(rowHtml).join('')}</ul>
      <div class="hs-bank${up ? ' up' : L.change < 0 ? ' down' : ''}" data-exact="${L.exact ? 1 : 0}" data-before="${L.before}" data-bank="${L.bank}" data-change="${L.change}"><span class="hs-i">${I.bank}</span>
        <span class="hs-l">Bank<small>${money(L.before)} ${L.exact ? 'before booking' : 'before (estimate)'}, ${money(L.bank)} now</small></span><b class="hs-a">${L.change === 0 ? '$0' : signed(L.change)}</b></div>`; }

  let SHOWN = '', HOLD = null;
  const bankNow = () => { try { return career().bank | 0; } catch (e) { return 0; } };
  /* the last finished night is only trusted while it is still THE night on screen: same save owner and slot, same circuit object, same history row (id, week, position) */
  const raw = () => { const R = RAW.last; if (!R) return null; try { const c = career().circuit, h = c && c.history && c.history[c.history.length - 1];
      if (R.owner !== ownerKey() || R.cref !== c || !h || h.id !== R.id || h.week !== R.week || c.history.length !== R.hn || c.live) { if (R.owner !== ownerKey() || R.cref !== c) RAW.last = null; return null; } return R; } catch (e) { return null; } };
  function currentLedger() {
    const R = raw(); if (!R) return null;
    let s3res = null; try { s3res = typeof S !== 'undefined' && S ? S.s3res : null; } catch (e) {} if (!s3res || !s3res.done) return null;
    const now = bankNow(), spThis = spDelta(R.spAt, takeSp());   /* this match's sponsor pay, from the sponsor module's own earned total; any other bank movement since the result call stays in Other change */
    return ledger({ rec: (() => { try { const h = career().circuit.history, x = h[h.length - 1]; return x && x.id === R.id && x.week === R.week && x.bar ? Object.assign({}, R.rec, { bar: x.bar }) : R.rec; } catch (e) { return R.rec; } })(), bankPre: R.bankPre, debtPre: R.debtPre, debtPost: R.debtPost, recovery: R.recovery, bank0: R.bank0, grant: R.grant, bankNow: now, sponsor: spThis, sponsorPrior: R.prior, up: R.up });
  }
  function paintResult() {
    const app = document.getElementById('rbApp'); if (!app || app.hidden || !app.classList.contains('rb-resmode')) return;
    const rw = app.querySelector('.rb-scr .rbw-rw'); if (!rw || app.querySelector('.hs-set')) return;
    const R = raw(); const L = currentLedger(); if (!L || !R) return;
    /* sponsor pay for THIS match is bank movement after the result call: it is not in the earlier-matches total, so the before figure must not count it.
       ledger() already adds it as a line and takes the bank now, so before = bankPre + entry - prior holds. */
    const sec = document.createElement('section'); sec.className = 'hs-set'; sec.setAttribute('aria-label', 'Tonight’s money'); sec.innerHTML = blockHtml(L);
    const sk = R.key + '#' + R.n; let hold = false; try { hold = SHOWN !== sk && (!!(root.TOPS_S4CASH && TOPS_S4CASH.active && TOPS_S4CASH.active()) || document.documentElement.classList.contains('bs-hold')); } catch (e) {}
    if (hold) { sec.classList.add('hs-wait');
      /* one release per night, however often the screen redraws or is left: it clears every waiting block that is on screen now (none if the player has moved on), and the 4.5 s timer does not depend on the block being visible, attached or on the count-up ever finishing */
      if (!HOLD || HOLD.key !== sk) { if (HOLD) { clearTimeout(HOLD.t); root.removeEventListener('s4cash:done', HOLD.go); }
        const go = () => { SHOWN = sk; clearTimeout(h.t); root.removeEventListener('s4cash:done', go); HOLD = null; try { document.querySelectorAll('.hs-set.hs-wait').forEach(e => e.classList.remove('hs-wait')); } catch (e) {} };
        const h = HOLD = { key: sk, go, t: setTimeout(go, 4500) }; root.addEventListener('s4cash:done', go); } }
    else SHOWN = sk;   /* shown once for this event: a redraw of the screen never holds it again */
    const anchor = app.querySelector('.rb-scr .s4rs-pts') ? rw : rw; anchor.after(sec);
    root.TOPS_HS_LAST = { ledger: L, raw: { id: R.id, week: R.week } };
  }

  /* ---------- the hub: stakes and preparation under the Play button ---------- */
  const F = () => root.TOPS_S4FEED;
  function fixtureFor(evId) {
    try { const c = career(), fx = F() && F().fixtures(c); if (!fx || !fx.show) return null; if (fx.live && fx.live.id === evId) return fx.live; return (fx.board || []).find(x => x.id === evId) || null; } catch (e) { return null; } }
  const ptsN = () => { const b = document.querySelector('#lfPts b'); const n = b ? parseInt(b.textContent, 10) : 0; return n > 0 ? n : 0; };
  const dbData = () => { try { const o = JSON.parse(root.localStorage.getItem('tops_lastdeb') || 'null'); return o && o.d >= 1 && o.d <= 20 ? o : null; } catch (e) { return null; } };   /* s4loop.js keeps the last match's worst double here (two modules define TOPS_DEBRIEF.data with different shapes, so read the key) */
  function paintHub() {
    const tn = document.querySelector('#rbApp .s4hh .s4hh-tn'); if (!tn) return;
    const ev = tn.dataset.ev || '', ent = ev ? fixtureFor(ev) : null, n = ptsN(), dd = dbData();
    const key = [ev, ent ? [ent.stakes.winnerPrize, ent.stakes.xp.ifWin, ent.stakes.onTheLine, ent.stakes.winnerPoints].join(',') : '', n, dd ? dd.d : '', tn.querySelector('.s4hh-ch') ? 1 : 0].join('|');
    if (tn.dataset.hs === key && tn.querySelector('.hs-prep')) return;
    tn.querySelectorAll('.hs-stk,.hs-prep').forEach(e => e.remove());
    const hd = tn.querySelector('.hd'), go = tn.querySelector('.s4hh-go'), ch = tn.querySelector('.s4hh-ch');
    tn.dataset.hs = key;
    if (ent && hd) { const s = ent.stakes, line = s.onTheLine ? s.onTheLine : '+' + (s.winnerPoints | 0) + ' pts';
      const stk = document.createElement('ul'); stk.className = 'hs-stk'; stk.setAttribute('aria-label', 'What you can win');
      stk.innerHTML = `<li><small>Win</small><b>${money(s.winnerPrize)}</b></li><li><small>XP</small><b>+${s.xp.ifWin | 0}</b></li><li class="${s.onTheLine ? 'line' : ''}"><small>${s.onTheLine ? 'On the line' : 'Points'}</small><b>${esc(line)}</b></li>`;
      hd.after(stk); }
    const prep = document.createElement('div'); prep.className = 'hs-prep';
    if (go) {
      const chips = []; if (n) chips.push(`<button type="button" class="hs-chip pts" data-hs="pts"><b>${n}</b> <span>stat point${n > 1 ? 's' : ''} to spend</span></button>`);
      chips.push(dd ? `<button type="button" class="hs-chip" data-hh="board"><span>Practise D${dd.d}</span></button>` : `<button type="button" class="hs-chip" data-hh="board"><span>Warm up</span></button>`);
      prep.innerHTML = chips.join(''); if (ch) prep.appendChild(ch); go.after(prep); }
    const lf = document.getElementById('lfPts'); if (lf && n && prep.querySelector('.pts')) lf.classList.add('hs-moved');
  }
  typeof document !== 'undefined' && document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-hs="pts"]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { const lf = document.getElementById('lfPts'); if (lf) lf.click(); else if (typeof TOPS_statPick === 'function') TOPS_statPick(() => showHub()); } catch (x) {} }, true);

  /* ---------- wiring ---------- */
  let ON = false;
  function ui() {
    if (root.__hsUi) return; root.__hsUi = 1;
    document.body.classList.add('hubsettle');
    let q = 0; const go = () => { if (q) return; q = setTimeout(() => { q = 0; try { paintHub(); paintResult(); } catch (e) {} }, 60); };
    /* a hub that was just drawn (every portrait refresh draws it again) gets its stakes and preparation rows in the same step, before the screen shows it. Painted 60 ms later, the whole card
       moved by 43 px each time: the hub jumped, and a tap on Play in that gap landed on the button under it. Anything else that changes still goes through the 60 ms pass. */
    const now = () => { try { const tn = document.querySelector('#rbApp .s4hh .s4hh-tn'); if (tn && !tn.querySelector('.hs-prep')) paintHub(); } catch (e) {} };
    new MutationObserver(() => { now(); go(); }).observe(document.body, { childList: true, subtree: true }); now(); go(); }
  function install(E, force) { ON = force == null ? readFlag() : !!force; if (!ON) return false; return wrap(E); }
  const API = { DEFAULT_ON, loaded: true, ledger, install, wrap, raw: RAW, nightGet, bookGet, bookSet, takeSp, spDelta, ownerNow, MAXB, MAXAGE, on: () => ON, current: currentLedger };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (root.TOPS_HUBSETTLE && root.TOPS_HUBSETTLE.loaded) return;   /* loaded twice (repeated init): the first copy stays in charge */
  if (!readFlag()) { root.TOPS_HUBSETTLE = { on: false }; return; }
  root.TOPS_HUBSETTLE = API;
  if (root.TOPS_CIRCUIT) install(root.TOPS_CIRCUIT, true);
  if (document.body) ui(); else document.addEventListener('DOMContentLoaded', ui);
})(typeof window !== 'undefined' ? window : this);
