/* S4 NIGHT-END SETTLEMENT (Experience, backlog 53; behind ?settle=1, S4 only; flag off = nothing runs, nothing is added).
   When an event ends (the last match of the night: S.s3res.done), the debrief used to show one prize number and, with ?spret=1, one retainer line.
   Money went in and out in three places (entry at booking, prize and retainer at the end) and the bank figure was nowhere on the same screen.
   This replaces the debrief's prize text with one ledger that adds up to the bank change:
     entry (out, white) + prize (in, green; gold only for a top-tier title) + sponsor retainer (in, green) - debt repaid (out, white) = bank change,
     then two bars: the bank before the night and the bank now.
   Nothing here changes a money amount, the save, the throw or the debrief's own code: it reads career().circuit.history (the engine's own record of this
   event: cost, prize, ret), career().bank and career().circuit.debt, and edits the debrief node after tc/s4loop.js has drawn it.
   The "before" bank comes from a snapshot taken while the night's match is on screen (bank and debt do not move during an event), kept in
   localStorage 'tops_settle_snap' (our own key, never the save). Without a snapshot it is worked back from the bank now, so the lines still add up. */
(function () {
  'use strict';
  const FLAG = (() => { try { return new URLSearchParams(location.search).get('settle') === '1'; } catch (e) { return false; } })();
  if (!FLAG || window.TOPS_SETTLE_LOADED) return; window.TOPS_SETTLE_LOADED = true; /* flag off: nothing is defined, not even the marker */
  const SNAP = 'tops_settle_snap', TOP_LEVEL = 4; /* gold only for winning an event at level 4 (Trans-Tasman) or above */
  const money = n => '$' + Math.round(Math.abs(+n || 0)).toLocaleString('en-NZ');
  const signed = n => (n < 0 ? '−' : '+') + money(n);
  const ok = () => { try { return !!window.TOPS_S4FLAG && typeof S !== 'undefined' && S && typeof career === 'function'; } catch (e) { return false; } };
  const rdSnap = () => { try { return JSON.parse(localStorage.getItem(SNAP) || 'null'); } catch (e) { return null; } };

  /* snapshot: once per event while its match is live; bank and debt are fixed from booking to the last result */
  function snap() { try { if (!ok() || !S.s3 || S.done || S.practice) return; const c = career(), k = c && c.circuit; if (!k || !k.live) return;
    const o = rdSnap(), id = k.live.id, wk = k.week | 0; if (o && o.id === id && o.week === wk) return;
    localStorage.setItem(SNAP, JSON.stringify({ id, week: wk, bank: c.bank | 0, debt: k.debt | 0, rec: k.live.recovery ? 1 : 0 })); } catch (e) {} }
  setInterval(snap, 1200);

  /* the night's figures from the engine's own record. null when this match did not end the event. */
  function data() {
    const c = career(), k = c && c.circuit, h = k && k.history && k.history[k.history.length - 1];
    if (!h || !S.s3res || !S.s3res.done || !S.s3 || h.id !== S.s3.id) return null;
    const prize = h.prize | 0, ret = h.ret | 0, sn = rdSnap(), has = !!(sn && sn.id === h.id && sn.week === h.week);
    const credit = has ? !!sn.rec : !!S.s3.recovery, entry = credit ? 0 : (h.cost | 0); /* a recovery entry goes on the debt, not out of the bank */
    const debtNow = k.debt | 0, bank = c.bank | 0;
    const repaid = has ? Math.max(0, (sn.debt | 0) - debtNow) : (debtNow > 0 ? Math.round(prize / 2) : 0);
    const before = has ? (sn.bank | 0) + entry : bank - prize - ret + entry + repaid;
    const change = bank - before;
    const other = change - (prize + ret - entry - repaid); /* anything else that moved the bank tonight, so the lines always add up */
    const lv = h.level | 0, top = h.fin === 'W' && lv >= TOP_LEVEL && prize > 0;
    let fin = ''; try { fin = (window.TOPS_CIRCUIT && TOPS_CIRCUIT.FIN_NAME && TOPS_CIRCUIT.FIN_NAME[h.fin]) || ''; } catch (e) {}
    let sp = ''; try { sp = h.retBy || ''; } catch (e) {}
    return { entry, prize, ret, repaid, other, before, bank, change, top, fin, sp, credit };
  }

  const I = {
    entry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2.4"/></svg>',
    prize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/></svg>',
    sponsor: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
    debt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    other: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>',
    bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>'
  };
  const row = (cls, icon, label, sub, amt) => `<li class="st-r ${cls}"><span class="st-i">${icon}</span><span class="st-l">${label}${sub ? `<small>${sub}</small>` : ''}</span><b class="st-a">${amt}</b></li>`;

  function paint(d) {
    const st = []; /* [dir, amount] for the test and the stills */
    const rows = [];
    if (d.entry > 0) { rows.push(row('out', I.entry, 'Entry', '', signed(-d.entry))); st.push(-d.entry); }
    if (d.prize > 0) { rows.push(row(d.top ? 'gold' : 'in', I.prize, 'Prize', d.fin, signed(d.prize))); st.push(d.prize); }
    if (d.ret > 0) { const img = d.sp ? `<img alt="" src="s3/sponsors/${String(d.sp).replace(/[^a-z0-9_-]/gi, '')}.webp" onerror="this.remove()">` : ''; rows.push(row('in', I.sponsor + img, 'Sponsor', '', signed(d.ret))); st.push(d.ret); }
    if (d.repaid > 0) { rows.push(row('out', I.debt, 'Debt paid', '', signed(-d.repaid))); st.push(-d.repaid); }
    if (d.other) { rows.push(row(d.other > 0 ? 'in' : 'out', I.other, 'Bonus', '', signed(d.other))); st.push(d.other); }
    const mx = Math.max(d.before, d.bank, 1), pb = Math.max(2, Math.round(d.before / mx * 100)), pa = Math.max(2, Math.round(d.bank / mx * 100));
    const up = d.change > 0, flat = d.change === 0;
    return `<ul class="st-lines">${rows.join('')}</ul>
      <div class="st-bank ${up ? 'up' : 'flat'}" data-change="${d.change}">
        <span class="st-i">${I.bank}</span>
        <div class="st-bars"><div class="st-bar was"><i style="width:${pb}%"></i><em>${money(d.before)}</em></div><div class="st-bar now"><i style="width:${pa}%"></i><em>${money(d.bank)}</em></div></div>
        <b class="st-a st-chg">${flat ? '$0' : signed(d.change)}</b>
      </div>`;
  }

  function apply(root) {
    try {
      if (!ok() || !root || root.querySelector('.st-wrap')) return;
      const d = data(); if (!d) return;
      const pz = root.querySelector('.s4d-pz'); if (!pz) return;
      root.classList.add('s4st'); const wrap = document.createElement('div'); wrap.className = 'st-wrap'; wrap.innerHTML = paint(d);
      pz.replaceWith(wrap);
      const ch = root.querySelector('.s4d-chips'); if (ch) ch.hidden = true;
      window.TOPS_SETTLE_LAST = d;
    } catch (e) {}
  }
  /* the debrief is appended to <body> by tc/s4loop.js; edit it as soon as it lands */
  try { new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n && n.id === 's4deb') apply(n); }).observe(document.body || document.documentElement, { childList: true }); } catch (e) {}
  window.TOPS_SETTLE = { data, snap };
})();
