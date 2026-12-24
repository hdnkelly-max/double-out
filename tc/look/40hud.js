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
  window.TOPS_HUDVIEW = function (d) {
    const S = d.S, z = d.z, bull = !!S.bull, act = bull ? -1 : S.cur; level(tierNo());
    // a dart that landed since the last draw drops into its slot; a redraw of the same visit does not play it again
    const key = act + '|' + (S.turnN | 0), n = S.visit.length; if (key !== seenKey) { seenKey = key; seenDarts = 0; } const fresh = n > seenDarts ? n - 1 : -1; seenDarts = n;
    const slots = `<div class="bsl" aria-label="Darts this visit">${[0, 1, 2].map(k => { const v = S.visit[k]; const nw = k === fresh ? ' nw' : '';
      return v ? `<i class="d${v.bust ? ' bu' : /^T/.test(v.label) ? ' tr' : ''}${nw}">${v.bust ? 'Bust' : esc(v.label === 'BULL' ? 'Bull' : v.label === 'MISS' ? 'Miss' : v.label)}</i>` : `<i class="${!d.over && k === n ? 'nx' : ''}"></i>`; }).join('')}</div>`;
    const lr = d.lr, stat = i => { if (d.pair) return d.sub(i); const p = S.p[i], a = `Avg <u>${d.avgOf(p, i)}</u>`;
      const last = act !== i && lr && lr.who === d.nameOf(p) && !lr.won ? ` <em class="blv${lr.bust ? ' bust' : ''}">Last <u>${lr.bust ? 'Bust' : lr.tot}</u></em>` : '';
      return a + last + (i === 0 && d.hr ? ` <em class="bhr${S.hr > 105 ? ' hot' : ''}">♥ <u>${d.hr}</u></em>` : ''); };
    const cell = (v, l, c) => `<span class="bn${c || ''}"><small>${l}</small>${v}</span>`;
    const row = i => { const on = act === i, nm = d.label(i), p = S.p[i];
      return `<div class="brow${on ? ' on' : ''} ${i ? 'op' : 'me'}"><span class="bmk"></span><div class="bnm"><div class="bnl"><b class="${nm.length > 14 ? 'xl' : nm.length > 9 ? 'lg' : ''}">${esc(nm)}</b><small>${stat(i)}</small></div>${on ? slots : ''}</div>`
        + (z ? cell(z.won[i] || 0, 'Sets', ' s') : '') + cell(p.legs || 0, 'Legs') + `<span class="bsc">${p.score}</span></div>`; };
    const need = z ? `Set ${z.setNo || 1}, leg ${d.legNo}` : `${d.pair ? 'Pairs, leg ' : 'Leg '}${d.legNo}`, ft = z ? `first to ${z.toWin} sets` : d.need === 1 ? 'one leg' : `first to ${d.need}`;
    let strip, cls = '';
    if (bull) { cls = ' bl'; strip = `<span class="bt"><b>${S.bull.me == null ? 'Throw one dart at the bull' : S.bull.op == null ? 'Your bull is in' : 'Bull up'}</b> Closest throws first</span>`; }
    else if (d.mine && d.opened && d.left && d.stake(0) && d.oneDart(d.s)) { cls = ' pr'; strip = `<span class="bt"><b>${d.stake(0) === 'set' ? 'Set dart' : 'Match dart'}</b></span><span class="bco"><b class="db">${d.dbl(d.s) === 'BULL' ? 'Bull' : d.dbl(d.s)}</b></span>`; }
    else if (d.sug) { const own = d.mine || d.mateT; cls = ' hh' + (own ? '' : ' op');
      strip = `<span class="hl bhint${own ? '' : ' op'}"><i class="hk">${own ? 'Out' : `${esc(d.first(d.op))} needs ${d.s}`}</i>${chips(d.sug)}</span>`
        + (d.alt ? `<button type="button" class="hl hlt" data-s4alt="${esc(d.alt.join(' '))}" aria-label="Aim for ${esc(d.alt.join(' '))}"><i class="hk">or</i>${chips(d.alt, 1)}</button>` : '')
        + (d.rtOn ? `<button type="button" class="bmore" data-s4more aria-expanded="${d.hudRt}" aria-label="More routes">More</button>` : ''); }
    else { const t = [S.p[0].t180 || 0, S.p[1].t180 || 0];
      strip = `<span class="bt"><b>${need}</b> ${ft}</span>${d.purse ? `<span class="bmm">$${d.purse.toLocaleString('en-NZ')} to the winner</span>` : d.pair ? '' : `<span class="b18">180s <u>${t[0]}</u><i></i><u>${t[1]}</u></span>`}`; }
    return `<div class="hp${bull ? ' bull' : ''}${z ? ' sets' : ''}">${row(0)}${row(1)}<div class="bft${cls}">${strip}</div></div>`;
  };

  /* ---------- 3 the split line, and what stands on it ---------- */
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty'];
  const say = n => { const h = Math.floor(n / 100), r = n % 100, t = r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? '-' + ONES[r % 10] : ''); return (h ? 'one hundred' + (r ? ' and ' : '') : '') + t; };
  // v11.js draws the number, picks the band (white 0-59, silver 60-99, gold 100+), times it and clears it; this only sets what is in it
  window.TOPS_HUDSTAMP = function (el, n, band, sub, who) {
    const ton = n >= 100, nm = who ? esc(String(who)) : '';
    el.className = band + (ton ? ' ton' : '') + (n >= 140 ? ' big' : '') + (who ? ' opp' : '');
    el.innerHTML = ton ? `<div class="vs-n"><i>${n}</i></div><div class="vs-w"><b>${say(n)}</b>${nm ? `<small class="vs-who">${nm}</small>` : sub ? `<small class="vs-left">${esc(sub)}</small>` : ''}</div>`
      : `<div class="vs-w">${nm ? `<small class="vs-who">${nm}</small>` : sub ? `<small class="vs-left">${esc(sub)}</small>` : ''}</div><div class="vs-n"><i>${n}</i></div>`;
  };
  function furniture() {
    if ($id('huSplit') || !document.body) return;
    const s = document.createElement('div'); s.id = 'huSplit'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><b>TOPS</b>'; document.body.appendChild(s);
  }
  if (document.body) furniture(); else document.addEventListener('DOMContentLoaded', furniture);

  /* ---------- 4 the face-off ---------- */
  const PLATE = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'];
  const asset = p => { try { return (window.TOPS_MBP || (u => u))(p); } catch (e) { return p; } };
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-NZ');
  // what is on the line tonight: the event's own winner's prize (the number the hub shows), a tour card at Q-School
  function stake() { try { const C = window.TOPS_CIRCUIT; if (!C || !S || !S.s3) return ''; const e = C.eventOf(S.s3.id); if (!e) return ''; if (e.card) return 'Tour Card'; const p = C.prizeFor(e, 'W'); return p > 0 ? money(p) : ''; } catch (e) { return ''; } }
  function art(look, name, tier, kind) { try { const A = window.TOPS_CASTART; const f = A && (A[kind] || A.hero || A.bust); const u = f && f.call(A, look, name, tier); return typeof u === 'string' ? u : (u && u.url) || ''; } catch (e) { return ''; } }
  window.TOPS_FACEOFF = {
    html(o, p0, p1, opts, face) {
      const lv = (() => { try { return Math.max(0, Math.min(6, opts.tier != null ? opts.tier | 0 : tierNo())); } catch (e) { return 0; } })(); level(lv); o.look5 = lv;
      const cls = n => n.length > 15 ? ' xl' : n.length > 9 ? ' long' : '';
      const fig = (look, nm, me) => { const u = art(look, nm, opts.tier, 'hero'); return u ? `<img class="pt cast" src="${esc(u)}" alt="">` : face(look, nm, opts.tier); };
      const side = (c, nm, look, a, tag) => `<div class="pl ${c}"><div class="ph">${fig(look, nm, c === 'me')}</div><div class="pt-n"><b class="nm${cls(nm)}">${esc(nm)}</b>${a == null ? '' : `<span class="av"><small>${opts.pairs ? 'Team average' : 'Average'}</small>${a.toFixed(1)}</span>`}</div></div>`;
      const st = o.boss ? '' : stake(), bg = `${asset(`s3/plates/${PLATE[lv]}_walk.webp`)}`, nw = window.TOPS_LOOKVENUE ? window.TOPS_LOOKVENUE(lv, 'walk') : '';
      return `<div class="card fo" role="dialog" aria-label="Match intro"><div class="fo-bg" style="background-image:${nw ? `url(${nw}),` : ''}url(${bg})"></div><div class="fo-sh"></div>
        <div class="hdr"><span class="t">${esc(o.boss ? 'Mini boss' : o.round || 'Match')}</span><div class="evn${o.ev.length > 20 ? ' long' : ''}">${esc(o.ev)}</div><span class="ev">${esc(o.at)}</span></div>
        <div class="vs${o.them ? '' : ' solo'}">${side('me', o.me, save.look, o.meAvg)}${o.them ? `<i class="v">V</i>${side('op', o.them, p1 && p1.look, o.themAvg)}` : ''}</div>
        <div class="fo-ft"><div class="fo-row"><div class="fm${o.fmt.length > 22 ? ' long' : ''}">${esc(o.fmt)}</div>${st ? `<div class="stk"><small>Winner takes</small><b>${esc(st)}</b></div>` : ''}</div>${o.rule ? `<div class="rule">${esc(o.rule)}</div>` : ''}${o.fact ? `<div class="fact">${esc(o.fact)}</div>` : ''}<div class="go"><span>Tap to start</span></div></div></div>`;
    },
    /* the figures: the cast's own art when it is in, else the game's throwing-pose render (transparent, 480x600), drawn once each in an idle moment after the
       entrance so nothing stutters; the small portrait stands in until then and stays if the render is not ready */
    mount(el, o, p0, p1, opts) {
      const jobs = [['.pl.me .ph', save.look, o.me], ['.pl.op .ph', p1 && p1.look, o.them]]; let tries = 0;
      const step = () => { if (!el.isConnected || el.classList.contains('out')) return; const j = jobs[0]; if (!j) return; const ph = j[2] && el.querySelector(j[0]);
        if (!ph || ph.querySelector('.cast,.cut')) { jobs.shift(); return step(); }
        let u = ''; try { u = art(j[1], j[2], opts.tier, 'hero') || (typeof V !== 'undefined' && V.heroShot ? V.heroShot(j[1], j[2], opts.tier) : ''); } catch (e) {}
        if (u) { const im = new Image(); im.alt = ''; im.className = 'pt cut'; im.onload = () => { if (!ph.isConnected) return; ph.appendChild(im); requestAnimationFrame(() => ph.classList.add('has-cut')); }; im.src = u; jobs.shift(); tries = 0; setTimeout(step, 60); }
        else if (++tries < 30) setTimeout(step, 300); else { jobs.shift(); tries = 0; setTimeout(step, 60); } };
      setTimeout(step, 720);
    }
  };
})();
