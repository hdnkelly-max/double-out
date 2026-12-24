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
  // a cosmetic for the levels that only paid cash: a shirt colour, never anything that touches throwing. It walks the shirt list from the far end, so it meets the milestone shirts (which walk from the start) as late as possible
  const quietShirt = L => { const s = SH_X[SH_X.length - 1 - ((((L - 6) / 5) | 0) % SH_X.length)]; return { k: 'shirt', v: s[0], n: s[1] + ' shirt', quiet: 1, from: SH_X.indexOf(s), dir: -1 }; };
  // a flight colour for Level 4, 9, 14... when the home has no quick repair to give the working bee: it walks the colour list from the far end (the drops on 5k+3 walk from the front)
  const quietFlight = L => { const i = FL_X.length - 1 - ((((L - 4) / 5) | 0) % FL_X.length); return { k: 'flight', v: FL_HEX[i], n: FL_X[i] + ' flights', quiet: 1, why: 'Your home needs no quick repairs.', from: i }; };
  // true when the player's home has no open quick repair the free working bee could do: a new home (shed, penthouse, lodge arrive done), or a house whose quick jobs are all done.
  // Unknown (the repair list has not loaded, or no home module) is FALSE: the voucher is the default and is never swapped on a guess.
  function noRepair(c, HM) { try { c = c || (typeof career === 'function' ? career() : null); HM = HM || root.TOPS_HOME; if (!c || !HM) return false;
    if (HM.altOf && HM.altOf(c)) return true;
    const cd = HM.condition && HM.condition(c); if (!cd || !(cd.total > 0)) return false;   // total 0 = still loading
    const cap = HM.vouchers && HM.vouchers(c).cap; return !(HM.repairs(c, {}) || []).some(x => !x.done && x.price <= cap); } catch (e) { return false; } }
  const voucher = () => ({ k: 'voucher', v: 1, n: 'Working bee: a quick repair on the house' });
  function at(L, tier, opts) { L = Math.max(1, Math.min(100, L | 0)); const t = tierOk(tier), m = L % 5, nc = !!(opts && opts.noCash);
    let parts;
    if (m === 1) parts = [nc && L > 1 ? quietShirt(L) : cash(t)];   // S4 pays no level cash: a cash-only level (6, 11, 16...) showed nothing, now it gives a shirt colour (Producer 9 Dec, doc 142 fix 3)
    else if (m === 2) parts = [Math.floor(L / 5) % 4 === 3 ? Object.assign(pick(2), { n: 'Lucky pick: 2 card picks', lucky: 1 }) : pick(1)];   // every 4th card-pick level
    else if (m === 3) parts = [flightDrop(L)];
    else if (m === 4) parts = [opts && opts.noRepair ? quietFlight(L) : voucher()];   // Producer 9 Dec: no open quick repair, no working bee: a flight colour instead
    else { const s = SH_X[(L / 5 - 1) % SH_X.length]; parts = [{ k: 'shirt', v: s[0], n: s[1] + ' shirt', from: SH_X.indexOf(s), dir: 1 }, pick(2), cash(t)];
      if (TITLES[L]) parts.unshift({ k: 'title', v: TITLES[L], n: 'Title: ' + TITLES[L] });
      if (CELS[L]) parts.push({ k: 'cel', v: CELS[L][0], n: CELS[L][1] });
      if (PRESTIGE[L]) parts.splice(TITLES[L] ? 1 : 0, 0, { k: 'cos', v: PRESTIGE[L][0], n: PRESTIGE[L][1], prestige: 1 }); }
    const head = parts[0], ms = m === 0;
    return { lv: L, k: head.k, v: head.v, n: parts.map(p => p.n).join(' + '), ...(head.why ? { why: head.why } : {}), parts, milestone: ms, big: ms ? (CELS[L] || PRESTIGE[L] ? 3 : TITLES[L] ? 2 : 1) : 0 }; }
  function teaser(L, tier, opts) { L = L | 0; const next = L < 100 ? at(L + 1, tier, opts) : null; let ms = null, inLevels = null;
    for (let x = L + 1; x <= 100; x++) if (x % 5 === 0) { ms = at(x, tier, opts); inLevels = x - L; break; }
    return { next, milestone: ms, inLevels, line: next ? 'Next level: ' + next.n + (ms && ms.lv !== next.lv ? ' · Level ' + ms.lv + ': ' + ms.n : '') : null }; }
  // the page: the parts career3.js doesn't do itself (it pays cash, sets the title, unlocks flight/shirt by r.k as today)
  function apply(r, deps) { const d = deps || {}; if (d.noCash) (r.parts || []).forEach(p => { if (p.k === 'cash') p.v = 0; }); const TC = d.TC || root.TC_API, HM = d.HOME || root.TOPS_HOME, c = d.career || (typeof career === 'function' ? career() : null);
    (r.parts || []).forEach((p, i) => { try {
      if (p.k === 'pick' && TC && TC.award) { let got = 0; for (let j = 0; j < p.v; j++) if (TC.award('lvl:' + r.lv + ':' + j, 'level', 'Level ' + r.lv)) got++; if (got < p.v) p.got = got; }
      else if (p.k === 'voucher' && HM && HM.grantVoucher && c) { const g = HM.grantVoucher(c, VOUCHER_MAX); if (!g.ok) p.no = 1; if (!g.ok && i === 0 && !d.noCash) { const cb = cash(c.tier); c.bank += cb.v; p.paid = cb.v; p.n = cb.n + ' (you hold ' + VOUCHER_MAX + ' working bees)'; } }
      else if (p.k === 'flight' && p.quiet && d.owns) { let j = p.from, n = 0; while (n < FL_X.length && d.owns(FL_HEX[j])) { j = (j - 1 + FL_X.length) % FL_X.length; n++; } if (n < FL_X.length) { p.v = FL_HEX[j]; p.n = FL_X[j] + ' flights'; r.v = i === 0 ? p.v : r.v; if (i === 0) r.n = p.n; } }   // a colour you already own: the next one down the list (every colour owned: it stays, nothing is lost)
      else if (p.k === 'shirt' && p.dir && d.ownsShirt) { let j = p.from, n = 0; while (n < SH_X.length && d.ownsShirt(SH_X[j][0])) { j = (j + p.dir + SH_X.length) % SH_X.length; n++; } if (n > 0 && n < SH_X.length) { p.v = SH_X[j][0]; p.n = SH_X[j][1] + ' shirt'; if (i === 0) r.v = p.v; r.n = r.parts.map(x => x.n).join(' + '); }
        else if (n >= SH_X.length && d.owns) { let f = FL_X.length - 1, m = 0; while (m < FL_X.length && d.owns(FL_HEX[f])) { f--; m++; } if (m < FL_X.length) { p.k = 'flight'; p.v = FL_HEX[f]; p.n = FL_X[f] + ' flights'; p.why = 'You own every shirt colour.'; delete p.dir; delete p.from; if (i === 0) { r.k = 'flight'; r.v = p.v; r.why = p.why; } r.n = r.parts.map(x => x.n).join(' + '); } } }   // every shirt owned: a free flight colour with a reason line (every flight owned too: it stays)   // a shirt you already own: the next free one (milestones walk forward, quiet levels back); every shirt owned: it stays, nothing is lost
      else if (p.k === 'flight' && p.options && d.owns) { const f = p.options.find(o => !d.owns(o.v)); if (f) { p.v = f.v; if (i === 0) r.v = f.v; } else { const cb = cash(c ? c.tier : 0); if (c && !d.noCash) { c.bank += cb.v; p.paid = cb.v; } p.n = cb.n + ' (you own every flight in this drop)'; p.k = 'cash'; } }
      else if ((p.k === 'cel' || p.k === 'cos') && TC && TC.st) { const t = TC.st(); if (t && t.unl && !t.unl[p.v]) { t.unl[p.v] = { at: Date.now(), src: 'level:' + r.lv }; } }
      else if (p.k === 'cash' && i > 0 && c && p.v > 0) { c.bank += p.v; p.paid = p.v; }   // a milestone's extra cash (career3 pays only the head part)
    } catch (e) {} }); return r; }
  // the level-up card's pick for a flight drop: swap the unlocked colour (career3's v.unl entry) for another of the three
  function choose(r, hex, v3) { const p = (r.parts || []).find(x => x.k === 'flight' && x.options); if (!p || !p.options.some(o => o.v === hex)) return false;
    const u = v3 && (v3.unl || []).find(x => x.lv === r.lv && x.k === 'flight'); if (u) u.v = hex; p.v = hex; if (r.k === 'flight') r.v = hex; return true; }
  const cashVoucher = (c, HM) => { const hm = HM || root.TOPS_HOME; return hm && hm.cashVoucher ? hm.cashVoucher(c, CASHR[tierOk(c && c.tier)]) : { ok: false }; };
  /* EXTRAS for Experience's level-up tiles (tc/s4lvup.js), live WITHOUT the career3.js hook: career3 still grants its own track (flights,
     shirts, titles; no cash in S4), and this grants only what career3 never does: card picks, working-bee vouchers, the level-only
     celebrations and prestige cosmetics. Once per level, kept in the save (career().lvrew = the last level paid), so a reload, a skipped
     screen or two levels at once never pays twice or misses one; a save from before this starts at its current level (no back-pay flood).
     A voucher you can't hold (3 held) shows nothing: S4 pays no level cash, so there's nothing honest to swap it for. */
  const EXTRA = new Set(['pick', 'voucher', 'cel', 'cos']);
  function extras(from, to, deps) { const d = deps || {}, c = d.career || (typeof career === 'function' ? career() : null), TC = d.TC || root.TC_API, HM = d.HOME || root.TOPS_HOME, out = [];
    if (!c) return out; const lv0 = c.lvrew; if (!(c.lvrew >= 0)) c.lvrew = from | 0;
    // if Hayden applies wip/s4/levelrewards-career3.patch, career3 grants these itself (its level record carries parts): never pay twice
    const v3 = d.v3 || (() => { try { return root.C3 && root.C3.V3 ? root.C3.V3() : null; } catch (e) { return null; } })(), hooked = L => !!(v3 && (v3.unl || []).some(u => u && u.lv === L && u.parts));
    for (let L = Math.max(from | 0, c.lvrew) + 1; L <= (to | 0) && L <= 100; L++) { const r = at(L, c.tier, { noCash: true, noRepair: noRepair(c, HM) }); if (hooked(L)) { c.lvrew = L; continue; }
      r.parts.forEach(p => { if (!EXTRA.has(p.k)) return; try {
        if (p.k === 'pick') { let n = 0; if (TC && TC.award) for (let j = 0; j < p.v; j++) if (TC.award('lvl:' + L + ':' + j, 'level', 'Level ' + L)) n++; if (n) out.push({ lv: L, k: 'pick', v: n, n: p.lucky ? 'Lucky pick: 2 cards' : n > 1 ? n + ' card picks' : 'Pick 1 of 3 cards', big: r.big }); }
        else if (p.k === 'voucher') { if (HM && HM.grantVoucher && HM.grantVoucher(c, VOUCHER_MAX).ok) out.push({ lv: L, k: 'voucher', v: 1, n: 'Your mates do a quick house job free' }); }
        else if (TC && TC.st) { const t = TC.st(); if (t && t.unl && !t.unl[p.v]) t.unl[p.v] = { at: Date.now(), src: 'level:' + L }; out.push({ lv: L, k: p.k, v: p.v, n: p.n, ...(p.why ? { why: p.why } : {}), big: r.big || 1 }); }
      } catch (e) {} });
      c.lvrew = L; }
    if (c.lvrew !== lv0 && !d.career && typeof persist === 'function') {   // lvrew must reach the stored save, or a reload pays the same level's voucher again
      // persist() swallows storage errors itself, so the stored copy is read back: a failure is reported (event + notice), never silent. The voucher lives in the same save
      // as lvrew, so a save that didn't land loses both together and the next extras() pays that level once, not twice.
      let kept = false; try { persist(); const ns = root.TOPS_SAVE_NS, raw = ns && ns.key ? root.localStorage.getItem(ns.key) : null, sv = raw ? JSON.parse(raw) : null; kept = !ns || !!(sv && sv.career && sv.career.lvrew === c.lvrew); } catch (e) {}
      if (!kept) { out.persisted = false; try { root.TOPS_LOG && root.TOPS_LOG.log && root.TOPS_LOG.log('lvrew_persist_failed', { lvrew: c.lvrew, from: from | 0, to: to | 0 }); } catch (e) {} try { typeof flash === 'function' && flash('Progress not saved', '', 'This phone couldn’t store your level reward. Free some space.'); } catch (e) {} } }
    return out; }
  /* MOMENT (reward hierarchy draft, Experience 8 Dec): ONE object per level for one reward screen, so a milestone is one card, not five.
     moment(L, tier, got, opts) -> { lv, tier: 'medium'|'major', gold, skipAfterMs, title, lines: [{ k, n, v, prestige? }], picks: { planned, count, lucky, ids, capped, rarityFloor }, quiet }
       got   = what extras() actually paid for this level (optional; omit to preview the plan). A voucher you can't hold (3 held) or a pick the server's
               daily cap refused is NOT shown as earned: picks.count is the number really awarded, picks.capped says the cap cut it short.
       opts  = { noCash: true (default: S4 pays no level cash) }
     confirmed: true only when 'got' was passed (what extras() really paid). Render rewards ONLY when confirmed; an unconfirmed moment is a PREVIEW (the teaser), never
       a reward screen. key is season-namespaced ('s4:lvl:15') for the UI's own dedupe; ids stay the real award ids so card redemption stays idempotent. Consume the moment;
       never call extras() again to draw it. Skip dismisses the celebration only: picks.pending stays outstanding until chosen or 'Open later'. quiet = nothing earned: draw nothing.
       Reduced motion: same lines and picks, no motion (Experience). durationMs/skipAfterMs are the contract timings.
     Tier: a milestone level (5, 10, ... 100) is MAJOR (gold allowed, Skip after 2 s); every other level is MEDIUM (no gold, tap to skip any time).
     Picks run back to back on one pack screen: ids are the award ids ('lvl:<L>:<j>'), 'Pick 1 of N' is built from count. rarityFloor stays null until the
     server's drop table can guarantee a rarer card (Hayden's call). Pure: nothing is paid or saved here. */
  function moment(L, tier, got, opts) { const o = opts || {}, noCash = o.noCash !== false, g = Array.isArray(got) ? got : null, r = at(L, tier, { noCash, noRepair: g ? g.some(x => x.k === 'flight' && (x.lv == null || x.lv === L) && L % 5 === 4) : o.noRepair === true }), ms = r.milestone; L = r.lv;
    const paid = k => g ? g.filter(x => x.k === k && (x.lv == null || x.lv === L)) : null, lines = [];
    let planned = 0, count = 0, lucky = false;
    r.parts.forEach(p => { if (p.k === 'pick') { planned += p.v; lucky = lucky || !!p.lucky; return; } if (p.k === 'cash' && noCash) return;
      if (EXTRA.has(p.k) && g && !(paid(p.k) || []).length) return;   // an extra that was not paid (voucher held, nothing granted) is not shown as earned
      if (g && p.dir && p.k === 'shirt' && !(paid('shirt') || []).length) { const f = (paid('flight') || []).find(x => x.v); if (f) { const k2 = FL_HEX.indexOf(f.v); p = { k: 'flight', v: f.v, n: k2 >= 0 ? FL_X[k2] + ' flights' : f.n || 'Flight colour', why: f.why || 'You own every shirt colour.' }; } }   // every shirt owned: the level paid a flight colour, so that is what the plate shows
      if (g && (p.quiet || p.dir)) { const e = (paid(p.k) || []).find(x => x.v && x.v !== p.v); if (e) { const tb = p.k === 'shirt' ? SH_X.map(a => [a[0], a[1] + ' shirt']) : FL_HEX.map((h, k) => [h, FL_X[k] + ' flights']), t = tb.find(a => a[0] === e.v); if (t) p = Object.assign({}, p, { v: t[0], n: t[1] }); } }
      lines.push(p.prestige ? { k: p.k, n: p.n, v: p.v, prestige: true } : p.why ? { k: p.k, n: p.n, v: p.v, why: p.why } : { k: p.k, n: p.n, v: p.v }); });
    if (g) { const pk = paid('pick') || []; count = pk.reduce((t, x) => t + (+x.v || 0), 0); } else count = planned;
    const ids = []; for (let j = 0; j < count; j++) ids.push('lvl:' + L + ':' + j);
    const lk = lucky && count > 0, season = o.season == null ? 4 : o.season | 0;
    return { lv: L, key: 's' + season + ':lvl:' + L, confirmed: !!g, tier: ms ? 'major' : 'medium', present: ms ? 'major' : 'medium', demoted: false, gold: ms, skipAfterMs: ms ? 2000 : 0, durationMs: ms ? 6000 : 2400, title: 'Level ' + L, lines,
      picks: { planned, count, lucky: lk, ids, pending: ids.slice(), items: ids.map(id => ({ id, lucky: lk })), capped: g ? count < planned : false, rarityFloor: null }, quiet: !lines.length && !count }; }
  // several levels in one go (two level-ups at once, a reload after an offline gain): one moment per level, oldest first, plus ONE pick run for the whole batch
  function batch(from, to, tier, got, opts) { const has = Array.isArray(got), list = has ? got : [], out = [];
    for (let L = Math.max(1, (from | 0) + 1); L <= Math.min(100, to | 0); L++) { const m = moment(L, tier, has ? list.filter(x => x.lv === L) : null, opts); if (!m.quiet) out.push(m); }
    let seenMajor = false; out.forEach(m => { if (m.tier === 'major') { if (seenMajor) { m.present = 'medium'; m.demoted = true; m.gold = false; m.skipAfterMs = 0; m.durationMs = 2400; } seenMajor = true; } });   // two Majors in one batch: the later ones are shown as Medium, nothing earned is dropped
    const ids = out.reduce((a, m) => a.concat(m.picks.ids), []);
    return { moments: out, picks: { count: ids.length, ids, capped: out.some(m => m.picks.capped) }, major: out.some(m => m.tier === 'major') }; }
  // the chase for the tiles: the next level (within 12) that gives one of the extras above -> { lv, away, k, n }
  function chase(lv) { for (let L = (lv | 0) + 1; L <= Math.min(100, (lv | 0) + 12); L++) { const p = at(L, 0, { noRepair: noRepair() }).parts.find(x => EXTRA.has(x.k)); if (p) return { lv: L, away: L - lv, k: p.k, n: p.k === 'voucher' ? 'Working bee: a free house job' : p.n }; } return null; }
  /* DROUGHT CONSOLATION (Producer approved 10 Dec, doc 151). OFF by default. A player who has gone 3 finished matches in a row with no level-up moment (a level that shows
     something other than cash: a shirt, flight, card pick, title, voucher) gets ONE small flight colour on the 3rd quiet match, at most DROUGHT_CAP per career. The first-5-events entry
     refund is money back, not a moment, so it never resets the count. Typical and strong players never reach 3 quiet matches, so for them nothing changes.
     Cosmetic only: no cash, no XP, no card pick, no voucher, no price or odds change; never equips. Seasons: v.dry and v.dryN live on the career and wipe with it.
     drought(v, ups, deps): v = career.v3; ups = the level-ups this match paid (gainLevels result); deps.owns(hex) = flight owned, deps.on (override the flag). Returns the unlock record or null. */
  const DROUGHT_AFTER = 3, DROUGHT_CAP = 3, DROUGHT_START = 10;   // the walk starts mid-list (Grape onward) so it never lands on the far-end colours the no-repair home swaps use
  const droughtOn = () => { try { return !!(root.TOPS_S4DROUGHT || (typeof location !== 'undefined' && /[?&]drought=1\b/.test(location.search)) || (typeof localStorage !== 'undefined' && localStorage.getItem('tops_s4_drought') === '1')); } catch (e) { return false; } };
  const isMoment = u => !!u && (u.parts || [u]).some(p => p && p.k && p.k !== 'cash');
  /* a level-up moment from ANY source (achievement XP between matches included) restarts the count; writes nothing when there is no count */
  const resetDry = (v, ups) => { if (v && v.dry && Array.isArray(ups) && ups.some(isMoment)) v.dry = 0; };
  function drought(v, ups, deps) { const d = deps || {}; if (!v || !(d.on === undefined ? droughtOn() : d.on)) return null;
    if (Array.isArray(ups) && ups.some(isMoment)) { v.dry = 0; return null; }
    v.dry = (v.dry | 0) + 1; if (v.dry < DROUGHT_AFTER || (v.dryN | 0) >= DROUGHT_CAP) return null;
    const owned = hex => (typeof d.owns === 'function' && d.owns(hex)) || (v.unl || []).some(u => u.k === 'flight' && u.v === hex);
    for (let j = 0; j < FL_X.length; j++) { const i = (DROUGHT_START + j) % FL_X.length; if (owned(FL_HEX[i])) continue;
      v.dry = 0; v.dryN = (v.dryN | 0) + 1; const rec = { lv: v.lv, k: 'flight', v: FL_HEX[i], n: FL_X[i] + ' flights', why: 'Flight unlocked.', drought: 1 }; (v.unl = v.unl || []).push(rec); return rec; }
    return null; }   // every flight owned: nothing to give, the count keeps going and nothing is lost
  const API = { noRepair, at, teaser, apply, choose, cashVoucher, extras, chase, moment, batch, drought, resetDry, droughtOn, DROUGHT_AFTER, DROUGHT_CAP, CASHR, VOUCHER_MAX, CELS, PRESTIGE };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  if (!root.TOPS_S4FLAG) return;
  root.TOPS_LVREW = Object.assign({ on: () => true }, API);
})(typeof window !== 'undefined' ? window : this);
