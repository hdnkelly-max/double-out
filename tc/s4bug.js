/* S4 match screen (Experience's wip/s4/match-screen v2, ChatGPT 9.5), built in by Engine behind the S4 test flag (?s4=1, kept in tops_s4).
   One TV score bug at every level, Pub to Palace by colour, trim and title only:
     title bar (competition · leg, column labels) / two player rows (name, last visit, average, 180s, your heart rate, legs, score left)
     / a foot that always says whose throw it is and how many darts are left (slots, your route on a finish, their need on theirs,
     the accent-filled MATCH DART bar only for your own one-dart chance to win the match).
   Rule zero, the throw is sacred: the board pane gets nothing (the HR chip and the route bar leave it); aim, sway, timing and camera are
   untouched; the bug is DOM, written only from updateUI()/renderRoutes(), which the game calls on visit events (dart landed, visit end,
   leg end, turn change), never from the frame loop, and only when its HTML actually changed. Nothing in it takes a touch except Routes.
   Only one-on-one matches against the computer get it (not practice, drills, online, local or team games). Flag off: nothing installs. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG || typeof updateUI !== 'function' || typeof renderRoutes !== 'function') return;
  /* HUD readability (backlog 72 and 41), DEFAULT ON (kill switch ?hud=0) and only with the S4 flag: html.hud2 and tc/s4hud.css come from tc/s4hud.js; flag off, none of the hud code below runs. */
  const HUD_DEFAULT_ON = true;   /* same switch as tc/s4hud.js: ?hud=0 kills it for the tab, ?hud=1 turns it on */
  const HUD = (() => { try { const q = new URLSearchParams(location.search).get('hud'); if (q === '1' || q === '0') { try { sessionStorage.setItem('tops_hud', q); } catch (e) {} return q === '1'; }
    const s = sessionStorage.getItem('tops_hud'); if (s === '1' || s === '0') return s === '1'; } catch (e) {} return HUD_DEFAULT_ON; })();
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TRIM = [1, 2, 3, 3, 4, 5, 6]; // TIERS 0..6 (Pub, Club, Regional, DPNZ, Trans-Tasman, Pro Tour, Worlds) -> the six trims
  const ROUND = { G: 'Group match', F: 'Final', SF: 'Semi-final', QF: 'Quarter-final', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128' };
  const oneDart = s => s === 50 || (s >= 2 && s <= 40 && s % 2 === 0);
  const dbl = s => s === 50 ? 'BULL' : 'D' + s / 2;
  const nameOf = p => p.disp || p.name || '';
  const first = p => { const w = nameOf(p).split(' '); return (w.length > 1 && /^(the|big|little|old|young|mad|mr|mrs)$/i.test(w[0]) ? w[1] : w[0]) || ''; };
  // the display name as it is up to 16 characters (PETE THE PLUMBER fits at 360); longer, the first real name (never the last word: 'PLUMBER')
  const short = p => { const n = nameOf(p); return n.length <= 16 ? n : first(p); };

  function active() {
    /* S5 LOOK: every real match gets the one dock: online (2 to 5 players and teams), pass and play and team nights too (24 Dec, coordinator: "the online mode must use your HUD") */
    try { if (window.TOPS_LOOK && window.TOPS_HUDVIEW && HUD && S && S.p && S.p.length >= 2 && (S.online || S.local || S.teams || S.p.length > 2)) return !S.practice && !S.drill && !(S.s4 && (S.s4.cr || S.s4.k)) && !document.body.classList.contains('s4-board') && document.body.classList.contains('lk-match'); } catch (e) {}
    try { const pr = HUD && !!(S && S.s4 && S.s4.pair && !S.s4.cr && !S.s4.k);   /* hud=1: a pairs night gets the same bug (the format board is hidden by CSS) */
      return !!(S && S.p && S.p.length === 2 && !S.p[0].ai && S.p[1].ai && !S.practice && !S.online && !S.local && !S.teams && !S.drill && (pr || !S.mateTurn) && !(S.s4 && (S.s4.cr || S.s4.k || (S.s4.pair && !pr))) && (pr || !document.body.classList.contains('s4-board')) && document.body.classList.contains('lk-match')); } catch (e) { return false; }
  }
  const money = () => { try { return typeof S_money !== 'undefined' && !!S_money && !!S && !S.s3; } catch (e) { return false; } };
  const purse = () => { try { return S.purse || 0; } catch (e) { return 0; } };
  function level() { try { const i = TIERS.indexOf(S.tier); return TRIM[i < 0 ? 0 : i] || 1; } catch (e) { return 1; } }
  // what the match is called: the Circuit event (short) or the tier's competition; where it is; which round
  function names() {
    let comp = (S.tier && S.tier.n) || '', where = (S.tier && S.tier.venue) || '', round = '';
    try { const C = window.TOPS_CIRCUIT; if (S.s3 && C) { const e = C.eventOf(S.s3.id); if (e) { const parts = e.n.split(' · '), w = (e.where || '').replace(/^the /i, '');
      comp = parts[0]; if (w && comp.toLowerCase().indexOf(w.toLowerCase()) === 0) { comp = comp.slice(w.length).trim(); comp = comp.charAt(0).toUpperCase() + comp.slice(1); }
      where = e.where || parts[1] || where; if (parts[1] && where.indexOf(parts[1]) < 0) where += ' · ' + parts[1]; }
      round = ROUND[S.s3.round] || ''; } } catch (e) {}
    // Producer 30 Nov: Tūī Downs is fictional, so the local club is the Tūī Downs RSA (Career's data still says Henderson RSA; the strip shows the rule)
    where = where.replace(/\bHenderson RSA\b/g, 'Tūī Downs RSA');
    if (!where || where.toLowerCase() === comp.toLowerCase()) where = 'Match play';
    // Experience set 5: a money match says so (it used to read 'Pub league'): the back room, the purse, no round
    if (S.online) { comp = 'Online'; where = 'Room ' + ((typeof NET !== 'undefined' && NET.room) || ''); round = ''; } else if (S.local) { comp = 'Pass and play'; if (where === 'Match play') where = 'Pass and play'; }
    if (money()) { comp = 'Money match'; where = 'Money match · back room'; round = ''; }
    return { comp, where, round };
  }
  function avgOf(p, i) {
    if (!p.darts) return '–';
    const last = S.visit[S.visit.length - 1], done = S.visit.length >= 3 || (last && last.bust) || S.p[S.cur].score === 0;
    const live = (S.cur === i && !S.done && !done) ? S.visit.reduce((x, v) => x + (v.bust ? 0 : v.v), 0) : 0;
    return ((p.pts + live) / p.darts * 3).toFixed(1);
  }
  function html() {
    const z = S.s4 && S.s4.sets, need = z ? z.legs : Math.ceil(S.bestOf / 2), me = S.p[0], op = S.p[1], cur = S.p[S.cur], mine = S.cur === 0 && !S.bull, L = level(), nm = names();
    // a one-dart chance that wins the leg wins the set (sets) and maybe the match: Career's tc/formats.js counts sets in S.s4.sets
    const winsSet = i => S.p[i].legs === need - 1, winsMatch = i => winsSet(i) && (!z || z.won[i] === z.toWin - 1), stake = i => winsMatch(i) ? 'match' : z && winsSet(i) ? 'set' : '';
    const last = S.visit[S.visit.length - 1], over = S.visit.length >= 3 || !!(last && last.bust) || cur.score === 0, left = S.bull ? 0 : over ? 0 : 3 - S.visit.length;
    const lr = S.lastRec, lastPill = mine && lr && lr.who === nameOf(op) && !lr.won ? `<span class="blv${lr.bust ? ' bust' : ''}">LAST <b>${lr.bust ? 'BUST' : lr.tot}</b></span>` : '';
    const hr = Math.round(S.hr || 0);
    const row = (p, i, extra) => `<div class="bg brow${!S.bull && S.cur === i ? ' on' : ''}"><span class="bmk"><i></i></span><span class="bnm"><span class="bnl"><b>${esc(short(p))}</b>${extra || ''}</span>`
      + `<small>Avg ${avgOf(p, i)} · 180s ${p.t180 || 0}${i === 0 && hr ? ` · <span class="bhr${S.hr > 105 ? ' hot' : ''}">♥ ${hr}</span>` : ''}</small></span>${z ? `<span class="bn s">${z.won[i] || 0}</span>` : ''}<span class="bn">${p.legs || 0}</span><span class="bsc">${p.score}</span></div>`;
    const slots = S.bull ? '' : `<span class="bsl">${[0, 1, 2].map(k => { const v = S.visit[k]; return v ? `<i class="d${v.bust ? ' bu' : ''}">${v.bust ? 'BUST' : esc(v.label === 'BULL' ? 'BULL' : v.label)}</i>` : `<i class="${!over && k === S.visit.length ? 'nx' : ''}"></i>`; }).join('')}</span>`;
    const dl = n => `${n} dart${n === 1 ? '' : 's'} left`;
    const small = over ? (last && last.bust ? 'Bust' : `Visit ${S.visit.reduce((x, v) => x + (v.bust ? 0 : v.v), 0)}`) : dl(left);
    let ft;
    if (S.bull) ft = S.bull.me == null ? `<div class="bft"><span class="bwho">Throw one dart at the bull<small>Closest throws first</small></span></div>` : `<div class="bft"><span class="bwho">Bull up<small>${S.bull.op == null ? 'Opponent throwing' : 'Closest throws first'}</small></span></div>`;   /* 10 Dec (friction 6): say the action, not only the rule */
    else if (mine) {
      const s = me.score, opened = !(S.din && !me.opened);
      const rt = opened && s <= 170 && left ? ((S.plan && S.plan.length) ? S.plan : (typeof myRoute === 'function' ? myRoute(s, left) : null)) : null;
      const routes = !!document.querySelector('#routes .rt');
      const tog = routes ? `<button type="button" class="brtb" data-s4rt aria-expanded="${!!(window.LOOK && LOOK.routesOpen)}">Routes</button>` : '';
      if (opened && left && stake(0) && oneDart(s)) ft = `<div class="bft pr"><span class="bwho">${stake(0) === 'set' ? 'Set' : 'Match'} dart<small>Your throw · ${dl(left)}</small></span>${slots}<span class="br"><span class="bco"><b>${dbl(s)}</b></span></span></div>`;
      else if (rt && rt.length) ft = `<div class="bft"><span class="bwho">Your throw<small>${small}</small></span>${slots}<span class="br"><span class="bco">${rt.map((r, k) => `<b class="${k === rt.length - 1 ? 'db' : ''}">${esc(r)}</b>`).join('')}</span>${tog}</span></div>`;
      else ft = `<div class="bft"><span class="bwho">Your throw<small>${small}</small></span>${slots}<span class="br">${tog}</span></div>`;
    } else {
      const s = op.score, md = stake(1) && oneDart(s) ? stake(1) : '', n = left || 3, rt = s <= 170 && typeof route === 'function' ? route(s, n) : null;
      ft = `<div class="bft opt${md ? ' op' : ''}"><span class="bwho">${esc(first(op))} ${md ? 'for the ' + md : 'throwing'}<small>${small}</small></span>${slots}`
        + (rt && rt.length && !over ? `<span class="br"><span class="blb">needs<b>${s}</b></span><span class="bco op">${rt.map(r => `<b>${esc(r)}</b>`).join('')}</span></span>` : '') + `</div>`;
    }
    const legNo = (typeof legsPlayed === 'function' ? legsPlayed() : (me.legs + op.legs)) + 1;
    const hdr = `<div class="bg bhdr"><span class="bt">${esc(nm.comp)} · <b>${z ? 'Set ' + (z.setNo || 1) : 'Leg ' + legNo}</b></span>${z ? '<span class="bc">SETS</span>' : ''}<span class="bc">LEGS</span><span class="bc l">LEFT</span></div>`;
    const mm = money() && purse() ? `<span class="bmm">$${purse().toLocaleString('en-NZ')} to the winner</span>` : '';
    return { L, nm, need, z, mm: !!mm, body: `${mm}${hdr}${row(me, 0, '')}${row(op, 1, lastPill)}${ft}` };
  }

  /* ===== hud=1: the same bug for every format (501, sets, money match, pairs), sized to fit the 116/136 px dock under the pull pad ===== */
  const nm1 = n => { const w = String(n || '').replace(/'[^']*'\s*/g, '').trim().split(/\s+/); return (w.length > 1 && /^(the|big|little|old|young|mad|mr|mrs)$/i.test(w[0]) ? w[0] + ' ' + w[1] : w[0]) || ''; };
  const chipsH = (r, cls) => r.map((x, k) => `<b class="${k === r.length - 1 ? 'db' : ''}${cls ? ' ' + cls : ''}">${esc(x)}</b>`).join('');
  function hudHtml() {
    const z = S.s4 && S.s4.sets, pair = S.s4 && S.s4.pair, need = z ? z.legs : Math.ceil(S.bestOf / 2), me = S.p[0], op = S.p[1], cur = S.p[S.cur], L = level(), nm = names();
    if (money() && innerWidth <= 370) nm.where = 'Money match';   /* 360 wide: the strip clipped 'MONEY MATCH · BACK R…'; the venue stays in the line under it */
    const mine = (S.cur === 0 || !!(window.TOPS_HUDVIEW && !S.online && !cur.ai)) && !S.bull && !S.mateTurn, mateT = !!(pair && S.cur === 0 && S.mateTurn);   /* pass and play: whoever is up is a person holding this phone */
    const winsSet = i => S.p[i].legs === need - 1, winsMatch = i => winsSet(i) && (!z || z.won[i] === z.toWin - 1), stake = i => winsMatch(i) ? 'match' : z && winsSet(i) ? 'set' : '';
    const last = S.visit[S.visit.length - 1], over = S.visit.length >= 3 || !!(last && last.bust) || cur.score === 0, left = S.bull ? 0 : over ? 0 : 3 - S.visit.length;
    const lr = S.lastRec, lastPill = mine && !pair && lr && lr.who === nameOf(op) && !lr.won ? `<span class="blv${lr.bust ? ' bust' : ''}">LAST <b>${lr.bust ? 'BUST' : lr.tot}</b></span>` : '';
    const hr = Math.round(S.hr || 0), st = (S.s4 && S.s4.stat) || {}, pA = n => st[n] && st[n].d ? (st[n].p / st[n].d * 3).toFixed(1) : '–';
    const mateN = pair && me.mate ? me.mate.name : '', theirs = pair && pair.names ? pair.names : [];
    const label = i => pair ? (i === 0 ? [first(me), nm1(mateN)] : theirs.map(nm1)).join(' & ') : short(S.p[i]);
    const sub = i => pair ? (i === 0 ? [first(me), nm1(mateN)] : theirs.map(nm1)).map((n, k) => { const v = pA(i === 0 ? (k ? mateN : nameOf(me)) : theirs[k]); return v === '–' ? esc(n) : `${esc(n)} ${v}`; }).join(' · ')
      : `Avg ${avgOf(S.p[i], i)} · 180s ${S.p[i].t180 || 0}${i === 0 && hr ? ` · <span class="bhr${S.hr > 105 ? ' hot' : ''}">♥ ${hr}</span>` : ''}`;
    const row = (i, extra) => `<div class="bg brow${!S.bull && S.cur === i ? ' on' : ''}"><span class="bmk"><i></i></span><span class="bnm"><span class="bnl"><b>${esc(label(i))}</b>${extra || ''}</span><small>${sub(i)}</small></span>${z ? `<span class="bn s">${z.won[i] || 0}</span>` : ''}<span class="bn">${S.p[i].legs || 0}</span><span class="bsc">${S.p[i].score}</span></div>`;
    const slots = S.bull ? '' : `<span class="bsl">${[0, 1, 2].map(k => { const v = S.visit[k]; return v ? `<i class="d${v.bust ? ' bu' : ''}">${v.bust ? 'BUST' : esc(v.label)}</i>` : `<i class="${!over && k === S.visit.length ? 'nx' : ''}"></i>`; }).join('')}</span>`;
    const dl = n => `${n} dart${n === 1 ? '' : 's'} left`;
    const small = over ? (last && last.bust ? 'Bust' : `Visit ${S.visit.reduce((x, v) => x + (v.bust ? 0 : v.v), 0)}`) : dl(left);
    // the checkout hint: a suggested route and, on my own throw, one alternative that differs (tap it to aim at it); only for a finishable score
    const s = cur.score, opened = mine ? !(S.din && !me.opened) : true, can = !S.bull && opened && left > 0 && s >= 2 && s <= 170;
    let sug = null, alt = null;
    if (can) { try {
      if (mine) { sug = (S.plan && S.plan.length) ? S.plan : (typeof myRoute === 'function' ? myRoute(s, left) : null);
        const rs = typeof routesFor === 'function' ? routesFor(s, left, typeof prefDbl === 'function' ? prefDbl() : 16) : [], sj = sug ? sug.join(' ') : ''; const a = rs.find(x => x.r.join(' ') !== sj); alt = a ? a.r : null; }
      else sug = typeof route === 'function' ? route(s, left) : null; } catch (e) { sug = null; alt = null; } }
    if (sug && !sug.length) sug = null;
    const hint = sug ? `<span class="bhint${mine || mateT ? '' : ' op'}"><span class="hl"><i class="hk">${mine || mateT ? 'OUT' : 'NEEDS ' + s}</i>${chipsH(sug)}</span>${alt ? `<button type="button" class="hl hlt" data-s4alt="${esc(alt.join(' '))}" aria-label="Aim for ${esc(alt.join(' '))}"><i class="hk">OR</i>${chipsH(alt, 'a')}</button>` : ''}</span>` : '';
    const who = S.bull ? '' : mine ? 'Your throw' : mateT ? nm1(mateN) + ' throwing' : esc(first(op)) + ' throwing';
    let ft;
    if (S.bull) ft = S.bull.me == null ? `<div class="bft"><span class="bwho">Throw one dart at the bull<small>Closest throws first</small></span></div>` : `<div class="bft"><span class="bwho">Bull up<small>${S.bull.op == null ? 'Opponent throwing' : 'Closest throws first'}</small></span></div>`;
    else if (mine && opened && left && stake(0) && oneDart(s)) ft = `<div class="bft pr"><span class="bwho">${stake(0) === 'set' ? 'Set' : 'Match'} dart<small>Your throw · ${dl(left)}</small></span>${slots}<span class="br"><span class="bco"><b>${dbl(s)}</b></span></span></div>`;
    else ft = `<div class="bft${mine || mateT ? '' : ' opt'}${hint ? ' hh' : ''}"><span class="bwho">${who}<small>${small}</small></span>${slots}${hint ? `<span class="br">${hint}</span>` : ''}</div>`;
    const legNo = (typeof legsPlayed === 'function' ? legsPlayed() : (me.legs + op.legs)) + 1;
    const mm = money() && purse() ? `<span class="bmm">$${purse().toLocaleString('en-NZ')}${innerWidth <= 370 ? '' : ' to win'}</span>` : '';
    // More routes: opens the existing #routes list (the hudRt flag, which toggles body.hud-rt; separate from LOOK.routesOpen, which drives the Routes button); only on my own throw, with routes on offer
    const rtOn = !!(mine && can && $id('routes') && !$id('routes').hidden && document.querySelector('#routes .rt'));
    if (!rtOn) hudRt = false;
    const more = rtOn ? `<button type="button" class="bmore" data-s4more aria-expanded="${hudRt}">More routes</button>` : '';
    /* S5 LOOK: tc/look/40hud.js draws the dock from the same numbers (absent with ?look=0) */
    if (window.TOPS_LOOK && window.TOPS_HUDVIEW) return { L, nm, need, z, mm: !!mm, body: TOPS_HUDVIEW({ S, me, op, L, nm, z, pair, need, mine, mateT, stake, oneDart, dbl, left, over, last, lr, hr, label, sub, avgOf, sug, alt, s, opened, can, rtOn, hudRt, legNo, purse: money() ? purse() : 0, who, nameOf, first, nm1, mateN, esc }) };
    const ttl = (money() || pair || innerWidth <= 430) ? '' : esc(nm.comp) + ' · ';
    const hdr = `<div class="bg bhdr"><span class="bt"><span class="btx">${ttl}<b>${z ? 'Set ' + (z.setNo || 1) : (pair ? 'Pairs · ' : '') + 'Leg ' + legNo}</b>${mm}</span>${more}</span>${z ? '<span class="bc">SETS</span>' : ''}<span class="bc">LEGS</span><span class="bc l">LEFT</span></div>`;
    return { L, nm, need, z, mm: !!mm, body: `${hdr}${row(0, '')}${row(1, lastPill)}${ft}` };
  }
  let hudRt = false;   /* hud=1: the existing #routes list (the phone rail) is shown only after More routes */
  let bug = null, ev = null, lastBody = '', lastCls = '', lastEv = '';
  function ensure() {
    if (!bug) { const hud = $id('hud'); if (!hud) return false; bug = document.createElement('div'); bug.id = 's4bug'; bug.setAttribute('aria-live', 'polite'); hud.appendChild(bug);
      bug.addEventListener('click', e => { const mo = HUD && e.target.closest('[data-s4more]'); if (mo) { e.preventDefault(); e.stopPropagation(); hudRt = !hudRt; try { render(); } catch (x) {} return; } const al = HUD && e.target.closest('[data-s4alt]'); if (al) { e.preventDefault(); e.stopPropagation(); try { if (S && !S.busy && !S.done && (S.cur === 0 || (!S.online && !S.p[S.cur].ai)) && !S.mateTurn) { S.plan = al.getAttribute('data-s4alt').split(' '); S.planPicked = true; const t = targetPoint(S.plan[0]); setAim(t.x, t.y); renderRoutes(); updateUI(); } } catch (x) {} return; } const b = e.target.closest('[data-s4rt]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { LOOK.routesOpen = !LOOK.routesOpen; renderRoutes(); } catch (x) {} }); }
    if (!ev) { const top = document.querySelector('#hud .top'), tr = $id('hudTr'); if (top) { ev = document.createElement('div'); ev.className = 's4m-ev'; if (tr && tr.parentNode === top) top.insertBefore(ev, tr); else top.appendChild(ev); } }
    return true;
  }
  let seenK = '', geoK = '';
  function render() {
    const on = active(), b = document.body;
    if (!on) { hudRt = false; b.classList.remove('hud-rt'); if (b.classList.contains('s4m')) b.classList.remove('s4m', 's4m-L1', 's4m-L2', 's4m-L3', 's4m-L4', 's4m-L5', 's4m-L6', 's4m-seen'); return; }
    if (!ensure()) return;
    let h; try { h = HUD ? hudHtml() : html(); } catch (e) { console.warn('s4 match', e); b.classList.remove('s4m'); return; }
    b.classList.toggle('hud-rt', HUD && hudRt);
    const cls = `s4bug L${h.L}${h.z ? '' : ' nosets'}${h.mm ? ' mm' : ''}`; b.classList.toggle('s4m-money', !!h.mm); if (cls !== lastCls) { bug.className = cls; lastCls = cls; }
    if (h.body !== lastBody) { bug.innerHTML = h.body; lastBody = h.body; }
    const lk5 = window.TOPS_LOOK && window.TOPS_HUDVIEW, evh = lk5 ? `<b>${esc(h.nm.where)}</b><span>${esc([h.mm ? '$' + purse().toLocaleString('en-NZ') : h.nm.comp, h.nm.round].filter(Boolean).join(', '))}<i class="ft"> · ${h.z ? `first to ${h.z.toWin} sets, ${h.need} legs a set` : `first to ${h.need} leg${h.need === 1 ? '' : 's'}`}</i></span>` : `${h.mm ? `<i class="s4m-pp">$${purse().toLocaleString('en-NZ')}</i>` : ''}<b>${esc(h.nm.where)}</b><span>${h.mm ? esc((S.tier && S.tier.venue) || '') + ' · ' : ''}${h.nm.round ? esc(h.nm.round) + ' · ' : ''}${h.z ? `first to ${h.z.toWin} sets, ${h.need} legs a set` : `first to ${h.need} leg${h.need === 1 ? '' : 's'}`}</span>`; if (evh !== lastEv && ev) { ev.innerHTML = evh; lastEv = evh; }
    if (!b.classList.contains('s4m')) { b.classList.add('s4m'); }
    const lv = 's4m-L' + h.L; if (!b.classList.contains(lv)) { b.classList.remove('s4m-L1', 's4m-L2', 's4m-L3', 's4m-L4', 's4m-L5', 's4m-L6'); b.classList.add(lv); }
    // "Hold here to throw" only on a player's first three visits ever
    let seen = false; try { seen = (save.totThrows || 0) >= 9 || !!(window.TOPS_TIPS && !TOPS_TIPS.on()); } catch (e) {} const sk = String(seen); if (sk !== seenK) { b.classList.toggle('s4m-seen', seen); seenK = sk; }
    // banter sits one line under the release verdict at the top of the player pane; the routes sheet sits on the bug (measured once per size)
    const gk = innerWidth + 'x' + innerHeight; if (gk !== geoK) { geoK = gk; const pa = $id('pullArea'), r = pa && pa.getBoundingClientRect(); if (r && r.height) b.style.setProperty('--s4mbt', Math.round(r.top + 34) + 'px'); const br = bug.getBoundingClientRect(); if (br.height) b.style.setProperty('--s4mh', Math.round(br.height) + 'px'); }
  }
  // Career's format boards (tc/s4boards.js: pairs, sets, an S4 event's own legs, cricket, killer) own the screen while one is up (body.s4-board);
  // they redraw on 'tops:s4board' after every visit, so the bug checks again then too
  if (HUD) document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#routes .rt')) { hudRt = false; setTimeout(() => { try { render(); } catch (x) {} }, 0); } }, true);   /* picking a route closes the list */
  window.addEventListener('tops:s4board', () => { try { render(); } catch (e) {} });
  const _u = updateUI; updateUI = function () { const r = _u.apply(this, arguments); try { render(); } catch (e) {} return r; };
  const _r = renderRoutes; renderRoutes = function () { const r = _r.apply(this, arguments); try { render(); } catch (e) {} return r; };
  /* bull up: the footer follows the bull darts (Quality hold: it stayed on 'Throw one dart' after yours landed). Neither bull dart goes through updateUI, so redraw after each. */
  if (typeof bullLand === 'function') { const _bl = bullLand; bullLand = function () { const r = _bl.apply(this, arguments); try { render(); } catch (e) {} return r; }; }
  window.TOPS_S4BUG = { render, active, _html: () => { try { return html(); } catch (e) { return String(e); } } };
})();
