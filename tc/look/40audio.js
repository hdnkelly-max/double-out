/* TOPS SOUND, part 1: the engine (look, 24 Dec). window.TOPS_SND. Off with ?look=0 (then the old sounds run untouched).
   One mix for the whole game, on the game's own AudioContext (AU.ctx) and its master (AU.master, so every old mute path still works):

     board, menus, moments -> [Effects slider] ----------------+--> AU.master -> limiter -> soft ceiling (-1.3 dBFS) -> phone
     crowd bed + reactions -> [Crowd slider]   -> duck --------+
     caller                -> [Caller slider]  ----------------+
     menu / walk-on music  -> [Music slider]   -> duck --------+
     every bus also feeds one room (a generated impulse response per venue)

   Ducking: the caller pushes the crowd down 7 dB, music 12 and a moment 5; a moment pushes music down 26. Nothing uses a timer that touches play.
   TOPS_SND.play(name, opts) -> handle {stop(ms)} or null. Names are in tools/audio/gen.py (tc/look/40audio_map.js). opts:
     gain dB | at seconds from now | rate | semi semitones | pan -1..1 | from seconds into the sound | send 0..1 | far true (the other player's end of the room)
   Also: react(kind, {mine, at}) the venue's crowd; say(key) the caller; hush(on); setMix({music,crowd,caller,sfx}); mix().
   Music clock (40audio_wire.js 5a): beat() -> {src:'walk'|'menu', key, bpm, sure, t, beat, phase 0..1, bar, inBar, next ms, hook s} or null; onBeat(fn) -> stop();
   crowd(): 0..1, how loud the room is right now (for heads, lights, phones); window event 'tops:crowd' {kind, mine, level 0..1, at ms, ms, venue} each time it reacts.
   walk.play(key, {at, gain, fade}), walk.stop(ms), walk.level() 0..1, walk.bus(), walk.tracks(). */
(function (root) {
  'use strict';
  if (!root.TOPS_LOOK) return;
  const db = x => Math.pow(10, x / 20), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- the seven rooms ----------------
     bed: which shipped takes, their level (dB on the take), band. rev: seconds, pre-delay, brightness, wet for effects / caller / crowd.
     hit: what this room does to a dart: [pitch in semitones, dB, extra room send]. A pub board hangs on timber and sounds boxy; from DPNZ up a board microphone feeds the house.
     tone: the room with nobody talking (fan, fridge, air handling): level, low-pass. shots: small life, per minute. set: which reactions sprite. */
  const VENUES = [
    { n: 'The Kauri Arms', set: 'room', bed: ['pub', [1, 4], -10, 90, 6500], rev: [.42, .006, 5200, .16, .10, .10], hit: [-1.4, 0, 0], tone: [-56, 240], shots: { glass: 7, chair: 2 } },
    { n: 'RSA', set: 'room', bed: ['pub', [2, 5], -15, 120, 3800], rev: [.62, .009, 5600, .20, .14, .14], hit: [-.7, -1, .05], tone: [-58, 300], shots: { glass: 2.5, chair: 2 } },
    { n: 'Regional hall', set: 'hall', bed: ['crowd', [2, 3], -19, 140, 2600], rev: [1.35, .018, 5200, .26, .22, .2], hit: [0, 0, .16], tone: [-58, 420], shots: { chair: 2, thud: 5 } },
    { n: 'DPNZ Tour', set: 'hall', bed: ['crowd', [1, 3], -17, 110, 3600], rev: [1.1, .016, 5800, .22, .2, .18], hit: [.4, 1, .14], tone: [-62, 260], shots: {} },
    { n: 'Trans-Tasman', set: 'hall', bed: ['crowd', [2, 4], -14, 90, 5200], rev: [1.9, .026, 6000, .24, .26, .22], hit: [.2, 1.5, .24], tone: [-60, 200], shots: {} },
    { n: 'Pro Tour floor', set: 'room', bed: ['crowd', [3, 2], -32, 200, 1100], rev: [1.55, .02, 7600, .26, .22, .3], hit: [1, 0, .2], tone: [-54, 520], shots: { thud: 16 } },
    { n: 'Great Hall, Alexandra Palace', set: 'great', also: 'hall', bed: ['crowd', [1, 4], -11, 70, 7000], far: -14.5, rev: [3.4, .046, 5600, .22, .26, .24], hit: [-.3, 2, .3], tone: [-58, 150], shots: { thud: 1 }, chant: 70 }
  ];
  /* the crowd per room: [sound, dB, delay s]. lo = you scored under 30; ooh = a missed dart at the match; mc = you are introduced */
  const R = [
    { ton: [['s_cheer', -9, .1]], big: [['s_cheer', -2, .08], ['s_clap', -2, .3]], max: [['s_cheer', 2, .3], ['s_cheer', -1, .75], ['s_clapmore', 1, .5]], leg: [['s_clap', 1, .25], ['s_cheer', -7, .15]], out: [['s_cheer', 0, .15], ['s_clapmore', 0, .3]], match: [['s_cheer', 3, .2], ['s_cheer', 1, .7], ['s_clapmore', 3, .4]], lo: [['s_groan', -7, .2]], bust: [['s_groan', 0, .2]], ooh: [['s_ooh', 0, .06]], mc: [['s_cheer', -5, .2], ['s_clap', 0, .5]] },
    { ton: [['s_clap', -3, .25]], big: [['s_clapmore', -3, .2]], max: [['s_clapmore', 2, .4], ['s_cheer', -7, .4]], leg: [['s_clap', 0, .3]], out: [['s_clapmore', 0, .3]], match: [['s_clapmore', 3, .3], ['s_cheer', -4, .5]], bust: [['s_ooh', -3, .15]], ooh: [['s_ooh', -2, .06]], mc: [['s_clap', 0, .4]] },
    { ton: [['b_clap', -10, .2]], big: [['b_clap', -3, .15], ['b_cheer', -12, .1]], max: [['b_cheer', -3, .35], ['b_clap', 0, .5]], leg: [['b_clap', -5, .25]], out: [['b_cheer', -5, .15], ['b_clap', -2, .3]], match: [['b_cheer', 0, .2], ['b_clap', 2, .4]], lo: [['b_groan', -13, .2]], bust: [['b_groan', -6, .15]], ooh: [['b_ooh', -4, .05]], mc: [['b_clap', -3, .3]] },
    { ton: [['b_clap', -8, .2]], big: [['b_cheer', -7, .12], ['b_clap', -3, .25]], max: [['b_cheer', 0, .35], ['b_clap', 0, .6]], leg: [['b_clap', -3, .2]], out: [['b_cheer', -2, .15]], match: [['b_roar', -5, .2]], bust: [['b_groan', -4, .15]], ooh: [['b_ooh', -1, .05]], mc: [['b_cheer', -4, .25]] },
    { ton: [['b_cheer', -9, .15]], big: [['b_cheer', -1, .1]], max: [['b_roar', -2, .32]], leg: [['b_cheer', -1, .15]], out: [['b_roar', -5, .12]], match: [['b_roar', 1, .15], ['b_cheer', 0, 1.6]], lo: [['b_groan', -10, .2]], bust: [['b_groan', -1, .12]], ooh: [['b_ooh', 1, .05]], mc: [['b_roar', -6, .2]] },
    { big: [['s_clap', -8, .35]], max: [['s_clap', -2, .5]], leg: [['s_clap', -10, .4]], out: [['s_clap', -5, .4]], match: [['s_clapmore', -5, .4]], mc: [] },
    { ton: [['b_cheer', -5, .12]], big: [['g_cheer', 0, .08], ['b_clap', -2, .3]], max: [['g_roar', 0, .28], ['g_chant', 0, 5.2]], leg: [['g_cheer', -1, .12]], out: [['g_roar', -4, .1]], match: [['g_roar', .5, .12], ['g_cheer', 0, 3.0], ['g_chant', 1, 5.6]], lo: [['b_groan', -8, .2]], bust: [['b_groan', 0, .12], ['g_ooh', -6, .08]], ooh: [['g_ooh', 1, .04]], mc: [['g_roar', -3, .2]] }
  ];
  const RANK = { lo: 0, ooh: 1, ton: 1, bust: 2, mc: 2, leg: 3, big: 3, out: 4, max: 5, match: 6 };
  const MOMENT = { ton: 1, ton40: 1, max180: 1, bullfin: 1, leg: 1, match: 1, levelup: 1, trophy: 1, promo: 1, lose: 1, pack: 1, gold: 1, walk: 1, decider: 1, riser: 1 };
  const CAP = { hit: 3, clatter: 2, ui_tick: 3, ui_coin: 5, glass: 2, g_chant: 1, heart: 1 };

  /* env: {ctx, master, load(url) -> Promise<ArrayBuffer>, map, on(), caller(), log?} */
  function make(env) {
    const c = env.ctx, M = env.master, map = () => env.map || root.TOPS_SNDMAP || { f: {}, s: {}, voice: {} };
    const mine = n => { try { n.__snd = 1; } catch (e) {} return n; };
    const G = (v, to) => { const g = mine(c.createGain()); g.gain.value = v == null ? 1 : v; if (to) g.connect(to); return g; };
    const F = (type, f, q, to) => { const b = mine(c.createBiquadFilter()); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (to) b.connect(to); return b; };
    const ST = { played: 0, dropped: 0, stolen: 0, late: 0, says: 0, cut: 0, errors: 0 };

    /* ---- the output: limiter, then a soft ceiling that a transient can't pass ---- */
    const TH = -4, RATIO = 20, lim = mine(c.createDynamicsCompressor()); lim.threshold.value = TH; lim.knee.value = 0; lim.ratio.value = RATIO; lim.attack.value = .002; lim.release.value = .14;
    const post = G(db(.6 * (TH - TH / RATIO)) * .5), shp = mine(c.createWaveShaper());   /* take back the compressor's own make-up gain; the shaper works on half scale */
    { const n = 2049, k = new Float32Array(n), top = db(-1.3), kn = .62; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); k[i] = Math.sign(x) * (a <= kn ? a : kn + (top - kn) * Math.tanh((a - kn) / (top - kn))); } shp.curve = k; }
    try { M.disconnect(); } catch (e) {} M.connect(lim); lim.connect(post); post.connect(shp); shp.connect(env.out || c.destination);

    /* ---- buses ---- */
    const V = { sfx: G(1, M), crowdD: G(1, M), caller: G(1, M), musicD: G(1, M) };
    V.crowd = G(1, V.crowdD); V.music = G(1, V.musicD); V.momentD = G(1, V.sfx); V.walk = G(1, V.music); V.moment = G(1, V.momentD); V.board = G(1, V.sfx); V.ui = G(1, V.sfx);
    const legLp = F('lowpass', 5200, .5, null), legD = G(1, V.sfx); V.leg = G(.62); V.leg.connect(legLp); legLp.connect(legD);   /* the older modules' own little synths: softened into the same room */
    const hushG = G(1, V.crowd), bedLp = F('lowpass', 6500, .4, hushG), bedHp = F('highpass', 90, .4, bedLp), bed = G(0, bedHp); const backG = G(0, hushG), backLp = F('lowpass', 700, .4, backG), backD = mine(c.createDelay(.3)); backD.delayTime.value = .11; bed.connect(backD); backD.connect(backLp);
    const pa = F('peaking', 2600, .8, V.caller); pa.gain.value = 2.5; const voiceIn = F('highpass', 130, .6, pa);
    /* the room */
    const conv = mine(c.createConvolver()); conv.normalize = false; const wet = G(1, M); conv.connect(wet);
    const sSfx = G(0, conv), sVox = G(0, conv), sCrd = G(0, conv); V.board.connect(sSfx); legD.connect(sSfx); V.caller.connect(sVox); V.crowdD.connect(sCrd);
    const farLp = F('lowpass', 1500, .5, null); farLp.connect(G(.55, V.crowd)); farLp.connect(G(.9, sSfx));   /* things happening elsewhere in the room */

    let venue = 0, toneG = null, toneLp = null, irFor = -1; const IRC = {};
    function impulse(i) {
      if (IRC[i]) return IRC[i]; const [rt, pre, bright] = VENUES[i].rev, sr = c.sampleRate, n = Math.floor(sr * Math.min(3.4, rt * 1.05)), b = c.createBuffer(2, n, sr); let seed = 977 + i * 131;
      const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
      const k1 = 1 - Math.exp(-2 * Math.PI * bright / sr), k2 = 1 - Math.exp(-2 * Math.PI * 1900 / sr), hp = 1 - Math.exp(-2 * Math.PI * 140 / sr), p0 = Math.floor(pre * sr), ramp = Math.floor(.012 * sr); let e2 = 0; const chs = [b.getChannelData(0), b.getChannelData(1)];
      for (let ch = 0; ch < 2; ch++) { const d = chs[ch]; let a = 0, l = 0, h = 0, eh = 1, el = 1; const dh = Math.exp(-6.9 / (rt * .5 * sr)), dl = Math.exp(-6.9 / (rt * sr));   /* the top of the tail dies twice as fast as the bottom */
        for (let j = 0; j < n; j++) { const w = rnd(); a += k1 * (w - a); l += k2 * (a - l); const y0 = (a - l) * eh + l * 1.25 * el; h += hp * (y0 - h); if (j >= p0) { const y = (y0 - h) * Math.min(1, (j - p0) / ramp); d[j] = y; e2 += y * y; } eh *= dh; el *= dl; } }
      const g = 1 / Math.sqrt(e2 / 2 + 1e-9); chs.forEach(d => { for (let j = 0; j < n; j++) d[j] *= g * .8; });
      for (let k = 0; k < 9; k++) { const at = Math.floor((pre * .4 + (.35 + .65 * (rnd() + 1) / 2) * (.012 + rt * .03)) * sr * (.4 + k / 9)), ch = k % 2; if (at < n) chs[ch][at] += (rnd() > 0 ? 1 : -1) * .3 * (1 - k / 11); }   /* walls */
      return IRC[i] = b;
    }
    function noiseLoop() { const sr = c.sampleRate, n = sr * 5, b = c.createBuffer(1, n, sr), d = b.getChannelData(0); let l = 0, m = 0; for (let i = 0; i < n; i++) { l += .02 * ((Math.random() * 2 - 1) - l); d[i] = l; m += l * l; } m = .1 / Math.sqrt(m / n); for (let i = 0; i < n; i++) d[i] *= m; const f = Math.floor(sr * .25); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * Math.sqrt(k) + d[n - f + i] * Math.sqrt(1 - k); } const s = mine(c.createBufferSource()); s.buffer = b; s.loop = true; s.loopEnd = 5 - .25; return s; }
    function setVenue(i) {
      i = clamp(i | 0, 0, 6); venue = i; const v = VENUES[i], t = c.currentTime;
      if (irFor !== i) { irFor = i; try { conv.buffer = impulse(i); } catch (e) { ST.errors++; } }
      sSfx.gain.setTargetAtTime(v.rev[3], t, .05); sVox.gain.setTargetAtTime(v.rev[4], t, .05); sCrd.gain.setTargetAtTime(v.rev[5], t, .05);
      backG.gain.setTargetAtTime(v.far != null ? db(v.far + 11) : 0, t, .1); bedHp.frequency.value = v.bed[3]; bedLp.frequency.value = v.bed[4]; pa.gain.value = i >= 2 ? 3.5 : 1.5;
      load(v.set); if (v.also) load(v.also); return v;
    }
    function tone(on) {
      if (on && !toneG) { try { toneG = G(0, V.crowd); toneLp = F('lowpass', 240, .3, toneG); const s = noiseLoop(); s.connect(toneLp); s.start(); } catch (e) { ST.errors++; } }
      if (!toneG) return; const [lv, lp] = VENUES[venue].tone; toneLp.frequency.value = lp; toneG.gain.setTargetAtTime(on ? db(lv + 20) : 0, c.currentTime, .6);
    }

    /* ---- sprites ---- */
    const BUF = {}, WANT = {}, OFF = {};
    const dec = b => env.decode ? env.decode(b) : c.decodeAudioData(b);
    function load(spr) {
      if (BUF[spr]) return Promise.resolve(BUF[spr]); if (WANT[spr]) return WANT[spr]; const f = map().f[spr]; if (!f) return Promise.resolve(null);
      return WANT[spr] = env.load(f[0]).then(b => dec(b)).then(b => {
        /* the click at 0.050 s: find it, so an encoder or decoder delay of any length is taken out */
        let bi = 0, m = 0; const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * .15)); for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > m) { m = a; bi = i; } }
        OFF[spr] = m > .2 ? bi / b.sampleRate - (map().sync || .05) : 0; BUF[spr] = b; return b;
      }).catch(() => { WANT[spr] = null; ST.errors++; return null; });
    }

    /* ---- playing ---- */
    const live = []; const lastV = {};
    function reap() { const t = c.currentTime; for (let i = live.length - 1; i >= 0; i--) if (live[i].end < t) live.splice(i, 1); }
    function kill(h, ms) { if (!h || h.dead) return; h.dead = 1; const t = c.currentTime, k = (ms == null ? 40 : ms) / 1000; try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, k / 3); h.s.stop(t + k + .02); } catch (e) {} h.end = Math.min(h.end, t + k); }
    function play(name, o) {
      o = o || {}; if (env.on && !env.on()) return null; const s = map().s[name]; if (!s) { ST.dropped++; return null; }
      const b = BUF[s.b]; if (!b) { load(s.b).then(x => { if (x && !o._again && (c.currentTime - t0) < .35) { ST.late++; play(name, Object.assign({}, o, { _again: 1, at: Math.max(0, (o.at || 0) - (c.currentTime - t0)) })); } }); const t0 = c.currentTime; ST.dropped++; return null; }
      try {
        reap(); let vi = o.v; if (vi == null) { vi = Math.floor(Math.random() * s.v.length); if (s.v.length > 1 && vi === lastV[name]) vi = (vi + 1) % s.v.length; } lastV[name] = vi; const [at0, len, g0] = s.v[vi % s.v.length];
        const same = live.filter(h => h.name === name && !h.dead), cap = CAP[name] || (MOMENT[name] ? 1 : 2); if (same.length >= cap) { kill(same[0], MOMENT[name] ? 160 : 40); ST.stolen++; }
        const all = live.filter(h => !h.dead); if (all.length >= 22) { const low = all.filter(h => /^(ui_|glass|chair|s_clap|whoosh)/.test(h.name))[0] || all[0]; kill(low, 30); ST.stolen++; }
        const rate = (o.rate || 1) * Math.pow(2, (o.semi || 0) / 12) * (/^(hit|wire|whoosh|clatter|glass|pull_out)/.test(name) ? 1 + (Math.random() - .5) * .05 : 1), from = o.from || 0, t = c.currentTime + Math.max(0, o.at || 0);
        const n = mine(c.createBufferSource()), g = G(db(g0 + (o.gain || 0) + (o.far ? -6 : 0))); n.buffer = b; n.playbackRate.value = rate; n.connect(g);
        let out = g; if (o.pan && c.createStereoPanner) { const p = mine(c.createStereoPanner()); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); out = p; }
        const bus = o.bus || (MOMENT[name] ? 'moment' : /^ui_/.test(name) ? 'ui' : /^[sbg]_/.test(name) ? 'crowd' : 'board');
        out.connect(bus === 'crowd' ? (name === 'g_chant' ? hushG : V.crowd) : bus === 'far' ? farLp : V[bus] || V.board); if (o.far || o.send) { const e = G(o.far ? .5 : o.send, sSfx); out.connect(e); }
        const dur = Math.max(.02, len - from); n.start(t, Math.max(0, at0 + (OFF[s.b] || 0) + from), dur); const h = { name, s: n, g, t, end: t + dur / rate, dead: 0 }; h.stop = ms => kill(h, ms); live.push(h); ST.played++; if (env.log) env.log({ t, name, dur: dur / rate, bus });
        if (bus === 'moment' && name !== 'riser' && (o.gain || 0) > -8) duck('music', -26, t, h.end - .4, .05, .7);
        return h;
      } catch (e) { ST.errors++; return null; }
    }
    /* ---- ducking: one automation per bus; overlapping ducks keep the deeper level and the later end ---- */
    const DK = { crowd: [V.crowdD, 1, 0], music: [V.musicD, 1, 0], moment: [V.momentD, 1, 0], leg: [legD, 1, 0] };
    function duck(bus, depth, t0, t1, att, rel) {
      const d = DK[bus]; if (!d) return; const now = c.currentTime; let g = db(depth); t0 = Math.max(now, t0); if (d[2] > t0) { g = Math.min(g, d[1]); t1 = Math.max(t1, d[2]); } d[1] = g; d[2] = t1;
      try { const p = d[0].gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t0); else p.cancelScheduledValues(t0); p.setTargetAtTime(g, t0, att / 3); p.setTargetAtTime(1, t1, rel / 3); } catch (e) { ST.errors++; }
    }

    /* ---- the crowd ---- */
    let lastR = { k: null, t: -9 };
    function react(kind, o) {
      o = o || {}; const set = R[venue][kind]; if (!set || !set.length) return 0; const t = c.currentTime; if (t - lastR.t < 1.4 && (RANK[kind] || 0) <= (RANK[lastR.k] || 0)) return 0; lastR = { k: kind, t };
      const cut = o.mine === false ? (venue === 6 ? -3 : -6) : 0; if (o.mine === false && kind === 'lo') return 0;
      set.forEach(([n, g, at]) => play(n, { gain: g + cut + (o.gain || 0), at: at + (o.at || 0), rate: 1 + (Math.random() - .5) * .06 })); if (RANK[kind] >= 3) { boost = kind === 'match' || kind === 'max' ? 2.2 : 1.5; boostT = t + (RANK[kind] >= 5 ? (venue === 6 ? 7.5 : 5) : 2.6); } if (env.tell) env.tell({ kind, mine: o.mine !== false, level: [.2, .3, .35, .5, .6, .8, 1][RANK[kind] || 0] * ({ 5: .3 }[venue] || 1), ms: RANK[kind] >= 5 ? (venue === 6 ? 7500 : 4500) : 2400, at: (set[0][2] + (o.at || 0)) * 1000, venue }); return set.length;
    }
    let boost = 1, boostT = 0, bedOn = false, bedK = 1, takes = [], bi = 0, next = 0, cur = null, chantT = 0;
    function setTakes(bufs) { takes = bufs; bi = 0; }
    function bedTick() {   /* called about eight times a second; keeps the takes crossfading and the level on target */
      const t = c.currentTime, v = VENUES[venue]; const lv = bedOn && takes.length ? db(v.bed[2]) * (t < boostT ? boost : 1) : 0; bed.gain.setTargetAtTime(lv, t, lv > bed.gain.value ? .25 : .7);
      if (!bedOn) return; hushG.gain.setTargetAtTime(t < boostT ? 1 : bedK, t, bedK < 1 ? .18 : .6);
      if (takes.length && t >= next - .05) { const b = takes[bi++ % takes.length], s = mine(c.createBufferSource()), g = G(0, bed), d = b.duration; s.buffer = b; s.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.2); g.gain.setValueAtTime(1, t + d - 1.4); g.gain.linearRampToValueAtTime(0, t + d - .08); s.start(t); s.stop(t + d); next = t + d - 1.4; cur = { s, g, b }; }
      const sh = v.shots; for (const k in sh) if (Math.random() < sh[k] / 60 * .125) { if (k === 'thud') play('hit', { bus: 'far', gain: -10 - Math.random() * 8, rate: .8 + Math.random() * .4, pan: Math.random() * 1.8 - .9 }); else play(k, { bus: 'crowd', gain: -Math.random() * 6, pan: Math.random() * 1.8 - .9, send: .2, rate: .9 + Math.random() * .25 }); }
      if (v.chant && bedK > .7) { if (!chantT) chantT = t + 20 + Math.random() * 25; else if (t > chantT && t > boostT) { chantT = t + v.chant * (.7 + Math.random() * .8); play('g_chant', { gain: -5 }); } }
    }
    let an = null, ad = null; function crowdLevel() { if (!an) { an = mine(c.createAnalyser()); an.fftSize = 1024; V.crowd.connect(an); ad = new Float32Array(1024); } an.getFloatTimeDomainData(ad); let e = 0; for (let i = 0; i < 1024; i++) e += ad[i] * ad[i]; return Math.min(1, Math.sqrt(e / 1024) * 5); }
    function bedStop(fade) { const o = cur; cur = null; next = 0; if (!o) return; const t = c.currentTime, k = fade == null ? .3 : fade; try { const p = o.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const x = p.value; p.cancelScheduledValues(t); p.setValueAtTime(x, t); } p.linearRampToValueAtTime(0, t + k); o.s.stop(t + k + .05); } catch (e) {} }

    /* ---- the caller: one voice, a short queue, the important line wins ---- */
    let line = null; const VB = new Map(); let vload = env.voice || null;
    const pri = k => k === 'gsm' ? 100 : /^gl/.test(k) ? 92 : /180$/.test(k) ? 95 : k === 'gameon' ? 80 : k === 'bust' ? 70 : /^s1\d\d$/.test(k) ? 62 : /^r/.test(k) ? 50 : 40;
    function voiceBuf(k) { if (VB.has(k)) { const b = VB.get(k); VB.delete(k); VB.set(k, b); return Promise.resolve(b); } if (!vload) return Promise.resolve(null); return vload(k).then(ab => ab ? dec(ab) : null).then(b => { if (b) { VB.set(k, b); if (VB.size > 36) VB.delete(VB.keys().next().value); } return b; }).catch(() => null); }
    function say(k, o) {
      o = o || {}; if (!k || (env.on && !env.on()) || (env.caller && !env.caller())) return null; const now = c.currentTime, p = pri(k); if (line && line.k === k && now - line.asked < 1.2) return line;
      let start = now + (o.delay || 0); if (line && line.end > start) { if (p > line.p) { quiet(70); ST.cut++; } else if (line.end + .16 - now <= (o.wait == null ? 2.2 : o.wait)) start = line.end + .16; else { ST.dropped++; return null; } }
      const L = line = { k, p, asked: now, start, end: start + 1.4, s: null, off: false }; ST.says++;
      L.ready = voiceBuf(k).then(b => {
        if (!b || L.off) { if (line === L) line = null; return null; } const t = Math.max(L.start, c.currentTime); if (t - L.start > .9) { if (line === L) line = null; return null; }
        const s = mine(c.createBufferSource()), g = G(db((map().voice[k] || 0) + (o.gain || 0)), voiceIn); s.buffer = b; s.connect(g); s.start(t); L.s = s; L.g = g; L.start = t; L.end = t + b.duration; if (env.log) env.log({ t, name: 'say:' + k, dur: b.duration, bus: 'caller' });
        duck('crowd', -7, t - .04, L.end - .1, .12, .5); duck('music', -12, t - .04, L.end, .12, .6); duck('moment', p >= 95 ? -8 : -5, t - .04, L.end - .15, .12, .4); return L;
      }); return L;
    }
    function quiet(ms) { const L = line; line = null; if (!L) return; L.off = true; if (L.s) try { const t = c.currentTime; L.g.gain.setTargetAtTime(0, t, (ms || 60) / 3000); L.s.stop(t + (ms || 60) / 1000 + .02); } catch (e) {} }

    function stopAll(ms) { live.slice().forEach(h => kill(h, ms || 80)); quiet(80); bedStop(.2); }
    const volCurve = v => Math.pow(clamp(v, 0, 1), 1.7);
    function setMix(m) { const t = c.currentTime; ['music', 'crowd', 'caller', 'sfx'].forEach(k => { if (m[k] != null) V[k].gain.setTargetAtTime(volCurve(m[k]), t, .03); }); }
    return { ctx: c, V, out: shp, play, react, say, quiet, duck, load, setVenue, venue: () => venue, tone, setMix, bedTick, bedStop, crowdLevel, setTakes, bed: on => { bedOn = !!on; if (!on) { bedStop(.6); chantT = 0; } }, hush: k => { bedK = k; }, stopAll, voiceBuf, setVoice: f => { vload = f; }, stats: ST, ready: s => !!BUF[s], live: () => { reap(); return live.map(h => h.name); }, buses: DK, impulse, line: () => line, calm: () => { lastR = { k: null, t: -9 }; boostT = 0; } };
  }
  const NOP = { _make: make, VENUES, REACT: R, play: () => null, react: () => 0, say: () => null, hush() {}, setMix() {}, mix: () => ({ music: 1, crowd: 1, caller: 1, sfx: 1 }), names: () => Object.keys((root.TOPS_SNDMAP || { s: {} }).s), engine: () => null };
  root.TOPS_SND = NOP;   /* part 2 (40audio_wire.js) connects it to the game */
})(typeof window !== 'undefined' ? window : globalThis);
