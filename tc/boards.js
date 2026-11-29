/* Copied unchanged from Experience: wip/s4/scoreboards/boards.js on wip/s4/town-experience @ 46e04da. Experience owns this file; Career wires it (tc/s4boards.js). */
/* TOPS Season 4 · format scoreboards (Experience). Draws Career's views from tc/formats.js / TOPS_S4MATCH, never keeps its own rules.
   TOPS_BOARDS.render(view, ctx) -> HTML for one phone-sized board, by view.format:
     'pairs' | 'sets' | 'legs'  x01View(m)  (also TOPS_S4MATCH.view() in the live match)
     'cricket'                  cricketView(m)
     'killer'                   killerView(m)
     'group'                    groupView(g, {title})
     'league'                   { format:'league', strip, rows: leagueTable(L), draw: names pairs, night, nights, playoff }
   TOPS_BOARDS.mount(el, ctx)  redraws el on every window 'tops:s4board' event (detail = the view). Returns an unmount function.
   ctx: { head(name) -> image url or '' (initials are drawn instead), bg: background url for the match boards, me: 'You' }.
   Styles: wip/s4/scoreboards/tpl.html (same class names). Copy is Experience's; every number comes from the view. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const first = n => { const w = String(n || '').replace(/'[^']*'\s*/g, '').trim().split(/\s+/); return /^(Big|Little|Old|Young)$/.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]; };
  const PAL = ['#3b6fd8', '#c0392b', '#16a085', '#8e44ad', '#d35400', '#2c3e50', '#7f8c8d', '#b8860b'];
  const initials = n => { const s = first(n); let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${PAL[h % PAL.length]}"/><text x="20" y="26" font-family="Arial" font-weight="700" font-size="16" fill="#fff" text-anchor="middle">${esc(s.slice(0, 2).toUpperCase())}</text></svg>`); };
  const img = (ctx, n, cls) => `<img alt="" class="${cls || ''}" src="${(ctx.head && ctx.head(n)) || initials(n)}">`;
  const strip = v => `<div class="strip"><span class="lg">TOPS</span><span class="fm"><b>${esc(v.strip && v.strip.title)}</b><span>${esc(v.strip && v.strip.sub)}</span></span><span class="mn">MENU</span></div>`;
  const pips = (n, of, cls) => `<span class="pips">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? cls : ''}"></i>`).join('')}</span>`;
  const darts = (a) => { a = a || []; return `<div class="darts">${[0, 1, 2].map(i => `<span class="${a[i] ? '' : 'e'}">${esc(a[i] ? a[i].replace(/^S/, '') : '–')}</span>`).join('')}</div>`; };
  const isMe = (ctx, n) => first(n) === (ctx.me || 'You');
  const fmtAvg = a => (+a || 0).toFixed(1);

  /* ---------- x01: legs, sets, pairs ---------- */
  function x01(v, ctx) {
    const pairs = v.format === 'pairs', sets = v.setsToWin > 0, onSide = v.sides.findIndex(s => s.on);
    const rot = v.rotation || [], onName = rot.length ? rot[0].name : (onSide >= 0 ? v.sides[onSide].name : null);
    const side = (s, i) => {
      const hs = (s.players || [s.name]).slice().sort((a, b) => (b === onName) - (a === onName)).map(p => img(ctx, p, p === onName && pairs ? 'act' : '')).join('');
      const meta = pairs && s.playerAvgs ? s.players.map((p, k) => `<span>${esc(first(p))} <b>${fmtAvg(s.playerAvgs[k])}</b></span>`).join('') : `<span>avg <b>${fmtAvg(s.avg)}</b></span>`;
      return `<div class="side${i ? ' r' : ''}${s.on ? ' on' : ''}">${pairs ? `<span class="tm"><span class="hs">${hs}</span><span class="nm2">${esc(s.players.map(first).join(' + '))}</span></span>`
        : `<span class="who"><span class="hs">${hs}</span><span class="nm">${esc(first(s.name))}</span></span>`}<span class="sc">${s.score}</span><span class="meta">${meta}</span></div>`; };
    const A = v.sides[0], B = v.sides[1];
    const mid = sets ? `<div class="mid" style="min-width:104px"><span class="blk"><small>Sets · first to ${v.setsToWin}</small><span class="big">${A.sets}–${B.sets}</span>${pips(A.sets, v.setsToWin, 'a')}${pips(B.sets, v.setsToWin, 'b')}</span><span class="blk"><small>Legs this set</small><span class="big" style="font-size:24px">${A.legs}–${B.legs}</span></span></div>`
      : `<div class="mid"><small>Legs</small><span class="big">${A.legs}–${B.legs}</span>${pips(A.legs, v.legsToWin, 'a')}${pips(B.legs, v.legsToWin, 'b')}<small style="text-transform:none;letter-spacing:0">first to ${v.legsToWin}</small></div>`;
    /* the one call-out: bust (red), set/match dart (gold), leg dart (cream). Routes come from the game's checkout picker. */
    let flag = '';
    const f = v.flag, fb = pairs ? 282 : sets ? 196 : 196;
    if (f && f.kind === 'bust') flag = `<div class="flag" style="bottom:${fb}px"><div class="visit">${img(ctx, f.who)}<span><small>${isMe(ctx, f.who) ? 'You' : esc(first(f.who))} · bust</small><span class="d">${esc((f.darts || []).join(' · '))}</span></span><b style="font-size:24px">BUST<small style="text-align:right">no score</small></b></div></div>`;
    const one = f && f.remaining != null && (f.remaining === 50 || (f.remaining <= 40 && f.remaining % 2 === 0)), what = f && ({ leg: 'the leg', set: 'the set', match: 'the match' })[f.kind];
    if (f && f.kind !== 'bust' && !one) flag = `<div class="flag" style="bottom:${fb}px"><span class="dark" style="font-size:17px">${f.remaining} for ${what}${f.route ? `<span class="route">${f.route.map(r => `<i>${esc(r)}</i>`).join('')}</span>` : ''}</span></div>`;
    else if (f && (f.kind === 'set' || f.kind === 'match')) flag = `<div class="flag" style="bottom:${fb}px"><span>${f.kind === 'match' ? 'Match' : 'Set'} dart${f.route ? `<span class="route">${f.route.map(r => `<i>${esc(r)}</i>`).join('')}</span>` : `<span class="route"><i>${f.remaining === 50 ? 'Bull' : 'D' + f.remaining / 2}</i></span>`}</span></div>`;
    else if (f && f.kind === 'leg') flag = `<div class="flag" style="bottom:${fb}px"><span class="cream">Leg dart${f.route ? `<span class="route">${f.route.map(r => `<i>${esc(r)}</i>`).join('')}</span>` : `<span class="route"><i>${f.remaining === 50 ? 'Bull' : 'D' + f.remaining / 2}</i></span>`}</span></div>`;
    const rotHtml = pairs && rot.length ? `<div class="rot2">${rot.map(r => `<span class="o${r.on ? ' on' : ''}${r.next ? ' nx' : ''}">${img(ctx, r.name)}${esc(first(r.name))}<small>${r.on ? 'Throwing' : r.next ? 'Next' : ''}</small></span>`).join('')}</div>` : '';
    const ft = v.foot || {}, last = ft.lastScored;
    const tx = v.over ? `<b>${esc(v.winner.split(/ \+ | & /).map(first).join(' & '))}</b> win${/ \+ | & |^You$/.test(v.winner) ? '' : 's'}` : ft.darts && ft.darts.length ? `<b>${isMe(ctx, ft.who) ? 'Your throw' : esc(first(ft.who))}</b> · ${ft.darts.length < 3 ? 'dart ' + (ft.darts.length + 1) : 'visit done'}`
      : `<b>${isMe(ctx, ft.who) ? 'Your throw' : esc(first(ft.who)) + ' to throw'}</b>${last != null && !pairs ? ` · last visit ${last}` : ''}${pairs && rot[1] ? ` · ${esc(first(rot[1].name))} next` : ''}`;
    const over = v.over ? `<div class="inter"><div class="ic"><span class="k">${esc(v.strip.title)}</span><span class="h">${esc(isMe(ctx, v.winner) && !/ \+ | & /.test(v.winner) ? 'You' : v.winner.split(/ \+ | & /).map(first).join(' & '))} win${/ \+ | & |^You$/.test(v.winner) ? '' : 's'}</span>
      <div class="g"><span>${esc((A.players || [A.name]).map(first).join(' + '))}</span><span></span><span>${esc((B.players || [B.name]).map(first).join(' + '))}</span><b>${sets ? A.sets : A.legs}</b><small>${sets ? 'sets' : 'legs'}</small><b>${sets ? B.sets : B.legs}</b><b>${fmtAvg(A.avg)}</b><small>avg</small><b>${fmtAvg(B.avg)}</b></div></div></div>` : '';
    return strip(v) + `<div class="bgimg" style="background-image:url(${ctx.bg || ''})"></div>${flag}<div class="pan"><div class="sides">${side(A, 0)}${mid}${side(B, 1)}</div>${rotHtml}<div class="foot">${darts(ft.darts)}<span class="tx">${tx}</span></div></div>${over}`;
  }

  /* ---------- Cricket ---------- */
  const MK = n => n === 0 ? '' : n === 1 ? '<svg viewBox="0 0 20 20"><path d="M5 16L15 4" stroke="#f4f2ee" stroke-width="3.2" stroke-linecap="round"/></svg>' : n === 2 ? '<svg viewBox="0 0 20 20"><path d="M5 16L15 4M5 4l10 12" stroke="#f4f2ee" stroke-width="3.2" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="#f4f2ee" stroke-width="2.2"/><path d="M6 14L14 6M6 6l8 8" stroke="#f4f2ee" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function cricket(v, ctx) {
    const A = v.sides[0], B = v.sides[1], mine = v.open.filter(o => o.mine).map(o => o.n === 25 ? 'Bull' : o.n), his = v.open.filter(o => o.theirs).map(o => o.n === 25 ? 'Bull' : o.n);
    const lead = A.points - B.points;
    const tip = v.over ? `${esc(isMe(ctx, v.winner) ? 'You' : first(v.winner))} closed everything and won.` : mine.length ? `${mine.join(', ')} score${mine.length > 1 ? '' : 's'} for ${isMe(ctx, A.name) ? 'you' : esc(first(A.name))} until ${esc(first(B.name))} closes ${mine.length > 1 ? 'them' : 'it'}.`
      : his.length ? `${esc(first(B.name))} scores on ${his.join(', ')}. Close ${his.length > 1 ? 'them' : 'it'} to stop the points.` : 'Hit a number three times to close it. Then it scores until the other side closes it.';
    const nm = (s, r) => `<span class="who"${r ? ' style="justify-content:flex-end"' : ''}>${r ? esc(first(s.name)) + `<span class="hs">${img(ctx, s.name)}</span>` : `<span class="hs">${img(ctx, s.name)}</span>` + esc(isMe(ctx, s.name) ? 'You' : first(s.name))}</span>`;
    return strip(v) + `<div class="bgimg" style="background-image:url(${ctx.bg || ''})"></div><div class="pan"><div class="ckhd"><span>${nm(A)}<span class="s"${A.on ? '' : ' style="color:#8e9098"'}>${A.points}</span><small style="font:600 11px Inter;color:var(--mut)">MPR ${A.mpr.toFixed(2)}</small></span>
      <span style="text-align:center"><small style="font:700 10px Inter;color:var(--mut);letter-spacing:1px">POINTS</small><br><b style="font:800 15px 'Barlow Condensed';color:${lead > 0 ? 'var(--good)' : lead < 0 ? '#f08a72' : 'var(--mut)'}">${lead > 0 ? '+' + lead : lead}</b></span>
      <span class="r">${nm(B, 1)}<span class="s"${B.on ? '' : ' style="color:#8e9098"'}>${B.points}</span><small style="font:600 11px Inter;color:var(--mut)">MPR ${B.mpr.toFixed(2)}</small></span></div>
      <div class="ck">${v.numbers.map((n, i) => { const o = v.open[i]; return `<span class="m${o.dead ? ' dead' : ''}">${MK(A.marks[i])}</span><span class="num${o.dead ? ' dead' : o.mine ? ' mine' : o.theirs ? ' his' : ''}">${n}${o.mine ? `<em>${isMe(ctx, A.name) ? 'YOU' : esc(first(A.name).toUpperCase())}</em>` : o.theirs ? `<em>${esc(first(B.name).toUpperCase())}</em>` : ''}</span><span class="m${o.dead ? ' dead' : ''}">${MK(B.marks[i])}</span>`; }).join('')}</div>
      <div class="cktip"><i style="background:${!v.over && !mine.length && his.length ? '#4a2326' : '#1f4a33'}"></i>${tip}</div><div class="foot">${darts(v.foot.darts)}<span class="tx"><b>${v.over ? esc(isMe(ctx, v.winner) ? 'You win' : first(v.winner) + ' wins') : isMe(ctx, v.foot.who) ? 'Your throw' : esc(first(v.foot.who)) + ' to throw'}</b></span></div></div>`;
  }

  /* ---------- Killer ---------- */
  function killer(v, ctx) {
    const L = v.lives || parseInt((v.strip && v.strip.sub) || '', 10) || 3, on = v.players.find(p => p.on);
    const f = v.flag; const flag = f ? `<div class="flag" style="bottom:${v.players.length * 43 + 60}px"><span class="dark">${f.kind === 'out' ? esc(first(f.who)) + ' is out' : isMe(ctx, f.who) ? 'You’re a killer' : esc(first(f.who)) + ' is a killer'}</span></div>` : '';
    const tx = v.over ? `<b>${esc(isMe(ctx, v.winner) ? 'You' : first(v.winner))}</b> ${isMe(ctx, v.winner) ? 'are' : 'is'} the last one standing` : !on ? '' : on.killer ? `<b>${isMe(ctx, on.name) ? 'Your throw' : esc(first(on.name))}</b> · white doubles take a life` : `<b>${isMe(ctx, on.name) ? 'Your throw' : esc(first(on.name))}</b> · hit D${on.number} to become a killer`;
    return strip(v) + `<div class="bgimg" style="background-image:url(${ctx.bg || ''})"></div>${flag}<div class="pan"><div class="kl">${v.players.map(p => `<div class="kr${p.on ? ' on' : ''}${p.out ? ' out' : ''}${p.target ? ' tgt' : ''}">${img(ctx, p.name)}<span class="n">${esc(isMe(ctx, p.name) ? 'You' : first(p.name))}${p.out ? '<span class="ko">OUT</span>' : p.killer ? '<span class="kb">KILLER</span>' : ''}</span><span class="db">D${p.number}</span><span class="lv">${Array.from({ length: L }, (_, j) => `<i class="${j < p.lives ? '' : 'x'}"></i>`).join('')}</span></div>`).join('')}</div>
      <div class="foot">${darts(v.foot.darts)}<span class="tx">${tx}</span></div></div>`;
  }

  /* ---------- Group table ---------- */
  function group(v, ctx) {
    const me = v.rows.find(r => isMe(ctx, r.name));
    const h = v.done ? (me && me.through ? (me.pos === 1 ? 'You top the group' : 'You’re through') : 'Out in the groups') : `Round ${v.round} · ${v.next.length ? 'now' : 'done'}`;
    return strip(v) + `<div class="tbl"><span class="k">${esc(v.strip.title)} · ${v.done ? 'final table' : 'round ' + v.round}</span><h2>${h}</h2>
      <table class="lt"><thead><tr><th></th><th></th><th>Player</th><th>P</th><th>W</th><th>L</th><th>+/−</th><th>Pts</th></tr></thead><tbody>
      ${v.rows.map(r => `<tr class="${isMe(ctx, r.name) ? 'me' : ''}${r.cut ? ' cut' : ''}"><td class="p">${r.pos}${r.through ? '<span class="up"> ✓</span>' : ''}</td><td>${img(ctx, r.name)}</td><td class="nm">${esc(isMe(ctx, r.name) ? 'You' : first(r.name))}</td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${esc(r.diff)}</td><td class="pts">${r.pts}</td></tr>`).join('')}</tbody></table>
      ${v.next.length ? `<span class="k">Round ${v.round} · to play</span><div class="fx">${v.next.map(([a, b]) => `<div class="row${isMe(ctx, a) || isMe(ctx, b) ? ' me' : ''}"><span>${esc(isMe(ctx, a) ? 'You' : first(a))}</span><span class="sc2${isMe(ctx, a) || isMe(ctx, b) ? ' live' : ''}">v</span><span class="r">${esc(isMe(ctx, b) ? 'You' : first(b))}</span></div>`).join('')}</div>` : ''}
      <span class="k" style="text-transform:none;letter-spacing:0;font-weight:500">${esc(v.strip.sub)}. Points 2 a win, then leg difference.</span></div>`;
  }

  /* ---------- League night table (Premier League style) ---------- */
  function league(v, ctx) {
    const P = v.playoffN || 4;
    return strip(v) + `<div class="tbl"><span class="k">${v.night ? `After night ${v.night} of ${v.nights}` : `Night 1 of ${v.nights}`}</span><h2>${v.champion ? esc(first(v.champion)) + ' wins the league' : v.night >= v.nights ? 'Into the play-offs' : 'League table'}</h2>
      <table class="lt"><thead><tr><th></th><th></th><th>Player</th><th>Night wins</th><th>Legs</th><th>Pts</th></tr></thead><tbody>
      ${v.rows.map(r => `<tr class="${isMe(ctx, r.name) ? 'me' : ''}${r.pos === P ? ' cut' : ''}"><td class="p">${r.pos}${r.move > 0 ? `<span class="up"> ▲${r.move}</span>` : r.move < 0 ? `<span class="dn"> ▼${-r.move}</span>` : ''}</td><td>${img(ctx, r.name)}</td><td class="nm">${esc(isMe(ctx, r.name) ? 'You' : first(r.name))}</td><td>${r.nights}</td><td>${r.legs}</td><td class="pts">${r.pts}</td></tr>`).join('')}</tbody></table>
      <span class="k">${v.semis ? 'Play-off semi-finals' : `Night ${Math.min(v.night + 1, v.nights)} · quarter-finals`}</span>
      <div class="fx">${(v.semis || v.draw || []).map(([a, b]) => `<div class="row${isMe(ctx, a) || isMe(ctx, b) ? ' me' : ''}"><span>${esc(isMe(ctx, a) ? 'You' : first(a))}</span><span class="sc2">v</span><span class="r">${esc(isMe(ctx, b) ? 'You' : first(b))}</span></div>`).join('')}</div>
      <span class="k" style="text-transform:none;letter-spacing:0;font-weight:500">Each night is a knockout: win 5, final 3, semi 2. Top ${P} play off.</span></div>`;
  }

  /* league night: Career's leagueTable/leagueDraw are indexes; this turns them into the board's view (prev = the table before tonight, for ▲▼) */
  function leagueView(L, F, prev, o) { o = o || {}; const t = F.leagueTable(L), names = L.spec.players, pos = {}; (prev || []).forEach(r => { pos[r.i] = r.pos; });
    return { format: 'league', strip: { title: o.title || 'League night', sub: o.sub || 'Night ' + Math.min(L.night + 1, L.spec.nights) + ' of ' + L.spec.nights + ' · top ' + L.spec.playoff + ' play off' },
      rows: t.map(r => Object.assign({}, r, { move: prev && pos[r.i] ? pos[r.i] - r.pos : 0 })), night: L.night, nights: L.spec.nights, playoffN: L.spec.playoff,
      draw: L.night < L.spec.nights ? F.leagueDraw(L).map(([a, b]) => [names[a], names[b]]) : null,
      semis: L.playoff ? L.playoff.semis.map(([a, b]) => [names[a], names[b]]) : null, champion: L.champion == null ? null : names[L.champion] }; }

  const R = { pairs: x01, sets: x01, legs: x01, cricket, killer, group, league };
  function render(v, ctx) { ctx = ctx || {}; const f = v && R[v.format]; return f ? f(v, ctx) : ''; }
  function mount(el, ctx) { const h = e => { el.innerHTML = render(e.detail, ctx); }; root.addEventListener('tops:s4board', h); return () => root.removeEventListener('tops:s4board', h); }
  const API = { render, mount, initials, leagueView };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_BOARDS = API;
})(typeof window !== 'undefined' ? window : this);
