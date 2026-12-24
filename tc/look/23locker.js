/* TOPS LOOK · 23 Locker: you, your numbers, your cards, your cups.
   Loadout: your player in the room, the level under him, what he throws and wears. Stats: five skills drawn on board wires, then the season's numbers.
   Cards: the packs to open, then the collection. Trophies: a lit shelf. Every press is the game's own control. */
(function () {
  const X = window.TOPS_LOOK_UI; if (!X) return; const { esc, money, IC, dart, dName, dWt, h, seg, bar, facts, show, prop } = X;
  const T = () => window.TC_API, st = () => { try { return T() && T().st(); } catch (e) { return null; } };
  const tabs = lk => seg('data-lk', [['load', 'Loadout'], ['stats', 'Stats'], ['cards', 'Cards'], ['troph', 'Trophies']], lk, 'Locker');
  const SLOT = [['walkon', 'Walk-on', 'play'], ['max', '180 celebration', 'bolt'], ['win', 'Match win', 'star'], ['hat', 'Hat', 'user'], ['title', 'Title', 'medal']];
  const worn = k => { try { const L = save.look || {}; return (L.wear || {})[k] || (L.cel || {})[k] || (L.tkit || {})[k] || (k === 'title' ? L.title : null); } catch (e) { return null; } };
  /* your player: the still of your own model on this site, else the game's render of your look */
<<<<<<< HEAD
  const meStill = () => { try { const a = window.TOPS_CASTART, u = a && a.me && a.me('hero'); if (u) return u; } catch (e) {} let who = ''; try { who = window.TOPS_TRME ? TOPS_TRME() : ''; } catch (e) {} return who ? `s3/town/art/home/home_char_relaxed_${who}.webp` : ''; };
  const room = () => X.ART('venues/locker.webp', 's3/assets/rb/lk_plate.jpg');
=======
const meStill = () => { try { const a = window.TOPS_CASTART, u = a && a.me && a.me('hero'); if (u) return u; } catch (e) {} let who = ''; try { who = window.TOPS_TRME ? TOPS_TRME() : ''; } catch (e) {} return who ? `s3/town/art/home/home_char_relaxed_${who}.webp` : ''; };
  const room = () => X.ART('venues/locker.webp', X.s3("s3/assets/rb/lk_plate.jpg"));
>>>>>>> look-season-wip

  function loadout(M, api) {
    const { v, c, t } = M, b = barrel(), xp = (() => { try { return window.TOPS_XPHIST ? TOPS_XPHIST.model() : null; } catch (e) { return null; } })(), D = T() && T().D, cos = (D && D.COS) || {};
    const nx = xp && (xp.next || xp.ms), later = xp && xp.next && xp.ms ? xp.ms : null;
    const hero = `<div class="lk-me"><i class="rm" style="background-image:url(${room()})"></i><img id="lkMe" alt="" hidden><div class="tx"><h2>${esc(M.name)}</h2><p>${v.title ? esc(v.title) + ', ' : ''}${esc(t.n)}</p></div><button type="button" class="lk-btn is-2 is-sm" data-lklook>Edit look</button></div>`;
    const lvl = `<div class="lk-xp"><b class="lv"><small>Level</small>${v.lv}</b><div>${bar(M.pct * 100)}<p><b>${Math.max(0, Math.round(M.need - v.xp)).toLocaleString('en-NZ')} XP</b> to level ${v.lv + 1}${nx && nx.lv === v.lv + 1 ? `: ${esc(nx.names.map(n => n.replace(/^Title: /, '')).join(' and '))}` : ''}</p>${later ? `<p class="s">Level ${later.lv}: ${esc(later.names.map(n => n.replace(/^Title: /, '')).join(', '))}</p>` : ''}</div></div>`;
    const sh = api.shirt(), kitNow = (() => { try { return TOPS_SPONSORS.kit(); } catch (e) { return null; } })(), shp = (kitNow && kitNow.id && prop('shirts', 'sp_' + kitNow.id)) || prop('shirts', sh), kit = `<div class="lk-kit"><button type="button" data-go="shop" class="lk-stage">${dart(b.id, 'set')}<span class="cap"><small>Darts</small><b>${esc(dName(b))}</b></span></button><button type="button" data-lklook class="lk-stage shirt${shp ? ' is-shot' : ''}" style="--sh:${esc(sh)}${shp ? '' : `;background-image:linear-gradient(${esc(sh)},${esc(sh)}),url(assets/rb/shirt.jpg)`}">${shp ? `<i class="sh" style="background-image:url(${shp})"></i>` : ''}<span class="cap"><small>Shirt</small><b>${kitNow && kitNow.brand ? esc(kitNow.brand) : 'Your colours'}</b></span></button></div>`;
    /* only what he has on, then one row to add the rest: an empty slot is not a thing to look at */
    const on = D ? SLOT.map(([k, n, ic]) => { const id = worn(k); return id && cos[id] ? [k, n, ic, cos[id].n, X.card((D.CARDS.find(x => x.cosmetic === id) || {}).id)] : null; }).filter(Boolean) : [], free = D ? SLOT.filter(([k]) => !worn(k)).map(x => x[1].toLowerCase()) : [], have = (() => { try { return Object.keys(st().unl || {}).filter(id => cos[id] && SLOT.some(x => x[0] === cos[id].slot)).length; } catch (e) { return 0; } })();
    const slots = D ? h('On the night') + `<ul class="lk-list lk-slots">${on.map(([k, n, ic, nm, art]) => `<li><button type="button" class="lk-row" data-lkslot="${k}"><span class="lk-row-p card"${art ? ` style="background-image:url(${art})"` : ''}>${art ? '' : IC(ic)}</span><span class="lk-row-t"><b>${esc(nm)}</b><small>${n}</small></span><span class="lk-row-e">${IC('next')}</span></button></li>`).join('')}<li><button type="button" class="lk-row" id="rbLoad"><span class="lk-row-p">${IC('plus')}</span><span class="lk-row-t"><b>${on.length ? 'Change or add' : 'Dress him up'}</b><small>${free.length ? free.slice(0, 3).join(', ').replace(/^./, m => m.toUpperCase()) + '. ' : ''}${have ? `${have} unlocked` : 'Cards unlock these'}</small></span><span class="lk-row-e">${IC('next')}</span></button></li></ul>` : '';
    return `<div class="lk-2c"><div>${hero}${lvl}</div><div>${h('Kit')}${kit}${slots}</div></div>`;
  }

  /* ---------- stats: five spokes over the wires of a board ---------- */
  function radar(A, s) {
    const kp = A.kitPts(), cap = Math.min(85, A.capNow()), N = A.STATS.length, R = 96, C = 160, pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [(C + Math.cos(a) * r).toFixed(1), (C + Math.sin(a) * r).toFixed(1)]; };
    const V = A.STATS.map(x => Math.max(.05, Math.min(1, s.v[x.id] / cap))), G = A.STATS.map(x => Math.max(.05, Math.min(1, (s.v[x.id] + (kp[x.id] || 0)) / cap)));
    const wires = [.25, .5, .75, 1].map(k => `<circle cx="${C}" cy="${C}" r="${R * k}"/>`).join(''), sp = Array.from({ length: 20 }, (_, i) => { const a = Math.PI * (i + .5) / 10; return `<path d="M${(C + Math.cos(a) * R * .25).toFixed(1)} ${(C + Math.sin(a) * R * .25).toFixed(1)}L${(C + Math.cos(a) * R).toFixed(1)} ${(C + Math.sin(a) * R).toFixed(1)}"/>`; }).join('');
    const poly = L => L.map((x, i) => pt(i, R * x).join(',')).join(' ');
    return `<svg class="lk-radar" viewBox="-26 0 372 304" role="img" aria-label="${A.STATS.map(x => x.n + ' ' + (s.v[x.id] + (kp[x.id] || 0)) + ' of ' + cap).join(', ')}"><g class="w">${wires}${sp}</g><polygon class="k" points="${poly(G)}"/><polygon class="m" points="${poly(V)}"/>${A.STATS.map((x, i) => { const [a, b] = pt(i, R * V[i]); const [tx, ty] = pt(i, R + 20), an = Math.abs(tx - C) < 4 ? 'middle' : tx > C ? 'start' : 'end', dy = i === 0 ? -8 : ty > C ? 14 : 0; return `<circle class="d" cx="${a}" cy="${b}" r="4"/><text x="${tx}" y="${(+ty + dy).toFixed(1)}" text-anchor="${an}"><tspan class="n">${s.v[x.id] + (kp[x.id] || 0)}</tspan><tspan x="${tx}" dy="15">${esc(x.n)}</tspan></text>`; }).join('')}</svg>`;
  }
  function stats(M) {
    const { c, t } = M, A = window.TOPS_ST2_API, s = window.TOPS_st && TOPS_st(); let game = '';
    if (A && s && window.TOPS_ST2 && TOPS_ST2()) { const kp = A.kitPts(), cap = Math.min(85, A.capNow());
      game = `<div class="lk-game">${radar(A, s)}<div class="sk">${s.bank > 0 ? `<p class="lk-note"><b>${s.bank} point${s.bank === 1 ? '' : 's'}</b> to spend</p>` : ''}${s.bank > 0 ? A.STATS.map(x => { const k = kp[x.id] || 0; return `<div class="r"><span><b>${esc(x.n)}</b>${k ? `<small>${k > 0 ? '+' : '−'}${Math.abs(k)} from kit</small>` : ''}</span><em>${s.v[x.id] + k}</em>${s.bank > 0 ? `<button type="button" class="lk-ibtn" data-st="${x.id}" aria-label="Add a point to ${esc(x.n)}" ${s.v[x.id] < cap ? '' : 'disabled'}>${IC('plus')}</button>` : ''}</div>`; }).join('') : ''}<p class="cap">Top out at ${cap} on the ${esc(t.n.replace(/ singles| league/i, ''))}</p></div></div>`; }
    const b = c.best || {}, played = (c.wins || 0) + (c.losses || 0), avg = c.darts ? c.pts / c.darts * 3 : 0, F = c.tierAvgs || [];
    if (!played) return game + `<div class="lk-empty">${IC('board')}<b>No darts thrown yet</b><p>Your average, best leg and high finish start with your first match.</p><button type="button" class="lk-btn" data-go="circuit">Find a match</button></div>`;
    let form = ''; if (F.length >= 2) { const w = 358, H = 96, lo = Math.min(...F, avg) - 3, hi = Math.max(...F, avg) + 3, xs = i => 8 + i * ((w - 36) / (F.length - 1)), ys = x => 8 + (H - 16) * (1 - (x - lo) / (hi - lo)), P = F.map((x, i) => xs(i).toFixed(1) + ',' + ys(x).toFixed(1));
      form = `<svg class="lk-form" viewBox="0 0 ${w} ${H}" role="img" aria-label="Your last ${F.length} match averages: ${F.join(', ')}"><line x1="0" x2="${w}" y1="${ys(avg)}" y2="${ys(avg)}"/><polygon points="${xs(0)},${H} ${P.join(' ')} ${xs(F.length - 1)},${H}"/><polyline points="${P.join(' ')}"/><circle cx="${xs(F.length - 1)}" cy="${ys(F[F.length - 1])}" r="5"/><text x="${xs(F.length - 1) + 9}" y="${Math.max(14, ys(F[F.length - 1]) + 5)}">${F[F.length - 1]}</text></svg>`; }
    const f = (k, val, sub) => `<div class="lk-stat"><b>${val}</b><small>${k}${sub ? `, ${sub}` : ''}</small></div>`;
    return `<div class="lk-2c"><div>${game}</div><div><div class="lk-avg"><div><small>Three-dart average</small><b>${avg.toFixed(1)}</b></div><p>${played} matches${F.length ? `<br>${F[F.length - 1] >= avg ? 'Above' : 'Below'} it last time out` : ''}</p></div>${form}
      <div class="lk-nums rb-tile4">${f('won and lost', `${c.wins || 0}–${c.losses || 0}`)}${f('180s', c.t180 || 0)}${f('best leg', b.leg < 99 && b.leg ? b.leg : '–', b.leg < 99 && b.leg ? 'darts' : '')}${f('high finish', b.hf || '–')}${f('best match', b.avg ? b.avg.toFixed(1) : '–')}${f('best visit', b.visit || '–')}</div></div></div>`;
  }

  /* ---------- cards ---------- */
  const RAR = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };
  function cards() {
    const s = st(); if (!s) return `<div class="lk-empty">${IC('cards')}<b>Cards are on the way</b><p>They load with your save.</p></div>`;
    const D = T().D, all = D.CARDS.filter(x => !x.exclusive), own = all.filter(x => s.own[x.id]), picks = s.picks.filter(p => p.chosen == null).length;
    const best = own.filter(x => X.card(x.id)).slice().sort((a, b) => (RAR[b.rarity] || 0) - (RAR[a.rarity] || 0) || b.no - a.no).slice(0, 8);
    const sets = D.SETS.filter(x => !x.exclusive).map(x => { const L = all.filter(y => y.set === x.id); return { x, n: L.length, have: L.filter(y => s.own[y.id]).length, art: X.card((L.find(y => s.own[y.id] && X.card(y.id)) || {}).id) || prop('misc', 'card_back') || 'assets/cards/back.webp', seen: L.some(y => s.own[y.id]), done: !!s.sets[x.id] }; }).filter(x => x.n).sort((a, b) => b.have / b.n - a.have / a.n);
    const pack = `<div class="lk-pack${picks ? '' : ' none'}">${picks && prop('misc', 'pack') ? `<img class="pk" src="${prop('misc', 'pack')}" alt="">` : '<div class="fan" aria-hidden="true"><i></i><i></i><i></i></div>'}<h2>${picks ? `${picks} pick${picks === 1 ? '' : 's'} to open` : 'Nothing to open'}</h2><p>${picks ? 'Three cards each. Keep one.' : 'Win a match and there is one waiting.'}</p>${picks ? `<button type="button" class="lk-btn" id="rbOpen"><span>Open</span></button>` : `<button type="button" class="lk-btn is-2" data-go="circuit"><span>Find a match</span></button>`}</div>`;
    return `<div class="lk-2c"><div>${pack}</div><div>${h('Your collection', `<button type="button" id="rbBinder">Open the binder</button>`)}<div class="lk-coll"><b>${own.length}<small> of ${all.length}</small></b>${bar(100 * own.length / all.length)}</div>${best.length ? `<div class="lk-rail lk-best">${best.map(x => `<button type="button" class="r-${x.rarity}" data-card="${esc(x.id)}" aria-label="${esc(x.name)}, ${x.rarity}"><span class="art" style="background-image:url(${X.card(x.id)})"></span><b>${esc(x.name)}</b></button>`).join('')}</div>` : ''}
      <ul class="lk-list lk-sets">${sets.slice(0, 6).map(q => `<li><button type="button" class="lk-row" data-card="${esc(q.x.id)}"><span class="lk-row-p card${q.seen ? '' : ' no'}" style="background-image:url(${q.art || ''})"></span><span class="lk-row-t"><b>${esc(q.x.name)}</b>${bar(100 * q.have / q.n, q.done ? 'is-gold' : '')}</span><span class="lk-row-e"><b class="num">${q.have}<small>/${q.n}</small></b></span></button></li>`).join('')}</ul></div></div>`;
  }

  /* ---------- trophies: a lit shelf ---------- */
  const SHORT = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tasman', 'Tour Card', 'Palace'];
  /* the best cup you have stands on the plinth (before the first one, the cup you can win now); the other six are on the shelves in level order */
  function trophies(M) {
    const s = st(); if (!s) return ''; const L = T().D.TROPHIES, won = i => s.troph.find(y => y.id === L[i].id), n = L.filter((x, i) => won(i)).length, tier = Math.min(L.length - 1, M.c.tier | 0);
    const src = (x, big) => prop('trophies', x.img, big ? '' : 't') || 'assets/cards/' + x.img + '.webp';
    const says = (i, g) => { const k = g ? g.wins.length : 0; return g ? (k > 1 ? `Won ${k} times` : 'Won') : i === tier ? 'Yours to win' : i < tier ? 'Not won' : 'Locked'; }, cls = (i, g) => g ? ' won' : i === tier ? ' cur' : '';
    const say = (x, i, g) => esc(x.n) + ', ' + says(i, g).toLowerCase();
    let top = tier; for (let i = 0; i < L.length; i++) if (won(i)) top = i; const g = won(top), rest = L.map((x, i) => i).filter(i => i !== top);
    const cup = i => { const g = won(i), x = L[i]; return `<button type="button" class="cup${cls(i, g)}" data-trw="${i}" aria-haspopup="dialog" aria-label="${say(x, i, g)}"><img src="${src(x)}" alt="" loading="lazy"><b>${esc(SHORT[i])}</b><small>${says(i, g)}</small></button>`; };
    const shelf = a => `<div class="shelf n${a.length}">${a.map(cup).join('')}</div>`;
    return `<div class="lk-case"><button type="button" class="lk-top${cls(top, g)}" data-trw="${top}" aria-haspopup="dialog" aria-label="${say(L[top], top, g)}">${show(`<img src="${src(L[top], 1)}" alt="">`, L[top].n, 'tro', 'base')}<span class="tx"><b>${says(top, g)}</b><small>${n} of ${L.length} titles in the cabinet</small></span></button><div class="shs">${shelf(rest.slice(0, 3))}${shelf(rest.slice(3))}</div></div>`;
  }
  X.meStill = meStill; X.room = room;
  window.TOPS_LOOK_VIEWS.locker = (M, api) => `<div class="lk-v lk-locker is-${api.lk}">${tabs(api.lk)}${api.lk === 'stats' ? stats(M) : api.lk === 'cards' ? cards() : api.lk === 'troph' ? trophies(M) : loadout(M, api)}</div>`;
  X.wire.locker = (r, M, api) => {
    r.querySelectorAll('[data-lklook]').forEach(b => b.onclick = () => api.look());
    const im = r.querySelector('#lkMe'); if (im) { const alt = () => { let n = 0; const go = () => { if (!im.isConnected) return; const u = api.figure(M.c.tier); if (u) { im.onerror = null; im.classList.add('half'); im.src = u; im.hidden = false; } else if (++n < 30) setTimeout(go, 500); }; go(); }, u = meStill(); im.onload = () => { im.classList.toggle('cast', /look\/cast\/|^(data|blob):/.test(im.src) && !im.classList.contains('half')); im.hidden = false; }; if (u) { im.onerror = alt; im.src = u; } else alt(); }
    const lo = r.querySelector('#rbLoad'); r.querySelectorAll('[data-lkslot]').forEach(b => b.onclick = () => { const k = b.dataset.lkslot; if (lo) lo.click(); let n = 0; const go = () => { const x = document.querySelector(`.tc-load .tc-lrow[data-slot="${k}"]`); if (x) x.click(); else if (++n < 30) setTimeout(go, 50); }; setTimeout(go, 0); });
    r.querySelectorAll('.lk-sets [data-card]').forEach(b => b.onclick = () => { const k = b.dataset.card; try { T().binder(); } catch (e) {} setTimeout(() => { const x = document.querySelector(`.tc-binder .tc-chips [data-s="${k}"]`); if (x) { x.click(); x.scrollIntoView({ inline: 'center', block: 'nearest' }); } }, 60); });
  };
})();
