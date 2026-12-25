/* TOPS LOOK · 65 THE SEASON'S OPENING (branch look-season). First open of Season 5, once per player:
     four pictures (what is new)  >  last season's final standings, its real champion crowned  >  straight into the new career.
   WHO    anyone who has played before (last season's summary is in the save, or an older season is on this phone). A brand-new player never sees it: they get to
          their first dart as fast as before (tc/s4first.js, tc/s4firstdart.js).
   DATA   the standings are the server's (tops_history, season N-1, written once when the season closed; sql/s5/A_close_s4.sql). Nothing is worked out or invented here:
          no answer = the player's own last season from their save; neither = the four pictures and the pub.
   ART    s4/look/season: the hall, the pub, DPNZ and the seven cabinet pictures, cut from the finished venue renders (look-venues a, b, c), 270 KB. People: the painted cast (look-cast).
          The Worlds cup: look-props. The hall's pull-back plays rendered frames (s4/look/diorama/palace_r000.webp ...) when branch look-diorama brings them.
   It replaces the old season welcome, the 'New look' card and the 'goes on the wall' plaque (rb/s4living.js), which is what ?look=0 still shows.
   TOPS_S5OPEN: { open(force), due(), standings() } */
(function () {
  'use strict';
  const L = window.TOPS_LAUNCH; if (!window.TOPS_LOOK || !L || !L.s4 || L.season < 5) return;
  const N = L.season, PREV = N - 1, F = L.f, $ = id => document.getElementById(id), DE = document.documentElement;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LOG = (k, d) => { try { TOPS_LOG.log(k, d || {}); } catch (e) {} }, sum = () => { try { return save[F.sum] || null; } catch (e) { return null; } };
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const LEVEL = ['Pub', 'Club', 'Regional Opens', 'DPNZ', 'Trans-Tasman', 'Pro Tour', 'Palace'], first = n => String(n || '').trim().split(/\s+/)[0] || '';
  // the old season screens this one replaces: seen, so they never open under it
  if (!lsGet('tops_s3_welcome')) lsSet('tops_s3_welcome', '1');

  /* ---------- who sees it, and when ---------- */
  const key = () => L.pre + 'opening:' + L.who();
  const had = k => { try { const d = JSON.parse(lsGet(k)); return !!(d && (d.career || d.matches > 0 || (d.slots && d.slots.career))); } catch (e) { return false; } };   // an older slot with a career in it: a new phone writes an empty Season 4 slot before it hears the season is open
  const played = () => { if (sum()) return true; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || ''; if (/^doubleout(2|_s\d)?(:[^:]+)?$/.test(k) && !k.startsWith('doubleout_s' + N) && had(k)) return true; } } catch (e) {} return false; };
  const seen = () => { try { return !!(lsGet(key()) || (save.s4 && save.s4['open' + N])); } catch (e) { return true; } };
  const fresh = () => { try { const c = career(); return !(c && c.circuit && ((c.circuit.history || []).length || c.circuit.live)); } catch (e) { return true; } };   // a career already under way here (a second phone): never interrupted
  const due = () => !seen() && played() && fresh();
  const mark = () => { lsSet(key(), new Date().toISOString()); try { save.s4 = Object.assign({}, save.s4 || {}, { ['open' + N]: 1 }); save.v3NewLook = save.v3NewLook || 1; if (window.TOPS_LIVING && TOPS_LIVING.markFirst) TOPS_LIVING.markFirst(); else persist(); } catch (e) {} };
  const vis = id => { const e = $(id); return !!(e && !e.hidden && e.getClientRects().length); };
  // quiet = the title or the hub is up, nothing over it, and the sign-in has settled (the summary and the name come with it)
  function quiet() {
    const ld = $('loading'); if (window.TOPS_RESETTING || !window.TOPS_BOOTEND || DE.classList.contains('s4-wait') || (ld && !ld.classList.contains('gone') && getComputedStyle(ld).display !== 'none')) return false;
    try { if (typeof S !== 'undefined' && S && !S.done) return false; if (NET.user && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active())) return false; } catch (e) {}
    if (window.__s4NotePending || vis('login') || vis('msg') || vis('creator') || vis('friends') || document.querySelector('[aria-modal="true"],.tc-sheet,.tcpk')) return false; return vis('title') || vis('hub') || vis('rbApp'); }

  /* ---------- the standings ---------- */
  let rows = null, asked = null;
  const rest = async q => { const r = await fetch(LB.url + '/rest/v1/' + q, { headers: { apikey: LB.key, Authorization: 'Bearer ' + LB.key } }); if (!r.ok) throw new Error('standings ' + r.status); return r.json(); };
  const standings = () => asked || (asked = rest('tops_history?season=eq.' + PREV + '&select=who,rank,tier,titles,worlds,worlds_won,avg,best_leg,matches,wins,t180,hf,trophies,face,pid&order=rank.asc&limit=12').then(r => { const had = new Set(); rows = (r || []).filter(x => x && x.who && !had.has(String(x.who).trim().toLowerCase()) && had.add(String(x.who).trim().toLowerCase())).map((x, i) => Object.assign({}, x, { rank: i + 1 })); return rows; }).catch(e => { asked = null; LOG('s5_open_standings', { err: String(e && e.message || e).slice(0, 60) }); return null; }));
  const isMe = r => { const s = sum(); if (s && s.pid) return r.pid === s.pid; try { return r.who === lbName(); } catch (e) { return false; } };

  /* ---------- pictures ---------- */
  const files = new Set(window.TOPS_LOOK_FILES || []);
  const KEY = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'], art = n => 's4/look/season/' + n + '.webp', room = t => files.has(`venues/${KEY[t]}_walk.webp`) ? `s4/look/venues/${KEY[t]}_walk.webp` : art('r_' + KEY[t]);
  /* people: the painted cast (TOPS_CASTART, 900 x 1350, head to feet) first, the game's own live figure while that art is not in the build */
  const C = () => window.TOPS_CASTART, myKey = () => { try { return (window.TOPS_TRME && TOPS_TRME()) || null; } catch (e) { return null; } };
  const cast = async (k, kind, look) => { try { const c = C(); if (!k || !c || !c.draw || !c.has(k, kind)) return null; const u = await c.draw(k, kind, look || null); return u ? { url: u, full: 1, sh: c.shadow ? c.shadow(k, kind) : '' } : null; } catch (e) { return null; } };
  const live = (look, n, t, fl) => { try { const u = V.heroShot && V.heroShot(look, n, t, fl); return u ? { url: u } : null; } catch (e) { return null; } };
  const me = kind => async () => (await cast(myKey(), kind, save.look)) || live(save.look, save.name || 'You', 0, save.flight);
  const FRIEND = { DAVID: 'tdavid', LEE: 'tlee', GENE: 'tgene' };   // the mates' own models, then the one they picked
  const them = r => async () => { if (isMe(r)) return me('win')(); const n = first(r.who); return (await cast(FRIEND[n.toUpperCase()] || r.face || 'hayden', 'win')) || live({ s3: { base: 'ray' } }, n, 6); };
  const rival = async () => (await cast(['tbigmal', 'tdave', 'tmatt'].find(k => k !== myKey()), 'hero')) || live({ s3: { base: 'mal' } }, 'Big Mal', 3);
  /* one picture: the room to the glass, then the people in it. Each person is shaded by the room they stand in (a tint laid over their own outline), and lit from the side the room is lit from */
  function person(box, get, cls) {
    const w = document.createElement('div'); w.className = 'so-p' + (cls ? ' at-' + cls : ''); w.innerHTML = '<i class="sh"></i><img alt=""><i class="lt"></i>'; box.appendChild(w); const im = w.querySelector('img'); let n = 0;
    const go = async () => { if (!w.isConnected || im.src) return; const a = await get(); if (!w.isConnected || im.src) return;
      if (a && a.url) { im.onload = () => { w.classList.toggle('full', !!a.full); w.style.setProperty('--f', `url("${a.url}")`); if (a.sh) w.style.setProperty('--s', `url("${new URL(a.sh, document.baseURI).href}")`); w.classList.add('on'); }; im.src = a.url; } else if (++n < 30) setTimeout(go, 450); }; go(); }
  const ROOMS = [['pub', 'The Kauri Arms'], ['club', 'The RSA'], ['opens', 'Regional Opens'], ['dpnz', 'DPNZ'], ['tt', 'Trans-Tasman'], ['tc', 'Pro Tour'], ['palace', 'The Great Hall']];
  const el = (cls, html, css) => { const e = document.createElement('div'); e.className = cls; if (html) e.innerHTML = html; if (css) e.style.cssText = css; return e; };
  /* THE REVEAL: you are in the hall, then the camera pulls back and it is a set on a walnut base, on somebody's workbench. The real thing is rendered (s4/look/diorama/palace_r000.webp ...,
     branch look-diorama) and plays as frames; until it is in the build the room plate goes in a box made here */
  function reveal(box, o) {
    const k = ROOMS[o.tier][0], fr = [...files].filter(f => f.startsWith('diorama/' + k + '_r') && /_r\d+\.webp$/.test(f)).sort();
    if (fr.length > 8) { const c = el('so-reel'), im = document.createElement('img'); im.alt = ''; c.appendChild(im); box.appendChild(c); const src = i => 's4/look/' + fr[i], L = []; im.src = src(RM() ? fr.length - 1 : 0); if (RM()) return; let ready = 0; fr.forEach((_, i) => { const x = new Image(); x.onload = () => { ready++; }; x.src = src(i); L.push(x); });
      let t0 = 0, last = 0; const step = t => { if (!im.isConnected) return; if (ready < fr.length && !t0) return requestAnimationFrame(step); t0 = t0 || t; const n = Math.max(0, Math.min(fr.length - 1, Math.floor((t - t0 - 900) / 1000 * 24))); if (n !== last) { im.src = L[n].src; last = n; } if (n < fr.length - 1) requestAnimationFrame(step); }; requestAnimationFrame(step); return; }
    box.appendChild(el('so-bench')); const S = el('so-set', `<div class="so-box"><i class="sd l"></i><i class="sd r"></i><i class="tp"></i><div class="im"><b></b><u></u></div><i class="fr"></i></div><div class="so-pl"><div class="so-br"><b>${esc(ROOMS[o.tier][1])}</b><small>Alexandra Palace · Season ${N}</small></div></div><i class="gs"></i>`); S.querySelector('.im b').style.backgroundImage = `url("${o.img}")`; box.appendChild(S); }
  /* THE SEVEN ROOMS in one cabinet, the pub at the bottom and the hall across the top. Their lights come on one at a time, in the order you'll get there. You are standing in the first one */
  function cabinet(box) {
    box.appendChild(el('so-bench')); const c = el('so-cab'); box.appendChild(c); [6, 4, 5, 2, 3, 0, 1].forEach(t => { const r = el('so-cell' + (t === 6 ? ' wide' : ''), `<div class="im"><b></b></div><span>${esc(ROOMS[t][1])}</span>`, `--n:${t}`); r.querySelector('b').style.backgroundImage = `url("${art('r_' + KEY[t])}")`; c.appendChild(r); if (!t) person(r.querySelector('.im'), me('hero'), 'sm'); }); }
  function scene(box, o) { box.innerHTML = ''; box.dataset.t = o.tier; if (o.set === 'reveal') return reveal(box, o); if (o.set === 'cabinet') return cabinet(box);
    const r = el('so-room'); r.style.backgroundImage = `url("${o.img}")`; box.appendChild(r); if (o.cup) { const c = document.createElement('img'); c.className = 'so-cup'; c.alt = ''; c.onerror = () => c.remove(); c.src = 's4/look/props/trophies/palace.webp'; box.appendChild(c); }   /* up on his right fist, which is drawn over its foot */
    (o.who || []).forEach(x => person(box, x[0], x[1])); if (o.party) confetti(box); }
  /* paper falling across the whole width, three depths, for about six seconds. None with reduced motion */
  function confetti(box) {
    if (RM()) return; const c = document.createElement('canvas'), g = c.getContext('2d'), d = Math.min(2, window.devicePixelRatio || 1), W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight; c.className = 'so-cf'; c.width = W * d; c.height = H * d; box.appendChild(c);
    const COL = ['#E8B84A', '#F4F0E8', '#E2232A', '#C99A35', '#F4F0E8'], R = Math.random, P = Array.from({ length: Math.round(Math.min(150, W / 3)) }, (_, i) => { const z = .55 + (i % 3) * .3; return { x: (i + R()) / Math.min(150, W / 3) * W, y: -R() * H * 1.15, z, v: (70 + R() * 60) * z, a: R() * 6.28, f: 2 + R() * 4, s: R() * 6.28, w: (4 + R() * 3) * z, h: (7 + R() * 5) * z, c: COL[i % 5] }; });
    let t0 = 0, last = 0; const step = t => { if (!c.isConnected) return; t0 = t0 || t; const dt = Math.min(.05, (t - (last || t)) / 1000), T = (t - t0) / 1000; last = t; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); let left = 0;
      for (const p of P) { p.y += p.v * dt; if (p.y > H + 12) { if (T < 4.5) { p.y = -12; } else continue; } left++; const k = Math.cos(T * p.f + p.a), x = p.x + Math.sin(T * 1.3 + p.s) * 16 * p.z; g.save(); g.translate(x, p.y); g.rotate(p.s + T * .8); g.globalAlpha = Math.min(1, .35 + p.z * .6) * Math.max(0, Math.min(1, (H - p.y) / (H * .35))); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h * Math.abs(k) / 2, p.w, Math.max(1, p.h * Math.abs(k))); g.restore(); }
      if (left) requestAnimationFrame(step); else c.remove(); }; requestAnimationFrame(step); }

  /* ---------- the pages ---------- */
  const CARDS = [
    { id: 'hall', tier: 6, img: 'hall', set: 'reveal', k: 'Season ' + N, t: L.name, x: 'The Worlds have moved into the big room at Alexandra Palace. More than five thousand people, and a walkway of light with your name on it.' },
    { id: 'room', tier: 0, set: 'cabinet', k: 'From the pub to the Palace', t: 'Seven rooms', x: 'You start in the smallest, on a Thursday night. Win, and the next one lights up.' },
    { id: 'career', tier: 3, img: 'dpnz', k: 'New career', t: 'Something to play for', x: 'A rival who keeps turning up in your draw. A list worth ticking off. A wrap at the end of every year on tour.', who: () => [[rival, 'r'], [me('hero'), 'l']] },
    { id: 'pub', tier: 0, img: 'pub', k: 'Clean slate', t: 'Back to the pub', x: `Sixty dollars, a brass set and a Thursday night. Everybody starts again. Seasons 1 to ${PREV} stay on the wall.` }];
  const num = (v, d) => v == null || v === '' ? '–' : d ? (+v).toFixed(d) : String(v);
  function table(rs) { const row = r => `<li class="${isMe(r) ? 'me' : ''}"><i>${r.rank}</i><div><b>${esc(r.who)}</b><small>${esc(LEVEL[r.tier] || '')}${r.titles ? ` · ${r.titles} title${r.titles === 1 ? '' : 's'}` : ''}</small></div><span>${num(r.avg, 1)}</span><span>${num(r.t180)}</span><span>${num(r.best_leg)}</span></li>`;
    return `<ol class="so-tbl"><li class="hd" aria-hidden="true"><i></i><div></div><span>Avg</span><span>180s</span><span>Leg</span></li>${rs.map(row).join('')}</ol>`; }
  function finalPage() {
    if (rows && rows.length) { const c = rows[0], won = c.worlds_won > 0; return { id: 'final', tier: 6, img: 'hall', party: true, cup: won, who: () => [[them(c), 'top']], k: `Season ${PREV} · final standings`, t: c.who, gold: won ? (c.worlds_won > 1 ? `World Champion, ${c.worlds_won} times` : 'World Champion') : `Season ${PREV} winner`,
      x: won ? '' : `Nobody won the Worlds. ${first(c.who)} got the furthest.`, html: table(rows) }; }
    const s = sum(); if (!s) return null; const lv = LEVEL[s.level | 0]; return { id: 'mine', tier: s.level | 0, who: () => [[me('hero'), 'top']], k: `Your Season ${PREV}`, t: s.worldsFurthest === 'W' ? 'World Champion' : lv, gold: '', x: 'It’s on the wall with everybody else’s.',
      html: `<div class="so-facts">${[[s.titles | 0, (s.titles | 0) === 1 ? 'title' : 'titles'], [s.n180 | 0, (s.n180 | 0) === 1 ? '180' : '180s'], [s.bestLeg || '–', 'best leg'], [s.matches || s.events || 0, s.matches ? 'matches' : 'events']].map(f => `<div class="lk-stat"><b>${f[0]}</b><small>${f[1]}</small></div>`).join('')}</div>` }; }

  let up = null;
  function open(force) {
    if (up || (!force && !due())) return false; standings(); const d = up = document.createElement('div'); d.id = 'soOpen'; d.className = 'so'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', L.title); d.tabIndex = -1;
    d.innerHTML = '<div class="so-pic" aria-hidden="true"></div><div class="so-sh"></div><div class="so-seg" aria-hidden="true"></div><button type="button" class="so-skip">Skip</button><div class="so-body" aria-live="polite"></div><div class="so-ft"></div>'; document.body.appendChild(d); DE.classList.add('so-on');
    const others = [...document.body.children].filter(e => e !== d && !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName)); others.forEach(e => { e.inert = true; });
    const q = s => d.querySelector(s); let pages = CARDS.slice(), at = -1, t0 = Date.now(); LOG('s5_open', {});
    const draw = i => { at = i; const p = pages[i], last = p.last; d.dataset.page = p.id; q('.so-seg').innerHTML = pages.concat(last ? [] : [0]).map((_, n) => `<i class="${n < i ? 'done' : n === i ? 'on' : ''}"></i>`).join(''); q('.so-skip').hidden = last;
      scene(q('.so-pic'), { tier: p.tier, img: p.img ? art(p.img) : room(p.tier), who: p.who ? p.who() : null, party: p.party, set: p.set, cup: p.cup });
      q('.so-body').innerHTML = `<div class="so-in"><small class="so-k">${esc(p.k)}</small><h2>${esc(p.t)}</h2>${p.gold ? `<b class="so-gold">${window.TOPS_ICON ? TOPS_ICON('trophy') : ''}${esc(p.gold)}</b>` : ''}${p.x ? `<p>${esc(p.x)}</p>` : ''}${p.html || ''}</div>`; q('.so-body').scrollTop = 0;
      q('.so-ft').innerHTML = last ? `<button type="button" class="lk-btn" data-so="go"><span>Start your Season ${N} career</span><small>The Kauri Arms, Thursday night</small></button><button type="button" class="lk-btn is-q" data-so="look">Change my player first</button>` : '<button type="button" class="lk-btn" data-so="next"><span>Next</span></button>';
      try { d.focus({ preventScroll: true }); } catch (e) {} };
    const toFinal = async () => { if (!rows) { const w = q('[data-so="next"]'); if (w) w.disabled = true; await Promise.race([standings(), new Promise(r => setTimeout(r, 3500))]); if (!up) return; }   // the standings were asked for as the first picture opened
      const p = finalPage() || Object.assign({}, CARDS[3]); p.last = 1; if (p.id === 'pub') { pages[3] = p; return draw(3); } pages = CARDS.concat(p); draw(4); };
    const next = () => { if (at < CARDS.length - 1) draw(at + 1); else toFinal(); };
    const end = how => { if (!up) return; mark(); LOG('s5_open_end', { how, ms: Date.now() - t0, st: rows ? rows.length : -1 }); up = null; document.removeEventListener('keydown', keys, true); others.forEach(e => { e.inert = false; }); DE.classList.remove('so-on'); d.classList.add('out'); setTimeout(() => d.remove(), 320); start(how); };
    const keys = e => { if (e.key === 'ArrowRight' || (e.key === 'Escape' && at < CARDS.length)) { e.preventDefault(); if (e.key === 'Escape') toFinal(); else if (!pages[at].last) next(); } else if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); draw(at - 1); } }; document.addEventListener('keydown', keys, true);
    let px = null; d.addEventListener('pointerdown', e => { px = e.clientX; }); d.addEventListener('pointerup', e => { if (px == null) return; const dx = e.clientX - px; px = null; if (Math.abs(dx) > 48) { if (dx < 0 && !pages[at].last) next(); else if (dx > 0 && at > 0) draw(at - 1); } });
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.classList.contains('so-skip')) return toFinal(); const a = b.dataset.so; if (a === 'next') next(); else if (a) end(a); });
    draw(0); return true; }

  /* straight into the new career, the way the game's own creator hands over (That's me): the player and name are the ones they had */
  function start(how) {
    try { if (window.audioInit) audioInit(); } catch (e) {} const has = (() => { try { return !!career(); } catch (e) { return false; } })();
    try { if (how === 'look' && !has) return showCreator(false); if (!has) { if (!save.name) return showCreator(false); newCareer(); return showMsg(STORY.intro, () => { playNext(); }); } showHub('play'); } catch (e) { console.warn('season start', e); try { showTitle(); } catch (x) {} } }

  let calm = 0; const iv = setInterval(() => { try { if (up) return; if (seen()) { if (window.TOPS_BOOTEND) clearInterval(iv); return; } if (!quiet()) { calm = 0; return; } if (++calm < 3) return; if (!due()) { if (calm > 20) clearInterval(iv); return; } open(); } catch (e) { console.warn('season opening', e); clearInterval(iv); } }, 250);
  window.TOPS_S5OPEN = { open, due, standings, close: () => { if (up) { up.remove(); up = null; DE.classList.remove('so-on'); [...document.body.children].forEach(e => { e.inert = false; }); } } };
})();
