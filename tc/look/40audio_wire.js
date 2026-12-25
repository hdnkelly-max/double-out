/* TOPS SOUND, part 2: the game's events to the engine (look, 24 Dec). Wraps the game's own audio functions by name; reads the match (S), never writes to it.
   Off with ?look=0 or ?snd=0 (the old sounds then run as before).
   - One path out: any node an older module connects to the master or straight to the phone goes through the softened "leg" bus, so mute, the limiter and the
     Effects slider cover everything (five modules went round the master before this).
   - The caller's lines, the crowd takes and the 180 call are loaded and played here: a line is decoded when it is called (36 kept), not 350 at boot.
   - Media elements (menu tracks, the walk-on) run through a gain node: iOS ignores element.volume, so on an iPhone the menu music played three times too loud
     and a walk-on track could not fade out. */
(function () {
  'use strict';
  if (!window.TOPS_LOOK || !window.TOPS_SND || typeof AU === 'undefined') return;
  try { if (new URLSearchParams(location.search).get('snd') === '0') return; } catch (e) {}
  const SND = window.TOPS_SND, $id = i => document.getElementById(i), safe = (f, d) => { try { return f(); } catch (e) { ST.errors++; return d; } };
  const ST = { errors: 0, blocked: 0, rerouted: 0, wakes: 0, stuck: 0, taps: 0 }; const now = () => performance.now();
  const s0 = () => (typeof S !== 'undefined' ? S : null), held = () => safe(() => !!(window.TOPS_muteOn && TOPS_muteOn()), false);
  let E = null, quiet = 0, legT = 0, inVisit = false;
  const muted = () => quiet > 0 || now() < legT;   /* the older synths stay silent while a designed sound covers the moment */
  const hushLeg = ms => { legT = Math.max(legT, now() + ms); if (E) E.duck('leg', -50, 0, E.ctx.currentTime + ms / 1000, .01, .25); };   /* modules with their own oscillators can't be asked, so their bus is closed */
  const tier = () => safe(() => LOOK.tier(), 0) || 0;

  /* ---------------- files ---------------- */
  const _fetch = window.fetch ? window.fetch.bind(window) : null; const PRE = {};
  const get = u => PRE[u] || _fetch(u).then(r => r && r.ok ? r.arrayBuffer() : null).catch(() => null);
  const OLD = /^assets\/voice\/(?!walk_|menu_)[A-Za-z0-9_]+\.mp3/;   /* the older loaders (350 caller lines, nine crowd takes) stand down: this file loads those itself */
  if (_fetch) window.fetch = function (u) { if (typeof u === 'string' && OLD.test(u)) { ST.blocked++; return Promise.resolve({ ok: false, status: 0, arrayBuffer: () => Promise.reject(new Error('snd')) }); } return _fetch.apply(null, arguments); };
  const VAB = new Map(); let vq = [], vrun = 0;
  const vget = k => { if (!VAB.has(k)) VAB.set(k, get('assets/voice/' + k + '.mp3').then(b => { if (!b) VAB.delete(k); return b || (k === 'lee_180' ? vget('s180') : null); })); return VAB.get(k).then(b => b ? b.slice(0) : null); };
  function voiceQueue() {   /* at a match: the lines most likely first, three at a time, bytes only */
    if (vq.length || vrun || !AU.caller) return; const first = ['gameon', 'gl1', 'gl2', 'gl3', 'gsm', 'bust', 'lee_180', 's180', 's26', 's41', 's45', 's60', 's81', 's85', 's100', 's140', 's0']; const all = safe(() => TOPS_voiceNames(), []);
    vq = first.concat(all.filter(k => !first.includes(k))).filter(k => !VAB.has(k)); const step = () => { const s = s0(); if (!vq.length || !s || s.done || document.hidden) { vq = []; vrun--; return; } vget(vq.shift()).finally(() => setTimeout(step, 30)); };
    vrun = 1; step(); setTimeout(() => { for (let i = 0; i < 2; i++) { vrun++; step(); } }, 9000);   /* one at a time while the walk-on and the room are still loading */
  }

  /* ---------------- the graph ---------------- */
  const mix0 = { music: .8, crowd: 1, caller: 1, sfx: 1 }; let MIX = Object.assign({}, mix0); try { const m = JSON.parse(localStorage.getItem('tops_mix') || 'null'); if (m) for (const k in mix0) if (typeof m[k] === 'number' && m[k] >= 0 && m[k] <= 1) MIX[k] = m[k]; } catch (e) {}
  const eng = m => ({ music: m.music / .8, crowd: m.crowd, caller: m.caller, sfx: m.sfx });
  { const AN = window.AudioNode && AudioNode.prototype, _c = AN && AN.connect; if (_c) AN.connect = function (d) { if (E && !this.__snd && d && !d.__snd && this.context === E.ctx && (d === AU.master || d === E.ctx.destination)) { ST.rerouted++; return _c.call(this, E.V.leg); } return _c.apply(this, arguments); }; }
  function attach() {
    if (E || !AU.ctx || !AU.master) return E; E = safe(() => SND._make({ ctx: AU.ctx, master: AU.master, load: u => get(u).then(b => { delete PRE[u]; if (!b) throw new Error('no ' + u); return b; }), voice: vget, tell: d => window.dispatchEvent(new CustomEvent('tops:crowd', { detail: d })), log: e => { if (window.TOPS_SNDLOG) TOPS_SNDLOG.push(e); }, on: () => AU.on && !held(), caller: () => AU.caller }), null); if (!E) return null;
    safe(() => AU.crowdGain && AU.crowdGain.disconnect());   /* the old synthetic hum */
    E.setMix(eng(MIX)); E.load('core'); E.setVenue(tier()); safe(() => { const C = window.TopsCards && TopsCards.Sfx; if (C) { C.ctx = AU.ctx; C.base = 'assets/cards/sfx/'; } });   /* the pack screen only names its folder when it makes its own context */ watch(); if (window.__walkOut) toMusic(window.__walkOut); return E;
  }
  { const _ai = audioInit; audioInit = function () { const r = _ai.apply(this, arguments); safe(attach); return r; }; } attach();
  setTimeout(() => { safe(() => { const f = TOPS_SNDMAP.f.core[0]; if (_fetch && !(E && E.ready('core'))) PRE[f] = PRE[f] || get(f); }); }, 2500);

  /* ---------------- the public face ---------------- */
  const P = (n, o) => (E || attach()) && !held() ? E.play(n, o) : null, React = (k, o) => E && !held() ? E.react(k, o) : 0;
  Object.assign(SND, { play: P, react: React, say: (k, o) => E ? E.say(k, o) : null, hush: v => { hushX = v ? .28 : null; }, engine: () => E, stats: () => Object.assign({}, ST, E ? E.stats : {}), mix: () => Object.assign({}, MIX), cover: hushLeg,
    setMix(m) { for (const k in mix0) if (typeof m[k] === 'number') MIX[k] = Math.max(0, Math.min(1, m[k])); try { localStorage.setItem('tops_mix', JSON.stringify(MIX)); } catch (e) {} if (E) E.setMix(eng(MIX)); return SND.mix(); } });
  let hushX = null;
  function sting(n, o, cover) { const h = P(n, o); if (h) hushLeg(cover || 2200); return h; }

  /* ---------------- 1. the dart ---------------- */
  const W = [6.35, 15.9, 99, 107, 162, 170], step = Math.PI / 10;   /* the wires: rings, then the twenty spokes */
  function wireGap(x, y) { const r = Math.hypot(x, y); let g = Math.min.apply(null, W.map(w => Math.abs(r - w))); if (r > 16 && r < 171) { const a = Math.atan2(x, y), k = Math.abs((((a + step / 2) % step) + step) % step); g = Math.min(g, Math.min(k, step - k) * r); } return g; }
  let t20 = 0, t20s = null;
  function hitSound(x, y, far, h, bo) {
    if (bo) { P('bounce', { far }); P('clatter', { at: .33, far }); return; }
    const near = wireGap(x, y) < .9, rm = SND.VENUES[E.venue()].hit, o = { far, semi: rm[0], gain: rm[1], send: rm[2] }; if (!h || h.v === 0) { P('hit_miss', o); if (near) P('wire', { far, gain: -6 }); return; }
    P(h.label === 'BULL' ? 'hit_bull' : h.m === 3 ? 'hit_treble' : h.dbl ? 'hit_double' : 'hit', o); if (near) P('wire', { far, gain: -5 });
  }
  if (typeof land === 'function') {
    const _l = land; land = function (x, y, far) {
      const s = s0(); if (!E || !s) return _l.apply(this, arguments);
      let c = null; safe(() => { const me = s.p[s.cur], need = Math.ceil((s.bestOf || 1) / 2), ai = !!(me.ai || s.mateTurn), h = scoreAt(x, y); c = { bull: !!s.bull, me, cur: s.cur, mine: s.cur === 0 && !me.ai, ai, dart: s.dart, vs: s.visitStart, legs: me.legs, need, h, bo: !s.bull && !!(me.ai ? s.aiBo : s.boNext), chance: !s.bull && !s.practice && me.legs === need - 1 && me.score <= 50 && (me.score === 50 || me.score % 2 === 0) }; hitSound(x, y, !!far, h, c.bo); });
      quiet++; let r; try { r = _l.apply(this, arguments); } finally { quiet--; }
      if (c && !c.bull) safe(() => after(s, c)); return r;
    };
  }
  function after(s, c) {
    if (s0() !== s) return; const me = c.me, last = s.visit && s.visit[s.visit.length - 1], bust = !!(last && last.bust), won = me.legs > c.legs, late = s.cine && window.TOPS_FEEL ? .75 : 0, done = c.dart === 3 && !bust && !won, got = c.vs - me.score, o = { mine: c.mine }, g = c.mine ? 0 : -7;
    if (t20s !== s.visit) { t20s = s.visit; t20 = 0; }
    if (bust) { if (c.mine) sting('bust', { at: .04 }, 1400); React('bust', o); return; }
    if (won) {
      const match = me.legs >= c.need, bull = c.h && c.h.label === 'BULL'; hushLeg(match ? 4200 : 2600);
      if (match) { if (c.mine) { P('match', { at: .5 + late * .5 }); if (bull) P('bullfin', { gain: -4 }); } else P('lose', { at: 1.5 }); React('match', o); }
      else { P(bull && c.mine ? 'bullfin' : 'leg', { at: .06, gain: g }); React(c.vs >= 100 ? 'out' : 'leg', o); }
      return;
    }
    if (c.h && c.h.n === 20 && c.h.m === 3 && !c.bo) { t20++; if (t20 < 3) P('perfect', { gain: (t20 === 1 ? -13 : -10) + (c.mine ? 0 : -5), semi: t20 === 1 ? -7 : -3, at: .02 }); }   /* the 180 ladder: each T20 rings a step higher */
    if (done && got >= 180) { sting('max180', { gain: g, at: late }, 3600); React('max', o); }
    else if (done && got >= 140) { sting('ton40', { at: .05, gain: g }, 1700); React('big', o); }
    else if (done && got >= 100) { sting('ton', { at: .05, gain: g }, 1100); React('ton', o); }
    else if (c.chance && !s.done) React('ooh', o);
    else if (done && got < 30 && c.mine) React('lo', o);
  }
  if (typeof release === 'function') { const _r = release; release = function () {
    const s = s0(), was = !!(s && s.pulling); quiet++; let r; try { r = _r.apply(this, arguments); } finally { quiet--; }
    if (was && s0() === s && !s.pulling) safe(() => { const Fl = window.TOPS_FEEL, rel = Fl && Fl.REL || 150; P('whoosh', { at: Math.max(0, rel - 45) / 1000 }); if (s.cine) { const fly = Fl ? (Fl.flyMs ? Fl.flyMs(s, 0, true) : 1500) : 2400; P('riser', { at: Math.max(0, (rel + fly - 1330) / 1000) }); } });
    return r; }; }
  if (typeof startPull === 'function') { const _p = startPull; startPull = function () { const s = s0(), was = !!(s && s.pulling); quiet++; let r; try { r = _p.apply(this, arguments); } finally { quiet--; } if (s && s.pulling && !was) P('lock'); return r; }; }
  if (typeof startTurn === 'function') { const _s = startTurn; startTurn = function () { const s = s0(), had = safe(() => s && !s.bull && !s.done && V.stuck && V.stuck.filter(d => d.visible !== false).length, 0); quiet++; let r; try { r = _s.apply(this, arguments); } finally { quiet--; } if (had) P('pull_out', { gain: s && s.cur === 0 ? -5 : 0, far: false, at: .03 }); return r; }; }

  /* ---------------- 2. the older helpers, mapped onto the library ---------------- */
  sfxDartHit = (_h => function (kind, far) { if (muted() && quiet) return; if (E && E.ready('core')) { P(kind === 'miss' ? 'hit_miss' : kind === 'wire' ? 'wire' : 'hit', { far }); return; } return _h.apply(this, arguments); })(sfxDartHit);
  noiseBurst = (_n => function (o) { o = o || {}; if (E) { if (o.freq === 900 && o.q === .4) { P('whoosh', { gain: -7, send: .3 }); return; }   /* the opponent lets go */
      if (muted() || (o.dur === .04 && o.q === .8) || (o.dur === .13 && o.freq === 1500)) return; } return _n.apply(this, arguments); })(noiseBurst);   /* the match-dart hand clap and the flight hiss have proper sounds now */
  thump = (_t => function (f, d, g, at) { if (E) { if (f === 48 && d === .34) { P('set'); return; } if (f === 58 && d === .22) { P('set', { gain: 2, semi: -3 }); return; } if (f === 56 && d === .12) { P('heart', { gain: g >= .2 ? 1 : -4 }); return; } if ((f === 48 && d === .14) || muted()) return; } return _t.apply(this, arguments); })(thump);
  sfxSwell = (_w => function (lv, d, f) { if (!E) return _w.apply(this, arguments); if (muted() || (f === 520 && d === 1.3)) return; if (f === 560 && d === 1.5) { sting('decider', {}, 1600); return; } React(f <= 450 ? 'ooh' : 'ton'); })(sfxSwell);
  let hold = 0; sfxCheer = big => { if (now() > hold) React(big ? 'big' : 'ton'); }; sfxClap = () => React('ton'); sfxGroan = () => React('lo'); safe(() => window.TOPS_FD_GUARD && TOPS_FD_GUARD());   /* these three had been switched off: MC intros, promotions and level-ups were silent */
  sfxHeart = () => P('heart', { gain: -1 }); sfxLock = () => {}; sfxLevel = () => { if (!muted()) P('ui_note'); };
  sfxPerfect = n => { const k = [0, 2, 4, 7, 9, 12][Math.max(0, Math.min(5, n | 0))]; if (muted() && n >= 4) return; P('perfect', { semi: k }); safe(() => navigator.vibrate && LOOK.haptics() && navigator.vibrate(12)); };
  safe(() => { if (typeof sfxC === 'function') sfxC = k => P({ thud: 'ui_stamp', coin: 'ui_coin', tick: 'ui_tick', lvl: 'ui_note' }[k] || 'ui_tick'); });
  if (typeof LOOK !== 'undefined') { const ct = LOOK.crowd; LOOK.crowd = k => { if (!E) return ct(k); if (!quiet) React({ ton: 'ton', big: 'big', one80: 'max', out: 'leg', tonOut: 'out', win: 'match' }[k]); }; const tn = LOOK.tone; LOOK.tone = function () { if (E && muted()) return; return tn.apply(this, arguments); }; }
  safe(() => { TOPS_S4PRE = () => {}; });

  /* ---------------- 3. the caller ---------------- */
  if (typeof callVisit === 'function') { const _cv = callVisit; callVisit = function (total, ctx) {
    const s = s0(); if (!E || !s) return _cv.apply(this, arguments); let who = null, need = 1; safe(() => { who = s.p[s.cur]; need = Math.ceil((s.bestOf || 1) / 2); });
    inVisit = true; quiet++; if (total < 20 || ctx) E.duck('leg', -60, 0, E.ctx.currentTime + 1.3, .01, .1); let r; try { r = _cv.apply(this, arguments); } finally { inVisit = false; quiet--; }
    safe(() => { if (ctx === 'gameshot') { const m = who && who.legs >= need; E.say(m ? 'gsm' : 'gl' + Math.max(1, Math.min(13, legsPlayed())), { delay: m ? .2 : .5 }); } else if (ctx === 'bust') E.say('bust', { delay: .35 }); else if (total === 180) E.say('lee_180', { delay: s.cine && window.TOPS_FEEL ? 1.35 : .95 }); else E.say('s' + total, { delay: total >= 100 ? .32 : .22 }); });
    return r; }; }
  /* every other spoken line in a match ("you require", "game on") is mapped to a recording by TOPS_lineClip: that is where it is picked up */
  if (window.TOPS_lineClip) { const _lc = TOPS_lineClip; window.TOPS_lineClip = function () { const k = _lc.apply(this, arguments); if (k && E && !inVisit && s0() && !s0().done) safe(() => E.say(k, { delay: k[0] === 'r' ? .3 : .1, wait: k[0] === 'r' ? 2.6 : 1.5 })); return k; }; }
  window.TOPS_clip = () => !!E;

  /* ---------------- 4. the room: beds, venue, hush ---------------- */
  let TK = { set: null, v: -1, bufs: [], gen: 0 }, lastS = null, doneAt = 0, dead = 0, lastCT = -1;
  const dec = b => { if (AU.ctx) return AU.ctx.decodeAudioData(b); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; return O ? new O(2, 1, 48000).decodeAudioData(b) : Promise.reject(new Error('no audio')); };
  function takes(v) { if (TK.v === v) return; const [set, ns] = SND.VENUES[v].bed, gen = TK.gen + 1; TK = { set, v, bufs: [], gen }; if (E) { E.bedStop(.3); E.setTakes([]); } ns.forEach(i => get(`assets/voice/${set}_${i}.mp3`).then(b => b && dec(b)).then(b => { if (b && TK.gen === gen) { TK.bufs.push(b); if (E) E.setTakes(TK.bufs); } }).catch(() => {})); }
  const homeTier = () => safe(() => { const c = career(); return c ? (c.tier | 0) : 0; }, 0);
  const matchTier = s => safe(() => { const i = TIERS.indexOf(s.tier); return i >= 0 ? i : tier(); }, 0);
  if (typeof showHub === 'function') { const _sh = showHub; showHub = function () { const r = _sh.apply(this, arguments); setTimeout(() => safe(() => { const s = s0(); if (!s || s.done) takes(homeTier()); if (E) { E.load('moment'); E.load(SND.VENUES[homeTier()].set); } }), 1200); return r; }; }
  window.TOPS_bed = () => ({ want: SND.VENUES[TK.v < 0 ? homeTier() : TK.v].bed[0], crowd: TK.set === 'crowd' ? TK.bufs.length : 0, pub: TK.set === 'pub' ? TK.bufs.length : 0, mb: +(TK.bufs.reduce((a, b) => a + b.length * b.numberOfChannels * 4, 0) / 1048576).toFixed(1), cur: TK.set });
  function room() {
    const s = s0(); if (!E) return; if (held()) return; const live = !!(s && !s.practice && s.tier && !s.drill), on = live && AU.on && (!s.done || now() - doneAt < 5000);
    if (s !== lastS) { lastS = s; doneAt = 0; E.calm(); if (s) { E.load('moment'); voiceQueue(); } }
    if (s && s.done && !doneAt) doneAt = now(); if (s && !s.done) { const v = matchTier(s); if (v !== E.venue() || TK.v !== v) { E.setVenue(v); takes(v); if (TK.bufs.length) E.setTakes(TK.bufs); } }
    if (on !== room.on) { room.on = on; E.setTakes(TK.bufs); E.bed(on); E.tone(on); }
    if (on) { let k = 1; safe(() => { const me = s.p[s.cur], op = s.p[1 - s.cur] || {}, need = Math.ceil((s.bestOf || 3) / 2); if (s.pulling) k *= E.venue() < 2 ? .8 : .6; const md = me && me.legs === need - 1 && me.score <= 170; if (md) k *= .28; else if (me && me.score <= 100) k *= .75; }); if (document.body.classList.contains('lk-cine')) k *= .2; if (hushX != null) k = hushX; E.hush(k); }
    E.bedTick();
  }
  setInterval(() => safe(room), 125);

  /* ---------------- 5a. the beat ----------------
     Every track we made starts on beat one of bar one and keeps one tempo (tools/audio/beats.py measures it), so the beat is worked out from the clock,
     never detected: [bpm, first beat s, beats a bar, big section s]. Your own YouTube song has no readable audio: bpm is null and sure is false. */
  const BEAT = { pub: [96, 0, 4, 10], club: [104, 0, 4, 27.7], opens: [128, 0, 4, 30], dpnz: [122, 0, 4, 63], tt: [112, 0, 4, 25.7], palace: [128, 0, 4, 30], arena: [128, 0, 4, 0], sing: [110, 0, 4, 0], beats: [124, 0, 4, 0], good: [116, 0, 4, 0], kiwi: [100, 0, 4, 0], riff: [140, 0, 4, 0],
    energy: [125.2, .11, 4, 0], lounge: [103.1, .17, 4, 0], leerap: [87.2, .46, 4, 0], rock: [132, 0, 4, 0], stadium: [96, 0, 4, 0], club_bass: [124, 0, 4, 0], anthem: [110, 0, 4, 0] };
  const LOOSE = { leerap: 1 };   /* no clear kick in the recording: the grid is a best fit */
  let WK = null, OWN = null; const clk = new WeakMap(), subs = new Set(); let subT = 0, lastBeat = null;
  /* a media element's clock moves in steps (up to a quarter second on iPhone): run a smooth one beside it and only correct a real drift */
  function elTime(a) { const n = now(), t = a.currentTime; let c = clk.get(a); const g = c ? c.t + (n - c.n) / 1000 : 0; if (!c || a.paused || Math.abs(g - t) > .28) { c = { t, n }; clk.set(a, c); return t; } if (t !== c.last) { c.last = t; const e = t - g; if (Math.abs(e) > .02) { c.t = g + e * .15; c.n = n; } } return c.out = Math.max(c.out || 0, c.t + (n - c.n) / 1000); }   /* never runs backwards */
  const keyOf = u => { const m = /s3\/music\/(walkon\/)?([a-z]+)\.mp3/.exec(u || ''); return m ? (m[1] && m[2] === 'rock' ? 'riff' : m[2]) : null; };
  function beatOf(key, t, src) { const lat = E ? (E.ctx.outputLatency || E.ctx.baseLatency || 0) : 0, b = BEAT[key]; t = Math.max(0, t - Math.min(.35, lat)); if (!b) return { src, key, playing: true, sure: false, bpm: null, t, beat: null, phase: null, bar: null, inBar: null, next: null, hook: null };
    const f = (t - b[1]) * b[0] / 60, i = Math.floor(f); return { src, key, playing: true, sure: !LOOSE[key], bpm: b[0], t, beat: i, phase: f - i, bar: Math.floor(i / b[2]), inBar: ((i % b[2]) + b[2]) % b[2], next: (1 - (f - i)) * 60000 / b[0], hook: b[3] }; }
  /* what is sounding now, heard at the phone's speaker: the walk-on first, then the menus. null = no music */
  function beat() { return safe(() => {
    if (!E || !AU.on) return null; if (OWN && !OWN.dead) return beatOf(OWN.key, OWN.pos(), 'walk');
    if (window.__walkOut && WK) { const k = WK.key === 'club' ? 'club_bass' : WK.key; return beatOf(k, E.ctx.currentTime - WK.t0, 'walk'); }
    const w = window.TOPS_WALKON_API; if (w) { const st = w.state(), en = window.TOPS_ENTRANCE; if (st.src && !st.paused && (st.vol > .02 || (en && en.playing && en.playing()))) return beatOf(keyOf(st.src), elTime(w._el()), 'walk'); if (st.yt) return beatOf(null, (st.ms || 0) / 1000, 'walk'); }
    const m = window.TOPS_MUSIC_API; if (m) { const st = m.state(); if (st.track && !st.paused) return beatOf(st.track, elTime(m._el()), 'menu'); } return null; }, null); }
  /* fn({beat, bar, inBar, bpm, key, late}) as each beat is heard; returns the function that stops it. Runs only while someone listens */
  function onBeat(fn) { subs.add(fn); if (!subT) subT = setInterval(() => { const b = document.hidden ? null : beat(); if (!b || b.beat == null || b.beat < 0) { lastBeat = null; return; } if (lastBeat && lastBeat.k === b.key && b.beat <= lastBeat.b && b.beat > lastBeat.b - 4) return; const first = !lastBeat; lastBeat = { k: b.key, b: b.beat }; if (first && b.phase > .3) return; subs.forEach(f => safe(() => f({ beat: b.beat, bar: b.bar, inBar: b.inBar, bpm: b.bpm, key: b.key, late: b.phase * 60000 / b.bpm }))); }, 20); return () => { subs.delete(fn); if (!subs.size && subT) { clearInterval(subT); subT = 0; lastBeat = null; } }; }
  /* the walk-on bus: any screen can start a track on it. walk.play('arena' | a venue | 'energy' ..., {at s into the track (default its big section), gain dB, fade s, bpm, offset}) */
  const URLS = { energy: 'assets/voice/walk_energy.mp3', lounge: 'assets/voice/walk_lounge.mp3', leerap: 'assets/voice/walk_lee.mp3' }; const s3v = p => { const h = (window.TOPS_S3V || {})[p]; return p + (h ? '?v=' + h : ''); };
  let own = null; function ownEl() { if (own) return own; own = new Audio(); own.preload = 'auto'; own.volume = 0; own.playsInline = true; return own; }
  const walk = {
    play(key, o) { o = o || {}; if (!(E || attach()) || !AU.on || held()) return null; const u = o.url || URLS[key] || s3v('s3/music/' + (/^(arena|sing|beats|good|kiwi|riff)$/.test(key) ? 'walkon/' + (key === 'riff' ? 'rock' : key) : key) + '.mp3'); if (!o.url && !BEAT[key]) return null; if (o.bpm) BEAT[key] = [o.bpm, o.offset || 0, o.bar || 4, o.at || 0];
      const a = ownEl(), g = media(a, E.V.walk), at = o.at != null ? o.at : (BEAT[key] || [])[3] || 0, W2 = OWN = { key, dead: false, pos: () => elTime(a), el: a }; safe(() => TOPS_walk.stopWalk()); window.TOPS_MUSIC_HOLD = true; clk.delete(a); const go = () => { if (W2.dead) return; try { a.currentTime = at; } catch (e) {} const p = a.play(); if (p && p.catch) p.catch(() => {}); if (g && g.gain) { const t = E.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.pow(10, (o.gain == null ? -5 : o.gain) / 20), t + Math.max(.02, o.fade == null ? .12 : o.fade)); } else a.volume = .5; };
      a.onended = () => walk.stop(0); if (a.getAttribute('data-u') === u && a.readyState >= 1) go(); else { a.setAttribute('data-u', u); a.src = u; a.addEventListener('loadedmetadata', go, { once: true }); a.load(); } return { key, el: a, stop: ms => { if (OWN === W2) walk.stop(ms); } }; },
    stop(ms) { const w = OWN; if (!w) return; w.dead = true; OWN = null; ms = ms == null ? 900 : ms; const g = own && own.__g; if (g && g.gain && E) { const t = E.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, Math.max(.01, ms / 3000)); } setTimeout(() => { if (!OWN) { try { own.pause(); } catch (e) {} window.TOPS_MUSIC_HOLD = false; } }, ms + 60); },
    playing: () => !!OWN, bus: () => E ? E.V.walk : null, tracks: () => Object.keys(BEAT),
    level() { if (!E) return 0; if (!walk._a) { const a = walk._a = E.ctx.createAnalyser(); a.__snd = 1; a.fftSize = 1024; E.V.walk.connect(a); walk._d = new Float32Array(1024); } walk._a.getFloatTimeDomainData(walk._d); let e = 0; for (let i = 0; i < 1024; i++) e += walk._d[i] * walk._d[i]; return Math.min(1, Math.sqrt(e / 1024) * 4); } };
  Object.assign(SND, { beat, onBeat, walk, crowd: () => E ? E.crowdLevel() : 0 });

  /* ---------------- 5. music: two decks, crossfaded, through the mix ---------------- */
  const media = (el, bus) => { if (!E || el.__g) return el.__g; try { const c = E.ctx, n = c.createMediaElementSource(el), g = c.createGain(); n.__snd = g.__snd = 1; let v = el.volume; g.gain.value = v; n.connect(g); g.connect(bus || E.V.music); el.volume = 1; el.__n = n; Object.defineProperty(el, 'volume', { configurable: true, get: () => v, set: x => { v = Math.max(0, Math.min(1, +x || 0)); g.gain.setTargetAtTime(v, c.currentTime, .03); } }); el.__g = g; } catch (e) { ST.errors++; el.__g = false; } return el.__g; };
  function toMusic(o) { try { if (o && !o.__snd && E) { o.disconnect(); o.__snd = 1; o.connect(E.V.walk); } } catch (e) { ST.errors++; } }
  { let v = window.__walkOut || null; try { Object.defineProperty(window, '__walkOut', { configurable: true, get: () => v, set: x => { v = x; if (x) { toMusic(x); const k = safe(() => save.walkon, null), f = /^(leerap|energy|lounge)$/.test(k); WK = E ? { key: k, t0: E.ctx.currentTime + (f ? 0 : .05) } : null; } else WK = null; } }); } catch (e) {} }
  const API = window.TOPS_MUSIC_API; if (API && window.TOPS_MUSIC) {
    const TRIM = { pub: 0, club: .8, opens: -.1, dpnz: 0, tt: 1.8, palace: .7 }, LV = .28, FADE = 2.6, SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
    /* the old player keeps its timers but drives a dummy: nothing it does reaches the network or the speaker */
    const old = API._el(); old.play = () => Promise.resolve(); old.pause = () => {}; try { Object.defineProperty(old, 'src', { configurable: true, get: () => 'x', set() {} }); Object.defineProperty(old, 'currentTime', { configurable: true, get: () => 0, set() {} }); } catch (e) {} old.onended = old.onerror = null;
    const D = [0, 1].map(() => { const a = new Audio(); a.preload = 'none'; a.volume = 0; a.playsInline = true; return { a, k: null, f: 0, want: 0, errs: 0 }; }); let on = 0, list = [], li = 0, at = null, armed = false, prep = false, wait = 0;
    const nxt = () => { if (!list.length || li >= list.length - 1) { list = API.playlist(); li = 0; } else li++; return list[li]; };
    const start = (d, k) => { if (d.k !== k || d.a.error || !d.a.src) { d.k = k; d.a.src = API.url(k); } try { d.a.currentTime = 0; } catch (e) {} media(d.a); d.want = 1; const p = d.a.play(); if (p && p.catch) p.catch(() => {}); try { window.TOPS_LOG && TOPS_LOG.log('music_track', { track: k }); } catch (e) {} };
    const menu = () => safe(() => { const s = s0(); return !(s && !s.done) && AU.on && !held() && !document.hidden && !window.__walkOut && !window.TOPS_MUSIC_HOLD && !document.body.classList.contains('s4-cer') && now() > wait; }, false);
    D.forEach(d => { d.a.onerror = () => { if (!d.a.src || d.a.src === SIL || !d.want) return; if (++d.errs < 6) setTimeout(() => { if (d.want) start(d, nxt()); }, 3000); }; d.a.onplaying = () => { d.errs = 0; }; });
    const sw = k => { const o = D[on]; o.want = 0; on = 1 - on; start(D[on], k); prep = false; };
    const arm = () => { if (!E) return; if (armed) { if (menu() && D[on].want && D[on].a.paused) { const p = D[on].a.play(); if (p && p.catch) p.catch(() => {}); } return; } armed = true;   /* each deck is started once inside a tap: iOS then lets it start later without one */
      const o = D[1 - on]; safe(() => { o.a.src = SIL; const p = o.a.play(); if (p && p.then) p.then(() => { if (!o.want) o.a.pause(); }).catch(() => {}); }); if (menu()) { at = API.venue(); list = API.playlist(); li = 0; start(D[on], list[0]); } };
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(e => addEventListener(e, arm, { passive: true }));
    setInterval(() => safe(() => {
      if (!armed) return; const m = menu(), d = D[on]; if (E) D.forEach(x => { if (x.a.src && x.a.src !== SIL) media(x.a); });
      if (m) { if (at !== API.venue()) { at = API.venue(); list = API.playlist(); li = 0; if (d.want && !d.a.paused) sw(list[0]); else start(d, list[0]); } else if (!d.k) start(d, nxt()); else { d.want = 1; if (d.a.paused && !d.a.ended) { const p = d.a.play(); if (p && p.catch) p.catch(() => {}); } }
        const left = d.a.duration - d.a.currentTime; if (left < 14 && !prep) { prep = true; const o = D[1 - on]; if (!o.want) { const k = nxt(); o.k = k; o.a.preload = 'auto'; o.a.src = API.url(k); o.a.load(); } } if (left < FADE || d.a.ended) sw(D[1 - on].k || nxt()); }
      D.forEach((x, i) => { const w = m && i === on && x.want ? 1 : 0, s = m ? .15 / (D[1 - i].f > 0 ? FADE : 1.1) : .15 / .7; x.f = Math.max(0, Math.min(1, x.f + (w ? s : -s))); const g = Math.sin(x.f * Math.PI / 2) * LV * Math.pow(10, (TRIM[x.k] || 0) / 20); if (Math.abs(x.a.volume - g) > .002) x.a.volume = g; if (!w && x.f <= 0 && !x.a.paused && x.a.src !== SIL) x.a.pause(); });
    }), 150);
    API.state = () => { const d = D[on]; return { track: d.k, vol: +(d.f * .32).toFixed(2), src: d.a.src, paused: d.a.paused, list: list.slice() }; }; API._el = () => D[on].a; SND.musicWait = ms => { wait = now() + ms; };
    if (typeof endMatch === 'function') { const _em = endMatch; endMatch = function () { wait = now() + 4200; return _em.apply(this, arguments); }; }   /* the menu track waits for the win to finish */
  } else SND.musicWait = () => {};
  let kick = 0; setInterval(() => { if (E && window.TOPS_WALKON_API && TOPS_WALKON_API.state().src) safe(() => { if (!E.V.song) { const g = E.V.song = E.ctx.createGain(); g.__snd = 1; g.gain.value = .6; g.connect(E.V.walk); } const w = TOPS_WALKON_API, el = w._el(), st = w.state(); media(el, E.V.song);
    /* a walk-on track that has not started a second after it was asked for is asked again (a slow load on an element that was told not to preload never starts by itself) */
    if (AU.on && st.on && (st.mode === 'style' || st.mode === 'house') && st.paused) { if (++kick % 5 === 0 && kick < 45) { el.preload = 'auto'; const p = el.play(); if (p && p.catch) p.catch(() => {}); } } else kick = 0; }); }, 250);   /* the walk-on songs were mastered 4 dB over the room */

  /* the new walk-on (tc/look/50studio4_walk.js) says what it is doing: a boom and the room on the big step, footsteps on the walkway, the room again when you meet */
  addEventListener('tops:walk', e => safe(() => { const d = e.detail || {}; if (!E && !attach()) return; if (d.phase === 'start') { const v = d.level | 0; if (v !== E.venue()) E.setVenue(v); E.load('moment'); if (d.who !== 'both') P('walk', { gain: (d.song ? -9 : -2) + (v < 2 ? -5 : 0) }); else React('ton'); hold = now() + 900; }
    else if (d.phase === 'hit') { E.calm(); React(d.who === 'opp' && E.venue() < 6 ? 'ton' : 'mc', { mine: d.who !== 'opp' }); hold = now() + 1800; } else if (d.phase === 'step') P('step', { gain: d.who === 'opp' ? -3 : 0, pan: (stepN++ % 2 ? .15 : -.15) }); }));
  let stepN = 0;

  /* ---------------- 6. mute, silent switch, interruptions ---------------- */
  if (typeof persistAudio === 'function') { const _p = persistAudio; persistAudio = function () { const r = _p.apply(this, arguments); safe(() => { if (E && !AU.on) { E.stopAll(60); walk.stop(60); } else if (E && !AU.caller) E.quiet(60); }); return r; }; }
  function watch() { const c = AU.ctx; c.addEventListener('statechange', () => { if (c.state !== 'running') safe(() => E.quiet(10)); }); }
  const wake = () => safe(() => { const c = AU.ctx; if (!c || held() || document.hidden || c.state === 'running' || c.state === 'closed') return; ST.wakes++; const p = c.resume(); if (p && p.catch) p.catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { safe(() => E && E.stopAll(40)); } else setTimeout(wake, 250); }); addEventListener('pageshow', e => { if (e.persisted) setTimeout(wake, 250); });
  /* iOS can come back from a call "running" with its clock stopped: two seconds of that and the next tap restarts it */
  setInterval(() => safe(() => { const c = AU.ctx; if (!c || document.hidden || held()) return; dead = c.state === 'running' && c.currentTime === lastCT ? dead + 1 : 0; lastCT = c.currentTime; }), 1000);
  document.addEventListener('pointerup', () => { if (dead >= 2) safe(() => { dead = 0; ST.stuck++; const c = AU.ctx; c.suspend().then(() => c.resume()).catch(() => {}); }); }, { capture: true, passive: true });

  /* ---------------- 7. moments that arrive as screens ---------------- */
  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bootS = () => { E.load('moment'); hold = now() + 600; };
  let sheetAt = -9e9;   /* a sheet that opens or closes on this tap makes the sound, not the button */
  function came(n) {
    const c = n.classList || { contains: () => false }, id = n.id || '';
    if (id === 's4Lvl') { sting('levelup', RM ? { from: .88 } : {}, 1500); SND.musicWait(0); }
    else if (c.contains('s5promo')) setTimeout(() => { if (n.classList.contains('s4pm')) { sting('promo', { at: .1 }, 2600); setTimeout(() => React('big'), 700); } }, 30);
    else if (id === 's4spReveal') { P('ui_pen'); P('ui_stamp', { at: .62 }); P('ui_note', { at: .75 }); hushLeg(1200); }
    else if (id === 's4Intro') { bootS(); P('walk', { gain: tier() < 2 || tier() === 5 ? -11 : -5 }); }   /* the face-off */
    else if (id === 'tcWalk') { const music = safe(() => save.walkon && save.walkon !== 'off', false); if (!music) P('walk', { gain: tier() < 2 ? -7 : tier() === 5 ? -9 : -1 }); React('mc', { at: music ? .2 : 1 }); }
    else if (c.contains('tcpk')) { E && E.load('moment'); n.addEventListener('click', e => { const r = e.target.closest && e.target.closest('.s4rip'); if (r) sting('pack', { at: .06 }, 1300); }, true); }
    else if (c.contains('tc-sheet') || c.contains('s4sp-sheet') || id === 'rbMenuSheet') { sheetAt = now(); P('ui_open'); }
  }
  function went(n) { const c = n.classList; if (n.id === 'rbMenuSheet' || (c && (c.contains('tc-sheet') || c.contains('s4sp-sheet')))) { sheetAt = now(); P('ui_close'); } }
  new MutationObserver(ms => { if (!E) return; for (const m of ms) { m.addedNodes.forEach(n => { if (n.nodeType === 1) safe(() => came(n)); }); m.removedNodes.forEach(n => { if (n.nodeType === 1) safe(() => went(n)); }); } }).observe(document.body, { childList: true });
  /* the look's own champion screen (tc/look/60moments.js): the trophy music when the cup goes up, once per win */
  let cup = -1e9; new MutationObserver(() => { if (!E || !document.documentElement.classList.contains('mo-hold') || now() - cup < 25000 || !document.querySelector('.mo-champ')) return; cup = now(); E.quiet(200); sting('trophy', { at: .05 }, 4000); E.calm(); React('match', { at: 3 }); SND.musicWait(7500); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  let cer = false; new MutationObserver(() => { const c = document.body.classList.contains('s4-cer'); if (c === cer) return; cer = c; if (!c || !E) return; safe(() => { const v = E.venue(); cup = now(); E.quiet(200); P('trophy', { at: v ? .95 : .1 }); E.calm(); React('match', { at: v ? .1 : .3 }); setTimeout(() => { E.calm(); React('max', { at: 0, gain: -2 }); }, v ? 4200 : 3300); SND.musicWait(0); }); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  /* the card pack's own recordings, on the one context and brought up to level; the rare ones get a layer under them */
  safe(() => { const C = window.TopsCards && TopsCards.Sfx; if (!C) return; const CB = {}; C.init = function (base) { if (base) C.base = base; C.ctx = AU.ctx || C.ctx; C.names.forEach(load1); return Promise.resolve(); };
    const load1 = n => CB[n] || (CB[n] = get(C.base + n + '.mp3').then(b => b && AU.ctx ? AU.ctx.decodeAudioData(b) : null).catch(() => null));
    C.play = function (n, vol) { if (!AU.on || !E || held()) return; if (n === 'rev_legendary') P('gold', { from: .5 }); else if (n === 'rev_epic') P('ton40', { gain: -1 }); load1(n).then(b => { if (!b || !AU.on) return; const c = E.ctx, s = c.createBufferSource(), g = c.createGain(); s.__snd = g.__snd = 1; s.buffer = b; g.gain.value = (vol == null ? .8 : vol) * 1.9; s.connect(g); g.connect(E.V.moment); s.start(); }); }; });

  /* ---------------- 8. the menus: one family, one listener ---------------- */
  const bank = () => safe(() => { const c = career(); return c ? +c.bank || 0 : 0; }, 0);
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('button,a,summary,[role=tab],[role=button],[role=switch],input[type=checkbox]'); if (!t || !E || !AU.on || t.closest('#pullPad,.s4rip')) return; const s = s0(), play = s && !s.done && document.body.classList.contains('lk-match');
    const b0 = bank(), dis = t.disabled || t.getAttribute('aria-disabled') === 'true' || t.classList.contains('locked') || t.classList.contains('is-locked'), tg = t.getAttribute('role') === 'switch' ? 'aria-checked' : t.hasAttribute('aria-pressed') ? 'aria-pressed' : null, was = tg && t.getAttribute(tg);
    ST.taps++; setTimeout(() => safe(() => { const spent = b0 - bank(); if (spent > 0) { hushLeg(700); P('ui_buy'); return; } if (dis) { P('ui_deny'); return; } if (now() - sheetAt < 80) return;
      if (tg && t.isConnected && t.getAttribute(tg) !== was) { P(t.getAttribute(tg) === 'true' ? 'ui_on' : 'ui_off'); return; }
      if (t.closest('#rbTabs') || t.getAttribute('role') === 'tab' || t.closest('[role=tablist]')) { P('ui_tab'); return; }
      const nm = (t.getAttribute('aria-label') || t.textContent || '').trim(); if (/^(close|back|later|cancel|not now|✕|×|‹|←)/i.test(nm)) { P('ui_close'); return; }
      P(t.matches('.go,.prim,.primary,#rbGo,.go2,.rb-go,[data-primary]') || /^(play|throw|walk on|enter|sign|start|continue|claim)\b/i.test(nm) ? 'ui_go' : 'ui_tap', play ? { gain: -6 } : null); }), 0);
  }, true);
  SND._st = ST;
})();
