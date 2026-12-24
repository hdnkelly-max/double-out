/* TOPS LOOK · 50 STUDIO 4 of 7: when an entrance plays in a match, its music, and the words over it. TOPS_ENTRANCE:
     .takes(opts)   true = the older walk-on code (tc/core.js, tc/walkon.js, v08.js) stays out of the way
     .plan(opts)    [{ who, long }] what would play before this match (pure enough for tests)
     .playing()     'me' | 'opp' | ''      .skip()
   Lengths: 5 s before a normal match, 12 s before a final; the opponent walks first in finals, semi-finals, exhibitions, at the Palace and always online. A tap skips one entrance.
   If the pictures or the figure are not on the phone in time there is no walk-on: the match never waits on a black screen. */
(function () {
  'use strict';
  if (!window.TOPS_STUDIO_ON) return;
  const D = window.TOPS_STUDIO, G = window.TOPS_STAGE; if (!D || !G || typeof beginMatch !== 'function') return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), body = () => document.body.classList, html = document.documentElement;
  const ev = (who, phase, x) => window.dispatchEvent(new CustomEvent('tops:walk', { detail: Object.assign({ who, phase }, x) }));
  const seen = () => { try { return sessionStorage.getItem('tcWalkSeen') === '1'; } catch (e) { return false; } }, round = () => { try { return (S.s3 && S.s3.round) || ''; } catch (e) { return ''; } };
  const levelOf = o => { try { if (o.mode === 'career' && career() && career().circuit && !o.tcExh) return Math.max(0, Math.min(6, career().circuit.level | 0)); } catch (e) {} return Math.max(0, Math.min(6, o.tier | 0)); };

  /* ---------- the song ---------- one <audio>, the one tc/walkon.js already unlocked inside a tap */
  const M = { el: null, bpm: 120, t0: 0, tok: 0, on: false };
  function song(e, level) { const s = D.of('song', e.song) || D.SONG[0], h = D.HOUSE[level] || D.HOUSE[0]; if (s.id !== 'venue') return { f: s.f, bpm: s.bpm, n: s.n, at: 0 }; let f = 's3/music/' + h[0] + '.mp3', at = 0; try { const A = window.TOPS_MUSIC_API, T = A && A.TRACKS[h[0]]; if (T) { f = A.url(h[0]) || f; at = T.hook || 0; } } catch (x) {} return { f, bpm: h[1], n: 'House track', at }; }
  const el = () => M.el || (M.el = (window.TOPS_WALKON_API && TOPS_WALKON_API._el) ? TOPS_WALKON_API._el() : new Audio());
  const ver = f => { const h = (window.TOPS_S3V || {})[f]; return h && !/\?/.test(f) ? f + '?v=' + h : f; };
  const audible = () => { try { return !!AU.on; } catch (e) { return true; } };
  function play(e, level) { const s = song(e, level), tok = ++M.tok, a = el(); M.bpm = s.bpm; M.at = s.at; M.on = false; M.name = s.n; if (!audible()) return s; window.TOPS_MUSIC_HOLD = true; try { window.TOPS_walk && TOPS_walk.stopWalk(); } catch (x) {}
    const u = ver(s.f), go = () => { if (tok !== M.tok) return; try { a.currentTime = s.at; } catch (x) {} M.vol = 0; a.volume = 0; const p = a.play(); if (p && p.then) p.then(() => { if (tok === M.tok) M.on = true; else a.pause(); }).catch(() => {}); fade(.85, 14); };
    if (a.src && a.src.endsWith(u) && a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.src = u; a.load(); } return s; }
  function fade(to, n) { clearInterval(M.iv); M.iv = setInterval(() => { M.vol = (M.vol || 0) + Math.sign(to - (M.vol || 0)) * Math.min(1 / n, Math.abs(to - (M.vol || 0))); try { M.el.volume = Math.max(0, Math.min(1, M.vol)); } catch (e) {} if (Math.abs(M.vol - to) < .01) { clearInterval(M.iv); if (!to) { try { M.el.pause(); } catch (e) {} M.on = false; if (!Q.length && !cur) window.TOPS_MUSIC_HOLD = false; } } }, 40); }
  function stop() { M.tok++; if (M.el) fade(0, 14); else window.TOPS_MUSIC_HOLD = false; }
  /* the lights follow the song itself, not a timer, once it is really playing */
  const beat = t => M.on && M.el && !M.el.paused ? (M.el.currentTime - M.at) * M.bpm / 60 : t * M.bpm / 60;

  /* ---------- who walks ---------- */
  const flagOff = () => { try { return (window.TOPS_q20has && TOPS_q20has('nowalk')) || new URLSearchParams(location.search).get('walk') === '0'; } catch (e) { return false; } };
  const once = () => { try { return sessionStorage.getItem('swSeen') === '1'; } catch (x) { return true; } };
  function plan(o) { const L = []; if (!o || o.practice || o.money || o.drill || o.resume || flagOff()) return L; try { if (S && S.fastIntro) return L; } catch (e) {} const r = round(), fin = r === 'F', big = fin || r === 'SF' || !!o.tcExh || levelOf(o) >= 6, e = D.me(); if (o.online || big) L.push({ who: 'opp', long: false }); if (e.when === 'all' || (e.when === 'smart' && !once()) || (/^(big|smart)$/.test(e.when) && (big || o.online))) L.push({ who: 'me', long: fin }); if (L.length > 1 && (fin || o.online || o.tcExh)) L.push({ who: 'both', long: false }); return L; }

  /* ---------- run ---------- */
  let Q = [], cur = null, S0 = null, ov = null, opts = null, tEnd = 0;
  const same = () => { try { return !!S && S === S0 && !S.done; } catch (e) { return false; } };
  function sheet() { if (ov) return ov; ov = document.createElement('div'); ov.id = 'swOv'; ov.innerHTML = '<div class="sw-l3" hidden></div><button type="button" class="sw-skip" aria-label="Skip the walk-on">Skip</button>'; ov.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skip(); }); document.body.appendChild(ov); return ov; }
  function begin(o) { Q = plan(o); opts = o; if (!Q.length) return; if (Q.some(x => x.who === 'me')) try { sessionStorage.setItem('swSeen', '1'); } catch (x) {} S0 = S; const lv = levelOf(o); body().add('tc-walking'); window.TOPS_WALKFULL = true; sheet(); const big = Q.length > 1 || Q[0].long, tv = window.TOPS_TV && TOPS_TV.title && (big || lv >= 3) && !o.online ? TOPS_TV.title(o, lv) : 0; /* ms the title holds the screen */
    const t0 = performance.now(), lim = Math.max(1500, tv + 900); G.load(lv); const chk = () => { if (!same()) return end('gone'); const n = performance.now() - t0, okF = Q.every(x => x.who === 'both' || figOf(x.who === 'me')); if (n >= tv && G.ready(lv) && okF) return next(); if (n > lim) { Q = []; return end('late'); } setTimeout(chk, 60); }; chk(); }
  const figOf = me => { try { const f = me ? V._qa.meFig() : V._qa.opp(); return f && f.userData && !f.userData.waiting && !f.userData.stand ? f : null; } catch (er) { return null; } };
  /* finals and mates: the two of you meet at the foot of the stage */
  function shake(lv) { const okd = G.open({ ent: D.me(), name: '', level: lv, plan: 'shake', sponsor: D.ctx().sponsor, bpm: M.bpm, beat, fig: () => figOf(true), fig2: () => figOf(false), oncut: (i, n) => { html.dataset.sw = n; ev('both', 'cut', { view: n }); }, onend: why => done(why) }); if (!okd) return next(); cur = { who: 'both' }; ev('both', 'start', { level: lv }); }
  function next() { const x = Q.shift(); cur = null; if (!x || !same()) return end('done'); const lv = levelOf(opts); if (x.who === 'both') return shake(lv); const me = x.who === 'me', P = S.p[me ? 0 : 1] || {}, name = me ? (P.name || save.name || 'You') : (P.name || ''); let e = me ? D.me() : null; if (!me) { const u = opts.online && mate(P); e = (u && u.ent) || D.opp(name, lv); }
    if (!e.nick) e = Object.assign({}, e, { nick: D.nick(me ? D.nickOf(name) || name : name) }); const yt = me && e.song === 'yt' && save.walkYT && navigator.onLine !== false && audible(); let sg = null; if (yt) { M.on = false; M.bpm = 120; try { TOPS_WALKON_API.walkStart(save.walkYT, null, (x.long ? 12 : 5.4) * 1000); } catch (er) {} } else sg = play(e, lv);
    const okd = G.open({ ent: e, name, sub: /^you$/i.test(name) ? '' : name, level: lv, long: x.long, plan: me ? (x.long ? 'long' : 'short') : (x.long || round() === 'F' ? 'short' : 'opp'), sponsor: D.ctx().sponsor, bpm: M.bpm, beat, fig: () => figOf(me),
      oncut: (i, v) => { ev(x.who, 'cut', { view: v }); html.dataset.sw = v; if (v === (x.long ? 'crowd' : 'low')) l3(x, e, name, lv, sg); else if (v === 'back' || v === 'hands') { const b = ov && ov.querySelector('.sw-l3'); if (b) b.classList.add('out'); } }, onhit: () => { ev(x.who, 'hit', { level: lv, long: x.long }); try { sfxCheer && sfxCheer(lv > 2); } catch (er) {} /* the walk-on effect from a card still fires, over the top */ try { const c = me ? (save.look && save.look.cel) : (P.look && P.look.cel); if (c && c.walkon && window.TC_API) TC_API.FX.run(c.walkon, name); } catch (er) {} }, onstep: () => ev(x.who, 'step', {}), onend: why => done(why) });
    if (!okd) { stop(); return next(); } cur = x; ev(x.who, 'start', { name, level: lv, final: round() === 'F', nick: e.nick, song: sg && sg.n }); }
  /* a mate's own entrance and flights, from their presence in the room (checked on the way in) */
  function mate(p) { try { const k = p && p.key; if (!k || typeof mpPeers !== 'function') return null; const q = mpPeers().find(x => x.key === k); return q ? D.unpack(q.s5) : null; } catch (e) { return null; } }
  D.mate = mate;
  /* the strap: nickname, real name, one true line about them (50studio7_tv.js writes it) */
  function l3(x, e, name, lv, sg) { const b = ov && ov.querySelector('.sw-l3'); if (!b || !b.hidden) return; const line = window.TOPS_TV && TOPS_TV.line ? TOPS_TV.line(x.who, name, opts, lv) : ''; b.style.setProperty('--c1', e.pat === 'gold' ? '#E8B84A' : e.c1); b.style.setProperty('--ci', D.ink(e.pat === 'gold' ? '#E8B84A' : e.c1)); const nk = e.nick || name; b.innerHTML = `<b${nk.length > 14 ? ' class="xl"' : ''}>${esc(nk)}</b><span>${esc(D.nick(name).toUpperCase() !== nk.toUpperCase() ? name : '')}</span>${line ? `<p>${esc(line)}</p>` : ''}`; b.hidden = false; }
  function done(why) { const x = cur; cur = null; G.close(); if (ov) { const b = ov.querySelector('.sw-l3'); b.hidden = true; b.classList.remove('out'); } delete html.dataset.sw; if (x) ev(x.who, 'end', { why }); try { TOPS_WALKON_API.walkStop(200, why); } catch (e) {} if (!Q.length || Q[0].who === 'both' && Q.length === 1 && why === 'skip') stop(); next(); }
  function end(why) { if (G.on() && !studioOn()) G.close(); Q = []; cur = null; stop(); tEnd = performance.now(); window.TOPS_WALKFULL = false; body().remove('tc-walking'); if (ov) { const o = ov; ov = null; o.classList.add('out'); setTimeout(() => o.remove(), 260); } try { window.TOPS_TV && TOPS_TV.clear && TOPS_TV.clear(); } catch (e) {} try { if (S) S.noPullUntil = Math.max(S.noPullUntil || 0, performance.now() + 450); } catch (e) {} }
  const studioOn = () => html.classList.contains('sw-studio');
  function skip() { if (window.TOPS_TV && TOPS_TV.titleUp && TOPS_TV.titleUp()) { TOPS_TV.clear(); return; } if (cur) done('skip'); }
  const _bm = beginMatch; beginMatch = window.beginMatch = function (o) { if (ov || cur) end('new match'); const r = _bm.apply(this, arguments); try { if (!seen()) begin(o); } catch (e) { console.warn('entrance', e); end('error'); } return r; };
  if (typeof showHub === 'function') { const _sh = showHub; showHub = window.showHub = function () { if (ov || cur) end('hub'); const r = _sh.apply(this, arguments); clearTimeout(warm.t); warm.t = setTimeout(warm, 3500); return r; }; }
  /* the next match's room, fetched while you look at the hub */
  function warm() { try { if (S && !S.done) return; if (navigator.connection && navigator.connection.saveData) return; if (D.me().when === 'off') return; G.load(levelOf({ mode: 'career', tier: career() ? career().tier : 0 })); } catch (e) {} }
  addEventListener('keydown', e => { if (cur && /^(Escape|Space|Enter)$/.test(e.code)) { e.preventDefault(); skip(); } });
  /* online: your entrance and flights travel with your presence and your seat; read back in mate() */
  if (typeof mpMeta === 'function') { const _m = mpMeta; mpMeta = window.mpMeta = function () { const m = _m.apply(this, arguments); try { if (m) m.s5 = D.pack(D.raw().song === 'yt' ? Object.assign(D.me(), { song: 'yt' }) : D.me(), D.flight()); } catch (e) {} return m; }; }
  window.TOPS_ENTRANCE = { takes: () => true, plan, playing: () => cur ? cur.who : '', skip, end, song, preview: (e, lv) => play(e, lv), stop, beat, busy: () => !!(ov || cur) };
})();
