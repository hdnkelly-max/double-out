/* LOOK 30 FEEL (24 Dec): how a dart, a visit and a match feel. ?feel=0 (or ?look=0) puts the old timings and cameras back.
   What it owns: when the dart leaves the hand, how fast it flies, what the board camera, the sound and the phone do when it lands, how long a visit is held, how fast the
   opponent plays, and tap to move on. game4.js asks TOPS_FEEL at each of those points and keeps its own old value when this file is off.
   What it never touches: throwParams, the perfect window, ringR, landFrom, sway, the opponent's sigma, scoring, XP, money, saves. tests/look-feel.js proves the same press and
   release lands the same dart with this on and off. */
(function () {
  'use strict';
  if (!window.TOPS_LOOK || window.TOPS_FEEL) return;
  try { if (new URLSearchParams(location.search).get('feel') === '0') return; } catch (e) {}
  if (typeof V === 'undefined' || !V || !V._feel || typeof LOOK === 'undefined') return;
  const X = V._feel, T = X.T, RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const now = () => performance.now(), clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), out3 = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const safe = f => { try { return f(); } catch (e) { return undefined; } };
  const snd = f => { if (!window.TOPS_SND) safe(f); };   // the sound layer (40audio) plays the whole match when it is there; these are the stand-ins from the old sounds
  const cur = () => (typeof S !== 'undefined' ? S : null);

  /* ---------- 1. the numbers (ms) ---------- */
  const F = window.TOPS_FEEL = {
    REL: 100,         // press released -> the dart leaves the hand (was 150)
    FLY: 240,         // hand to board (was 380; opponent 340)
    OPPFLY: 240,
    T: { bullMe: 700, bullOpp: 350, bullDone: 850, bullCard: 60, get legWin() { return style === 'cine' ? 3200 : 2200; }, legCard: 160, cineHold: 1000, get result() { const s = cur(); return s && s.s3 ? 30 : 800; } },   // bull-up and match end (were 1200, 900, 1300, 1500, 300, 600, 1500, 800)
    FREEZE: 34        // two frames of nothing at the hit, then the camera and the dart react
  };
  const AI = [['pull', 480], ['throw', 110], ['follow', 260], ['reset', 180]];      // the opponent's throw (was 480, 130, 320, 220)
  if (window.TOPS_THROW) AI.forEach(([k, v]) => { TOPS_THROW[k] = v; });               // the figure's own pose reads the same numbers (20charpose)
  /* a visit is held for what it is worth: routine ones go, a big one gets its moment. Any of these ends on a tap. [yours, theirs] */
  const HOLD = g => g >= 180 ? [2350, 1500] : g >= 140 ? [1450, 1250] : g >= 120 ? [1250, 700] : g >= 100 ? [750, 620] : g >= 60 ? [520, 460] : [420, 420];

  /* ---------- 2. pacing ---------- */
  let hurry = 1;      // > 1 while the player has tapped to speed the opponent's visit up
  /* what just happened, for the layers that act on it (body and head motion, room light, sound): window event 'tops:feel' with detail
     { kind: 'throw' | 'hit' | 'visit' | 'bust' | 'leg' | 'match' | 'pull' | 'react' (the close-up starts: mood 'ton' | 'ton40' | 'max' | 'bust' | 'missdbl' | 'leg' | 'match', ms), who: 0 you, 1 them, score, big, at: ms until the moment shows, hold: ms it is held }. Nothing waits for a reply */
  const tell = (kind, d) => safe(() => window.dispatchEvent(new CustomEvent('tops:feel', { detail: Object.assign({ kind, at: 0 }, d) })));
  const slowPace = () => { try { return LOOK.quick() ? 1 : 1.5; } catch (e) { return 1; } };   // the player's own Pace setting still counts
  const _pause = LOOK.pause;
  LOOK.pause = (kind, gained) => { try { const v = pauseOf(kind, gained); if (v >= 0 && v < 1e4) return v; } catch (e) { if (typeof feelErr === 'function') feelErr('pause', e); } return _pause(kind, gained); };
  const pauseOf = (kind, gained) => { const s = cur(), q = slowPace(); if (!s || s.online) return _pause(kind, gained); const ai = !!(s.p[s.cur] && (s.p[s.cur].ai || s.mateTurn)); let ms;
    if (kind === 'visit') { ms = HOLD(gained | 0)[ai ? 1 : 0]; }   /* a missed match double is not held longer: 'So close' and his face play on into the next visit */ else if (kind === 'bust') ms = 1200; else if (kind === 'ai') ms = 190; else if (kind === 'aiFirst') ms = 300; else if (kind === 'checkout') ms = style === 'cine' ? 3900 : 2900; else return _pause(kind, gained);
    ms *= q; if (hurry > 1 && ai) ms = kind === 'visit' && gained < 100 ? 200 : Math.max(60, ms / hurry); return Math.round(ms); };
  let seqLive = null;
  F.aiSeq = s => { const k = (s && s.online) ? 1 : 1 / hurry, q = (s && s.online) ? 1 : (hurry > 1 ? 1 : (slowPace() > 1 ? 1.2 : 1)); return (seqLive = AI.map(([p, d]) => [p, Math.round(d * k * q)])); };

  /* the match starts when the card is gone: the old start waited a fixed 3.4 s however fast you tapped. With no card, 1.6 s */
  let noWalk = null; { const _w = V.walking; V.walking = () => (noWalk && noWalk === cur() && !window.TOPS_WALKFULL) ? false : _w.apply(V, arguments); }
  F.start = (s0, go, opts) => { const t0 = now(), I = window.TOPS_S4INTRO, card = !!(I && !window.TOPS_S4INTRO_OFF && opts && !opts.money && !opts.drill && !opts.practice); let seen = false, done = false; const fin = () => { if (done) return; done = true; window.removeEventListener('s4intro:done', on); noWalk = s0; go(); }; const on = () => { setTimeout(() => { if (cur() === s0) fin(); }, 90); };
    if (card) window.addEventListener('s4intro:done', on); const chk = () => { if (done) return; try { chk1(); } catch (e) { fin(); } }, chk1 = () => { if (cur() !== s0) { window.removeEventListener('s4intro:done', on); return; } const el = now() - t0, up = card && I.active(), walk = !!window.TOPS_WALKFULL || document.body.classList.contains('tc-walking') || document.body.classList.contains('tc-oppwalk'); if (up) seen = true; if (!up && !walk && (card ? (seen || el > 4200) : el > 1600)) return fin(); setTimeout(chk, 80); }; setTimeout(chk, 300); };
  /* the match's own scoreboard is there from the first frame: it used to arrive with the bull-up, 1.5 to 3.4 s in, in place of an older one */
  if (typeof beginMatch === 'function') { const _bm = beginMatch; beginMatch = function () { const r = _bm.apply(this, arguments); safe(() => { release_hold(); const s = cur(); if (s && !s.done) updateUI(); }); return r; }; }
  /* 25 Dec (critic): a match opened on the player in front of a plain brown blank until the room's picture landed. The room for your level is fetched while you are on Home, and a match whose room is not in yet
     opens on black and comes up with the room, 2.5 s at the very most. Only the picture waits: taps, timing and the scoreboard do not */
  const room = t => { try { return (window.TOPS_LIT && TOPS_LIT.ready && Promise.resolve(TOPS_LIT.ready(t))) || null; } catch (e) { return null; } };
  let dkN = 0; const dark = () => safe(() => { const C = window.TOPS_LKCTX, p = C && C.tier && room(C.tier()); if (!p) return; const cv = document.getElementById('scene'), n = ++dkN; if (!cv) return; let up = false; const show = () => { if (up || n !== dkN) return; up = true; cv.style.transition = 'opacity .3s ease'; cv.style.opacity = ''; setTimeout(() => { if (n === dkN) cv.style.transition = ''; }, 360); };
    let first = true; p.then(() => { if (first) { up = true; if (n === dkN) { cv.style.opacity = ''; cv.style.transition = ''; } return; } setTimeout(show, 60); }, show); Promise.resolve().then(() => Promise.resolve()).then(() => { first = false; if (up || n !== dkN) return; cv.style.transition = 'none'; cv.style.opacity = '0'; setTimeout(show, 2500); }); });
  if (typeof beginMatch === 'function') { const _bd = beginMatch; beginMatch = function () { const r = _bd.apply(this, arguments); dark(); return r; }; }
  if (typeof showHub === 'function') { const _sd = showHub; showHub = function () { const r = _sd.apply(this, arguments); setTimeout(() => safe(() => { const c = typeof career === 'function' && career(), k = c && c.circuit; if (k && !cur()) room(k.level | 0); }), 1500); return r; }; }
  /* who throws first, and the leg score, said over the live match (these were a hidden card with the scoreboard switched off) */
  const nm = p => String((p && (p.disp || p.name)) || '').split(' ')[0].toUpperCase().replace(/[<>&]/g, '');
  F.first = me => { const s = cur(); if (s) LOOK.band('<em>Bull up</em><b>' + (me ? 'YOU THROW FIRST' : nm(s.p[1]) + ' THROWS FIRST') + '</b>', 'lk-mate', 950); };
  F.legCard = n => { const s = cur(); if (!s) return; setTimeout(() => { if (cur() === s && !s.done) LOOK.band('<em>Leg ' + n + '</em><b>' + s.p[0].legs + ' – ' + s.p[1].legs + '</b><small>' + (s.cur === 0 ? 'You throw first' : nm(s.p[1]) + ' throws first') + '</small>', 'lk-mate', 950); }, 60 + F.T.legCard); };

  /* ---------- 3. tap to move on ---------- */
  /* the wait before the next turn is kept, so a tap can end it early; a tap while the opponent throws plays the rest of his visit at 3x */
  let wait = null;
  if (typeof mt === 'function') { const _mt = mt; mt = function (fn, ms) { const id = _mt.apply(this, arguments); if (fn === nextTurn || fn === endLeg) wait = { id, fn, S: cur(), at: now() }; return id; }; }
  function moveOn() { const s = cur(); if (!s || s.done || s.online || s.bull || s.practice && s.drill) return false;
    if (wait && wait.S === s && s.dart >= 1 && now() - wait.at > 220) { const w = wait; wait = null; clearTimeout(w.id); safe(() => { s.celebrateUntil = 0; LOOK.skip(); }); w.fn === endLeg ? endLeg() : nextTurn(); s.noPullUntil = Math.max(s.noPullUntil || 0, now() + 260); return true; }   // the tap that moved the game on is never also a dart; a finger that stays down starts the pull (the pad's own queue)
    if (s.view === 1 && (s.p[s.cur].ai || s.mateTurn) && hurry === 1) { hurry = 3.2; if (seqLive) seqLive.forEach(q => { q[1] = Math.max(16, q[1] / 3.2); }); if (s.aiT && !s.aiFlying) aiQ(40); hint(''); return true; }
    return false; }
  document.addEventListener('pointerdown', e => { const s = cur(); if (!s || s.done || !document.body.classList.contains('lk-match') || document.querySelector('#s4Intro,#intro.show,#hudTr.open')) return;
    if (e.target && e.target.closest && e.target.closest('button,a,input,select,[role=button],[role=dialog],.tc-sheet')) return; safe(moveOn); }, true);
  let hints = 0, hintS = null;
  function hint(t) { F.oppHint = t; }
  if (typeof feelPadSet === 'function') { const _ps = feelPadSet; feelPadSet = function (st, label) { if (st === 'opp' && F.oppHint && label === 'Opponent throwing') label = F.oppHint; return _ps.call(this, st, label); }; }
  if (typeof startTurn === 'function') { const _st = startTurn; startTurn = function () { hurry = 1; wait = null; const r = _st.apply(this, arguments); safe(() => { const s = cur(); if (!s) return; ready(s); if (s !== hintS) { hintS = s; hints = 0; } release_hold(); lastTurn = now(); re = null; endAct(); co0 = (s.p[s.cur] && s.p[s.cur].coAtt) || 0;
      const ai = s.view === 1 && !s.online; hint(ai && ++hints <= 3 ? 'Opponent throwing. Tap to speed up' : ''); }); return r; }; }

  /* the opponent is standing at his mark, dart up, on the frame the picture cuts to him: his arm used to be half way up from his belt when the first draw began. No move is played faster, the wait is just not spent on him */
  function ready(s) { const p = s.p[s.cur], A = window.TOPS_ANIM; if (!A || !A.LIVE || !(p && (p.ai || s.mateTurn))) return; const c = A.clip('throw'); if (!c || !c.mark) return; A.LIVE.forEach(t => { if (t.fig.userData.fpv || !t.thr) return; t.thr.ph = ''; t.thr.at = c.mark.set; t.thr.rel = 0; t.first = true; t.live = false; }); }

  /* ---------- 4. the flight ---------- */
  /* speed over the flight as a table, so slow motion can start at real speed, hang near the board and still land on time. k is clock progress 0..1, the result is path progress 0..1 */
  const warpOf = pts => { const N = 64, a = [0]; const v = u => { for (let i = 0; i < pts.length - 1; i++) if (u <= pts[i + 1][0]) { const k = (u - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * ease(k); } return pts[pts.length - 1][1]; };
    for (let i = 1; i <= N; i++) a.push(a[i - 1] + v((i - .5) / N)); const tot = a[N]; return k => { if (k >= 1) return 1; if (k <= 0) return 0; const f = k * N, i = Math.floor(f); return (a[i] + (a[i + 1] - a[i]) * (f - i)) / tot; }; };
  const SLOW = warpOf([[0, 2.6], [.22, 1.5], [.42, .42], [.84, .42], [1, 1.5]]), LEAN = warpOf([[0, 1.8], [.35, 1.1], [.6, .62], [1, .9]]);
  let style = '';
  F.throwing = (s, i) => { style = s.cine ? 'cine' : i.wins ? 'slow' : ''; mark(s); tell('throw', { who: 0, big: !!s.cine, at: F.REL }); };
  F.oppThrowing = (s, i) => { style = i.big ? 'cine' : ''; };
  F.flyMs = (s, who, big) => { if (who === 1) return big ? 1500 : hurry > 1 ? 200 : F.OPPFLY; return s.cine ? 1500 : style === 'slow' ? 640 : F.FLY; };
  F.flight = f => { f.warp = f.dur > 1000 ? SLOW : f.dur > 500 ? LEAN : null; if (f.who === 0 || !cur() || !cur().online) snd(() => { if (f.dur > 1000) riser(); else noiseBurst({ dur: .13, freq: 1500, q: .7, gain: f.who === 0 ? .07 : .03, delay: Math.max(0, f.dur / 1000 - .2) }); }); };
  const riser = () => { sfxSwell(.22, 1.3, 520, 1.1, 0); thump(52, .14, .42, .1); thump(47, .12, .3, .27); thump(52, .14, .42, .85); thump(47, .12, .3, 1.02); };

  /* the same dart seen from the side. The true path climbs 20 degrees and more out of a low hand, because it has to come down into the board; from the side that looks thrown at the ceiling.
     In the player's pane alone it leaves 7 degrees up at the speed of a real throw and is out of the picture in three frames. The flight that lands (board pane, tip, timing) is not touched: every pose is put back */
  const PF = { deg: 7, v: 13, far: 1.3 }, pq = new T.Quaternion(), pn = new T.Vector3(), pd = new T.Vector3(), pt = new T.Vector3(), saved = [];
  F.paneFlight = (t, on) => { if (!on) { for (const s of saved) { s.d.position.copy(s.p); s.d.quaternion.copy(s.q); s.d.visible = s.v; } saved.length = 0; return; }
    for (const f of X.flights) { const d = f.d, s = Math.max(0, t - f.t0) / 1000, r = PF.v * s; saved.push({ d, p: d.position.clone(), q: d.quaternion.clone(), v: d.visible }); if (r > PF.far) { d.visible = false; continue; } d.visible = true;
      const tan = Math.tan(PF.deg * Math.PI / 180); pd.set(f.to.x - f.from.x, 0, f.to.z - f.from.z).normalize(); pt.copy(f.from).addScaledVector(pd, r); pt.y += r * tan - 4.9 * s * s; pd.y = tan - 9.8 * s / PF.v; pd.normalize();
      pn.set(0, 0, -1).applyQuaternion(d.quaternion); d.quaternion.premultiply(pq.setFromUnitVectors(pn, pd)); d.position.copy(pt).sub(pn.set(0, 0, d.userData.tipZ || -.07).applyQuaternion(d.quaternion)); } };

  /* the follow camera for a 171+ visit, a ton-plus out and the match dart: it rides just behind and above the dart with the board growing ahead of it, then climbs over the
     shoulder of the dart as it goes in, so the point and the bed it is in are both on screen. (The old one looked past the dart: 2.4 s of slow motion with no dart in it.) */
  let ch = null; const vA = new T.Vector3(), vB = new T.Vector3(), O0 = new T.Vector3(.02, .062, .33), O1 = new T.Vector3(.05, .165, .28);
  F.chaseFov = 40;
  F.chase = (t, c, pos, look) => { const fl = X.flights[0], tgt = X.mm(c.x, c.y); if (!ch || ch.c !== c) ch = { c, t0: t, hit: 0 };
    if (fl) { const d = fl.d.position.lengthSq() < 1e-6 ? fl.from : fl.d.position, k = clamp((t - fl.t0) / fl.dur, 0, 1), left = clamp((d.z - tgt.z) / 2, 0, 1), e = ease(1 - left / .34); vA.copy(O0).lerp(O1, e); pos.copy(d).add(vA); vB.copy(d); vB.z -= .34; vB.y += (tgt.y - d.y) * .3 - .062; vB.x += (tgt.x - d.x) * .3; look.copy(vB).lerp(vA.set(tgt.x, tgt.y - .012, tgt.z + .055), e); F.chaseFov = 47 - 9 * ease(k * 1.6); ch.p = (ch.p || new T.Vector3()).copy(pos); ch.l = (ch.l || new T.Vector3()).copy(look); return true; }
    if (!ch.p) return false; if (!ch.hit) ch.hit = t; const s = Math.max(0, (t - ch.hit - F.fz) / 1000), j = RM ? 0 : .0045 * Math.exp(-s * 8), a = ease(s / 1.6); pos.copy(ch.p); pos.x += .05 * a + j * Math.sin(s * 61); pos.y += .012 * a + j * Math.cos(s * 53); pos.z -= .045 * a + j * 1.6; look.copy(ch.l); look.y += j * .5 * Math.sin(s * 47); F.chaseFov = 38 * (1 - .04 * out3(s / .25)) - 1.5 * a; return true; };

  /* ---------- 5. the hit ---------- */
  const kick = { t0: -1e9, a: 0, x: 0, y: 0, r: 0 };
  const FIB = { cream: 0xe6dcc2, black: 0x2b2a28, red: 0xc63a2e, green: 0x2f8a55 };
  const bedCol = h => { if (!h || !h.n) return h && h.label === 'BULL' ? FIB.red : h && h.label === '25' ? FIB.green : FIB.black; const i = ORDER.indexOf(h.n), dark = i % 2 === 0; return h.m > 1 ? (dark ? FIB.red : FIB.green) : (dark ? FIB.black : FIB.cream); };
  const bits = [], leaving = []; let bitG = null, dustG = null;
  function fibres(p, h, k) { if (RM || !X.dartsG) return; bitG = bitG || new T.PlaneGeometry(.0062, .00085); const col = bedCol(h);
    const n = h && h.v ? 9 : 5; for (let i = 0; i < n; i++) { const m = new T.Mesh(bitG, new T.MeshBasicMaterial({ color: i % 2 ? (col === FIB.cream ? 0xb9a988 : FIB.cream) : col, transparent: true, opacity: .95, side: T.DoubleSide, depthWrite: false })); const a = Math.random() * 6.283, v = (.09 + Math.random() * .16) * k;
        m.position.copy(p); m.position.z += .003; m.rotation.set(Math.random() * 3, Math.random() * 3, a); const s = .55 + Math.random() * .8; m.scale.set(s, s, s); m.renderOrder = 5; m.userData = { t0: now() + F.FREEZE, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 + .05, vz: .05 + Math.random() * .08, w: (Math.random() - .5) * 18, life: 300 + Math.random() * 200, p0: m.position.clone() }; X.dartsG.add(m); bits.push(m); }
    const g = X.glow && X.glow(); if (g) for (let i = 0; i < 2; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: g, color: 0xd8cdb4, transparent: true, opacity: 0, depthWrite: false })); sp.position.copy(p); sp.position.z += .004; sp.userData = { t0: now() + F.FREEZE, dust: 1, vx: (Math.random() - .5) * .03, vy: .012, vz: .03, life: 420, p0: sp.position.clone(), k }; X.dartsG.add(sp); bits.push(sp); } }
  /* the wire round the bed lights for two frames: the hit reads on the board, not in a word over it */
  let wire = null, bounce = null;
  /* a bounce-out springs off the wire and drops out of the picture (it used to jump 3 cm and blink off) */
  window.TOPS_bounceStamp = () => {};   // the callout says it once; the red glow words over the board said it again
  function stepBounce(t) { const b = bounce; if (!b) return; const s = (t - b.t0) / 1000; if (s > .7 || !b.d.parent) { b.d.visible = false; bounce = null; return; } if (s <= 0) return; b.d.visible = true; b.d.position.set(b.x + .05 * b.s * s, b.y + .22 * s - 4.4 * s * s, b.z + .5 * s); b.d.rotation.set(5.5 * s, 2.2 * b.s * s, 0); }
  function wireFlash(x, y, h) { if (RM || !h || !h.v || !X.dartsG) return; killWire(); const R0 = { t: [99, 107], d: [162, 170] }, g = new T.Group(), M = new T.MeshBasicMaterial({ color: 0xfffdf4, transparent: true, opacity: .95, depthWrite: false, blending: T.AdditiveBlending }), w = .95, rad = Math.PI / 180, mm = .001, add = geo => { const m = new T.Mesh(geo, M); m.renderOrder = 3; g.add(m); return m; };
    if (h.label === 'BULL' || h.label === '25') { const r = h.label === 'BULL' ? 6.35 : 15.9; add(new T.RingGeometry((r - w) * mm, (r + w) * mm, 48, 1)); }
    else { const i = ORDER.indexOf(h.n), c = (90 - i * 18) * rad, d = Math.hypot(x, y), [a, b] = h.m === 3 ? R0.t : h.m === 2 ? R0.d : d < 99 ? [15.9, 99] : [107, 162]; [a, b].forEach(r => add(new T.RingGeometry((r - w) * mm, (r + w) * mm, 16, 1, c - 9 * rad, 18 * rad))); [-9, 9].forEach(o => { const an = c + o * rad, m = add(new T.PlaneGeometry((b - a) * mm, w * 2 * mm)); m.position.set(Math.cos(an) * (a + b) / 2 * mm, Math.sin(an) * (a + b) / 2 * mm, 0); m.rotation.z = an; }); }
    g.position.set(X.board.x, X.board.y, X.BOARD_Z + .0021); g.userData = { t0: now(), M }; X.dartsG.add(g); wire = g; }
  function killWire() { if (wire) { X.dartsG.remove(wire); wire.children.forEach(m => m.geometry.dispose()); wire.userData.M.dispose(); wire = null; } }
  function stepWire(t) { if (!wire) return; const e = t - wire.userData.t0; if (e > 150) return killWire(); wire.userData.M.opacity = e < 50 ? .95 : .95 * (1 - (e - 50) / 100); }
  function stepBits(t) { stepWire(t); stepBounce(t); for (let i = bits.length - 1; i >= 0; i--) { const m = bits[i], u = m.userData, s = (t - u.t0) / 1000, k = (t - u.t0) / u.life; if (k >= 1) { X.dartsG.remove(m); m.material.dispose(); bits.splice(i, 1); continue; } if (s <= 0) continue;
      const drag = (1 - Math.exp(-s * 6)) / 6; m.position.set(u.p0.x + u.vx * drag * 2.2, u.p0.y + u.vy * drag * 2.2 - (u.dust ? 0 : .9 * s * s), u.p0.z + u.vz * drag); if (u.dust) { m.scale.setScalar(.008 + .026 * out3(k) * u.k); m.material.opacity = .34 * (1 - k); } else { m.rotation.z += u.w * .016; m.material.opacity = .95 * (1 - k * k); } } }
  F.impact = (piv, p, h, who) => { const t = now(), s = cur(), mine = who === 0, hit = h && h.v, big = mine && style === 'cine', slow = mine && style === 'slow'; const a = (big ? 2.6 : slow ? 2 : !hit ? .55 : h.m === 3 || h.label === 'BULL' ? 1.5 : h.m === 2 ? 1.3 : 1) * (mine ? 1 : .6);
    const fz = big ? 100 : slow ? 60 : F.FREEZE; F.fz = fz; const u = piv.userData; u.t0 = t + fz; u.amp = (.055 + Math.random() * .03) * (mine ? 1.15 : .9); u.hz = 13 + Math.random() * 3; u.dk = 8.5;
    if (!RM) { kick.t0 = t + fz; kick.a = a; kick.x = p.x; kick.y = p.y; kick.r = (Math.random() < .5 ? -1 : 1) * .0032 * a; }
    if (s && !RM && !s.bull && (mine ? s.boNext : s.aiBo)) { u.t0 = 0; bounce = { d: piv, t0: t + 40, x: piv.position.x, y: piv.position.y, z: piv.position.z, s: Math.random() < .5 ? -1 : 1 }; snd(() => { LOOK.tone(2900, 2500, .09, .1, 'triangle', .01); noiseBurst({ dur: .03, freq: 5600, q: 4, gain: .3 }); noiseBurst({ dur: .05, freq: 1900, q: 2, gain: .12, delay: .55 }); }); }
    tell('hit', { who: mine ? 0 : 1, label: h && h.label, score: h ? h.v : 0, big, at: fz }); fibres(p, h, big ? 1.7 : slow ? 1.4 : 1); wireFlash((p.x - X.board.x) * 1000, -(p.y - X.board.y) * 1000, h); ringLand(t); if (mine && !(s && s.practice && s.drill && false)) safe(() => LOOK.vib(big ? [30, 40, 30] : slow ? 25 : hit ? 8 : 5)); };
  /* the sound of the hit: the game's own thunk stays; a point tick goes in front of it, the cabinet under it, and the room behind it (small pub, big hall) */
  if (typeof sfxDartHit === 'function') { const _h = sfxDartHit; sfxDartHit = function (kind, far) { const r = _h.apply(this, arguments); snd(() => { const v = far ? .4 : 1, tr = LOOK.tier(); if (kind !== 'miss') { noiseBurst({ dur: .02, freq: 5200, q: 2.2, gain: .15 * v }); thump(70, .12, .3 * v, .004); } else noiseBurst({ dur: .05, freq: 700, q: 1.6, gain: .22 * v, delay: .012 });
      noiseBurst({ dur: [.12, .12, .22, .3, .5, .4, .5][tr] || .12, freq: 620, q: .6, gain: (.035 + tr * .006) * v, delay: .03 }); }); return r; }; }

  /* ---------- 6. the ring you earned ---------- */
  safe(() => { X.cream.set(0xf4f0e8); X.lime.set(0x3fbf7f); V.showRelMark = () => {}; });   // one off-white, one green (the brief), not lime
  /* at the release the ring stays on the board at the size it was: the dart lands in it. A perfect one flashes green as you let go. It is gone as the dart lands, so the bed stays clear */
  let ring = null, pend = null;
  function mark(s) { if (RM || !s) return; const g = pend; pend = null; if (!g) return; safe(() => { killRing(); const perf = !!s.perfect, w = X.mm(g.x, g.y), r = Math.max(4, Math.min(70, g.r)), th = clamp(.8 / r, .014, .1);
      const m = new T.Mesh(new T.RingGeometry(1 - th, 1, 72), new T.MeshBasicMaterial({ color: perf ? 0x3fbf7f : g.over ? 0xe8382c : 0xf4f0e8, transparent: true, opacity: .9, depthTest: false, depthWrite: false })); m.position.set(w.x, w.y, X.BOARD_Z + .0024); m.scale.setScalar(r / 1000); m.renderOrder = 5; m.userData = { t0: now(), r: r / 1000, perf, land: 0 }; X.dartsG.add(m); ring = m; }); }
  function killRing() { if (ring) { X.dartsG.remove(ring); ring.geometry.dispose(); ring.material.dispose(); ring = null; } }
  function ringLand(t) { if (ring) ring.userData.land = t; }
  function stepRing(t) { if (!ring) return; const u = ring.userData, k = (t - u.t0); if (u.land) { const j = (t - u.land) / 90; if (j >= 1) return killRing(); ring.material.opacity = .34 * (1 - j); return; } if (k > 4000) return killRing();
    const q = clamp((k - 40) / 170, 0, 1); ring.material.opacity = .95 - .61 * q; if (u.perf) ring.material.color.setRGB(.247 + (.957 - .247) * q, .749 + (.941 - .749) * q, .498 + (.91 - .498) * q); }
  if (typeof release === 'function') { const _r = release; release = function (ev, src) { safe(() => { const s = cur(); pend = null; if (s && s.pulling && s.lock && !(s.bull && false)) { const r0 = typeof ringR === 'function' && s.lockTp; if (r0) { const rel = pullAt(typeof feelStamp === 'function' ? feelStamp(ev) - (save.inputOffsetMs != null ? save.inputOffsetMs : ((window.matchMedia && matchMedia('(pointer:coarse)').matches) ? 35 : 0)) : now()); pend = { x: s.lock.x, y: s.lock.y, r: ringR(relErrMs(rel) + (s.relAdd || 0) - (s.markerShift || 0), s.lockTp), over: rel >= 1 }; } } }); return _r.apply(this, arguments); }; }

  /* ---------- 7. the darts come out ---------- */
  /* between turns the darts are pulled, one after another, instead of vanishing */
  F.pullOut = (list, drop) => { const s = cur(); if (RM || !s || s.done || !document.body.classList.contains('lk-match')) { list.forEach(drop); return; } const t = now(); leaving.splice(0).forEach(l => drop(l.d)); tell('pull', { n: list.length }); list.forEach((d, i) => { d.userData.t0 = 0; leaving.push({ d, drop, t0: t + i * 45, z: d.position.z, y: d.position.y, r: d.rotation.x }); }); snd(() => { for (let i = 0; i < list.length; i++) noiseBurst({ dur: .025, freq: 2300 + i * 260, q: 3, gain: .06, delay: i * .045 }); }); };
  function stepLeaving(t) { for (let i = leaving.length - 1; i >= 0; i--) { const l = leaving[i], k = (t - l.t0) / 190; if (k >= 1) { l.drop(l.d); leaving.splice(i, 1); continue; } if (k <= 0) continue; const e = k * k; l.d.position.z = l.z + .55 * e; l.d.position.y = l.y - .07 * e; l.d.rotation.x = l.r + .5 * e; } }

  /* ---------- 8. the board camera ---------- */
  /* three moves on top of the game's own framing: the kick of a hit, a slow push in when one dart wins the leg, and a hold on the three darts that is as big as the score */
  let push = 0, pT = 0, hold = { k: 0, to: 0, x: 0, y: 0, z: 0, t: 0 }, lastTurn = 0;
  function release_hold() { hold.to = 0; document.body.classList.remove('feel-hold'); }
  F.holdPan = () => false;
  const centre = () => { const l = X.stuck; if (!l.length) return null; let x = 0, y = 0; l.forEach(d => { x += d.position.x; y += d.position.y; }); return { x: x / l.length, y: y / l.length }; };
  const moodOf = (g, o, s, me) => o === 'won' ? (me.legs >= Math.ceil(s.bestOf / 2) ? 'match' : 'leg') : o === 'bust' ? 'bust' : g >= 180 ? 'max' : g >= 140 ? 'ton40' : missed(s, me) ? 'missdbl' : g >= 120 && !me.ai ? 'ton' : '';
  let co0 = 0; const missed = (s, me) => { const need = Math.ceil(s.bestOf / 2); return me.legs + 1 >= need && (me.coAtt || 0) > co0; };   // had a dart at the match and it is still going
  F.visit = (g, o, me) => { const s1 = cur(); if (s1 && me && !s1.practice) { const m = moodOf(g, o, s1, me); if (m === 'missdbl') tell('react', { who: s1.cur === 0 && !s1.mateTurn ? 0 : 1, mood: m, ms: 0 }); /* his face only: the next visit does not wait for a cut */ else if (m) react(s1.cur === 0 && !s1.mateTurn ? 0 : 1, m, style === 'cine' ? F.T.cineHold : m === 'leg' || m === 'match' ? 420 : 260); }
     const s0 = cur(); if (s0) tell(o === 'won' ? (me && me.legs >= Math.ceil(s0.bestOf / 2) ? 'match' : 'leg') : o === 'bust' ? 'bust' : 'visit', { who: s0.cur === 0 && !s0.mateTurn ? 0 : 1, score: g, big: style === 'cine', at: style === 'cine' ? F.T.cineHold : 0 }); document.body.classList.add('feel-hold'); const c = centre(); if (!c || RM) return; hold.x = c.x; hold.y = c.y; hold.z = o === 'won' ? .34 : o === 'bust' ? -.06 : g >= 180 ? .42 : g >= 140 ? .3 : g >= 100 ? .2 : g >= 60 ? .07 : 0; hold.to = 1; hold.t = now(); };
  F.board = (t, st, cx, cy, fov) => { const dt = Math.min(.05, Math.max(.001, (t - (pT || t)) / 1000)); pT = t; const me = st.p[st.cur], pulling = st.pulling || st.anim || st.flyingOwn || st.aiFlying; let r = 0;
    let want = 0; if (!st.bull && !st.practice && me && !st.done && !(st.busy && !st.aiFlying && st.view !== 1) && typeof oneDart === 'function' && me.score <= 50 && oneDart(me.score)) { const need = Math.ceil(st.bestOf / 2); want = me.legs + 1 >= need ? 1 : .55; }
    if (!pulling && !RM) push += (want - push) * Math.min(1, dt * (want > push ? 2.2 : 5)); if (push > .002) fov /= 1 + .16 * push;
    hold.k += (hold.to - hold.k) * Math.min(1, dt * (hold.to ? 7 : 11)); if (hold.k > .003) { const e = hold.k, z = hold.z + (hold.z > .1 ? .02 * clamp((t - hold.t) / 1500, 0, 1) : 0), f = hold.z > 0 ? .75 : 0; cx += (hold.x - cx) * e * f; cy += (hold.y - cy) * e * f; fov /= 1 + z * e; }
    const s = (t - kick.t0) / 1000; if (s >= 0 && s < .5) { const env = Math.exp(-s * 11), osc = Math.cos(s * 2 * Math.PI * 5.2), a = kick.a; fov /= 1 + .03 * a * env * osc; cy -= .0011 * a * env * Math.sin(s * 2 * Math.PI * 6.5); cx += (kick.x - cx) * .02 * a * env; r = kick.r * env * osc; }
    return { x: cx, y: cy, fov, r }; };
  /* the thrower's pane. The side-on throw camera is the motion system's (TOPS_SHOT); two things happen on top of it, neither while anyone aims, draws or throws:
     a cut between the two players settles 2.5 % over 300 ms, and a visit worth a look gets ONE reaction shot after the third dart: a cut to a 3/4 front close-up, 0.8 to 1.4 s, and back */
  /*closeUp:start*/const closeUp = (cam, at, hx, hy, hz, off, board, hid, k) => { let bx = board.x - hx, bz = board.z - hz; const l = Math.hypot(bx, bz) || 1; bx /= l; bz /= l; const a = 50 * Math.PI / 180, dx = bz * Math.cos(a) + bx * Math.sin(a), dz = -bx * Math.cos(a) + bz * Math.sin(a);   // 50 degrees round from square, toward the board: his face, 3/4
    const push = 1 - .05 * (k * k * (3 - 2 * k)), full = off * 1.62 / Math.max(.3, Math.min(1, 1 - (+hid || 0))) * push, fov = 24, dist = full / 2 / Math.tan(fov * Math.PI / 360), cy = hy + off + off * .12 - full / 2;
    cam.position.set(hx + dx * dist, cy - .05, hz + dz * dist); cam.up.set(0, 1, 0); cam.lookAt(at.set(hx, cy, hz)); cam.fov = fov; };/*closeUp:end*/
  /* ACTING. At a leg, a match and a 180 he does something: the performance (tc/look/20anim3, blender/perf/40) starts on the frame of the cut, turned to the camera, and the throw pose stays
     away from the body until the shot is over. Clips that are not shipped yet are skipped, so a new one only needs its name here. */
  const ACT = { max: ['act_roar_turn', 'act_fist2'], leg: ['act_fist2', 'act_clench', 'act_tongue'], match: ['act_fist2', 'act_clench'], ton40: ['act_clench'] };   // the clips that pass look-acting's gate on all 29 figures. act_nod, act_gutted (bust) and lose_a join when they pass; until then those moods get his face alone
  /*stage:start*/const AZ = 40, wrapA = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
  const YAW = { act_roar_turn: -1.05 };   // where he starts, from the camera: the roar begins on the board and turns to the crowd
  const startAct = (A, fig, name, board) => { const m = A.mk(fig); if (!m) return null; fig.updateWorldMatrix(true, false); const e = fig.matrixWorld.elements, fy = Math.atan2(-e[8], -e[10]), bx = board.x - e[12], bz = board.z - e[14], l = Math.hypot(bx, bz) || 1, a = AZ * Math.PI / 180, dx = bz / l * Math.cos(a) + bx / l * Math.sin(a), dz = -bx / l * Math.cos(a) + bz / l * Math.sin(a);
    m.first = true; m.live = false; if (!A.play(fig, name, { once: true, fade: .01 })) return null; m.turn = wrapA(Math.atan2(dx, dz) + (YAW[name] == null ? .20 : YAW[name]) - fy); A.look(fig, null, 0); m.aimT = 0; m.aim = 0; return m; };
  /* the stage shot: from the thighs to above a raised fist, wide enough for both elbows, a slow push in */
  const stageCam = (cam, at, m, board, hid, asp, k, span) => { const S1 = m.S, bx0 = board.x - m.wp[0], bz0 = board.z - m.wp[2], l = Math.hypot(bx0, bz0) || 1, bx = bx0 / l, bz = bz0 / l, a = AZ * Math.PI / 180, dx = bz * Math.cos(a) + bx * Math.sin(a), dz = -bx * Math.cos(a) + bz * Math.sin(a), H = 1.78 * S1, top = H * 1.13, vis = Math.max(.3, Math.min(1, 1 - (+hid || 0)));
    let sp = H * span; const wide = span * 1.62 * S1; sp = Math.max(sp, wide * vis / (asp > .2 && asp < 8 ? asp : 1.14)); const full = sp / vis * (1 - .07 * (1 - (1 - k) * (1 - k))), fov = 26, dist = full / 2 / Math.tan(fov * Math.PI / 360), cy = m.wp[1] + top - full / 2; cam.position.set(m.wp[0] + dx * dist, cy - .10, m.wp[2] + dz * dist); cam.up.set(0, 1, 0); cam.lookAt(at.set(m.wp[0], cy, m.wp[2])); cam.fov = fov; };/*stage:end*/
  let acting = null, turnN = 0;
  function perform(fig, mood, board, st) { const A = window.TOPS_ANIM, P = window.TOPS_LP; if (RM || !A || !A.ready || !A.ready() || !P) return null; const L = (ACT[mood] || []).filter(n => A.has(n)); if (!L.length) return null;
    if (!P._feel) { const _p = P.pose; P.pose = function (f, oa) { const c = acting; if (c && c.fig === f) { const ph = oa && oa.phase; if (c.S === cur() && ph !== 'pull' && ph !== 'throw' && now() < c.end && f.userData.tm) { const n = now(), dt = Math.min(.1, Math.max(0, (n - c.last) / 1000)); c.last = n; f.userData.tm.hand = 3; try { A.tick(f, dt); return true; } catch (e) { console.warn('act', e); } } endAct(); } return _p.apply(this, arguments); }; P._feel = 1; }
    const i = mood === 'match' ? 0 : turnN++ % L.length, name = L[i], m = startAct(A, fig, name, board); if (!m) return null; acting = { fig, S: st, last: now(), end: now() + (MOODMS[mood] || 900) };
    if (mood === 'match' && L[1]) m.then = f => { if (acting && acting.fig === f) { const k = m.turn; if (A.play(f, L[1], { once: true, fade: .3 })) { m.turn = k; m.then = null; } } };
    A.tick(fig, 0); return { name, sp: .80 }; }
  function endAct() { const c = acting; acting = null; if (c) safe(() => { const m = c.fig.userData.tm; if (m) { m.then = null; if (m.thr) m.thr.ph = ''; } }); }
  if (typeof beginMatch === 'function') { const _b2 = beginMatch; beginMatch = function () { endAct(); safe(() => document.body.classList.remove('lk-cine', 'feel-hold')); fin = false; wT = 0; safe(() => window.TOPS_ANIM && TOPS_ANIM.pack && TOPS_ANIM.pack('act_celebrate')); return _b2.apply(this, arguments); }; }
  /* the result: WON stands alone for 2.5 s, then the level, the money and the rest take their turn */
  let wT = 0, fin = false; if (typeof endMatch === 'function') { const _em = endMatch; endMatch = function () { fin = true; wT = 0; return _em.apply(this, arguments); }; }
  F.wonHold = up => { if (!up || !fin) { wT = 0; return false; } if (!wT) { wT = now(); setTimeout(() => safe(() => window.dispatchEvent(new CustomEvent('feel:won'))), 2520); } return now() - wT < 2500; };
  // a tap during those 2.5 s brings the next thing on now; if there is a level to show, that tap opened it and does not also leave the result
  document.addEventListener('click', e => { if (!wT || now() - wT >= 2500) return; const L = window.TOPS_S4LVUP; if (!L || L.M.shown) return; wT = -1e9; safe(() => L.check()); if (L.M.shown) { e.stopPropagation(); e.preventDefault(); } }, true);
  let fk = '', fT = -1e9, re = null; const w1 = new T.Vector3(), w2 = new T.Vector3();
  const MOODMS = { ton: 900, ton40: 1150, max: 2050, bust: 850, missdbl: 900, leg: 1800, match: 9e4 };   // a match win keeps acting until the result covers him
  function react(who, mood, at) { if (cur() && cur().online) return; re = { S: cur(), who, mood, t0: now() + at, ms: MOODMS[mood] || 900, told: 0 }; }
  F.react = react;
  /* the dock over the whole pane, a pane with no size yet, or a body that is not a number must not send the camera to infinity (review C10): then the throw camera of this frame stays */
  const cp = new T.Vector3(), cq = new T.Quaternion(); F.pane = (cam, ...a) => { cp.copy(cam.position); cq.copy(cam.quaternion); const f0 = cam.fov; const back = () => { cam.position.copy(cp); cam.quaternion.copy(cq); cam.fov = f0; }; try { pane(cam, ...a); } catch (e) { back(); throw e; } const p = cam.position, q = cam.quaternion; if (!isFinite(p.x + p.y + p.z + q.x + q.y + q.z + q.w) || !(cam.fov > 1 && cam.fov < 150)) back(); };
  const pane = (cam, fig, t, key, st, board, hid) => { if (key !== fk) { fk = key; fT = t; } const lock = st.pulling || st.anim || st.flyingOwn; if (!lock && !RM) { const k = (t - fT) / 300; if (k < 1) cam.fov *= 1 + .025 * (1 - out3(k)); }
    if (!re) return; const k = (t - re.t0) / re.ms; if (k < 0) return; const mine = st.cur === 0 && !st.mateTurn; if (k >= 1 || re.S !== st || st.pulling || (re.who === 0) !== mine) { re = null; endAct(); return; }
    const B = fig && fig.userData && fig.userData.B, H = B && B.Head; if (!H) return; if (!re.told) { re.told = 1; tell('react', { who: re.who, mood: re.mood, ms: re.ms }); re.act = safe(() => perform(fig, re.mood, board, st)); }
    if (re.act) { const u = fig.userData.tm; if (u && u.base) { if (fig.userData.dt) fig.userData.dt.visible = false; if (B.LeftHand) B.LeftHand.children.forEach(o => { if (o.userData.spare) o.visible = false; });   /* both hands are free */ stageCam(cam, w2, u, board, hid || 0, cam.aspect || 1.14, Math.min(1, (t - re.t0) / 2600), re.act.sp); return; } re.act = null; }
    H.updateWorldMatrix(true, false); w1.setFromMatrixPosition(H.matrixWorld); if (!re.h) re.h = { y: w1.y, off: (fig.userData.bpl && fig.userData.bpl.off) || .4 }; const off = re.h.off, y0 = re.h.y;   // the frame is set on the cut and stays: the head moves in it
    if (!re.x) re.x = { x: w1.x, z: w1.z }; closeUp(cam, w2, re.x.x, y0, re.x.z, off, board, hid || 0, k); };
  /* the cross fades up when it is your dart again */
  let rOn = false, rSeen = false, r0 = 0; F.retOp = (t, st) => { if (!rOn) { rOn = true; r0 = t; } rSeen = true; const k = (t - r0) / 150; return st.pulling || k >= 1 ? undefined : clamp(.15 + k, 0, 1); };
  { const _vf = V.frame; V.frame = function (t, st) { safe(() => { stepBits(t); stepRing(t); stepLeaving(t); }); rSeen = false; const r = _vf.apply(this, arguments); if (!rSeen) rOn = false; return r; }; }   // the fade starts when the cross appears, counted in frames without it: timed by the gap between frames it sat at 15 % on a slow phone
  /* what the visit was worth, once the game has scored it */
  if (typeof land === 'function') { const _l = land; land = function (x, y, far) { const s = cur(), me = s && !s.bull ? s.p[s.cur] : null, L0 = me ? me.legs : 0, d0 = s ? s.dart : 0, vs = s ? s.visitStart : 0; const r = _l.apply(this, arguments);
    safe(() => { if (!me || cur() !== s) return; const v = s.visit[s.visit.length - 1]; if (me.legs > L0) { F.visit(0, 'won', me); if (!me.ai && s.cur === 0 && style === 'cine') setTimeout(() => { if (cur() === s && !s.done) myCelebrate(); }, F.T.cineHold); const need = Math.ceil(s.bestOf / 2); if (typeof persHold === 'function') persHold(me, me.legs >= need ? 'sig' : 'celebrate', me.legs >= need ? 4000 : 1500); } else if (v && v.bust) F.visit(0, 'bust', me); else if (d0 === 3) { const g = vs - me.score; F.visit(g, '', me); if (g >= 100 && g < 140 && !me.ai) LOOK.vib([12, 40, 12]); } }); return r; }; }

  /* ---------- 9. aiming ---------- */
  /* tap a bed to aim at it. A drag moves the aim by as much as the finger moves, from where the aim is, so the thumb never has to sit on top of the target. (Before, every move
     re-read the board under the finger while the camera was already following the aim, so a drag ran away from the thumb.) */
  let drag = null;
  F.dragStart = (e, p) => { const s = cur(); if (!s || !e) return false; const c = X.boardCam, R = V.lkRects().board; if (!V.isSplit() || !R || !R.h) return false; const mpp = 2000 * Math.tan(c.fov * Math.PI / 360) * (c.position.z - X.BOARD_Z) / R.h; if (!(mpp > 0)) return false;
    const near = Math.hypot(p.x - s.aim.x - s.sway.x, p.y - s.aim.y - s.sway.y) < 26; if (!near) setAim(p.x, p.y); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ax: s.aim.x, ay: s.aim.y, mpp, on: false }; return true; };
  F.dragMove = e => { const s = cur(); if (!drag || e.pointerId !== drag.id) return !!drag; if (!s || s.busy || s.done) return true; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 5) return true; drag.on = true; } setAim(drag.ax + dx * drag.mpp, drag.ay + dy * drag.mpp); return true; };
  F.dragEnd = () => { drag = null; };
  F.dbg = () => ({ hurry, push, hold: Object.assign({}, hold), bits: bits.length, leaving: leaving.length, ring: !!ring, style });
})();
