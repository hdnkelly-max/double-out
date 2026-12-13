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
    const rec = o.rec || {}, prize = rec.prize | 0, ret = rec.ret | 0;
    const entry = o.recovery ? 0 : (rec.cost | 0);
    const repaid = Math.max(0, (o.debtPre | 0) - (o.debtPost | 0));
    const prior = Math.max(0, o.sponsorPrior | 0), sponsor = Math.max(0, o.sponsor | 0) + prior;   /* the sponsor line is the whole night: earlier matches (kept per event) plus this one */
    const before = (o.bankPre | 0) + entry - prior;   /* the bank before booking: entry went out, earlier sponsor pay came in after it */
    const bank = o.bankNow | 0, change = bank - before;
    const lines = (-entry) + prize - repaid + ret + sponsor, other = change - lines;
    const rows = [];
    if (entry > 0) rows.push({ k: 'entry', amt: -entry });
    if (prize > 0) rows.push({ k: 'prize', amt: prize, pace: rec.pace | 0, fin: rec.fin, level: rec.level | 0 });
    if (ret > 0) rows.push({ k: 'retainer', amt: ret, by: rec.retBy || '' });
    if (sponsor > 0) rows.push({ k: 'sponsor', amt: sponsor });
    if (repaid > 0) rows.push({ k: 'debt', amt: -repaid });
    if (other) rows.push({ k: 'other', amt: other, promo: !!o.up });
    return { rows, before, bank, change, sum: rows.reduce((s, r) => s + r.amt, 0), entry, prize, ret, repaid, sponsor, other };
  }

  /* ---------- the night's sponsor pay for earlier matches, kept per event in our own key (a page reload sits between matches) ---------- */
  const rdNight = () => { try { return JSON.parse(root.localStorage.getItem(NIGHT) || 'null'); } catch (e) { return null; } };
  const nightGet = key => { const n = rdNight(); return n && n.key === key ? n.sp | 0 : 0; };
  const nightAdd = (key, d) => { try { const n = rdNight(), cur = n && n.key === key ? n.sp | 0 : 0; root.localStorage.setItem(NIGHT, JSON.stringify({ key, sp: cur + (d | 0) })); } catch (e) {} };

  /* ---------- raw: the figures only the result call can see (bank and debt before and after it), kept in memory for the screen ---------- */
  const RAW = { last: null };
  const spSigned = () => { try { return typeof save !== 'undefined' && !!(save && save.sp && save.sp.id); } catch (e) { return false; } };   /* sponsor pay can only exist while a sponsor is signed */
  function wrap(E) {
    if (!E || typeof E.result !== 'function' || E.result._hs) return false;
    const orig = E.result;
    const w = function (c, won) {
      let pre = null; try { const lv = c && c.live; pre = c && lv ? { key: lv.id + '|' + (c.week | 0) + '|' + (lv.rot || 0), bank: c.bank | 0, debt: c.debt | 0, recovery: !!lv.recovery, prior: 0 } : null; if (pre) pre.prior = nightGet(pre.key); } catch (e) { pre = null; }
      const r = orig.apply(this, arguments);
      try { if (pre && r) { const rec = r.done ? (c.history || [])[(c.history || []).length - 1] : null;
          if (r.done && rec) RAW.last = { key: pre.key, id: rec.id, week: rec.week, bankPre: pre.bank, debtPre: pre.debt, debtPost: c.debt | 0, bankPost: c.bank | 0, recovery: pre.recovery, prior: pre.prior, up: !!r.up, grant: r.up ? r.up.grant | 0 : 0, rec: Object.assign({}, rec) };
          else if (!r.done) { const post = c.bank | 0, key = pre.key; setTimeout(() => { try { const k = root.career && career(); const d = k && spSigned() ? (k.bank | 0) - post : 0; if (d > 0) nightAdd(key, d); } catch (e) {} }, 0); } } } catch (e) {}
      return r; };
    Object.keys(orig).forEach(k => { try { w[k] = orig[k]; } catch (e) {} }); w._hs = 1; E.result = w; return true; }

  /* ---------- the result screen block ---------- */
  const I = {
    entry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2.4"/></svg>',
    prize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/></svg>',
    sponsor: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
    debt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    other: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>',
    bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>'
  };
  const brandOf = id => { try { const s = root.TOPS_SPONSORS && TOPS_SPONSORS.BY && TOPS_SPONSORS.BY[id]; return s ? s.brand : ''; } catch (e) { return ''; } };
  const finName = f => { try { return (root.TOPS_CIRCUIT && TOPS_CIRCUIT.FIN_NAME && TOPS_CIRCUIT.FIN_NAME[f]) || ''; } catch (e) { return ''; } };
  const LAB = { entry: 'Entry fee', prize: 'Prize', retainer: 'Sponsor retainer', sponsor: 'Sponsor pay', debt: 'Debt repaid', other: 'Bonus' };
  function rowHtml(r) {
    const dir = r.amt < 0 ? 'out' : 'in', gold = r.k === 'prize' && r.fin === 'W' && r.level >= TOP_LEVEL;
    let sub = '';
    if (r.k === 'prize') sub = [finName(r.fin), r.pace ? 'incl. ' + money(r.pace) + ' catch-up' : ''].filter(Boolean).join(' · ');
    else if (r.k === 'retainer') sub = brandOf(r.by);
    else if (r.k === 'sponsor') { try { sub = brandOf((typeof save !== 'undefined' && save && save.sp && save.sp.id) || ''); } catch (e) { sub = ''; } }
    else if (r.k === 'other') sub = r.promo ? 'Promotion' : '';
    const logo = (r.k === 'retainer' && r.by) ? `<img alt="" src="s3/sponsors/${String(r.by).replace(/[^a-z0-9_-]/gi, '')}.webp" onerror="this.remove()">` : '';
    const ic = r.k === 'retainer' ? I.sponsor : I[r.k];
    return `<li class="hs-r ${dir}${gold ? ' gold' : ''}" data-k="${r.k}" data-amt="${r.amt}"><span class="hs-i">${ic}${logo}</span><span class="hs-l">${LAB[r.k]}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b class="hs-a">${signed(r.amt)}</b></li>`; }
  function blockHtml(L) {
    const up = L.change > 0;
    return `<h3 class="hs-h">Tonight’s money</h3><ul class="hs-lines">${L.rows.map(rowHtml).join('')}</ul>
      <div class="hs-bank${up ? ' up' : L.change < 0 ? ' down' : ''}" data-before="${L.before}" data-bank="${L.bank}" data-change="${L.change}"><span class="hs-i">${I.bank}</span>
        <span class="hs-l">Bank<small>${money(L.before)} before, ${money(L.bank)} now</small></span><b class="hs-a">${L.change === 0 ? '$0' : signed(L.change)}</b></div>`; }

  let SHOWN = '';
  const bankNow = () => { try { return career().bank | 0; } catch (e) { return 0; } };
  const raw = () => { const R = RAW.last; if (!R) return null; try { const c = career().circuit, h = c && c.history && c.history[c.history.length - 1]; return h && h.id === R.id && h.week === R.week ? R : null; } catch (e) { return null; } };
  function currentLedger() {
    const R = raw(); if (!R) return null;
    let s3res = null; try { s3res = typeof S !== 'undefined' && S ? S.s3res : null; } catch (e) {} if (!s3res || !s3res.done) return null;
    const now = bankNow(), spThis = spSigned() ? Math.max(0, now - R.bankPost) : 0;   /* what moved the bank after the result call and before this screen: the sponsor module's pay for this match */
    return ledger({ rec: R.rec, bankPre: R.bankPre, debtPre: R.debtPre, debtPost: R.debtPost, recovery: R.recovery, bankNow: now, sponsor: spThis + 0, sponsorPrior: R.prior, up: R.up });
  }
  function paintResult() {
    const app = document.getElementById('rbApp'); if (!app || app.hidden || !app.classList.contains('rb-resmode')) return;
    const rw = app.querySelector('.rb-scr .rbw-rw'); if (!rw || app.querySelector('.hs-set')) return;
    const R = raw(); const L = currentLedger(); if (!L || !R) return;
    /* sponsor pay for THIS match is bank movement after the result call: it is not in the earlier-matches total, so the before figure must not count it.
       ledger() already adds it as a line and takes the bank now, so before = bankPre + entry - prior holds. */
    const sec = document.createElement('section'); sec.className = 'hs-set'; sec.setAttribute('aria-label', 'Tonight’s money'); sec.innerHTML = blockHtml(L);
    const sk = R.key; let hold = false; try { hold = SHOWN !== sk && (!!(root.TOPS_S4CASH && TOPS_S4CASH.active && TOPS_S4CASH.active()) || document.documentElement.classList.contains('bs-hold')); } catch (e) {}
    if (hold) { sec.classList.add('hs-wait'); const go = () => { SHOWN = sk; sec.classList.remove('hs-wait'); root.removeEventListener('s4cash:done', go); }; root.addEventListener('s4cash:done', go); setTimeout(go, 4500); }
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
    document.body.classList.add('hubsettle');
    let q = 0; const go = () => { if (q) return; q = setTimeout(() => { q = 0; try { paintHub(); paintResult(); } catch (e) {} }, 60); };
    new MutationObserver(go).observe(document.body, { childList: true, subtree: true }); go(); }
  function install(E, force) { ON = force == null ? readFlag() : !!force; if (!ON) return false; return wrap(E); }
  const API = { DEFAULT_ON, ledger, install, wrap, raw: RAW, nightGet, nightAdd, on: () => ON, current: currentLedger };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (!readFlag()) { root.TOPS_HUBSETTLE = { on: false }; return; }
  root.TOPS_HUBSETTLE = API;
  if (root.TOPS_CIRCUIT) install(root.TOPS_CIRCUIT, true);
  if (document.body) ui(); else document.addEventListener('DOMContentLoaded', ui);
})(typeof window !== 'undefined' ? window : this);
