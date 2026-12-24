/* TOPS LOOK · 50 STUDIO 1 of 7: the entrance and flight data. Pure (Node: tests/studio-data.js), no DOM, no clock, no randomness.
   window.TOPS_STUDIO (the documented surface; hud, moments, feel, audio, chars and career may call it, nothing else in 50studio* is public):
     .me()                 your entrance, always valid        .save(ent)  .flight()  .saveFlight(d)
     .opp(name, level)     the entrance a named opponent uses (a pro's own, else a stable one for that name and level)
     .nickOf(name)         "The Nuke" for Luke Littler, yours for you, '' when there is none
     .pack(ent, fd) / .unpack(o)   the small online form, checked on the way in (a mate's phone is never trusted)
     .unlock(kind, id)     { ok, why }  what you have earned
     TOPS_STAGE            the picture (50studio3_stage.js)      TOPS_ENTRANCE   when it plays in a match (50studio4_walk.js)
     TOPS_FLIGHT           the flights on the darts (50studio6_flight.js)        TOPS_TV   titles, lower thirds, tale of the tape, replay (50studio7_tv.js)
   Events on window: 'tops:walk' {who:'me'|'opp', phase:'start'|'cut'|'hit'|'end', name, level, final}, 'tops:entrance' (saved), 'tops:flight' (saved).
   Saved, additive: save.s5.ent, save.s5.fd. Looks only: nothing here is read by the throw, the odds, money or XP. */
(function (root) {
  'use strict';
  if (typeof window !== 'undefined' && !window.TOPS_STUDIO_ON) return;
  /* ---------- what you can pick ---------- need: lv = reach that level (0 pub .. 6 Palace), title = win that many titles, sponsor = a signed deal, world = the world title */
  const LEVELS = ['The Kauri Arms', 'The RSA', 'The Opens', 'DPNZ Tour', 'Trans-Tasman', 'Pro Tour', 'Alexandra Palace'];
  const PAT = [
    { id: 'wall', n: 'Name wall', need: {} }, { id: 'runway', n: 'Runway', need: {} }, { id: 'check', n: 'Chequers', need: {} },
    { id: 'pulse', n: 'On the beat', need: { lv: 1 } }, { id: 'flame', n: 'Flames', need: { lv: 1 } }, { id: 'tartan', n: 'Tartan', need: { lv: 2 } },
    { id: 'koru', n: 'Koru waves', need: { lv: 2 } }, { id: 'bolt', n: 'Lightning', need: { lv: 3 } }, { id: 'tui', n: 'Tūī feathers', need: { lv: 3 } },
    { id: 'rays', n: 'Board rays', need: { lv: 3 } }, { id: 'stars', n: 'Southern sky', need: { lv: 4 } }, { id: 'scale', n: 'Snakeskin', need: { lv: 5 } },
    { id: 'sponsor', n: 'Sponsor wall', need: { sponsor: 1 } }, { id: 'gold', n: 'Champion gold', need: { title: 1 } }];
  const COL = [['Red', '#E2232A'], ['Bone', '#F4F0E8'], ['Black', '#101114'], ['Gold', '#E8B84A'], ['Royal', '#1F4FD8'], ['Ice', '#8FD3FF'], ['Green', '#1E9E54'], ['Lime', '#A6D92F'], ['Teal', '#12A5A0'], ['Purple', '#6B35C9'], ['Pink', '#F0569B'], ['Orange', '#F2711C']];
  const CUE = [{ id: 'white', n: 'White beams', need: {} }, { id: 'lamp', n: 'House lamps', need: {} }, { id: 'own', n: 'Your colours', need: { lv: 1 } }, { id: 'dark', n: 'Blackout', need: { lv: 2 } }, { id: 'beat', n: 'On the beat', need: { lv: 3 } }, { id: 'gold', n: 'Gold', need: { title: 1 } }];
  const FX = [{ id: 'none', n: 'Nothing', need: {} }, { id: 'confetti', n: 'Confetti', need: {} }, { id: 'cold', n: 'Cold jets', need: { lv: 2 } }, { id: 'spark', n: 'Spark fountains', need: { lv: 3 } }, { id: 'fire', n: 'Flame jets', need: { lv: 4 } }, { id: 'goldrain', n: 'Gold rain', need: { title: 1 } }];
  const MOVE = [{ id: 'stroll', n: 'Give them a wave', need: {} }, { id: 'march', n: 'Straight through', need: {} }, { id: 'slow', n: 'Take your time', need: {} }, { id: 'pump', n: 'Fist pump', need: { lv: 1 } }, { id: 'crowd', n: 'Make some noise', need: { lv: 1 } }, { id: 'point', n: 'Point at the camera', need: { lv: 2 } }];
  /* poses and moves are solved on his own bones by 50studio2b_pose.js */
  const POSE = [{ id: 'cheer', n: 'Arms up', need: {} }, { id: 'pump', n: 'Fist pump', need: {} }, { id: 'clap', n: 'Applaud the room', need: {} }, { id: 'ear', n: 'Hand to the ear', need: {} }, { id: 'victory', n: 'Number one', need: { lv: 1 } }, { id: 'wide', n: 'Bring it on', need: { lv: 1 } }, { id: 'look', n: 'Cold stare', need: { lv: 2 } }, { id: 'no', n: 'Not tonight', need: { lv: 3 } }];
  /* only tracks that are in the repo. hook = seconds in where the walk starts */
  const SONG = [{ id: 'venue', n: 'House track', s: 'Changes with the room', need: {} },
    { id: 'arena', n: 'Arena anthem', s: 'Big claps, big chorus', bpm: 128, f: 's3/music/walkon/arena.mp3', need: {} }, { id: 'rock', n: 'Rock riff', s: 'Loud guitars', bpm: 140, f: 's3/music/walkon/rock.mp3', need: {} },
    { id: 'sing', n: 'Terrace singalong', s: 'Stomp and clap', bpm: 110, f: 's3/music/walkon/sing.mp3', need: {} }, { id: 'beats', n: 'Dance floor', s: 'Four on the floor', bpm: 124, f: 's3/music/walkon/beats.mp3', need: {} },
    { id: 'good', n: 'Feel-good', s: 'Brass and funk', bpm: 116, f: 's3/music/walkon/good.mp3', need: {} }, { id: 'kiwi', n: 'Island strum', s: 'Barbecue weather', bpm: 100, f: 's3/music/walkon/kiwi.mp3', need: {} },
    { id: 'leerap', n: 'Rap', s: 'Lee', bpm: 92, f: 'assets/voice/walk_lee.mp3', need: {} }, { id: 'energy', n: 'Walk-On Energy', s: 'Lee', bpm: 128, f: 'assets/voice/walk_energy.mp3', need: {} }, { id: 'lounge', n: 'Late-night Lounge', s: 'Lee', bpm: 96, f: 'assets/voice/walk_lounge.mp3', need: {} }];
  const HOUSE = [['pub', 96], ['club', 104], ['opens', 128], ['dpnz', 122], ['tt', 112], ['palace', 128], ['palace', 128]];   // level -> the venue's own track (tc/music.js) and its tempo
  const WHEN = [{ id: 'smart', n: 'First match and big nights' }, { id: 'all', n: 'Every match' }, { id: 'big', n: 'Big nights' }, { id: 'off', n: 'Never' }];
  const KIND = { pat: PAT, cue: CUE, fx: FX, move: MOVE, pose: POSE, song: SONG };
  const has = (L, id) => L.some(x => x.id === id), of = (kind, id) => (KIND[kind] || []).find(x => x.id === id);

  /* ---------- typed words ---------- letters of any alphabet, digits and a few marks; no control characters, no emoji, no runs of spaces */
  const NICK_MAX = 20, TEXT_MAX = 10;
  function clean(s, max) { let t = String(s == null ? '' : s); try { t = t.normalize('NFC'); } catch (e) {} t = t.replace(/[\u2018\u2019\u02BC`]/g, "'").replace(/[^\p{L}\p{M}\p{N} '&.!\-]/gu, '').replace(/\s+/g, ' ').replace(/^\s+/, ''); return Array.from(t).slice(0, max).join(''); }
  const nick = s => { const t = clean(s, NICK_MAX).trim(); return /[\p{L}\p{N}]/u.test(t) ? t : ''; };
  const text = s => { const t = clean(s, TEXT_MAX).trim(); return /[\p{L}\p{N}]/u.test(t) ? t : ''; };
  /* one or two lines, split where the longer line is shortest: "The Flying Scotsman" -> THE FLYING / SCOTSMAN */
  function lines(s, one) { const t = String(s || '').toUpperCase().trim(), w = t.split(' '); if (w.length < 2 || t.length <= (one || 8)) return [t]; let b = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), c = w.slice(i).join(' '), m = Math.max(a.length, c.length) + (a.length > c.length ? .1 : 0); if (!b || m < b[2]) b = [a, c, m]; } return b.slice(0, 2); }

  /* ---------- colours ---------- */
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c.toUpperCase() : d;
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const luma = h => { const [r, g, b] = rgb(h).map(v => Math.pow(v / 255, 2.2)); return .2126 * r + .7152 * g + .0722 * b; };
  /* words on a colour: whichever of bone or near black is easier to read */
  const ink = h => luma(h) > .30 ? '#0B0C0E' : '#F4F0E8';

  /* ---------- the entrance ---------- */
  const DEF = { v: 1, nick: '', pat: 'wall', c1: '#E2232A', c2: '#F4F0E8', cue: 'white', fx: 'confetti', move: 'stroll', pose: 'cheer', song: 'venue', back: 1, when: 'smart' };
  function ent(e) { e = e && typeof e === 'object' ? e : {}; const p = (k, L) => has(L, e[k]) ? e[k] : DEF[k];
    return { v: 1, nick: nick(e.nick), pat: p('pat', PAT), c1: hex(e.c1, DEF.c1), c2: hex(e.c2, DEF.c2), cue: p('cue', CUE), fx: p('fx', FX), move: p('move', MOVE), pose: p('pose', POSE), song: e.song === 'yt' ? 'yt' : p('song', SONG), back: e.back === 0 || e.back === false ? 0 : 1, when: p('when', WHEN) }; }

  /* ---------- flights ---------- */
  const FSHAPE = [{ id: 'std', n: 'Standard', need: {} }, { id: 'slim', n: 'Slim', need: {} }, { id: 'pear', n: 'Pear', need: {} }, { id: 'kite', n: 'Kite', need: {} }, { id: 'vapor', n: 'Dart tail', need: { lv: 1 } }, { id: 'shot', n: 'Fishtail', need: { lv: 2 } }, { id: 'ar', n: 'Round', need: { lv: 2 } }];
  const FPAT = [{ id: 'plain', n: 'Plain', need: {} }, { id: 'half', n: 'Two-tone', need: {} }, { id: 'stripe', n: 'Stripes', need: {} }, { id: 'chev', n: 'Chevrons', need: {} }, { id: 'check', n: 'Chequers', need: {} }, { id: 'tartan', n: 'Tartan', need: { lv: 1 } }, { id: 'flame', n: 'Flames', need: { lv: 1 } }, { id: 'koru', n: 'Koru', need: { lv: 2 } }, { id: 'bolt', n: 'Lightning', need: { lv: 2 } }, { id: 'rays', n: 'Board rays', need: { lv: 3 } }, { id: 'tui', n: 'Tūī feathers', need: { lv: 3 } }, { id: 'stars', n: 'Southern sky', need: { lv: 4 } }, { id: 'scale', n: 'Snakeskin', need: { lv: 5 } }, { id: 'gold', n: 'Champion gold', need: { title: 1 } }];
  const FIN = [{ id: 'matte', n: 'Matte', need: {} }, { id: 'gloss', n: 'Gloss', need: {} }, { id: 'clear', n: 'See-through', need: { lv: 1 } }, { id: 'foil', n: 'Foil', need: { lv: 2 } }, { id: 'holo', n: 'Rainbow foil', need: { lv: 3 } }];
  KIND.fshape = FSHAPE; KIND.fpat = FPAT; KIND.fin = FIN;
  const FDEF = { v: 1, on: 0, shape: 'std', pat: 'chev', c1: '#101114', c2: '#E2232A', ct: '#F4F0E8', text: '', fin: 'gloss' };
  function fd(e) { e = e && typeof e === 'object' ? e : {}; const p = (k, L) => has(L, e[k]) ? e[k] : FDEF[k]; return { v: 1, on: e.on ? 1 : 0, shape: p('shape', FSHAPE), pat: p('pat', FPAT), c1: hex(e.c1, FDEF.c1), c2: hex(e.c2, FDEF.c2), ct: hex(e.ct, FDEF.ct), text: text(e.text), fin: p('fin', FIN) }; }
  const fkey = d => [d.shape, d.pat, d.c1, d.c2, d.ct, d.text, d.fin].join('|');

  /* ---------- online ---------- short keys, whole thing under 220 characters; anything odd falls back to a default */
  const pack = (e, d) => { e = ent(e); d = fd(d); const o = { e: [e.nick, e.pat, e.c1, e.c2, e.cue, e.fx, e.move, e.pose, e.song, e.back] }; if (d.on) o.f = [d.shape, d.pat, d.c1, d.c2, d.ct, d.text, d.fin]; return o; };
  function unpack(o) { if (!o || typeof o !== 'object') return null; const a = Array.isArray(o.e) ? o.e : null, f = Array.isArray(o.f) ? o.f : null; if (!a && !f) return null;
    return { ent: a ? ent({ nick: a[0], pat: a[1], c1: a[2], c2: a[3], cue: a[4], fx: a[5], move: a[6], pose: a[7], song: a[8] === 'yt' ? 'arena' : a[8], back: a[9] }) : null, fd: f ? fd({ on: 1, shape: f[0], pat: f[1], c1: f[2], c2: f[3], ct: f[4], text: f[5], fin: f[6] }) : null }; }

  /* ---------- unlocks ---------- ctx: { lv: best level reached, titles, sponsor: name or '', world } */
  function check(need, ctx) { need = need || {}; if (need.lv && (ctx.lv | 0) < need.lv) return { ok: false, why: 'Reach ' + LEVELS[need.lv] }; if (need.title && (ctx.titles | 0) < need.title) return { ok: false, why: 'Win a title' }; if (need.sponsor && !ctx.sponsor) return { ok: false, why: 'Sign a sponsor' }; return { ok: true, why: '' }; }
  /* an entrance you no longer hold the key to (a sponsor deal that ended) plays with the default for that part; the pick itself stays saved */
  function allowed(e, ctx) { const o = Object.assign({}, e); for (const k of ['pat', 'cue', 'fx', 'move', 'pose', 'song']) { const it = of(k, o[k]); if (it && !check(it.need, ctx).ok) o[k] = DEF[k]; } return o; }
  /* what the next level, title or deal would open, for the studio's footer */
  const next = ctx => { const lv = (ctx.lv | 0) + 1, L = []; if (lv > 6) return null; for (const k of ['pat', 'cue', 'fx', 'move', 'pose']) KIND[k].forEach(x => { if (x.need.lv === lv) L.push(x.n); }); return { lv, at: LEVELS[lv], list: L }; };

  /* ---------- the others ---------- real nicknames, the colours they are known for */
  const P = (nick, pat, c1, c2, song, cue, fx, pose, move) => ({ nick, pat, c1, c2, song, cue: cue || 'own', fx: fx || 'spark', pose: pose || 'cheer', move: move || 'stroll' });
  const PROS = {
    'LUKE LITTLER': P('The Nuke', 'bolt', '#6B35C9', '#F2C021', 'beats', 'beat', 'fire', 'pump', 'march'), 'MICHAEL VAN GERWEN': P('Mighty Mike', 'runway', '#1E9E54', '#F4F0E8', 'arena', 'own', 'fire', 'pump', 'march'),
    'GERWYN PRICE': P('The Iceman', 'bolt', '#8FD3FF', '#F4F0E8', 'arena', 'dark', 'cold', 'victory'), 'PETER WRIGHT': P('Snakebite', 'scale', '#A6D92F', '#F0569B', 'good', 'beat', 'confetti', 'happy', 'crowd'),
    'MICHAEL SMITH': P('Bully Boy', 'flame', '#1F4FD8', '#F4F0E8', 'rock'), 'RAYMOND VAN BARNEVELD': P('Barney', 'runway', '#F2711C', '#F4F0E8', 'sing', 'white', 'confetti', 'clap'),
    'FALLON SHERLOCK': P('Queen of the Palace', 'wall', '#F0569B', '#F4F0E8', 'beats', 'own', 'spark'), 'LUKE HUMPHRIES': P('Cool Hand Luke', 'pulse', '#1F4FD8', '#8FD3FF', 'beats', 'white', 'spark', 'clap'),
    'GARY ANDERSON': P('The Flying Scotsman', 'tartan', '#1F4FD8', '#E2232A', 'good', 'white', 'confetti', 'clap', 'slow'), 'PHIL TAYLOR': P('The Power', 'bolt', '#E8B84A', '#101114', 'arena', 'gold', 'goldrain', 'victory'),
    'NATHAN ASPINALL': P('The Asp', 'scale', '#E2232A', '#101114', 'sing', 'own', 'spark', 'pump'), 'JONNY CLAYTON': P('The Ferret', 'flame', '#E2232A', '#1E9E54', 'sing'), 'ROB CROSS': P('Voltage', 'bolt', '#F2C021', '#1F4FD8', 'rock'),
    'STEPHEN BUNTING': P('The Bullet', 'rays', '#F2711C', '#F4F0E8', 'sing', 'beat', 'confetti', 'clap', 'crowd'), 'JAMES WADE': P('The Machine', 'check', '#101114', '#E2232A', 'rock'), 'DAMON HETA': P('The Heat', 'flame', '#F2C021', '#1E9E54', 'rock', 'own', 'fire'),
    'BEN ROBB': P('Big Rig', 'runway', '#101114', '#F4F0E8', 'kiwi', 'white', 'spark', 'pump', 'march'), 'HAUPAI PUHA': P('Hopes', 'koru', '#12A5A0', '#F4F0E8', 'kiwi', 'own', 'spark', 'clap') };
  const NICKS = { 'Big Mal': 'Big Mal', 'Pete the Plumber': 'The Plumber', 'Dave Hurring': 'Davo', Shazza: 'Shazza' };
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const pro = n => PROS[String(n || '').toUpperCase().replace(/\s+/g, ' ').trim()];
  function nickOf(n) { const p = pro(n); if (p) return p.nick; const q = /['"]([^'"]{2,20})['"]/.exec(n || ''); return q ? nick(q[1]) : NICKS[n] || ''; }
  /* a local with no famous entrance gets one that suits the room they play in: stable for the name, never something their level has not reached */
  function opp(name, level) { const lv = Math.max(0, Math.min(6, level | 0)), p = pro(name); if (p) return ent(Object.assign({ back: 1 }, p)); const h = hash(name || 'x'), ok = L => L.filter(x => !x.need.title && !x.need.sponsor && (x.need.lv || 0) <= lv && x.id !== 'yt'), at = (L, s) => L[(h >>> s) % L.length].id;
    const c = COL.filter((x, i) => i !== 1 && i !== 2), a = (h >>> 3) % c.length, d = (h >>> 9) % 3 === 0 ? 1 : (h >>> 9) % 3 === 1 ? 2 : -1, c2 = d > 0 ? COL[d][1] : c[(a + 3 + (h >>> 12) % 4) % c.length][1];
    return ent({ nick: nickOf(name) || String(name || '').split(' ').slice(-1)[0], pat: at(ok(PAT), 0), c1: c[a][1], c2, cue: at(ok(CUE), 6), fx: at(ok(FX), 14), move: at(ok(MOVE), 17), pose: at(ok(POSE), 20), song: at(SONG.slice(1, 7), 23), back: 1 }); }

  const S5 = { LEVELS, PAT, COL, CUE, FX, MOVE, POSE, SONG, HOUSE, WHEN, FSHAPE, FPAT, FIN, KIND, DEF, FDEF, NICK_MAX, TEXT_MAX, clean, nick, text, lines, hex, rgb, luma, ink, ent, fd, fkey, pack, unpack, check, allowed, next, opp, nickOf, pro, hash, of };
  if (typeof module !== 'undefined' && module.exports) { module.exports = S5; return; }

  /* ---------- the page side ---------- */
  const st = () => { try { return save; } catch (e) { return {}; } }, box = () => { const s = st(); if (!s.s5 || typeof s.s5 !== 'object') s.s5 = {}; return s.s5; };
  S5.ctx = () => { const o = { lv: 0, titles: 0, sponsor: '', world: 0 }; try { const c = career(), k = c && c.circuit; if (k) { o.lv = Math.max(k.level | 0, ...(k.history || []).map(h => h.level | 0), 0); const t = (k.titles || []).filter(x => x.finish === 'W'); o.titles = t.length; o.world = t.filter(x => (x.level | 0) >= 6).length; } else if (c) o.lv = c.tier | 0; } catch (e) {} try { const a = window.TOPS_S4SPONS && TOPS_S4SPONS.active && TOPS_S4SPONS.active(); if (a && a.id) o.sponsor = a.label || a.brand || a.id; } catch (e) {} return o; };
  S5.unlock = (kind, id) => { const it = of(kind, id); return it ? check(it.need, S5.ctx()) : { ok: false, why: '' }; };
  /* a first entrance made from what the save already says: the song you chose before Season 5, your shirt colour */
  S5.raw = () => { const s = st(), b = s.s5 && s.s5.ent; if (b) return ent(b); const e = Object.assign({}, DEF); if (s.walkon === 'yt' && s.walkYT) e.song = 'yt'; else if (has(SONG, s.walkon)) e.song = s.walkon; return ent(e); };
  S5.me = () => { const e = allowed(S5.raw(), S5.ctx()); if (e.song === 'yt' && !(st().walkYT && st().walkYT.id)) e.song = 'venue'; return e; };
  S5.save = e => { box().ent = ent(e); try { persist(); } catch (x) {} try { typeof mpTrack === 'function' && mpTrack(); } catch (x) {} window.dispatchEvent(new CustomEvent('tops:entrance')); return S5.me(); };
  S5.flight = () => fd((st().s5 || {}).fd); S5.saveFlight = d => { box().fd = fd(d); try { persist(); } catch (x) {} try { typeof mpTrack === 'function' && mpTrack(); } catch (x) {} window.dispatchEvent(new CustomEvent('tops:flight')); return S5.flight(); };
  window.TOPS_STUDIO = S5;
})(typeof window !== 'undefined' ? window : globalThis);
