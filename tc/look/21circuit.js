/* TOPS LOOK · 21 Circuit: the season as a picture. A ladder of the seven rooms (yours open, the ones behind you ticked, the ones ahead dark), then the one
   night to book or play, the rest of the week, and who is on your heels. Results is your season drawn as finishes; Table is where you stand. */
(function () {
  const X = window.TOPS_LOOK_UI; if (!X) return; const { esc, money, IC, venue, LV, head, facts, h, bar, cup } = X;
  const CI = () => window.TOPS_CIRCUIT, PLAYS = (a, lv) => { try { return window.TOPS_OPP_SHIFT ? TOPS_OPP_SHIFT(a, lv, true) : a; } catch (e) { return a; } };
  const K = () => { try { const k = window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; if (k) k.bank = (career() || {}).bank || 0; return k; } catch (e) { return null; } };
  const RN = r => (window.TOPS_S3_ROUND ? TOPS_S3_ROUND(r) : r) || '';
  /* 'DPNZ Tour · Auckland' = a series and a stop: the stop is the headline */
  /* the night's picture is the walk to the stage, the ladder's is the room: never the same photo twice on one screen */
  const PK = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'];
  const night = i => { const k = PK[Math.max(0, Math.min(6, i | 0))]; for (const n of ['venues/' + k + '_walk.webp', 'venues/' + k + '_wide.webp']) if (X.ART.has(n)) return X.ART(n); return `s3/plates/${k}_walk.webp`; };
  const split = n => { const m = /^(.*?) · (.+)$/.exec(n || ''); return m ? [m[2], m[1]] : [n, '']; };
  const fmt = (C, e, L) => (e.kind === 'groupko' ? 'groups, then last ' + e.size / 2 : e.size + ' players') + ', best of ' + L.legs;

  function ladder(c, C) {
    return `<ol class="lk-lad" aria-label="Seven levels. You are on ${esc(C.LEVELS[c.level].n)}">${C.LEVELS.map((x, i) => { const st = i < c.level ? 'done' : i === c.level ? 'now' : 'next', L = x;
      const have = (c.pts && c.pts[L.id]) || 0; let mid = '';
      if (st === 'now') { const nx = C.LEVELS[i + 1]; let pt = ''; if (L.need) pt = `<span class="pt">${have} of ${L.need} points</span>${bar(100 * have / L.need)}`; else if (L.id === 'dpnz') { try { const me = C.dpnzTable(c).findIndex(r => r.you) + 1; if (me) pt = `<span class="pt">#${me} on the Order of Merit</span>`; } catch (e) {} } mid = `<div class="tx"><b class="nm">${esc(L.n)}</b>${pt}</div>`; }
      return `<li class="${st} v${i}" title="${esc(x.n)}"><i style="background-image:url(${venue(i)})"></i>${mid || `<span>${LV[i]}</span>`}${st === 'done' ? IC('check') : ''}</li>`; }).join('')}</ol>`;
  }
  function under(c, C) { const L = C.LEVELS[c.level], nx = C.LEVELS[c.level + 1], best = C.BEST_N && C.BEST_N[L.id];
    const t = L.need ? `${L.need} points ${nx ? 'and you are in the ' + esc(nx.n.replace(/^The /, '')) : 'moves you up'}.${best && best < 50 ? ` Best ${best} count.` : ''}` : esc(String(L.up || L.s || '').split('. ')[0]) + '.';
    return `<p class="lk-under">${t}${c.debt ? ` <em>You owe ${money(c.debt)}. Half of each prize pays it back.</em>` : ''}</p>`; }

  /* ---------- the night ---------- */
  const shell = (art, o) => `<article class="lk-ev${o.cls ? ' ' + o.cls : ''}${o.cup ? ' has-cup' : ''}"><div class="pic" style="background-image:url(${art})">${o.chip ? `<span class="lk-chip${o.gold ? ' is-gold' : ''}">${o.chip}</span>` : ''}<div class="hd">${o.over ? `<span>${o.over}</span>` : ''}<h2>${o.title}</h2></div>${o.cup ? `<img class="cp" src="${o.cup}" alt="">` : ''}</div>${o.body}</article>`;
  const pairs = (c, e) => { try { const l = window.TOPS_FORMATS && TOPS_FORMATS.pairsLine(c, e); return l ? `<p class="lk-note">${esc(l)}</p>${window.TOPS_PICK ? TOPS_PICK.row(c, e) : ''}` : ''; } catch (x) { return ''; } };
  function nightCard(c, C, e, rec, why) {
    const L = C.LEVELS[e.level], win = C.prizeFor(e, 'W'), pts = C.pointsFor(e, 'W'), [t, over] = split(e.n);
    const chip = e.card ? 'Tour Card on the line' : e.jump ? 'Win it and move up' : e.invite ? 'Invitation' : e.id === rec ? 'Best pick this week' : '';
    return shell(e.card ? 'assets/cards/art/rd_qschool.webp' : night(e.level), { title: esc(t), over: esc(over || (e.where && e.where !== t ? e.where : '')), chip, gold: e.card || e.jump, cup: cup(e.id, 1), body:
      (why ? `<p class="lk-note">${esc(why)}</p>` : '') + pairs(c, e) +
      facts([e.card ? ['Tour Card', C.cardBar ? esc(C.cardBar().short) + ' or better' : 'semi-final or better'] : [money(win), 'to the winner', 'is-green'], pts ? [pts, 'points'] : null, [e.size, e.kind === 'groupko' ? 'players, in groups' : 'players'], ['Best of ' + L.legs, 'legs']]) +
      (e.canAfford ? `<button class="lk-btn" type="button" data-s3book="${esc(e.id)}"><span>Enter${e.cost ? ' · ' + money(e.cost) : ''}</span><small>${e.funded && !e.cost ? 'Your trip is paid' : `${e.travel ? 'Travel included. ' : ''}Leaves ${money(c.bank - e.cost)}`}</small></button>`
        : `<button class="lk-btn" type="button" disabled><span>Need ${money(e.cost)}</span><small>You have ${money(c.bank)}</small></button>`) });
  }
  function liveCard(c, C) {
    const lv = c.live, e = C.eventOf(lv.id), o = C.nextOpp(c), L = C.LEVELS[e.level], [t, over] = split(e.n); let name = ''; try { const v = TOPS_S3.view(); name = v && v.live && v.live.opp ? v.live.opp.name : ''; } catch (x) {}
    const avg = PLAYS(o.avg, o.tier != null ? o.tier : c.level), win = C.prizeFor(e, 'W'), safe = C.prizeFor(e, lv.rounds[lv.round]), rn = o.round === 'G' ? `Group match ${(lv.g ? lv.g.p : 0) + 1} of 3` : RN(o.round);
    const draw = `<ol class="lk-draw" aria-label="The draw">${lv.rounds.map((r, i) => `<li class="${i < lv.round ? 'w' : i === lv.round ? 'on' : ''}"><i></i><span>${esc(r === 'G' ? 'Group' + (lv.g && lv.g.p ? ' ' + lv.g.w + '–' + (lv.g.p - lv.g.w) : '') : r)}</span></li>`).join('')}</ol>`;
    const shut = !!window.TOPS_TAB_SHUT;
    return shell(night(e.level), { cls: 'live', cup: cup(e.id, 1), title: esc(t), over: esc(over || e.where || ''), chip: 'You are in', body: draw + pairs(c, e) +
      `<div class="lk-opp">${head(name || 'Opponent', o.avg, c.level, 'xl')}<div><span>${esc(rn)}</span><b>${esc(name || 'Your opponent')}</b><small>Averages ${esc(String(avg))}</small></div><div class="pz"><b>${e.card ? 'Tour Card' : money(win)}</b><small>${e.card ? 'on the line' : 'to the winner'}</small></div></div>` +
      `<button class="lk-btn" type="button" id="s3Go"><span>Walk on</span><small>Best of ${L.legs}${safe && !e.card ? '. Lose and you still take ' + money(safe) : ''}</small></button>${shut ? '' : `<button type="button" class="lk-btn is-q lk-bet" data-hh="ph-tab">${IC('ticket')} Match bets</button>`}` });
  }
  function restCard(c, C) {
    const L = C.LEVELS[c.level], nx = C.nextEventWeek ? C.nextEventWeek(c) : null, pl = C.restPlan ? C.restPlan(c) : null, go = (b, s) => `<button class="lk-btn" type="button" data-s3="rest"><span>${b}</span>${s ? `<small>${s}</small>` : ''}</button>`;
    if (pl && pl.back === 'dpnz') { const qs = pl.why === 'qschool', ev = C.eventOf && C.eventOf('qschool'), cost = ev ? (ev.entry || 0) + (ev.travel || 0) : 0, keep = `${pl.carry} point${pl.carry === 1 ? '' : 's'} carry over`;
      return qs ? shell('assets/cards/art/rd_qschool.webp', { cls: 's3-restback', title: 'Q-School', over: `Week ${pl.qsWeek}, in ${pl.qsWeek - c.week} week${pl.qsWeek - c.week === 1 ? '' : 's'}`, chip: 'One Tour Card', gold: 1, body: `<p class="lk-note">Your place is kept. The DPNZ Tour runs every week while you wait.</p>` + facts([[money(cost), 'trip with travel'], [money(c.bank), 'you have', c.bank >= cost ? 'is-green' : '']]) + go('Back to the DPNZ Tour', keep) })
        : shell(night(3), { cls: 's3-restback', title: 'Back to the DPNZ Tour', over: `Nothing left at the ${esc(C.LEVELS[pl.fromLevel].n)}`, body: go('Start a new season', keep) }); }
    if (nx == null) return shell(night(c.level), { title: 'Nothing on', over: 'Rest week', body: `<p class="lk-note">No event at ${esc(L.n)} for now. Play for cash or get some practice in.</p><div class="lk-two"><button class="lk-btn is-2" type="button" data-s3="mm">Money match</button><button class="lk-btn is-2" type="button" data-s3="toprac">Practice</button></div>` });
    const gap = nx - c.week, e = C.calendar(Object.assign({}, c, { week: nx })).slice().sort((a, b) => a.cost - b.cost)[0], [t, over] = split(e ? e.n : 'Next event');
    return shell(night(e ? e.level : c.level), { cup: e ? cup(e.id, 1) : '', title: esc(t), over: esc(over || (e && e.where) || ''), chip: `Week ${nx}${gap > 1 ? ', ' + gap + ' weeks away' : ', next week'}`, body: (e ? facts([[money(C.prizeFor(e, 'W')), 'to the winner', 'is-green'], [money(e.cost), 'to enter'], [money(c.bank), 'you have']]) : '') + go(gap > 1 ? 'Skip to week ' + nx : 'On to week ' + nx, gap > 1 ? 'Rest weeks cost nothing' : '') + `<button class="lk-btn is-q" type="button" data-s3="toprac">Practise first</button>` });
  }
  function brokeCard(c, C) { const ro = C.recoveryOffer ? C.recoveryOffer(c) : null, mm = (typeof MM_PAY !== 'undefined' && MM_PAY[c.level]) || null;
    return shell(X.s3('assets/rb/backroom.jpg'), { title: 'Get back on tour', over: `${money(c.bank)} won’t cover a trip`, body: `<p class="lk-note">${mm ? `The back room pays ${money(mm)} if you win.` : 'There is money in the back room.'} Nothing to lose.</p>` + (ro ? `<button class="lk-btn" type="button" data-s3="rec"><span>Recovery entry</span><small>${esc(ro.n)}, ${money(ro.cost)} covered. Half of each prize pays it back</small></button><button class="lk-btn is-2" type="button" data-s3="mm">Money match</button>` : `<button class="lk-btn" type="button" data-s3="mm"><span>Play the money match</span></button>`) + (c.debt ? '' : `<button class="lk-btn is-q" type="button" data-s3="adv">Take an advance: two entries now, paid back from prizes</button>`) }); }
  /* when every other night pays the same (a tour week), only the town and the price differ, so only those are shown */
  const also = (c, C, L) => { if (!L.length) return ''; const pay = e => C.prizeFor(e, 'W') + '|' + C.pointsFor(e, 'W'), same = L.length > 2 && L.every(e => pay(e) === pay(L[0]) && !e.card && !e.jump && split(e.n)[1] === split(L[0].n)[1]);
    if (same) return h('Also this week', `<span>All pay ${money(C.prizeFor(L[0], 'W'))}</span>`) + `<div class="lk-cities">${L.map(e => `<button type="button" data-s3book="${esc(e.id)}"${e.canAfford ? '' : ' disabled'} aria-label="Enter ${esc(e.n)} for ${money(e.cost)}">${cup(e.id) ? `<img src="${cup(e.id)}" alt="" loading="lazy">` : ''}<span class="t"><b>${esc(split(e.n)[0])}</b><small>${e.cost ? money(e.cost) : 'Free'}</small></span></button>`).join('')}</div>`;
    return h('Also this week') + `<ul class="lk-list lk-also">${L.map((e, i) => { const [t, over] = split(e.n), pts = C.pointsFor(e, 'W'); return `<li class="lk-row">${cup(e.id) ? `<img class="lk-cup" src="${cup(e.id)}" alt="" loading="lazy">` : ''}<span class="lk-row-t"><b>${esc(t)}</b><small>${e.card ? 'Tour Card' : `<em>${money(C.prizeFor(e, 'W'))}</em>`}${pts ? ' · ' + pts + ' pts' : ''}${e.jump ? ' · win and move up' : ''}</small></span>${e.canAfford ? `<button type="button" class="lk-btn is-2 is-sm" data-s3book="${esc(e.id)}" aria-label="Enter ${esc(e.n)} for ${money(e.cost)}">${e.cost ? money(e.cost) : 'Free'}</button>` : `<span class="lk-row-e">${money(e.cost)}</span>`}</li>`; }).join('')}</ul>`; };
  function around() {
    const L = window.TOPS_LIVING && !TOPS_LIVING.off ? TOPS_LIVING : null; if (!L) return ''; let R = {}, ed = null; try { R = L.rivals() || {}; } catch (e) {} try { ed = L.latest && L.latest(); } catch (e) {}
    const KN = { nemesis: 'Your nemesis', banker: 'You own this one', shadow: 'Keeps turning up', emerging: 'One to watch' }, rs = Object.keys(KN).filter(k => R[k]).map(k => [k, R[k]]);
    const riv = rs.length ? rs.slice(0, 2).map(([k, r]) => `<li><button type="button" class="lk-row" data-s4l="profile" data-a="${k}">${head(r.oppId, null, null, 'lg')}<span class="lk-row-t"><b>${esc(r.oppId)}</b><small>${KN[k]}</small></span><span class="lk-row-e"><b class="num">${r.h2h.w}–${r.h2h.l}</b>${IC('next')}</span></button></li>`).join('') : '';
    const all = `<li><button type="button" class="lk-row" data-s4l="rivals"><span class="lk-row-p">${IC('rivals')}</span><span class="lk-row-t"><b>Rivals</b><small>${rs.length ? 'All ' + rs.length + ', made from your results' : 'Nobody yet. Meet someone twice and it gets personal'}</small></span><span class="lk-row-e">${IC('next')}</span></button></li>`;
    const nw = ed ? `<li><button type="button" class="lk-row" data-s4l="gazette"><span class="lk-row-p wide" style="background-image:url(${venue(ed.lead && ed.lead.src && ed.lead.src.lvl)})"></span><span class="lk-row-t"><b>${esc(ed.lead.headline)}</b><small>Tūī Downs Gazette, week ${ed.week}</small></span><span class="lk-row-e">${IC('next')}</span></button></li>` : '';
    return h('Around the tour') + `<ul class="lk-list">${nw}${riv}${all}</ul>`; }

  /* ---------- results: one column a night, as tall as you got ---------- */
  const DEEP = { W: 7, F: 6, SF: 5, QF: 4, L16: 3, L32: 2, L64: 1.500, L128: 1.200, G: 1 }, SH = { W: 'Won', F: 'Final', SF: 'Semi', QF: 'Quarter', L16: 'Last 16', L32: 'Last 32', L64: 'Last 64', L128: 'Last 128', G: 'Group' };
  function results(c, C) {
    const all = (c.history || []).slice(); if (!all.length) return `<div class="lk-empty">${IC('calendar')}<b>No nights yet</b><p>Every event you play is drawn here: how far you got and what it paid.</p><button type="button" class="lk-btn" data-s4p="now">See this week</button></div>`;
    const W = all.filter(x => x.fin === 'W').length, prize = all.reduce((s, x) => s + (x.prize || 0), 0), L = all.slice(-14);
    return facts([[all.length, 'nights'], [W, W === 1 ? 'title' : 'titles', W ? 'is-gold' : ''], [all.filter(x => /^(W|F|SF)$/.test(x.fin)).length, 'semis or better'], [money(prize), 'won', 'is-green']]) +
      `<div class="lk-cols" role="img" aria-label="How far you got in your last ${L.length} events, oldest first: ${L.map(x => SH[x.fin] || x.fin).join(', ')}">${L.map(x => `<span class="${x.fin === 'W' ? 'w' : x.fin === 'F' ? 'f' : ''}"><u><i style="height:${((DEEP[x.fin] || 1) / 7 * 100).toFixed(0)}%"></i></u><small>${x.week}</small></span>`).join('')}</div><div class="lk-cols-x"><span>Week by week</span><span class="k"><i class="w"></i>Won<i class="f"></i>Final</span></div>` + '\u0001' +
      `<ol class="lk-list lk-res">${all.reverse().slice(0, 20).map(x => { const [t, over] = split(x.n); return `<li class="lk-row">${cup(x.id) ? `<img class="lk-cup${x.fin === 'W' ? '' : ' no'}" src="${cup(x.id)}" alt="" loading="lazy">` : ''}<b class="fin ${x.fin === 'W' ? 'w' : ''}">${SH[x.fin] || esc(x.fin)}</b><span class="lk-row-t"><b>${esc(t)}</b><small>Week ${x.week}, ${esc(over || C.LEVELS[x.level].n)}</small></span><span class="lk-row-e"><span><b>${x.prize ? money(x.prize) : '$0'}</b>${x.pts ? `<small>${x.pts} pts</small>` : ''}</span></span></li>`; }).join('')}</ol>`;
  }
  /* ---------- table ---------- */
  function boards(c, C, T) {
    let oom = ''; try { if (C.LEVELS[c.level].id === 'dpnz') { const t = C.dpnzTable(c), me = t.findIndex(r => r.you), top = t[0].pts || 1, up = me > 0 ? t[me - 1] : null;
      oom = `<div class="lk-stand"><b>${me + 1}<sup>${['th', 'st', 'nd', 'rd'][(me + 1) % 10 > 3 || (me + 1) % 100 > 10 && (me + 1) % 100 < 14 ? 0 : (me + 1) % 10]}</sup></b><div><h3>Order of Merit</h3><p>${me < 10 ? 'You go to the Trans-Tasman if it ends tonight.' : 'The top ten go to the Trans-Tasman.'}${up ? ` ${up.pts - t[me].pts} points behind ${esc(up.n)}.` : ''}</p></div></div>` +
        `<ol class="lk-list lk-tab">${t.map((r, i) => `<li class="${r.you ? 'you' : ''}${i === 9 ? ' cut' : ''}"><span>${i + 1}</span><span class="n">${esc(r.you ? (save.name || 'You') : r.n)}</span><i style="--p:${(r.pts / top * 100).toFixed(1)}%"></i><b>${r.pts}</b></li>${i === 9 ? '<li class="line">Top ten go to the Trans-Tasman</li>' : ''}`).join('')}</ol>`; } } catch (e) { console.warn('look oom', e); }
    const rec = [...T.content.querySelectorAll('#s3Bl, #s3Hi')].map(n => n.outerHTML).join('');
    const hof = window.TOPS_LIVING && !TOPS_LIVING.off ? `<ul class="lk-list"><li><button type="button" class="lk-row" data-s4l="hof"><span class="lk-row-p">${IC('trophy')}</span><span class="lk-row-t"><b>Hall of Fame</b><small>The mates’ wall, every season</small></span><span class="lk-row-e">${IC('next')}</span></button></li></ul>` : '';
    return oom ? oom + '\u0001' + rec + hof : rec + hof;
  }
  function view(M, api, old) {
    const C = CI(), c = K(); if (!C || !c || !C.LEVELS[c.level]) return ''; const T = document.createElement('template'); T.innerHTML = old;
    const sub = (window.TOPS_S4PHONE && TOPS_S4PHONE.sub()) || 'now', rb = T.content.querySelector('.s4p-hero [data-s3book]'), fmtE = T.content.querySelector('.s4p-hero .fmt'), spons = (() => { try { return window.TOPS_SPONSORS && TOPS_SPONSORS.card ? TOPS_SPONSORS.card() : ''; } catch (e) { return ''; } })();
    let main = '', side = '';
    if (sub !== 'now') { main = sub === 'results' ? results(c, C) : boards(c, C, T); if (main.includes('\u0001')) [main, side] = main.split('\u0001'); }
    else { const cal = c.live ? [] : C.calendar(c), rec = window.TOPS_S4HUB && TOPS_S4HUB.recommend ? TOPS_S4HUB.recommend(c, C, cal) : null;
      if (c.live) main = liveCard(c, C); else if (!cal.length) main = restCard(c, C); else if (C.broke(c)) { main = brokeCard(c, C); side = also(c, C, cal); }
      else { const pick = (rb && cal.find(e => e.id === rb.dataset.s3book)) || cal.find(e => e.id === rec) || cal.find(e => e.canAfford) || cal[0]; const why = fmtE && /[a-z]\.$/.test(fmtE.textContent.trim()) ? fmtE.textContent.trim() : '';
        main = nightCard(c, C, pick, rec, why.replace(/ Your first average comes tonight\./, '')); side = also(c, C, cal.filter(e => e !== pick)); }
      let skip = ''; try { skip = window.TOPS_S4HUB && TOPS_S4HUB.skipButton ? TOPS_S4HUB.skipButton(c, C, cal) : ''; } catch (e) {}
      main += skip; side += spons + around(); }
    return `<div class="lk-v lk-circ s4p">${ladder(c, C)}${under(c, C)}${X.seg('data-s4p', [['now', c.live ? 'Playing now' : 'This week'], ['results', 'Results'], ['boards', 'Table']], sub, 'Circuit')}<div class="lk-2c${side ? '' : ' one'}"><div>${main}</div>${side ? `<div>${side}</div>` : ''}</div></div>`;
  }
  window.TOPS_LOOK_VIEWS.circuit = view;
})();
