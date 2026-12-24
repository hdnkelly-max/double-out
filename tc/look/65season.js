/* TOPS LOOK · 65 THE SEASON'S OPENING (branch look-season). First open of Season 5, once per player:
     four pictures (what is new)  >  last season's final standings, its real champion crowned  >  straight into the new career.
   WHO    anyone who has played before (last season's summary is in the save, or an older season is on this phone). A brand-new player never sees it: they get to
          their first dart as fast as before (tc/s4first.js, tc/s4firstdart.js).
   DATA   the standings are the server's (tops_history, season N-1, written once when the season closed; sql/s5/A_close_s4.sql). Nothing is worked out or invented here:
          no answer = the player's own last season from their save; neither = the four pictures and the pub.
   ART    s4/look/season/<n>.webp when it is in the build, else the room plates; people and light from the moments stage (TOPS_MO) when it is in the build.
   It replaces the old season welcome, the 'New look' card and the 'goes on the wall' plaque (rb/s4living.js), which is what ?look=0 still shows.
   TOPS_S5OPEN: { open(force), due(), standings() } */
(function () {
  'use strict';
  const L = window.TOPS_LAUNCH; if (!window.TOPS_LOOK || !L || !L.s4 || L.season < 5) return;
  const N = L.season, PREV = N - 1, F = L.f, $ = id => document.getElementById(id), DE = document.documentElement;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LOG = (k, d) => { try { TOPS_LOG.log(k, d || {}); } catch (e) {} }, sum = () => { try { return save[F.sum] || null; } catch (e) { return null; } };
  const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }, MO = () => window.TOPS_MO;
  const LEVEL = ['Pub', 'Club', 'Regional Opens', 'DPNZ', 'Trans-Tasman', 'Pro Tour', 'Palace'], first = n => String(n || '').trim().split(/\s+/)[0] || '';
  // the old season screens this one replaces: seen, so they never open under it
  if (!lsGet('tops_s3_welcome')) lsSet('tops_s3_welcome', '1');

  /* ---------- who sees it, and when ---------- */
  const key = () => L.pre + 'opening:' + L.who();
  const played = () => { if (sum()) return true; try { for (let i = 0; i < localStorage.length; i++) if (/^doubleout(2|_s\d)?(:|$)/.test(localStorage.key(i) || '') && !(localStorage.key(i) || '').startsWith('doubleout_s' + N)) return true; } catch (e) {} return false; };
  const seen = () => { try { return !!(lsGet(key()) || (save.s4 && save.s4['open' + N])); } catch (e) { return true; } };
  const fresh = () => { try { const c = career(); return !(c && c.circuit && ((c.circuit.history || []).length || c.circuit.live)); } catch (e) { return true; } };   // a career already under way here (a second phone): never interrupted
  const due = () => !seen() && played() && fresh();
  const mark = () => { lsSet(key(), new Date().toISOString()); try { save.s4 = Object.assign({}, save.s4 || {}, { ['open' + N]: 1 }); save.v3NewLook = save.v3NewLook || 1; if (window.TOPS_LIVING && TOPS_LIVING.markFirst) TOPS_LIVING.markFirst(); else persist(); } catch (e) {} };
  const vis = id => { const e = $(id); return !!(e && !e.hidden && e.getClientRects().length); };
  // quiet = the title or the hub is up, nothing over it, and the sign-in has settled (the summary and the name come with it)
  function quiet() {
    const ld = $('loading'); if (window.TOPS_RESETTING || !window.TOPS_BOOTEND || DE.classList.contains('s4-wait') || (ld && !ld.classList.contains('gone') && getComputedStyle(ld).display !== 'none')) return false;
    try { if (typeof S !== 'undefined' && S && !S.done) return false; if (NET.user && !(window.TOPS_S4SAVE && TOPS_S4SAVE.active())) return false; } catch (e) {}
    if (vis('login') || vis('msg') || vis('creator') || vis('friends') || document.querySelector('[aria-modal="true"],.tc-sheet,.tcpk')) return false; return vis('title') || vis('hub') || vis('rbApp'); }

  /* ---------- the standings ---------- */
  let rows = null, asked = null;
  const rest = async q => { const r = await fetch(LB.url + '/rest/v1/' + q, { headers: { apikey: LB.key, Authorization: 'Bearer ' + LB.key } }); if (!r.ok) throw new Error('standings ' + r.status); return r.json(); };
  const standings = () => asked || (asked = rest('tops_history?season=eq.' + PREV + '&select=who,rank,tier,titles,worlds,worlds_won,avg,best_leg,matches,wins,t180,hf,trophies,face,pid&order=rank.asc&limit=12').then(r => { rows = (r || []).filter(x => x && x.who); return rows; }).catch(e => { asked = null; LOG('s5_open_standings', { err: String(e && e.message || e).slice(0, 60) }); return null; }));
  const isMe = r => { const s = sum(); if (s && s.pid) return r.pid === s.pid; try { return r.who === lbName(); } catch (e) { return false; } };

  /* ---------- pictures ---------- */
  const have = new Set(Object.keys(window.TOPS_S3V || {})), files = new Set(window.TOPS_LOOK_FILES || []);
  const pic = (n, room) => files.has(`season/${n}.webp`) ? `s4/look/season/${n}.webp` : room;
  const room = t => { const k = ['pub', 'club', 'opens', 'dpnz', 'tt', 'tc', 'palace'][t]; for (const u of ['venues/' + k + '_card.webp', 'venues/' + k + '_walk.webp']) if (files.has(u)) return 's4/look/' + u; const p = 's3/plates/' + k + '_walk.webp'; return have.has(p) ? p + '?v=' + window.TOPS_S3V[p] : p; };
  const me = pose => async () => { if (MO() && MO().meShot) return MO().meShot(pose); try { const u = V.heroShot && V.heroShot(save.look, save.name || 'You', 0, save.flight); return u ? { url: u } : null; } catch (e) { return null; } };
  const them = r => async () => { if (isMe(r)) return me('win')(); const n = first(r.who), K = { DAVID: 'tdavid', LEE: 'tlee', GENE: 'tgene' }[n.toUpperCase()] || r.face || 'hayden';   // the mates' own models, then the one they picked
    try { const C = window.TOPS_CASTART; if (C && C.get) { const a = await C.get(K, 'win', { name: r.who }); if (a) return typeof a === 'string' ? { url: a, full: true, cast: true } : Object.assign({ full: true, cast: true }, a); } } catch (e) {}
    try { const u = V.heroShot && V.heroShot({ s3: { base: 'ray' } }, n, 6); return u ? { url: u } : null; } catch (e) { return null; } };
  function scene(box, o) {
    box.innerHTML = ''; if (MO() && MO().stage && !o.plain) { try { const st = MO().stage(box, { tier: o.tier, mood: o.mood || 'msg', get: o.who || null, cup: o.cup || null }); if (!o.who) { const f = st.querySelector('.mo-fig'); if (f) f.remove(); } if (o.party && st._fx && !RM()) { st._fx.confetti(150, true); st._fx.flashes(80, .05, .4, 3); } return; } catch (e) { console.warn('season stage', e); box.innerHTML = ''; } }
    const r = document.createElement('div'); r.className = 'so-room'; r.style.backgroundImage = `url(${o.img || room(o.tier)})`; box.appendChild(r); if (!o.who) return;
    const i = document.createElement('img'); i.className = 'so-fig'; i.alt = ''; i.hidden = true; box.appendChild(i); let n = 0; const go = async () => { if (!i.isConnected || i.src) return; const a = await o.who(); if (a && a.url) { i.src = a.url; i.classList.toggle('full', !!a.full); i.hidden = false; } else if (++n < 30) setTimeout(go, 450); }; go(); }

  /* ---------- the pages ---------- */
  const CARDS = [
    { id: 'hall', tier: 6, k: 'Season ' + N, t: L.name, x: 'The Worlds have moved into the big room at Alexandra Palace. More than five thousand people, and a walkway of light with your name on it.' },
    { id: 'look', tier: 0, k: 'New look', t: 'Every room, rebuilt', x: 'Seven real rooms from the Kauri Arms to the Palace. New light, new board, new faces, and you standing in all of it.', who: () => me('hero') },
    { id: 'career', tier: 3, k: 'New career', t: 'Something to play for', x: 'A rival who keeps turning up in your draw. A list worth ticking off. A wrap at the end of every year on tour.' },
    { id: 'pub', tier: 0, k: 'Clean slate', t: 'Back to the pub', x: `Sixty dollars, a brass set and a Thursday night. Everybody starts again. Seasons 1 to ${PREV} stay on the wall.` }];
  const num = (v, d) => v == null || v === '' ? '–' : d ? (+v).toFixed(d) : String(v);
  function table(rs) { const row = r => `<li class="${isMe(r) ? 'me' : ''}"><i>${r.rank}</i><div><b>${esc(r.who)}</b><small>${esc(LEVEL[r.tier] || '')}${r.titles ? ` · ${r.titles} title${r.titles === 1 ? '' : 's'}` : ''}</small></div><span>${num(r.avg, 1)}</span><span>${num(r.t180)}</span><span>${num(r.best_leg)}</span></li>`;
    return `<ol class="so-tbl"><li class="hd" aria-hidden="true"><i></i><div></div><span>Avg</span><span>180s</span><span>Leg</span></li>${rs.map(row).join('')}</ol>`; }
  function finalPage() {
    if (rows && rows.length) { const c = rows[0], won = c.worlds_won > 0; return { id: 'final', tier: 6, mood: 'gold', party: true, cup: won ? 'worlds' : null, who: () => them(c), k: `Season ${PREV} · final standings`, t: c.who, gold: won ? (c.worlds_won > 1 ? `World Champion, ${c.worlds_won} times` : 'World Champion') : `Season ${PREV} winner`,
      x: won ? '' : `Nobody won the Worlds. ${first(c.who)} got the furthest.`, html: table(rows) }; }
    const s = sum(); if (!s) return null; const lv = LEVEL[s.level | 0]; return { id: 'mine', tier: s.level | 0, who: () => me('hero'), k: `Your Season ${PREV}`, t: s.worldsFurthest === 'W' ? 'World Champion' : lv, gold: '', x: 'It’s on the wall with everybody else’s.',
      html: `<div class="so-facts">${[[s.titles | 0, (s.titles | 0) === 1 ? 'title' : 'titles'], [s.n180 | 0, (s.n180 | 0) === 1 ? '180' : '180s'], [s.bestLeg || '–', 'best leg'], [s.matches || s.events || 0, s.matches ? 'matches' : 'events']].map(f => `<div class="lk-stat"><b>${f[0]}</b><small>${f[1]}</small></div>`).join('')}</div>` }; }

  let up = null;
  function open(force) {
    if (up || (!force && !due())) return false; standings(); const d = up = document.createElement('div'); d.id = 'soOpen'; d.className = 'so'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', L.title);
    d.innerHTML = '<div class="so-pic" aria-hidden="true"></div><div class="so-sh"></div><div class="so-seg" aria-hidden="true"></div><button type="button" class="so-skip">Skip</button><div class="so-body" aria-live="polite"></div><div class="so-ft"></div>'; document.body.appendChild(d); DE.classList.add('so-on');
    const others = [...document.body.children].filter(e => e !== d && !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName)); others.forEach(e => { e.inert = true; });
    const q = s => d.querySelector(s); let pages = CARDS.slice(), at = -1, t0 = Date.now(); LOG('s5_open', {});
    const draw = i => { at = i; const p = pages[i], last = p.last; d.dataset.page = p.id; q('.so-seg').innerHTML = pages.concat(last ? [] : [0]).map((_, n) => `<i class="${n < i ? 'done' : n === i ? 'on' : ''}"></i>`).join(''); q('.so-skip').hidden = last;
      scene(q('.so-pic'), { tier: p.tier, img: pic(i + 1, room(p.tier)), plain: files.has(`season/${i + 1}.webp`) && !last, mood: p.mood, who: p.who ? p.who() : null, cup: p.cup, party: p.party });
      q('.so-body').innerHTML = `<div class="so-in"><small class="so-k">${esc(p.k)}</small><h2>${esc(p.t)}</h2>${p.gold ? `<b class="so-gold">${window.TOPS_ICON ? TOPS_ICON('trophy') : ''}${esc(p.gold)}</b>` : ''}${p.x ? `<p>${esc(p.x)}</p>` : ''}${p.html || ''}</div>`; q('.so-body').scrollTop = 0;
      q('.so-ft').innerHTML = last ? `<button type="button" class="lk-btn" data-so="go"><span>Start your Season ${N} career</span><small>The Kauri Arms, Thursday night</small></button><button type="button" class="lk-btn is-q" data-so="look">Change my player first</button>` : '<button type="button" class="lk-btn" data-so="next"><span>Next</span></button>';
      const b = q('.so-ft .lk-btn'); try { b.focus({ preventScroll: true }); } catch (e) {} };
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
