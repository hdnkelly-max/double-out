// ===== TOPS collectibles: core =====
// Store (save.tc, synced with the cloud save), awards, pack flow, collection, loadout,
// wearables, walk-on, trophy cabinet, exhibitions, in the zone. Spec: claude/tops-collectibles-plan.md
(function () {
  'use strict';
  const D = window.TC_DATA, FX = window.TC_FX, TCC = window.TopsCards;
  /* Season 4: Director's Kev Mercer redraw (dir-s4-art 987d84e8 s4/cards/s3redo/kev.webp: the ciggie lit in his grin, a thin smoke curl, to
     match the wear_ciggie smoke). It changes art people see with the flag off, so it's its own file (s3/assets/cards/art/kev_s4.webp) and
     only the S4 flag points the card at it; at launch it can replace kev.webp. */
  try { if (window.TOPS_S4FLAG) { const k = D.CARDS.find(c => c.id === 'kev'); if (k && !Object.isFrozen(k) && /cards\/art\/kev\.webp$/.test(k.art || '')) k.art = k.art.replace(/kev\.webp$/, 'kev_s4.webp'); } } catch (e) {}
  /* HELD SETS (producer, 25 Dec): none is held now. A held set behaves like the never-rolled ones: no pack or pick offers it, the counts and the binder leave it out,
     and a card somebody already owns stays theirs and still shows. After Dark stays in, like the live game, because the server still offers its cards; ?afterdark=0 or window.TOPS_HELD_SETS = ['s4_after_dark'] holds them until Hayden decides. */
  const HELD = new Set(Array.isArray(window.TOPS_HELD_SETS) ? window.TOPS_HELD_SETS : /[?&]afterdark=0/.test(location.search) ? ['s4_after_dark'] : []);
  D.CARDS.forEach(c => { if (HELD.has(c.set) && !Object.isFrozen(c)) { c.exclusive = true; c.held = true; } }); D.SETS.forEach(s => { if (HELD.has(s.id) && !Object.isFrozen(s)) { s.exclusive = true; s.held = true; } });
  const CARD = Object.fromEntries(D.CARDS.map(c => [c.id, c]));
  // a card the server knows but this build doesn't (catalogue ahead of the app): never crash the reveal
  const cardOf = id => CARD[id] || { id, no: 0, name: 'New card', set: '', setName: 'Refresh to see it', rarity: 'common', cosmetic: null, exclusive: false, art: 'assets/cards/back.webp' };
  const $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const H = { sess: [], inPack: false, bypass: false };
  window.TC = H;

  // ---------- store ----------
  function st() {
    if (typeof save === 'undefined' || !save) return null;
    const t = save.tc || (save.tc = {});
    t.v = 1; t.picks = t.picks || []; t.own = t.own || {}; t.paid = t.paid || {}; t.unl = t.unl || {};
    t.stats = t.stats || {}; t.tiers = t.tiers || {}; t.troph = t.troph || []; t.exh = t.exh || {}; t.since = t.since || 0; t.seq = t.seq || 0; t.sets = t.sets || {};
    return t;
  }
  function keep() { try { persist(); } catch (e) {} }
  const ownedN = id => (st().own[id] || 0);
  const unlocked = cos => !!st().unl[cos];

  // ---------- rolls (local mode; server mode uses tc_award / tc_choose, see collectibles/sql) ----------
  function legChance(since) {
    const P = D.PITY, base = D.ODDS.legendary;
    if (since + 1 >= P.hard) return 1;
    if (since + 1 < P.start) return base;
    const k = (since + 1 - P.start) / (P.hard - P.start); return base + (P.top - base) * k * k;
  }
  function rollOne(pL) {
    let r = Math.random(), rar;
    if (r < pL) rar = 'legendary';
    else { r = (r - pL) / (1 - pL) * (1 - D.ODDS.legendary); let a = 0; for (const k of ['common', 'uncommon', 'rare', 'epic']) { a += D.ODDS[k]; if (r < a) { rar = k; break; } } rar = rar || 'epic'; }
    const pool = D.CARDS.filter(c => c.rarity === rar && !c.exclusive);
    // Season 4 (ChatGPT cards r1): within the rolled rarity, half the time a new Season 4 card, so veterans who own the 144 still see the
    // expansion; the rarity odds and the pity are untouched. Flag off (or no S4 cards in the pool): exactly as before.
    let elig = pool; if (window.TOPS_S4FLAG) { const fresh = pool.filter(c => c.s4), old = pool.filter(c => !c.s4); if (fresh.length && old.length) elig = Math.random() < .5 ? fresh : old; }
    return elig[(Math.random() * elig.length) | 0].id;
  }

  // ---------- awards ----------
  // kind: max | ton | ach | tier | nine | exh. key must be unique per real event.
  function award(key, kind, reason) {
    const t = st(); if (!t || t.paid[key]) return false;
    t.paid[key] = Date.now();
    if (t.srv) { (t.q = t.q || []).push({ a: key, k: kind, r: reason }); keep(); srvSync(); return true; }
    let pL = legChance(t.since); if (kind === 'nine') pL = Math.max(pL, .05);
    const opts = [rollOne(pL), rollOne(pL), rollOne(pL)];
    const p = { id: 'k' + (++t.seq) + '_' + Date.now().toString(36), reason, opts, keepAll: kind === 'nine', at: Date.now() };
    t.picks.push(p); H.sess.push(p.id);
    if (kind === 'nine') grant('ninex', 'nine');
    keep(); badge(); return true;
  }
  function grant(id, origin) {
    const t = st(); t.own[id] = (t.own[id] || 0) + 1;
    const c = CARD[id]; let newCos = null;
    if (c && c.cosmetic && !t.unl[c.cosmetic]) { t.unl[c.cosmetic] = { at: Date.now(), src: 'card:' + id }; newCos = c.cosmetic; }
    checkSets(); keep(); return newCos;
  }
  function unlockCos(cos, src) { const t = st(); if (!t.unl[cos]) { t.unl[cos] = { at: Date.now(), src }; keep(); return true; } return false; }
  function checkSets() {
    const t = st();
    D.SETS.forEach(s => {
      if (!s.reward || t.sets[s.id]) return;
      const need = D.CARDS.filter(c => c.set === s.id && !c.exclusive);
      if (need.length && need.every(c => t.own[c.id])) { t.sets[s.id] = Date.now(); unlockCos(s.reward, 'set:' + s.id); toast('Set complete', s.name, 'Unlocked: ' + D.COS[s.reward].n, 'legendary'); }
    });
  }
  // resolve a pick (same shape as the server RPC tc_choose)
  function choose(pickId, pos) {
    return new Promise(res => {
      const t = st(), p = t.picks.find(x => x.id === pickId);
      if (!p) return res(null);
      if (p.sid) return res(srvChoose(t, p, pos));
      if (p.chosen == null) {
        p.opts = p.opts.map(id => { const c = CARD[id]; if (!c || !c.held) return id; const same = D.CARDS.filter(x => x.rarity === c.rarity && !x.exclusive); return same.length ? same[(Math.random() * same.length) | 0].id : id; });   /* a pack from before the hold: same rarity, another card */
        p.chosen = pos; p.done = Date.now();
        const kept = p.keepAll ? p.opts : [p.opts[pos]];
        let gotLeg = false; kept.forEach(id => { grant(id, 'pick'); if (CARD[id] && CARD[id].rarity === 'legendary') gotLeg = true; });
        t.since = gotLeg ? 0 : t.since + 1;
        t.picks = t.picks.filter(x => x.chosen == null || x === p); // drop resolved history except this one
        keep();
      }
      const owned = {}; p.opts.forEach(id => owned[id] = ownedN(id));
      setTimeout(() => res({ options: p.opts.map(cardOf), chosen: p.chosen, owned, keepAll: p.keepAll }), 60);
    });
  }
  // ---------- server mode: signed-in players use the tc_ RPCs (collectibles/sql), save.tc mirrors them ----------
  // Linking is one-way: the first sync imports the save-file collection (tc_import, once per account), after
  // which awards and exhibition grants queue in save.tc.q and flush whenever the player is online.
  const SRV = { busy: null, again: false, seeded: false }; H.srv = SRV;
  const KIND = { max: '180', ton: 'ton_checkout', ach: 'achievement', tier: 'achievement', nine: 'nine_darter' };
  const sbOk = () => !!(window.NET && NET.sb && NET.user && NET.user.id);
  async function rpc(fn, args) { const { data, error } = await NET.sb.rpc(fn, args || {}); if (error) throw error; return data; }
  const netErr = e => /fetch|network|timeout|offline|Failed to/i.test(String((e && (e.message || e)) || ''));
  const keepQ = () => { const Q = window.TOPS_S4SAVE && TOPS_S4SAVE.quiet; Q ? Q(() => keep()) : keep(); };   // the server's own list written down on this phone: not the player's progress (every open did this, and each time it moved the cloud save on)
  function mirror(s) {
    const t = st(), known = new Set(t.picks.map(p => p.sid).filter(Boolean));
    t.own = Object.assign({}, s.own || {});
    Object.entries(s.unl || {}).forEach(([c, src]) => { if (!t.unl[c]) t.unl[c] = { at: Date.now(), src }; });
    t.since = s.since || 0;
    t.picks = (s.picks || []).map(p => t.picks.find(x => x.sid === p.id) || { id: 's' + p.id, sid: p.id, reason: p.reason, keepAll: !!p.keepAll, at: Date.now() });
    if (SRV.seeded) t.picks.forEach(p => { if (!known.has(p.sid) && !H.sess.includes(p.id)) H.sess.push(p.id); });
    SRV.seeded = true;
    checkSets(); keepQ(); badge();
    try { if ($id('tcCareer') || $id('tcPlay')) hubTiles(); } catch (e) {}
  }
  async function srvRun() {
    const t = st(); if (!t || !sbOk()) return;
    // Season 4 (doc 149): while the sign-in is still settling (the slot may be blank, or a guest career is waiting on the player's choice) the collection is not synced:
    // tc_import runs once per account, so importing the blank slot would make the empty collection the account's and the kept guest cards would be wiped on the next sync
    try { const S4 = window.TOPS_S4SAVE; if (S4 && typeof S4.active === 'function' && !S4.active()) { const z = typeof S4.state === 'function' ? S4.state() : null; if (!(z && (z.archive || z.broken))) return; } } catch (e) {}   // archive mode (?s3=1&s4=0) and a broken build report active() false for good, not 'still settling': their card sync runs as it always did
    if (t.srv && t.srv !== NET.user.id) { t.srv = null; t.q = []; SRV.seeded = false; }   // a different account took over this save
    let s = await rpc('tc_state');
    if (!s.imported) {
      const loc = t.picks.filter(p => !p.sid && p.chosen == null && p.opts).map(p => ({ reason: p.reason, opts: p.opts, keepAll: !!p.keepAll }));
      s = await rpc('tc_import', { p: { own: t.own, unl: Object.keys(t.unl), paid: Object.keys(t.paid), picks: loc, since: t.since } });   // the server takes a collection only from this season's page
    }
    t.srv = NET.user.id; t.q = t.q || []; keepQ();
    while (t.q.length) {
      const j = t.q[0];
      try {
        if (j.g) await rpc('tc_grant', { p_source_key: j.g, p_card: j.c, p_cosmetic: j.cos || null });
        else await rpc('tc_award', { p_source_key: j.a, p_kind: KIND[j.k] || 'achievement', p_reason: j.r });
      } catch (e) { if (netErr(e) || /season (closed|paused)/i.test(String((e && e.message) || ''))) throw e;   /* the season is paused: the card waits in the queue, it is not lost */ console.warn('tc srv dropped', j, e); }
      t.q.shift(); keep();
    }
    mirror(await rpc('tc_state'));
  }
  function srvSync() {
    if (SRV.busy) { SRV.again = true; return SRV.busy; }
    SRV.busy = srvRun().catch(e => console.warn('tc srv', e)).finally(() => { SRV.busy = null; if (SRV.again) { SRV.again = false; srvSync(); } });
    return SRV.busy;
  }
  H.sync = srvSync; H.ready = () => SRV.busy || Promise.resolve();
  async function srvChoose(t, p, pos) {
    if (!sbOk()) throw new Error('offline');
    const r = await rpc('tc_choose', { p_pick: p.sid, p_pos: pos });
    const ids = (r.options || []).slice().sort((a, b) => a.pos - b.pos).map(o => o.id);
    const kept = p.keepAll ? ids : [ids[r.chosen]];
    Object.assign(t.own, r.owned || {});
    let leg = false;
    kept.forEach(id => { const c = CARD[id]; if (!c) return; if (c.rarity === 'legendary') leg = true; if (c.cosmetic && !t.unl[c.cosmetic]) t.unl[c.cosmetic] = { at: Date.now(), src: 'card:' + id }; });
    t.since = leg ? 0 : t.since + 1; p.chosen = r.chosen;
    t.picks = t.picks.filter(x => x !== p); checkSets(); keep();
    return { options: ids.map(cardOf), chosen: r.chosen, owned: r.owned || {}, keepAll: p.keepAll };
  }
  // link as soon as the player is signed in, then keep the queue drained
  setInterval(() => { try { const t = st(); if (t && sbOk() && (!SRV.seeded || (t.q && t.q.length))) srvSync(); } catch (e) {} }, 4000);
  window.addEventListener('online', () => { try { srvSync(); } catch (e) {} });

  const openPicks = () => (st() ? st().picks.filter(p => p.chosen == null) : []);

  // ---------- tiered achievements ----------
  function bump(stat, n) {
    const t = st(); t.stats[stat] = (t.stats[stat] || 0) + (n || 1);
    D.TIERS.filter(x => x.stat === stat).forEach(T => {
      const have = t.tiers[T.id] || 0;
      for (let lv = have; lv < 3; lv++) {
        if (t.stats[stat] >= T.lv[lv]) {
          t.tiers[T.id] = lv + 1; const tn = D.TIER_NAMES[lv];
          tierToast(T, lv); award('tier:' + T.id + ':' + lv, 'tier', `${T.n} · ${tn.toLowerCase()}`);
        } else break;
      }
    });
  }
  function tierToast(T, lv) {
    const mat = ['bronze', 'silver', 'gold'][lv];
    let host = $id('achToasts'); if (!host) { host = document.createElement('div'); host.id = 'achToasts'; host.className = 'ach-toasts'; document.body.appendChild(host); }
    const el = document.createElement('div'); el.className = 'ach-t tc-tier ' + ['t-R', 't-E', 't-L'][lv];
    el.innerHTML = `<i class="tc-medal tc-${mat}"><b>${['I', 'II', 'III'][lv]}</b></i><div><small>Achievement tier · ${D.TIER_NAMES[lv]}</small><b>${esc(T.n)}</b><span>${esc(T.d(T.lv[lv]))} · +1 card pick</span></div>`;
    host.appendChild(el); try { noiseBurst({ dur: .08, freq: 1600, q: 9, gain: .08 }); } catch (e) {}
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 2800);
  }
  function toast(kicker, title, line, rar) {
    let host = $id('achToasts'); if (!host) { host = document.createElement('div'); host.id = 'achToasts'; host.className = 'ach-toasts'; document.body.appendChild(host); }
    const mat = ({ legendary: 'gold', epic: 'gold', rare: 'silver' }[rar] || 'bronze'); const el = document.createElement('div'); el.className = 'ach-t tc-tier ' + ({ legendary: 't-L', epic: 't-E', rare: 'R' }[rar] || 't-R');
    el.innerHTML = `<i class="tc-medal tc-${mat}"><b>★</b></i><div><small>${esc(kicker)}</small><b>${esc(title)}</b><span>${esc(line)}</span></div>`;
    host.appendChild(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 2800);
  }

  // toast queue: never more than two on screen
  (function () { const q = []; let busy = 0; const host = () => { let h = $id('achToasts'); if (!h) { h = document.createElement('div'); h.id = 'achToasts'; h.className = 'ach-toasts'; document.body.appendChild(h); } return h; };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('ach-t') && !n.dataset.q) { if (host().querySelectorAll('.ach-t:not(.out)').length > 1) { n.dataset.q = 1; n.remove(); q.push(n); } } })))
      .observe(document.body, { childList: true, subtree: true });
    setInterval(() => { if (q.length && host().querySelectorAll('.ach-t:not(.out)').length < 1) { const n = q.shift(); n.classList.remove('out'); host().appendChild(n); setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 400); }, 2800); } }, 500);
  })();
  function maxText(who) { const e = document.createElement('div'); e.className = 'tc-maxtxt'; e.innerHTML = `<b>180</b><small>${esc(String(who || '').split(' ')[0])} · maximum</small>`; document.body.appendChild(e); setTimeout(() => e.remove(), 1400); }
  // ---------- game hooks ----------
  const mkey = () => { if (!S._tcid) { S._tcid = Date.now().toString(36); S._tcv = 0; } return S._tcid; };
  function legIdx() { try { return S.p.reduce((a, p) => a + (p.legs || 0), 0); } catch (e) { return 0; } }
  const human = tc => S && !S.practice && !S.drill && tc === 0 && S.p[0] && !S.p[0].ai;

  if (typeof achVisit === 'function') {
    const _av = achVisit;
    window.achVisit = achVisit = function (tc, R, vs0) {
      const r = _av.apply(this, arguments);
      try {
        const me = S && S.p[tc]; if (!me || !R) return r;
        // celebrations: every client plays the thrower's equipped effect (own look or synced opponent look)
        const cel = (tc === 0 ? (save.look && save.look.cel) : (me.look && me.look.cel)) || {};
        if (!R.bust && R.tot === 180 && cel.max) { FX.run(cel.max, me.disp || me.name); maxText(me.disp || me.name); }
        if (R.won && vs0 >= 100 && cel.checkout) FX.run(cel.checkout, me.disp || me.name);
        if (!human(tc)) return r;
        const k = mkey(), v = ++S._tcv, base = `match:${k}:leg:${legIdx()}:visit:${v}`;
        if (!R.bust && R.tot === 180) { award(base + ':180', 'max', '180'); bump('max'); }
        if (!R.bust && R.tot === 26 && R.labels.length === 3) bump('s26');
        if (R.won) {
          if (vs0 >= 100) { award(base + ':ton', 'ton', `${vs0} checkout`); bump('ton'); }
          if (vs0 >= 140) bump('f140');
          if (R.labels[R.labels.length - 1] === 'BULL') bump('bullout');
          const ld = me.legDarts; if ((S.start || 501) >= 501 && !S.din) { if (ld <= 15) bump('leg15'); if (ld <= 9) award(base + ':nine', 'nine', 'Nine-darter'); }
        }
      } catch (e) { console.warn('tc visit', e); }
      return r;
    };
  }
  if (typeof achUnlock === 'function') {
    const _au = achUnlock;
    window.achUnlock = achUnlock = function (id) {
      const had = typeof achHas === 'function' && achHas(id);
      const r = _au.apply(this, arguments);
      try { if (!had && achHas(id)) { const a = ACH.find(x => x.id === id); award('ach:' + id, 'ach', a ? a.n : 'Achievement'); } } catch (e) {}
      return r;
    };
  }
  if (typeof feelAfterRelease === 'function') {
    const _fr = feelAfterRelease;
    window.feelAfterRelease = feelAfterRelease = function (perf) {
      const r = _fr.apply(this, arguments);
      try { if (S && !S.practice && !S.drill && S.cur === 0 && !S.p[0].ai) { if (perf) bump('perf'); zone(S.perfStreak || 0); } } catch (e) {}
      return r;
    };
  }
  if (typeof endMatch === 'function') {
    const _em = endMatch;
    window.endMatch = endMatch = function () {
      const s0 = S, c = career && career();
      const snap = c ? { seasons: (c.seasons || []).length, titles: c.titles || 0, tier: c.tier } : null;
      const r = _em.apply(this, arguments);
      try {
        zone(0);
        const w = s0.p.reduce((bi, p, i) => p.legs > s0.p[bi].legs ? i : bi, 0);
        const won = w === 0 || (s0.teams && w === 2);
        const wp = s0.p[w]; const cel = (w === 0 ? (save.look && save.look.cel) : (wp.look && wp.look.cel)) || {};
        if (cel.win) setTimeout(() => FX.run(cel.win, wp.disp || wp.name), 400);
        if (w === 0 && !(window.TOPS_q20has && TOPS_q20has('nofx'))) try { V.tcCelebrate && V.tcCelebrate(); } catch (e) {}
        if (!s0.practice && !s0.drill && won) bump('wins');
        if (s0.tcExh) exhibitionResult(s0, won);
        H.lastMatch = { opp: s0.p[1] && (s0.p[1].disp || s0.p[1].name), me: s0.p[0].legs, op: s0.p[1] ? s0.p[1].legs : 0, avg: s0.p[0].darts ? +(s0.p[0].pts / s0.p[0].darts * 3).toFixed(1) : null, venue: s0.tier && s0.tier.venue, co: s0.p[0].hf || null };
        if (snap) setTimeout(() => trophyCheck(snap), 0);
      } catch (e) { console.warn('tc end', e); }
      return r;
    };
  }
  if (typeof beginMatch === 'function') {
    const _bm = beginMatch;
    window.beginMatch = beginMatch = function (opts) {
      walkAbort();   // #17: a walk-on left from the last match ends here
      document.querySelectorAll('.tc-sheet.tc-welcome').forEach(e => e.remove());   // EXP-6: never over a match; it stays pending (welPend) for the next hub
      const r = _bm.apply(this, arguments);
      try { H.sess = []; if (opts && opts.tcExh) S.tcExh = opts.tcExh; const d = oppWalk(opts); if (d) { const s0 = S; setTimeout(() => { try { if (S === s0 && S && !S.done) walkOnStart(opts); } catch (e) {} }, d); } else walkOnStart(opts);   /* #17: the delayed walk-on only starts if the same match is still running */ } catch (e) { console.warn('tc begin', e); }
      return r;
    };
  }

  // ---------- after the match: reward line + pack screen ----------
  const why = ids => {
    const ps = st().picks.filter(p => ids.includes(p.id)); const m = {};
    ps.forEach(p => m[p.reason] = (m[p.reason] || 0) + 1);
    return Object.entries(m).map(([k, n]) => n > 1 ? `${n}× ${k}` : k).join(', ');
  };
  new MutationObserver(() => {
    const card = document.querySelector('.c3rw-card'); if (!card || card.querySelector('.tc-rwline')) return;
    const n = H.sess.filter(id => openPicks().some(p => p.id === id)).length; if (!n) return;
    const act = card.querySelector('.c3rw-act'); if (!act) return;
    const el = document.createElement('div'); el.className = 'tc-rwline';
    el.innerHTML = `<i class="tc-rwcards"><b></b><b></b><b></b></i><div><b>${n} card pick${n > 1 ? 's' : ''}</b><span>${esc(why(H.sess))}</span></div><em>Open next</em>`;
    act.parentNode.insertBefore(el, act);
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#btnResultNext'); if (!b || H.bypass || H.inPack) return;
    const mine = openPicks().filter(p => H.sess.includes(p.id)); if (!mine.length) return;
    e.stopImmediatePropagation(); e.preventDefault();
    openPack(openPicks(), () => { H.sess = []; H.bypass = true; try { b.click(); } finally { H.bypass = false; } });
  }, true);

  // #13 (David 21:13): one-time "What are cards?" before the first pick, and from the Cards screen any time
  function cardsIntro(then, skip) {
    const el = sheet('tc-intro', `<div class="tcpk__kicker">Cards</div><h2 class="tc-h">What are cards?</h2>
      <ol class="tc-introl">
        <li><b>Earn picks</b><span>Hit 180s, check out 100+, or complete achievements.</span></li>
        <li><b>Keep one of three</b><span>Three cards appear. Pick one to keep. Nine&#8209;darter? Keep all three.</span></li>
        <li><b>Unlock rewards</b><span>Many cards unlock kit and celebrations. Equip them in Player · Loadout.</span></li>
        <li><b>Find them</b><span>Your collection is in Career → Cards.</span></li>
      </ol>
      <button type="button" class="tcpk__btn tcpk__btn--go tc-introgo">${then ? 'Open my picks' : 'Got it'}</button>`);
    const x = el.querySelector('.tc-x'); el.querySelector('.tc-sh-in').appendChild(x);
    let gone = false; const close = fn => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 200); fn && fn(); };
    /* the button opens the picks; X or a tap outside means "not now": the picks stay waiting and the calling flow carries on */
    el.querySelector('.tc-introgo').onclick = () => close(then); x.onclick = () => close(skip); el.addEventListener('click', e => { if (e.target === el) close(skip); });
    return el;
  }
  function openPack(picks, after) {
    if (!picks.length) { after && after(); return; }
    if (!save.tcIntro) { save.tcIntro = Date.now(); keep(); cardsIntro(() => openPack(picks, after), () => { after && after(); }); return; }
    H.inPack = true; try { TCC.Sfx.ctx || TCC.Sfx.init('assets/cards/sfx/'); } catch (e) {}
    const done = got => {
      H.inPack = false; badge();
      (got || []).forEach(g => { const c = g.def; if (!g.dupe && c.cosmetic) { const cs = D.COS[c.cosmetic]; if (cs) toast('Reward unlocked', cs.n, 'Equip it in Player · Loadout', c.rarity); } });
      after && after();
    };
    TCC.openPack({ picks: picks.map(p => ({ id: p.id, reason: p.reason })), resolve: choose, backdrop: 'assets/ui/bg_pub.webp', onDone: done, onLater: () => done([]) });
  }
  window.tcOpenPicks = () => openPack(openPicks(), null);

  // ---------- hub: tiles on the Career tab, picks badge ----------
  function badge() { const n = openPicks().length; document.querySelectorAll('.tc-pickbadge').forEach(b => { b.hidden = !n; b.querySelector('b').textContent = n; }); }
  function hubTiles() {
    if (!st()) return;
    const t = st(), nOwn = Object.keys(t.own).filter(id => CARD[id] && !CARD[id].exclusive).length, nAll = D.CARDS.filter(c => !c.exclusive).length;
    const ex = activeExh(), L = ex && D.LEGENDS.find(l => l.id === ex.id), np = openPicks().length;
    // Play tab: exhibition poster + picks waiting, above Spare night
    const play = $id('c3play') || document.querySelector('#hub .htab.hx-main[data-t="play"]');
    if (play) {
      let row = $id('tcPlay'); if (!row) { row = document.createElement('div'); row.id = 'tcPlay'; row.className = 'tc-hub'; }
      const spare = [...play.children].find(e => /Spare night/i.test(e.textContent || '') && e !== row);
      if (spare) play.insertBefore(row, spare); else if (row.parentNode !== play) play.appendChild(row);
      row.innerHTML = `${L ? `<button type="button" class="tc-tile tc-exh" id="tcExhTile"><img src="assets/cards/exh_poster.webp" alt=""><span><small>Exhibition night · ${ex.tries} ${ex.tries === 1 ? 'chance' : 'chances'} left</small><b>${esc(L.name)}</b><em>is coming to ${esc(ex.venue)}</em></span></button>` : ''}
        ${np ? `<button type="button" class="tc-tile tc-picks" id="tcPicksTile"><i class="tc-fan"><img src="assets/cards/back.webp" alt=""><img src="assets/cards/back.webp" alt=""><img src="assets/cards/back.webp" alt=""></i><span><b>${np} card pick${np > 1 ? 's' : ''}</b><small>Ready to open</small></span><i class="tc-chev">›</i></button>` : ''}`;
      row.hidden = !L && !np;
      // incoming trade offers: a tile on the Play tab so mates see them without opening the binder
      if (t.srv && sbOk()) tradeCount().then(n => {
        let tt = $id('tcTradeTile');
        if (!n) { if (tt) tt.remove(); row.hidden = !L && !np; return; }
        if (!tt) { tt = document.createElement('button'); tt.type = 'button'; tt.id = 'tcTradeTile'; tt.className = 'tc-tile tc-trade-tile'; row.appendChild(tt); }
        tt.innerHTML = `<i class="tc-trade-ic">⇄</i><span><b>${n} trade offer${n > 1 ? 's' : ''}</b><small>A mate wants to swap legendaries</small></span><i class="tc-chev">›</i>`;
        tt.onclick = () => trades(); row.hidden = false;
      });
      if (L) $id('tcExhTile').onclick = () => poster(ex, L);
      if (np) $id('tcPicksTile').onclick = () => openPack(openPicks(), () => hubTiles());
    }
    // Career tab: trophy cabinet + collection
    const car = $id('c3season') || play;
    if (car) {
      let row = $id('tcCareer'); if (!row) { row = document.createElement('div'); row.id = 'tcCareer'; row.className = 'tc-hub'; }
      if (row.parentNode !== car) car.insertBefore(row, car.firstChild);
      row.innerHTML = `<button type="button" class="tc-tile tc-cab" id="tcCabTile"><img src="assets/cards/hub_cabinet.webp" alt=""><span><small>Trophy cabinet</small><b>${t.troph.length ? t.troph.length + (t.troph.length === 1 ? ' title' : ' titles') : 'Empty'}</b></span></button>
        <button type="button" class="tc-tile tc-col" id="tcColTile"><i class="tc-fan"><img src="assets/cards/back.webp" alt=""><img src="assets/cards/back.webp" alt=""><img src="assets/cards/back.webp" alt=""></i><span><small>Cards</small><b>${nOwn} / ${nAll}</b></span><em class="tc-pickbadge" hidden><b>0</b> picks</em></button>`;
      $id('tcCabTile').onclick = cabinet; $id('tcColTile').onclick = binder;
    }
    badge();
  }
  // ---------- welcome backfill: returning players get the picks their history would have earned ----------
  function backfill() {
    const t = st(); if (!t || t.bf) return false;
    if (!((save.matches || 0) > 0)) return false; // brand-new players: welcome after their first match, not over the lesson
    t.bf = Date.now(); H.sess = [];
    const cnt = () => openPicks().length + ((t.q && t.q.length) || 0), before = cnt();   // server mode queues instead of rolling
    const got = Object.keys(save.ach || {});
    got.forEach(id => { const a = (typeof ACH !== 'undefined' && ACH.find(x => x.id === id)); award('ach:' + id, 'ach', 'Welcome · ' + (a ? a.n : 'achievement')); });
    const c = career && career(); const wins = (c && c.wins) || 0;
    if (wins) bumpQuiet('wins', wins);
    let n = cnt() - before; let i = 0;
    while (n < 3) { award('welcome:' + i++, 'ach', 'Welcome to the cards'); n++; }
    keep(); H.sess = [];
    return { picks: n, ach: got.length, wins };
  }
  // tiers from past stats: award each reached tier once, quietly (no toast spam)
  function bumpQuiet(stat, n) {
    const t = st(); t.stats[stat] = Math.max(t.stats[stat] || 0, n);
    D.TIERS.filter(x => x.stat === stat).forEach(T => { const have = t.tiers[T.id] || 0; for (let lv = have; lv < 3; lv++) { if (t.stats[stat] >= T.lv[lv]) { t.tiers[T.id] = lv + 1; award('tier:' + T.id + ':' + lv, 'tier', `Welcome · ${T.n} ${D.TIER_NAMES[lv].toLowerCase()}`); } else break; } });
  }
  // EXP-6: the welcome must never sit over a match. It waits (kept in the tc save) until the hub, and a match start closes it.
  function matchOn() { return typeof S !== 'undefined' && !!S && !S.done; }
  function welcomeDone() { const t = st(); if (t && t.welPend) { delete t.welPend; keep(); } }
  function welcome(info) {
    { const t = st(); if (t) { t.welPend = info; keep(); } }
    if (matchOn() || document.querySelector('.tc-sheet.tc-welcome')) return;   // a match is on (or it's already open): show it at the next hub
    try { if (window.TOPS_LDHOLD || (window.TOPS_RESETTING && window.TOPS_RESETTING.launch && Date.now() - window.TOPS_RESETTING.t < 45000 && !(typeof S !== 'undefined' && S))) return; } catch (e) {}   // Q&D P1: a held start comes first; the welcome waits for the next hub (it stays pending in the save)
    try { if (window.TOPS_S4_CARDGATE && !TOPS_S4_CARDGATE()) return; } catch (e) {}   // S4 first run: the card intro waits for three matches (the picks stay in the save)
    const nPk = (info && info.picks | 0) || openPicks().length || 1, sPk = nPk === 1 ? '' : 's';   // a pending welcome saved without its count never prints 'undefined'
    const peek = CARD.littler;
    const el = sheet('tc-welcome', `<div class="tc-wel"><div class="tc-wel-fan"><img src="assets/cards/back.webp" alt=""><img src="assets/cards/back.webp" alt=""><div class="tc-wel-peek"></div></div>
      <div class="tcpk__kicker">New in TOPS</div><h2 class="tc-h">Cards are here</h2>
      <div class="tc-wel-big"><b>${nPk}</b><span>pick${sPk} earned</span></div>
      ${info && info.ach ? `<p>From the ${info.ach} achievement${info.ach > 1 ? 's' : ''} you've already completed.</p>` : ''}
      <ul class="tc-wel-how"><li><b>Keep one of three.</b> Each pick deals three cards. You keep one.</li><li><b>Earn more.</b> 180s, 100+ checkouts and achievements.</li><li><b>Unlock rewards.</b> Many cards unlock kit and celebrations for Player · Loadout.</li><li><b>Find them</b> in Career → Cards.</li></ul>
      <button type="button" class="tcpk__btn tcpk__btn--go" id="tcWelGo">Open ${nPk} pick${sPk}</button><button type="button" class="tcpk__later" id="tcWelLater">Later</button></div>`);
    const pk = TCC.card(peek); pk.classList.add('is-flipped'); el.querySelector('.tc-wel-peek').appendChild(pk);
    save.tcIntro = save.tcIntro || Date.now(); keep(); // #13: the welcome carries the explainer, so no second sheet before the first pick
    el.querySelector('#tcWelGo').onclick = () => { welcomeDone(); el.remove(); H.ready().then(() => openPack(openPicks(), () => hubTiles())); };
    el.querySelector('#tcWelLater').onclick = () => { welcomeDone(); el.remove(); hubTiles(); };
    el.querySelector('.tc-x').addEventListener('click', welcomeDone);
  }
  // tab switches re-run the hub renderers; keep our rows in place
  if (typeof hubTab === 'function') { const _ht = hubTab; window.hubTab = hubTab = function () { const r = _ht.apply(this, arguments); try { hubTiles(); } catch (e) {} return r; }; }
  if (typeof showHub === 'function') {
    const _sh = showHub;
    window.showHub = showHub = function () { walkAbort(); const r = _sh.apply(this, arguments); try { trophyCheck(); exhibitionTick(); const bf = backfill(); hubTiles(); { const t0 = st(); if (bf && t0) { t0.welPend = bf; keep(); } if (t0 && t0.welPend) setTimeout(() => { try { const t = st(); if (t && t.welPend && !matchOn() && !document.querySelector('.tc-sheet.tc-welcome')) welcome(t.welPend); } catch (e) { console.warn('tc welcome', e); } }, 700); }   /* EXP-6: read the pending welcome when the timer fires, so a dismissed one never comes back from an older timer */ } catch (e) { console.warn('tc hub', e); } return r; };
  }
  if (typeof showTitle === 'function') {   // #17: quitting to the title ends a walk-on too
    const _st = showTitle;
    window.showTitle = showTitle = function () { walkAbort(); return _st.apply(this, arguments); };
  }
  // Player tab: collection + loadout + tiers
  if (typeof showPlayer === 'function') {
    const _sp = showPlayer;
    window.showPlayer = showPlayer = function () {
      const r = _sp.apply(this, arguments);
      try {
        const host = $id('plPerks'); if (!host) return r;
        let sec = $id('tcPlayer'); if (!sec) { sec = document.createElement('section'); sec.id = 'tcPlayer'; sec.className = 'tc-psec'; host.parentNode.insertBefore(sec, host); }
        const t = st(), nOwn = Object.keys(t.own).filter(id => CARD[id] && !CARD[id].exclusive).length, nAll = D.CARDS.filter(c => !c.exclusive).length;
        const title = save.look && save.look.title && D.COS[save.look.title];
        sec.innerHTML = `<div class="c3x-sh"><b>Collection and loadout</b><span>${title ? 'Title: ' + esc(title.n) : 'Cards unlock wearables, celebrations and walk-ons'}</span></div>
          <div class="tc-prow"><button type="button" class="tc-pbtn" id="tcPCol"><b>${nOwn}/${nAll}</b><small>Cards</small></button><button type="button" class="tc-pbtn" id="tcPLoad"><b>${Object.keys(t.unl).length}</b><small>Rewards</small></button><button type="button" class="tc-pbtn" id="tcPTier"><b>${Object.values(t.tiers).reduce((a, b) => a + b, 0)}/${D.TIERS.length * 3}</b><small>Tiers</small></button>${openPicks().length ? `<button type="button" class="tc-pbtn go" id="tcPPick"><b>${openPicks().length}</b><small>Open picks</small></button>` : ''}</div>`;
        $id('tcPCol').onclick = binder; $id('tcPLoad').onclick = loadout; $id('tcPTier').onclick = tiersView;
        if ($id('tcPPick')) $id('tcPPick').onclick = () => openPack(openPicks(), () => showPlayer(true));
      } catch (e) { console.warn('tc player', e); }
      return r;
    };
  }

  // ---------- sheets (full-screen panels) ----------
  function sheet(cls, html) {
    const el = document.createElement('div'); el.className = 'tc-sheet ' + (cls || '');
    el.innerHTML = `<div class="tc-sh-in">${html}</div><button type="button" class="tc-x" aria-label="Close">✕</button>`;
    document.body.appendChild(el); el.querySelector('.tc-x').onclick = () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };
    return el;
  }

  // P6 (a11y): a Collection card is a real button for keyboard and screen-reader users (Tab to it, Enter or Space opens it)
  function kbCard(k, label) {
    k.tabIndex = 0; k.setAttribute('role', 'button'); k.setAttribute('aria-label', label);
    /* QA 05:10: open once per press. Enter opens on keydown; Space on keyup (as native buttons do); a held key never repeats */
    k.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault(); if (e.repeat || e.key === ' ') return; openKb(k);
    });
    k.addEventListener('keyup', e => { if (e.key === ' ') { e.preventDefault(); openKb(k); } });
  }
  function openKb(k) {
    if (document.querySelector('.tc-inspect')) return;
    const id = k.dataset.id; k.click();
    const view = [...document.querySelectorAll('.tc-inspect')].pop(); if (!view) return;
    /* keyboard users: focus moves into the card view, Tab stays inside it, Escape closes it.
       getClientRects, not offsetParent: the close button is position:fixed, so its offsetParent is null (QA 05:10) */
    const foc = () => [...view.querySelectorAll('button,[href],[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.getClientRects().length);
    const onKey = ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); if (ev.repeat) return; const x = view.querySelector('.tc-x'); x ? x.click() : view.remove(); return; }
      /* the Enter that opened the view, held down, must not auto-repeat onto ✕ and close it (QA 05:10) */
      if (ev.repeat && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); return; }
      if (ev.key !== 'Tab') return; const f = foc(); if (!f.length) { ev.preventDefault(); return; }
      const i = f.indexOf(document.activeElement);
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && (i === -1 || i === f.length - 1)) { ev.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    const x0 = view.querySelector('.tc-x'); if (x0) x0.focus({ preventScroll: true });
    /* when the view closes, focus goes back to this card; if the binder redrew meanwhile, to the same card in the new grid */
    const mo = new MutationObserver(() => {
      if (view.isConnected) return; mo.disconnect(); document.removeEventListener('keydown', onKey, true);
      const back = k.isConnected ? k : [...document.querySelectorAll('.tc-grid .tc[role=button]')].find(c => c.dataset.id === id);
      if (back) back.focus({ preventScroll: true });
    });
    mo.observe(view.parentNode || document.body, { childList: true });
  }
  // Collection binder
  function binder() {
    const t = st(); let filt = 'all';
    const nO = D.CARDS.filter(c => !c.exclusive && t.own[c.id]).length, nA = D.CARDS.filter(c => !c.exclusive).length;
    const el = sheet('tc-binder', `<div class="tcpk__kicker">Cards · Collection</div><h2 class="tc-h">Your cards</h2><button type="button" class="tc-whatbtn" id="tcWhat"><i>?</i>How cards work</button><div class="tc-prog"><b>${nO} / ${nA}</b><span>Collected</span></div><i class="tc-progbar" style="--p:${nO / nA};display:block"></i>${t.srv ? `<button type="button" class="tc-tradebtn" id="tcTradeBtn"><i>⇄</i><span><b>Trades</b><small>Swap spare legendaries with your mates</small></span><em class="tc-tradebadge" hidden></em><i class="tc-chev">›</i></button>` : ''}<div class="tc-chips" id="tcChips"></div><div class="tc-grid" id="tcGrid"></div><div class="tc-sets" id="tcSets"></div>`);
    { const tb = el.querySelector('#tcTradeBtn'); if (tb) { tb.onclick = () => trades(); tradeCount().then(n => { const b = tb.querySelector('.tc-tradebadge'); if (n) { b.hidden = false; b.textContent = n + ' new'; } }); } }
    el.querySelector('#tcWhat').onclick = () => cardsIntro(null);
    const chips = el.querySelector('#tcChips'), grid = el.querySelector('#tcGrid');
    const sets = D.SETS.filter(s => D.CARDS.some(c => c.set === s.id && (!c.held || t.own[c.id])));
    chips.innerHTML = [['all', 'All']].concat(sets.map(s => [s.id, s.name])).map(([id, n]) => `<button type="button" data-s="${id}" aria-pressed="${id === filt}">${esc(n)}</button>`).join('');
    const draw = () => {
      grid.innerHTML = '';
      D.CARDS.filter(c => filt === 'all' || c.set === filt).filter(c => !c.exclusive || t.own[c.id]).sort((a, b) => (!t.own[a.id]) - (!t.own[b.id]) || a.no - b.no).forEach(c => {
        const n = t.own[c.id] || 0; const k = TCC.card(n ? c : null, true); k.classList.add('is-mini'); if (!n) k.dataset.id = c.id;
        if (n) { k.classList.add('is-flipped'); if (n > 1) { const tg = k.querySelector('.tc__tag'); tg.textContent = c.rarity === 'legendary' ? `×${n} · tradeable` : `×${n}`; tg.className = 'tc__tag is-dupe'; k.classList.add('show-tag'); } k.onclick = () => inspect(c); kbCard(k, `${c.name}, ${c.rarity} card${n > 1 ? `, ${n} owned` : ''}`); }
        else { k.classList.add('is-locked'); k.setAttribute('role', 'img'); k.setAttribute('aria-label', `Card ${c.no}, not collected`); k.insertAdjacentHTML('beforeend', `<span class="tc-lockno" aria-hidden="true">No. ${String(c.no).padStart(3, '0')}<em>Not collected</em></span>`); }
        grid.appendChild(k);
      });
      el.querySelector('#tcSets').innerHTML = `<div class="tcpk__kicker">Sets</div>` + sets.filter(s => !s.exclusive).map(s => {
        const cs = D.CARDS.filter(c => c.set === s.id && !c.exclusive), have = cs.filter(c => t.own[c.id]).length;
        return `<div class="tc-setrow${t.sets[s.id] ? ' done' : ''}"><b>${esc(s.name)}</b><span>${have}/${cs.length}</span><i style="--p:${have / cs.length}"></i><small>${s.reward ? (t.sets[s.id] ? 'Unlocked: ' : 'Complete for: ') + esc(D.COS[s.reward].n) : ''}</small></div>`;
      }).join('');
    };
    chips.querySelectorAll('button').forEach(b => b.onclick = () => { filt = b.dataset.s; chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  }
  // ---------- trades: spare legendaries only, between mates you have played online ----------
  async function mates() {
    const me = NET.user.id, m = {};
    try { const rows = (typeof mpFetch === 'function') ? await mpFetch() : []; (rows || []).forEach(r => (r.players || []).forEach(pl => { const id = String(pl.pid || '').replace(/^u:/, ''); if (/^[0-9a-f-]{36}$/.test(id) && id !== me && !m[id]) m[id] = pl.name || 'Mate'; })); } catch (e) {}
    return m;
  }
  const TC_ = { n: 0, at: 0, p: null };
  async function tradeCount(fresh) {
    if (!sbOk()) return 0;
    if (!fresh && Date.now() - TC_.at < 30000) return TC_.n;
    if (TC_.p) return TC_.p;
    TC_.p = rpc('tc_my_trades').then(l => { TC_.n = (l || []).filter(x => x.open && x.dir === 'in').length; TC_.at = Date.now(); return TC_.n; }).catch(() => TC_.n).finally(() => { TC_.p = null; });
    return TC_.p;
  }
  function miniCard(id, extra) {
    const c = CARD[id]; const w = document.createElement('button'); w.type = 'button'; w.className = 'tc-tcard' + (extra ? ' ' + extra : '');
    if (c) { const k = TCC.card(c, true); k.classList.add('is-flipped', 'is-mini'); w.appendChild(k); w.insertAdjacentHTML('beforeend', `<small>${esc(c.name)}</small>`); }
    return w;
  }
  async function trades() {
    const el = sheet('tc-trades', `<div class="tcpk__kicker">Collection</div><h2 class="tc-h">Trades</h2><p class="tc-dim">Spare legendary copies can be swapped with mates you've played online. You always keep one of each. Offers last 48 hours.</p><div id="tcTrBody"><p class="tc-dim">Loading…</p></div>`);
    const body = el.querySelector('#tcTrBody');
    if (!sbOk()) { body.innerHTML = '<p class="tc-dim">Sign in to trade.</p>'; return; }
    let names = {}, list = [], board = {}, sel = { mate: null, want: null, give: null }, err = '';
    const nm = id => names[id] || 'A mate';
    const load = async () => {
      try {
        names = await mates();
        [list, board] = await Promise.all([rpc('tc_my_trades'), rpc('tc_trade_board', { p_users: Object.keys(names) })]);
        err = '';
      } catch (e) { err = 'Could not reach the card server. Try again in a moment.'; }
      draw();
    };
    const act = async (fn, args, okMsg) => {
      try { const r = await rpc(fn, args); if (okMsg) toast('Trades', okMsg(r), '', 'legendary'); sel = { mate: null, want: null, give: null }; TC_.at = 0; await srvSync(); }
      catch (e) { toast('Trades', 'That didn\'t go through', String((e && e.message) || e).replace(/^.*?:\s*/, ''), 'common'); }
      await load();
    };
    const draw = () => {
      body.innerHTML = err ? `<p class="tc-dim">${esc(err)}</p>` : '';
      if (err) return;
      const me = NET.user.id, mine = board[me] || [];
      const open = list.filter(x => x.open), done = list.filter(x => !x.open).slice(0, 5);
      // offers
      const sec = (title, html) => `<div class="tcpk__kicker tc-trk">${title}</div>${html}`;
      let h = '';
      if (open.length) h += sec('Offers', open.map(x => `<div class="tc-offer" data-id="${x.id}"><div class="tc-off-h"><b>${x.dir === 'in' ? esc(nm(x.other)) + ' wants to swap' : 'You offered ' + esc(nm(x.other))}</b><small>${Math.max(1, Math.round((new Date(x.expires_at) - Date.now()) / 36e5))}h left</small></div><div class="tc-off-cards"><span class="tc-off-side" data-side="${x.dir === 'in' ? 'get' : 'give'}"><small>You give</small></span><i class="tc-off-arrow">→</i><span class="tc-off-side is-get" data-side="${x.dir === 'in' ? 'give' : 'get'}"><small>You get</small></span></div><div class="tc-off-act">${x.dir === 'in' ? '<button type="button" class="tcpk__btn tcpk__btn--go" data-a="accept">Accept</button><button type="button" class="tcpk__later" data-a="decline">Decline</button>' : '<button type="button" class="tcpk__later" data-a="cancel">Cancel offer</button>'}</div></div>`).join(''));
      // your spares
      h += sec('Your spares', mine.length ? `<div class="tc-trrow" id="tcMine"></div>` : `<p class="tc-dim">No spare legendaries yet. A second copy of any legendary shows up here.</p>`);
      // mates
      const ids = Object.keys(names);
      h += sec('Mates', ids.length ? ids.map(id => `<div class="tc-mate" data-u="${id}"><b>${esc(names[id])}</b>${(board[id] || []).length ? `<div class="tc-trrow"></div>` : '<small class="tc-dim">No spares to trade</small>'}</div>`).join('') : '<p class="tc-dim">Play a mate online and they show up here.</p>');
      if (done.length) h += sec('Recent', done.map(x => `<div class="tc-done"><span>${x.dir === 'in' ? esc(nm(x.other)) : 'You → ' + esc(nm(x.other))}</span><b>${esc(x.status)}</b></div>`).join(''));
      h += `<div class="tc-compose" id="tcCompose" hidden></div>`;
      body.innerHTML = h;
      // fill cards
      open.forEach(x => { const o = body.querySelector(`.tc-offer[data-id="${x.id}"]`); ['give', 'get'].forEach(side => { const box = o.querySelector(`[data-side="${side}"]`); (x[side] || []).forEach(id => box.appendChild(miniCard(id))); if (!(x[side] || []).length) box.insertAdjacentHTML('beforeend', '<em class="tc-dim">Nothing (a gift)</em>'); }); o.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { b.disabled = true; act('tc_trade_respond', { p_trade: x.id, p_action: b.dataset.a }, r => r === 'accepted' ? 'Swap done' : r === 'decline' ? 'Offer declined' : r === 'cancel' ? 'Offer cancelled' : 'Offer ' + r); }); });
      const mrow = body.querySelector('#tcMine');
      if (mrow) mine.forEach(it => { const b = miniCard(it.c, sel.give === it.i ? 'is-sel' : ''); b.onclick = () => { sel.give = sel.give === it.i ? null : it.i; draw(); }; mrow.appendChild(b); });
      ids.forEach(id => { const row = body.querySelector(`.tc-mate[data-u="${id}"] .tc-trrow`); if (!row) return; (board[id] || []).forEach(it => { const b = miniCard(it.c, sel.want === it.i ? 'is-sel' : ''); b.onclick = () => { if (sel.want === it.i) { sel.want = null; sel.mate = null; } else { sel.want = it.i; sel.mate = id; } draw(); }; row.appendChild(b); }); });
      // compose bar
      const cp = body.querySelector('#tcCompose'), gv = mine.find(x => x.i === sel.give), wn = sel.mate && (board[sel.mate] || []).find(x => x.i === sel.want);
      if (gv || wn) {
        cp.hidden = false;
        cp.innerHTML = `<div class="tc-cp-side"><i class="tc-cp-th" data-c="${gv ? gv.c : ''}"></i><span><small>You give</small><b>${gv ? esc(CARD[gv.c].name) : 'Pick a spare'}</b></span></div><i class="tc-cp-arrow">→</i><div class="tc-cp-side"><i class="tc-cp-th" data-c="${wn ? wn.c : ''}"></i><span><small>${wn ? 'From ' + esc(nm(sel.mate).split(' ')[0]) : 'You get'}</small><b>${wn ? esc(CARD[wn.c].name) : "Pick a mate's card"}</b></span></div><button type="button" class="tcpk__btn tcpk__btn--go" id="tcSend" ${gv && wn ? '' : 'disabled'}>Propose trade</button>`;
        cp.querySelectorAll('.tc-cp-th').forEach(th => { const c = CARD[th.dataset.c]; if (c) { const k = TCC.card(c); k.classList.add('is-flipped', 'is-mini'); th.appendChild(k); } });
        const sd = cp.querySelector('#tcSend'); if (gv && wn) sd.onclick = () => { sd.disabled = true; act('tc_trade_offer', { p_to: sel.mate, p_give: [gv.i], p_get: [wn.i] }, () => 'Offer sent to ' + nm(sel.mate)); };
      }
    };
    load();
  }
  function inspect(c) {
    const cs = c.cosmetic && D.COS[c.cosmetic];
    const el = sheet('tc-inspect', `<div class="tc-big"></div><div class="tc-info"><div class="tcpk__kicker">${esc(c.setName)}</div><h2 class="tc-h">${esc(c.name)}</h2><p>${c.rarity[0].toUpperCase() + c.rarity.slice(1)} · owned ×${ownedN(c.id)}</p>${cs ? `<div class="tc-rew"><small>Reward</small>${window.TOPS_CARD ? TOPS_CARD.reward(c.cosmetic) : ''}<b>${esc(cs.n)}</b>${unlocked(c.cosmetic) ? `<button type="button" class="tcpk__btn tcpk__btn--go" id="tcEq">${isEquipped(c.cosmetic) ? 'Equipped' : 'Equip'}</button>` : ''}${cs.kind === 'cel' ? '<button type="button" class="tcpk__btn" id="tcTry">Preview</button>' : ''}</div>` : '<p class="tc-dim">Collection card. Completes the set.</p>'}${c.rarity === 'legendary' && ownedN(c.id) > 1 ? '<p class="tc-dim">Spare legendary: swap it with a mate from Collection · Trades.</p>' : ''}</div>`);
    const k = TCC.card(c); k.classList.add('is-flipped'); k.dataset.inspect = '1'; el.querySelector('.tc-big').appendChild(k);
    if (c.rarity === 'legendary') setTimeout(() => k.classList.add('do-sweep'), 250);
    const eq = el.querySelector('#tcEq'); if (eq) eq.onclick = () => { equip(c.cosmetic); eq.textContent = 'Equipped'; };
    const tr = el.querySelector('#tcTry'); if (tr) tr.onclick = () => FX.run(c.cosmetic, save.name);
  }
  // Loadout
  function isEquipped(cos) { const s = D.COS[cos]; if (!s) return false; const L = save.look || {}; return s.kind === 'wear' ? (L.wear || {})[s.slot] === cos : s.kind === 'cel' ? (L.cel || {})[s.slot] === cos : s.kind === 'title' ? L.title === cos : (L.tkit || {})[s.slot] === cos; }
  function equip(cos, off) {
    const s = D.COS[cos]; if (!s) return; const L = save.look || (save.look = {});
    if (s.kind === 'wear') { L.wear = L.wear || {}; if (off) delete L.wear[s.slot]; else { L.wear[s.slot] = cos; if (s.slot === 'hat') L.cap = 0; } }
    else if (s.kind === 'cel') { L.cel = L.cel || {}; if (off) delete L.cel[s.slot]; else L.cel[s.slot] = cos; }
    else if (s.kind === 'title') { L.title = off ? null : cos; }
    else { L.tkit = (L.tkit && typeof L.tkit === 'object') ? L.tkit : {}; if (off) delete L.tkit[s.slot]; else L.tkit[s.slot] = cos; if (s.flight && !off) { save.flight = s.flight; save.flightCustom = true; } else if (s.flight && off && save.flight === s.flight) save.flightCustom = false; }
    keep(); try { V.setPlayerLook(save.look, save.flight, save.name, career() ? career().tier : 0); if (document.body.classList.contains('tc-preview')) V.preview(true); } catch (e) {}
  }
  // QA-B1: true when an equipped reward's flight colour is the current flight (covers saves from before the fix)
  window.TOPS_flightReward = () => { try { const tk = (save.look && save.look.tkit) || {}; return Object.values(tk).some(c => D.COS[c] && D.COS[c].flight && D.COS[c].flight === save.flight); } catch (e) { return false; } };
  function slotOf(slot) { const L = save.look || {}; return (L.wear || {})[slot] || (L.cel || {})[slot] || (L.tkit || {})[slot] || (slot === 'title' ? L.title : null); }
  // source card for a cosmetic (for thumbnails and "how to unlock")
  function srcOf(cos) {
    const c = D.CARDS.find(x => x.cosmetic === cos); if (c) return { card: c, how: `${c.name} card · ${c.rarity}` };
    const set = D.SETS.find(x => x.reward === cos); if (set) return { card: D.CARDS.find(x => x.set === set.id), how: `Complete ${set.name}` };
    const L = D.LEGENDS.find(x => x.cos === cos); if (L) return { card: CARD[L.card], how: `Beat ${L.name} at an exhibition` };
    return { card: null, how: 'Special reward' };
  }
  function loadout() {
    const t = st();
    document.body.classList.add('tc-preview'); try { V.idle(false); try { sceneBg('creator'); } catch (e) {} V.preview(true); V.setPlayerLook(save.look, save.flight, save.name, career() ? career().tier : 0); } catch (e) {}
    const el = sheet('tc-load', `<div class="tc-load-stage"><div class="tcpk__kicker">Loadout</div><b class="tc-load-name">${esc(save.name || 'You')}</b><span class="tc-load-title" id="tcLTitle"></span></div><div class="tc-load-list" id="tcSlots"></div>`);
    const x = el.querySelector('.tc-x'); const close0 = x.onclick; x.onclick = () => { document.body.classList.remove('tc-preview'); try { V.preview(false); try { sceneBg('hub'); } catch (e) {} V.idle(true); } catch (e) {} close0(); };
    const draw = () => {
      const tl = save.look && save.look.title && D.COS[save.look.title]; el.querySelector('#tcLTitle').textContent = tl ? tl.n : '';
      el.querySelector('#tcSlots').innerHTML = D.SLOTS.map(([slot, nm]) => {
        const cur = slotOf(slot), opts = Object.entries(D.COS).filter(([, c]) => c.slot === slot), have = opts.filter(([id]) => t.unl[id]).length;
        const sc = cur && srcOf(cur).card;
        return `<button type="button" class="tc-lrow" data-slot="${slot}"><i class="tc-lthumb">${sc ? `<img src="${sc.art}" alt="">` : ''}</i><span><small>${nm}</small><b class="${cur ? '' : 'tc-none'}">${cur ? esc(D.COS[cur].n) : 'Not equipped'}</b></span><em>${have}/${opts.length}</em><i class="tc-chev">›</i></button>`;
      }).join('');
      el.querySelectorAll('.tc-lrow').forEach(b => b.onclick = () => pickSlot(b.dataset.slot, draw));
    };
    draw();
  }
  function pickSlot(slot, after) {
    const t = st(), nm = (D.SLOTS.find(s => s[0] === slot) || [])[1], cur = slotOf(slot);
    const opts = Object.entries(D.COS).filter(([, c]) => c.slot === slot);
    const bs = document.createElement('div'); bs.className = 'tc-bsheet';
    bs.innerHTML = `<div class="tc-bs-in"><i class="tc-bs-grab"></i><div class="tc-bs-h"><b>${esc(nm)}</b><button type="button" class="tc-bs-x">Done</button></div>
      <button type="button" class="tc-opt${cur ? '' : ' on'}" data-id=""><i class="tc-othumb none"></i><span><b>None</b></span></button>
      ${opts.map(([id, c]) => { const s0 = srcOf(id), on = t.unl[id]; return `<button type="button" class="tc-opt${cur === id ? ' on' : ''}${on ? '' : ' locked'}" data-id="${id}" ${on ? '' : 'disabled'}><i class="tc-othumb">${s0.card ? `<img src="${s0.card.art}" alt="">` : ''}</i><span><b>${esc(c.n)}</b><small>${on ? (c.kind === 'cel' ? 'Tap to preview' : 'Unlocked') : 'Locked · ' + esc(s0.how)}</small></span>${on && cur === id ? '<em>Equipped</em>' : ''}</button>`; }).join('')}</div>`;
    document.body.appendChild(bs); requestAnimationFrame(() => bs.classList.add('in'));
    const shut = () => { bs.classList.remove('in'); setTimeout(() => bs.remove(), 220); after && after(); };
    bs.querySelector('.tc-bs-x').onclick = shut; bs.addEventListener('click', e => { if (e.target === bs) shut(); });
    bs.querySelectorAll('.tc-opt').forEach(b => b.onclick = () => {
      const c0 = slotOf(slot); if (c0) equip(c0, true); const id = b.dataset.id; if (id) { equip(id); if (D.COS[id].kind === 'cel') FX.run(id, save.name); }
      bs.querySelectorAll('.tc-opt').forEach(o => { o.classList.toggle('on', o === b); const em = o.querySelector('em'); if (em) em.remove(); });
      if (id) b.insertAdjacentHTML('beforeend', '<em>Equipped</em>');
    });
  }
  function tiersView() {
    const t = st(), mats = ['bronze', 'silver', 'gold'];
    sheet('tc-tiers', `<div class="tcpk__kicker">Achievements</div><h2 class="tc-h">Tiers</h2><p class="tc-dim">Bronze, silver and gold. Every tier earns a card pick.</p>` + D.TIERS.map(T => {
      const lv = t.tiers[T.id] || 0, n = t.stats[T.stat] || 0, nxt = T.lv[Math.min(2, lv)], done = lv >= 3;
      return `<div class="tc-trow${done ? ' done' : ''}"><div class="tc-meds">${[0, 1, 2].map(i => `<i class="tc-medal tc-${mats[i]}${i < lv ? '' : ' off'}${i === lv ? ' next' : ''}"><b>${['I', 'II', 'III'][i]}</b></i>`).join('')}</div><div><b>${esc(T.n)}</b><span>${done ? 'All three tiers · ' + n : `Next: ${D.TIER_NAMES[lv]} · ${esc(T.d(nxt))}`}</span><i class="tc-bar" style="--p:${done ? 1 : Math.min(1, n / nxt)}"></i><em>${done ? '' : `${n} / ${nxt}`}</em></div></div>`;
    }).join(''));
  }

  // ---------- wearables (called from faceKit inside the 3D viewer) ----------
  window.TOPS_WEAR = function (T, B, L, hd, headH, fig) {
    const W = L && L.wear; if (!W || !B.Head) return;
    const bx = hd ? { x0: hd.min[0], x1: hd.max[0], y0: hd.min[1], y1: hd.max[1], z0: hd.min[2], z1: hd.max[2] } : { x0: -.09, x1: .09, y0: -.02, y1: headH, z0: -.1, z1: .12 };
    const w = bx.x1 - bx.x0, h = bx.y1 - bx.y0, sc = w / .18, eyeY = bx.y0 + h * .47, front = bx.z1;
    const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {}));
    const add = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); B.Head.add(o); };
    if (W.face === 'wear_eyepatch') {
      const g = new T.Group(), blk = M(0x0b0b0b, { roughness: .6 });
      const patch = new T.Mesh(new T.SphereGeometry(.024, 18, 10, 0, Math.PI * 2, 0, Math.PI * .32), blk); patch.rotation.x = Math.PI / 2; patch.position.set(.032, 0, -.012); patch.scale.set(.9, .78, .9); g.add(patch);
      g.position.set(0, eyeY, front - .022); g.scale.setScalar(sc); add(g);
      // strap: a band round the skull, rising from the patch over the far temple
      const cz = (bx.z0 + bx.z1) / 2, rx = w * .53, rz = (bx.z1 - bx.z0) * .52;
      const band = new T.Mesh(new T.TorusGeometry(1, .012, 6, 56), blk); band.rotation.x = Math.PI / 2; band.scale.set(rx, rz, 1);
      const tilt = new T.Group(); tilt.add(band); tilt.rotation.set(-.18, 0, .32); tilt.position.set(0, eyeY + h * .06, cz); add(tilt);
    }
    if (W.face === 'wear_aviators') {
      const g = new T.Group(), gold = M(0xC49A52, { metalness: .9, roughness: .25 }), lens = new T.MeshStandardMaterial({ color: 0x1a1208, metalness: .6, roughness: .08, transparent: true, opacity: .88 });
      [-1, 1].forEach(sx => { const l = new T.Mesh(new T.CircleGeometry(.021, 20), lens); l.scale.set(1, 1.12, 1); l.position.set(sx * .031, -.004, .002); g.add(l);
        const rim = new T.Mesh(new T.TorusGeometry(.021, .0016, 6, 24), gold); rim.scale.set(1, 1.12, 1); rim.position.copy(l.position); g.add(rim);
        const arm = new T.Mesh(new T.BoxGeometry(.0018, .0018, .1), gold); arm.position.set(sx * .054, .004, -.05); g.add(arm); });
      const br = new T.Mesh(new T.BoxGeometry(.024, .002, .002), gold); br.position.y = .012; g.add(br);
      g.position.set(0, eyeY, front - .026); g.scale.setScalar(sc); add(g);
    }
    if (W.mouth === 'wear_ciggie') {
      const g = new T.Group();
      const body = new T.Mesh(new T.CylinderGeometry(.0042, .0042, .055, 10), M(0xf3efe6, { roughness: .9 })); body.rotation.x = Math.PI / 2; g.add(body);
      const filt = new T.Mesh(new T.CylinderGeometry(.0044, .0044, .016, 10), M(0xc98a3d)); filt.rotation.x = body.rotation.x; filt.position.set(0, .003, -.02); g.add(filt);
      const tip = new T.Mesh(new T.CylinderGeometry(.0043, .0043, .004, 10), new T.MeshBasicMaterial({ color: 0xff6a1a })); tip.rotation.x = body.rotation.x; tip.position.set(0, -.007, .028); g.add(tip);
      // Season 4 (doc 105: Kev's smoke back): a thin smoke curl rising off the lit tip. Looks only; one transparent tube, no particles.
      if (window.TOPS_S4FLAG) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector3(.004 * Math.sin(t * 7), t * .07, .028 + .003 * Math.cos(t * 5))); }
        const smoke = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .0012, 5, false), new T.MeshBasicMaterial({ color: 0xd9dcdf, transparent: true, opacity: .32, depthWrite: false }));
        smoke.position.set(0, -.007, 0); smoke.name = 'ciggieSmoke'; g.add(smoke); }
      g.rotation.set(.5, .55, 0); g.position.set(.018, bx.y0 + h * .15, front - .004); g.scale.setScalar(sc); add(g);
    }
    if (W.hat === 'wear_flatcap') {
      // hide hair that would poke through the crown (the model's own hair, and attached styles that sit high on the head)
      fig && fig.traverse(o => { if (o.isMesh && /Hair/i.test(o.name) && !/Eyelash|Brow/i.test(o.name)) o.visible = false; });
      B.Head.children.forEach(o => { if (!o.isMesh || !o.geometry) return; o.geometry.computeBoundingBox(); const top = o.geometry.boundingBox.max.y * o.scale.y + o.position.y, bot = o.geometry.boundingBox.min.y * o.scale.y + o.position.y; if (top > bx.y0 + h * .8 && bot > bx.y0 + h * .35) o.visible = false; });
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'); cx.fillStyle = '#3d3329'; cx.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 8) { cx.fillStyle = (x / 8 + y / 4) % 2 ? 'rgba(160,140,110,.28)' : 'rgba(0,0,0,.25)'; cx.fillRect(x + ((y / 4) % 2 ? 4 : 0), y, 4, 2); }
      const tt = new T.CanvasTexture(cv); tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(5, 3);
      const tw = new T.MeshStandardMaterial({ map: tt, color: 0xffffff, roughness: .98 });
      const g = new T.Group();
      const crown = new T.Mesh(new T.SphereGeometry(.1, 32, 14, 0, Math.PI * 2, 0, Math.PI * .5), tw); crown.scale.set(1.1, .6, 1.2); crown.position.z = .008; crown.rotation.x = .12; g.add(crown);
      const band = new T.Mesh(new T.CylinderGeometry(.11, .112, .03, 32, 1, true), tw); band.scale.set(1, 1, 1.1); band.position.y = -.01; g.add(band);
      const peak = new T.Mesh(new T.CylinderGeometry(.09, .09, .008, 28, 1, false, -Math.PI / 2, Math.PI), tw); peak.scale.set(1, 1, .62); peak.position.set(0, -.016, .1); peak.rotation.x = .16; g.add(peak);
      const btn = new T.Mesh(new T.SphereGeometry(.009, 10, 6), tw); btn.position.set(0, .058, .01); g.add(btn);
      g.position.set(0, bx.y1 - h * .33 + .006, (bx.z0 + bx.z1) / 2 + .006); g.rotation.x = -.06; g.scale.setScalar(sc); add(g);
    }
    if (W.hair === 'wear_mullet') { try { wearMullet(T, B, L, bx, fig); } catch (e) { console.warn('wear mullet', e); } }
    if (W.shoulder === 'wear_towel') { try { wearTowel(T, B, fig); } catch (e) { console.warn('wear towel', e); } }
  };

  // ---- wearable helpers: sample the skinned body so cloth and hair sit on each model's own shape ----
  // CPU-skins the figure (same maths as the shader, quantised attributes included) and returns the vertices
  // weighted mostly to the `want` bones, in `space` (a bone) coordinates. Runs once when the look is built.
  // CPU-skinned points are the same for every rebuild of a model (each figure is a fresh clone of the same rig and shares
  // its geometry), so they're cached per geometry: a phone profile spent ~50 ms per call when the opponent swap rebuilt
  // figures mid-match (QA 05:13). The WeakMap lets a model's entry go when its geometry does.
  const SKIN_CACHE = new WeakMap();
  function skinPts(T, fig, space, want, minW, skipMesh) {
    let g0 = null; fig.traverse(o => { if (!g0 && o.isSkinnedMesh && o.geometry) g0 = o.geometry; });
    const key = want.source + '|' + minW + '|' + (skipMesh ? 1 : 0) + '|' + (space.name || '');
    const hit = g0 && SKIN_CACHE.get(g0); if (hit && hit[key]) return hit[key].slice();
    const out = skinPts0(T, fig, space, want, minW, skipMesh);
    if (g0) { const m = hit || {}; m[key] = out.slice(); if (!hit) SKIN_CACHE.set(g0, m); }
    return out;
  }
  function skinPts0(T, fig, space, want, minW, skipMesh) {
    fig.updateWorldMatrix(true, true);
    const inv = new T.Matrix4().copy(space.matrixWorld).invert(), out = [], v = new T.Vector3(), acc = new T.Vector3(), tmp = new T.Vector3();
    const rd = (at, i, k) => { const A = at.isInterleavedBufferAttribute ? at.data.array : at.array; let x = at.isInterleavedBufferAttribute ? A[i * at.data.stride + at.offset + k] : A[i * at.itemSize + k];
      if (at.normalized) x = A instanceof Int16Array ? Math.max(x / 32767, -1) : A instanceof Uint16Array ? x / 65535 : A instanceof Int8Array ? Math.max(x / 127, -1) : A instanceof Uint8Array ? x / 255 : x; return x; };
    fig.traverse(o => {
      if (!o.isSkinnedMesh || /Hair|Eye|Lash|Teeth|Tongue|Brow/i.test(o.name) || (skipMesh && skipMesh(o))) return;
      const g = o.geometry, P = g.attributes.position, J = g.attributes.skinIndex, Wt = g.attributes.skinWeight, sk = o.skeleton; if (!P || !J || !Wt || !sk) return;
      const ok = sk.bones.map(bn => want.test(bn.name)), bm = sk.bones.map((bn, i) => new T.Matrix4().multiplyMatrices(bn.matrixWorld, sk.boneInverses[i]));
      const toS = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld).multiply(o.bindMatrixInverse);
      for (let i = 0; i < P.count; i++) {
        let w = 0, tw = 0; for (let k = 0; k < 4; k++) { const wk = rd(Wt, i, k); tw += wk; if (ok[rd(J, i, k)]) w += wk; }
        if (!tw || w / tw < minW) continue;
        v.set(rd(P, i, 0), rd(P, i, 1), rd(P, i, 2)).applyMatrix4(o.bindMatrix); acc.set(0, 0, 0);
        for (let k = 0; k < 4; k++) { const wk = rd(Wt, i, k); if (wk) acc.add(tmp.copy(v).applyMatrix4(bm[rd(J, i, k)]).multiplyScalar(wk)); }
        acc.multiplyScalar(1 / tw).applyMatrix4(toS); out.push(acc.x, acc.y, acc.z);
      }
    });
    return out;
  }
  const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  // Shazza's tea towel: a folded cotton towel draped over the left shoulder. Each lengthwise column is wrapped
  // round that slice of the shoulder (front, over the trapezius, down the back), hangs straight off the chest and
  // shoulder blade, then gets soft folds, a little flare at the hems, and a back face so it reads as cloth.
  function wearTowel(T, B, fig) {
    const par = B.Spine2 || B.Spine1; if (!par) return;
    const P = skinPts(T, fig, par, /_(Spine1|Spine2|Neck|LeftShoulder)$/, .55);
    const lp = n => B[n] && par.worldToLocal(B[n].getWorldPosition(new T.Vector3()));
    const la = lp('LeftArm') || new T.Vector3(.17, .15, 0), nk = lp('Neck') || new T.Vector3(0, .17, 0);
    const side = Math.sign(la.x - nk.x) || 1, d = Math.abs(la.x - nk.x);
    const TW = Math.min(.13, d * .7), xc = nk.x + side * d * .52, LF = .27, LB = .33, GAP = .013;
    const NU = 9, NV = 56, cy = la.y - .02;
    const cols = [];
    for (let iu = 0; iu < NU; iu++) {
      const u = iu / (NU - 1) - .5, x = xc + side * u * TW;
      let sl = []; for (let hw = .012; hw < .05 && sl.length < 60; hw += .008) { sl = []; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - x) < hw) sl.push(P[i + 1], P[i + 2]); }
      let zs = 0, zn = 0; for (let i = 0; i < sl.length; i += 2) if (Math.abs(sl[i] - cy) < .04) { zs += sl[i + 1]; zn++; }
      const cz = zn ? zs / zn : 0;
      // radial profile round (cy, cz): 0 = straight forward, PI/2 = up, PI = straight back
      const NB = 30, rb = new Array(NB + 1).fill(0);
      for (let i = 0; i < sl.length; i += 2) { const dy = sl[i] - cy, dz = sl[i + 1] - cz; let th = Math.atan2(dy, dz); if (th < -Math.PI / 2) th += Math.PI * 2; if (th < -.15 || th > Math.PI + .15) continue; const b = Math.max(0, Math.min(NB, Math.round(th / Math.PI * NB))); rb[b] = Math.max(rb[b], Math.hypot(dy, dz)); }
      for (let b = 0; b <= NB; b++) if (!rb[b]) { let l = b, r = b; while (l > 0 && !rb[l]) l--; while (r < NB && !rb[r]) r++; rb[b] = rb[l] && rb[r] ? (rb[l] + rb[r]) / 2 : rb[l] || rb[r] || .08; }
      const rd = rb.map((_, b) => Math.max(rb[Math.max(0, b - 1)], rb[b], rb[Math.min(NB, b + 1)])), rs = rd.map((_, b) => (rd[Math.max(0, b - 1)] + rd[b] * 2 + rd[Math.min(NB, b + 1)]) / 4);
      // surface depth bands for the hanging parts
      const zF = y => { let m = -1e9; for (let i = 0; i < sl.length; i += 2) if (Math.abs(sl[i] - y) < .012 && sl[i + 1] > cz) m = Math.max(m, sl[i + 1]); return m; };
      const zB = y => { let m = 1e9; for (let i = 0; i < sl.length; i += 2) if (Math.abs(sl[i] - y) < .012 && sl[i + 1] < cz) m = Math.min(m, sl[i + 1]); return m; };
      const pl = [];
      let z = cz + rs[0] + GAP; const fr = []; for (let y = cy - .01; y > cy - .42; y -= .01) { const s = zF(y); if (s > -1e8) z = Math.max(z, s + GAP); fr.push([y, z]); }
      fr.reverse().forEach(p => pl.push(p));
      for (let b = 0; b <= NB; b++) { const th = b / NB * Math.PI, r = rs[b] + GAP; pl.push([cy + Math.sin(th) * r, cz + Math.cos(th) * r, b === NB / 2]); }
      z = cz - rs[NB] - GAP; for (let y = cy - .01; y > cy - .5; y -= .01) { const s = zB(y); if (s < 1e8) z = Math.min(z, s - GAP); pl.push([y, z]); }
      const L = [0]; for (let i = 1; i < pl.length; i++) L.push(L[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]));
      const s0 = L[pl.findIndex(p => p[2])];
      const at = s => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); const a = pl[i - 1], b = pl[i]; const ty = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(ty, tz) || 1;
        return { y: a[0] + ty * t, z: a[1] + tz * t, ny: -tz / tl, nz: ty / tl }; };
      cols.push({ u, x, at, s0, cy, cz });
    }
    // sample every column, then smooth across the width so neighbouring slices of the body don't make it ragged
    const G = cols.map(C => { const r = []; for (let iv = 0; iv < NV; iv++) { const f = iv / (NV - 1), s = C.s0 - LF + f * (LF + LB), p = C.at(s); r.push([p.y, p.z, s]); } return r; });
    for (let pass = 0; pass < 4; pass++) for (let iv = 0; iv < NV; iv++) { const row = G.map(c => c[iv].slice()); for (let iu = 0; iu < NU; iu++) { const a = row[Math.max(0, iu - 1)], b = row[iu], e = row[Math.min(NU - 1, iu + 1)]; G[iu][iv][0] = (a[0] + 2 * b[0] + e[0]) / 4; G[iu][iv][1] = (a[1] + 2 * b[1] + e[1]) / 4; } }
    for (let pass = 0; pass < 2; pass++) G.forEach(c => { const o = c.map(q => q.slice()); for (let iv = 1; iv < NV - 1; iv++) { c[iv][0] = (o[iv - 1][0] + 2 * o[iv][0] + o[iv + 1][0]) / 4; c[iv][1] = (o[iv - 1][1] + 2 * o[iv][1] + o[iv + 1][1]) / 4; } });
    // build outer + inner (back face) + hem walls
    const NUV = NU * NV, pos = new Float32Array(NUV * 3 * 2), uv = new Float32Array(NUV * 2 * 2);
    const ph = hsh(TW, d) * 6, cyM = cols[NU >> 1].cy, czM = cols[NU >> 1].cz;
    for (let iu = 0; iu < NU; iu++) {
      const C = cols[iu], c = G[iu];
      for (let iv = 0; iv < NV; iv++) {
        const f = iv / (NV - 1), s = c[iv][2], a = c[Math.max(0, iv - 1)], b = c[Math.min(NV - 1, iv + 1)];
        let ty = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(ty, tz) || 1; let ny = -tz / tl, nz = ty / tl;
        if (ny * (c[iv][0] - cyM) + nz * (c[iv][1] - czM) < 0) { ny = -ny; nz = -nz; }
        const p = { y: c[iv][0], z: c[iv][1] };
        const hang = Math.max(0, Math.abs(s - C.s0) - .06) / (s < C.s0 ? LF - .06 : LB - .06);  // 0 on the shoulder, 1 at a hem
        const fold = (.003 + .013 * hang) * (.5 + .5 * Math.sin(C.u * 9.5 + ph + s * 6)) + .006 * hang * (.5 + .5 * Math.sin(C.u * 19 - s * 9 + ph * 2)) + .011 * hang * hang + .008 * hang * hang * (C.u - .5) * (s > 0 ? 1.4 : -.6);   // Art: deeper, uneven folds and a slight twist, so it reads thrown on rather than laid
        const x = nkx(C.x, C.u, hang), i3 = (iu * NV + iv) * 3;
        pos[i3] = x; pos[i3 + 1] = p.y + ny * fold; pos[i3 + 2] = p.z + nz * fold;
        const j3 = i3 + NUV * 3; pos[j3] = x; pos[j3 + 1] = p.y + ny * (fold - .004); pos[j3 + 2] = p.z + nz * (fold - .004);
        const i2 = (iu * NV + iv) * 2; uv[i2] = iu / (NU - 1); uv[i2 + 1] = f; uv[i2 + NUV * 2] = iu / (NU - 1); uv[i2 + 1 + NUV * 2] = f;
      }
    }
    function nkx(x, u, hang) { return x + side * u * TW * .16 * hang + side * .012 * hang * hang; }
    const idxO = [], idxI = [];
    for (let iu = 0; iu < NU - 1; iu++) for (let iv = 0; iv < NV - 1; iv++) {
      const a = iu * NV + iv, b = a + NV, c = b + 1, e = a + 1;
      idxO.push(a, b, e, b, c, e); idxI.push(a + NUV, e + NUV, b + NUV, b + NUV, e + NUV, c + NUV);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(idxO.concat(idxI)); geo.addGroup(0, idxO.length, 0); geo.addGroup(idxO.length, idxI.length, 1); geo.computeVertexNormals();
    // make the outer face point away from the body
    { const n = geo.attributes.normal, mid = Math.floor(NU / 2) * NV + Math.floor(NV * LF / (LF + LB)); const C = cols[Math.floor(NU / 2)]; const oy = pos[mid * 3 + 1] - C.cy, oz = pos[mid * 3 + 2] - C.cz;
      if (n.getY(mid) * oy + n.getZ(mid) * oz < 0) { const I = geo.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } geo.index.needsUpdate = true; geo.computeVertexNormals(); } }
    // hem walls (thickness at the edges)
    const wp = [], wu = [];
    const edge = (list) => { for (let k = 0; k < list.length - 1; k++) { const a = list[k], b = list[k + 1];
      [a, b, b + NUV, a, b + NUV, a + NUV].forEach(q => { wp.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); wu.push(uv[(q % NUV) * 2], uv[(q % NUV) * 2 + 1]); }); } };
    const L0 = [], L1 = [], E0 = [], E1 = []; for (let iv = 0; iv < NV; iv++) { L0.push(iv); L1.push((NU - 1) * NV + iv); } for (let iu = 0; iu < NU; iu++) { E0.push(iu * NV); E1.push(iu * NV + NV - 1); }
    [L0, L1, E0, E1].forEach(edge);
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(wu, 2)); wg.computeVertexNormals();
    // tea-towel canvas: cream cotton, red border stripes down both long edges, a band near each hem, stitched hems
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const c = cv.getContext('2d');
    c.fillStyle = '#ddd2bb'; c.fillRect(0, 0, 128, 512);
    for (let y = 0; y < 512; y += 2) { c.fillStyle = `rgba(120,100,70,${.03 + hsh(y, 1) * .05})`; c.fillRect(0, y, 128, 1); }
    for (let x = 0; x < 128; x += 2) { c.fillStyle = `rgba(255,255,255,${hsh(x, 2) * .06})`; c.fillRect(x, 0, 1, 512); }
    c.fillStyle = '#93302a'; [[8, 7], [19, 3], [101, 3], [113, 7]].forEach(([x, w]) => c.fillRect(x, 0, w, 512));
    // Art: a used tea towel, not a costume sash: soft mottling, a couple of faint tea/beer marks and a crease line
    for (let k = 0; k < 26; k++) { const x = hsh(k, 21) * 128, y = hsh(k, 22) * 512, r = 6 + hsh(k, 23) * 22, g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, `rgba(150,120,80,${.05 + hsh(k, 24) * .06})`); g2.addColorStop(1, 'rgba(150,120,80,0)'); c.fillStyle = g2; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    [[40, 300, 14], [86, 150, 10]].forEach(([x, y, r]) => { c.strokeStyle = 'rgba(120,85,50,.16)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 6.2); c.stroke(); });
    c.fillStyle = 'rgba(90,70,45,.10)'; c.fillRect(0, 250, 128, 2); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(0, 253, 128, 1);
    [[34, 9], [48, 3], [512 - 43, 9], [512 - 51, 3]].forEach(([y, h]) => c.fillRect(0, y, 128, h));
    c.fillStyle = 'rgba(70,40,25,.28)'; [[0, 9], [503, 9]].forEach(([y, h]) => c.fillRect(0, y, 128, h));
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 2; x < 128; x += 6) { c.fillRect(x, 11, 3, 1); c.fillRect(x, 500, 3, 1); }
    c.fillStyle = 'rgba(70,40,25,.22)'; c.fillRect(0, 0, 3, 512); c.fillRect(125, 0, 3, 512);
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const mO = new T.MeshStandardMaterial({ map: tex, color: 0xe8e2d8, roughness: 1, side: T.FrontSide });
    const mI = new T.MeshStandardMaterial({ map: tex, color: 0xb9b0a0, roughness: 1, side: T.FrontSide });
    const mW = new T.MeshStandardMaterial({ map: tex, color: 0xcfc6b4, roughness: 1, side: T.DoubleSide });
    const g = new T.Group(), cloth = new T.Mesh(geo, [mO, mI]), wall = new T.Mesh(wg, mW); g.add(cloth, wall); g.name = 'wear_towel';
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); par.add(g);
  }

  // The Deano mullet: short on top, long at the back. A strand-textured shell that follows this model's skull
  // from the crown down past the nape, wraps round to just behind the ears and falls past the jaw at the sides,
  // so it shows either side of the neck from the front without touching the face.
  function wearMullet(T, B, L, bx, fig) {
    const hd = B.Head; let P = skinPts(T, fig, hd, /_(Head|Neck)$/, .6, o => !/Body/i.test(o.name)); if (P.length < 300) P = skinPts(T, fig, hd, /_(Head|Neck)$/, .6);
    const h = bx.y1 - bx.y0; let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); }
    if (!(y1 > y0)) { y0 = bx.y0; y1 = bx.y1; }
    const hh = y1 - y0; let zl = 1e9, zh = -1e9; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > y0 + hh * .35 && P[i + 1] < y0 + hh * .7) { zl = Math.min(zl, P[i + 2]); zh = Math.max(zh, P[i + 2]); }
    const cz = isFinite(zl) ? zl + (zh - zl) * .42 : (bx.z0 + bx.z1) / 2;
    // radius of the head along each direction from the back (phi=0) round the side, per height band
    const NP = 26, PMAX = 1.62, NYB = 40, yb0 = y0 - .14, yb1 = y1, dyb = (yb1 - yb0) / NYB;
    const R = []; for (let a = 0; a <= NP; a++) R.push(new Float32Array(NYB + 1));
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2] - cz; const phi = Math.atan2(Math.abs(x), -z); if (phi > PMAX + .15) continue;
      const a = Math.min(NP, Math.round(phi / PMAX * NP)), yi = Math.max(0, Math.min(NYB, Math.round((y - yb0) / dyb))); const r = Math.hypot(x, z); if (r > R[a][yi]) R[a][yi] = r; }
    const rAt = (a, y) => { const yi = Math.max(0, Math.min(NYB, Math.round((y - yb0) / dyb))); let m = 0; for (let k = yi; k <= Math.min(NYB, yi + 1); k++) for (let q = Math.max(0, a - 1); q <= Math.min(NP, a + 1); q++) m = Math.max(m, R[q][k]); return m; };
    const col = new T.Color((L.hairCol) || 0x2b2119);
    const NA = 30, NV = 30, pos = [], uv = [], idx = [];
    for (let ia = 0; ia <= NA; ia++) {
      const sgn = ia < NA / 2 ? -1 : 1, f = Math.abs(ia / NA * 2 - 1), phi = f * PMAX, ab = Math.round(phi / PMAX * NP);
      const tail = Math.max(0, 1 - f / .5), tl = tail * tail * (3 - 2 * tail);   // Art: the long part is only at the back; the sides come up short above the ear
      const yTop = y0 + hh * (.66 - .14 * Math.pow(f, 2)), yBot = y0 + hh * (.34 - 1.32 * tl - .06 * Math.pow(Math.max(0, f - .9) / .1, 2)) - .022 * Math.sin(ia * 2.3) * tl - .012 * Math.sin(ia * 5.1);
      let rr = 0;
      for (let iv = 0; iv <= NV; iv++) {
        const t = iv / NV, y = yTop + (yBot - yTop) * t, rs = rAt(ab, y);
        // follow the skull, then hang: at the back it eases in towards the nape, at the sides it falls straight past the jaw
        rr = t < .3 ? rs : Math.max(rs, rr - .0035 * (1 - f) * (1 - f));
        const vol = (.004 + .008 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + (.012 + .07 * tl) * Math.pow(Math.max(0, t - .55) / .45, 2) + .002 * f) * (.2 + .8 * Math.min(1, t / .3));   // tight at the sides, a flick out at the back ends // top edge tucks under the crop
        const r = (rr || .085) + vol, dx = Math.sin(phi) * sgn, dz = -Math.cos(phi);
        pos.push(dx * r, y, cz + dz * r); uv.push(ia / NA, 1 - t);
      }
    }
    for (let ia = 0; ia < NA; ia++) for (let iv = 0; iv < NV; iv++) { const a = ia * (NV + 1) + iv, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    // strands: streaky colour, ragged ends at the bottom, feathered top that blends under the model's own hair
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
    const hx = '#' + col.getHexString(); c.fillStyle = hx; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const x = hsh(i, 3) * 256, l = hsh(i, 4); c.strokeStyle = l > .55 ? `rgba(255,235,200,${(l - .55) * .25})` : `rgba(0,0,0,${(.55 - l) * .55})`; c.lineWidth = .6 + hsh(i, 5) * 1.4; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + (hsh(i, 6) - .5) * 10, 90, x + (hsh(i, 7) - .5) * 14, 170, x + (hsh(i, 8) - .5) * 18, 256); c.stroke(); }
    c.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < 256; x += 2) { const e = 2 + hsh(x, 9) * 6; c.fillStyle = 'rgba(0,0,0,1)'; c.fillRect(x, 0, 2, e); /* Art: ragged, clumped ends (strand groups ~10 px wide) so the back reads as hair, not a blunt bob */ const cl = Math.floor(x / 10), top = 10 + hsh(cl, 10) * 46 + hsh(x, 11) * 14; c.fillRect(x, 256 - top, 2, top); }
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; tex.wrapS = T.RepeatWrapping; tex.repeat.set(3, 1);
    const hm = new T.MeshStandardMaterial({ map: tex, color: 0x9a9a9a, roughness: .78, alphaTest: .5, side: T.DoubleSide });
    const m = new T.Mesh(geo, hm); m.name = 'wear_mullet'; m.castShadow = true; m.frustumCulled = false; hd.add(m);
    try { mulletCrop(T, fig, hd, P, y0, hh, cz, col, cv); } catch (e) { console.warn('mullet crop', e); }
  }
  // Business at the front: hide the model's own hair (every rig ships with its own cut, often long) and lay a short
  // crop over the crown and sides, sampled from that model's skull, so the long back reads as a mullet from the front.
  function mulletCrop(T, fig, hd, P, y0, hh, cz, col, strands) {
    fig.traverse(o => { if (!o.isMesh || o.name === 'wear_mullet' || o.userData.hairStyle === 'beard') return; const mn = (o.material && o.material.name) || ''; if (/Hair/i.test(o.name + ' ' + mn) && !/Brow|Lash|Beard|Mous?tach/i.test(o.name + ' ' + mn)) o.visible = false; });
    const yc = y0 + hh * .5, NAZ = 48, NEL = 24, EL0 = -.45, R = [];
    for (let a = 0; a < NAZ; a++) R.push(new Float32Array(NEL + 1));
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1] - yc, z = P[i + 2] - cz, r = Math.hypot(x, y, z); if (r < .02) continue;
      const el = Math.asin(y / r); if (el < EL0) continue; const az = Math.atan2(x, z);
      const ia = ((Math.round((az + Math.PI) / (2 * Math.PI) * NAZ) % NAZ) + NAZ) % NAZ, ie = Math.min(NEL, Math.round((el - EL0) / (Math.PI / 2 - EL0) * NEL)); if (r > R[ia][ie]) R[ia][ie] = r; }
    // fill gaps, then a small blur so the crop doesn't pick up ears or noise
    for (let pass = 0; pass < 3; pass++) for (let a = 0; a < NAZ; a++) for (let e = 0; e <= NEL; e++) if (!R[a][e]) { let s = 0, n = 0; for (const [da, de] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = R[(a + da + NAZ) % NAZ][Math.max(0, Math.min(NEL, e + de))]; if (v) { s += v; n++; } } if (n) R[a][e] = s / n; }
    const rAt = (az, el) => { const fa = (az + Math.PI) / (2 * Math.PI) * NAZ, fe = Math.max(0, Math.min(NEL, (el - EL0) / (Math.PI / 2 - EL0) * NEL)); let m = 0;
      for (let da = -1; da <= 1; da++) for (let de = -1; de <= 1; de++) { const a = ((Math.round(fa) + da) % NAZ + NAZ) % NAZ, e = Math.max(0, Math.min(NEL, Math.round(fe) + de)), v = R[a][e]; if (v > m) m = v; } return m || hh * .55; }; // max, like the long back piece, so its top edge always sits under the crop
    // hairline by direction: forehead at the front, just above the ears at the sides, down into the long back at the nape
    const sm = t => t * t * (3 - 2 * t);
    const hl = az => { const a = Math.abs(az); return a < Math.PI / 2 ? .6 + (-.06 - .6) * sm(a / (Math.PI / 2)) : -.06 + (-.32 + .06) * sm((a - Math.PI / 2) / (Math.PI / 2)); };
    const NA = 64, NV = 18, pos = [], uv = [], idx = [];
    for (let ia = 0; ia <= NA; ia++) { const az = -Math.PI + ia / NA * 2 * Math.PI, e0 = hl(az);
      for (let iv = 0; iv <= NV; iv++) { const t = iv / NV, el = e0 + (Math.PI / 2 - e0) * t, front = Math.max(0, Math.cos(az));
        const back = Math.max(0, -Math.cos(az)), side = Math.abs(Math.sin(az));
        // Art: break up the helmet: shallow directional clumps over the crown, a little uneven lift toward the back, sides kept tight
        const clump = (.0035 + .0065 * back) * Math.sin(Math.min(1, t * 1.4) * Math.PI) * (.55 + .45 * Math.sin(az * 11 + t * 5 + Math.sin(az * 3) * 2)) + .0025 * (.5 + .5 * Math.sin(az * 23 - t * 9)) * Math.sin(t * Math.PI);
        const r = rAt(az, el) + .0025 + .0025 * Math.sin(t * Math.PI) + .002 * front * Math.sin(t * Math.PI) + clump * (1 - .6 * side * (1 - t)) + .005 * back * Math.pow(Math.sin(t * Math.PI * .8), 2);
        pos.push(Math.cos(el) * Math.sin(az) * r, yc + Math.sin(el) * r, cz + Math.cos(el) * Math.cos(az) * r); uv.push(ia / NA * 4, t); } }
    for (let ia = 0; ia < NA; ia++) for (let iv = 0; iv < NV; iv++) { const a = ia * (NV + 1) + iv, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    // short-cut texture: the mullet's strand colour, with a soft feathered hairline instead of ragged ends
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.drawImage(strands, 0, 64, 256, 128, 0, 0, 256, 128);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#' + col.getHexString(); c.globalAlpha = .35; c.fillRect(0, 0, 256, 128); c.globalAlpha = 1;
    for (let i = 0; i < 70; i++) { const x = hsh(i, 31) * 256, w = 3 + hsh(i, 32) * 7, l = hsh(i, 33); c.fillStyle = l > .5 ? `rgba(255,230,190,${(l - .5) * .22})` : `rgba(0,0,0,${(.5 - l) * .35})`; c.fillRect(x, 0, w, 128); }   // Art: clump highlights and shadows
    c.globalCompositeOperation = 'destination-out'; for (let x = 0; x < 256; x += 2) { const e = 3 + hsh(x, 21) * 9; c.fillRect(x, 0, 2, e); }
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; tex.wrapS = T.RepeatWrapping;
    const mat = new T.MeshStandardMaterial({ map: tex, color: 0x9a9a9a, roughness: .8, alphaTest: .5, side: T.DoubleSide });
    const cap = new T.Mesh(geo, mat); cap.name = 'wear_mullet_crop'; cap.castShadow = true; cap.frustumCulled = false; hd.add(cap);
  }

  // barrel finish from the loadout (own dart only)
  window.TOPS_BARREL = function (mat) {
    const k = save.look && save.look.tkit && save.look.tkit.barrel, c = k && D.COS[k];
    if (c && c.barrel != null) { mat.color.setHex(c.barrel); mat.metalness = c.barrel === 0x1a1d1f ? .5 : .95; mat.roughness = c.barrel === 0x1a1d1f ? .45 : .22; }
  };
  // ---------- walk-on: character walks to the oche, effect fires on arrival ----------
  // Hook in the viewer's frame loop calls TOPS_WALKFX each frame; we own the camera while walking.
  let WK = null; const WA = .5;   // walk arrives at half time
  function walkOnStart(opts) {
    if (!opts || opts.practice || opts.money) return;
    if (window.TOPS_q20has && TOPS_q20has('nowalk')) return;   // #20 test switch: no walk-on at all
    const stage = opts.online || (opts.mode === 'career' && (opts.tier | 0) >= 1) || opts.tcExh;
    const cel = (save.look && save.look.cel) || {};
    if (!stage && !cel.walkon) return;
    if (S && S.cur !== 0) return;                       // only when you throw first
    // not before every match: once a session, always for exhibitions and the Palace
    let seen = false; try { seen = sessionStorage.getItem('tcWalkSeen') === '1'; } catch (e) {}
    if (seen && !opts.tcExh && (opts.tier | 0) < 6) return;
    try { sessionStorage.setItem('tcWalkSeen', '1'); } catch (e) {}
    if (window.TOPS_LOOK) return hallShot();
    const L = save.look || {}, title = L.title && D.COS[L.title], song = (window.TOPS_walk && save.walkon && TOPS_walk.WALK.find(w => w.id === save.walkon)) || null;
    /* Hayden 30 Nov (playtest): 'a bit fast': 4.8 s -> 6.5 s (35 % slower), the walk eased in and out below. The name is the one the match
       and the score bug use (S.p[0]); save.name can be empty for a player whose name lives on the match, which showed 'YOU'. */
    const myName = (() => { if (!window.TOPS_S4FLAG) return save.name || 'You'; try { const p = S && S.p && S.p[0]; const n = p && (p.disp || p.name); if (n && !/^you$/i.test(n)) return n; } catch (e) {} return save.name || 'You'; })();
    WK = { t0: performance.now() + 300, dur: window.TOPS_S4FLAG ? 6500 : 4800,   /* Q&D: the slower walk-on is S4-preview only (flag off = as before) */ fx: cel.walkon || null, fired: false, name: myName };
    window.TOPS_WALKFULL = true; document.body.classList.add('tc-walking');
    /* commentary caption (doc 112 item 2): one narrator line from the match log, Circuit singles only, S4 flag only */
    let cap = ''; try { if (opts.mode === 'career' && !opts.online && !opts.tcExh && window.TOPS_LIVING && !TOPS_LIVING.off && S && S.p && S.p[1]) cap = TOPS_LIVING.caption(S.p[1].name || S.p[1].disp) || ''; } catch (e) { cap = ''; }
    const ov = document.createElement('div'); ov.id = 'tcWalk';
    ov.innerHTML = `<div class="tc-wk-bars"></div><div class="tc-wk-ban"><small>Now walking on</small><b>${esc(WK.name)}</b>${title ? `<em>${esc(title.n)}</em>` : ''}${song && song.id !== 'off' ? `<span>♪ ${esc(song.n)}</span>` : ''}${cap ? `<p class="tc-wk-cap">${esc(cap)}</p>` : ''}</div><div class="tc-wk-skip">Tap to skip</div>`;
    ov.onclick = () => { if (WK) { WK.t0 = performance.now() - WK.dur; WK.holdSkip = true; WK.hold0 = 0; } };   // EXP-1d: a tap during the hold lands straight on the end (k = 1), never on an unposed frame
    document.body.appendChild(ov);
    WK.ov = ov;
  }
  /* S5 look (producer, 25 Dec: no walk-on film in this release): a moment of the empty room, no name on it, then the match-up poster. Nobody walks and nothing says somebody does.
     Only when the room's own picture is in; if not, the poster comes straight up. A tap skips it. The clock on the wall ends it, drawn frames or not. */
  const HALL_MS = 1400;
  function hallShot() {
    let room = false; try { room = !!(window.TOPS_LIT && TOPS_LIT.has(S.tier ? TIERS.indexOf(S.tier) : 0)); } catch (e) {} if (!room) return;
    WK = { hall: 1, t0: performance.now(), hid: new Set() }; const w = WK; window.TOPS_WALKFULL = true; document.body.classList.add('tc-walking');
    const ov = document.createElement('div'); ov.id = 'tcWalk'; ov.className = 'hall'; const end = () => { if (WK === w) walkAbort(); }; ov.onclick = end; document.body.appendChild(ov); WK.ov = ov; setTimeout(end, HALL_MS);
  }
  // online: your mate's equipped walk-on plays on your screen too (banner + their effect), before yours
  function oppWalk(opts) {
    if (!opts || !opts.online || !S || !S.p || !S.p[1]) return 0;
    if (window.TOPS_LOOK) return 0;   // S5 look: no "Now walking on" over a room nobody walks into
    if (window.TOPS_q20has && TOPS_q20has('nowalk')) return 0;   // #20 test switch
    const P = S.p[1], L = P.look || {}, cel = L.cel || {};
    if (!cel.walkon) return 0;
    const title = L.title && D.COS[L.title], nm = P.disp || P.name || 'Your opponent';
    document.body.classList.add('tc-oppwalk');
    const ov = document.createElement('div'); ov.id = 'tcOppWalk';
    ov.innerHTML = `<div class="tc-wk-ban"><small>Now walking on</small><b>${esc(nm)}</b>${title ? `<em>${esc(title.n)}</em>` : ''}</div><div class="tc-wk-skip">Tap to skip</div>`;
    let done = false; const end = () => { if (done) return; done = true; ov.classList.add('out'); document.body.classList.remove('tc-oppwalk'); setTimeout(() => ov.remove(), 400); };
    ov.onclick = end; document.body.appendChild(ov);
    setTimeout(() => { try { FX.run(cel.walkon, nm); } catch (e) {} }, 350);
    setTimeout(end, 3200);
    return 3500;
  }
  /* #17: every exit that isn't a completed walk (quit, back to the hub or title, the next beginMatch) ends the walk-on the same way:
     figures it hid come back, the player figure goes back to how the walk found it, its clip stops, lights/overlay/body class clear. */
  function walkAbort() {
    const w = WK; if (!w) return; walkInsertEnd(w); WK = null;
    try { if (w.hid) w.hid.forEach(o => { o.visible = true; }); } catch (e) {}
    try { if (w.act) w.act.stop(); } catch (e) {}
    try { if (w.me && w.vis0 !== undefined) w.me.visible = !!w.vis0; } catch (e) {}
    try { if (window.TOPS_WALKFIX) TOPS_WALKFIX.showDart(w.me); } catch (e) {}
    walkEnd();
  }
  function walkEnd() {
    walkLights(null);
    window.TOPS_WALKFULL = false; document.body.classList.remove('tc-walking');
    const ov = $id('tcWalk'); if (ov) { ov.classList.add('out'); setTimeout(() => ov.remove(), 400); }
  }
  // play a Mixamo clip on the player figure, retargeting track names to the bones it actually has
  function clipOn(v, me, name, once) {
    try {
      const r = v.playClip && v.playClip(me, name, { fade: .2, once }); if (!r) return null; if (r.tm) { WK.act = r; return r; }   // S5 look motion: already solved for this figure
      let hip = null; me.traverse(o => { if (!hip && o.isBone && /Hips$/.test(o.name)) hip = o.name; });
      const want = hip ? hip.slice(0, -4) : '', have = (me.userData.ck || '') + '_';
      const inPlace = name === 'walk';
      /* WALKFIX (tc/walkfix.js, ?walkfix=0 off): a Tripo figure's bones sit in other axes than the Mixamo clip's (Hips turned 90 degrees, A pose arms), so the
         clip copied across twisted the body and swung the darts hand out beside the head. rt = a copy of the clip retargeted by pose, or null (nothing to fix) */
      const fx = hip && window.TOPS_WALKFIX && TOPS_WALKFIX.applies(v.T, me);   // cheap and cached: the retarget itself runs only on a cache miss below
      if (!hip || (want === have && !inPlace && !fx)) { WK.act = r; return r; }
      const src0 = r._clip; r.stop();
      const T = v.T, key = name + '@' + want + (inPlace ? ':ip' : '') + (fx ? ':rt' : ''); me.userData.tcClips = me.userData.tcClips || {};
      if (fx) TOPS_WALKFIX.hideDart(me);   // the throwing dart lies at the feet of a Tripo figure here: hidden until the walk-on ends (walkEnd / walkAbort give it back)
      const clip = me.userData.tcClips[key] || (me.userData.tcClips[key] = (() => { const src = (fx && TOPS_WALKFIX.retarget(T, me, src0)) || src0; return new T.AnimationClip(key, src.duration, src.tracks.filter(t => !(inPlace && /Hips\.position$/.test(t.name))).map(t => { const c = t.clone(); c.name = c.name.replace(have, want); return c; })); })());
      const a = me.userData.mixer.clipAction(clip); if (WK.act && WK.act !== a) WK.act.fadeOut(.2);
      a.reset(); a.setLoop(once ? T.LoopOnce : T.LoopRepeat); a.clampWhenFinished = !!once; a.fadeIn(.2).play(); WK.act = a; return a;
    } catch (e) { console.warn('tc clip', e); return null; }
  }
  // re-apply the walk pose after the game's own posing, right before the frame renders
  window.TOPS_WALKPOST = function () { if (WK && WK.act && WK.me && WK.me.userData.mixer) { WK.me.userData.mixer.update(0); WK.me.position.copy(WK.pos || WK.me.position); if (WK.raiseK != null && WK.T) try { const r = walkRaise(WK.T, WK.me, WK.raiseK, WK.ins ? WK.insDirW : null); if (window.TOPS_WALK76DBG) window.__wp76 = { r, ins: !!WK.ins, cd: !!WK.insDirW }; } catch (e) { window.__wp76err = e.message; } } if (WK && WK.ins && WK.insFov) { const c = typeof V !== 'undefined' && V._qa && V._qa.camera; if (c && Math.abs(c.fov - WK.insFov) > .01) { c.fov = WK.insFov; c.updateProjectionMatrix(); } } /* game4 sets camera.fov before TOPS_WALKFX runs, so a walk-on fov never reaches the camera: the insert sets its own here, and the game puts its fov back next frame */ if (WK && WK.fp) WK.fp.visible = false; if (WK && WK.hid) WK.hid.forEach(o => { o.visible = false; }); };
  window.TOPS_WALKFX = function (_now, v) {
    const now = performance.now();
    if (!WK || !v.me) return null;
    if (WK.hall) { /* the same camera the walk-on used to wait on, easing in */ v.me.visible = false; if (v.fpFig) { v.fpFig.visible = false; WK.fp = v.fpFig; } try { const o = V._qa.opp(); if (o && o.visible) WK.hid.add(o); } catch (e) {} const OZ = typeof OCHE_Z !== 'undefined' ? OCHE_Z : 2.37; v.pos.set(.6, 1.55, OZ + .08 + 3.4); v.look.set(0, 1.6, 0); return { fov: 52 - 2 * Math.min(1, (now - WK.t0) / HALL_MS) }; }
    let k = (now - WK.t0) / WK.dur; if (window.TC_WALK_FREEZE != null) k = window.TC_WALK_FREEZE;
    // EXP-1d (Q&D 22:46): never a T-pose. Until the walk clip plays (clipOn asks for anims.glb and returns null until the clip and a
    // mixer exist; a rebuilt figure starts without one) the figure stays hidden on an establishing shot. Held time doesn't count
    // against the timeline; after 4 s held in total the walk-on skips cleanly to its end.
    if (WK.me && WK.me !== v.me) { WK.walking = false; WK.arrived = false; WK.me = v.me; }   // the figure was rebuilt mid-walk (models landing): its clip starts again before it's shown (ChatGPT P1)
    if (!WK.walking && !WK.holdSkip && (k < WA || WK.hold0)) {   // once holding, the timeline is paused: a slow frame mustn't carry k past the walk and show an unposed figure
      if (WK.vis0 === undefined) WK.vis0 = !!v.me.visible;
      const a = clipOn(v, v.me, 'walk', false);
      if (a) { WK.walking = true; WK.ever = true; WK.me = v.me; if (WK.hold0) { const d = now - WK.hold0; WK.held = (WK.held || 0) + d; WK.t0 += d; WK.hold0 = 0; } WK.holding = false; k = (now - WK.t0) / WK.dur; }
      else {
        /* HARD RULE (Hayden's iPhone, 8 Dec): never show an empty stage. If the walk clip file is not in at the very first frame, skip the walk-on
           cleanly (the match start gate in v16 already waited for it, 6 s) instead of holding an establishing shot with no character. */
        if (!WK.ever && window.TOPS_ANIMSLOADED && !TOPS_ANIMSLOADED()) {   /* not in yet, or failed for good (blocked, offline): either way no walk clip, so no walk-on */ try { walkAbort(); sessionStorage.removeItem('tcWalkSeen'); } catch (e) {} return null; }   /* a skipped walk-on doesn't count as seen: the next match gets it */
        if (!WK.hold0) WK.hold0 = now;
        if ((WK.held || 0) + now - WK.hold0 < 4000) {
          WK.holding = true; v.me.visible = false; if (v.fpFig) v.fpFig.visible = false;
          const OZ = typeof OCHE_Z !== 'undefined' ? OCHE_Z : 2.37; v.pos.set(.6, 1.55, OZ + .08 + 3.4); v.look.set(0, 1.6, 0);   // 3.4 m behind the oche, 0.6 m to the side, on the board
          return { fov: 52 };
        }
        WK.held = (WK.held || 0) + now - WK.hold0; WK.hold0 = 0; WK.holding = false; WK.holdSkip = true; WK.t0 = now - WK.dur; k = 1;
      }
    }
    if (k < 0) return { fov: 50 };
    const me = v.me, T3 = v.T.Vector3;
    if (!WK.home) {
      if (WK.vis0 === undefined) WK.vis0 = !!me.visible;   // #17/#18 (from Experience's exp-fix18 b500b3d): the figure's visibility before the walk-on shows it (hidden in a match)
      WK.rot = me.rotation.y;
      // the room is fixed: board at z≈0, oche line at OCHE_Z, the player faces -z. (The figure can be mid-rebuild at the origin
      // and the camera can still be the hub camera on the first frame, so neither is trusted for the end point.)
      const OZ = typeof OCHE_Z !== 'undefined' ? OCHE_Z : 2.37;
      const fwd = new T3(0, 0, -1), side = new T3(fwd.z, 0, -fwd.x), spot = new T3(0, me.position.y || 0, OZ + .08);
      const mp = me.position.clone(); WK.home = Math.hypot(mp.x - spot.x, mp.z - spot.z) < .8 ? mp : spot;
      if (Math.abs(WK.rot) > 3.5 || WK.home === spot) WK.rot = Math.PI;   // face the board
      WK.fwd = fwd; WK.side = side;
      WK.start = WK.home.clone().addScaledVector(fwd, -2.4).addScaledVector(side, 1.0);   // walk in from the room behind the oche
      WK.cam = WK.home.clone().addScaledVector(fwd, .15).addScaledVector(side, 1.3); WK.cam.y = 1.5;   // beside the oche, facing back at you
    }
    me.visible = true; if (v.fpFig) { v.fpFig.visible = false; WK.fp = v.fpFig; }
    // clear the stage: other figures (opponent, crowd) near the walk path hide until the walk-on ends
    if (me.parent && (!WK.hidAt || now - WK.hidAt > 500)) {
      WK.hidAt = now; WK.hid = WK.hid || new Set(); let root = me; while (root.parent) root = root.parent; const wp = new T3();
      // find figures by their hip bone (skinned meshes report the rig root, not the body), then hide the whole figure
      const within = (o, anc) => { let q = o; while (q) { if (q === anc) return true; q = q.parent; } return false; };
      root.traverse(o => { if (!o.isBone || !/Hips$/.test(o.name) || within(o, me) || (v.fpFig && within(o, v.fpFig))) return;
        o.getWorldPosition(wp);
        const ax = WK.start.x, az = WK.start.z, dx = WK.home.x - ax, dz = WK.home.z - az, t = Math.max(0, Math.min(1, ((wp.x - ax) * dx + (wp.z - az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(wp.x - (ax + dx * t), wp.z - (az + dz * t)) > 1.6) return;
        // climb to the node that also holds the body mesh skinned to this hip bone, so the whole figure hides
        const skinnedTo = n => { let hit = false; n.traverse(m => { if (!hit && m.isSkinnedMesh && m.skeleton && m.skeleton.bones.indexOf(o) >= 0) hit = true; }); return hit; };
        let fig = o; while (fig.parent && fig.parent !== root && !skinnedTo(fig)) fig = fig.parent;
        if (fig !== root && fig.visible) { fig.visible = false; WK.hid.add(fig); }
        root.traverse(m => { if (m.isSkinnedMesh && m.skeleton && m.skeleton.bones.indexOf(o) >= 0 && m.visible) { m.visible = false; WK.hid.add(m); } }); });
    }
    if (WK.hid) WK.hid.forEach(o => { o.visible = false; }); if (WK.me !== me) { WK.walking = false; if (WK.arrived) WK.arrived = false; } WK.me = me;
    { const mx = me.userData && me.userData.mixer, dt = Math.min(.05, (now - (WK.last || now)) / 1000); WK.last = now; if (mx) mx.update(window.TC_WALK_FREEZE != null ? .12 : dt); }
    if (k >= 1) {
      me.position.copy(WK.home); me.rotation.y = WK.rot;
      try { if (WK.act) WK.act.fadeOut(.4); v.playClip && v.playClip(me, 'idle', { fade: .5 }); } catch (e) {}
      if (!WK.fired && WK.fx) FX.run(WK.fx, WK.name);
      if (WK.hid) WK.hid.forEach(o => { o.visible = true; });
      walkLights(null);
      try { if (window.TOPS_WALKFIX) TOPS_WALKFIX.showDart(me); } catch (e) {}
      me.visible = !!WK.vis0;   // #17/#18: hand the figure back as the walk-on found it. Left visible, a whole extra skinned figure rendered every frame for the rest of the match and stood where the opponent throws.
      walkInsertEnd(WK); WK = null; walkEnd(); return null;
    }
    // timeline (ChatGPT review 3): 0–1.4 s entrance, 1.4–2.4 s tracking close-up, cut to the oche, lightning ≈2.9 s, hero hold
    const e = Math.min(1, k / WA), ease = window.TOPS_S4FLAG ? e * e * (3 - 2 * e) : 1 - Math.pow(1 - e, 2.2);   /* ease in and out (was ease-out only: a fast start) */
    /* the stride follows the pace: the in-place walk clip slows into the start and the stop, so the feet don't skate (4800/6500 = the
       old clip rate at the old pace; the ease's speed is 6e(1-e), held between .55 and 1.35 of that) */
    if (window.TOPS_S4FLAG && WK.act && e < 1) try { WK.act.timeScale = .74 * Math.max(.55, Math.min(1.35, 6 * e * (1 - e))); } catch (x) {}
    me.position.lerpVectors(WK.start, WK.home, ease); WK.pos = me.position.clone();
    const dir = new T3().subVectors(WK.home, WK.start), face = Math.atan2(dir.x, dir.z) + Math.PI;
    const atOche = Math.atan2(WK.fwd.x, WK.fwd.z) + Math.PI;   // square to the board for the hero shot; the game's own stance returns at the end
    me.rotation.y = k < WA ? face : face + (atOche - face) * Math.min(1, (k - WA) / .08);
    if (k >= WA && !WK.arrived) { WK.arrived = true; clipOn(v, me, WK.fx ? 'pump' : 'idle', !!WK.fx); }
    if (k >= .8 && !WK.hero) { WK.hero = true; clipOn(v, me, window.TC_HERO_CLIP || 'cheer', true); }
    if (!(me.userData && me.userData.mixer)) me.visible = false;   // EXP-1d: a figure with no animation is never shown (a rebuild after the walk, before its arrival clip lands)   // hero pose for the final hold: arms up to the crowd (ChatGPT review 5)
    if (k >= .645 && !WK.fired && WK.fx) { WK.fired = true; WK.flash = now; window.TC_FX_ANCHOR = WK.anchor || null; try { FX.run(WK.fx, WK.name); } finally { window.TC_FX_ANCHOR = null; } }
    walkLights(v, me, now);
    const F = WK.fwd, Sd = WK.side, p0 = me.position, up = (v3, y) => { v3.y = y; return v3; };
    let cam, tgt, fov;
    if (k < .29) {          // low front 3/4, pushing in as you come through the crowd
      const q = k / .29;
      cam = up(p0.clone().addScaledVector(F, 1.9 - q * .5).addScaledVector(Sd, -1.5 + q * .3), 1.05); tgt = up(p0.clone(), 1.25); fov = 50 - q * 6;
    } else if (k < WA) {    // tracking close-up alongside: face and chest
      cam = up(p0.clone().addScaledVector(F, .55).addScaledVector(Sd, -1.15), 1.5); tgt = up(p0.clone().addScaledVector(F, .1), 1.4); fov = 41;
    } else {                // low rear 3/4 at the oche, board in frame, slow push
      // slow 10° orbit round the player and a 5% push until the hero hold (last .5 s)
      const q = Math.min(1, (k - WA) / (.9 - WA)), qe = q * q * (3 - 2 * q), ang = qe * .09;
      const off = new T3().addScaledVector(F, -2.5).addScaledVector(Sd, -.95), c = Math.cos(ang), sn = Math.sin(ang);
      cam = up(new T3(off.x * c - off.z * sn, 0, off.x * sn + off.z * c).multiplyScalar(1 - qe * .08).add(WK.home), 1.12 + qe * .06);
      tgt = up(WK.home.clone().addScaledVector(F, 1.5).addScaledVector(Sd, .15), 1.45); fov = 50 - qe * 2.5;   // board two-thirds across, player a third
      // where the board sits on screen, so the lightning strikes it (board at the origin, ~1.73 m up)
      { const fw = new T3().subVectors(tgt, cam).normalize(), rt = new T3().crossVectors(fw, new T3(0, 1, 0)).normalize(), uv = new T3().crossVectors(rt, fw), d = new T3(0, 1.73, 0).sub(cam), z = d.dot(fw), th = Math.tan(fov * Math.PI / 360), as = innerWidth / innerHeight;
        if (z > .1) WK.anchor = { x: .5 + d.dot(rt) / z / (th * as) / 2, y: .5 - d.dot(uv) / z / th / 2 }; }
    }
    /* S4 (Producer 21:51, Hayden: the walk-on is 'an odd angle'): the walk is ONE front three-quarter shot at eye level, set ahead of you on
       your path so you walk toward the camera, about 35 degrees off your line, framing you in the upper two-thirds so the name strap at the
       bottom stays clear; a slow push as you come. The oche beat (rear three-quarter, board in frame) is raised to eye level above. */
    if (window.TOPS_S4FLAG) { if (k < WA) { const W = dir.clone().setY(0).normalize(), P = new T3(-W.z, 0, W.x), sg = P.dot(Sd) > 0 ? -1 : 1, q = k / WA;
        cam = up(p0.clone().addScaledVector(W, 2.9 - q * .6).addScaledVector(P, sg * 1.35), 1.58); tgt = up(p0.clone().addScaledVector(W, .2), 1.22); fov = 44 - q * 3; }
      else {   // at the oche: he turns to the board, so the camera stays in front of him (board side), eye level, a slow push for the hero hold
        const q = Math.min(1, (k - WA) / (.9 - WA)), qe = q * q * (3 - 2 * q);
        cam = up(WK.home.clone().addScaledVector(F, 2.5 - qe * .35).addScaledVector(Sd, -1.2 + qe * .15), 1.56); tgt = up(WK.home.clone().addScaledVector(F, .2), 1.24); fov = 44 - qe * 2;
        WK.anchor = null; } }   /* the board is behind this camera: the walk-on effect plays at its default spot */
    /* S5 look: frame the body, not the figure's origin (the walk and cheer clips stand him up to half a metre off it, which cut his arm at the edge). Smoothed, so a clip change is a drift, not a jump */
    if (window.TOPS_LOOK && window.TOPS_S4FLAG) { const B = me.userData && me.userData.B, h = B && B.Hips; if (h) { h.updateWorldMatrix(true, false); const q = WK._hq || (WK._hq = new T3()); q.setFromMatrixPosition(h.matrixWorld).sub(me.position); q.y = 0; if (q.length() < 1.2) { const o = WK._ho || (WK._ho = q.clone()); o.lerp(q, .08); cam.add(o); tgt.add(o); } } if (k >= WA) { cam.y -= .06; fov += 3; } }
    // doc 76 (Director, for Experience): v3 walk-on cameras. TOPS_WALK76=1 (or ?walk76=1) pulls the tracking shot back: v3 heads are about
    // twice the old rig's, so today's tracking camera sits inside the head. =2 also cuts to a 0.55 s darts-in-hand insert at k .30-.42 (taken
    // from the start of the tracking beat, so the walk-on stays 4.8 s). v3 only; off or v2 = today's walk-on exactly.
    { const W76 = walk76();
      if (W76 >= 1 && k >= .29 && k < WA && !window.TOPS_S4FLAG) { cam = tgt.clone().add(cam.clone().sub(tgt).multiplyScalar(2.3)); cam.y = 1.25; tgt = tgt.clone(); tgt.y = 1.15; fov = 38; }
      const ins = W76 >= 2 && k >= .3 && k < .42 ? walkInsert(v.T, me, cam, (k - .3) / .12, k) : null;
      if (ins) { cam = ins.cam; tgt = ins.tgt; fov = ins.fov; } else { walkInsertEnd(WK); if (W76 >= 2) walkRaise(v.T, me, k, null); }
      WK.raiseK = W76 >= 2 ? k : null; WK.T = v.T; }
    // lightning shake: 2–3 px for a quarter second
    if (WK.flash && now - WK.flash < 260) { const a = (1 - (now - WK.flash) / 260) * .012; cam.x += (Math.random() - .5) * a; cam.y += (Math.random() - .5) * a; }
    const shot = k < .29 ? 0 : k < WA ? 1 : 2; if (WK.shot !== shot) { WK.shot = shot; if (WK.ov) WK.ov.dataset.shot = shot; }
    const blend = k < .94 ? 1 : 1 - (k - .94) / .06;
    v.pos.lerp(cam, blend); v.look.lerp(tgt, blend);
    return { fov: fov + (1 - blend) * 4 };
  };
  // doc 76: which walk-on cameras (0 today, 1 pull-back, 2 pull-back + darts-in-hand insert); v3 only.
  // Experience's default under v3 is 1 (phone-size run, 22 Nov: today's tracking shot sits inside the v3 head on every base; the pull-back
  // reads on all of them). The insert (=2) stays opt-in: 76c's framing read as a mistake at 360 (Producer 11:15); Director's 76d rework
  // (darts-up raise, flights face-on, a third of the frame) is in below, pending review before it's anyone's default.
  // TOPS_WALK76=0 or ?walk76=0 brings back today's camera.
  function walk76() { if (window.TOPS_V3FLAG !== true) return 0; let w = window.TOPS_WALK76;
    if (w == null) { try { const q = new URLSearchParams(location.search).get('walk76'); if (q != null) w = q; } catch (e) {} }
    if (w == null) w = 1; w = +w || 0; return w >= 2 ? 2 : w >= 1 ? 1 : 0; }
  // doc 76d: the darts-in-hand insert. A brief "darts up" raise of the left hand (k .27 to .48: up, held through the insert, down), and an
  // insert camera outside and below the raised fist, looking up past it, so the backdrop is the room and the ceiling, not the shirt. The hand
  // turns so one flight faces the camera square on, and the distance is solved so the flights fill FILL of the frame width (the narrow side).
  // TOPS_WALK76S: the dart scale cheat during the insert (1 = none). TOPS_WALK76F: fill (.33). TOPS_WALK76V: fov (30).
  const RAISE = { arm: [.95, -.15, .25], fore: [.8, .1, .6] };   // upper arm and forearm in the figure's frame [out, up, forward]: elbow out, forearm level and forward,
  // so the darts can stand up out of the fist (v2Grip eases the wrist back toward straight if the darts come within 65 degrees of the forearm)
  function walkRaiseW(k) { const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); return k < .42 ? sm((k - .27) / .03) : 1 - sm((k - .42) / .06); }
  function walkFrame(T, me, B) {   // the figure's own frame: S = its left (out, for the left hand), U = up, F = forward
    const a = new T.Vector3(), c = new T.Vector3(); B.LeftArm.getWorldPosition(a); (B.Spine2 || B.Spine || me).getWorldPosition(c);
    const S = a.sub(c); S.y = 0; if (S.lengthSq() < 1e-8) S.set(1, 0, 0); S.normalize(); const U = new T.Vector3(0, 1, 0); return { S, U, F: new T.Vector3().crossVectors(S, U) };
  }
  function aimBone(T, bone, child, dir, w) {   // turn the bone (shortest arc, in world) so it points along dir; w blends from the clip pose
    bone.updateMatrixWorld(true); const bp = bone.getWorldPosition(new T.Vector3()), cp = child.getWorldPosition(new T.Vector3()); const cur = cp.sub(bp).normalize();
    const dq = new T.Quaternion().setFromUnitVectors(cur, dir.clone().normalize()); const wq = bone.getWorldQuaternion(new T.Quaternion()), pq = bone.parent.getWorldQuaternion(new T.Quaternion());
    const lq = pq.invert().multiply(dq.multiply(wq)); bone.quaternion.slerp(lq, w); bone.updateMatrixWorld(true);
  }
  function walkRaise(T, me, k, cd) {   // pose the raise over the clip pose (call after every mixer update). cd: the insert camera direction (from the flights), or null
    const B = me.userData && me.userData.B; if (!B || !B.LeftArm || !B.LeftForeArm || !B.LeftHand) return 0; const w = walkRaiseW(k); if (w <= 0) return 0;
    me.updateMatrixWorld(true); const { S, U, F } = walkFrame(T, me, B), dv = v => S.clone().multiplyScalar(v[0]).addScaledVector(U, v[1]).addScaledVector(F, v[2]);
    const R = window.TOPS_WALK76R || RAISE; aimBone(T, B.LeftArm, B.LeftForeArm, dv(R.arm), w); aimBone(T, B.LeftForeArm, B.LeftHand, dv(R.fore), w);
    const sp = B.LeftHand.children.filter(c => c.userData && c.userData.spare && c.visible !== false);
    if (sp.length && cd) {   // the wrist: the darts' flights point up (square to the camera's view) and one flight faces the camera
      const d0 = sp[0], hq = B.LeftHand.getWorldQuaternion(new T.Quaternion()), q0 = d0.getWorldQuaternion(new T.Quaternion()), L = hq.clone().invert().multiply(q0);
      const z = U.clone().addScaledVector(cd, -U.dot(cd)).normalize(), n = cd.clone().addScaledVector(z, -cd.dot(z)).normalize();
      let best = null, ba = 1e9;
      for (const [ax, sg] of [['x', 1], ['x', -1], ['y', 1], ['y', -1]]) { const m = new T.Matrix4(), nn = n.clone().multiplyScalar(sg);
        if (ax === 'x') { const y = new T.Vector3().crossVectors(z, nn); m.makeBasis(nn, y, z); } else { const x = new T.Vector3().crossVectors(nn, z); m.makeBasis(x, nn, z); }
        const qd = new T.Quaternion().setFromRotationMatrix(m), a = qd.angleTo(q0); if (a < ba) { ba = a; best = qd; } }
      const hw = best.multiply(L.invert()), lq = B.LeftHand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(hw); B.LeftHand.quaternion.slerp(lq, w); B.LeftHand.updateMatrixWorld(true);
    }
    return w;
  }
  function insFlights(sp) { const fl = []; sp.forEach(d => d.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'ShapeGeometry') fl.push(o); })); return fl; }
  function projW(T, fl, camP, tgt, fov, asp) {   // the flights' projected width as a share of the frame width, from camP looking at tgt
    const c = new T.PerspectiveCamera(fov, asp, .01, 50); c.position.copy(camP); c.lookAt(tgt); c.updateMatrixWorld(true); let x0 = 1e9, x1 = -1e9; const v = new T.Vector3();
    fl.forEach(o => { const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(c); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); } });
    return (x1 - x0) / 2;
  }
  function walkInsert(T, me, cam, q, k) {
    const B = me.userData && me.userData.B; if (!B || !B.LeftHand) return null;
    const sp = B.LeftHand.children.filter(c => c.userData && c.userData.spare && c.visible !== false); if (!sp.length) return null;
    const SC = +(window.TOPS_WALK76S != null ? window.TOPS_WALK76S : 1.5), FILL = +(window.TOPS_WALK76F || .33), FOV = +(window.TOPS_WALK76V || 30);
    const LIFT = +(window.TOPS_WALK76L || 0);   // the lift cheat: slide the spares this far (m) up out of the fist, along their own axis
    const first = !WK.ins; if (first) { WK.ins = sp.map(d => [d, d.scale.clone(), d.position.clone()]); sp.forEach(d => { if (SC !== 1) d.scale.multiplyScalar(SC); if (LIFT) d.position.addScaledVector(new T.Vector3(0, 0, 1).applyQuaternion(d.quaternion), LIFT / Math.max(1e-6, d.parent.getWorldScale(new T.Vector3()).x)); }); }
    const gc = (typeof V !== 'undefined' && V._qa && V._qa.camera) || null, asp = gc && gc.isPerspectiveCamera ? gc.aspect : Math.max(.3, Math.min(2, innerWidth / Math.max(1, innerHeight)));
    me.updateMatrixWorld(true); const fr = walkFrame(T, me, B);
    // once per insert: pick the camera direction (in the figure's frame) with nothing of the figure in front of or behind the flights.
    // Candidates run from 30 degrees behind in front, round to out past the side, from level to 60 degrees below; the clear one nearest TOPS_WALK76A wins.
    if (first || !WK.insCd) {
      walkRaise(T, me, Math.max(k, .3), null); me.updateMatrixWorld(true);
      const fl0 = insFlights(sp), bx = new T.Box3(); fl0.forEach(o => bx.expandByObject(o)); const tg = bx.getCenter(new T.Vector3());
      const body = []; me.traverse(o => { if (o.isMesh && o.visible !== false && !o.isSprite) { let x = o, dart = false; while (x && x !== me) { if (x.userData && x.userData.spare) dart = true; x = x.parent; } if (!dart) body.push(o); } });
      const rc = new T.Raycaster(); rc.camera = new T.PerspectiveCamera(); const hit = (from, d, far) => { rc.set(from, d); rc.far = far; try { return rc.intersectObjects(body, false).length > 0; } catch (e) { return false; } };
      // the skinned body doesn't raycast where it's drawn, so the head, chest and hips are also kept off the line behind the flights as spheres
      const balls = [[B.Spine2 || B.Spine, .3], [B.Hips, .3]].filter(b => b[0]).map(([b, r]) => [b.getWorldPosition(new T.Vector3()), r]);
      { const hb = new T.Box3(); B.Head.traverse(o => { if (o.isMesh && o.visible !== false && !o.isSprite) hb.expandByObject(o); }); if (!hb.isEmpty()) { const sph = hb.getBoundingSphere(new T.Sphere()); balls.push([sph.center, sph.radius * .7 + .03]); } }   // the v3 head with its hair, as drawn
      const clearOf = (p, cd) => balls.every(([c, r]) => { const v = c.clone().sub(p), t = -v.dot(cd); return t < 0 || v.addScaledVector(cd, t).length() > r; });
      const AIM = window.TOPS_WALK76A || [135, 10];   // preferred camera: degrees round from in front toward out (135 = out and behind, looking up the room past the fist), degrees below level
      let best = null, bs = -1e9;
      for (let a = -30; a <= 135; a += 15) for (let e = 0; e <= 60; e += 10) {
        const ar = a * Math.PI / 180, er = e * Math.PI / 180; const cd = fr.F.clone().multiplyScalar(Math.cos(ar)).addScaledVector(fr.S, Math.sin(ar)).multiplyScalar(Math.cos(er)).addScaledVector(fr.U, -Math.sin(er)).normalize();
        const front = !hit(tg.clone().addScaledVector(cd, .06), cd, 1.2), back = !hit(tg.clone().addScaledVector(cd, -.06), cd.clone().negate(), 3) && clearOf(tg, cd);
        const sc = (back ? 4 : 0) + (front ? 1 : 0) - Math.abs(a - AIM[0]) / 60 - Math.abs(e - AIM[1]) / 40; /* the backdrop matters most; the fist under the flights is fine */ if (sc > bs) { bs = sc; best = { a, e, front, back }; } }
      WK.insCd = best; WK.insOk = { front: best.front, back: best.back, a: best.a, e: best.e };
    }
    const ar = (WK.insCd.a + (q - .5) * 6) * Math.PI / 180, er = WK.insCd.e * Math.PI / 180;   // a slow 6 degree drift round the fist
    const cd = fr.F.clone().multiplyScalar(Math.cos(ar)).addScaledVector(fr.S, Math.sin(ar)).multiplyScalar(Math.cos(er)).addScaledVector(fr.U, -Math.sin(er)).normalize();
    WK.insDirW = cd; walkRaise(T, me, k, cd); me.updateMatrixWorld(true);
    const fl = insFlights(sp), bx = new T.Box3(); fl.forEach(o => bx.expandByObject(o)); const fc = bx.getCenter(new T.Vector3());
    let D = .6; for (let it = 0; it < 3; it++) { const f = projW(T, fl, fc.clone().addScaledVector(cd, D), fc, FOV, asp); if (f > 1e-4) D = D * f / FILL; }
    const H = 2 * D * Math.tan(FOV * Math.PI / 360), tgt = fc.clone().addScaledVector(fr.U, -(window.TOPS_WALK76Y != null ? +window.TOPS_WALK76Y : .1) * H);   // the flights above centre, the fist under them
    const camP = fc.clone().addScaledVector(cd, D);
    if (window.TOPS_WALK76DBG) window.__ins76 = Object.assign({ D: +D.toFixed(3), fl, fc: fc.toArray(), tgt: tgt.toArray(), cam: camP.toArray(), fov: FOV, asp: +asp.toFixed(3) }, WK.insOk);
    WK.insFov = FOV; return { cam: camP, tgt, fov: FOV };
  }
  function walkInsertEnd(w) { if (w && w.ins) { try { w.ins.forEach(([d, sc, ps]) => { d.scale.copy(sc); if (ps) d.position.copy(ps); }); } catch (e) {} w.ins = null; w.insCd = null; w.insDirW = null; w.insFov = null; } }
  // walk-on lighting: a warm follow spot above the player and a cool rim light behind; the lightning flashes the rim
  function walkLights(v, me, now) {
    const L = walkLights.L;
    if (!v) { if (L) { L.forEach(l => { if (l.parent) l.parent.remove(l); if (l.target && l.target.parent) l.target.parent.remove(l.target); }); walkLights.L = null; } return; }
    let root = me; while (root.parent) root = root.parent; if (root === me) return;
    if (!L || L[0].parent !== root) {
      if (L) walkLights(null);
      const T = v.T, spot = new T.SpotLight(0xffd9a8, 9, 7, .42, .55, 1.4), rim = new T.PointLight(0x9cc8ff, 3, 4.5, 1.6), fill = new T.PointLight(0xffe7cc, 1.4, 3.2, 1.8);
      root.add(spot); root.add(spot.target); root.add(rim); root.add(fill); walkLights.L = [spot, rim, fill];
    }
    const [spot, rim, fill] = walkLights.L, p = me.position, F = WK.fwd, Sd = WK.side;
    spot.position.set(p.x + Sd.x * -.4, p.y + 3.6, p.z + Sd.z * -.4 + .3); spot.target.position.set(p.x, p.y + 1.1, p.z);
    rim.position.set(p.x - F.x * 1.1 + Sd.x * .6, p.y + 1.9, p.z - F.z * 1.1 + Sd.z * .6);
    fill.position.set(p.x + F.x * 1.2 + Sd.x * -1, p.y + 1.5, p.z + F.z * 1.2 + Sd.z * -1);
    const dtf = WK.flash ? now - WK.flash : 1e9, fl = Math.max(0, 1 - dtf / 110, 1 - Math.abs(dtf - 190) / 90) + (dtf < 600 ? .25 * (1 - dtf / 600) : 0);   // two strikes then a fading afterglow
    rim.intensity = 3 + fl * 40; rim.color.setHex(fl > .1 ? 0xe8f2ff : 0x9cc8ff); fill.intensity = 1.4 + fl * 10;
  }

  // ---------- trophy cabinet ----------
  function trophyCheck(snap) {
    const c = career && career(); if (!c || c.run) return; const t = st();
    const seen = t.seen || (t.seen = { seasons: (c.seasons || []).length, titles: c.titles || 0 });
    const ss = c.seasons || [];
    for (let i = seen.seasons; i < ss.length; i++) if (ss[i].pos === 1) addTrophy(ss[i].tier);
    if ((c.titles || 0) > seen.titles) addTrophy(6);
    t.seen = { seasons: ss.length, titles: c.titles || 0 }; keep();
  }
  function addTrophy(tier) {
    const t = st(), T = D.TROPHIES[Math.max(0, Math.min(6, tier))]; const m = H.lastMatch || {};
    const ex = t.troph.find(x => x.id === T.id);
    const rec = { at: Date.now(), opp: m.opp || '', score: m.me != null ? `${m.me}–${m.op}` : '', avg: m.avg, venue: m.venue || '', co: m.co };
    if (ex) { ex.wins.push(rec); } else t.troph.push({ id: T.id, tier, wins: [rec] });
    keep(); toast('Title won', T.n, 'A new trophy for the cabinet', 'legendary');
  }
  function cabTitle(t) { return `<div class="tcpk__kicker">Trophy cabinet</div><h2 class="tc-h">${t.troph.length ? 'Your titles' : 'Empty for now'}</h2><p class="tc-dim">${t.troph.length ? `${t.troph.length} ${t.troph.length === 1 ? 'title' : 'titles'} won · ${(n => n + (n === 1 ? ' trophy' : ' trophies'))(t.troph.reduce((a, x) => a + x.wins.length, 0))} lifted<span class="tc-cabhint"> · tap a trophy</span>` : 'Win a league or a knockout and the trophy goes here. Your best cards sit in the case.'}</p>`; }
  function cabDetail(T, got) { return `<b>${esc(T.n)}</b>${got.wins.map(w => `<div class="tc-plate"><span>${new Date(w.at).toLocaleDateString()}</span><span>${w.opp ? 'Final v ' + esc(w.opp) : ''} ${esc(w.score)}</span><span>${w.avg ? 'Avg ' + w.avg : ''}${w.co ? ' · High out ' + w.co : ''}</span></div>`).join('')}`; }
  // display case: best six cards, legendary first
  function cabBest(t) { const ord = ['legendary', 'epic', 'rare']; return Object.keys(t.own).map(id => CARD[id]).filter(c => c && ord.includes(c.rarity)).sort((a, b) => ord.indexOf(a.rarity) - ord.indexOf(b.rarity) || a.no - b.no).slice(0, 6); }
  // 3D cabinet (tc/cab3d.js) with the wall case as a strip of cards below; the painted 2D cabinet is the fallback
  function cabinet() {
    const t = st();
    if (!window.TC_CAB3D || /[?&]cab2d=1/.test(location.search) || window.TC_CAB2D) return cabinet2D();
    const el = sheet('tc-cab tc-cab-3d', `<div class="tc-cabwrap tc-cab3"></div><div class="tc-cabinfo">${cabTitle(t)}<div class="tc-cabdet" id="tcCabDet"></div><div class="tc-case"><div class="tcpk__kicker">In the case</div><div class="tc-casestrip"></div></div></div>`);
    const det = el.querySelector('#tcCabDet');
    const trophies = D.TROPHIES.map((T, i) => { const got = t.troph.find(x => x.id === T.id); return got && { id: T.id, slot: i, name: T.n, count: got.wins.length }; }).filter(Boolean);
    let cab = null;
    try { cab = TC_CAB3D.mount(el.querySelector('.tc-cab3'), { trophies, onPick: id => { const T = D.TROPHIES.find(x => x.id === id), got = T && t.troph.find(x => x.id === T.id); det.innerHTML = got ? cabDetail(T, got) : ''; } }); } catch (e) { console.warn('cab3d', e); cab = null; }
    if (!cab) { el.remove(); return cabinet2D(); }
    const x = el.querySelector('.tc-x'), close0 = x.onclick; x.onclick = () => { try { cab.dispose(); } catch (e) {} close0(); };
    const strip = el.querySelector('.tc-casestrip'), best = cabBest(t);
    if (!best.length) strip.innerHTML = '<p class="tc-dim">Your best rare, epic and legendary cards go on show here.</p>';
    best.forEach(c => { const k = TCC.card(c); k.classList.add('is-flipped', 'is-mini'); k.onclick = () => inspect(c); strip.appendChild(k); });
    el._cab = cab; return el;
  }
  // shelf slots on hub_cabinet.webp (fractions of the image), measured from the art
  const SHELF = [ // bottom shelf: club night, club champs, regional; middle: DPNZ, Trans-Tasman, Pro Tour; top centre: the Palace
    { x: .232, y: .70, w: .145 }, { x: .372, y: .70, w: .145 }, { x: .512, y: .70, w: .145 },
    { x: .232, y: .495, w: .145 }, { x: .372, y: .495, w: .145 }, { x: .512, y: .495, w: .145 },
    { x: .372, y: .322, w: .2 }];
  const CASE = [{ x: .779, y: .316 }, { x: .896, y: .316 }, { x: .779, y: .419 }, { x: .896, y: .419 }, { x: .779, y: .529 }, { x: .896, y: .529 }];
  function cabinet2D() {
    const t = st();
    const el = sheet('tc-cab', `<div class="tc-cabwrap"><img class="tc-cabimg" src="assets/cards/hub_cabinet.webp" alt=""><div class="tc-cablayer"></div></div><div class="tc-cabinfo">${cabTitle(t)}<div class="tc-cabdet" id="tcCabDet"></div></div>`);
    const lay = el.querySelector('.tc-cablayer');
    D.TROPHIES.forEach((T, i) => {
      const got = t.troph.find(x => x.id === T.id); if (!got) return;
      const s = SHELF[i]; const b = document.createElement('button'); b.type = 'button'; b.className = 'tc-tro'; b.style.left = (s.x * 100) + '%'; b.style.top = (s.y * 100) + '%'; b.style.width = (s.w * 100) + '%';
      b.innerHTML = `<img src="assets/cards/${T.img}.webp" alt="${esc(T.n)}">${got.wins.length > 1 ? `<em>×${got.wins.length}</em>` : ''}`;
      b.onclick = () => { lay.querySelectorAll('.tc-tro').forEach(x => x.classList.toggle('sel', x === b)); el.querySelector('#tcCabDet').innerHTML = cabDetail(T, got); };
      lay.appendChild(b);
    });
    cabBest(t).forEach((c, i) => { const s = CASE[i]; const k = TCC.card(c); k.classList.add('is-flipped', 'is-mini', 'tc-incase'); k.style.left = (s.x * 100) + '%'; k.style.top = (s.y * 100) + '%'; k.onclick = () => inspect(c); lay.appendChild(k); });
    return el;
  }

  // ---------- exhibition nights ----------
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function activeExh() { const e = st() && st().exh.active; return e && e.tries > 0 && e.weeksLeft > 0 ? e : null; }
  function exhibitionTick() {
    const c = career && career(); if (!c || c.run || !c.season) return; const t = st(); const E = t.exh;
    const wk = `${c.tier}:${c.season.n || 0}:${c.season.week || 0}`;
    const force = /[?&]exh=1/.test(location.search) && !E.active;
    if (E.lastWk === wk && !force) return;
    const isNewWeek = E.lastWk && E.lastWk !== wk; E.lastWk = wk; E.weeks = (E.weeks || 0) + (isNewWeek ? 1 : 0);
    if (E.active && isNewWeek) { E.active.weeksLeft--; if (E.active.weeksLeft <= 0 || E.active.tries <= 0) { E.active = null; E.since = 0; } }
    if (E.active) { keep(); return; }
    E.since = (E.since || 0) + (isNewWeek ? 1 : 0);
    // rare: ~7% a week, never within 8 weeks of the last one, legends you have beaten come round less
    const roll = hash(wk + (save.name || ''));
    if (force || (E.since >= 8 && roll < .07)) {
      const pool = D.LEGENDS.filter(l => !(E.beaten || {})[l.id]); const L = (pool.length ? pool : D.LEGENDS)[Math.floor(hash(wk + 'L') * (pool.length || D.LEGENDS.length))];
      E.active = { id: L.id, tries: 3, weeksLeft: 3, venue: (TIERS[c.tier] || TIERS[0]).venue }; E.since = 0;
      setTimeout(() => poster(E.active, L, true), 600);
    }
    keep();
  }
  function poster(ex, L, isNew) {
    const el = sheet('tc-poster', `<div class="tc-post"><img src="assets/cards/exh_poster.webp" alt=""><div class="tc-post-t"><small>${isNew ? 'Just announced' : 'Exhibition night'}</small><b>${esc(L.name)}</b><em>"${esc(L.nick)}"</em><span>Live at ${esc(ex.venue)}</span></div><div class="tc-post-b"><span>${esc(L.blurb)}</span><span>Best of 3 legs · plays near a ${L.avg} average · ${ex.tries} ${ex.tries === 1 ? 'chance' : 'chances'} in the next ${ex.weeksLeft} weeks · uses your spare night</span></div></div>
      <div class="tc-stakes"><div><b>Best of 3</b><small>legs</small></div><div><b>${ex.tries} ${ex.tries === 1 ? 'try' : 'tries'}</b><small>in ${ex.weeksLeft} weeks</small></div><div class="tc-st-card"><i class="tc-st-mini" data-card="${L.card}"></i><span><b>${esc(L.nick)}</b><small>foil card</small></span></div></div>
      <div class="tc-post-act"><button type="button" class="tcpk__btn tcpk__btn--go" id="tcPGo">Accept invite</button><button type="button" class="tcpk__later" id="tcPLater">Not tonight</button></div>`);
    { const m = el.querySelector('.tc-st-mini'); if (m) { const k0 = TCC.card(CARD[m.dataset.card]); k0.classList.add('is-flipped', 'is-mini'); m.appendChild(k0); } }
    el.querySelector('#tcPLater').onclick = () => el.querySelector('.tc-x').click();
    el.querySelector('#tcPGo').onclick = () => {
      el.querySelector('.tc-x').click(); const c = career();
      try { beginMatch({ mode: 'career', tier: c.tier, p0: save.name || 'You', oppName: L.name, oppAvg: L.avg, legs: 3, purse: 0, local: true, tcExh: L.id }); } catch (e) { console.warn('exh start', e); }
    };
  }
  function exhibitionResult(s0, won) {
    const t = st(), E = t.exh, L = D.LEGENDS.find(l => l.id === s0.tcExh); if (!L) return;
    if (E.active && E.active.id === L.id) E.active.tries--;
    if (won) {
      E.beaten = E.beaten || {}; E.beaten[L.id] = Date.now(); E.active = null;
      grant(L.card, 'exhibition'); unlockCos(L.cos, 'exh:' + L.id);
      if (t.srv) { (t.q = t.q || []).push({ g: 'exh:' + L.id + ':win', c: L.card, cos: L.cos }); srvSync(); }
      const id = 'exh_' + L.id;
      if (!ACH.find(a => a.id === id)) ACH.push({ id, n: 'Beat ' + L.name, d: `Win an exhibition against ${L.name}`, t: 'L', ic: '🏆' });
      try { achUnlock(id); } catch (e) {}
      toast('Exhibition won', 'You beat ' + L.name, `${L.nick} foil card + title "${D.COS[L.cos].n}"`, 'legendary');
    } else {
      if (!t.own.ticket) { grant('ticket', 'exhibition'); if (t.srv) { (t.q = t.q || []).push({ g: 'exh:ticket', c: 'ticket' }); srvSync(); } toast('Exhibition', 'Lost to ' + L.name, 'You kept the ticket. Commemorative card added.', 'common'); }
      else toast('Exhibition', 'Lost to ' + L.name, E.active && E.active.tries > 0 ? `${E.active.tries} ${E.active.tries === 1 ? 'chance' : 'chances'} left` : 'The legend has left town', 'common');
    }
    keep();
  }
  // re-register exhibition achievements already earned so the grid shows them
  try { const t0 = typeof save !== 'undefined' && save && save.tc && save.tc.exh && save.tc.exh.beaten; if (t0) Object.keys(t0).forEach(id => { const L = D.LEGENDS.find(l => l.id === id); if (L && !ACH.find(a => a.id === 'exh_' + id)) ACH.push({ id: 'exh_' + id, n: 'Beat ' + L.name, d: `Win an exhibition against ${L.name}`, t: 'L', ic: '🏆' }); }); } catch (e) {}

  // ---------- in the zone (feel only, maths unchanged) ----------
  let zoneOn = false, zoneTimer = 0;
  function zone(streak) {
    const want = streak >= 3 && S && !S.done;
    if (want === zoneOn) return; zoneOn = want;
    document.body.classList.toggle('tc-zone', want);
    try { crowdSet(want ? .03 : (S && S.tier ? S.tier.crowd : .2)); } catch (e) {}
    clearInterval(zoneTimer);
    if (want) zoneTimer = setInterval(() => { try { if (!zoneOn) return; sfxHeart(); } catch (e) {} }, 820);
  }
  window.TC_API = { oppWalk, trades, openPack, exhResult: exhibitionResult, sync: () => srvSync(), maxText, award, choose, openPicks, grant, equip, binder, loadout, cabinet, cabinet2D, tiersView, st, FX, zone, addTrophy, poster, D };
})();
