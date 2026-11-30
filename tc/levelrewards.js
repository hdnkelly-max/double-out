/* TOPS Season 4 · LEVEL REWARDS (Career). Hayden via Producer 30 Nov 19:42: "Level up animation and what you get with that level should be
   more exciting and more dopamine". Experience rebuilds the animation; this file is WHAT each level gives. Behind ?s4=1; Node-testable.

   Every level is a stat point (as today, v09.js) AND one visible reward. A five-level cycle, so the next good thing is never far:
     5k+1  Cash bonus            this level band's bonus (career3.js CASHR, unchanged: $10 Pub ... $4,000 Palace)
     5k+2  Card pick             one pick of three cards (tc/core.js award(), kind 'level'; the server's daily cap applies); every 4th
                                 card-pick level is a LUCKY PICK (2 picks); a guaranteed rarer card needs a server drop-table change (Hayden)
     5k+3  Flight drop           pick 1 of 3 flight colours you don't own (career3.js's rotation); all owned -> the cash bonus
     5k+4  Working bee voucher   your mates do one QUICK repair job free (only a job at or under this stage's quick-win cap, so the big
                                 jobs stay a real money sink); you hold up to 3 and can cash one in for the bonus at any time (a done-up
                                 house never strands them); with 3 held a new one pays the cash bonus instead
     5k+5  MILESTONE             a shirt colour (career3.js SH_X, unchanged) + 2 card picks + the cash bonus
           every 10              + a title (career3.js TITLES, unchanged)
           25 / 50 / 75 / 100    + a level-only celebration (Experience draws them: cel_lv25 .. cel_lv100)
           20/40/60/80/90/100    + a level-only prestige cosmetic (signature shirt, signature dart, premium walk-on track, champion outfit,
                                 signature victory animation, gold name trim): never sold, so they mean something (ChatGPT: prestige, not cash)
   Money stays inside the economy: cash comes on 2 levels in 5 (it was about 7 in 15 before), at the same amounts, so the total is about
   the same; the vouchers only ever cover quick wins (0.1-0.5 of a good night). The pacing sim checks it (tools/pacesim-homeitems.js).
   'Next level unlocks': teaser(L) -> the next level's reward and the next milestone's, for the level-up card and the Player tab.

   TOPS_LVREW.at(L, tier)       pure: the reward for reaching level L -> { lv, k, n, v, parts: [{k, n, v}], milestone, big }
   TOPS_LVREW.teaser(L, tier)   pure: { next: at(L+1), milestone: at(next 5) , inLevels }
   TOPS_LVREW.apply(r)          the page: performs the parts career3.js doesn't (card picks, vouchers, celebrations); returns r */
(function (root) {
  'use strict';
  // career3.js's own tables, copied so the track can be previewed and tested without it (the page reads career3's where it can)
  const CASHR = [10, 25, 60, 200, 500, 1500, 4000];
  const FL_X = ['Blaze', 'Blackout', 'Chalk', 'Hot pink', 'Teal', 'Silver', 'Gold leaf', 'Claret', 'Royal', 'Lime', 'Grape', 'Signal', 'Ice', 'Taxi', 'Flamingo', 'Gunmetal', 'Bottle', 'Hi-vis', 'Sky', 'Ivory'];
  const FL_HEX = ['#ff8a00', '#1f1f1f', '#e9e4d8', '#ff3ea5', '#00c2a8', '#c0c0c0', '#d4af37', '#7a0019', '#2b59ff', '#9be15d', '#5b2a86', '#ff2d2d', '#00e5ff', '#ffd400', '#ff7b9c', '#3d3d3d', '#0a7d46', '#ff5500', '#a0d8ef', '#f5f5dc'];
  const SH_X = [['#0b3d2e', 'Racing green'], ['#3a1f5c', 'Purple haze'], ['#c9a227', 'Old gold'], ['#5a5a5a', 'Slate'], ['#0e6ba8', 'Ocean'], ['#8a1c1c', 'Oxblood'], ['#f4f1ea', 'Bone'], ['#ff6b00', 'Hi-vis'], ['#111a3a', 'Midnight'], ['#d6336c', 'Raspberry'], ['#2d6a4f', 'Fern'], ['#b08968', 'Tan'], ['#6c757d', 'Smoke'], ['#e63946', 'Poppy'], ['#1d3557', 'Navy'], ['#ffb703', 'Amber'], ['#023047', 'Deep sea'], ['#9d0208', 'Blood'], ['#4a4e69', 'Storm'], ['#000000', 'Jet']];
  const TITLES = { 10: 'The Fill-in', 20: 'Pub Hero', 30: 'Club Hustler', 40: 'Stage Ready', 50: 'Circuit Grinder', 60: 'Ditch Crosser', 70: 'Card Holder', 80: 'Floor Assassin', 90: 'Palace Bound', 100: 'Legend of the Oche' };
  const CELS = { 25: ['cel_lv25', 'Gold confetti burst on a win'], 50: ['cel_lv50', 'Fireworks over the oche on a win'], 75: ['cel_lv75', 'Your name in lights on a win'], 100: ['cel_lv100', 'Legend walk-on: smoke, spotlights, the crowd on its feet'] };
  // prestige, not cash (ChatGPT r1): level-only cosmetics, never sold in a shop (Director/Experience draw them; owned now, shown when drawn)
  const PRESTIGE = { 20: ['shirt_sig', 'Signature shirt'], 40: ['flight_sig', 'Signature dart design'], 60: ['walk_prem', 'Premium walk-on track'], 80: ['wear_champ', 'Champion outfit'],
    90: ['cel_sigwin', 'Signature victory animation'], 100: ['trim_gold', 'Gold name trim, for good'] };
  const VOUCHER_MAX = 3;
  const money = n => '$' + Math.round(n).toLocaleString('en-NZ');
  const tierOk = t => Math.max(0, Math.min(6, Number.isInteger(t) ? t : 0));
  // the flight on level L: career3.js's own rotation (L===2 -> the first colour; otherwise floor(L/3) mod 20), kept so old saves line up
  const flightAt = L => { const i = L === 2 ? 0 : Math.floor(L / 3) % FL_X.length; return { k: 'flight', v: FL_HEX[i], n: FL_X[i] + ' flights' }; };
  // the equipment drop: pick 1 of 3 flight colours (the rotation's colour first, then the next two); apply() skips ones you own
  const flightDrop = L => { const i = Math.floor(L / 3) % FL_X.length, o = [0, 1, 2].map(d => (i + d) % FL_X.length); return { k: 'flight', v: FL_HEX[o[0]], n: 'Flight drop: pick 1 of 3', options: o.map(j => ({ v: FL_HEX[j], n: FL_X[j] + ' flights' })) }; };
  const cash = t => ({ k: 'cash', v: CASHR[tierOk(t)], n: money(CASHR[tierOk(t)]) + ' bonus' });
  const pick = n => ({ k: 'pick', v: n, n: n === 1 ? 'Card pick' : n + ' card picks' });
  const voucher = () => ({ k: 'voucher', v: 1, n: 'Working bee: a quick repair on the house' });
  function at(L, tier) { L = Math.max(1, Math.min(100, L | 0)); const t = tierOk(tier), m = L % 5;
    let parts;
    if (m === 1) parts = [cash(t)];
    else if (m === 2) parts = [Math.floor(L / 5) % 4 === 3 ? Object.assign(pick(2), { n: 'Lucky pick: 2 card picks', lucky: 1 }) : pick(1)];   // every 4th card-pick level
    else if (m === 3) parts = [flightDrop(L)];
    else if (m === 4) parts = [voucher()];
    else { const s = SH_X[(L / 5 - 1) % SH_X.length]; parts = [{ k: 'shirt', v: s[0], n: s[1] + ' shirt' }, pick(2), cash(t)];
      if (TITLES[L]) parts.unshift({ k: 'title', v: TITLES[L], n: 'Title: ' + TITLES[L] });
      if (CELS[L]) parts.push({ k: 'cel', v: CELS[L][0], n: CELS[L][1] });
      if (PRESTIGE[L]) parts.splice(TITLES[L] ? 1 : 0, 0, { k: 'cos', v: PRESTIGE[L][0], n: PRESTIGE[L][1], prestige: 1 }); }
    const head = parts[0], ms = m === 0;
    return { lv: L, k: head.k, v: head.v, n: parts.map(p => p.n).join(' + '), parts, milestone: ms, big: ms ? (CELS[L] || PRESTIGE[L] ? 3 : TITLES[L] ? 2 : 1) : 0 }; }
  function teaser(L, tier) { L = L | 0; const next = L < 100 ? at(L + 1, tier) : null; let ms = null, inLevels = null;
    for (let x = L + 1; x <= 100; x++) if (x % 5 === 0) { ms = at(x, tier); inLevels = x - L; break; }
    return { next, milestone: ms, inLevels, line: next ? 'Next level: ' + next.n + (ms && ms.lv !== next.lv ? ' · Level ' + ms.lv + ': ' + ms.n : '') : null }; }
  // the page: the parts career3.js doesn't do itself (it pays cash, sets the title, unlocks flight/shirt by r.k as today)
  function apply(r, deps) { const d = deps || {}; if (d.noCash) (r.parts || []).forEach(p => { if (p.k === 'cash') p.v = 0; }); const TC = d.TC || root.TC_API, HM = d.HOME || root.TOPS_HOME, c = d.career || (typeof career === 'function' ? career() : null);
    (r.parts || []).forEach((p, i) => { try {
      if (p.k === 'pick' && TC && TC.award) for (let j = 0; j < p.v; j++) TC.award('lvl:' + r.lv + ':' + j, 'level', 'Level ' + r.lv);
      else if (p.k === 'voucher' && HM && HM.grantVoucher && c) { const g = HM.grantVoucher(c, VOUCHER_MAX); if (!g.ok && i === 0 && !d.noCash) { const cb = cash(c.tier); c.bank += cb.v; p.paid = cb.v; p.n = cb.n + ' (you hold ' + VOUCHER_MAX + ' working bees)'; } }
      else if (p.k === 'flight' && p.options && d.owns) { const f = p.options.find(o => !d.owns(o.v)); if (f) { p.v = f.v; if (i === 0) r.v = f.v; } else { const cb = cash(c ? c.tier : 0); if (c && !d.noCash) { c.bank += cb.v; p.paid = cb.v; } p.n = cb.n + ' (you own every flight in this drop)'; p.k = 'cash'; } }
      else if ((p.k === 'cel' || p.k === 'cos') && TC && TC.st) { const t = TC.st(); if (t && t.unl && !t.unl[p.v]) { t.unl[p.v] = { at: Date.now(), src: 'level:' + r.lv }; } }
      else if (p.k === 'cash' && i > 0 && c && p.v > 0) { c.bank += p.v; p.paid = p.v; }   // a milestone's extra cash (career3 pays only the head part)
    } catch (e) {} }); return r; }
  // the level-up card's pick for a flight drop: swap the unlocked colour (career3's v.unl entry) for another of the three
  function choose(r, hex, v3) { const p = (r.parts || []).find(x => x.k === 'flight' && x.options); if (!p || !p.options.some(o => o.v === hex)) return false;
    const u = v3 && (v3.unl || []).find(x => x.lv === r.lv && x.k === 'flight'); if (u) u.v = hex; p.v = hex; if (r.k === 'flight') r.v = hex; return true; }
  const cashVoucher = (c, HM) => { const hm = HM || root.TOPS_HOME; return hm && hm.cashVoucher ? hm.cashVoucher(c, CASHR[tierOk(c && c.tier)]) : { ok: false }; };
  const API = { at, teaser, apply, choose, cashVoucher, CASHR, VOUCHER_MAX, CELS, PRESTIGE };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (!root.TOPS_S4FLAG) return;
  root.TOPS_LVREW = Object.assign({ on: () => true }, API);
})(typeof window !== 'undefined' ? window : this);
