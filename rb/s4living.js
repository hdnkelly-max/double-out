/* S4 THE LIVING CIRCUIT screens (Experience wip/s4/living-circuit HANDOFF v2, ChatGPT 9.2/9.3; built in by Career, Producer 09:19).
   Behind ?s4=1, after rb/s4hub.js. Every word and number comes from Career's data (tc/living.js, window.TOPS_LIVING): nothing staged.
     First night back   once per account, over the hub when it opens: your Season 3 plaque; "Into Tūī Downs" marks it seen
     The Back Page      a newsprint card on the Circuit tab (the latest edition), the full page, and each story
     Rivals             a row on the Circuit tab -> your rivals (made from results) -> a rival's profile
     Hall of Fame       a row on the Circuit tab -> the wall (S1 S2 S3 S4 All) -> a mate's plaque; Season 3 from the real Season 3 rows
     Walk-on v a rival  the match loading card (Engine's Set 4) gains the sledge and the head to head when your opponent is a rival
   The panes open over the hub's main area (its top bar and tabs stay); Back returns to where you were. Nothing here books, plays or
   changes a draw. */
(function () {
  'use strict';
  const UI = window.TOPS_S3UI, LIV = () => window.TOPS_LIVING; if (!window.TOPS_S4FLAG || !UI) return;
  const SN = (window.TOPS_LAUNCH && TOPS_LAUNCH.season) || 4, LAST = SN - 1;   // the season in play and the one that just finished
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = x => x == null || !isFinite(x) ? '–' : (Math.round(x * 10) / 10).toFixed(1);
  const LVN = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
  const VEN = l => `s3/assets/rb/venue_t${Math.max(0, Math.min(6, l | 0))}.jpg`;
  const first = n => String(n || '').replace(/'[^']*'/g, '').trim().split(/\s+/)[0] || '';
  const ini = n => String(n || '?').split(/\s+/).filter(w => !/^the$/i.test(w)).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const myName = () => { try { return (typeof lbName === 'function' && lbName()) || save.name || 'You'; } catch (e) { return 'You'; } };
  const KINDS = [['nemesis', 'Nemesis'], ['banker', 'Banker'], ['shadow', 'Shadow'], ['emerging', 'Rival in the making']];
  const KN = Object.fromEntries(KINDS);
  // heads: your own Vinyl portrait, an opponent's from their look (V.portrait), else initials (the fallback only)
  const pcache = {};
  // mates (Hall of Fame) never get a generated look: only your own saved look, else the generic silhouette
  function portrait(n, mate) { let u = '', lk = null, me = false; try { me = n === myName() || n === (save && save.name); lk = me ? save.look : mate ? null : (typeof lookFor === 'function' ? lookFor(n) : null); } catch (e) {}
    const ck = n + '|' + (lk ? JSON.stringify(lk).length + ':' + JSON.stringify(lk).slice(0, 200) : ''); if (pcache[ck] != null) return pcache[ck];
    try { if (lk && typeof V !== 'undefined' && V.portrait) u = V.portrait(lk, n, (career() || {}).tier | 0, 0) || ''; } catch (e) { u = ''; }
    if (u) pcache[ck] = u; return u; }
  const head = (n, cls, mate) => { const u = portrait(n, mate); return u ? `<span class="hd ${cls || ''}" style="background-image:url(${u})"></span>` : `<span class="hd sil ${cls || ''}" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.5"/><path d="M6 38c1.5-8.5 7.4-13 14-13s12.5 4.5 14 13z"/></svg><em>${esc(ini(n))}</em></span>`; };
  const L = () => LIV() && !LIV().off ? LIV() : null;

  /* ---------- the pane (over the hub's main area) ---------- */
  const stack = [];
  function pane() { let p = document.querySelector('#rbApp .s4l-pane'); if (!p) { const app = $id('rbApp'); if (!app) return null; p = document.createElement('section'); p.className = 's4l-pane'; p.setAttribute('role', 'region'); app.appendChild(p); } return p; }
  let opener = null;
  function show(view, arg, push) { const p = pane(); if (!p) return; if (!stack.length && document.activeElement && document.activeElement !== document.body) opener = document.activeElement.closest('[data-s4l]') ? document.activeElement : opener;
    if (push !== false) { const cur = stack[stack.length - 1], sc = p.querySelector('.s4l-scr'); if (cur && sc) cur[2] = sc.scrollTop; stack.push([view, arg]); } let h = ''; try { h = VIEWS[view](arg); } catch (e) { console.warn('s4 living', view, e); h = `<p class="s4l-note">This page couldn’t load.</p>`; }
    const back = stack.length > 1 ? BACKLAB[stack[stack.length - 2][0]] : 'Circuit';
    p.setAttribute('aria-label', BACKLAB[view] || 'The living circuit'); p.innerHTML = `<div class="s4l-top"><button type="button" class="s4l-back" data-s4lback aria-label="Back to ${esc(back)}">‹ ${esc(back)}</button></div><div class="s4l-scr">${h}</div>`;
    try { const m = $id('rbMain'), tb = $id('rbTabs'); const t = m ? Math.max(0, m.getBoundingClientRect().top) : 64, b = tb ? Math.max(0, innerHeight - tb.getBoundingClientRect().top) : 0; p.style.top = t + 'px'; p.style.bottom = b + 'px'; } catch (e) {}
    p.hidden = false; p.scrollTop = 0; const s = p.querySelector('.s4l-scr'), me = stack[stack.length - 1]; if (s) s.scrollTop = push === false && me && me[2] ? me[2] : 0; try { const hh = p.querySelector('.s4l-scr'); hh.setAttribute('tabindex', '-1'); hh.focus({ preventScroll: true }); } catch (e) {} }   // focus moves into the new page (no ring on Back)
  function back() { stack.pop(); const t = stack[stack.length - 1]; if (t) show(t[0], t[1], false); else close(); }
  function close() { stack.length = 0; const p = document.querySelector('#rbApp .s4l-pane'); if (p) { p.hidden = true; p.innerHTML = ''; } try { TOPS_RB.render(); } catch (e) {}
    // focus back to what opened it (the same entry after the re-render)
    try { const k = opener && opener.dataset ? opener.dataset.s4l : null; opener = null; const t = k && document.querySelector(`#rbMain [data-s4l="${k}"]`); if (t) t.focus({ preventScroll: true }); } catch (e) {} }
  const BACKLAB = { gazette: 'The Back Page', story: 'The Back Page', rivals: 'Rivals', profile: 'Rivals', hof: 'Hall of Fame', plaque: 'Hall of Fame' };

  /* ---------- 2 the Back Page ---------- */
  const SUB = { rival: 'Rivals', upset: 'Upset', record: 'Record', final: 'Final', semi: 'Semi-final', result: 'Result', win: 'Win', killer: 'Killer' };
  const photoOf = s => VEN(s && s.src && s.src.lvl != null ? s.src.lvl : 0);
  const tick = t => { const m = /^(.*?): ([WL]) (.*)$/.exec(t); return m ? `<li><i class="${m[2] === 'L' ? 'l' : ''}">${m[2]}</i><span>${esc(m[1])} · ${esc(m[3])}</span></li>` : `<li><i></i><span>${esc(t)}</span></li>`; };
  const mv = f => f.move === 'up' ? '<em class="up">▲ up</em>' : f.move === 'down' ? '<em class="down">▼ down</em>' : f.move === 'new' ? '<em>new</em>' : '<em>same</em>';
  const edAt = i => { const e = (L() && L().editions()) || []; return e[i == null ? e.length - 1 : i] || null; };
  function gazette(i) {
    const eds = L().editions(), E = edAt(i); if (!E) return `<div class="s4l-sh"><b>THE BACK PAGE</b></div><p class="s4l-note">No edition yet. The Gazette prints the week after your first Circuit night.</p>`;
    const idx = eds.indexOf(E), st = (E.stories || []).filter(s => s.headline !== E.lead.headline).slice(0, 2);
    try { L().seenEdition(); } catch (e) {}
    return `<div class="s4l-sh"><b>THE BACK PAGE</b><span>Week ${E.week} · ${eds.length} edition${eds.length === 1 ? '' : 's'}</span></div>${eds.length > 1 ? `<div class="s4l-two s4l-eds">${idx > 0 ? `<button type="button" class="s4l-gh sm" data-s4l="gazette" data-a="${idx - 1}" data-replace="1">‹ Week ${eds[idx - 1].week}</button>` : '<span></span>'}${idx < eds.length - 1 ? `<button type="button" class="s4l-gh sm" data-s4l="gazette" data-a="${idx + 1}" data-replace="1">Week ${eds[idx + 1].week} ›</button>` : '<span></span>'}</div>` : ''}
      <article class="s4l-paper"><div class="mast"><b>Tūī Downs Gazette</b><span>Sport · Week ${E.week}</span></div>
        <button type="button" class="s4l-lead" data-s4l="story" data-a="${idx}:0"><span class="photo" style="background-image:url(${photoOf(E.lead)})"></span><span class="hl">${esc(E.lead.headline)}</span><span class="sf">${esc(E.lead.standfirst)}</span></button>
        ${st.length ? `<div class="sec">Also on the back page</div>${st.map((s, j) => `<button type="button" class="st" data-s4l="story" data-a="${idx}:${j + 1}"><span><span class="tag ${esc(s.sub)}">${esc(SUB[s.sub] || s.sub)}</span><b>${esc(s.headline)}</b><small>${esc(s.standfirst)}</small></span><i style="background-image:url(${photoOf(s)})"></i></button>`).join('')}` : ''}
        ${E.form && E.form.length ? `<div class="sec">Who’s on form · last 5 matches</div><div class="form">${E.form.map(f => `<div class="fm${f.you ? ' you' : ''}">${head(f.name)}<b>${f1(f.avg)}</b><small>${f.you ? 'You' : esc(first(f.name))}</small>${mv(f)}</div>`).join('')}</div>` : ''}
        <ul class="ticker">${(E.ticker || []).filter(t => !/^Next up/.test(t)).slice(0, 3).map(tick).join('')}</ul></article>
      <button type="button" class="s4l-go" data-s4lclose>BACK TO THE CIRCUIT<small>Book this week’s event</small></button>`;
  }
  function story(a) { const [ei, si] = String(a).split(':').map(Number), E = edAt(ei); if (!E) return gazette(); const all = [E.lead].concat((E.stories || []).filter(s => s.headline !== E.lead.headline).slice(0, 2)), s = all[si] || E.lead;
    const nx = si + 1 < all.length ? `${ei}:${si + 1}` : null;
    return `<article class="s4l-paper art"><div class="mast"><b>Tūī Downs Gazette</b><span>${esc(SUB[s.sub] || s.sub)}</span></div><span class="photo s4l-tall" style="background-image:url(${photoOf(s)})"></span>
      <h2 class="hl">${esc(s.headline)}</h2><div class="by">Tūī Downs Gazette · Week ${s.src ? s.src.wk : E.week}</div><p><b>${esc(s.standfirst)}</b></p>${(s.body || []).map(b => `<p>${esc(b)}</p>`).join('')}
      ${s.quote ? `<blockquote class="pull">“${esc(s.quote.text)}”<small>${esc(s.quote.who)}</small></blockquote>` : ''}</article>
      <div class="s4l-two"><button type="button" class="s4l-gh" data-s4lback>‹ THE GAZETTE</button>${nx ? `<button type="button" class="s4l-gh" data-s4l="story" data-a="${nx}" data-replace="1">NEXT STORY ›</button>` : '<span></span>'}</div>`; }

  /* ---------- 4 rivals ---------- */
  function bar(w, l) { const t = w + l || 1; return `<div class="s4l-bar" role="img" aria-label="Won ${w}, lost ${l}"><i style="width:${w / t * 100}%;background:#f2f2f2"></i><i style="width:${l / t * 100}%;background:#c0414c"></i></div>`; }
  const since = r => r.since ? `Since the ${esc(String(r.since.event || '').replace(/^The /, ''))} · week ${r.since.week}` : '';
  function rivals() { const R = L().rivals() || {}, T = L().RULE_TEXT || {};
    const have = KINDS.filter(([k]) => R[k]), none = KINDS.filter(([k]) => !R[k]);
    return `<div class="s4l-sh"><b>YOUR RIVALS</b><span>Made from your results</span></div>
      ${have.map(([k, n]) => { const r = R[k], w = r.h2h.w, l = r.h2h.l; return `<button type="button" class="s4l-rc" data-s4l="profile" data-a="${k}">${head(r.oppId, 'lg')}<span class="tx"><span class="rb ${k}">${n}</span><b>${esc(r.oppId)}</b><small>${since(r)}</small></span><span class="h2h"><b>${w}–${l}</b><small>you–them</small></span>
        <span class="chev" aria-hidden="true">›</span><span class="wide">${bar(w, l)}</span><span class="wide last">${r.last5.map(m => `<i class="${m.res}">${m.res}</i>`).join('')}<span>Last ${r.last5.length}, newest first</span></span></button>`; }).join('')}
      ${!have.length ? `<div class="s4l-box s4l-empty"><b>No rivals yet</b><p>Play a few Circuit events. When you meet the same player again and again, they show up here as a Nemesis, a Banker, a Shadow or a Rival in the making.</p>${none.map(([k, n]) => `<div class="lrow"><span class="rb ${k} dim">${n}</span><span><small>${esc(T[k] || '')}</small></span></div>`).join('')}</div>` : none.length ? `<div class="s4l-box">${none.map(([k, n]) => `<div class="lrow"><span class="rb ${k} dim">${n}</span><span><b>Nobody yet</b><small>${esc(T[k] || '')}</small></span></div>`).join('')}</div>` : ''}
      <p class="s4l-foot">One of each at most. The draw is never changed to make or feed a rivalry. Pairs nights don’t count.</p>`; }
  function profile(k) { const r = (L().rivals() || {})[k]; if (!r) return rivals();
    // the line they'll use next time you walk on (worked out on a copy: looking never uses it up)
    let sl = null; try { sl = L().sledgeFor(JSON.parse(JSON.stringify(r)), L().log()); } catch (e) {}
    return `<div class="s4l-who">${head(r.oppId, 'xl')}<div><span class="rb ${k}">${KN[k]}</span><b>${esc(r.oppId)}</b><small>${since(r)}</small></div></div>
      <div class="s4l-kv"><div><small>Head to head · you–them</small><b>${r.h2h.w}–${r.h2h.l}</b></div><div><small>Legs · you–them</small><b>${r.legs.w}–${r.legs.l}</b></div><div><small>Your best avg v ${esc(first(r.oppId))}</small><b>${f1(r.bestAvgMe)}</b></div><div><small>${esc(first(r.oppId))}’s best v you</small><b>${f1(r.bestAvgThem)}</b></div></div>
      <div class="s4l-box"><span class="s4h-k s4l-pad">Last ${r.last5.length} meetings · newest first</span>${r.last5.map(m => `<div class="meet"><span class="r ${m.res}">${m.res}</span><span>${esc(m.event)}${m.wk ? ` · wk ${m.wk}` : ''}${m.rd ? ` · ${esc(m.rd)}` : ''}<small>${esc(m.note || '')}</small></span><b>${esc(m.score)}</b></div>`).join('')}</div>
      ${sl ? `<div class="s4l-box s4l-pad"><span class="s4h-k">What ${esc(first(r.oppId))}’ll say at the oche</span><p class="s4l-q">“${esc(sl.text)}”</p></div>` : ''}
      <p class="s4l-foot">${esc(KN[k])}: ${esc((L().RULE_TEXT || {})[k] || '')}.</p>`; }

  /* ---------- 6 Hall of Fame ---------- */
  // the wall's data: per account, refreshed after 2 minutes (in the background: the old wall shows meanwhile), a failure offers Retry
  let HOF = null, HOFAT = 0, HOFWHO = null, HOFERR = false, HOFP = null;
  const who = () => { try { return (NET.user && NET.user.id) || 'guest'; } catch (e) { return 'guest'; } };
  const loadHof = () => { if (HOFP) return HOFP; HOFERR = false; const w = who(); HOFP = L().hof().then(h => { if (w === who()) { HOF = h; HOFAT = Date.now(); HOFWHO = w; } return h; }).catch(e => { HOFERR = true; throw e; }).finally(() => { HOFP = null; }); return HOFP; };
  const onHof = () => stack.length && ['hof', 'plaque'].includes(stack[stack.length - 1][0]);
  const reHof = () => { if (onHof()) { const t = stack[stack.length - 1], sc = document.querySelector('#rbApp .s4l-pane .s4l-scr'); t[2] = sc ? sc.scrollTop : 0; show(t[0], t[1], false); } };
  const FR = { gold: 0, silver: 1, bronze: 2, live: 3 };
  const wcSeasons = m => m.seasons.filter(s => s.worldsFurthest === 'W' || /^World Champ/i.test(s.title || '')).map(s => s.s);
  const plateLine = (m, s) => { const w = wcSeasons(m); if (s ? w.includes(s.s) : w.length) return 'World champion'; const t = (s ? [s] : m.seasons).map(x => x.title).filter(Boolean); if (t.length) return t[t.length - 1]; const lv = Math.max(...(s ? [s] : m.seasons).map(x => x.level == null ? 0 : x.level)); return LVN[lv] || ''; };
  function hofView(f) { f = f || 'all';
    if (HOF && HOFWHO !== who()) HOF = null;
    if (!HOF) { if (HOFERR) return `<div class="s4l-wall"><h2>HALL OF FAME</h2><p class="s4l-note">The wall couldn’t load. Check your connection.</p><button type="button" class="s4l-gh" data-s4lretry>RETRY</button></div>`;
      loadHof().then(reHof, reHof); return `<div class="s4l-wall" aria-busy="true"><h2>HALL OF FAME</h2><p class="s4l-note" role="status">Loading the wall…</p></div>`; }
    if (Date.now() - HOFAT > 120000) loadHof().then(reHof, () => {});
    const sn = f === 'all' ? null : +f.slice(1);
    const ms = HOF.mates.filter(m => sn == null ? SN < 5 || m.seasons.length : m.seasons.some(s => s.s === sn)).sort((a, b) => (b.you ? 1 : 0) - (a.you ? 1 : 0) || FR[a.frame] - FR[b.frame] || b.seasons.length - a.seasons.length);
    const seg = Array.from({ length: SN }, (_, i) => 's' + (i + 1)).concat('all').map(x => `<button type="button" aria-pressed="${x === f}" data-s4l="hof" data-a="${x}" data-replace="1">${x === 'all' ? 'All' : x.toUpperCase()}</button>`).join('');
    const recs = HOF.records.filter(r => sn == null || r.season === sn);
    let table = '';
    if (sn && sn < SN) { const rows = ms.map(m => ({ m, s: m.seasons.find(x => x.s === sn) })).filter(x => x.s && x.s.wins != null);
      if (rows.length) table = `<div class="s4l-box"><div class="s4l-pad s4l-sp"><span class="s4h-k gold">Season ${sn} · final standings</span><span class="s4h-k">${rows.length} played</span></div><div class="s4l-tw"><table class="seas"><thead><tr><th>Player</th><th>Reached</th><th>W–L</th><th>Avg</th><th>Leg</th><th>180s</th><th>High</th></tr></thead><tbody>
        ${rows.sort((a, b) => (a.s.rank || 99) - (b.s.rank || 99) || (b.s.level || 0) - (a.s.level || 0) || (b.s.wins || 0) - (a.s.wins || 0)).map(({ m, s }) => `<tr><td><b>${esc(first(m.name))}</b></td><td>${s.level === 6 ? '<b>Palace</b>' : LVN[s.level] || '–'}</td><td>${s.wins}–${Math.max(0, (s.matches || 0) - s.wins)}</td><td>${f1(s.avg)}</td><td>${s.bestLeg || '–'}</td><td>${s.n180 != null ? s.n180 : '–'}</td><td>${s.hiCheckout || '–'}</td></tr>`).join('')}</tbody></table></div></div>`; }
    return `<div class="s4l-wall"><h2>HALL OF FAME</h2><div class="s4l-seg" role="group" aria-label="Season">${seg}</div>
      ${ms.length ? `<div class="frames${ms.length <= 2 ? ' two' : ''}">${ms.map(m => { const s = sn == null ? null : m.seasons.find(x => x.s === sn); return `<button type="button" class="fr ${m.frame || 'bronze'}" data-s4l="plaque" data-a="${esc(m.id)}">${m.you ? '<span class="you">YOU</span>' : ''}${head(m.name, '', 1)}<span class="pl"><b>${esc(first(m.name))}</b><small>${esc(plateLine(m, s))}</small></span></button>`; }).join('')}</div>` : `<p class="s4l-note">${sn === SN && SN > 4 ? `Season ${sn} is being played now. It goes on the wall when it finishes.` : `Nobody on the wall for Season ${sn} yet.`}</p>`}</div>
      ${table}
      ${recs.length ? `<div class="s4l-box">${recs.map(r => `<div class="rec">${head(r.holder, '', 1)}<span><small>${esc(r.label)}</small><b>${esc(first(r.holder))} · Season ${r.season}</b></span><span class="v">${esc(r.value)}</span></div>`).join('')}</div>` : ''}
      <p class="s4l-foot">Bronze for every career. Silver for a record or a Worlds final. Gold for a world champion.</p>`; }
  function plaque(id) { const m = HOF && HOF.mates.find(x => x.id === id); if (!m) return hofView();
    const w = wcSeasons(m), titles = m.seasons.filter(s => s.title).length, s3 = m.seasons.filter(s => s.s < SN && s.wins != null).slice(-1)[0];
    return `<div class="s4l-who">${`<div class="fr ${m.frame || 'bronze'} solo">${m.you ? '<span class="you">YOU</span>' : ''}${head(m.name, '', 1)}<span class="pl"><b>${esc(first(m.name))}</b><small>${esc(plateLine(m))}</small></span></div>`}
      <div>${w.length ? `<span class="s4l-wc">WORLD CHAMPION · SEASON${w.length > 1 ? 'S' : ''} ${w.join(' & ')}</span>` : ''}<b>${esc(m.name)}</b><small>${m.seasons.length} season${m.seasons.length === 1 ? '' : 's'} · ${titles} title${titles === 1 ? '' : 's'}</small></div></div>
      ${s3 ? `<div class="s4l-box s4l-pad"><span class="s4h-k gold">Season ${s3.s}</span><div class="s4l-kv three"><div><small>W–L</small><b>${s3.wins}–${Math.max(0, (s3.matches || 0) - s3.wins)}</b></div><div><small>Average</small><b>${f1(s3.avg)}</b></div><div><small>Best match</small><b>${f1(s3.bestAvg)}</b></div><div><small>Best leg</small><b>${s3.bestLeg || '–'}</b></div><div><small>180s</small><b>${s3.n180 != null ? s3.n180 : '–'}</b></div><div><small>High out</small><b>${s3.hiCheckout || '–'}</b></div></div></div>` : ''}
      <div class="s4l-box s4l-pad"><div class="s4l-tw"><table class="seas"><thead><tr><th>Season</th><th>Reached</th><th>Title</th><th>Best leg</th><th>Matches</th></tr></thead><tbody>
        ${m.seasons.map(s => `<tr><td>S${s.s}</td><td>${s.level === 6 ? '<b>Palace</b>' : s.level == null ? '–' : LVN[s.level]}</td><td>${s.title ? '<b>' + esc(s.title) + '</b>' : '–'}</td><td>${s.bestLeg || '–'}</td><td>${s.matches != null ? s.matches : '–'}</td></tr>`).join('')}</tbody></table></div></div>`; }
  const VIEWS = { gazette, story, rivals, profile, hof: hofView, plaque };

  /* ---------- the Circuit tab: the Back Page card + Rivals and Hall of Fame rows (only on This week / Results, never during a match) ---------- */
  function entries() { const l = L(); if (!l) return ''; const E = l.latest(), R = l.rivals() || {}, n = KINDS.filter(([k]) => R[k]).length, isNew = (() => { try { return career().circuit.gazetteNew != null; } catch (e) { return false; } })();
    const card = E ? `<button type="button" class="s4l-card" data-s4l="gazette"><span class="mast"><b>Tūī Downs Gazette</b><span>${isNew ? '<em>New</em> · ' : ''}Week ${E.week}</span></span><span class="hl">${esc(E.lead.headline)}</span><span class="more">The Back Page ›</span></button>` : '';
    const top = KINDS.find(([k]) => R[k]);
    return `<section class="s4l-ent" aria-label="The living circuit">${card}<div class="s4l-rows">
      <button type="button" class="s4l-row" data-s4l="rivals"><span class="ic">⚔</span><span><b>Rivals</b><small>${n ? `${n} made from your results${top ? ' · ' + esc(R[top[0]].oppId) : ''}` : 'Nobody yet. Made from your results'}</small></span><i>›</i></button>
      <button type="button" class="s4l-row" data-s4l="hof"><span class="ic">★</span><span><b>Hall of Fame</b><small>The mates’ wall, Seasons 1 to ${SN}</small></span><i>›</i></button></div></section>`; }
  const _view = UI.view;
  UI.view = function (tab) { const h = _view.apply(this, arguments); if (tab !== 'circuit') return h;
    try { const c = window.TOPS_S3 && TOPS_S3._circ ? TOPS_S3._circ() : null; if (!c || c.live || !L()) return h; const x = entries(); if (!x) return h;
      const t = document.createElement('template'); t.innerHTML = h; const rec = t.content.querySelector('#s3Bl, #s3Hi'); if (rec) rec.before(document.createRange().createContextualFragment(x)); else t.content.appendChild(document.createRange().createContextualFragment(x)); return t.innerHTML; } catch (e) { console.warn('s4 living entries', e); return h; } };
  document.addEventListener('click', ev => { const t = ev.target && ev.target.closest && ev.target.closest('#rbApp [data-s4l], #rbApp [data-s4lback], #rbApp [data-s4lclose], #rbApp [data-s4lretry]'); if (!t || !L()) return; ev.preventDefault();
    if (t.hasAttribute('data-s4lretry')) { HOFERR = false; return reHof(); } if (t.hasAttribute('data-s4lback')) return back(); if (t.hasAttribute('data-s4lclose')) return close();
    if (t.dataset.replace) stack.pop(); show(t.dataset.s4l, t.dataset.a); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && stack.length && !document.querySelector('.s4l-first')) back(); });

  /* ---------- 1 first night back (once per account) ---------- */
  function firstNight() { const l = L(); if (!l || document.querySelector('.s4l-first')) return; if (window.TOPS_S5OPEN) return;   /* the season's opening (tc/look/65season.js) says this and more; this plaque is what ?look=0 shows */
    let f = null; try { f = l.first(); } catch (e) {} if (!f || !f.show) return;
    const s = l.summary(); if (!s) return; const app = $id('rbApp'); if (!app || app.hidden) return;
    const bits = [s.worldsFurthest === 'W' ? 'World Champion' : null, s.titles + ' title' + (s.titles === 1 ? '' : 's'), s.bestLeg ? 'best leg ' + s.bestLeg : null, s.n180 ? s.n180 + ' × 180' : null, s.events ? s.events + ' events' : null].filter(Boolean).join(' · ');
    const nm = s.name || myName(), d = document.createElement('div'); d.className = 's4l-first'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 's4lFirstH');
    d.innerHTML = `<div class="bg"></div><span class="tag4">SEASON ${SN}</span><div class="low"><span class="s4h-k">Welcome back, ${esc(first(nm))}</span><h1 id="s4lFirstH">YOUR SEASON ${LAST}<br><em>GOES ON THE WALL.</em></h1>
      <div class="plaque">${head(nm)}<div><small>Hall of Fame · Season ${LAST}</small><b>${esc(first(nm))} · ${esc(s.levelName || '')}</b><span>${esc(bits)}</span></div></div>
      <p>${SN > 4 ? 'Same player.' : 'Same look, same darts.'} Everyone starts again at the pub.</p><button type="button" class="s4l-go" data-s4lfirst>INTO TŪĪ DOWNS<small>League night at the Kauri Arms</small></button></div>`;
    const others = [...app.children].filter(x => x !== d && !x.inert); others.forEach(x => { x.inert = true; }); app.appendChild(d); try { d.querySelector('[data-s4lfirst]').focus({ preventScroll: true }); } catch (e) {}
    d.querySelector('[data-s4lfirst]').addEventListener('click', () => { try { l.markFirst(); } catch (e) {} others.forEach(x => { x.inert = false; }); d.remove(); try { if (window.TOPS_TOWNVIEW && TOPS_TOWNVIEW.open) TOPS_TOWNVIEW.open('first'); } catch (e) {} }); }
  const _wire = UI.wire; UI.wire = function () { const r = _wire.apply(this, arguments); try { const p = document.querySelector('#rbApp .s4l-pane'), sel = document.querySelector('#rbTabs [aria-selected="true"]'), t = sel ? sel.dataset.t : '';
      if (!p && stack.length) stack.length = 0; if (p && !p.hidden && (!stack.length || (t && t !== 'circuit'))) { stack.length = 0; p.hidden = true; p.innerHTML = ''; } setTimeout(firstNight, 0); prepLive(); } catch (e) {} return r; };

  /* ---------- 5 walk-on v a rival (adds to Engine's Set 4 match loading card) ----------
     Before the page resets for a match, the card in sessionStorage (tops_s4load) gets the rival line: kind, head to head, legs, bests and
     one sledge (sledge() rotates and saves it, called once per walk-on). The new page adds them under the card's players. */
  const LK = 'tops_s4load', RK = 'tops_s4rv';
  // prepared on the hub while a Circuit match is booked (the hub re-renders then), once per match (week · event · round · opponent): the
  // sledge rotates and is saved with the game's own save then, never during page exit; the next page only reads it
  function prep(key, opp) { const l = L(); if (!l || !key || !opp) return null; let cur = null; try { cur = JSON.parse(sessionStorage.getItem(RK) || 'null'); } catch (e) {}
    if (cur && cur.key === key) return cur; const r = l.rivalFor(opp); if (!r) { try { sessionStorage.removeItem(RK); } catch (e) {} return null; }
    const sl = l.sledge(r.oppId); const d = { key, opp, rv: { kind: r.kind, name: KN[r.kind], w: r.h2h.w, l: r.h2h.l, lw: r.legs.w, ll: r.legs.l, me: r.bestAvgMe, them: r.bestAvgThem, sl: sl ? sl.text : null, who: r.oppId } };
    try { sessionStorage.setItem(RK, JSON.stringify(d)); } catch (e) {} return d; }
  function prepLive() { try { const v = window.TOPS_S3 && TOPS_S3.view(), Lv = v && v.live, k = TOPS_S3._circ ? TOPS_S3._circ() : null; if (!Lv || !Lv.opp || !k || !k.live) return;
    prep([k.week, k.live.id, k.live.round, Lv.opp.name].join('·'), Lv.opp.name); } catch (e) {} }
  (function walkOn() { let d = null, c = null; try { c = JSON.parse(sessionStorage.getItem(LK) || 'null'); d = JSON.parse(sessionStorage.getItem(RK) || 'null'); } catch (e) {}
    if (!c || !d || !d.rv || !c.op || c.op.n !== d.opp) return; try { sessionStorage.removeItem(RK); } catch (e) {}
    let n = 0; const iv = setInterval(() => { const card = document.querySelector('#s4Ld .s4ld-low') || document.querySelector('#s4Ld'); if (++n > 100) return clearInterval(iv); if (!card || card.querySelector('.s4l-wo')) return; clearInterval(iv);
      const r = d.rv, lead = r.w > r.l ? `YOU LEAD ${r.w}–${r.l}` : r.w < r.l ? `${esc(first(r.who)).toUpperCase()} LEADS ${r.l}–${r.w}` : `LEVEL ${r.w}–${r.l}`;
      const el = document.createElement('div'); el.className = 's4l-wo'; el.innerHTML = `${r.sl ? `<div class="sled">“${esc(r.sl)}”<small>${esc(r.who)} · at the oche</small></div>` : ''}<div class="woc"><span class="rb ${esc(r.kind)}">${esc(r.name)}</span><b>${lead} · LEGS ${r.lw}–${r.ll}</b>${bar(r.w, r.l)}<small>Best v ${esc(first(r.who))} ${f1(r.me)} · ${esc(first(r.who))}’s best v you ${f1(r.them)}</small></div>`;
      card.appendChild(el); }, 100); })();
  window.TOPS_S4LIVING = { show, close, entries, firstNight, prep, views: VIEWS };
})();
