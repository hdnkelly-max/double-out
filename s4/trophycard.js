// TOPS Season 4 · the trophy card (Director, 29 Nov). The picture you keep after every final you win: your Vinyl self lifting the trophy.
// Plain script: window.TOPS_TCARD = { TIERS, paint(canvas, d) }. Engine renders the figure (s4 lift pose + TOPS_TROPHY in the right hand, alpha PNG,
// see 87-trophy-ceremony-spec) and the venue plate; this paints the card on a 1080x1920 canvas (any 9:16 size works, everything scales from width).
//   d = { fig: Image|Canvas (alpha), plate: Image|Canvas (venue walk plate), tier: 0..6, event: 'THE KAURI CUP', venue: 'Kauri Arms · Henderson',
//         tag: 'WINNER', when: 'S4 · WEEK 3', name: 'Hayden Kelly', nick: 'The Kauri Kid' | null, score: '3–1', opp: 'Big Mal',
//         unit: 'LEGS'|'SETS', stats: up to 3 of [['AVG','68.4'],['180s','2'],['HI OUT','96']], seed: any int (confetti), figCrop {x,y,w,h}, figTop (0..1), figScale }
//   event may hold '\n' for a two-line title (the Palace: 'WORLD\nCHAMPION'). Share size 1080x1620; the ceremony overlay can use 1080x1920.
(function () {
  const TIERS = [   // frame, accent and title metal per level; the ladder reads from the card frame alone
    { k: 'pub',    frame: ['#7a4421', '#3d1f0e'], acc: '#e2b45a', metal: ['#fff0c4', '#e2b45a', '#9b6a24'], glow: 'rgba(255,190,110,.55)', conf: 0 },
    { k: 'club',   frame: ['#4a2816', '#22110a'], acc: '#d9ab52', metal: ['#fff0c4', '#d9ab52', '#8c5f1c'], glow: 'rgba(255,170,120,.5)', conf: 0 },
    { k: 'opens',  frame: ['#1d1a16', '#0b0a08'], acc: '#f0c04e', metal: ['#fff4cc', '#f0c04e', '#a8761c'], glow: 'rgba(255,205,90,.55)', conf: 1 },
    { k: 'dpnz',   frame: ['#23272d', '#0d0f12'], acc: '#dfe5ec', metal: ['#ffffff', '#cfd6df', '#7d8794'], glow: 'rgba(200,225,255,.5)', conf: 1, fern: 1 },
    { k: 'tt',     frame: ['#0d6b3d', '#0b0b0d'], acc: '#ffc928', metal: ['#ffffff', '#d7dde4', '#7d8794'], glow: 'rgba(120,255,180,.4)', conf: 2, split: 1 },
    { k: 'tour',   frame: ['#123274', '#07142e'], acc: '#f2c54a', metal: ['#fff4cc', '#f2c54a', '#a8761c'], glow: 'rgba(120,170,255,.5)', conf: 2 },
    { k: 'palace', frame: ['#151515', '#050505'], acc: '#f6d27a', metal: ['#fffbe8', '#f6d27a', '#b07d22'], glow: 'rgba(255,220,140,.65)', conf: 3, foil: 1 }
  ];
  const F = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
  function rng(s) { s = (s | 0) || 7; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }
  function rr(x, X, Y, W, H, r, keep) { if (!keep) x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  function metal(x, y0, y1, m) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, m[0]); g.addColorStop(.55, m[1]); g.addColorStop(1, m[2]); return g; }
  function fit(x, t, w, px, wt) { let s = px; x.font = `${wt} ${s}px ${F}`; while (x.measureText(t).width > w && s > 10) { s -= 2; x.font = `${wt} ${s}px ${F}`; } return s; }

  function paint(cv, d) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, u = W / 1080, T = TIERS[Math.max(0, Math.min(6, d.tier | 0))], R = rng(d.seed || 1);
    x.save(); x.clearRect(0, 0, W, H);
    // 1 the venue, pushed back: cover-fit plate, blurred, darkened, warm vignette
    x.fillStyle = '#0a0806'; x.fillRect(0, 0, W, H);
    if (d.plate) { const iw = d.plate.width, ih = d.plate.height, k = Math.max(W / iw, H / ih) * 1.08; x.save(); x.filter = `blur(${6 * u}px) saturate(.85) brightness(.55)`; x.drawImage(d.plate, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); x.restore(); }
    let g = x.createRadialGradient(W * .5, H * .4, 40 * u, W * .5, H * .42, W * .75); g.addColorStop(0, T.glow); g.addColorStop(.55, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (T.fern) { x.save(); x.globalAlpha = .07; x.translate(W * .82, H * .62); x.rotate(-.25); x.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const t = i / 18, w = 120 * u * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - t * .5); [1, -1].forEach(s => { x.beginPath(); x.ellipse(s * w * .5, -t * 760 * u, w * .55, 14 * u, s * .45, 0, 7); x.fill(); }); } x.restore(); }
    // 2 the celebration grows with the tier (pub: a warm lamp; club: one spotlight; opens: gold rays + light confetti; DPNZ: cool stage beams;
    //   Trans-Tasman: green and gold beams crossing; Palace: arena beams, a dark halo behind the trophy, gold and white ticker tape only)
    const beam = (x0, y0, ang, len, wid, col) => { x.save(); x.translate(x0, y0); x.rotate(ang); const gb = x.createLinearGradient(0, 0, 0, len); gb.addColorStop(0, col); gb.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gb; x.beginPath(); x.moveTo(-wid * .15, 0); x.lineTo(wid * .15, 0); x.lineTo(wid, len); x.lineTo(-wid, len); x.fill(); x.restore(); };
    x.save(); x.globalCompositeOperation = 'lighter';
    if (T.k === 'pub') { g = x.createRadialGradient(W * .32, H * .24, 10 * u, W * .32, H * .24, W * .5); g.addColorStop(0, 'rgba(255,190,110,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    else if (T.k === 'club') beam(W * .5, -20 * u, 0, H * .8, 330 * u, 'rgba(255,225,180,.22)');
    else if (T.k === 'opens' || T.k === 'tour') { x.translate(W * .5, H * .34); for (let i = 0; i < 16; i++) { x.rotate(Math.PI * 2 / 16); x.fillStyle = `rgba(255,230,170,${.03 + (i % 2) * .025})`; x.beginPath(); x.moveTo(0, 0); x.lineTo(-44 * u, -H); x.lineTo(44 * u, -H); x.fill(); } }
    else if (T.k === 'dpnz') { [[.08, .55], [.3, .25], [.7, -.25], [.92, -.55]].forEach(([fx, a]) => beam(W * fx, -30 * u, a, H * .9, 120 * u, 'rgba(200,225,255,.2)')); }
    else if (T.k === 'tt') { [[.05, .5, 'rgba(40,230,130,.28)'], [.95, -.5, 'rgba(255,205,60,.26)'], [.3, .15, 'rgba(255,205,60,.16)'], [.7, -.15, 'rgba(40,230,130,.18)']].forEach(([fx, a, c]) => beam(W * fx, -30 * u, a, H * .95, 130 * u, c)); }
    else if (T.k === 'palace') { for (let i = 0; i < 9; i++) beam(W * (i / 8), -40 * u, (i / 8 - .5) * -1.1, H, 90 * u, `rgba(255,225,160,${i % 2 ? .12 : .2})`); }
    x.restore();
    if (T.k === 'palace' || T.k === 'tour') { g = x.createRadialGradient(W * .36, H * .26, 20 * u, W * .36, H * .26, W * .42); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }   // the trophy needs a dark stage, not a light burst
    const confetti = (n, tape) => { const cols = T.k === 'tt' ? ['#0f7a44', '#ffc928', '#ffffff', '#0f7a44'] : T.foil ? ['#f6d27a', '#ffffff', '#f6d27a', '#ffe9a8'] : ['#e2b45a', '#ffffff', '#d81e2a', '#2e6fd0', T.acc];
      for (let i = 0; i < n; i++) { const cx = R() * W, cy = R() * H * .78, a = R() * 6.3, w = (tape ? 12 : 10 + R() * 12) * u, h = (tape ? 46 : 18) * u * (.6 + R() * .6); x.save(); x.translate(cx, cy); x.rotate(a); x.globalAlpha = .55 + R() * .45; x.fillStyle = cols[(R() * cols.length) | 0]; x.fillRect(-w / 2, -h / 2, w, h); x.restore(); } };
    const NC = [0, 0, 24, 40, 60, 40, 90][T.i]; confetti(Math.round(NC * .7), T.foil);   /* most of it behind the hero, a little in front */
    // 3 the hero: your Vinyl self with the trophy, big, feet cropped by the panel
    if (d.fig) { const c = d.figCrop || { x: 0, y: 0, w: d.fig.width, h: d.fig.height }, fh = H * (d.figScale || 1.02), fw = fh * c.w / c.h; x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 40 * u; x.shadowOffsetY = 12 * u;
      x.drawImage(d.fig, c.x, c.y, c.w, c.h, (W - fw) / 2 + (d.figDx || 0) * u, H * (d.figTop != null ? d.figTop : .1), fw, fh); x.restore(); }
    confetti(Math.round(NC * .3), T.foil);
    // 4 the title block (the Palace gets a two-line monumental title)
    const top = 84 * u; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const tag = `${(d.tag || 'WINNER').toUpperCase()}  ·  ${(d.when || '').toUpperCase()}`; x.font = `700 ${32 * u}px ${F}`; const tw = x.measureText(tag).width + 56 * u;
    rr(x, (W - tw) / 2, top, tw, 54 * u, 27 * u); x.fillStyle = 'rgba(10,10,12,.78)'; x.fill(); x.lineWidth = 2 * u; x.strokeStyle = T.acc; x.stroke(); x.fillStyle = T.acc; x.fillText(tag, W / 2, top + 38 * u);
    const lines = (d.event || '').toUpperCase().split('\n'); let ty = top + 54 * u; x.lineJoin = 'round';
    lines.forEach((ev, i) => { const s = fit(x, ev, W - 140 * u, (lines.length > 1 ? 170 : 140) * u, 800); ty += s * .95 + (i ? -s * .08 : 14 * u); x.lineWidth = 14 * u; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText(ev, W / 2, ty); x.fillStyle = metal(x, ty - s * .8, ty, T.metal); x.fillText(ev, W / 2, ty); });
    if (lines.length < 2) { x.font = `600 ${36 * u}px ${F}`; x.fillStyle = 'rgba(255,245,225,.92)'; x.fillText((d.venue || '').toUpperCase(), W / 2, ty + 50 * u); }   /* a two-line title carries the venue in its tag */
    // 5 the result panel: who you are and who you beat on the left, the score big on the right, then three stats (no repeats)
    const PH = 290 * u, py = H - PH - 78 * u, pw = W - 96 * u; rr(x, 48 * u, py, pw, PH, 30 * u); g = x.createLinearGradient(0, py, 0, py + PH); g.addColorStop(0, 'rgba(14,14,18,.88)'); g.addColorStop(1, 'rgba(6,6,8,.95)'); x.fillStyle = g; x.fill(); x.lineWidth = 3 * u; x.strokeStyle = T.acc; x.stroke();
    x.textAlign = 'left'; let ny = py + 84 * u; if (d.nick) { x.font = `italic 700 ${34 * u}px ${F}`; x.fillStyle = T.acc; x.fillText(`“${d.nick.toUpperCase()}”`, 84 * u, py + 52 * u); ny = py + 110 * u; }
    fit(x, (d.name || '').toUpperCase(), pw * .6, 72 * u, 800); x.fillStyle = '#fff'; x.fillText((d.name || '').toUpperCase(), 84 * u, ny);
    x.font = `600 ${30 * u}px ${F}`; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(d.opp ? `BEAT ${d.opp.toUpperCase()} IN THE FINAL` : 'WON THE FINAL', 84 * u, ny + 42 * u);
    x.textAlign = 'right'; const sc = T.foil ? 132 : 112; x.font = `800 ${sc * u}px ${F}`; x.lineWidth = 10 * u; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(d.score || '', W - 84 * u, py + 26 * u + sc * .82 * u); x.fillStyle = metal(x, py + 30 * u, py + (26 + sc * .82) * u, T.metal); x.fillText(d.score || '', W - 84 * u, py + 26 * u + sc * .82 * u);
    x.font = `700 ${26 * u}px ${F}`; x.fillStyle = T.acc; x.fillText(d.unit || 'LEGS', W - 84 * u, py + (58 + sc * .82) * u);
    const st = (d.stats || []).slice(0, 3), cw = (pw - 72 * u) / Math.max(1, st.length), sy = py + PH - 104 * u; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(84 * u, sy - 18 * u, pw - 72 * u, 2 * u);
    st.forEach(([k, v], i) => { const cx = 84 * u + cw * (i + .5); if (i) { x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(84 * u + cw * i, sy, 2 * u, 74 * u); }
      x.font = `800 ${58 * u}px ${F}`; x.fillStyle = '#fff'; x.fillText(v, cx, sy + 48 * u); x.font = `700 ${26 * u}px ${F}`; x.fillStyle = T.acc; x.fillText(k, cx, sy + 80 * u); });
    // 6 the frame: two-tone border by tier (TT splits black|green), inner keyline, corner studs; foil sheen at the Palace
    const b = 26 * u; x.save(); x.beginPath(); x.rect(0, 0, W, H); rr(x, b, b, W - 2 * b, H - 2 * b, 34 * u, true); x.clip('evenodd');
    if (T.split) { x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, W / 2, H); x.fillStyle = '#0d7a45'; x.fillRect(W / 2, 0, W / 2, H); } else { g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.frame[0]); g.addColorStop(1, T.frame[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (T.foil) { g = x.createLinearGradient(0, 0, W, H); g.addColorStop(.3, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,240,200,.35)'); g.addColorStop(.7, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    x.restore(); rr(x, b + 6 * u, b + 6 * u, W - 2 * b - 12 * u, H - 2 * b - 12 * u, 30 * u); x.lineWidth = 3 * u; x.strokeStyle = T.acc; x.stroke();
    if (T.foil) { rr(x, 8 * u, 8 * u, W - 16 * u, H - 16 * u, 40 * u); x.lineWidth = 5 * u; x.strokeStyle = metal(x, 0, H, T.metal); x.stroke(); rr(x, b + 16 * u, b + 16 * u, W - 2 * b - 32 * u, H - 2 * b - 32 * u, 24 * u); x.lineWidth = 2 * u; x.strokeStyle = 'rgba(246,210,122,.7)'; x.stroke(); }
    [[b + 22 * u, b + 22 * u], [W - b - 22 * u, b + 22 * u], [b + 22 * u, H - b - 22 * u], [W - b - 22 * u, H - b - 22 * u]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 9 * u, 0, 7); x.fillStyle = metal(x, cy - 9 * u, cy + 9 * u, T.metal); x.fill(); });
    x.textAlign = 'center'; x.font = `800 ${34 * u}px ${F}`; x.fillStyle = metal(x, H - 74 * u, H - 44 * u, T.metal); x.fillText('TOPS  ·  SEASON 4  ·  LEGENDS', W / 2, H - 46 * u);
    x.restore(); return cv;
  }
  TIERS.forEach((t, i) => t.i = i);
  const api = { TIERS, paint };
  if (typeof window !== 'undefined') window.TOPS_TCARD = api; if (typeof module !== 'undefined') module.exports = api;
})();
