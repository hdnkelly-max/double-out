// TOPS Season 4 · the walls that remember you (Director, 29 Nov). Plain script: window.TOPS_WALLS = { photoWall(canvas, d), honours(canvas, d), PLATE_QUADS }.
//   photoWall: the Kauri Arms "Kauri Cup champions" wall. d = { title, sub, winners: [{ name, when, img (headshot, alpha ok), nick, isYou, isNew }], slots: 9, seed }
//     newest first is not assumed: pass winners oldest -> newest; empty slots show the waiting frame ("NEXT?").
//   honours: the Henderson RSA club champions board. d = { club, title, rows: [{ when, name, isYou, isNew }], max: 12 }
//   Both paint at any size (layout scales from canvas width; 1080x1350 is the full-screen moment, 512x640 for a plate patch).
//   PLATE_QUADS: where the patches sit on the S3 venue plates (plate pixels, clockwise from top-left) so Engine can draw them in perspective.
(function () {
  const F = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
  function rng(s) { s = (s | 0) || 7; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }
  function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  function gold(x, y0, y1) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff1c2'); g.addColorStop(.45, '#e8b950'); g.addColorStop(.55, '#c8922e'); g.addColorStop(1, '#f2cf72'); return g; }
  function planks(x0, W, H, R, base, n, u) {   // warm varnished tongue-and-groove panelling, painted soft like the venue plates
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H; const x = oc.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, W, H); const pw = W / n;
    for (let i = 0; i < n; i++) { const g = x.createLinearGradient(i * pw, 0, (i + 1) * pw, 0), k = .85 + R() * .3; g.addColorStop(0, `rgba(255,200,140,${.05 * k})`); g.addColorStop(.5, `rgba(0,0,0,${.05 * k})`); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(i * pw, 0, pw, H);
      x.fillStyle = 'rgba(30,12,4,.55)'; x.fillRect((i + 1) * pw - 2 * u, 0, 3 * u, H);
      for (let j = 0; j < 7; j++) { x.strokeStyle = `rgba(40,16,6,${.06 + R() * .08})`; x.lineWidth = (1 + R() * 2) * u; x.beginPath(); const xx = i * pw + R() * pw; x.moveTo(xx, 0); x.bezierCurveTo(xx + 8 * u, H * .3, xx - 8 * u, H * .6, xx + 4 * u, H); x.stroke(); }
      const sh = x.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(255,215,160,.10)'); sh.addColorStop(.35, 'rgba(255,215,160,0)'); sh.addColorStop(.6, 'rgba(255,225,180,.07)'); sh.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = sh; x.fillRect(i * pw + pw * .18, 0, pw * .22, H); }   /* varnish sheen on each board */
    x0.save(); x0.filter = `blur(${1.6 * u}px) contrast(1.08) saturate(1.1)`; x0.drawImage(oc, 0, 0); x0.restore();
  }
  function lamp(x, cx, cy, r, a) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(255,200,120,${a})`); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }

  function photoWall(cv, d) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, u = W / 1080, R = rng(d.seed || 5); x.save();
    planks(x, W, H, R, '#6a3a1e', 9, u);
    lamp(x, W * .5, -60 * u, W * .85, .45); const vg = x.createRadialGradient(W / 2, H * .45, W * .3, W / 2, H * .5, W * .95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,4,2,.7)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    // the brass header plaque, screwed to the wall
    const pw = 760 * u, ph = 150 * u, px = (W - pw) / 2, py = 60 * u; x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 18 * u; x.shadowOffsetY = 8 * u; rr(x, px, py, pw, ph, 18 * u); x.fillStyle = '#3d2210'; x.fill(); x.restore();
    rr(x, px + 10 * u, py + 10 * u, pw - 20 * u, ph - 20 * u, 12 * u); x.fillStyle = gold(x, py, py + ph); x.fill();
    x.fillStyle = '#3b2306'; x.textAlign = 'center'; x.font = `800 ${62 * u}px ${F}`; x.fillText((d.title || 'KAURI CUP CHAMPIONS').toUpperCase(), W / 2, py + 82 * u);
    x.font = `700 ${28 * u}px ${F}`; x.fillText((d.sub || 'THE KAURI ARMS · HENDERSON · EST. 1974').toUpperCase(), W / 2, py + 120 * u);
    [[px + 26 * u, py + ph / 2], [px + pw - 26 * u, py + ph / 2]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, 7 * u, 0, 7); x.fillStyle = '#7a5418'; x.fill(); x.strokeStyle = '#3b2306'; x.lineWidth = 2 * u; x.beginPath(); x.moveTo(cx - 5 * u, cy); x.lineTo(cx + 5 * u, cy); x.stroke(); });
    // the frames: 3 x 3, a little crooked like a real pub wall; the newest gets the lamp and a brass NEW tab
    const slots = d.slots || 9, cols = 3, rows = Math.ceil(slots / cols), gx = 300 * u, gy = (H - 300 * u) / rows, fw = 236 * u, fh = 290 * u, list = (d.winners || []).slice(-slots);
    for (let i = 0; i < slots; i++) {
      const c = i % cols, r = (i / cols) | 0, cx = W / 2 + (c - 1) * gx + (R() - .5) * 18 * u, cy = 260 * u + gy * (r + .5) + (R() - .5) * 14 * u, rot = (R() - .5) * .06, w = list[i];
      x.save(); x.translate(cx, cy); x.rotate(rot);
      if (w && w.isNew) { x.save(); x.globalCompositeOperation = 'lighter'; lamp(x, 0, -40 * u, 260 * u, .35); x.restore(); }
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 22 * u; x.shadowOffsetY = 12 * u; x.shadowOffsetX = 4 * u; rr(x, -fw / 2, -fh / 2, fw, fh, 8 * u); x.fillStyle = '#1b1009'; x.fill(); x.restore();
      const fg = x.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2); fg.addColorStop(0, '#3a2414'); fg.addColorStop(1, '#120a05'); rr(x, -fw / 2, -fh / 2, fw, fh, 8 * u); x.fillStyle = fg; x.fill();
      const mw = fw - 34 * u, mh = fh - 34 * u; x.fillStyle = '#efe3c8'; x.fillRect(-mw / 2, -mh / 2, mw, mh);   // cream mat
      const iw = mw - 30 * u, ih = mh - 74 * u, iy = -mh / 2 + 15 * u;
      if (w) {
        const bg = x.createLinearGradient(0, iy, 0, iy + ih); bg.addColorStop(0, '#d7b98a'); bg.addColorStop(1, '#8a6040'); x.fillStyle = bg; x.fillRect(-iw / 2, iy, iw, ih);   // the photo: warm studio backdrop
        if (w.img) { x.save(); x.beginPath(); x.rect(-iw / 2, iy, iw, ih); x.clip(); const k = Math.max(iw / w.img.width, ih / w.img.height) * (w.zoom || 1.05); x.drawImage(w.img, -w.img.width * k / 2, iy + ih - w.img.height * k + (w.dy || 0) * u, w.img.width * k, w.img.height * k);
          if (!w.isNew) { const age = Math.min(1, (list.length - 1 - i) / Math.max(1, list.length - 1)); x.globalCompositeOperation = 'color'; x.fillStyle = `rgba(150,110,60,${.18 + age * .5})`; x.fillRect(-iw / 2, iy, iw, ih);
            x.globalCompositeOperation = 'screen'; x.fillStyle = `rgba(120,95,70,${.08 + age * .22})`; x.fillRect(-iw / 2, iy, iw, ih); x.globalCompositeOperation = 'source-over';   /* older = flatter and lighter */
            const vg2 = x.createRadialGradient(0, iy + ih / 2, ih * .3, 0, iy + ih / 2, ih * .75); vg2.addColorStop(0, 'rgba(0,0,0,0)'); vg2.addColorStop(1, `rgba(60,35,15,${.15 + age * .25})`); x.fillStyle = vg2; x.fillRect(-iw / 2, iy, iw, ih);
            x.fillStyle = `rgba(240,225,195,${.25 + age * .4})`; [[-iw / 2, iy, 1, 1], [iw / 2, iy, -1, 1], [iw / 2, iy + ih, -1, -1]].forEach(([cx, cy, sx, sy]) => { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + sx * 16 * u, cy); x.lineTo(cx, cy + sy * 12 * u); x.fill(); }); }   /* print wear on the corners */
          x.restore(); }
        x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2 * u; x.strokeRect(-iw / 2, iy, iw, ih);
        x.fillStyle = w.isYou ? '#7a1010' : '#2b1a0c'; x.textAlign = 'center'; x.font = `800 ${(w.name.length > 14 ? 28 : 32) * u}px ${F}`; x.fillText(w.name.toUpperCase(), 0, mh / 2 - 30 * u);
        { const t = (w.nick ? `“${w.nick}” · ` : '') + (w.when || ''); let fs = 22; x.font = `600 ${fs * u}px ${F}`; while (x.measureText(t).width > mw - 16 * u && fs > 12) { fs--; x.font = `600 ${fs * u}px ${F}`; } x.fillStyle = '#6a4a26'; x.fillText(t, 0, mh / 2 - 8 * u); }
        if (w.isNew) { const tw = 92 * u; rr(x, fw / 2 - tw + 8 * u, -fh / 2 - 14 * u, tw, 40 * u, 6 * u); x.fillStyle = gold(x, -fh / 2 - 14 * u, -fh / 2 + 26 * u); x.fill(); x.fillStyle = '#3b2306'; x.font = `800 ${26 * u}px ${F}`; x.fillText('NEW', fw / 2 - tw / 2 + 8 * u, -fh / 2 + 15 * u); }
      } else {   // the waiting frame: a printed insert the pub tucked in, a pencil-sketch head, taped at the top
        x.fillStyle = '#e9dcc0'; x.fillRect(-iw / 2, iy, iw, ih); x.strokeStyle = 'rgba(90,60,30,.35)'; x.lineWidth = 2 * u; x.setLineDash([7 * u, 6 * u]); x.strokeRect(-iw / 2 + 8 * u, iy + 8 * u, iw - 16 * u, ih - 16 * u); x.setLineDash([]);
        x.strokeStyle = 'rgba(80,55,30,.45)'; x.lineWidth = 3 * u; x.beginPath(); x.arc(0, iy + ih * .42, ih * .2, 0, 7); x.stroke(); x.beginPath(); x.ellipse(0, iy + ih * .98, ih * .36, ih * .26, 0, Math.PI, 0); x.stroke();
        x.fillStyle = 'rgba(80,55,30,.7)'; x.textAlign = 'center'; x.font = `italic 700 ${22 * u}px ${F}`; x.fillText("YOUR PHOTO HERE", 0, iy + ih * .84);
        x.save(); x.rotate(-.08); x.fillStyle = 'rgba(245,235,200,.75)'; x.fillRect(-40 * u, iy - 14 * u, 80 * u, 26 * u); x.restore();
        x.fillStyle = '#6a4a26'; x.font = `800 ${28 * u}px ${F}`; x.fillText('NEXT CHAMPION?', 0, mh / 2 - 22 * u);
      }
      x.restore();
    }
    x.restore(); return cv;
  }

  function honours(cv, d) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, u = W / 1080, R = rng(d.seed || 9); x.save();
    if (!d.patch) { x.fillStyle = '#2a1a12'; x.fillRect(0, 0, W, H); planks(x, W, H, R, '#5b4433', 6, u); x.fillStyle = 'rgba(20,14,10,.35)'; x.fillRect(0, 0, W, H); lamp(x, W * .5, -80 * u, W * .9, .3); } else x.clearRect(0, 0, W, H);   /* patch: the board alone, edge to edge, transparent round the arch */
    // the board: arched mahogany pediment, gilt border, poppy crest
    const bx = d.patch ? 0 : 90 * u, by = d.patch ? 30 * u : 70 * u, bw = d.patch ? W : W - 180 * u, bh = d.patch ? H - 30 * u : H - 130 * u, ar = 120 * u;
    const shape = () => { x.beginPath(); x.moveTo(bx, by + ar); x.quadraticCurveTo(bx, by + ar * .35, bx + bw * .2, by + ar * .28); x.quadraticCurveTo(W / 2, by - ar * .25, bx + bw * .8, by + ar * .28); x.quadraticCurveTo(bx + bw, by + ar * .35, bx + bw, by + ar); x.lineTo(bx + bw, by + bh); x.lineTo(bx, by + bh); x.closePath(); };
    x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 40 * u; x.shadowOffsetY = 18 * u; shape(); x.fillStyle = '#3a160c'; x.fill(); x.restore();
    shape(); let g = x.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#4a1d0f'); g.addColorStop(.5, '#6a2b15'); g.addColorStop(1, '#43190d'); x.fillStyle = g; x.fill();
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(20,6,2,${.08 + R() * .1})`; x.lineWidth = (1 + R() * 2) * u; const yy = by + R() * bh; x.beginPath(); x.moveTo(bx, yy); x.bezierCurveTo(bx + bw * .3, yy + 10 * u, bx + bw * .6, yy - 10 * u, bx + bw, yy + 4 * u); x.stroke(); }
    x.save(); shape(); x.clip(); x.lineWidth = 6 * u; x.strokeStyle = gold(x, by, by + bh); x.translate(W / 2, by + bh / 2); x.scale(.95, .965); x.translate(-W / 2, -(by + bh / 2)); shape(); x.stroke(); x.restore();
    const cy = by + 72 * u; x.save(); x.translate(W / 2, cy); for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + .3); x.fillStyle = '#c8102e'; x.beginPath(); x.ellipse(0, -24 * u, 30 * u, 26 * u, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#111'; x.beginPath(); x.arc(0, 0, 13 * u, 0, 7); x.fill(); x.restore();
    const leafH = (t, Y, px, wt, fam) => { x.textAlign = 'center'; x.font = `${wt} ${px}px ${fam}`; let k = px; while (x.measureText(t).width > bw - 120 * u && k > 10) { k -= 2; x.font = `${wt} ${k}px ${fam}`; } x.fillStyle = 'rgba(25,8,2,.75)'; x.fillText(t, W / 2 + k * .03, Y + k * .05); x.save(); x.shadowColor = 'rgba(255,190,90,.4)'; x.shadowBlur = k * .25; x.fillStyle = gold(x, Y - k * .8, Y); x.fillText(t, W / 2, Y); x.restore(); };
    leafH((d.club || 'HENDERSON R.S.A. DARTS CLUB').toUpperCase(), by + 160 * u, 46 * u, 700, SERIF); leafH((d.title || 'CLUB CHAMPIONS').toUpperCase(), by + 244 * u, 80 * u, 800, F);
    x.fillStyle = gold(x, 0, 1); x.fillRect(bx + 80 * u, by + 268 * u, bw - 160 * u, 3 * u);
    // gilt lettering: a dark cut shadow under, graded leaf, a soft warm bloom; the newest line is fresh leaf with a polish streak
    const leaf = (t, X, Y, px, wt, fam, al, fresh) => { x.textAlign = al; x.font = `${wt} ${px}px ${fam}`;
      x.fillStyle = 'rgba(25,8,2,.75)'; x.fillText(t, X + px * .03, Y + px * .05);   /* the cut */
      x.save(); x.shadowColor = fresh ? 'rgba(255,214,120,.75)' : 'rgba(255,190,90,.35)'; x.shadowBlur = px * (fresh ? .45 : .22);
      const g2 = x.createLinearGradient(0, Y - px * .8, 0, Y + px * .1); if (fresh) { g2.addColorStop(0, '#fff8dc'); g2.addColorStop(.4, '#ffd770'); g2.addColorStop(.6, '#e0a838'); g2.addColorStop(1, '#ffe7a0'); } else { g2.addColorStop(0, '#f6dc96'); g2.addColorStop(.45, '#d5a648'); g2.addColorStop(.55, '#a87a2a'); g2.addColorStop(1, '#d9b462'); }
      x.fillStyle = g2; x.fillText(t, X, Y); x.restore();
      if (fresh) { const w2 = x.measureText(t).width, x0 = al === 'right' ? X - w2 : al === 'center' ? X - w2 / 2 : X; x.save(); x.beginPath(); x.rect(x0, Y - px, w2, px * 1.2); x.clip(); x.globalCompositeOperation = 'lighter';
        const sg = x.createLinearGradient(x0 + w2 * .25, 0, x0 + w2 * .55, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,250,220,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sg; x.font = `${wt} ${px}px ${fam}`; x.fillText(t, X, Y); x.restore(); } };
    const rows = (d.rows || []).slice(-(d.max || (d.patch ? 7 : 11))), hy = by + 316 * u;
    if (!d.patch) { leaf('SEASON', bx + 110 * u, hy, 26 * u, 700, F, 'left'); leaf('SINGLES CHAMPION', bx + bw - 110 * u, hy, 26 * u, 700, F, 'right'); }
    const ry0 = hy + (d.patch ? 40 : 70) * u, rh = Math.min((d.patch ? 118 : 82) * u, (by + bh - 70 * u - ry0) / Math.max(1, rows.length));
    rows.forEach((r, i) => { const yy = ry0 + i * rh, age = rows.length - 1 - i;
      x.globalAlpha = r.isNew ? 1 : Math.max(.62, .95 - age * .03);
      leaf((r.when || '').toUpperCase(), bx + 110 * u, yy, rh * .4, 600, SERIF, 'left', false);
      leaf(r.name.toUpperCase(), bx + bw - 110 * u, yy, rh * .62, r.isYou ? 800 : 700, F, 'right', !!r.isNew); x.globalAlpha = 1;
      x.fillStyle = 'rgba(232,185,80,.22)'; x.fillRect(bx + 110 * u, yy + rh * .26, bw - 220 * u, 1.5 * u); x.fillStyle = 'rgba(20,6,2,.4)'; x.fillRect(bx + 110 * u, yy + rh * .26 + 2 * u, bw - 220 * u, 1.5 * u); });
    x.restore(); return cv;
  }

  // one framed photo, filling the canvas: the patch for the big frame on the pub plates (the latest Kauri Cup winner hangs there)
  function framePhoto(cv, w) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, u = W / 300; x.save();
    const fg = x.createLinearGradient(0, 0, W, H); fg.addColorStop(0, '#3a2414'); fg.addColorStop(1, '#120a05'); x.fillStyle = fg; x.fillRect(0, 0, W, H);
    const m = 18 * u; x.fillStyle = '#efe3c8'; x.fillRect(m, m, W - 2 * m, H - 2 * m); const iw = W - 2 * m - 24 * u, ih = H - 2 * m - 70 * u, ix = m + 12 * u, iy = m + 12 * u;
    const bg = x.createLinearGradient(0, iy, 0, iy + ih); bg.addColorStop(0, '#d7b98a'); bg.addColorStop(1, '#8a6040'); x.fillStyle = bg; x.fillRect(ix, iy, iw, ih);
    if (w.img) { x.save(); x.beginPath(); x.rect(ix, iy, iw, ih); x.clip(); const k = Math.max(iw / w.img.width, ih / w.img.height) * (w.zoom || 1.05); x.drawImage(w.img, ix + iw / 2 - w.img.width * k / 2, iy + ih - w.img.height * k + (w.dy || 0) * u, w.img.width * k, w.img.height * k); x.restore(); }
    x.fillStyle = '#2b1a0c'; x.textAlign = 'center'; x.font = `800 ${30 * u}px ${F}`; x.fillText((w.name || '').toUpperCase(), W / 2, H - m - 30 * u); x.font = `600 ${20 * u}px ${F}`; x.fillStyle = '#6a4a26'; x.fillText((w.when || '').toUpperCase(), W / 2, H - m - 8 * u);
    x.restore(); return cv;
  }
  // paint a patch into a plate in perspective and make it sit in the painting: soften, pull its values toward the wall's, and let the room light it.
  // ctx = a 2D context already holding the plate at plate pixels; patch = canvas from photoWall/honours/framePhoto; quad = PLATE_QUADS[...] entry.
  function plateComposite(ctx, patch, quad, o) {
    o = Object.assign({ blur: .9, light: .55, flat: .2, gain: 1.05 }, o || {});
    const xs = quad.map(p => p[0]), ys = quad.map(p => p[1]), X0 = Math.floor(Math.min(...xs)) - 2, Y0 = Math.floor(Math.min(...ys)) - 2, BW = Math.ceil(Math.max(...xs)) - X0 + 4, BH = Math.ceil(Math.max(...ys)) - Y0 + 4;
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const bg = mk(BW, BH), bx = bg.getContext('2d'); bx.drawImage(ctx.canvas, X0, Y0, BW, BH, 0, 0, BW, BH);
    const lt = mk(BW, BH), lx = lt.getContext('2d'); lx.filter = `blur(${Math.max(3, BW / 14)}px)`; lx.drawImage(bg, 0, 0);   /* the room's light, as a soft map */
    const px = bg.getContext('2d').getImageData(0, 0, BW, BH).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < px.length; i += 16) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
    const pc = mk(BW, BH), x = pc.getContext('2d'), W = patch.width, H = patch.height, N = 8;
    const P = (u, v) => { const a = [quad[0][0] + (quad[1][0] - quad[0][0]) * u, quad[0][1] + (quad[1][1] - quad[0][1]) * u], c = [quad[3][0] + (quad[2][0] - quad[3][0]) * u, quad[3][1] + (quad[2][1] - quad[3][1]) * u]; return [a[0] + (c[0] - a[0]) * v - X0, a[1] + (c[1] - a[1]) * v - Y0]; };
    const tri = (s0, s1, s2, d0, d1, d2) => { x.save(); x.beginPath(); x.moveTo(...d0); x.lineTo(...d1); x.lineTo(...d2); x.closePath(); x.clip();
      const den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]); if (!den) { x.restore(); return; }
      const A = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den, C = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den,
        E = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den,
        B2 = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den, D = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den,
        F2 = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
      x.transform(A, B2, C, D, E, F2); x.drawImage(patch, 0, 0); x.restore(); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, v0 = j / N, v1 = (j + 1) / N, s00 = [u0 * W, v0 * H], s10 = [u1 * W, v0 * H], s11 = [u1 * W, v1 * H], s01 = [u0 * W, v1 * H];
      tri(s00, s10, s11, P(u0, v0), P(u1, v0), P(u1, v1)); tri(s00, s11, s01, P(u0, v0), P(u1, v1), P(u0, v1)); }
    const mask = mk(BW, BH); mask.getContext('2d').drawImage(pc, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = o.flat; x.fillStyle = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`; x.fillRect(0, 0, BW, BH);   /* value compression toward the wall */
    x.globalAlpha = o.light; x.globalCompositeOperation = 'multiply'; x.drawImage(lt, 0, 0); x.globalAlpha = 1;   /* the room lights it */
    x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.filter = `blur(${o.blur}px) brightness(${o.gain})`; ctx.drawImage(pc, X0, Y0); ctx.restore();
  }
  // where the patches go on the S3 plates (plate px, TL TR BR BL). Measured by eye on the shipped webps; Engine can fine-tune.
  const PLATE_QUADS = {
    pub_oche:  { file: 's3/plates/pub_oche.webp', size: [819, 1456], frame: [[314, 234], [426, 249], [426, 383], [307, 378]] },   /* the big framed photo left of the bar: the latest Kauri Cup winner */
    pub_walk:  { file: 's3/plates/pub_walk.webp', size: [720, 1280], frame: [[100, 212], [191, 212], [191, 308], [100, 308]] },
    club_oche: { file: 's3/plates/club_oche.webp', size: [819, 1456], honours: [[397, 295], [513, 295], [513, 473], [397, 473]] },   /* the club champions board, arch included */
    club_walk: { file: 's3/plates/club_walk.webp', size: [720, 1280], honours: [[193, 302], [285, 302], [285, 402], [193, 402]], honours2: [[448, 302], [540, 302], [540, 402], [448, 402]] }
  };
  const api = { photoWall, honours, framePhoto, plateComposite, PLATE_QUADS };
  if (typeof window !== 'undefined') window.TOPS_WALLS = api; if (typeof module !== 'undefined') module.exports = api;
})();
