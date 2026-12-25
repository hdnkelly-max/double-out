/* S5 LOOK · THE BROADCAST (hud agent, 24 Dec). Everything drawn over the match, as one TV graphics package:
     1 the layout     TOPS_LAYOUT   the board runs full-bleed to the top of the screen, the header is laid over its dark surround (no header bar)
     2 the dock       TOPS_HUDVIEW  two rows and one strip; the thrower's row is the big one and holds the three darts
     3 the split line #huSplit      the line between board and player. Every banner (visit score, 100, 140, 180, bust, game shot, deciding leg) stands
                                    up from that line, over the lower beds, so nothing ever sits on treble 20
     4 the face-off   TOPS_FACEOFF  the pre-match screen (tc/s4intro.js keeps the waiting, the hold, the tap and the events)
     5 the level      body.hv0 .. hv6, one accent per venue; every trim in 40hud.css reads --hu-acc
   Presentation only: nothing here writes to S, the save, the throw, the ring or a timer the game waits on.
   Layout is exposed as CSS variables (the game's own --lk-* plus --hu-sy = the y of the split line, --hu-top = the safe top inset). */
(function () {
  'use strict';
  if (!window.TOPS_LOOK) return;
  const root = document.documentElement, $id = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 1 the layout ----------
     Before: header bar (44) / board / player / dock. After: board from y 0 with the header over it / player / dock. The board pane gains the header's
     44 px and the notch, so the board is drawn bigger (its size follows min(width, pane height)): 390x844 with a notch 305 -> 350 px across, 360x640 216 -> 255.
     The pull pad stays the player pane less 10 px a side, and is never smaller than it was on a short phone. */
  /* the header stands on the top of the board pane, so the camera is lifted by a share of it: what you aim at sits in the middle of the board you can see, and on the
     treble 20 the 5, 20 and 1 come out whole under the bar. Metres to add to the camera's height; y = how far above the bull it looks now, vis = metres the pane shows, h and hdr in px.
     Same scale, same drag: only the height moves, never during a pull (the aim camera stands still then). It lets go while a ton or a win is held, whose graphics need the lower half */
  window.TOPS_BOARDLIFT = (y, vis, h, hdr) => {
    const px = h / Math.max(.01, vis), t = Math.max(0, Math.min(1, (y * 1000 - 35) / 55)), base = hdr / 2, need = Math.min(h * .22, hdr + 8 - (h / 2 - (.212 - y) * px));
    let s = base + Math.max(0, need - base) * t * t * (3 - 2 * t);
    try { const H = window.TOPS_FEEL && TOPS_FEEL.dbg && TOPS_FEEL.dbg().hold; if (H && (H.z >= .2 || H.z < 0)) s *= 1 - Math.max(0, Math.min(1, H.k)); } catch (e) {}
    return s / px; };
  window.TOPS_LAYOUT = function (R, o) {
    const W = o.W, H = o.H, sat = o.sat | 0, safeB = o.safeB | 0, st = o.st, set = (k, v) => st.setProperty(k, v + 'px');
    if (o.phone) {
      const hdr = 44 + sat, sb = H < 700 ? 136 : 132, U = Math.max(300, H - sb - safeB);
      const b = Math.max(190, Math.round(Math.min(U * .612, W * 1.06 + sat * .3, U - 220)));
      Object.assign(R, { hdr, sb, pull: safeB, pad: 0, diam: Math.round(Math.min(W, b) * .897), board: { x: 0, y: 0, w: W, h: b }, player: { x: 0, y: b, w: W, h: U - b } });
    } else {
      const hdr = 48 + sat, sb = H < 500 ? 96 : 112, bh = Math.max(200, H - sb - safeB), bw = Math.round(W * 840 / 1440);
      Object.assign(R, { hdr, sb, pull: safeB, pad: 0, diam: Math.round(Math.min(bw, bh) * .842), board: { x: 0, y: 0, w: bw, h: bh }, player: { x: bw, y: 0, w: W - bw, h: bh } });
    }
    set('--lk-hdr', R.hdr); set('--lk-sb', R.sb); set('--lk-pull', R.pull); set('--lk-pad', R.pad); set('--lk-diam', R.diam);
    set('--lk-bw', R.board.w); set('--lk-by', R.board.y); set('--lk-bh', R.board.y + R.board.h - R.hdr);   /* --lk-hdr + --lk-bh stays 'the foot of the board pane', which is how every older rule uses the pair */
    set('--lk-px', R.player.x); set('--lk-py', R.player.y); set('--lk-pw', R.player.w); set('--lk-ph', R.player.h);
    set('--hu-sy', R.board.y + R.board.h); set('--hu-top', sat);
    return R;
  };

  /* ---------- 5 the level ---------- */
  let lvCls = '';
  const tierNo = () => { try { const i = TIERS.indexOf(S.tier); return Math.max(0, Math.min(6, i < 0 ? 0 : i)); } catch (e) { return 0; } };
  function level(i) { const c = 'hv' + i; if (c === lvCls && root.classList.contains(c)) return; for (let k = 0; k < 7; k++) root.classList.toggle('hv' + k, k === i); lvCls = c; }

  /* ---------- 2 the dock ---------- */
  let seenDarts = 0, seenKey = '';
  const chips = (r, alt) => r.map((x, k) => `<b class="${k === r.length - 1 ? 'db' : ''}${alt ? ' a' : ''}">${esc(x === 'BULL' ? 'Bull' : x)}</b>`).join('');
  const wob = i => { try { const P = S.pub, d = P && P.p[i]; return d ? { lv: Math.min(8, d.lvl | 0), cards: (P.cards && P.cards.n[S.p[i].key]) | 0 } : null; } catch (e) { return null; } };   // Games night: how wobbly, how many cards
  window.TOPS_HUDVIEW = function (d) {
    icons(); const S = d.S, z = d.z, bull = !!S.bull, act = bull ? -1 : S.cur, upB = bull && !(S.cur === 0 && S.bull.me != null) ? S.cur : -1, N = S.p.length; level(tierNo());
    const sides = S.teams ? [[0, 2], [1, 3]].map(a => a.filter(i => S.p[i])) : S.p.map((_, i) => [i]), many = sides.length > 2, on = sides.findIndex(a => a.includes(act));
    // a dart that landed since the last draw drops into its slot; a redraw of the same visit does not play it again
    const key = act + '|' + (S.turnN | 0), n = S.visit.length; if (key !== seenKey) { seenKey = key; seenDarts = 0; } const fresh = n > seenDarts ? n - 1 : -1; seenDarts = n;
    if (n && S.visit.every(v => v.label === 'T20') && !S.p[act].ai) TOPS_180.warm();
    const slots = `<div class="bsl" aria-label="Darts this visit">${[0, 1, 2].map(k => { const v = S.visit[k]; const nw = k === fresh ? ' nw' : '';
      return v ? `<i class="d${v.bust ? ' bu' : /^T/.test(v.label) ? ' tr' : ''}${nw}">${v.bust ? 'Bust' : esc(v.label === 'BULL' ? 'Bull' : v.label === 'MISS' ? 'Miss' : v.label)}</i>` : `<i class="${!d.over && k === n ? 'nx' : ''}"></i>`; }).join('')}</div>`;
    const lr = d.lr, label = a => S.teams ? a.map(i => d.nm1(d.nameOf(S.p[i]))).join(' & ') : d.label(a[0]);
    const stat = a => { const i = a[0], p = S.p[i], live = a.includes(act), av = S.teams && live ? act : i; if (d.pair) return d.sub(i);
      const last = !live && lr && a.some(k => lr.who === d.nameOf(S.p[k])) && !lr.won ? ` <em class="blv${lr.bust ? ' bust' : ''}">Last <u>${lr.bust ? 'Bust' : lr.tot}</u></em>` : '', w = wob(i);
      const both = !!(w && w.cards && +w.lv > 0), extra = w ? `${w.cards && !(+w.lv > 0) ? '' : ` <em class="wb">Wobble <u>${w.lv}</u></em>`}${w.cards ? ` <em class="cd"><u>${w.cards}</u> card${w.cards === 1 ? '' : 's'}</em>` : ''}` : i === 0 && d.hr > 100 && !S.local ? ` <em class="bhr${S.hr > 105 ? ' hot' : ''}">♥ <u>${d.hr}</u></em>` : '';
      return `${both ? '' : `<em class="av1">Avg <u>${d.avgOf(S.p[av], av)}</u></em>`}${w && w.cards ? '' : last}${extra}`; };   /* room for three facts at most on a phone: a wobble of nothing goes first, then the last visit, then the average */
    const cell = (v, l, c) => `<span class="bn${c || ''}"><small>${l}</small>${v}</span>`;
    const row = a => { const i = a[0], live = a.includes(act), nm = label(a), p = S.p[i], up = S.teams && live ? d.nm1(d.nameOf(S.p[act])) : '';
      return `<div class="brow${live || a.includes(upB) ? ' on' : ''} ${i ? 'op' : 'me'}${p.left ? ' left' : ''}"><span class="bmk"></span><div class="bnm"><div class="bnl"><b class="${nm.length > 14 ? 'xl' : nm.length > 9 ? 'lg' : ''}">${esc(nm)}</b><small>${up ? `<em><u>${esc(up)}</u> to throw</em>` : stat(a)}</small></div>${live ? slots : ''}</div>`
        + (z ? cell(z.won[i] || 0, 'Sets', ' s') : '') + cell(p.legs || 0, 'Legs') + `<span class="bsc">${p.score}</span></div>`; };
    // three to five players: the thrower's row, then everyone else side by side in throwing order
    const rest = () => { const from = on < 0 ? 0 : on + 1, a = sides.map((_, k) => sides[(from + k) % sides.length]).filter(q => !q.includes(act)); let nx = on >= 0;
      return `<div class="hp-rest n${a.length}">${a.map(q => { const i = q[0], p = S.p[i], w = wob(i), next = nx && !p.left; if (next) nx = false;
        return `<span class="hp-c${i === upB ? ' on' : ''}${i === 0 ? ' me' : ''}${p.left ? ' left' : ''}"><small>${esc(d.first(p))}${next ? ' <em>next</em>' : ''}</small><b>${p.score}</b><i>${p.legs || 0}</i>${w ? `<u style="--w:${w.lv / 8}"></u>` : ''}</span>`; }).join('')}</div>`; };
    const last = document.body.classList.contains('dcd-on'), need = last ? 'Deciding leg' : z ? `Set ${z.setNo || 1}, leg ${d.legNo}` : `${d.pair ? 'Pairs, leg ' : 'Leg '}${d.legNo}`, ft = z ? `first to ${z.toWin} sets` : d.need === 1 ? 'one leg' : `first to ${d.need}`;
    const st = bull ? '' : d.stake(S.cur), F = window.TOPS_FEEL; let strip, cls = '';
    if (bull) { cls = ' bl'; strip = '<span class="bt"><b>Nearest the bull</b> throws first</span>'; }
    else if (d.mine && d.opened && d.left && st && d.oneDart(d.s)) { cls = ' pr'; strip = `<span class="bt"><b>${st === 'set' ? 'Set dart' : 'Match dart'}</b></span><span class="bco"><b class="db">${d.dbl(d.s) === 'BULL' ? 'Bull' : d.dbl(d.s)}</b></span>`; }
    else if (d.sug) { const own = d.mine || d.mateT; cls = ' hh' + (own ? '' : ' op');
      strip = `<span class="bhint${own ? '' : ' op'}"><span class="hl"><i class="hk">${own ? 'Out' : `${esc(d.first(S.p[S.cur]))} needs ${d.s}`}</i>${chips(d.sug)}</span>`
        + (d.alt ? `<button type="button" class="hl hlt" data-s4alt="${esc(d.alt.join(' '))}" aria-label="Aim for ${esc(d.alt.join(' '))}"><i class="hk">or</i>${chips(d.alt, 1)}</button>` : '') + '</span>'
        + (d.rtOn ? `<button type="button" class="bmore" data-s4more aria-expanded="${d.hudRt}" aria-label="More routes">More</button>` : ''); }
    else if (d.over && act >= 0 && !S.done && S.p[act].score > 0) { cls = ' ov'; const nx = d.pair ? '' : (() => { for (let k = 1; k <= N; k++) { const q = (act + k) % N; if (!S.p[q].left) return q; } return act; })();   // the visit is in: say who is next, not that something is loading
      strip = `<span class="bt">${nx === '' ? 'Next to throw' : nx === 0 && !S.local ? '<b>You</b> to throw' : `<b>${esc(d.first(S.p[nx]))}</b> to throw`}</span>`; }
    else { const t = [S.p[0].t180 || 0, S.p[1].t180 || 0];
      strip = `<span class="bt${last ? ' dc' : ''}"><b>${need}</b> ${last ? 'winner takes it' : ft}</span>${!d.mine && F && F.oppHint ? '<span class="b18"><u>Tap to speed up</u></span>' : d.purse ? `<span class="bmm">$${d.purse.toLocaleString('en-NZ')} to the winner</span>` : d.pair || many ? '' : `<span class="b18">180s <u>${t[0]}</u><i></i><u>${t[1]}</u></span>`}`; }
    return `<div class="hp${bull ? ' bull' : ''}${z ? ' sets' : ''}${many ? ' many' : ''}">${many ? (bull ? rest() : row(sides[on]) + rest()) : row(sides[0]) + row(sides[1])}<div class="bft${cls}">${strip}</div></div>`;
  };

  /* the dock and the words agree on whose throw it is: after the bull the game named the first thrower 1.5 s before its next redraw, so 'YOU THROW FIRST' stood over a red row on the other man.
     The dock is drawn again before any band is said, and whenever the thrower changes or the bull ends */
  { const draw = () => { try { if (window.TOPS_S4BUG) TOPS_S4BUG.render(); } catch (e) {} }; let k0 = '';
    try { if (typeof LOOK !== 'undefined' && LOOK.band) { const _b = LOOK.band; LOOK.band = function () { draw(); return _b.apply(this, arguments); }; } } catch (e) {}
    setInterval(() => { try { const k = S && !S.done ? (S.bull ? 'b' : 'm') + S.cur : ''; if (k !== k0) { k0 = k; if (k) draw(); } } catch (e) {} }, 100); }

  /* ---------- 3 the split line, and what stands on it ---------- */
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty'];
  const say = n => { const h = Math.floor(n / 100), r = n % 100, t = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : ''); return (h ? 'one hundred' + (r ? ' and ' : '') : '') + t; };
  // v11.js draws the number, picks the band (white 0-59, silver 60-99, gold 100+), times it and clears it; this only sets what is in it
  window.TOPS_HUDSTAMP = function (el, n, band, sub, who) {
    const ton = n >= 100, nm = who ? esc(String(who)) : '';
    el.className = band + (ton ? ' ton' : '') + (n >= 140 ? ' v140' : '') + (who ? ' opp' : '');
    el.innerHTML = ton ? `<div class="vs-n"><i>${n}</i></div><div class="vs-w"><b>${say(n)}</b>${nm ? `<small class="vs-who">${nm}</small>` : sub ? `<small class="vs-left">${esc(sub)}</small>` : ''}</div>`
      : `<div class="vs-w">${nm ? `<small class="vs-who">${nm}</small>` : sub ? `<small class="vs-left">${esc(sub)}</small>` : ''}</div><div class="vs-n"><i>${n}</i></div>`;
  };
  /* 180: brass numerals (blender/jobs/hud180.py), stood on the split line, under the three darts. One picture of the metal in the room's dim light and seven of light alone: five from a
     strip lamp at five places, so a cross-fade walks the shine across the real bevels, and one from behind, tinted here with the level's colour.
     0 nothing moves · 100 the picture pushes in 4 % (look-feel's own camera does it when that branch is in) · 350 the metal lands · 650 the crowd's lights go and it holds · 1550 out · 1850 gone */
  const M180 = 's4/look/hud/m180_', a180 = n => { const u = M180 + n + '.webp'; try { const h = (window.TOPS_S3V || {})[u]; return h ? u + '?v=' + h : u; } catch (e) { return u; } };
  let warm180 = 0;
  window.TOPS_180 = {
    warm() { if (warm180) return; warm180 = 1; ['base', 'k0', 'k1', 'k2', 'k3', 'k4', 'rim'].forEach(n => { const i = new Image(); i.decoding = 'async'; i.src = a180(n); }); },
    html: () => `<i class="m-room"></i><div class="mx-nm m180"><i class="m-sh"></i><div class="m-ty"><div class="m-in" style="-webkit-mask-image:url(${a180('base')});mask-image:url(${a180('base')})"><img src="${a180('base')}" alt="">${[0, 1, 2, 3, 4].map(k => `<img class="k k${k}" src="${a180('k' + k)}" alt="">`).join('')}</div><i class="rim" style="-webkit-mask-image:url(${a180('rim')});mask-image:url(${a180('rim')})"></i></div><b>180</b><small>MAXIMUM</small></div>`,
    play(d) {
      const still = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
      setTimeout(() => { if (!d.isConnected) return; try { if (window.TOPS_ROOM) { TOPS_ROOM.pulse('b', 3, 950); TOPS_ROOM.pulse('a', 1.7, 700); } } catch (e) {} }, 640);
      if (!still && !window.TOPS_FEEL) { const sc = $id('scene'); if (sc) { sc.classList.remove('hu-push'); void sc.offsetWidth; sc.classList.add('hu-push'); setTimeout(() => sc.classList.remove('hu-push'), 1900); } }
    } };
  // the pictures are fetched when a visit could still be a 180: from the first treble 20 of a visit, never at the start of a match
  function furniture() {
    if ($id('huSplit') || !document.body) return;
    const s = document.createElement('div'); s.id = 'huSplit'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i>'; document.body.appendChild(s);
  }
  /* chat and rules lose their emoji and words and become two of the look's own icons beside the menu (the words stay for a screen reader) */
  const IC = { btnChat: ['Quick chat', '<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H11l-4.500 4v-4h0a2 2 0 0 1-2-2z"/>'], btnRules: ['Pub rules', '<path d="M6.500 8.500h9V18a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/><path d="M15.500 10.500H17a2 2 0 0 1 2 2V14a2 2 0 0 1-2 2h-1.500M6.500 8.500a2.300 2.300 0 0 1 1-4.300 3.200 3.200 0 0 1 5.800-.200 2.300 2.300 0 0 1 2.200 4.500M9.500 12v4.500M12.500 12v4.500"/>'] };
  const icons = () => { for (const id in IC) { const b = $id(id); if (b && !b.dataset.hu) { b.dataset.hu = 1; b.setAttribute('aria-label', IC[id][0]); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[id][1]}</svg>`; } } };
  if (document.body) furniture(); else document.addEventListener('DOMContentLoaded', furniture);

  /* ---------- 4 the face-off ---------- */
  const PLATE = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'];
  const asset = p => { try { return (window.TOPS_MBP || (u => u))(p); } catch (e) { return p; } };
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  // what is on the line tonight: the event's own winner's prize (the number the hub shows), a tour card at Q-School
  function stake() { try { const C = window.TOPS_CIRCUIT; if (!C || !S || !S.s3) return ''; const e = C.eventOf(S.s3.id); if (!e) return ''; if (e.card) return 'Tour Card'; const p = C.prizeFor(e, 'W'); return p > 0 ? money(p) : ''; } catch (e) { return ''; } }
  // the cast's studio still (branch look-cast): a URL now, '' while it is being recoloured, null when there is none for this person
  function art(look, name) { try { const A = window.TOPS_CASTART; if (!A || !A.now || !A.keyFor) return null; const mine = look === save.look, k = A.keyFor(name, look); return A.now(k, 'bust', mine ? look : null, mine); } catch (e) { return null; } }
  // everybody was shot looking to the left of the picture: the left man is turned round so they face each other, unless there is lettering on his chest
  const turns = () => false;   /* 25 Dec: every shirt has print on it now, and a mirrored man wears TOPS backwards. Nobody is turned */
  /* the walk-on effect a player owns (lightning, lasers, smoke, the saltire) plays on the poster as his half comes in: his side only, about a second, behind the figures and
     in front of the room, so it is never over a face or a name. You first; a mate online after you, his half held back for it. A tap closes the poster and it with it */
  const FXMS = 1000, FXAT = 160;
  function owned(el, opts) {
    const F = window.TC_FX, ps = S && S.p; if (!F || !F.stop || !F.node || !ps || ps.length < 2) return; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const at = i => { const L = i ? ps[i].look : save.look, k = L && L.cel && L.cel.walkon; return k && F.MAP[k] ? (k === 'walk_smoke' ? 'walk_lasers' : k) : null; };   /* smoke has no floor to rise from on a poster: its owner gets the lasers */
    const J = ps.map((p, i) => [i, at(i)]).filter(j => j[1]); if (!J.length) return;
    const card = el.querySelector('.fo'), vs = el.querySelector('.vs'), pl = [...el.querySelectorAll('.pl')], N = ps.length, wait = N === 2 && J.length === 2 ? FXMS - 260 : 0; if (!card || !vs) return;
    if (wait) el.style.setProperty('--fo-op', wait + 'ms');
    let c = null, over = false; const home = () => { if (over) return; over = true; window.removeEventListener('s4intro:done', home); F.stop(); if (c) { c.classList.remove('fo-fx'); c.style.webkitMaskImage = c.style.maskImage = c.style.clipPath = ''; if (c.parentNode !== document.body) document.body.appendChild(c); } };
    window.addEventListener('s4intro:done', home);   /* the canvas belongs to the match: it goes back before the poster leaves the page */
    J.forEach(([i, k], n) => setTimeout(() => { if (over || !el.isConnected) return home(); F.stop(); c = F.node(); if (c.parentNode !== card) card.insertBefore(c, vs); c.classList.add('fo-fx');
      { const top = card.getBoundingClientRect(), nm = Math.min(...pl.map(q => { const e = q.querySelector('.pt-n'); return e ? e.getBoundingClientRect().top : top.bottom; })); c.style.clipPath = `inset(0 0 ${Math.max(0, Math.round(top.bottom - nm + 20))}px 0)`; }   /* the picture above the names, nothing lower */
      const a = i / N * 100, b = (i + 1) / N * 100, m = `linear-gradient(90deg,${i ? `transparent ${a - 14}%,#000 ${a + 14}%` : '#000 0'},${i < N - 1 ? `#000 ${b - 14}%,transparent ${b + 14}%` : '#000 100%'})`; c.style.webkitMaskImage = m; c.style.maskImage = m;
      F.run(k, ''); F.lines(); const f = pl[i]; if (f) { f.classList.add('fxon'); setTimeout(() => f.classList.remove('fxon'), FXMS); } if (n === J.length - 1) setTimeout(home, FXMS); }, FXAT + n * (N === 2 ? wait : FXMS)));
  }
  window.TOPS_FACEOFF = {
    fx: owned,
    html(o, p0, p1, opts, face) {
      const lv = (() => { try { return Math.max(0, Math.min(6, opts.tier != null ? opts.tier | 0 : tierNo())); } catch (e) { return 0; } })(); level(lv); o.look5 = lv;
      const cls = n => n.length > 15 ? ' xl' : n.length > 9 ? ' long' : '';
      const fig = (look, nm, me) => { const u = art(look, nm); return u ? `<img class="pt cast${me && turns(look, nm) ? ' flip' : ''}" src="${esc(u)}" alt="">` : face(look, nm, opts.tier); };
      const gap = !(S && S.p && S.p.length > 2) && !!o.them && (o.meAvg == null) !== (o.themAvg == null);   /* one of them has no average yet: keep its line, so both names stand on one line */
      const side = (c, nm, look, a, tag) => `<div class="pl ${c}"><div class="ph">${fig(look, nm, c === 'me')}</div><div class="pt-n"><b class="nm${cls(nm)}">${esc(nm)}</b>${a == null ? (gap ? '<span class="av" style="visibility:hidden" aria-hidden="true">0</span>' : '') : `<span class="av"><small>${opts.pairs ? 'Team average' : 'Average'}</small>${a.toFixed(1)}</span>`}</div></div>`;
      const ps = (() => { try { return S && S.p && S.p.length > 2 ? S.p : null; } catch (e) { return null; } })(), mates = ps ? ps.map((p, i) => side(i % 2 ? 'op' : 'me', i ? (p.disp || p.name || '').split(' ')[0] : o.me, i ? p.look : save.look, null)).join('') : '';
      const st = o.boss ? '' : stake(), bg = `${asset(`s3/plates/${PLATE[lv]}_walk.webp`)}`, nw = window.TOPS_ART ? TOPS_ART(`venues/${PLATE[lv]}_walk.webp`, '') || TOPS_ART(`venues/${PLATE[lv]}_oche.webp`, '') : '';   /* the rendered room when it is in the build, else today's plate */
      return `<div class="card fo" role="dialog" aria-label="Match intro"><div class="fo-bg" style="background-image:${nw ? `url(${nw}),` : ''}url(${bg})"></div><div class="fo-sh"></div>
        <div class="hdr">${o.boss || o.round ? `<span class="t">${esc(o.boss ? 'Mini boss' : o.round)}</span>` : ''}<div class="evn${o.ev.length > 20 ? ' long' : ''}">${esc(o.ev)}</div><span class="ev">${esc(o.at)}</span></div>
        <div class="vs${o.them ? '' : ' solo'}${mates ? ' many' : ''}">${mates || side('me', o.me, save.look, o.meAvg)}${!mates && o.them ? `<i class="v">V</i>${side('op', o.them, p1 && p1.look, o.themAvg)}` : ''}</div>
        <div class="fo-ft"><div class="fo-row"><div class="fm${o.fmt.length > 22 ? ' long' : ''}">${esc(o.fmt)}</div>${st ? `<div class="stk"><small>Winner takes</small><b>${esc(st)}</b></div>` : ''}</div>${o.rule ? `<div class="rule">${esc(o.rule)}</div>` : ''}${o.fact ? `<div class="fact">${esc(o.fact)}</div>` : ''}<div class="go"><span>Tap to start</span></div></div></div>`;
    },
    /* the figures: the cast's own art when it is in, else the game's throwing-pose render (transparent, 480x600), drawn once each in an idle moment after the
       entrance so nothing stutters; the small portrait stands in until then and stays if the render is not ready */
    mount(el, o, p0, p1, opts) {
      try { owned(el, opts); } catch (e) { console.warn('poster effect', e); }
      const many = el.querySelector('.vs.many') && S && S.p, jobs = many ? S.p.map((p, i) => [`.pl:nth-child(${i + 1}) .ph`, i ? p.look : save.look, i ? p.name : o.me]) : [['.pl.me .ph', save.look, o.me], ['.pl.op .ph', p1 && p1.look, o.them]]; let tries = 0;
      const step = () => { if (!el.isConnected || el.classList.contains('out')) return; const j = jobs[0]; if (!j) return; const ph = j[2] && el.querySelector(j[0]);
        if (!ph || ph.querySelector('.cast,.cut')) { jobs.shift(); return step(); }
        let u = null; try { u = art(j[1], j[2]); } catch (e) {} const cast = !!u; if (u === null) try { u = V.heroShot(j[1], j[2], opts.tier); } catch (e) {}
        if (u) { const im = new Image(); im.alt = ''; im.className = cast ? 'pt cut cast' + (turns(j[1], j[2]) ? ' flip' : '') : 'pt cut'; im.onload = () => { if (!ph.isConnected) return; ph.appendChild(im); requestAnimationFrame(() => ph.classList.add('has-cut')); }; im.src = u; jobs.shift(); tries = 0; setTimeout(step, 60); }
        else if (++tries < 30) setTimeout(step, 300); else { jobs.shift(); tries = 0; setTimeout(step, 60); } };
      setTimeout(step, 720);
    }
  };
})();
