/* S4 PACE (first-session reward pacing, backlog 10 and 30; audit-rewards-11dec). Behind ?pace=1. Two small fixes, nothing else moves.
   Off (the default) = src: the module installs nothing, no wrapper, no style, no observer.

   1. THE LOSER'S BANK NO LONGER FREEZES. A Pub first-round exit already pays the entry back plus $5 for your first 5 events (circuit.js firstExitFloor).
      From event 6 a player who keeps losing got the prize ($5) back against a $5 entry: net $0, the bank stuck at $85, and the cheapest home
      item ($60 Flat + $40 cabinet = $100) out of reach for good. With the flag on the same floor carries on to event 12, but only while the
      bank after the top-up would still be $100 or less (it never lifts you past $100), so it is a catch-up and not an income: at most 7 x $5 = $35 over a whole career, and it stops once you can afford
      your first item. Same rule as src otherwise (Pub, first match lost, plain knockout, x01, Season 4).
      Paid by wrapping TOPS_CIRCUIT.result: the extra goes through the same three places the prize does (bank, debt repayment, the history row
      and the returned prize), so every screen that reads the prize reads the real figure.
   2. THE RESULT SAYS WHAT HAPPENED TO THE BANK. "+$5" next to a bank that did not move read as a bug. The entry is paid when you book, the
      prize when you finish, so the honest figure is the net. The result screen gets one line: "$5 prize, $5 entry: net $0. Bank stays at $85."
      plus "Includes $5 catch-up pay" when the floor paid. Every number in it is a real bank movement (prize and catch-up at the finish, entry
      at the booking), and the net is their sum; the bank is read from the save at draw time.
   Own files: this one. Nothing in the save changes shape except history rows gaining `pace` (the catch-up part of that row's prize) when it paid. */
(function (root) {
  'use strict';
  const PACE_DEFAULT_ON = false;   // <<< the one line a release flips. ?pace=1 / ?pace=0 in the page still override it for a test
  const FLOOR_EVENTS = 12;         // the catch-up floor runs while the career has fewer than this many events (src: 5)
  const FLOOR_BONUS = 5;           // entry + this, the same bonus as src
  const BANK_CAP = 100;            // ... and only if the bank (entry already paid) plus the topped-up prize stays at or under this, so it never ends above it: the first home item, Flat $60 + cabinet $40

  let ENABLED = false;
  const readFlag = () => { try { const q = new URLSearchParams(root.location.search).get('pace'); if (q === '1' || q === '0') { try { root.sessionStorage.setItem('tops_pace', q); } catch (e) {} return q === '1'; }
    const s = root.sessionStorage && root.sessionStorage.getItem('tops_pace'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return PACE_DEFAULT_ON; };
  const on = () => ENABLED;

  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');

  // pure: what the floor should add on top of the prize the engine already paid. pre = state before the result; e = the event; prize = what finish() paid.
  function extra(o) {
    const e = o.e; if (!o.s4 || !e || e.level !== 0 || e.noRank || e.kind !== 'ko' || (e.format && e.format.kind !== 'x01')) return 0;
    if (!o.firstMatchLost) return 0;
    if (!(o.hist < FLOOR_EVENTS) || !((o.bank | 0) + (e.entry | 0) + FLOOR_BONUS <= BANK_CAP)) return 0;
    return Math.max(0, (e.entry | 0) + FLOOR_BONUS - (o.prize | 0)); }

  // pure: the result-screen line. p = { prize, cost, extra }, bank = the bank now. Returns '' when there was no entry to explain.
  function lineFor(p, bank) {
    if (!p || !(p.cost > 0)) return '';
    const got = p.got == null ? p.prize | 0 : p.got | 0, owed = (p.prize | 0) - got, net = got - (p.cost | 0), sg = net < 0 ? '-' : '';
    const head = money(p.prize) + ' prize' + (owed > 0 ? ' (' + money(owed) + ' to your debt)' : '') + ', ' + money(p.cost) + ' ' + (p.travel ? 'to play' : 'entry') + ': net ' + sg + money(Math.abs(net));
    return head + (net === 0 ? '. Bank stays at ' : '. Bank ') + (net === 0 ? '' : net > 0 ? 'up to ' : 'down to ') + money(bank) + '.'; }

  function wrap(E) {
    if (!E || typeof E.result !== 'function' || E.result._pace) return false;
    const orig = E.result;
    const w = function (c, won) {
      const lv = c && c.live;
      const pre = on() && lv && !won && lv.round === 0 && lv.rounds && lv.rounds[0] !== 'G' && lv.results && lv.results.length === 0
        ? { id: lv.id, hist: (c.history || []).length, bank: c.bank } : null;
      const d0 = c ? c.debt | 0 : 0, bk0 = c ? c.bank : 0;
      const r = orig.apply(this, arguments);
      if (on() && r && r.done) { try { settle(E, c, r, pre, d0, bk0); } catch (x) {} }
      return r; };
    w._pace = 1; E.result = w; return true; }

  function settle(E, c, r, pre, d0, bk0) {
    const rec = c.history && c.history[c.history.length - 1]; if (!rec) return;
    let add = 0;
    if (pre) { const e = E.eventOf(pre.id); add = extra({ s4: E.isS4(), e, firstMatchLost: true, hist: pre.hist, bank: pre.bank, prize: r.prize }); }
    if (add > 0) { c.bank += add; if (c.debt) { const p = Math.min(c.debt, Math.round(add / 2)); c.debt -= p; c.bank -= p; }   // the same debt rule as src repay()
      r.prize = (r.prize | 0) + add; rec.prize = (rec.prize | 0) + add; rec.pace = add; }
    const ev = E.eventOf(rec.id);
    // got = what the prize really added to the bank: a recovery debt takes half of it back. A sponsor retainer and a promotion bonus are paid on top and are not part of this line.
    const got = (rec.prize | 0) - (d0 - (c.debt | 0));
    // whole = the prize (less any debt share) is the only money that moved at the finish; a retainer, a promotion grant or anything else makes the line leave it out. bank = the bank right after
    const whole = (c.bank - bk0) === got;
    r.pace = { whole, bank: c.bank, prize: rec.prize | 0, got, cost: rec.cost | 0, extra: add, travel: ev && ev.travel > 0 ? 1 : 0 }; }

  // ---- the result-screen line (both result screens: the S4 debrief and the classic earned panel) ----
  const CSS = '#s4deb .s4d-pz .s4d-pace{display:block;font:500 15px/1.3 var(--tk-font-body,system-ui,sans-serif);color:var(--tk-text-2,#c9ccd3);margin-top:6px;max-width:30ch}'
    + '#s4deb .s4d-pz .s4d-pace span{display:block;color:var(--tk-green,#5fd08a);font-weight:600;margin-top:2px}.rx-net.pace{white-space:normal}';
  function current() { try { const s = typeof S !== 'undefined' ? S : null, r = s && s.s3res; return r && r.done && r.pace ? r.pace : null; } catch (e) { return null; } }
  function bankNow() { try { const c = typeof career === 'function' ? career() : null; return c ? c.bank | 0 : 0; } catch (e) { return 0; } }
  function paint() {
    const p = current(); if (!p || !p.whole || bankNow() !== p.bank) return; const ln = lineFor(p, bankNow()); if (!ln) return;
    const pz = document.querySelector('#s4deb .s4d-pz');
    if (pz && !pz.querySelector('.s4d-pace')) { const em = document.createElement('em'); em.className = 's4d-pace'; em.textContent = ln; if (p.extra > 0) { const b = document.createElement('span'); b.textContent = 'Includes ' + money(p.extra) + ' catch-up pay.'; em.appendChild(b); } pz.appendChild(em); }
    applyNet(document.getElementById('reNet'), p, ln); }
  // the classic panel: write the line when the node's own text differs (the game rewrites #reNet on every result render), never in a hidden panel
  function applyNet(n, p, ln) { const want = ln + (p.extra > 0 ? ' Includes ' + money(p.extra) + ' catch-up pay.' : '');
    if (n && !n.closest('#resEarn[hidden]') && (n.textContent !== want || n.hidden)) { n.classList.add('pace'); n.hidden = false; n.textContent = want; return true; } return false; }
  function ui() {
    if (typeof document === 'undefined') return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    let q = 0; const go = () => { if (q) return; q = setTimeout(() => { q = 0; try { paint(); } catch (e) {} }, 60); };
    new MutationObserver(go).observe(document.body, { childList: true, subtree: true }); }

  function install(E, force) { ENABLED = force == null ? readFlag() : !!force; if (!ENABLED) return false; return wrap(E); }
  const API = { PACE_DEFAULT_ON, FLOOR_EVENTS, FLOOR_BONUS, BANK_CAP, extra, lineFor, applyNet, install, wrap, setOn: v => { ENABLED = !!v; return ENABLED; }, on };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.TOPS_PACE = API;
  if (root.TOPS_CIRCUIT && install(root.TOPS_CIRCUIT)) { if (document.body) ui(); else document.addEventListener('DOMContentLoaded', ui); }
})(typeof window !== 'undefined' ? window : this);
