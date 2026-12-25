/* S4 Phone tab (Experience, behind ?s4=1). Hayden's playtest on 4.56: "That screen with your choices to play needs a redesign."
   The Phone tab was the old Circuit screen under a phone header: a wall of dark cards (the points goal as a sentence, a Playing now /
   Results toggle, the event card with round chips, the opponent's average, the prize, 'Lose now and you still take $40', the Best Leg
   table, the history card). This is the phone it's meant to be, in the S4 TV style:
     - your season goal as ONE progress bar ("150 Opens points for a DPNZ Tour place · 92 / 150")
     - ONE hero card for what's next: the event in progress (its art, the draw as a strip, the opponent's face and average, the prize,
       one big WALK ON), or tonight's pick when nothing is booked (BOOK IT), or the rest week (one button on), or the broke week
       (the ways back on tour); the Palace season is the same, in gold
     - the other events this week as compact swipeable poster cards
     - Rivals, the Back Page, Match bets and Practice as icon shortcuts
     - Results and Leaderboards (Best Leg, the history, the DPNZ Order of Merit) on their own tabs
   Every number and every action is the game's own: the data is Career's Circuit (TOPS_CIRCUIT, TOPS_S3); the buttons carry the same data
   attributes as the old screen (data-s3book, #s3Go, data-s3="rest|rec|mm|adv|toprac", data-s4l, data-hh), so booking, walking on,
   resting, the money match, the advance, the Back Page, Rivals and the bets run exactly as before. The event art is lifted from the old
   markup, so the Vinyl art swap still applies. */
(function () {
  'use strict';
  const FLAG = window.TOPS_LAUNCH ? !!TOPS_LAUNCH.s4 : (() => { try { const q = new URLSearchParams(location.search).get('s4'); if (q === '1' || q === '0') localStorage.setItem('tops_s4', q); return localStorage.getItem('tops_s4') === '1' || !!window.TOPS_S4BOOT; } catch (e) { return !!window.TOPS_S4BOOT; } })();
  if (!FLAG) return;
  const UI = window.TOPS_S3UI; if (!UI || typeof UI.view !== 'function') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  const LOG = (e, d) => { try { window.TOPS_LOG && TOPS_LOG.log && TOPS_LOG.log(e, d); } catch (x) {} };
  const CI = () => window.TOPS_CIRCUIT;
  const K = () => { try { const k = window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; if (k) try { k.bank = (career() || {}).bank || 0; } catch (e) {} return k; } catch (e) { return null; } };
  const SHORT = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Pro Tour', 'Palace'];
  const TRIM = [1, 2, 3, 3, 4, 5, 6];
  const RN = r => (window.TOPS_S3_ROUND ? TOPS_S3_ROUND(r) : r) || '';
  const RSH = r => r === 'G' ? 'Group' : r === 'L128' ? 'L128' : r;
  const PLAYS = (a, lv) => { try { return window.TOPS_OPP_SHIFT ? TOPS_OPP_SHIFT(a, lv, true) : a; } catch (e) { return a; } };
  const IC = {
    rivals: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l6 6-2 2-6-6V3h2zm14 0h2v2l-9.5 9.5 1.5 1.5-1.5 1.5-2-2-3 3 .5 2.5L5 22l-3-3 1-2 2.5.5 3-3-2-2L8 11l1.5 1.5L19 3z" fill="currentColor"/></svg>',
    paper: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V4zm15 4h2v10a2 2 0 0 1-4 0V8h2zM7 7v4h7V7H7zm0 6v1.5h7V13H7zm0 3v1.5h7V16H7z" fill="currentColor"/></svg>',
    bets: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V6zm6 2v2h2V8H9zm0 3v2h2v-2H9zm0 3v2h2v-2H9z" fill="currentColor"/></svg>',
    board: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
    fame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3h3v2a5 5 0 0 1-5 5 5 5 0 0 1-2 2v3h3v3H8v-3h3v-3a5 5 0 0 1-2-2 5 5 0 0 1-5-5V6h3V3zm-1 5a3 3 0 0 0 1.4 2.5A6 6 0 0 1 7 8H6zm12 0h-1a6 6 0 0 1-.4 2.5A3 3 0 0 0 18 8z" fill="currentColor"/></svg>',
  };
  let SUB = 'now';
  // the event and level art as the old markup drew it (the Vinyl swap applies there)
  function artFrom(h, lvc) { const t = document.createElement('template'); t.innerHTML = h; const by = {};
    t.content.querySelectorAll('[data-s3book]').forEach(b => { const a = b.closest('.s3-post, .s4h-post'), p = a && a.querySelector('.s3-part, .s4h-pbg'); if (p) by[b.dataset.s3book] = p.getAttribute('style') || ''; });
    // the level's own art: the old level card if it's there, else the venue plate on the same path the posters use (the Vinyl swap applies)
    const lvEl = t.content.querySelector('.s3-lvart'), m = String(h).match(/url\(([^)]*?)venue_t\d\.(jpg|webp)\)/) || (() => { const d = String(h).match(/url\(([^)]*?\/rb\/)[^)]*\.(jpg|webp)\)/); return d ? [d[0], d[1], 'jpg'] : ['', 's3/assets/rb/', 'jpg']; })();   /* the game's venue plates (s3/assets/rb/venue_tN.jpg) */
    const lvArt = i => lvEl && i === lvc ? lvEl.getAttribute('style') || '' : m ? `background:url(${m[1]}venue_t${i}.${m[2]}) 50% 35%/cover no-repeat,#111` : '';
    const rp = t.content.querySelector('.s4h-post.rec'), rb = rp && rp.querySelector('[data-s3book]'), why = rp && rp.querySelector('.s4h-why');
    return { recId: rb ? rb.dataset.s3book : null, why: why ? why.textContent.trim() : '', by, lv: lvArt(lvc), lvArt, rec: [...t.content.querySelectorAll('#s3Bl, #s3Hi')].map(n => n.outerHTML).join(''), t }; }
  const face = (name, avg, lv) => { try { const L = typeof oppLookFor === 'function' ? oppLookFor({ oppName: name, oppKey: name, oppAvg: avg }) : null; return L && typeof portrait === 'function' ? portrait(L, name, lv) : ''; } catch (e) { return ''; } };

  /* ---------- the season goal: one bar ---------- */
  function goal(c, C) {
    const L = C.LEVELS[c.level], nx = C.LEVELS[c.level + 1], have = (c.pts && c.pts[L.id]) || 0;
    let row = '';
    if (L.need) { const p = Math.min(1, have / L.need); row = `<div class="gl"><div class="gt"><span>${L.need} ${esc(SHORT[c.level])} points for ${nx ? 'a ' + esc(nx.n) + ' place' : 'the next level'}</span><b>${have}<small> / ${L.need}</small></b></div><div class="gb"><i style="width:${(p * 100).toFixed(1)}%"></i></div></div>`; }
    else if (L.id === 'dpnz' || L.oom) { let me = null; try { const t = L.id === 'dpnz' ? C.dpnzTable(c) : null; if (t) me = t.findIndex(r => r.you) + 1; } catch (e) {}
      row = `<div class="gl"><div class="gt"><span>${esc(L.id === 'dpnz' ? 'Top 10 on the Order of Merit go to the Trans-Tasman' : String(L.up || L.s || '').split('. ')[0])}</span>${me ? `<b>#${me}</b>` : ''}</div></div>`; }
    else row = `<div class="gl"><div class="gt"><span>${esc(String(L.up || L.s || '').split('. ')[0])}</span></div></div>`;
    const best = C.BEST_N && C.BEST_N[L.id], rule = L.need && best && best < 50 ? `Your best ${best} ${esc(SHORT[c.level])} results count` : '';
    const lad = `<ol class="lad" aria-label="Level ${c.level + 1} of 7">${C.LEVELS.map((x, i) => `<li class="${i < c.level ? 'd' : i === c.level ? 'on' : ''}" title="${esc(x.n)}"><i></i><span>${esc(['Pub', 'Club', 'Opens', 'DPNZ', 'Tasman', 'Tour', 'Palace'][i])}</span></li>`).join('')}</ol>`;
    const debt = c.debt ? `<div class="debt">You owe ${money(c.debt)} · half of each prize pays it back</div>` : '';
    return `<section class="s4p-goal"><div class="lvl"><span class="k">Level ${c.level + 1} of 7</span><b>${esc(L.n)}</b><span class="wk">Week ${c.week}</span></div>${row}${lad}${debt}</section>`;
  }
  /* ---------- the hero ---------- */
  function heroLive(c, C, A) {
    const lv = c.live, e = C.eventOf(lv.id), o = C.nextOpp(c), L = C.LEVELS[e.level];
    let name = ''; try { const v = TOPS_S3.view(); name = v && v.live && v.live.opp ? v.live.opp.name : ''; } catch (x) {}
    const avg = PLAYS(o.avg, o.tier != null ? o.tier : c.level), win = C.prizeFor(e, 'W'), safe = C.prizeFor(e, lv.rounds[lv.round]);
    const rn = o.round === 'G' ? `Group ${(lv.g ? lv.g.p : 0) + 1} of 3` : RN(o.round);
    const draw = lv.rounds.map((r, i) => `<li class="${i < lv.round ? 'w' : i === lv.round ? 'on' : ''}">${esc(r === 'G' && lv.g ? 'Group ' + lv.g.w + '–' + (lv.g.p - lv.g.w) : RSH(r))}</li>`).join('');
    let fc = ''; try { const w = window.TOPS_TOWN && TOPS_TOWN.week && TOPS_TOWN.week(); if (w && w.tonight && w.tonight.state === 'live') { const r = TOPS_TOWN.go(w.tonight.v, 'book'); const im = r && r.opp && r.opp.img || ''; fc = !im ? '' : /^\s*</.test(im) ? im : `<img alt="" src="${esc(im)}">`; } } catch (x) {}   /* the town's own face for tonight's man (live: no booking happens) */
    if (!fc && name) fc = face(name, o.avg, c.level);
    return `<article class="s4p-hero live" style="${esc(A.lv)}"><div class="sh"></div>
      <div class="top"><span class="tag">Playing now</span><span class="at">${esc(e.where || '')}</span></div>
      <h2 class="evn">${esc(e.n)}</h2><ol class="draw" aria-label="The draw">${draw}</ol>${pairsP(c, e)}
      <div class="vs"><div class="ph">${fc}</div><div class="who"><span class="k">${esc(rn)}${o.round === 'G' ? ' · win 2 to go through' : ''}</span><b class="nm">${esc(name || 'Your opponent')}</b><span class="av"><small>AVG</small>${esc(String(avg))}</span></div>
        <div class="pz"><span class="k">${e.card ? 'On the line' : 'Winner takes'}</span><b>${e.card ? 'Tour Card' : money(win)}</b>${safe && !e.card ? `<small>Lose now: ${money(safe)}</small>` : ''}</div></div>
      <button class="s4p-go" type="button" id="s3Go"><b>Play tonight</b><small>${esc(rn)}${L.legs ? ' · best of ' + L.legs : ''}</small></button></article>`;
  }
  /* set 5 carried over (Q&D 4.59): the once-a-year Trans-Tasman night in its own voice: gold ONCE A YEAR · BRISBANE tag, the selling line,
     the green-and-gold Brisbane oche art */
  const isTT = e => e && (e.id === 'tt_bne' || /^Trans-Tasman Championship$/i.test(e.n || ''));
  const TT_ART = 'background-image:url(' + (window.TOPS_MBP || (u => u))('s3/plates/tt_oche.webp') + ')';
  /* pairs nights (Producer 10 Dec): only real pairs nights say Pairs, and the partner is named once */
  const isPairsNight = (c, e) => { try { return !!(window.TOPS_FORMATS && TOPS_FORMATS.isPairs(e, c.week)); } catch (x) { return false; } };
  const pairsP = (c, e) => { try { const l = window.TOPS_FORMATS && TOPS_FORMATS.pairsLine(c, e); return l ? `<p class="s4h-pairs">${esc(l)}</p>` + (window.TOPS_PICK ? TOPS_PICK.row(c, e) : '') : ''; } catch (x) { return ''; } };
  function posterHero(c, C, A, e) {
    const L = C.LEVELS[e.level], win = C.prizeFor(e, 'W'), pts = C.pointsFor(e, 'W'), fmt = e.kind === 'groupko' ? `Groups, then last ${e.size / 2}` : `${e.size}-player knockout`;
    const tag = e.jump ? 'Win it to move up' : e.card ? 'Tour Card on the line' : e.id === A.recId ? 'Recommended' : 'Tonight', tt = isTT(e);
    return `<article class="s4p-hero${tt ? ' s5tt' : ''}" style="${esc(tt ? TT_ART : A.by[e.id] || A.lvArt(e.level) || A.lv)}"><div class="sh"></div>
      <div class="top">${tt ? '<span class="tag s5gold">Once a year · Brisbane</span>' : `<span class="tag">${esc(tag)}</span><span class="at">${esc(e.where || '')}</span>`}</div>
      <h2 class="evn">${esc(e.n)}</h2>${tt ? '<div class="s5sell">Win one match. <span>Get a Tour Card.</span></div>' : ''}<span class="fmt">${esc(e.id === A.recId && A.why ? A.why : (isPairsNight(c, e) ? 'Pairs · ' : '') + fmt + ' · best of ' + L.legs)}</span>${pairsP(c, e)}
      <div class="kv"><div><b>${e.card ? 'Tour Card' : money(win)}</b><small>${e.card ? 'semi-final or better' : 'to the winner'}</small></div>${pts ? `<div><b>${pts}</b><small>points</small></div>` : ''}<div><b>${e.funded && !e.cost ? 'Paid' : money(e.cost)}</b><small>to enter</small></div></div>
      ${e.canAfford ? `<button class="s4p-go" type="button" data-s3book="${esc(e.id)}"><b>Book · ${e.cost ? money(e.cost) : 'Free'}</b><small>Leaves ${money(c.bank - e.cost)} in the tour budget</small></button>`
        : `<button class="s4p-go off" type="button" disabled><b>Need ${money(e.cost)}</b><small>You have ${money(c.bank)}</small></button>`}</article>`;
  }
  /* set 5 carried over (Q&D 4.59): waiting for Q-School is a Q-School poster: art, the week, ONE TOUR CARD, the facts, what you have
     against the trip, and the game's own way on (Back to the DPNZ Tour), all in the first view */
  function qsHero(c, C, pl) {
    const ev = C.eventOf && C.eventOf('qschool'), wk = pl.qsWeek, now = c.week || 0, cost = ev ? (ev.entry || 0) + (ev.travel || 0) : 0, bank = c.bank || 0, togo = Math.max(0, cost - bank), pc = cost ? Math.min(100, bank / cost * 100) : 0;
    const pts = pl.carry + ' point' + (pl.carry === 1 ? '' : 's') + ' carry over';
    return `<article class="s4p-hero rest qs s3-restback s5qs" data-s5="1" style="background-image:url(assets/cards/art/rd_qschool.webp)"><div class="sh"></div>
      <div class="top"><span class="tag">Week ${wk}${wk > now ? ' · in ' + (wk - now) + ' week' + (wk - now === 1 ? '' : 's') : ''}</span>${ev && ev.where ? `<span class="at">${esc(ev.where)}</span>` : ''}</div>
      <h2 class="evn">Q-School <em>One Tour Card.</em></h2>
      <div class="kv"><div><b>Tour Card</b><small>semi-final or better</small></div><div><b>Your level</b><small>field to match</small></div>${cost ? `<div><b>${money(cost)}</b><small>trip with travel</small></div>` : ''}</div>
      ${cost ? `<div class="qsv"><span>You have ${money(bank)} in the tour budget</span><b>${togo ? money(togo) + ' to go' : 'Covered'}</b></div><div class="qsbar"><i style="width:${pc.toFixed(0)}%"></i></div>` : ''}
      <button class="s4p-go" type="button" data-s3="rest"><b>Back to the DPNZ Tour</b><small>Q-School place kept · ${pts}</small></button>
      <span class="fmt">Optional. The DPNZ Tour runs every week while you wait.</span></article>`;
  }
  function restHero(c, C, A) {
    const L = C.LEVELS[c.level], nx = C.nextEventWeek ? C.nextEventWeek(c) : null, pl = C.restPlan ? C.restPlan(c) : null;
    if (pl && pl.back === 'dpnz' && pl.why === 'qschool') return qsHero(c, C, pl);
    if (pl && pl.back === 'dpnz') { const qs = pl.why === 'qschool';
      return `<article class="s4p-hero rest" style="${esc(A.lv)}"><div class="sh"></div><div class="top"><span class="tag">${qs ? 'Q-School is next' : 'Season over here'}</span></div>
        <h2 class="evn">${qs ? 'Wait on the DPNZ Tour' : 'Back to the DPNZ Tour'}</h2><span class="fmt">${qs ? `Q-School is in week ${pl.qsWeek}. Your place is kept.` : `Nothing left on at the ${esc(C.LEVELS[pl.fromLevel].n)}.`} ${pl.carry} point${pl.carry === 1 ? '' : 's'} carry over.</span>
        <button class="s4p-go" type="button" data-s3="rest"><b>Back to the DPNZ Tour</b><small>A new season</small></button></article>`; }
    if (nx == null) return `<article class="s4p-hero rest" style="${esc(A.lv)}"><div class="sh"></div><div class="top"><span class="tag">Rest week</span></div><h2 class="evn">Nothing on</h2><span class="fmt">No event at ${esc(L.n)} for now. Play a money match or practise.</span>
      <div class="two"><button class="s4p-gh" type="button" data-s3="mm">Money match</button><button class="s4p-gh" type="button" data-s3="toprac">Practice</button></div></article>`;
    const gap = nx - c.week, evs = C.calendar(Object.assign({}, c, { week: nx })), e = evs.slice().sort((a, b) => a.cost - b.cost)[0];
    return `<article class="s4p-hero rest" style="${esc(A.lv)}"><div class="sh"></div><div class="top"><span class="tag">Rest week</span><span class="at">Week ${c.week}</span></div>
      <h2 class="evn">${e ? esc(e.n) : 'Next event'}</h2><span class="fmt">Week ${nx} · ${gap > 1 ? gap + ' weeks away' : 'next week'}</span>
      ${e ? `<div class="kv"><div><b>${money(C.prizeFor(e, 'W'))}</b><small>to the winner</small></div><div><b>${money(e.cost)}</b><small>to enter</small></div><div><b>${money(c.bank)}</b><small>your budget</small></div></div>` : ''}
      <button class="s4p-go" type="button" data-s3="rest"><b>${gap > 1 ? 'Skip to week ' + nx : 'On to week ' + nx}</b><small>${gap > 1 ? gap + ' weeks on' : 'One week on'}</small></button></article>`;
  }
  function brokeHero(c, C, A) {
    const ro = C.recoveryOffer ? C.recoveryOffer(c) : null, mm = (typeof MM_PAY !== 'undefined' && MM_PAY[c.level]) || null;
    return `<article class="s4p-hero broke" style="${esc(A.lv)}"><div class="sh"></div><div class="top"><span class="tag">Can't afford a trip</span><span class="at">Budget ${money(c.bank)}</span></div>
      <h2 class="evn">Get back on tour</h2>
      ${ro ? `<button class="s4p-go" type="button" data-s3="rec"><b>Recovery entry</b><small>${esc(ro.n)} · ${money(ro.cost)} covered. Win or lose, half of each prize pays it back</small></button>` : ''}
      <div class="two"><button class="s4p-gh" type="button" data-s3="mm">Money match${mm ? `<small>Win ${money(mm)}</small>` : ''}</button>${c.debt ? '' : `<button class="s4p-gh" type="button" data-s3="adv">Advance<small>Two entries</small></button>`}</div></article>`;
  }
  function mini(c, C, A, e) {
    const win = C.prizeFor(e, 'W');
    const tt = isTT(e);
    return `<article class="s4p-mini${tt ? ' s5tt' : ''}" style="${esc(tt ? TT_ART : A.by[e.id] || A.lvArt(e.level) || '')}"><div class="sh"></div><span class="tg${tt ? ' s5gold' : ''}">${tt ? 'Once a year · Brisbane' : e.jump ? 'Move up' : e.card ? 'Tour Card' : esc(e.where || '')}</span><b class="n">${esc(e.n)}</b>
      <span class="m"><b>${e.card ? 'Card' : money(win)}</b>${C.pointsFor(e, 'W') ? ' · ' + C.pointsFor(e, 'W') + ' pts' : ''} · ${e.funded && !e.cost ? 'paid' : money(e.cost) + ' in'}</span>
      ${e.canAfford ? `<button type="button" data-s3book="${esc(e.id)}">Book · ${e.cost ? money(e.cost) : 'Free'}</button>` : `<button type="button" disabled>Need ${money(e.cost)}</button>`}</article>`;
  }
  function shortcuts() {
    const Lv = window.TOPS_LIVING, ed = (() => { try { return Lv && !Lv.off && Lv.latest ? Lv.latest() : null; } catch (e) { return null; } })(), shut = !!window.TOPS_TAB_SHUT;
    const b = (attr, ic, t, sub, off) => `<button type="button" ${attr}${off ? ' class="off"' : ''}><span class="ic">${ic}</span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
    return `<nav class="s4p-sc" aria-label="Shortcuts">${b('data-s4l="rivals"', IC.rivals, 'Rivals')}${b('data-s4l="gazette"', IC.paper, 'News', ed ? '' : 'Soon', !ed)}${b('data-hh="ph-tab"', IC.bets, 'Bets', shut ? 'Soon' : '', shut)}</nav>`;
  }
  function results(c, C) {
    const hs = (c.history || []).slice().reverse().slice(0, 20);
    if (!hs.length) return `<div class="s4p-empty"><b>No results yet</b><span>Every event you play shows here: finish, prize money and points.</span><div class="s4p-r0g" aria-hidden="true"><span><small>Played</small><b>0</b></span><span><small>Best finish</small><b>–</b></span><span><small>Prizes</small><b>$0</b></span></div><button type="button" class="s4p-r0b" data-s4p="now">Play your first event</button></div>`;
    return `<ol class="s4p-res">${hs.map(h => `<li class="${h.fin === 'W' ? 'win' : ''}"><span><b>${esc(h.n)}</b><small>Week ${h.week} · ${esc(C.LEVELS[h.level].n)}</small></span><span class="r"><b>${esc((C.FIN_NAME || {})[h.fin] || h.fin)}</b><small>${h.prize ? '+' + money(h.prize) : '$0'}${h.pts ? ' · +' + h.pts + ' pts' : ''}</small></span></li>`).join('')}</ol>`;
  }
  function boards(c, C, A) {
    let oom = '';
    try { if (C.LEVELS[c.level].id === 'dpnz') { const t = C.dpnzTable(c); oom = `<div class="s4p-box"><div class="bh"><b>DPNZ Order of Merit</b><span>Top 10 go to the Trans-Tasman</span></div><ol class="s4p-tbl">${t.map((r, i) => `<li class="${r.you ? 'you' : ''}${i === 9 ? ' cut' : ''}"><span>${i + 1}</span><span>${esc(r.you ? 'You' : r.n)}</span><b>${r.pts}</b></li>`).join('')}</ol></div>`; } } catch (e) {}
    const hof = window.TOPS_LIVING && !TOPS_LIVING.off ? `<button type="button" class="s4p-row" data-s4l="hof"><span class="ic">${IC.fame}</span><span><b>Hall of Fame</b><small>The mates’ wall, Seasons 1 to ${(window.TOPS_LAUNCH && TOPS_LAUNCH.season) || 4}</small></span><i>›</i></button>` : '';
    return oom + `<div class="s4p-recs">${A.rec}</div>` + hof;
  }
  /* Day-2 return row (doc 149 section 5): level progress + the next unlock in reach, under the hero. OFF by default (?s4return=1, localStorage tops_s4_return=1, or window.TOPS_S4RETURN_ON).
     Reads tc/s4return.js only; no new currency, no timer, no streak, no advantage. The fixture is the hero itself, so the row repeats only what the hero does not. */
  const retOn = () => { try { return !!(window.TOPS_S4RETURN_ON || /[?&]s4return=1\b/.test(location.search) || localStorage.getItem('tops_s4_return') === '1'); } catch (e) { return false; } };
  const nextUp = () => { if (!retOn() || !window.TOPS_S4RETURN) return ''; try { const v = TOPS_S4RETURN.view(career(), { circuit: CI(), lvrew: window.TOPS_LVREW, noRepair: () => { try { return window.TOPS_LVREW && TOPS_LVREW.noRepair ? TOPS_LVREW.noRepair() : false; } catch (e) { return false; } }, ownsShirt: x => { try { return typeof SHIRTS !== 'undefined' && SHIRTS.includes(x); } catch (e) { return false; } }, ownsFlight: x => { try { return typeof FLIGHTS !== 'undefined' && FLIGHTS.includes(x); } catch (e) { return false; } } }); if (!v.show || (!v.level && !v.next)) return '';
    return `<div class="s4p-nu" role="group" aria-label="Next up"><div class="s4p-sh">Next up</div>${v.level ? `<p><b>${esc(v.level.text)}</b></p><div class="gb" aria-hidden="true"><i style="width:${v.level.pct}%"></i></div>` : ''}${v.next ? `<p class="nx"><span>Next unlock</span> ${esc(v.next.text)}</p>` : ''}</div>`; } catch (e) { return ''; } };
  function phone(h) {
    const C = CI(), c = K(); if (!C || !c || c.level == null || !C.LEVELS[c.level]) return h;
    const A = artFrom(h, c.level), tabs = [['now', c.live ? 'Playing now' : 'This week'], ['results', 'Results'], ['boards', 'Leaderboards']];
    const seg = `<div class="s4p-seg" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" data-s4p="${k}" aria-selected="${SUB === k}">${n}</button>`).join('')}</div>`;
    let body = '';
    if (SUB === 'results') body = results(c, C);
    else if (SUB === 'boards') body = boards(c, C, A);
    else {
      const cal = c.live ? [] : C.calendar(c);
      if (c.live) body = heroLive(c, C, A);
      else if (!cal.length) body = restHero(c, C, A);
      else if (C.broke(c)) body = brokeHero(c, C, A) + `<div class="s4p-sh">On this week</div><div class="s4p-rail">${cal.map(e => mini(c, C, A, e)).join('')}</div>`;
      else { const pick = cal.find(e => isTT(e) && e.canAfford) || cal.find(e => e.id === A.recId) || cal.find(e => e.canAfford && (e.jump || e.card)) || cal.find(e => e.canAfford) || cal[0], rest = cal.filter(e => e !== pick);
        body = posterHero(c, C, A, pick) + nextUp() + (rest.length ? `<div class="s4p-sh">Also on this week</div><div class="s4p-rail">${rest.map(e => mini(c, C, A, e)).join('')}</div>` : ''); }
    }
    LOG('s4_phone_view', { sub: SUB, live: !!c.live, lv: c.level });
    return `<div class="s4p L${TRIM[c.level]}">${goal(c, C)}${seg}${SUB === 'now' ? shortcuts() : ''}${body}</div>`;
  }
  const _view = UI.view;
  UI.view = function (t) { const h = _view.apply(this, arguments); if (t !== 'circuit' || window.TOPS_S4PHONE_OFF) return h; try { return phone(h); } catch (e) { console.warn('s4 phone', e); return h; } };
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('#rbApp [data-s4p]'); if (!b) return; SUB = b.dataset.s4p; try { TOPS_RB.render(); } catch (e) {} }, true);
  /* Hayden 4.56: the header said YOU. save.name can be empty for a player who signed in with Google: the header takes the signed-in name
     (Engine is fixing the source; this only fills a header that would otherwise say 'You') */
  const realName = () => { const n = String((typeof save !== 'undefined' && save.name) || '').trim(); if (n && !/^you$/i.test(n)) return n;
    try { const u = window.NET && NET.user, m = (u && u.user_metadata) || {}; const g = String(m.full_name || m.name || '').replace(/\s*[\(\[].*$/, '').trim(); if (g) return g.split(' ')[0]; } catch (e) {} return ''; };
  const fixName = () => { try { const el = document.getElementById('rbName'); if (!el) return; const tn = [...el.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); if (!tn || !/^\s*you\s*$/i.test(tn.textContent)) return; const r = realName(); if (r) tn.textContent = r; } catch (e) {} };
  if (typeof UI.wire === 'function') { const _w = UI.wire; UI.wire = function () { const r = _w.apply(this, arguments); fixName(); return r; }; }
  window.TOPS_S4PHONE = { realName, fixName, phone, sub: k => { if (k) SUB = k; return SUB; } };
})();
