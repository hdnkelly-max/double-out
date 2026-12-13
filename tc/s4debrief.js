/* S4 DEBRIEF LEADS WITH WHAT HAPPENED + MONEY WITH A PURPOSE (backlog 25 and 26). DEFAULT ON, kill switch ?debrief=0 (remembered for the tab; ?debrief=1 turns it back on).
   Off = src: this file installs nothing (no observer, no node, no timer).
   Presentation only. It reads S.p[0], S.p[1], S.earned, S.s3res and career().bank/debt that the game already holds, and writes two small nodes into #s4deb.
   It never writes save, auth, throw, scoring or any career value.
   25  One plain sentence under the score: the thing that decided the match (a decider, the averages, the doubles, a 180, a high out). Facts from the match record only.
       The existing "N of your M darts at DX hit the double" insight stays below it, so the doubles fact is not repeated when that insight shows.
   26  The big figure now says what it is and where it went: "Prize money, added to your bank" / "Appearance money, added to your bank" / "Prize money, paid when the event ends".
       One more line says where the money sits now: "Bank now $X" (and "$D debt left" when there is debt). Nothing is shown when there is nothing true to say.
   Sits beside tc/s4hubsettle.js (night settlement block on the rb result screen) and tc/s4pace.js (net-of-entry line): this file only touches #s4deb, adds no overlay or notice,
   and puts its bank line behind the prize count-up (s4cash) so the two never overlap. */
(function (root) {
  'use strict';
  const DEFAULT_ON = true;   // <<< the one line a release flips. ?debrief=1 / ?debrief=0 in the page still override it for a test
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('debrief'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_debrief', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_debrief'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return DEFAULT_ON; };
  const money = n => '$' + Math.round(Math.abs(+n || 0)).toLocaleString('en-NZ');
  const avgOf = p => p && p.darts > 0 && isFinite(p.pts) ? Math.round(p.pts / p.darts * 3 * 10) / 10 : null;
  const nice = n => { n = String(n == null ? '' : n).trim(); return n.length >= 3 && n === n.toUpperCase() && /^[A-Z']+$/.test(n) && /[AEIOUY]/.test(n) ? n.charAt(0) + n.slice(1).toLowerCase() : n; };   /* DAVID to David; MVG, JW and names with spaces stay as they are */

  /* ---------- pure: the lead sentence. o = { won, a, b (legs), name, avgA, avgB, coAtt, coHit, t180, hf, ins (the doubles insight is showing) }. Returns a string or null. ---------- */
  function lead(o) {
    if (!o || !isFinite(o.a) || !isFinite(o.b) || o.a === o.b) return null;
    const n = nice(o.name) || 'your opponent', won = !!o.won, a = o.a | 0, b = o.b | 0;
    if (won !== (a > b)) return null;   /* the screen's own win flag and the legs disagree: say nothing rather than contradict it */
    const f1 = x => (Math.round(x * 10) / 10).toFixed(1), hasAvg = o.avgA != null && o.avgB != null && isFinite(o.avgA) && isFinite(o.avgB);
    const gap = hasAvg ? (won ? o.avgA - o.avgB : o.avgB - o.avgA) : 0, att = o.coAtt | 0, hit = Math.min(o.coHit | 0, att), pct = att ? hit / att : 0;
    if (won) {
      if (a - b === 1 && b >= 1) return `You won it in a decider against ${n}.`;
      if (hasAvg && gap >= 3) return `You out-scored ${n} ${f1(o.avgA)} to ${f1(o.avgB)} on average.`;
      if (!o.ins && att >= 3 && pct >= .4) return `Your doubles won it: ${hit} from ${att} darts at a double.`;
      if ((o.t180 | 0) > 0) return o.t180 === 1 ? 'You hit a 180 on the way.' : `You hit ${o.t180} 180s on the way.`;
      if ((o.hf | 0) >= 100) return `A ${o.hf} finish closed it out.`;
      return b === 0 ? `You took every leg against ${n}.` : `You beat ${n}.`;
    }
    if (b - a === 1 && a >= 1) return `You lost it in a decider against ${n}.`;
    if (hasAvg && gap >= 3) return `${n} averaged ${f1(o.avgB)} to your ${f1(o.avgA)}.`;
    if (!o.ins && att >= 4 && pct < .25) return `You hit ${hit} from ${att} darts at a double.`;
    if (a === 0) return `${n} took every leg.`;
    if (hasAvg) return `The averages were close: you ${f1(o.avgA)}, ${n} ${f1(o.avgB)}.`;
    return `${n} took it.`;
  }

  /* ---------- pure: the money captions. o = { earned, won, circuit (a Circuit match), done (event over), bank, debt } ---------- */
  function captions(o) {
    o = o || {}; const earned = Math.round(+o.earned || 0), out = { why: '', bank: '' };
    /* "Prize money" only where the figure is the prize: a finished Circuit event (S.earned = the event prize). Any other match's figure can include appearance and sponsor pay, so it is "Match earnings". */
    if (o.circuit && o.done === false && earned <= 0) out.why = 'Prize money, paid when the event ends';
    else if (earned > 0) out.why = (o.circuit && o.done === true ? 'Prize money' : 'Match earnings') + ', added to your bank';
    if (o.bank != null && isFinite(o.bank)) out.bank = 'Bank now ' + money(o.bank) + ((+o.debt || 0) > 0 ? ' · ' + money(o.debt) + ' debt left' : '');   /* debt is career().debt read after repayment, so it is what is still owed */
    return out;
  }

  const API = { DEFAULT_ON, lead, captions, avgOf, nice, on: () => readFlag() };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_S4DEBRIEF = API;
  if (typeof document === 'undefined' || !readFlag()) return;

  /* ---------- browser: paint into #s4deb. Every callback is wrapped: a failure here costs this module's lines, never the debrief or the Next match button.
     Our nodes go inside #s4deb, and the observer watches only direct children of body for #s4deb being added, so painting can never trigger itself; d.dataset.s4dbf paints a debrief once. ---------- */
  const gS = () => { try { return typeof S !== 'undefined' ? S : null; } catch (e) { return null; } };   /* the game's globals, read only */
  const gC = () => { try { return typeof career === 'function' ? career() : null; } catch (e) { return null; } };
  const live = el => !!(el && el.isConnected);
  const safe = fn => function () { try { return fn.apply(this, arguments); } catch (e) {} };
  function paint(d) {
    if (!live(d) || d.dataset.s4dbf) return; d.dataset.s4dbf = '1';
    const s = gS(); if (!s || s.practice || !s.p || !s.p[0] || !s.p[1]) return;
    const p0 = s.p[0], p1 = s.p[1], won = p0.legs > p1.legs, hero = d.querySelector('.s4d-hero');
    try {
      if (hero && !hero.querySelector('.s4d-wh')) {
        const t = lead({ won, a: p0.legs, b: p1.legs, name: p1.disp || p1.name, avgA: avgOf(p0), avgB: avgOf(p1), coAtt: p0.coAtt, coHit: p0.coHit, t180: p0.t180, hf: won ? p0.hf : 0, ins: !!hero.querySelector('.s4d-in') });
        if (t) { const el = document.createElement('p'); el.className = 's4d-wh'; el.textContent = t; const big = hero.querySelector('.s4d-big'); if (big && big.nextSibling) hero.insertBefore(el, big.nextSibling); else hero.appendChild(el); }
      }
    } catch (e) {}
    const pz = d.querySelector('.s4d-pz'); if (!pz) return;
    try {
      const r = s.s3res, circuit = !!(s.s3 && r), cap = captions({ earned: s.earned, won, circuit, done: circuit ? !!r.done : true });
      if (cap.why && !pz.querySelector('.s4d-why')) { const el = document.createElement('em'); el.className = 's4d-why'; el.textContent = cap.why; const b = pz.querySelector('b'); if (b && b.nextSibling) pz.insertBefore(el, b.nextSibling); else pz.appendChild(el); }
    } catch (e) {}
    /* the bank line always shows the game's current bank: read after the count-up, again 1.5 s later and when a retainer is paid; a detached screen is left alone */
    const bankLine = safe(() => { if (!live(pz)) return; const c2 = gC(); if (!c2 || !isFinite(c2.bank)) return;
      const txt = captions({ bank: c2.bank, debt: c2.debt }).bank; let el = pz.querySelector('.s4d-bk'); if (!el) { el = document.createElement('em'); el.className = 's4d-bk'; pz.appendChild(el); } if (el.textContent !== txt) el.textContent = txt; });
    const settle = () => { bankLine(); setTimeout(safe(bankLine), 1500); };
    const CA = root.TOPS_S4CASH; let act = false; try { act = !!(CA && CA.active && CA.active()); } catch (e) {}
    if (act) { let done = false; const go = safe(() => { if (done) return; done = true; root.removeEventListener('s4cash:done', go); settle(); }); root.addEventListener('s4cash:done', go); setTimeout(go, 4500); }
    else settle();
    const ret = safe(() => { root.removeEventListener('tops-retainer-paid', ret); setTimeout(safe(bankLine), 300); }); root.addEventListener('tops-retainer-paid', ret);
  }
  const start = safe(() => {
    new MutationObserver(safe(ms => { for (const m of ms) m.addedNodes.forEach(safe(n => { if (n.nodeType === 1 && n.id === 's4deb') setTimeout(safe(() => paint(n)), 0); })); })).observe(document.body, { childList: true });
    const cur = document.getElementById('s4deb'); if (cur) setTimeout(safe(() => paint(cur)), 0);
  });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})(typeof window !== 'undefined' ? window : this);
